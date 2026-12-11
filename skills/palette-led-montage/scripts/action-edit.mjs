// A continuous action covered by synchronized angles. Source units are seconds.
// Output ranges use absolute frame indices [firstFrame, endFrame).
export function planActionEdit({ id, fps, contactFrame, views, marks = [] }) {
  const name = value => typeof value === 'string' && value.trim();
  const frame = value => Number.isSafeInteger(value) && value >= 0;
  if (!name(id) || !Number.isFinite(fps) || fps <= 0 || !frame(contactFrame) ||
      !Array.isArray(views) || !views.length || !Array.isArray(marks)) {
    throw new Error('Supply an action id, positive numeric fps, contactFrame, views and optional marks.');
  }
  const ids = new Set();
  let owner = -1;
  const shots = views.map((view, i) => {
    const { id, firstFrame, endFrame, rate = 1, sourceContact, availableIn, availableOut } = view;
    if (!name(id) || ids.has(id) || !frame(firstFrame) || !frame(endFrame) || endFrame <= firstFrame ||
        (i && firstFrame !== views[i - 1].endFrame)) {
      throw new Error('Views need unique ids and contiguous, nonempty frame ranges.');
    }
    ids.add(id);
    if (![rate, sourceContact, availableIn, availableOut].every(Number.isFinite) ||
        rate <= 0 || availableIn < 0 || availableOut <= availableIn ||
        sourceContact < availableIn || sourceContact >= availableOut) {
      throw new Error(`Invalid speed or source contact in ${id}.`);
    }
    const ownsContact = firstFrame <= contactFrame && contactFrame < endFrame;
    if (ownsContact) owner = i;
    return { id, start: firstFrame / fps, end: endFrame / fps, rate, ownsContact };
  });
  if (owner < 0) throw new Error('The edit must show contact.');

  // Integrate speed outwards from the one contact. A cut never resets world time.
  const edges = [];
  const near = (a, b) => Math.abs(a - b) <= 1e-9;
  const span = i => (views[i].endFrame - views[i].firstFrame) * shots[i].rate / fps;
  edges[owner] = (views[owner].firstFrame - contactFrame) * shots[owner].rate / fps;
  for (let i = owner - 1; i >= 0; i--) edges[i] = edges[i + 1] - span(i);
  for (let i = owner; i < shots.length; i++) edges[i + 1] = edges[i] + span(i);
  shots.forEach((shot, i) => {
    const { sourceContact, availableIn, availableOut } = views[i];
    shot.sourceIn = sourceContact + edges[i];
    shot.sourceOut = sourceContact + edges[i + 1];
    if (near(shot.sourceIn, availableIn)) shot.sourceIn = availableIn;
    if (near(shot.sourceOut, availableOut)) shot.sourceOut = availableOut;
    if (!Number.isFinite(shot.end) || !Number.isFinite(shot.sourceOut) || shot.sourceOut <= shot.sourceIn ||
        shot.sourceIn < availableIn || shot.sourceOut > availableOut) {
      throw new Error(`Insufficient source coverage in ${shot.id}.`);
    }
  });

  const events = [{ id, kind: 'contact', at: contactFrame / fps }];
  const eventIds = new Set([id]);
  for (const { id, kind, offset } of marks) {
    if (!name(id) || eventIds.has(id) || !name(kind) || kind === 'contact' || !Number.isFinite(offset)) {
      throw new Error('Use unique event ids, a non-contact kind and a signed action offset in seconds.');
    }
    eventIds.add(id);
    const time = edges.find(edge => near(edge, offset)) ?? offset;
    const i = shots.findIndex((_, i) => edges[i] <= time && time < edges[i + 1]);
    if (i < 0) throw new Error(`Action mark outside edit: ${id}.`);
    events.push({ id, kind, at: shots[i].start + (time - edges[i]) / shots[i].rate });
  }
  return { shots, events: events.sort((a, b) => a.at - b.at) };
}

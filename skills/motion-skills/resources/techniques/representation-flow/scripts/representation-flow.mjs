const clamp = value => Math.min(1, Math.max(0, value));
const ease = value => { const p = clamp(value); return p * p * (3 - 2 * p); };
const finite = (value, label) => {
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be finite.`);
  return value;
};
const identity = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${label} must be a nonempty string.`);
  return value;
};

function indexItems(items, label, positions = true) {
  if (!Array.isArray(items) || !items.length) throw new TypeError(`${label} must be a nonempty array.`);
  const indexed = new Map();
  for (const item of items) {
    const id = identity(item?.id, `${label} id`);
    if (indexed.has(id)) throw new Error(`Duplicate ${label} id: ${id}`);
    if (positions) { finite(item.x, `${id}.x`); finite(item.y, `${id}.y`); }
    indexed.set(id, item);
  }
  return indexed;
}

/** Explicit correspondence between encodings. Coordinates share one caller-owned basis. */
export function planFlow({ sources, targets, links, start = 0, duration = 0.8, stagger = 0, bend = 0 }) {
  const sourceIndex = indexItems(sources, 'source'), targetIndex = indexItems(targets, 'target');
  finite(start, 'start'); finite(duration, 'duration'); finite(stagger, 'stagger'); finite(bend, 'bend');
  if (duration <= 0 || stagger < 0) throw new RangeError('Duration must be positive and stagger nonnegative.');
  if (!Array.isArray(links) || !links.length) throw new TypeError('Explicit links are required.');
  const seen = new Set(), outgoing = new Map(), incoming = new Map();
  const transfers = links.map((link, i) => {
    const sourceId = identity(link?.sourceId, 'sourceId'), targetId = identity(link?.targetId, 'targetId');
    const source = sourceIndex.get(sourceId), target = targetIndex.get(targetId);
    if (!source || !target) throw new Error(`Unknown correspondence: ${sourceId} → ${targetId}`);
    const id = JSON.stringify([sourceId, targetId]);
    if (seen.has(id)) throw new Error(`Duplicate correspondence: ${sourceId} → ${targetId}`);
    seen.add(id);
    const delay = link.delay ?? i * stagger, length = link.duration ?? duration, arc = link.bend ?? bend;
    finite(delay, 'link delay'); finite(length, 'link duration'); finite(arc, 'link bend');
    if (delay < 0 || length <= 0) throw new RangeError('Link delay must be nonnegative and duration positive.');
    const departure = start + delay, arrival = departure + length;
    finite(departure, 'departure'); finite(arrival, 'arrival');
    const dx = target.x - source.x, dy = target.y - source.y, distance = Math.hypot(dx, dy);
    const control = {
      x: (source.x + target.x) / 2 - (distance ? dy / distance * arc : 0),
      y: (source.y + target.y) / 2 + (distance ? dx / distance * arc : 0),
    };
    finite(control.x, 'control.x'); finite(control.y, 'control.y');
    outgoing.set(sourceId, (outgoing.get(sourceId) ?? 0) + 1);
    incoming.set(targetId, (incoming.get(targetId) ?? 0) + 1);
    return Object.freeze({ id, sourceId, targetId, source: Object.freeze({ x: source.x, y: source.y }),
      target: Object.freeze({ x: target.x, y: target.y }), control: Object.freeze(control), departure, arrival });
  });
  for (const id of sourceIndex.keys()) if (!outgoing.has(id)) throw new Error(`Unmapped source: ${id}`);
  for (const id of targetIndex.keys()) if (!incoming.has(id)) throw new Error(`Unmapped target: ${id}`);
  const nodes = (index, counts) => Object.freeze([...index.values()].map(item => Object.freeze({
    id: item.id, x: item.x, y: item.y, links: counts.get(item.id),
  })));
  return Object.freeze({ sources: nodes(sourceIndex, outgoing), targets: nodes(targetIndex, incoming),
    transfers: Object.freeze(transfers), start: Math.min(...transfers.map(item => item.departure)),
    end: Math.max(...transfers.map(item => item.arrival)) });
}

/** Layout progress never changes source values, measurements, or aggregate results. */
export function sampleFlow(plan, seconds, { reducedMotion = false } = {}) {
  finite(seconds, 'seconds');
  if (typeof reducedMotion !== 'boolean') throw new TypeError('reducedMotion must be a boolean.');
  const released = new Map(), arrived = new Map();
  const transfers = plan.transfers.map(item => {
    const phase = seconds < item.departure ? 'waiting' : seconds < item.arrival ? 'moving' : 'arrived';
    const progress = reducedMotion ? Number(phase === 'arrived') : ease((seconds - item.departure) / (item.arrival - item.departure));
    const q = 1 - progress;
    const position = progress === 0 ? item.source : progress === 1 ? item.target : {
      x: q * q * item.source.x + 2 * q * progress * item.control.x + progress * progress * item.target.x,
      y: q * q * item.source.y + 2 * q * progress * item.control.y + progress * progress * item.target.y,
    };
    if (phase !== 'waiting') released.set(item.sourceId, (released.get(item.sourceId) ?? 0) + 1);
    if (phase === 'arrived') arrived.set(item.targetId, (arrived.get(item.targetId) ?? 0) + 1);
    return { id: item.id, sourceId: item.sourceId, targetId: item.targetId, ...position, progress, phase,
      carrierVisible: !reducedMotion && phase === 'moving',
      sourceWeight: 1 - ease((progress - 0.3) / 0.4), targetWeight: ease((progress - 0.3) / 0.4) };
  });
  return { transfers,
    sources: plan.sources.map(item => ({ ...item, released: released.get(item.id) ?? 0 })),
    targets: plan.targets.map(item => ({ ...item, arrived: arrived.get(item.id) ?? 0,
      complete: (arrived.get(item.id) ?? 0) === item.links })),
    complete: seconds >= plan.end };
}

/** Reduce a declared disjoint partition. Preserve memberships; never infer bin boundaries. */
export function groupValues(items, groups, metric = 'count') {
  const itemIndex = indexItems(items, 'item', false);
  const groupIndex = indexItems(groups, 'group', false);
  if (!['count', 'sum', 'mean'].includes(metric)) throw new Error('Metric must be count, sum, or mean.');
  const assigned = new Set();
  const results = [...groupIndex.values()].map(group => {
    if (!Array.isArray(group.members)) throw new Error(`Group ${group.id} needs explicit members.`);
    let sum = 0;
    for (const id of group.members) {
      identity(id, 'member id');
      const item = itemIndex.get(id);
      if (!item) throw new Error(`Unknown group member: ${id}`);
      if (assigned.has(id)) throw new Error(`Member assigned more than once: ${id}`);
      assigned.add(id);
      if (metric !== 'count') sum += finite(item.value, `${id}.value`);
    }
    const value = metric === 'count' ? group.members.length : metric === 'sum' ? sum : group.members.length ? sum / group.members.length : null;
    if (value !== null) finite(value, `${group.id} aggregate`);
    return { id: group.id, members: [...group.members], count: group.members.length, value, metric };
  });
  for (const id of itemIndex.keys()) if (!assigned.has(id)) throw new Error(`Ungrouped item: ${id}`);
  return results;
}

/** One arrival event per target, including targets receiving several inputs. */
export function arrivalEvents(plan) {
  return plan.targets.map(target => ({ type: 'representation-arrival', targetId: target.id,
    seconds: Math.max(...plan.transfers.filter(item => item.targetId === target.id).map(item => item.arrival)),
    sourceIds: plan.transfers.filter(item => item.targetId === target.id).map(item => item.sourceId) }))
    .sort((a, b) => a.seconds - b.seconds || a.targetId.localeCompare(b.targetId));
}

/** Assign audible landmarks to complete visual targets. Preserve the audio clock. */
export function phraseFrames(plan, hits, fps) {
  finite(fps, 'fps');
  if (fps <= 0) throw new RangeError('fps must be positive.');
  const targets = new Map(arrivalEvents(plan).map(item => [item.targetId, item]));
  const ordered = [...indexItems(hits, 'hit', false).values()].map(hit => {
    const target = targets.get(hit.targetId);
    if (!target) throw new Error(`Unknown phrase target: ${hit.targetId}`);
    const time = finite(hit.time, 'hit time');
    if (time < 0 || time + Number.EPSILON * Math.max(1, time) * 4 < target.seconds) throw new RangeError(`Hit ${hit.id} precedes its complete target.`);
    // A nearest-frame accent can land before the last carrier is drawn.
    let frame = Math.round(time * fps);
    if (frame / fps < target.seconds) frame++;
    if (!Number.isSafeInteger(frame)) throw new RangeError('Invalid hit frame.');
    return { id: hit.id, targetId: target.targetId, sourceIds: [...target.sourceIds], time, frame };
  }).sort((a, b) => a.time - b.time);

  const groups = [];
  for (const { frame, ...hit } of ordered) {
    if (groups.at(-1)?.frame !== frame) groups.push({ frame, hits: [] });
    groups.at(-1).hits.push(hit);
  }
  return groups;
}

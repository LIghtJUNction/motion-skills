// Pure pose sampling for one finite, predetermined selection.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = v => { const u = clamp(v); return u * u * u * (u * (u * 6 - 15) + 10); };
const finite = (value, name) => { if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite.`); return value; };
const point = (value, name) => {
  if (!Array.isArray(value) || value.length !== 2) throw new TypeError(`${name} must contain two coordinates.`);
  return value.map((v, i) => finite(v, `${name}[${i}]`));
};

export function createSelectionReel({items, selectedId, fromIndex = 0, axis = 'y', origin, destination,
  pitch, visibleRadius = 2.5, targetScale = 1, timing, reducedMotion = false} = {}) {
  if (!Array.isArray(items) || items.length === 0 || items.some(item =>
    !item || typeof item.id !== 'string' || !item.id.trim() || typeof item.label !== 'string' || !item.label.trim())) {
    throw new TypeError('items must contain nonempty string IDs and labels.');
  }
  if (new Set(items.map(item => item.id)).size !== items.length) throw new TypeError('Candidate IDs must be unique.');
  const candidates = items.map(({id, label}) => ({id, label}));
  const chosen = candidates.findIndex(item => item.id === selectedId);
  if (chosen < 0) throw new TypeError('selectedId must identify a candidate.');
  if (!Number.isInteger(fromIndex) || fromIndex < 0 || fromIndex >= candidates.length) throw new RangeError('fromIndex is outside the candidate array.');
  if (!['x', 'y'].includes(axis)) throw new TypeError('axis must be x or y.');
  const a = point(origin, 'origin'), b = point(destination, 'destination');
  for (const [name, value] of Object.entries({pitch, visibleRadius, targetScale})) {
    if (finite(value, name) <= 0) throw new RangeError(`${name} must be positive.`);
  }
  if (!timing) throw new TypeError('timing is required.');
  const {start, settle, transfer, end} = timing;
  for (const [name, value] of Object.entries({start, settle, transfer, end})) finite(value, name);
  if (!(start < settle && settle <= transfer && transfer < end)) throw new RangeError('Use start < settle <= transfer < end.');
  if (typeof reducedMotion !== 'boolean') throw new TypeError('reducedMotion must be boolean.');
  return seconds => {
    finite(seconds, 'seconds');
    const position = reducedMotion ? chosen : fromIndex + (chosen - fromIndex) * ease((seconds - start) / (settle - start));
    const committed = seconds >= settle;
    const transferred = seconds >= transfer;
    const p = reducedMotion ? 1 : ease((seconds - transfer) / (end - transfer));
    const closest = clamp(Math.round(position), 0, candidates.length - 1);
    const distance = Math.abs(closest - position);
    return {
      phase: transferred ? (seconds >= end || reducedMotion ? 'used' : 'transfer') : committed ? 'settled' : 'explore',
      position,
      preview: {...candidates[closest], opacity: clamp(1 - distance * 2.5)},
      selectedId: committed ? selectedId : null,
      items: candidates.map((item, index) => {
        const offset = index - position, d = Math.abs(offset);
        return {...item,
          x: a[0] + (axis === 'x' ? offset * pitch : 0),
          y: a[1] + (axis === 'y' ? offset * pitch : 0),
          scale: 1 - 0.22 * clamp(d),
          opacity: Math.pow(clamp(1 - d / visibleRadius), 1.3),
          visible: d < visibleRadius && !(transferred && item.id === selectedId),
        };
      }),
      hero: transferred ? {...candidates[chosen], x: a[0] + (b[0] - a[0]) * p,
        y: a[1] + (b[1] - a[1]) * p, scale: 1 + (targetScale - 1) * p, progress: p} : null,
    };
  };
}

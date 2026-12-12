import { motionTrack } from './motion-track.mjs';

// Map delivery seconds to source seconds within one continuous edit.
// motionTrack is monotone on each leg, so a moving leg has at most one
// crossing of a given source instant. A hold occupies an interval.
export function scoreClock(keys) {
  const sample = motionTrack(keys);
  const path = keys.map(([out, source]) => {
    if (out < 0 || source < 0) throw new RangeError('Clock times must be nonnegative.');
    return [out, source];
  });

  function visits(source) {
    if (!Number.isFinite(source) || source < 0) throw new RangeError('Expected finite nonnegative source seconds.');
    const hits = [];
    function record(start, end, incoming, outgoing) {
      const last = hits.at(-1);
      if (last && last.end === start) {
        last.end = end;
        last.outgoing = outgoing;
      } else {
        hits.push({ start, end, incoming, outgoing });
      }
    }

    for (let i = 1; i < path.length; i++) {
      const [t0, a] = path[i - 1], [t1, b] = path[i];
      if (source < Math.min(a, b) || source > Math.max(a, b)) continue;
      const direction = Math.sign(b - a);
      if (a === b) record(t0, t1, 0, 0);
      else if (source === a) record(t0, t0, 0, direction);
      else if (source === b) record(t1, t1, direction, 0);
      else {
        // Invert the same curve used by the renderer, including easing.
        let lo = t0, hi = t1;
        for (let step = 0; step < 60; step++) {
          const mid = lo + (hi - lo) / 2;
          if (mid === lo || mid === hi) break;
          const delta = sample(mid).value - source;
          if (!delta) { lo = hi = mid; break; }
          if (delta * direction < 0) lo = mid;
          else hi = mid;
        }
        const at = lo + (hi - lo) / 2;
        record(at, at, direction, direction);
      }
    }
    return hits;
  }
  return { sample, visits };
}

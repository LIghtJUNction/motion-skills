/** Pure event feedback. Time is seconds; speed is coordinate units per second. */
function finite(value, name) {
  if (!Number.isFinite(value)) throw new TypeError(`${name} must be finite`);
  return value;
}
function nonnegative(value, name) {
  finite(value, name);
  if (value < 0) throw new RangeError(`${name} must not be negative`);
  return value;
}
function point(value, name) {
  if (!value || typeof value !== 'object') throw new TypeError(`${name} must have x and y`);
  return { x: finite(value.x, `${name}.x`), y: finite(value.y, `${name}.y`) };
}
function unit(value, name) {
  finite(value, name);
  if (value < 0 || value > 1) throw new RangeError(`${name} must be in [0, 1]`);
  return value;
}
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => value * value * (3 - 2 * value);

export function selectionAt(time, {
  eventTime, selectedUntil = Infinity, settleDuration = 0.12, reducedMotion = false,
}) {
  finite(time, 'time');
  finite(eventTime, 'eventTime');
  nonnegative(settleDuration, 'settleDuration');
  if (selectedUntil !== Infinity) finite(selectedUntil, 'selectedUntil');
  if (selectedUntil < eventTime) throw new RangeError('selectedUntil must not precede eventTime');
  const selected = time >= eventTime && time < selectedUntil;
  const fill = selected ? (reducedMotion || settleDuration === 0 ? 1 : smooth(clamp((time - eventTime) / settleDuration))) : 0;
  return { selected, fill, settled: !selected || fill === 1 };
}

export function waveAt(position, time, {
  origin, eventTime, speed, attack = 0.06, decay = 0.35, amplitude = 0.35, reducedMotion = false,
}) {
  const p = point(position, 'position');
  const o = point(origin, 'origin');
  finite(time, 'time');
  finite(eventTime, 'eventTime');
  finite(speed, 'speed');
  if (speed <= 0) throw new RangeError('speed must be positive');
  nonnegative(attack, 'attack');
  finite(decay, 'decay');
  if (decay <= 0) throw new RangeError('decay must be positive');
  unit(amplitude, 'amplitude');
  if (reducedMotion) return 0;
  const age = time - eventTime - Math.hypot(p.x - o.x, p.y - o.y) / speed;
  if (age < 0 || age >= attack + decay) return 0;
  const envelope = attack > 0 && age < attack ? smooth(age / attack) : 1 - smooth(clamp((age - attack) / decay));
  return amplitude * envelope;
}

export function fieldAt(points, time, events, { limit = 0.4, maxEvents = 4, reducedMotion = false } = {}) {
  if (!Array.isArray(points) || !Array.isArray(events)) throw new TypeError('points and events must be arrays');
  finite(time, 'time');
  unit(limit, 'limit');
  if (!Number.isInteger(maxEvents) || maxEvents < 1) throw new RangeError('maxEvents must be a positive integer');
  const active = events.map((event, index) => {
    if (!event || typeof event !== 'object') throw new TypeError('each event must be an object');
    finite(event.eventTime, 'event.eventTime');
    return { event, index };
  }).filter(({ event }) => event.eventTime <= time)
    .sort((a, b) => b.event.eventTime - a.event.eventTime || b.index - a.index)
    .slice(0, maxEvents);
  return points.map(position => {
    point(position, 'position');
    let intensity = 0;
    for (const { event } of active) intensity += waveAt(position, time, {
      ...event, reducedMotion: reducedMotion || event.reducedMotion,
    });
    return Math.min(limit, intensity);
  });
}

/** Deterministic 2D material handoff; all time values are seconds. */
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const finite = (x, label) => {
  if (!Number.isFinite(x)) throw new TypeError(`${label} must be finite.`);
  return x;
};
const vector = (x, label) => {
  if (!Array.isArray(x) || x.length !== 2 || !x.every(Number.isFinite)) {
    throw new TypeError(`${label} must contain two finite numbers.`);
  }
  return [...x];
};
const name = (x, label) => {
  if (typeof x !== 'string' || !x.trim()) throw new TypeError(`${label} is required.`);
  return x;
};

export function compileMaterialEvent(spec) {
  const id = name(spec?.id, 'Event id');
  if (!Array.isArray(spec.phases) || !spec.phases.length) throw new TypeError('Define at least one phase.');
  let end = 0;
  const phaseIds = new Set();
  const phases = spec.phases.map((phase, index) => {
    const id = name(phase.id, 'Phase id'), duration = finite(phase.duration, 'Phase duration');
    if (duration <= 0 || phaseIds.has(id)) throw new RangeError('Phase durations must be positive and ids unique.');
    phaseIds.add(id);
    const start = end;
    end += duration;
    finite(end, 'Event duration');
    return { id, index, start, end, duration };
  });
  const fragmentIds = new Set();
  if (spec.fragments !== undefined && !Array.isArray(spec.fragments)) throw new TypeError('Fragments must be an array.');
  const fragments = (spec.fragments ?? []).map(fragment => {
    const fragmentId = name(fragment.id, 'Fragment id');
    if (fragmentIds.has(fragmentId)) throw new RangeError('Fragment ids must be unique.');
    fragmentIds.add(fragmentId);
    const u = finite(fragment.u, 'Material coordinate');
    const phase = phases.find(item => item.id === fragment.detach?.phase);
    const progress = finite(fragment.detach?.progress, 'Detachment progress');
    if (!phase || u < 0 || u > 1 || progress < 0 || progress > 1) {
      throw new RangeError('Detachment needs a known phase and coordinates in [0, 1].');
    }
    const lifetime = finite(fragment.lifetime, 'Fragment lifetime');
    const fade = finite(fragment.fade ?? Math.min(0.35, lifetime), 'Fade duration');
    const drag = finite(fragment.drag ?? 0, 'Drag');
    if (lifetime <= 0 || fade < 0 || fade > lifetime || drag < 0) {
      throw new RangeError('Require positive lifetime, fade within lifetime, and nonnegative drag.');
    }
    return {
      id: `${id}/${fragmentId}`, u, birth: phase.start + progress * phase.duration, lifetime, fade, drag,
      impulse: vector(fragment.impulse ?? [0, 0], 'Impulse'),
      acceleration: vector(fragment.acceleration ?? [0, 0], 'Acceleration'),
    };
  });
  return { id, phases, duration: end, fragments };
}

export function phaseAt(event, seconds) {
  const t = clamp(finite(seconds, 'Time'), 0, event.duration);
  const phase = event.phases.find(item => t < item.end) ?? event.phases.at(-1);
  return { ...phase, seconds: t, u: (t - phase.start) / phase.duration };
}

export function sampleMaterialEvent(event, seconds, sourceAt) {
  if (typeof sourceAt !== 'function') throw new TypeError('Provide sourceAt(u, seconds).');
  const phase = phaseAt(event, seconds), t = phase.seconds;
  const fragments = event.fragments.map(fragment => {
    const attached = t < fragment.birth;
    const source = sourceAt(fragment.u, attached ? t : fragment.birth);
    const origin = vector(source?.position, 'Source position');
    const inherited = vector(source?.velocity, 'Source velocity');
    if (attached) return { id: fragment.id, u: fragment.u, state: 'attached', birth: fragment.birth,
      age: 0, position: origin, velocity: inherited, opacity: 1 };
    const age = clamp(t - fragment.birth, 0, fragment.lifetime);
    const expired = t - fragment.birth >= fragment.lifetime;
    const initial = inherited.map((value, i) => value + fragment.impulse[i]);
    const x = fragment.drag * age;
    const decay = Math.exp(-x);
    const distance = fragment.drag === 0 ? age : -Math.expm1(-x) / fragment.drag;
    const accelerationDistance = fragment.drag === 0 ? age * age / 2 : Math.abs(x) < 1e-4
      ? age * age * (0.5 - x / 6 + x * x / 24) : (age - distance) / fragment.drag;
    const position = origin.map((value, i) => value + initial[i] * distance + fragment.acceleration[i] * accelerationDistance);
    const velocity = initial.map((value, i) => expired ? 0 : value * decay + fragment.acceleration[i] * distance);
    const fade = fragment.fade === 0 ? 1 : clamp((fragment.lifetime - age) / fragment.fade, 0, 1);
    return { id: fragment.id, u: fragment.u, state: expired ? 'expired' : 'detached', birth: fragment.birth,
      age, position, velocity, opacity: expired ? 0 : fade * fade * (3 - 2 * fade) };
  });
  return { id: event.id, seconds: t, progress: t / event.duration, phase, fragments };
}

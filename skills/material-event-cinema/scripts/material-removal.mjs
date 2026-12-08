/** Sample-based material removal in 3D. Times are seconds; units are caller-defined. */
const finite = (value, label) => {
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be finite.`);
  return value;
};
const vector = (value, label) => {
  if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) {
    throw new TypeError(`${label} must contain three finite numbers.`);
  }
  return [...value];
};
const name = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${label} is required.`);
  return value;
};
const clamp = value => Math.max(0, Math.min(1, value));
const staticSource = position => ({ position, velocity: [0, 0, 0] });

export function compileMaterialRemoval(spec) {
  const id = name(spec?.id, 'Removal id');
  const start = finite(spec.start ?? 0, 'Start');
  const duration = finite(spec.duration, 'Duration');
  const lifetime = finite(spec.lifetime ?? 1.5, 'Debris lifetime');
  const fade = finite(spec.fade ?? Math.min(0.25, lifetime), 'Fade duration');
  if (start < 0 || duration <= 0 || lifetime <= 0 || fade < 0 || fade > lifetime) {
    throw new RangeError('Require nonnegative start, positive duration and lifetime, and fade within lifetime.');
  }
  finite(start + duration + lifetime, 'End time');
  const acceleration = Object.freeze(vector(spec.acceleration ?? [0, 0, 0], 'Acceleration'));
  if (!Array.isArray(spec.samples) || !spec.samples.length) throw new TypeError('Define at least one stock sample.');
  const ids = new Set();
  const samples = spec.samples.map(sample => {
    const sampleId = name(sample?.id, 'Sample id');
    if (ids.has(sampleId)) throw new RangeError('Stock sample ids must be unique.');
    ids.add(sampleId);
    if (typeof sample.retained !== 'boolean') throw new TypeError('Declare retained for each stock sample.');
    const position = Object.freeze(vector(sample.position, 'Material position'));
    const impulse = Object.freeze(vector(sample.impulse ?? [0, 0, 0], 'Impulse'));
    let removeAt = null;
    if (sample.retained) {
      if (sample.remove !== undefined || impulse.some(value => value !== 0)) {
        throw new RangeError('Retained material cannot have a removal time or impulse.');
      }
    } else {
      const remove = finite(sample.remove, 'Removal progress');
      if (remove < 0 || remove > 1) throw new RangeError('Removal progress must be within [0, 1].');
      removeAt = start + duration * remove;
    }
    return Object.freeze({ id: sampleId, position, retained: sample.retained, removeAt, impulse });
  });
  return Object.freeze({ id, start, duration, lifetime, fade, acceleration, samples: Object.freeze(samples) });
}

export function sampleMaterialRemoval(plan, seconds, sourceAt = staticSource) {
  const t = finite(seconds, 'Time');
  if (typeof sourceAt !== 'function') throw new TypeError('sourceAt must be a function.');
  const samples = plan.samples.map(sample => {
    const onSolid = sample.retained || t < sample.removeAt;
    const source = sourceAt(sample.position, onSolid ? t : sample.removeAt, sample.id);
    const origin = vector(source?.position, 'Source position');
    const inherited = vector(source?.velocity, 'Source velocity');
    if (onSolid) {
      return { id: sample.id, state: sample.retained ? 'retained' : 'attached',
        removeAt: sample.removeAt, age: 0, position: origin, velocity: inherited, opacity: 1 };
    }
    const elapsed = t - sample.removeAt;
    const age = Math.min(elapsed, plan.lifetime);
    const expired = elapsed >= plan.lifetime;
    const initial = inherited.map((value, i) => finite(value + sample.impulse[i], 'Release velocity'));
    const position = origin.map((value, i) => finite(
      value + initial[i] * age + 0.5 * plan.acceleration[i] * age * age, 'Debris position'));
    const velocity = initial.map((value, i) => expired ? 0 : finite(value + plan.acceleration[i] * age, 'Debris velocity'));
    const f = plan.fade === 0 ? 1 : clamp((plan.lifetime - age) / plan.fade);
    return { id: sample.id, state: expired ? 'expired' : 'debris', removeAt: sample.removeAt,
      age, position, velocity, opacity: expired ? 0 : f * f * (3 - 2 * f) };
  });
  return { id: plan.id, seconds: t, progress: clamp((t - plan.start) / plan.duration), samples };
}

/** Semantic landmarks; group dense removals into a passage instead of sounding every grain. */
export function removalEvents(plan) {
  return plan.samples.filter(sample => !sample.retained)
    .map(sample => ({ id: `${plan.id}/${sample.id}/remove`, type: 'material-remove',
      subjectId: plan.id, sampleId: sample.id, at: sample.removeAt }))
    .sort((a, b) => a.at - b.at || a.sampleId.localeCompare(b.sampleId, 'en'));
}

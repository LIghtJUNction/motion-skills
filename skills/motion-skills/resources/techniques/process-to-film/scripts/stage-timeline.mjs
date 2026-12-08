/**
 * Compile component construction intervals measured in seconds.
 * Renderer state (view mode, materials, lighting and camera) stays separate.
 * Dependencies must be complete before a dependent interval starts.
 */
export function compileConstruction({ duration, steps }) {
  finiteNumber(duration, 'duration');
  if (duration < 0) throw new RangeError('duration must be non-negative');
  if (!Array.isArray(steps)) throw new TypeError('steps must be an array');

  const byId = new Map();
  const compiledSteps = steps.map((step) => {
    if (!step || typeof step.id !== 'string' || step.id.length === 0) {
      throw new TypeError('each step must have a non-empty string id');
    }
    const { id, start, end } = step;
    if (byId.has(id)) throw new Error(`duplicate step id: ${id}`);
    finiteNumber(start, `${id}.start`);
    finiteNumber(end, `${id}.end`);
    if (start < 0 || end < start || end > duration) {
      throw new RangeError(`${id} must satisfy 0 <= start <= end <= duration`);
    }
    const after = step.after === undefined ? [] : step.after;
    if (!Array.isArray(after)) throw new TypeError(`${id}.after must be an array`);
    const copy = Object.freeze({ id, start, end, after: Object.freeze([...after]) });
    byId.set(id, copy);
    return copy;
  });

  for (const step of compiledSteps) {
    for (const dependency of step.after) {
      if (!byId.has(dependency)) {
        throw new Error(`${step.id} has unknown dependency: ${String(dependency)}`);
      }
    }
  }

  const visiting = new Set();
  const visited = new Set();
  function visit(step) {
    if (visiting.has(step.id)) throw new Error(`dependency cycle at: ${step.id}`);
    if (visited.has(step.id)) return;
    visiting.add(step.id);
    for (const dependency of step.after) visit(byId.get(dependency));
    visiting.delete(step.id);
    visited.add(step.id);
  }
  for (const step of compiledSteps) visit(step);

  for (const step of compiledSteps) {
    for (const dependency of step.after) {
      if (byId.get(dependency).end > step.start) {
        throw new RangeError(`${step.id} starts before dependency ${dependency} ends`);
      }
    }
  }

  return Object.freeze({ duration, steps: Object.freeze(compiledSteps) });
}

/**
 * Sample directly at any finite time, independent of previous samples or FPS.
 * Time is clamped to [0, duration]. Arrays retain the input step order.
 * Positive intervals are active on [start, end); zero-length intervals complete
 * immediately at start and are never active. Progress uses smoothstep.
 */
export function sampleConstruction(compiled, time) {
  finiteNumber(time, 'time');
  const clampedTime = Math.min(compiled.duration, Math.max(0, time));
  const active = [];
  const completed = [];
  const progress = Object.fromEntries(compiled.steps.map(({ id, start, end }) => {
    let value;
    if (clampedTime >= end) {
      value = 1;
      completed.push(id);
    } else if (clampedTime < start) {
      value = 0;
    } else {
      const u = (clampedTime - start) / (end - start);
      value = u * u * (3 - 2 * u);
      active.push(id);
    }
    return [id, value];
  }));
  return { time: clampedTime, progress, active, completed };
}

function finiteNumber(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number`);
  }
}

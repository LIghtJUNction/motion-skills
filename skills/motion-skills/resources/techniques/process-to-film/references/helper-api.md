# Construction clock

Use `scripts/stage-timeline.mjs` to schedule construction groups in absolute seconds. The module uses no dependencies and exports two functions. It deliberately leaves diagnostic modes, material response, camera state and rendering to the scene author.

```js
import { compileConstruction, sampleConstruction } from '../scripts/stage-timeline.mjs';

const build = compileConstruction({
  duration: 8,
  steps: [
    { id: 'structure', start: 0.4, end: 2.2 },
    { id: 'surface', start: 2.2, end: 4.1, after: ['structure'] },
    { id: 'detail', start: 4.1, end: 5.6, after: ['surface'] },
  ],
});
const state = sampleConstruction(build, 3);
// Use state.progress.surface to drive this project's authored surface action.
// Supply final geometry, paths, units and settled transforms in the renderer.
```

The numbers are a technical example. Choose the real schedule from the subject and required duration. Independent steps may overlap. An `after` dependency requires its predecessor to be complete before the dependent step starts; remove that dependency only when simultaneous construction is intentional and valid.

## compileConstruction

Accept `{duration, steps}`. `duration`, `start` and `end` are finite numbers in seconds, with `0 <= start <= end <= duration`. Give each step a unique nonempty string `id`. Optional `after` contains predecessor IDs from the same plan. Steps may be supplied in any order.

Reject missing dependencies, cycles, duplicate IDs, invalid times and starts earlier than a predecessor's end. Return a copied, frozen plan without changing the input. Compilation does not check geometry, collisions, camera reachability or the truth of a captured production history.

## sampleConstruction

Accept a compiled plan and any finite `time` in seconds. Clamp time to `[0, duration]`. Return:

```text
{ time, progress: { stepId: value }, active: [stepId], completed: [stepId] }
```

For positive-duration steps, return zero before `start`, smoothstep progress `3u² - 2u³` during the interval, and one at and after `end`. Mark the step active on `[start, end)`. Complete a zero-duration step immediately at `start`; it is never active. Preserve input order in the returned ID arrays.

Sample directly from the clock on every frame. Do not increment progress by frame count, integrate a prior sample or mutate the compiled plan. The helper guarantees reproducible progress for equal timestamps; the scene must apply the same discipline to geometry, visibility, lights and camera. Reset all properties on every seek, including properties that were true in a later state.

## Verification

Run `node --test scripts/stage-timeline.test.mjs` from this skill's directory. The tests cover dependency ordering, cycles, missing IDs, endpoints, instantaneous steps, invalid times, input immutability and arbitrary seeks at shared timestamps across different frame rates. Inspect the scene and encoded output separately for clearance, visual continuity and pace.

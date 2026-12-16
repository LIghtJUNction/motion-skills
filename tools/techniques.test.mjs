import test from 'node:test';
import assert from 'node:assert/strict';
import { counterPush } from '../skills/soft-type-reveals/scripts/type-motion.mjs';
import { sharedEvidenceTime, sampleStep, completionVisual } from '../skills/synchronized-comparison/scripts/comparison.mjs';
import { planActionEdit } from '../skills/palette-led-montage/scripts/action-edit.mjs';
import { compilePlan } from '../skills/motion-skills/scripts/production-plan.mjs';
import { traceStroke } from '../skills/palette-led-montage/scripts/logo-motion.mjs';
import { reactionTicks, cursorPoint, projectPoint as uiPoint, eventStage, planFeatureCuts } from '../skills/cursor-led-ui-demo/scripts/ui-demo.mjs';
import { scanState, probeX, traceUntil, integrateWindow } from '../skills/causal-scan-trace/scripts/scan-trace.mjs';
import { normalizeFieldValue, seedParticles, advectParticles, buildFlowCache } from '../skills/field-flow-overlay/scripts/field-flow.mjs';
import { fitBounds, cameraAt, projectPoint as atlasPoint } from '../skills/semantic-atlas-camera/scripts/atlas-camera.mjs';
import { selectionAt, waveAt, fieldAt } from '../skills/reactive-icon-field/scripts/reactive-field.mjs';
import { createCanvas } from '@napi-rs/canvas';
import { compositeCaption } from '../skills/motion-skills/scripts/caption-cue.mjs';
import { drawForegroundSwap } from '../skills/motion-skills/scripts/foreground-swap.mjs';
import { motionTrack } from '../skills/motion-skills/scripts/motion-track.mjs';
import { readControl, drawControlledScene } from '../skills/layered-mask-reveal/scripts/scene-control.mjs';
import { maskTrack, paintMaskBeat } from '../skills/layered-mask-reveal/scripts/mask-beats.mjs';
import { revealAlpha, halfPlaneCoverage, rotatingSweep, longestClearHold, projectPoint as maskPoint, unprojectPoint } from '../skills/layered-mask-reveal/scripts/coverage.mjs';
import { polarityCoverage } from '../skills/figure-ground-inversion/scripts/polarity.mjs';

import { createCellField, lightCell, planeShadow } from '../skills/abstract-field-sculpture/scripts/cell-light.mjs';
import { axialDeform, localControlDeform } from '../skills/cinematic-point-cloud/scripts/rest-deformation.mjs';

const near = (a, b, tolerance = 1e-10) => assert(Math.abs(a - b) <= tolerance, `${a} differs from ${b}`);

test('a lyric counter holds its reading pose, pins the opening and clears every corner', () => {
  const shot = { width: 360, height: 640, x: 91, y: 460, radius: 38, start: 2, end: 3 };
  const hold = { scale: 1, dx: 0, dy: 0, visible: true };
  assert.deepEqual(counterPush(2, shot), hold);
  assert.deepEqual(counterPush(2.9, { ...shot, reducedMotion: true }), hold);
  assert.deepEqual(counterPush(3, { ...shot, reducedMotion: true }), { ...hold, visible: false });
  const mid = counterPush(2.5, shot);
  const last = counterPush(3, shot);
  assert(mid.visible && !last.visible && mid.scale > 1 && mid.scale < last.scale);
  near(shot.x * mid.scale + mid.dx, shot.x);
  near(shot.y * mid.scale + mid.dy, shot.y);
  for (const x of [0, shot.width]) for (const y of [0, shot.height]) {
    assert(Math.hypot(x - shot.x, y - shot.y) <= last.scale * shot.radius + 1e-9);
  }
  assert.deepEqual(counterPush(2.5, shot), mid);
  for (const change of [{ radius: 0 }, { x: -1 }, { y: NaN }, { end: 2 }]) {
    assert.throws(() => counterPush(2, { ...shot, ...change }));
  }
});

test('a drawing tip and its visible stroke agree by length through corners and pen stops', () => {
  const points = [[0, 0], [0, 0], [0, 6], [8, 6], [8, 6]];
  const before = structuredClone(points);
  const sample = p => traceStroke(points, p);
  assert.deepEqual(sample(1).prefix, [[0, 0], [0, 6], [8, 6]]);
  assert.deepEqual(sample(0), { prefix: [[0, 0]], tip: [0, 0], angle: Math.PI / 2 });
  assert.deepEqual(sample(6 / 14), { prefix: [[0, 0], [0, 6]], tip: [0, 6], angle: Math.PI / 2 });
  assert.deepEqual(sample(0.5), { prefix: [[0, 0], [0, 6], [1, 6]], tip: [1, 6], angle: 0 });
  assert.deepEqual(points, before);
  const corner = traceStroke([[0, 0], [7, 0], [7, 18]], 7 / 25);
  assert.deepEqual(corner.tip, [7, 0]);
  assert.equal(corner.angle, 0);
  for (const path of [[], [[1, 1], [1, 1]], [[0, 1], [NaN, 1]], [[1, 2], null]]) {
    assert.throws(() => traceStroke(path, 0.5));
  }
  for (const p of [NaN, -1, 1.001]) assert.throws(() => sample(p));
});

test('reaction drawings keep their phase through rest, re-grab, reversal and a skipped frame', () => {
  const plan = { motion: [[0, 0.09], [3.09]], motionHz: 10, accentHz: 4 };
  const sample = t => reactionTicks(t, plan);
  assert.deepEqual(sample(3.11), { motionTick: 1, accentTick: 12 });
  assert.deepEqual(sample(0.09), { motionTick: 0, accentTick: 0 });
  assert.deepEqual(sample(3.09), { motionTick: 0, accentTick: 12 });
  assert.equal(sample(3.1).motionTick, 1);
  assert.equal(sample(3.0999).motionTick, 0);
  assert.deepEqual(sample(4), { motionTick: 10, accentTick: 16 });
  assert.deepEqual(reactionTicks(4, { ...plan, reducedMotion: true }), { motionTick: 0, accentTick: 0 });
  assert.deepEqual(reactionTicks(4, { motion: [], motionHz: 9 }), { motionTick: 0, accentTick: 0 });

  // Cross a selection boundary and reverse within one exposure.
  const contact = [7, 8, 7].map((x, i) => ({
    x, selected: x >= 8, ...reactionTicks(i / 120, { motion: [[0]], motionHz: 10 }),
  }));
  assert.deepEqual(contact.map(f => f.selected), [false, true, false]);
  assert.deepEqual(contact.map(f => f.motionTick), [0, 0, 0]);
});

test('drawing times are independent of refresh rate and do not drift during idle frames', () => {
  const plan = { motion: [[0.1, 0.6], [0.8, 1.3]], motionHz: 9, accentHz: 7 };
  for (const fps of [60, 90, 120, 144]) {
    for (let i = 0; i < 2 * fps; i++) {
      const live = Math.min(5 * fps, Math.max(0, 10 * i - fps)) +
        Math.min(5 * fps, Math.max(0, 10 * i - 8 * fps));
      assert.deepEqual(reactionTicks(i / fps, plan), {
        motionTick: Math.floor(9 * live / (10 * fps)), accentTick: Math.floor(7 * i / fps),
      });
    }
  }
  for (const motion of [[[1], [2]], [[1, 2], [1.5, 3]], [[0, 0]], [[-1, 0]], [[NaN]], [[0, Infinity]]]) {
    assert.throws(() => reactionTicks(1, { ...plan, motion }));
  }
  for (const bad of [{ motionHz: 0 }, { motionHz: NaN }, { accentHz: -2 }, { reducedMotion: 'no' }]) {
    assert.throws(() => reactionTicks(1, { ...plan, ...bad }));
  }
});

test('complementary masks preserve both field polarities and expose sampling limits', () => {
  for (const field of [0, 1]) {
    assert.equal(polarityCoverage(0, field), field);
    assert.equal(polarityCoverage(1, field), 1 - field);
  }
  for (const subject of [0, 0.25, 0.75, 1]) assert.equal(polarityCoverage(subject, 0.5), 0.5);
  // A shared binary edge disappears; mixing independently averaged coverages does not.
  const sharedEdge = [[0, 0], [1, 1]];
  assert.equal(sharedEdge.reduce((sum, pair) => sum + polarityCoverage(...pair), 0) / 2, 0);
  assert.equal(polarityCoverage(0.5, 0.5), 0.5);
  for (const invalid of [-0.01, 1.01, NaN, Infinity]) assert.throws(() => polarityCoverage(invalid, 0), /Coverage/);
});

test('reveal coverage stays on the same subject points under camera changes', () => {
  const boundary = { normal: [3, 4], offset: 0.4, feather: 0.2 };
  const poses = [[1, 0, 0, 1, 0, 0], [0, 2, -2, 0, 340, 85], [1.2, 0.1, 0.3, -0.8, 20, 40], [0.00001, 0, 0, 0.00001, 0, 0]];
  for (const local of [[-1, 0], [0.2, 0.35], [0.9, 0.8]]) {
    const expected = halfPlaneCoverage(local, boundary);
    for (const pose of poses) {
      const recovered = unprojectPoint(maskPoint(local, pose), pose);
      near(halfPlaneCoverage(recovered, boundary), expected);
    }
    near(halfPlaneCoverage(local, { ...boundary, normal: [30, 40] }), expected);
  }
});

test('calibrate a filmed drag against its stops and ignore cross-axis jitter', () => {
  const sample = p => readControl(p, [80, 120], [80, 20]);
  assert.equal(sample([78, 70]), 0.5);
  assert.equal(sample([82, 70]), 0.5);
  assert.equal(sample([80, 145]), 0);
  assert.equal(sample([80, 18]), 1);
  assert.equal(readControl([5, 3], [0, 0], [8, 8]), 0.5);
  assert.throws(() => readControl([0, 0], [2, 2], [2, 2]), /distinct/);
  assert.throws(() => sample([0, NaN]), /finite/);
});

test('the moving insert passes behind two cutouts while the hand covers the control', () => {
  const canvas = () => createCanvas(8, 2);
  function paint(color, x = 0, w = 8) {
    const layer = canvas(), c = layer.getContext('2d');
    c.fillStyle = color;
    c.fillRect(x, 0, w, 2);
    return layer;
  }
  const shot = {
    base: paint('#000'), alternate: paint('#fff'),
    insert: paint('#f00', 0, 3), from: [0, 0], to: [4, 0],
    foreground: [paint('#0f0', 2, 1), paint('#00f', 4, 1)],
    hand: paint('#ff0', 7, 1),
    control(c, u) {
      c.fillStyle = '#0ff';
      c.fillRect(6, 0, u * 4, 1);
      c.translate(11, 0);
    }
  };
  const c = canvas().getContext('2d');
  const pixel = x => [...c.getImageData(x, 0, 1, 1).data].slice(0, 3);
  const drive = motionTrack([[0, 0], [1, 1], [1.3, 1], [2.3, 0]]);
  const draw = (t, overrides) => drawControlledScene(c, { ...shot, value: drive(t).value, ...overrides });
  draw(0.5, { opacity: 1 });
  near(pixel(0)[0], 128, 1);
  assert.deepEqual(pixel(2), [0, 255, 0]);
  assert.deepEqual(pixel(3), [255, 0, 0]);
  assert.deepEqual(pixel(4), [0, 0, 255]);
  assert.deepEqual(pixel(6), [0, 255, 255]);
  assert.deepEqual(pixel(7), [255, 255, 0]);
  for (const t of [1, 1.3, 1.1]) {
    draw(t);
    assert.deepEqual(pixel(3), [255, 255, 255]);
    assert.deepEqual(pixel(5), [255, 0, 0]);
  }
  const bars = [paint('#0f0', 6, 1), paint('#00f', 7, 1)];
  draw(1, { foreground: bars, controlAfter: 1, hand: null });
  assert.deepEqual(pixel(6), [0, 255, 255]);
  assert.deepEqual(pixel(7), [0, 0, 255]);
  draw(1, { travel: [0, 1], to: [4, 1] });
  assert.deepEqual(pixel(0), [255, 255, 255]);
  assert.deepEqual([...c.getImageData(0, 1, 1, 1).data], [255, 0, 0, 255]);
  assert.throws(() => draw(0, { controlAfter: 3 }), /controlAfter/);
  assert.throws(() => draw(0, { travel: [0, 1.2] }), /travel/);
  draw(1.1, { reducedMotion: true });
  assert.deepEqual(pixel(5), [255, 255, 255]);
  draw(2.3);
  assert.deepEqual(pixel(0), [0, 0, 0]);
  assert.deepEqual(pixel(5), [0, 0, 0]);
  assert.throws(() => draw(0, { foreground: [createCanvas(4, 2)] }), /same size/);
  assert.throws(() => draw(0, { value: -0.1 }), /value/);
});

test('closed coverage cannot leak content and softened boundaries preserve alpha', () => {
  for (const opacity of [0, 0.25, 1]) {
    assert.equal(revealAlpha(opacity, 0, 1), 0);
    assert.equal(revealAlpha(opacity, 1, 0), 0);
    assert.equal(revealAlpha(opacity, 1, 1), opacity);
  }
  assert.equal(halfPlaneCoverage([-2, 0]), 1);
  assert.equal(halfPlaneCoverage([2, 0]), 0);
  const edge = halfPlaneCoverage([0, 2], { feather: 0.1 });
  assert.equal(edge, 0.5);
  assert.equal(revealAlpha(0.5, edge, 1), 0.25);
  assert.throws(() => revealAlpha(1, -0.1, 1), /coverage/);
  assert.throws(() => halfPlaneCoverage([0, 0], { normal: [0, 0] }), /normal/);
  assert.throws(() => unprojectPoint([0, 0], [1, 2, 2, 4, 0, 0]), /degenerate/);
});

test('mask cues hold until the next attack, seek independently and group sub-frame hits', () => {
  const cues = [[0.116, ['left']], [0.202, ['right']], [0.45, ['right', 'left']], [0.7, []], [1, 'full']];
  const at = maskTrack(cues, 30);
  assert.deepEqual(at(2), []);
  assert.deepEqual(at(3), ['left']);
  assert.deepEqual(at(5), ['left']);
  assert.deepEqual(at(6), ['right']);
  assert.deepEqual(at(14), ['right', 'left']);
  assert.deepEqual(at(21), []);
  assert.equal(at(300), 'full');
  assert.deepEqual(at(6), ['right']);
  assert.equal(maskTrack(cues, 30, { reducedMotion: true })(0), 'full');
  assert.throws(() => maskTrack([[0.1, ['a']], [0.105, ['b']]], 30), /share a frame/);
  assert.throws(() => maskTrack([[0.1, []], [0, []]], 30), /Order/);
  assert.throws(() => maskTrack(cues, 0), /frame rate/);
  assert.throws(() => at(-1), /index/);
});

test('mask beats restore the previous region, preserve occluders and blend shared soft edges once', () => {
  const ctx = createCanvas(4, 1).getContext('2d');
  const plate = (rgb, alpha = [255, 255, 255, 255]) => {
    const image = ctx.createImageData(4, 1);
    alpha.forEach((value, i) => image.data.set([...rgb, value], 4 * i));
    return image;
  };
  const gray = [20, 20, 20], red = [220, 10, 0];
  const base = plate(gray), color = plate(red), output = ctx.createImageData(4, 1);
  const masks = new Map([['a', plate(gray, [255, 128, 0, 0])], ['b', plate(red, [0, 128, 255, 0])]]);
  const draw = show => paintMaskBeat(output, { base, color, masks }, show).data;
  assert.deepEqual(draw(['a']).slice(0, 4), color.data.slice(0, 4));
  assert.deepEqual(draw(['b']).slice(0, 4), base.data.slice(0, 4));
  assert.deepEqual([...draw(['a', 'b'])], [...red, 255, 120, 15, 10, 255, ...red, 255, ...gray, 255]);
  assert.deepEqual(draw('full'), color.data);
  assert.deepEqual(draw([]), base.data);
  masks.set('wrong crop', ctx.createImageData(2, 2));
  assert.throws(() => draw(['wrong crop']), /matching/);
  assert.throws(() => draw(['unknown']), /unknown/);
  assert.throws(() => paintMaskBeat(base, { base, color, masks }, ['a']), /separate/);
});

test('a rotating mask follows its pivot, separates rays and closes on the requested cycle', () => {
  const options = { pivot: [4, -2], phase: 0, halfAngle: Math.PI / 6 };
  const east = rotatingSweep(options);
  assert.equal(east(4, -2), 0);
  assert.equal(east(7, -2), 1);
  assert.equal(east(1, -2), 0);
  assert.equal(east(4, 7), 0);
  assert.equal(rotatingSweep({ ...options, phase: 0.25 })(4, 7), 1);
  assert.equal(rotatingSweep({ ...options, phase: -0.25 })(4, -7), 1);
  const pair = rotatingSweep({ ...options, phase: 0.5, opposed: true });
  assert.equal(pair(7, -2), 0);
  assert.equal(pair(4, 4), 1);
  assert.equal(pair(4, -9), 1);
  for (const opposed of [true, false]) {
    const build = phase => rotatingSweep({ ...options, startAngle: -0.08, phase, opposed, feather: 0.2 });
    const previous = build(-0.125), later = build(2.875);
    for (let i = 0; i < 64; i++) {
      const x = 4 + Math.cos(i / 10), y = -2 + Math.sin(i / 10);
      near(previous(x, y), later(x, y));
    }
    near(build(-1e-8)(6, -1), build(1e-8)(6, -1), 1e-6);
  }
});

test('sweep feather tracks angle through the branch cut and remains registered across layers', () => {
  const options = { pivot: [0, 0], phase: 0, startAngle: Math.PI, halfAngle: Math.PI / 4, feather: 0.2 };
  const mask = rotatingSweep(options);
  const pose = [0, 2, -3, 0, 7, 11];
  for (const local of [[-1, -1], [-2, 2], [-6, -6]]) {
    const point = unprojectPoint(maskPoint(local, pose), pose);
    near(mask(...point), 0.5);
    near(revealAlpha(0.7, 0.5, mask(...point)), 0.175);
    assert.equal(revealAlpha(1, 0, mask(...point)), 0);
  }
  assert.equal(mask(-1, 0), 1);
  assert.equal(mask(1, 0), 0);
  assert.equal(mask(-1, 2), 0);
  for (const invalid of [{ pivot: [1] }, { phase: NaN }, { startAngle: Infinity }, { halfAngle: 0 },
    { halfAngle: Math.PI / 2 }, { feather: -1 }, { feather: 2 }, { opposed: 1 }]) {
    assert.throws(() => rotatingSweep({ ...options, ...invalid }));
  }
  assert.throws(() => mask(0, NaN), /finite/);
});

test('a narrow sweep can cross a word while all four corners remain clear', () => {
  const gate = rotatingSweep({ pivot: [0, 0], phase: 0, halfAngle: 0.1 });
  const corners = [[2, -1], [6, -1], [6, 1], [2, 1]];
  assert.ok(corners.every(([x, y]) => gate(x, y) === 0));
  const region = [];
  for (let y = -1; y <= 1; y++) {
    for (let x = 2; x <= 6; x++) region.push(gate(x, y));
  }
  assert.equal(longestClearHold([Math.max(...region)]), null);
});

test('reading holds require every sampled stroke to clear together and wrap only during repeat playback', () => {
  const peaks = [0, 0, 0.001, 0, 0, 1, 0];
  assert.deepEqual(longestClearHold(peaks), { startFrame: 0, frames: 2 });
  assert.deepEqual(longestClearHold(peaks, { loop: true }), { startFrame: 6, frames: 3 });
  assert.deepEqual(longestClearHold([0, 0], { loop: true }), { startFrame: 0, frames: 2 });
  assert.equal(longestClearHold([1, 0.01]), null);
  for (const invalid of [[], [NaN], [-0.1], [1.01]]) assert.throws(() => longestClearHold(invalid));
  const crossings = Array.from({ length: 8 }, (_, frame) => {
    const sample = rotatingSweep({ pivot: [0, 0], phase: frame / 8, halfAngle: 0.2 });
    return Math.max(sample(1, 0), sample(0, 1));
  });
  assert.deepEqual(longestClearHold(crossings), { startFrame: 3, frames: 5 });
});

test('a shared clock preserves asynchronous completion without invented measurements', () => {
  const fast = [{ time: 0, value: 0 }, { time: 1, value: 4 }];
  const slow = [{ time: 0, value: 0 }, { time: 1, value: 1 }, { time: 2, value: 2 }, { time: 4, value: 4 }];
  const snapshot = JSON.stringify({ fast, slow });
  const t = sharedEvidenceTime(3, { clipStart: 2, rate: 2 });
  assert.equal(t, 2);
  assert.deepEqual(sampleStep(fast, t), { value: 4, observedAt: 1, age: 1 });
  assert.equal(sampleStep(slow, t).value, 2);
  assert.equal(sampleStep(slow, 1.75).value, 1);
  assert.equal(sampleStep([{ time: 1, value: 9 }], 0), null);
  assert.equal(sharedEvidenceTime(1, { clipStart: 2 }), null);
  assert.equal(completionVisual(3, 1).done, true);
  assert.equal(JSON.stringify({ fast, slow }), snapshot);
});

test('UI cursor, target and lifecycle stay aligned through viewport transforms', () => {
  const path = { start: 1, duration: 0.5, from: [10, 20], to: [90, 40], control: [60, 10] };
  assert.deepEqual(cursorPoint(0, path), path.from);
  const hotspot = cursorPoint(2, path);
  for (const scale of [0.5, 1, 2]) assert.deepEqual(uiPoint(hotspot, { scale, offset: [17, -3] }), uiPoint(path.to, { scale, offset: [17, -3] }));
  const events = { arriveAt: 1, activateAt: 1.5, resultAt: 2, leaveAt: 4 };
  assert.deepEqual([0, 1, 1.5, 2, 4].map(t => eventStage(t, events)), ['travel', 'dwell', 'waiting', 'reading', 'left']);
  assert.throws(() => eventStage(1, { ...events, resultAt: 0 }), /require/);
});

test('a later result can pull the previous cut earlier without moving the phrase', () => {
  const cuts = planFeatureCuts({
    fps: 25,
    marks: [2, 2.4, 3, 3.6, 4, 4.8],
    shots: [
      { id: 'guide', endMark: 3, leadFrames: 7, holdFrames: 15 },
      { id: 'page', endMark: 5, leadFrames: 8, holdFrames: 32, tailFrames: 3 },
    ],
  });
  assert.deepEqual(cuts, [
    { id: 'guide', startFrame: 50, endFrame: 75, endMark: 2, shiftFrames: -15, readableFrom: 57, readableUntil: 75 },
    { id: 'page', startFrame: 75, endFrame: 120, endMark: 5, shiftFrames: 0, readableFrom: 83, readableUntil: 117 },
  ]);
});

test('a late response spends spare marks and returns to the original cue grid', () => {
  const fps = 30000 / 1001;
  const marks = Array.from({ length: 101 }, (_, i) => 0.1 + i * 60 / 127);
  const shots = [
    { id: 'touch', endMark: 1, leadFrames: 8, holdFrames: 12 },
    { id: 'detail', endMark: 3, holdFrames: 10 },
    { id: 'output', endMark: 100, holdFrames: 30 },
  ];
  const plan = planFeatureCuts({ fps, marks, shots });
  assert.deepEqual(plan.map(s => s.endMark), [2, 3, 100]);
  assert.equal(plan[0].endFrame, plan[1].startFrame);
  assert.equal(plan[0].shiftFrames, Math.round(marks[2] * fps) - Math.round(marks[1] * fps));
  assert.equal(plan[2].endFrame, Math.round(marks[100] * fps));
  assert.equal(shots[0].endMark, 1);
});

test('feature cuts reject missing holds, collapsed cues and impossible phrases', () => {
  const first = { id: 'one', endMark: 1, holdFrames: 10 };
  const last = { id: 'two', endMark: 2, holdFrames: 10 };
  const base = { fps: 10, marks: [0, 1, 2], shots: [first, last] };
  assert.equal(planFeatureCuts(base)[0].readableUntil, 10);
  for (const patch of [
    { fps: 0 }, { marks: [0, 0.01, 2] }, { marks: [0, NaN, 2] }, { marks: [0, 2, 1] },
    { shots: [] }, { shots: [first] }, { shots: [first, first] },
    ...[{ holdFrames: 0 }, { holdFrames: undefined }, { id: 'two' }, { leadFrames: -1 },
      { tailFrames: 0.5 }, { endMark: 2 }, { endMark: 0 }].map(change => ({ shots: [{ ...first, ...change }, last] })),
  ]) assert.throws(() => planFeatureCuts({ ...base, ...patch }));
  assert.throws(() => planFeatureCuts({ ...base, shots: [first, { ...last, tailFrames: 1 }] }), /Insufficient/);
  // There are enough frames overall, but no cut at the only feasible boundary.
  assert.throws(() => planFeatureCuts({ ...base, marks: [0, 0.9, 2] }), /Insufficient/);
});

test('a fixed probe aligns the operation and accumulating output, including discrete jumps', () => {
  const samples = [{ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 1 }];
  const original = JSON.stringify(samples);
  for (const time of [0, 0.4, 1.4, 2]) {
    const state = scanState({ time, duration: 2, from: 0, to: 2 });
    near(probeX(state.position, { position: state.position, anchor: 300, scale: 100 }), 300);
  }
  assert.deepEqual(traceUntil(samples, 0.5, { mode: 'step' }).at(-1), { x: 0.5, y: 0 });
  assert.deepEqual(traceUntil(samples, 1, { mode: 'step' }).slice(-2), [{ x: 1, y: 0 }, { x: 1, y: 2 }]);
  assert.deepEqual(traceUntil(samples, -1), []);
  assert.equal(traceUntil(samples, 9).at(-1).x, 2);
  near(integrateWindow(() => 3, 4, 2), 6);
  near(integrateWindow(x => 2 * x, 4, 2), 16);
  assert.equal(JSON.stringify(samples), original);
});

test('field particles preserve identity, units and deterministic integration time', () => {
  const bounds = { x0: 0, y0: 0, x1: 100, y1: 100 };
  assert.deepEqual(seedParticles({ count: 8, bounds, seed: 19 }), seedParticles({ count: 8, bounds, seed: 19 }));
  const particles = [{ id: 'a', x: 10, y: 20, age: 0, active: true }];
  const velocity = () => [2, -1];
  const cache = buildFlowCache(particles, velocity, { duration: 1.1, dt: 0.3, bounds });
  near(cache.at(-1).time, 1.1);
  near(cache.at(-1).particles[0].x, 12.2);
  near(cache.at(-1).particles[0].y, 18.9);
  assert.equal(cache.at(-1).particles[0].id, 'a');
  assert.equal(particles[0].x, 10);
  const exit = advectParticles([{ id: 1, x: 99, y: 50 }], velocity, { time: 0, dt: 1, bounds });
  assert.equal(exit[0].active, false);
  assert.deepEqual(normalizeFieldValue(12, { min: 0, max: 10 }), { unit: 1, clipped: true });
  assert.throws(() => advectParticles(particles, () => [NaN, 0], { time: 0, dt: 1, bounds }), /finite/);
});

test('atlas fitting retains padding, exact camera endpoints and persistent world locations', () => {
  const viewport = { x: 30, y: 40, width: 300, height: 600 };
  const bounds = { x: 10, y: -40, width: 200, height: 100 };
  const overview = fitBounds(bounds, viewport, { padding: 0.1, focusId: 'world' });
  const target = fitBounds({ x: 50, y: -10, width: 20, height: 20 }, viewport, { padding: 0.2, focusId: 'detail' });
  const travel = { start: 1, duration: 2, from: overview, to: target };
  assert.equal(cameraAt(0, travel).x, overview.x);
  assert.equal(cameraAt(3, travel).scale, target.scale);
  assert.equal(cameraAt(3, travel).focusId, 'detail');
  const middle = cameraAt(2, travel);
  near(middle.scale, Math.sqrt(overview.scale * target.scale));
  const center = atlasPoint({ x: overview.x, y: overview.y }, overview, viewport);
  assert.deepEqual(center, { x: 180, y: 340 });
  assert.equal(cameraAt(1, { ...travel, reducedMotion: true }).settled, true);
  assert.deepEqual(cameraAt(2, travel), middle);
});

test('feedback travels after the event, decays, and never erases the selected state', () => {
  const event = { origin: { x: 0, y: 0 }, eventTime: 1, speed: 10, attack: 0.1, decay: 0.4, amplitude: 0.3 };
  const point = { x: 10, y: 0 };
  assert.equal(waveAt(point, 1.9, event), 0);
  near(waveAt(point, 2.1, event), 0.3);
  assert.equal(waveAt(point, 3, event), 0);
  assert.equal(selectionAt(3, { eventTime: 1 }).selected, true);
  assert.equal(waveAt(point, 2.1, { ...event, reducedMotion: true }), 0);
  assert.equal(selectionAt(1, { eventTime: 1, reducedMotion: true }).fill, 1);
  const future = { ...event, eventTime: 10 };
  near(fieldAt([point], 2.1, [event, future], { maxEvents: 1 })[0], 0.3);
  near(fieldAt([point], 2.1, [event, event, event], { limit: 0.4 })[0], 0.4);
});


test('rest-space deformation preserves axis and radius independently of evaluation history', () => {
  const origin = [3, -2, 1], axis = [2, -1, 3], n = axis.map(x => x / Math.hypot(...axis));
  const rest = Object.freeze([5, 4, -3]);
  const dot = v => v.reduce((sum, x, i) => sum + x * n[i], 0);
  const delta = rest.map((x, i) => x - origin[i]);
  const options = { origin, axis, profile: s => s * 0.13 };
  const expected = axialDeform(rest, { ...options, angle: 0.7 });
  for (const angle of [0.7, -2, 1, 0.2, 0.7]) {
    const changed = axialDeform(rest, { ...options, angle }).map((x, i) => x - origin[i]);
    near(dot(changed), dot(delta));
    near(Math.hypot(...changed), Math.hypot(...delta));
  }
  assert.deepEqual(axialDeform(rest, { ...options, angle: 0.7 }), expected);
  assert.deepEqual(axialDeform(rest, { ...options, angle: 0 }), rest);
  const onAxis = origin.map((x, i) => x + 4 * n[i]);
  axialDeform(onAxis, { ...options, angle: 1.9 }).forEach((x, i) => near(x, onAxis[i]));
  axialDeform(rest, { ...options, axis: axis.map(x => x * 10), angle: 0.7 }).forEach((x, i) => near(x, expected[i]));
  assert.throws(() => axialDeform(rest, { axis: [0, 0, 0] }), /axis/);
  assert.throws(() => axialDeform(rest, { profile: () => NaN }), /finite/);
  assert.throws(() => axialDeform(new Array(3)), /finite/);
  assert.throws(() => axialDeform(rest, { origin: new Array(3), angle: 0 }), /finite/);
});

test('local controls bound displacement and preserve rest inputs, pins and finite coordinates', () => {
  const rest = Object.freeze([0, 0, 0]);
  const controls = Object.freeze([
    Object.freeze({ center: Object.freeze([0, 0, 0]), radius: 2, displacement: Object.freeze([2, 0, 0]) }),
    Object.freeze({ center: Object.freeze([0, 0, 0]), radius: 2, displacement: Object.freeze([0, 2, 0]) }),
  ]);
  const before = JSON.stringify({ rest, controls });
  assert.deepEqual(localControlDeform(rest, { controls }), [1, 1, 0]);
  assert.equal(JSON.stringify({ rest, controls }), before);

  for (const options of [{ controls: [] }, { controls, pinned: true }]) {
    const result = localControlDeform(rest, options);
    assert.deepEqual(result, rest);
    assert.notEqual(result, rest);
  }
  assert.deepEqual(localControlDeform([2, 0, 0], { controls }), [2, 0, 0]);
  assert.deepEqual(localControlDeform([3, 0, 0], { controls }), [3, 0, 0]);

  // A shared unit displacement makes total weight observable without exposing helper internals.
  const unitControls = controls.map(control => ({ ...control, displacement: [1, 0, 0] }));
  for (let step = -24; step <= 24; step += 1) {
    const point = [step / 8, 0.125, -0.25];
    const weighted = localControlDeform(point, { controls: unitControls });
    const totalWeight = weighted[0] - point[0];
    assert(totalWeight >= -1e-12 && totalWeight <= 1 + 1e-12);
    const moved = localControlDeform(point, { controls });
    const excursion = Math.hypot(...moved.map((value, axis) => value - point[axis]));
    assert(excursion <= 2 + 1e-12);
    assert.deepEqual(localControlDeform(point, { controls }), moved);
  }

  for (const radius of [0, -1, NaN, Infinity]) {
    assert.throws(() => localControlDeform(rest, { controls: [{ ...controls[0], radius }] }), RangeError);
  }
  assert.throws(() => localControlDeform([NaN, 0, 0]), TypeError);
  assert.throws(() => localControlDeform(rest, { controls: [{ ...controls[0], center: [0, Infinity, 0] }] }), TypeError);
  assert.throws(() => localControlDeform(rest, { controls: [{ ...controls[0], displacement: [0, NaN, 0] }] }), TypeError);
  assert.throws(() => localControlDeform(rest, { pinned: 1 }), TypeError);
  assert.throws(() => localControlDeform(new Array(3), { pinned: true }), TypeError);
  assert.throws(() => localControlDeform(rest, { controls: [{ ...controls[0], center: new Array(3) }], pinned: true }), TypeError);
  assert.throws(() => localControlDeform(rest, { controls: new Array(1) }), TypeError);
});

import './ink-field.test.mjs';
import '../skills/soft-type-reveals/scripts/type-field.test.mjs';
import '../skills/soft-type-reveals/scripts/type-field-webgl.test.mjs';

const seating = {
  id: 'platform-seated', fps: 25, contactFrame: 25,
  views: [
    { id: 'bearing', firstFrame: 0, endFrame: 25, availableIn: 0, availableOut: 4, sourceContact: 2 },
    { id: 'balcony', firstFrame: 25, endFrame: 75, availableIn: 3, availableOut: 7, sourceContact: 5, rate: 0.5 },
  ],
  marks: [{ id: 'cable-turn', kind: 'response', offset: 0.4 }],
};

test('a camera change owns contact once and retimes the response before sound placement', () => {
  const { shots, events } = planActionEdit(seating);
  assert.deepEqual(shots.map(s => [s.sourceIn, s.sourceOut, s.ownsContact]), [[1, 2, false], [5, 6, true]]);
  assert.deepEqual(events.map(e => [e.id, e.at]), [['platform-seated', 1], ['cable-turn', 1.8]]);
  const compiled = compilePlan({
    schema_version: 1, video: { fps: 25, duration: 3, width: 800, height: 450, audio: 'required' },
    shots: shots.map(s => ({ ...s, purpose: 'Show settling', focal_subject: s.id, camera_reason: 'Expose support' })),
    events, text: [], sound_cues: [{ id: 'swing', event: 'cable-turn', asset_anchor: 0.3, duration: 0.6 }],
  });
  assert.equal(compiled.sound_cues[0].at, 1.5);
  assert.equal(compiled.sound_cues[0].anchor_at, 1.8);
});

test('action time continues across different rates on both sides of contact', () => {
  const edit = planActionEdit({
    id: 'seat', fps: 20, contactFrame: 30,
    views: [
      { id: 'a', firstFrame: 0, endFrame: 20, availableIn: 0, availableOut: 6, sourceContact: 4, rate: 2 },
      { id: 'b', firstFrame: 20, endFrame: 40, availableIn: 1, availableOut: 3, sourceContact: 2 },
      { id: 'c', firstFrame: 40, endFrame: 60, availableIn: 2, availableOut: 4, sourceContact: 3, rate: 0.5 },
    ],
    marks: [{ id: 'rest', kind: 'settle', offset: 0.75 }, { id: 'load', kind: 'approach', offset: -1.5 }],
  });
  assert.deepEqual(edit.shots.map(s => [s.sourceIn, s.sourceOut]), [[1.5, 3.5], [1.5, 2.5], [3.5, 4]]);
  assert.deepEqual(edit.events.map(e => e.at), [0.5, 1.5, 2.5]);
});

test('decimal roundoff never extends an edit through its exclusive end', () => {
  const action = {
    id: 'seat', fps: 10, contactFrame: 0,
    views: [
      { id: 'a', firstFrame: 0, endFrame: 1, availableIn: 0, availableOut: 1, sourceContact: 0 },
      { id: 'b', firstFrame: 1, endFrame: 3, availableIn: 0, availableOut: 0.3, sourceContact: 0 },
    ],
  };
  assert.equal(planActionEdit(action).shots[1].sourceOut, 0.3);
  assert.throws(() => planActionEdit({ ...action, marks: [{ id: 'edge', kind: 'rest', offset: 0.3 }] }), /outside/);
});

test('action edits reject missing coverage, overlap, invalid speed, duplicate and trimmed events', () => {
  const [a, b] = seating.views;
  for (const patch of [{ rate: 0 }, { firstFrame: 24 }, { firstFrame: 26 }, { availableOut: 5.9 }, { id: a.id }]) {
    assert.throws(() => planActionEdit({ ...seating, views: [a, { ...b, ...patch }] }));
  }
  assert.throws(() => planActionEdit({ ...seating, contactFrame: 75 }), /show contact/);
  for (const patch of [{ kind: 'contact' }, { id: seating.id }, { offset: 1 }, { offset: -1.1 }]) {
    assert.throws(() => planActionEdit({ ...seating, marks: [{ ...seating.marks[0], ...patch }] }));
  }
});

const cellArea = polygon => Math.abs(polygon.reduce((sum, [x, y], i) => {
  const [a, b] = polygon[(i + 1) % polygon.length];
  return sum + x * b - y * a;
}, 0)) / 2;

test('periodic mosaic covers its chart and keeps identities through seeking and the loop', () => {
  for (const [columns, rows] of [[1, 1], [2, 7], [9, 11]]) {
    const field = createCellField({ columns, rows, seed: 41, drift: 0.2 });
    const start = field(0);
    for (const phase of [0.67, -0.25, 0.12, 0.75]) {
      const cells = field(phase);
      assert.deepEqual(cells.map(c => c.id), start.map(c => c.id));
      near(cells.reduce((sum, c) => sum + cellArea(c.polygon), 0), columns * rows);
      for (const { center, polygon } of cells) {
        for (const p of polygon) assert.ok(Math.hypot(p[0] - center[0], p[1] - center[1]) <= Math.SQRT2 + 1e-10);
      }
    }
    assert.deepEqual(field(1), start);
    assert.deepEqual(field(-0.25), field(0.75));
    const h = 1e-5;
    const next = field(h), last = field(1 - h);
    for (const { id, center } of start) {
      for (const axis of [0, 1]) {
        near((next[id].center[axis] - center[axis]) / h, (center[axis] - last[id].center[axis]) / h, 1e-4);
      }
    }
  }
  const still = createCellField({ columns: 3, rows: 5, drift: 0 });
  assert.deepEqual(still(0), still(0.38));
  assert.throws(() => still(NaN));
  assert.throws(() => createCellField({ columns: 4, rows: 2, drift: 0.3 }));
});

test('pigment area follows incidence and visible fraction while the support stays intact', () => {
  const cell = createCellField({ columns: 5, rows: 4 })(0.3)[9];
  const original = structuredClone(cell);
  const light = { normal: [0, 0, 3], toLight: [0, 3, 4], fill: 0.9 };
  const patch = lightCell(cell, { ...light, visibility: 0.25 });
  near(cellArea(patch) / cellArea(cell.polygon), 0.9 * 0.8 * 0.25);
  near(cellArea(lightCell(cell, { ...light, exposure: 2 })) / cellArea(cell.polygon), 0.9);
  assert.deepEqual(lightCell(cell, { ...light, visibility: 0 }), []);
  assert.deepEqual(lightCell(cell, { ...light, toLight: [0, 0, -1] }), []);
  assert.throws(() => lightCell(cell, { ...light, normal: [0, 0, 0] }));
  assert.throws(() => lightCell(cell, { ...light, visibility: -1 }));
  assert.deepEqual(cell, original);
});

test('a sliding convex shadow crosses a cell continuously and moves away from the light', () => {
  const cell = { center: [0.5, 0.5], polygon: [[0, 0], [1, 0], [1, 1], [0, 1]] };
  const panel = [[1, 0, 1], [2, 1, 1], [2, 0, 1], [1, 1, 1], [1.5, 0.5, 1]];
  for (const dx of [-1, 0, 0.2, 0.5, 1, 1.5, 2]) {
    near(planeShadow(panel, [dx, 0, 1])(cell), Math.min(1, Math.abs(dx - 1)));
  }
  near(planeShadow([[0, 0, 0], [1, 0, 0], [1, 0, 2]], [0, 0, 1])(cell), 1);
  assert.throws(() => planeShadow(panel, [1, 0, 0]));
  assert.throws(() => planeShadow([...panel, [1, 2, -1]], [0, 0, 1]));
});

test('caption light stays inside the ink and the timed hold survives random seeks', () => {
  const frame = createCanvas(4, 2).getContext('2d');
  const layer = createCanvas(4, 2).getContext('2d');
  const cue = {enter:1,readable_from:2,readable_until:4,exit:5};
  const paintType = ctx => {ctx.fillStyle = '#ff0000'; ctx.fillRect(1,0,2,1);};
  const paintLight = ctx => {ctx.fillStyle = '#00ff00'; ctx.fillRect(2,0,2,2);};
  function sample(t) {
    frame.clearRect(0,0,4,2);
    compositeCaption(frame,layer,cue,t,paintType,paintLight);
    return Array.from(frame.getImageData(0,0,4,1).data);
  }
  const full = [0,0,0,0, 255,0,0,255, 0,255,0,255, 0,0,0,0];
  assert.deepEqual(sample(2),full);
  assert.deepEqual(sample(5),Array(16).fill(0));
  for (const t of [4.5,1.5]) assert.ok(Math.abs(sample(t)[7]-128)<=1);
  assert.deepEqual(sample(4),full);
  assert.deepEqual(sample(0),Array(16).fill(0));
  assert.equal(layer.globalCompositeOperation,'source-over');
  assert.equal(frame.globalAlpha,1);
  assert.throws(()=>compositeCaption(frame,frame,cue,3,paintType), /separate/);
});

test('foregrounds exchange depth at the cut without doubling the subject or fading the plate', () => {
  const ctx = createCanvas(4, 1).getContext('2d');
  const layer = (background, subject, left) => {
    const c = createCanvas(4, 1).getContext('2d');
    if (background) {
      c.fillStyle = background;
      c.fillRect(0, 0, 4, 1);
    }
    c.fillStyle = subject;
    c.fillRect(left, 0, 2, 1);
    return c.canvas;
  };
  const frames = {
    current: layer('black', 'red', 0), next: layer('white', 'blue', 1),
    incoming: layer(null, 'blue', 1), outgoing: layer(null, 'red', 0),
  };
  const cue = { enter: 1, cut: 2, release: 3, end: 4 };
  ctx.translate(1, 0);
  ctx.globalAlpha = 0.25;
  const row = (t, plan = cue) => {
    drawForegroundSwap(ctx, frames, t, plan);
    return Array.from({length: 4}, (_, x) => [...ctx.getImageData(x, 0, 1, 1).data]);
  };
  const r = [255,0,0,255], b = [0,0,255,255], w = [255,255,255,255], k = [0,0,0,255];
  assert.deepEqual(row(0), [r,r,k,k]);
  assert.deepEqual(row(1), [r,b,b,k]);
  assert.deepEqual(row(2), [r,r,b,w]);
  assert.deepEqual(row(3), [r,r,b,w]);
  const half = row(3.5);
  assert.ok(Math.abs(half[1][0] - 128) <= 1 && Math.abs(half[1][2] - 128) <= 1);
  assert.deepEqual(half.slice(2), [b,w]);
  assert.deepEqual(row(4), [w,b,b,w]);
  assert.deepEqual(row(2 - 1/30), [r,b,b,k]);
  assert.deepEqual(row(2, {enter: 1, cut: 2}), [w,b,b,w]);
  assert.deepEqual(row(1, {enter: 2, cut: 2}), [r,r,k,k]);
  assert.equal(ctx.getTransform().e, 1);
  assert.ok(Math.abs(ctx.globalAlpha - 0.25) < 0.005);
  assert.throws(() => row(1, {...cue, release: 5}), RangeError);
  assert.throws(() => row(NaN), RangeError);
  for (const incoming of [null, ctx.canvas, frames.current, createCanvas(1, 1)]) {
    assert.throws(() => drawForegroundSwap(ctx, {...frames, incoming}, 1, cue), TypeError);
  }
});

test('an antialiased edge is composited once on both sides of the cut', () => {
  const ctx = createCanvas(2, 1).getContext('2d');
  const paint = (subject, x) => {
    const c = createCanvas(2, 1).getContext('2d');
    c.fillStyle = subject;
    c.fillRect(x, 0, 1, 1);
    return c.canvas;
  };
  const incoming = paint('rgba(255,255,255,0.5)', 1);
  const outgoing = paint('rgba(255,255,255,0.5)', 0);
  const plate = subject => {
    const c = createCanvas(2, 1).getContext('2d');
    c.fillRect(0, 0, 2, 1);
    c.drawImage(subject, 0, 0);
    return c.canvas;
  };
  const frames = { current: plate(outgoing), next: plate(incoming), incoming, outgoing };
  const cue = { enter: 0, cut: 1, release: 2, end: 2 };
  for (const t of [1, 0, 1.5]) {
    drawForegroundSwap(ctx, frames, t, cue);
    const pixels = ctx.getImageData(0, 0, 2, 1).data;
    assert.ok(Math.abs(pixels[0] - 128) <= 1 && pixels[0] === pixels[4]);
  }
  drawForegroundSwap(ctx, frames, 2, cue);
  assert.equal(ctx.getImageData(0, 0, 1, 1).data[0], 0);
});

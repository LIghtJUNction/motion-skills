import { rigid, compose, transformPoint, supportTarget, captureAttachment, attachedPose, twoBoneIK, measureContact } from '../../skills/elastic-character-performance/scripts/character-contact.mjs';

export const DURATION = 12;
export const SIZE = [1440, 900];
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, p) => a + (b - a) * p;
export const ease = p => { p = clamp(p); return p * p * p * (p * (p * 6 - 15) + 10); };
export const phase = (t, a, b) => ease((t - a) / (b - a));
export const pointMix = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
export const pose2 = (x, y, angle = 0) => rigid([x, y, 0], [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]);
export const angle2 = pose => 2 * Math.atan2(pose.rotation[2], pose.rotation[3]);
const identity = () => rigid();
const gripLocal = [[-46, -43, 0], [46, -43, 0]];
const sourcePose = pose2(600, 525);
const potBinding = captureAttachment(sourcePose, pose2(554, 482));
const feetLocal = [[654, 680, 0], [746, 680, 0]];

export function platformAt(t) {
  const a = 0.018 * Math.sin(t * 0.83 + 0.3);
  return compose(pose2(720 + 11 * Math.sin(t * 0.63), 680 + 4 * Math.sin(t * 0.9), a), pose2(-720, -680));
}

function solve(body, supportAt, time, hands) {
  const shoulders = [-1, 1].map(side => transformPoint(body, [side * 51, -138, 0]));
  const hips = [-1, 1].map(side => transformPoint(body, [side * 30, -3, 0]));
  const support = supportAt(time);
  const feet = feetLocal.map(anchor => supportTarget(supportAt, anchor, time));
  const ankles = feetLocal.map(anchor => supportTarget(supportAt, [anchor[0], anchor[1] - 12, 0], time));
  // Keep the elbow on one authored side of the shoulder-to-wrist line.
  // A fixed point can cross that line and flip the entire bend in one frame.
  const arms = shoulders.map((root, i) => {
    const dx = hands[i][0] - root[0], dy = hands[i][1] - root[1], side = i ? -1 : 1;
    const pole = [root[0] - dy * side, root[1] + dx * side, 0];
    return twoBoneIK({ root, target: hands[i], pole, upper: 70, lower: 68 });
  });
  const legs = hips.map((root, i) => twoBoneIK({ root, target: ankles[i], pole: transformPoint(body, [i ? 83 : -83, 75, 0]), upper: 82, lower: 82 }));
  const footOffset = transformPoint(pose2(0, 0, angle2(support)), [0, 12, 0]);
  const actualFeet = legs.map(leg => leg.end.map((v, i) => v + footOffset[i]));
  return { shoulders, hips, arms, legs, feet, actualFeet, ankles, support };
}

export function sample(seconds) {
  const t = clamp(seconds, 0, DURATION - 1e-7);
  const greenhouse = t < 6;
  const u = greenhouse ? t : t - 6;
  let body, hands, target, pot = null, wheelAngle = 0, supportAt = identity, grasp, action, flow = 0;
  if (greenhouse) {
    let x = 600, y = 525;
    y -= 35 * phase(u, 1.65, 2.25);
    x += 200 * phase(u, 2.25, 3.45);
    y -= 6 * Math.sin(Math.PI * phase(u, 2.25, 3.45));
    y += 35 * phase(u, 3.45, 4.25);
    // A single authored wrist path carries the rigid pot; both IK targets derive
    // from that same prop pose. No accumulated playback state is required.
    pot = u < 1.65 ? sourcePose : u >= 4.25 ? pose2(800, 525) : attachedPose(pose2(x - 46, y - 43), potBinding);
    const active = phase(u, 0.35, 1.2) * (1 - phase(u, 4.5, 5.4));
    const lean = active * mix(-17, 17, phase(u, 2.25, 3.45));
    const drop = 12 * phase(u, 0.65, 1.35) * (1 - phase(u, 1.65, 2.25)) + 7 * phase(u, 3.45, 4.25) * (1 - phase(u, 4.5, 5.25));
    body = pose2(700 + lean, 527 + drop, lean * 0.0009);
    const reach = phase(u, 0.65, 1.3) * (1 - phase(u, 4.45, 5.1));
    hands = gripLocal.map((anchor, i) => pointMix(transformPoint(body, [i ? 34 : -34, -8, 0]), transformPoint(pot, anchor), reach));
    target = transformPoint(pot, [0, -100, 0]);
    grasp = u >= 1.3 && u <= 4.45;
    action = u < 0.65 ? 'observe' : u < 1.3 ? 'reach' : u < 1.65 ? 'grip' : u < 2.25 ? 'lift' : u < 3.45 ? 'carry' : u < 4.25 ? 'lower' : u < 4.45 ? 'support-transfer' : u < 5.1 ? 'release' : 'settle';
  } else {
    supportAt = platformAt;
    wheelAngle = 1.35 * phase(u, 1.65, 3.8);
    const drive = phase(u, 1.45, 2.15) * (1 - phase(u, 4.0, 4.8));
    const rootLocal = pose2(700 - drive * 8, 527 + drive * 10, -drive * 0.025);
    body = compose(platformAt(u), rootLocal);
    const wheel = pose2(730, 450, wheelAngle);
    const reach = phase(u, 0.65, 1.25) * (1 - phase(u, 4.35, 5.6));
    const anchors = [[-72, 0, 0], [72, 0, 0]];
    hands = anchors.map((anchor, i) => pointMix(transformPoint(body, [i ? 142 : -142, -36, 0]), transformPoint(wheel, anchor), reach));
    target = [730, 442, 0];
    grasp = u >= 1.25 && u <= 4.35;
    flow = phase(wheelAngle, 0.25, 1.15);
    action = u < 0.65 ? 'observe' : u < 1.25 ? 'reach' : u < 1.65 ? 'grip' : u < 3.8 ? 'turn' : u < 4.35 ? 'hold-open' : u < 5.6 ? 'release' : 'settle';
  }
  const solved = solve(body, supportAt, u, hands);
  return { time: t, localTime: u, scene: greenhouse ? 'greenhouse' : 'maintenance', body, hands, target, pot, wheelAngle, flow, grasp, action, ...solved };
}

/** Contact measurements cover authored locked intervals only, in design pixels. */
export function inspectContacts(fps = 60) {
  const intervals = [
    { scene: 'greenhouse', start: 0, end: 5.99, foot: true },
    { scene: 'maintenance', start: 6, end: 11.99, foot: true },
    { scene: 'greenhouse-grip', start: 1.3, end: 4.45, foot: false },
    { scene: 'valve-grip', start: 7.25, end: 10.35, foot: false },
  ];
  return intervals.flatMap(interval => [0, 1].map(i => {
    const frames = [];
    for (let t = interval.start; t <= interval.end + 1e-8; t += 1 / fps) {
      const s = sample(t), wheel = pose2(730, 450, s.wheelAngle);
      const support = interval.foot ? s.support : s.pot ?? wheel;
      const targetLocal = interval.foot ? feetLocal[i] : s.pot ? gripLocal[i] : [i ? 72 : -72, 0, 0];
      frames.push({ time: t, support, targetLocal, actualWorld: interval.foot ? s.actualFeet[i] : s.arms[i].end });
    }
    return { interval: interval.scene, side: i ? 'right' : 'left', ...measureContact(frames, { normalLocal: [0, -1, 0], maxPositionError: 0.001, maxGap: 0.001, maxPenetration: 0.001, maxSlip: 0.001 }) };
  }));
}

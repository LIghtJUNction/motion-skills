import { planFlow, sampleFlow, groupValues, arrivalEvents } from '../skills/representation-flow/scripts/representation-flow.mjs';

export const STUDY_DURATION = 24;
export const DURATION = STUDY_DURATION;
const SECOND_START = 11.2;
const W = 1600, H = 900, TAU = Math.PI * 2;
const clamp = value => Math.min(1, Math.max(0, value));
const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
const paletteA = { bg: '#faf9f5', ink: '#28332f', muted: '#8b9990', line: '#d5ded5', accent: '#bd6344', mark: '#638b7a' };
const paletteB = { bg: '#f7f9fc', ink: '#26384c', muted: '#7e8fa1', line: '#d6e0e8', accent: '#326baf', mark: '#6e91b6' };

const radius = angle => 0.84 + 0.18 * Math.cos(3 * angle) + 0.09 * Math.sin(5 * angle);
const contour = angle => ({ x: 385 + Math.cos(angle) * radius(angle) * 180, y: 490 + Math.sin(angle) * radius(angle) * 180 });
const samples = Array.from({ length: 16 }, (_, i) => ({ id: `s${String(i).padStart(2, '0')}`, angle: i / 16 * TAU, value: radius(i / 16 * TAU), ...contour(i / 16 * TAU) }));
const signature = samples.map((item, i) => ({ id: item.id, x: 710 + i / 16 * 680, y: 650 - item.value * 185 }));
const shapePlan = planFlow({ sources: samples, targets: signature, start: 2.2, duration: 1.15, bend: -80,
  links: samples.map((item, i) => ({ sourceId: item.id, targetId: item.id, delay: i ? 2.1 + (i - 1) * 0.11 : 0, duration: i ? 1.15 : 1.2 })) });

const records = [
  { id: 'e1', category: 0, hour: 2 }, { id: 'e2', category: 0, hour: 5 },
  { id: 'e3', category: 0, hour: 7 }, { id: 'e4', category: 0, hour: 20 },
  { id: 'e5', category: 1, hour: 4 }, { id: 'e6', category: 1, hour: 13 },
  { id: 'e7', category: 1, hour: 18 }, { id: 'e8', category: 2, hour: 8 },
  { id: 'e9', category: 2, hour: 21 },
];
const row = [0, 0, 0];
const recordSources = records.map(item => ({ id: item.id, x: 300 + item.category * 440, y: 260 + row[item.category]++ * 55 }));
const recordTargets = records.map(item => ({ id: item.id, x: 200 + item.hour / 24 * 1160, y: 540 + item.category * 74 }));
const recordPlan = planFlow({ sources: recordSources, targets: recordTargets, start: 1.8, duration: 1.05, bend: 35,
  links: records.map((item, i) => ({ sourceId: item.id, targetId: item.id, delay: i ? 1.0 + i * 0.08 : 0, duration: i ? 1.05 : 1.15 })) });
const binOf = item => Math.min(2, Math.floor(item.hour / 8));
export const STUDY_GROUPS = groupValues(records, [0, 1, 2].map(bin => ({ id: `bin${bin}`, members: records.filter(item => binOf(item) === bin).map(item => item.id) })), 'count');
const groupTargets = STUDY_GROUPS.map((item, i) => ({ id: item.id, x: 200 + (i * 8 + 4) / 24 * 1160, y: 440 - item.value * 35 }));
const groupPlan = planFlow({ sources: recordTargets, targets: groupTargets, start: 6.6, duration: 0.8, bend: 30,
  links: records.map(item => ({ sourceId: item.id, targetId: `bin${binOf(item)}`, delay: item.hour * 0.025 })) });

export const SOUND_EVENTS = [
  { id: 'shape-focus', at: 0.55, kind: 'focus' },
  { id: 'shape-transfer', at: 2.2, kind: 'representation-handoff' },
  { id: 'shape-first-arrival', at: 3.4, kind: 'result-arrival' },
  { id: 'shape-batch', at: 4.3, kind: 'representation-handoff' },
  { id: 'shape-complete', at: shapePlan.end, kind: 'result-arrival' },
  { id: 'record-focus', at: SECOND_START + 0.4, kind: 'focus' },
  { id: 'record-transfer', at: SECOND_START + 1.8, kind: 'representation-handoff' },
  { id: 'record-first-arrival', at: SECOND_START + 2.95, kind: 'result-arrival' },
  { id: 'record-complete', at: SECOND_START + recordPlan.end, kind: 'result-arrival' },
  { id: 'group-start', at: SECOND_START + 6.6, kind: 'representation-handoff' },
  ...arrivalEvents(groupPlan).map(item => ({ id: `${item.targetId}-arrival`, at: SECOND_START + item.seconds, kind: 'result-arrival' })),
];
export const READING_RESTS = [{ start: 7.5, end: 10.7 }, { start: 16.0, end: 17.6 }, { start: 19.5, end: 24 }];

function text(ctx, value, x, y, size, color, align = 'left', weight = 400) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px "DejaVu Sans", sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y);
}
function line(ctx, x1, y1, x2, y2, color, width = 1) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function dot(ctx, x, y, radius, color, outline = false) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU);
  if (outline) { ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke(); }
  else { ctx.fillStyle = color; ctx.fill(); }
}
function withOpacity(ctx, alpha, draw) { ctx.save(); ctx.globalAlpha *= clamp(alpha); draw(); ctx.restore(); }

function shapeStudy(ctx, seconds, opacity) {
  if (opacity <= 0) return;
  const p = paletteA, state = sampleFlow(shapePlan, seconds);
  withOpacity(ctx, opacity, () => {
    text(ctx, 'Shape to signature', 110, 122, 46, p.ink, 'left', 600);
    text(ctx, 'Each sample keeps its measured radius.', 112, 185, 24, p.muted);
    withOpacity(ctx, 1 - 0.64 * ease((seconds - 2.1) / 2), () => {
      ctx.strokeStyle = p.mark; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const point = contour(i / 200 * TAU); if (!i) ctx.moveTo(point.x, point.y); else ctx.lineTo(point.x, point.y); }
      ctx.closePath(); ctx.stroke();
    });
    line(ctx, 385, 490, samples[0].x, samples[0].y, p.line, 1.3);
    dot(ctx, 385, 490, 3, p.muted);
    text(ctx, 's00', 385, 546, 21, p.accent, 'center', 600);
    text(ctx, samples[0].value.toFixed(2), 385, 577, 21, p.muted, 'center');

    withOpacity(ctx, 0.36 + 0.64 * ease((seconds - 1.4) / 0.7), () => {
      line(ctx, 690, 650, 1410, 650, p.line, 1.5);
      line(ctx, 690, 650, 690, 405, p.line, 1.5);
      for (const [value, label] of [[0, '0°'], [0.5, '180°'], [1, '360°']]) text(ctx, label, 710 + value * 680, 689, 20, p.muted, 'center');
      text(ctx, 'angle', 1050, 735, 21, p.muted, 'center');
      text(ctx, 'radius', 690, 375, 21, p.muted);
    });
    for (const source of state.sources) {
      const selected = source.id === 's00';
      dot(ctx, source.x, source.y, selected ? 8 : 4.7, selected ? p.accent : p.mark, source.released > 0);
    }
    for (const transfer of state.transfers) {
      if (!transfer.carrierVisible) continue;
      const selected = transfer.sourceId === 's00';
      dot(ctx, transfer.x, transfer.y, selected ? 8 : 5.5, selected ? p.accent : p.mark);
      if (selected) text(ctx, 's00', transfer.x, transfer.y - 25, 19, p.accent, 'center');
    }
    for (const target of state.targets) {
      if (!target.complete) continue;
      const transfer = shapePlan.transfers.find(item => item.targetId === target.id), selected = target.id === 's00';
      withOpacity(ctx, ease((seconds - transfer.arrival) / 0.22), () => {
        ctx.fillStyle = selected ? p.accent : '#a5bbb0'; ctx.fillRect(target.x - 10, target.y, 20, 650 - target.y);
        dot(ctx, target.x, target.y, selected ? 6 : 3, selected ? p.accent : p.mark);
        if (selected) text(ctx, 's00', target.x, target.y - 24, 19, p.accent, 'center');
      });
    }
    text(ctx, 'Illustrative geometry · normalized radius', 110, 826, 19, p.muted);
  });
}

function recordsStudy(ctx, seconds, opacity) {
  if (opacity <= 0) return;
  const p = paletteB, state = sampleFlow(recordPlan, seconds), grouping = sampleFlow(groupPlan, seconds);
  const recordLookup = new Map(records.map(item => [item.id, item]));
  withOpacity(ctx, opacity, () => {
    text(ctx, 'Records to a pattern', 110, 122, 46, p.ink, 'left', 600);
    text(ctx, seconds < 6.2 ? 'An event becomes a point at its own time and category.' : 'Group boundaries stay fixed. Every event is counted once.', 112, 185, 24, p.muted);
    withOpacity(ctx, 1 - ease((seconds - 2.8) / 1.5), () => {
      for (let i = 0; i < 3; i++) text(ctx, String.fromCharCode(65 + i), 300 + i * 440, 219, 20, p.muted);
    });
    for (const source of state.sources) {
      const item = recordLookup.get(source.id), transfer = recordPlan.transfers.find(value => value.sourceId === source.id);
      withOpacity(ctx, 1 - ease((seconds - transfer.departure) / 0.35), () => {
        dot(ctx, source.x, source.y, 6, item.id === 'e1' ? p.accent : p.mark);
        text(ctx, `${item.id}   ${String(item.hour).padStart(2, '0')}:00`, source.x + 21, source.y, 23, p.ink);
      });
    }
    withOpacity(ctx, ease((seconds - 1.3) / 0.7), () => {
      for (let category = 0; category < 3; category++) {
        const y = 540 + category * 74;
        line(ctx, 200, y, 1360, y, p.line);
        text(ctx, String.fromCharCode(65 + category), 160, y, 22, p.muted, 'center');
      }
      for (const hour of [0, 8, 16, 24]) {
        const x = 200 + hour / 24 * 1160;
        line(ctx, x, 520, x, 707, p.line);
        text(ctx, `${hour}h`, x, 745, 21, p.muted, 'center');
      }
    });
    for (const transfer of state.transfers) {
      if (!transfer.carrierVisible) continue;
      dot(ctx, transfer.x, transfer.y, 6.5, transfer.sourceId === 'e1' ? p.accent : p.mark);
      if (transfer.sourceId === 'e1') text(ctx, 'e1', transfer.x + 16, transfer.y, 19, p.accent);
    }
    for (const target of state.targets) {
      if (!target.complete) continue;
      const leaving = grouping.sources.find(item => item.id === target.id).released > 0;
      dot(ctx, target.x, target.y, 6.5, target.id === 'e1' ? p.accent : p.mark, leaving);
      if (target.id === 'e1' && !leaving) text(ctx, 'e1', target.x + 17, target.y - 18, 19, p.accent);
    }
    withOpacity(ctx, ease((seconds - 6.2) / 0.35), () => {
      for (let i = 0; i < 3; i++) {
        const x = 200 + (i * 8 + 4) / 24 * 1160;
        text(ctx, `${i * 8}–${(i + 1) * 8} h`, x, 474, 22, p.muted, 'center');
        line(ctx, x - 93, 440, x + 93, 440, p.line, 1.5);
      }
    });
    for (const transfer of grouping.transfers) {
      if (!transfer.carrierVisible) continue;
      dot(ctx, transfer.x, transfer.y, 6, transfer.sourceId === 'e1' ? p.accent : p.mark);
    }
    for (const target of grouping.targets) {
      if (!target.complete) continue;
      const group = STUDY_GROUPS.find(item => item.id === target.id);
      const arrival = arrivalEvents(groupPlan).find(item => item.targetId === target.id).seconds;
      withOpacity(ctx, ease((seconds - arrival) / 0.2), () => {
        ctx.fillStyle = '#8badd2'; ctx.fillRect(target.x - 46, target.y, 92, 440 - target.y);
        text(ctx, String(group.value), target.x, target.y - 32, 39, p.ink, 'center', 600);
      });
    }
    text(ctx, 'Illustrative records · time bins [start, end) · count', 110, 826, 19, p.muted);
  });
}

export function render(ctx, seconds, width, height) {
  const t = Math.max(0, Math.min(STUDY_DURATION, seconds)), cross = ease((t - 10.9) / 0.6);
  ctx.save(); ctx.scale(width / W, height / H);
  ctx.fillStyle = paletteA.bg; ctx.fillRect(0, 0, W, H);
  withOpacity(ctx, cross, () => { ctx.fillStyle = paletteB.bg; ctx.fillRect(0, 0, W, H); });
  shapeStudy(ctx, t, 1 - cross);
  recordsStudy(ctx, Math.max(0, t - SECOND_START), cross);
  ctx.restore();
}

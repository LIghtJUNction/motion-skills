// Neutral authored studies. These schedules describe the demonstration, not a
// historical recording or a required production order for future projects.
export const studies = {
  pavilion: {
    duration: 16,
    finalHold: [13.8, 16],
    evidence: 'authored construction demonstration',
    keyframes: [0.6, 2.2, 4.5, 6.7, 8.6, 11.3, 14.5],
    steps: [
      {id: 'base', start: 0, end: 0.8},
      ...Array.from({length: 4}, (_, i) => ({id: `rib-${i}`, start: 0.9 + i * 0.52, end: 1.95 + i * 0.52, after: ['base']})),
      {id: 'core', start: 3.65, end: 5.15, after: ['rib-0', 'rib-1', 'rib-2', 'rib-3']},
      {id: 'inlays', start: 5.2, end: 6.2, after: ['core']},
    ],
  },
  glyph: {
    duration: 12,
    finalHold: [9.8, 12],
    evidence: 'authored planar construction demonstration',
    keyframes: [0.5, 2, 4.1, 5.8, 7.4, 9, 10.7],
    steps: [
      {id: 'skeleton', start: 0, end: 1.2},
      {id: 'left', start: 1.2, end: 2.8, after: ['skeleton']},
      {id: 'right', start: 2.8, end: 4.2, after: ['left']},
      {id: 'bar', start: 4.2, end: 5.4, after: ['right']},
      {id: 'optical', start: 5.4, end: 7.2, after: ['bar']},
      {id: 'finish', start: 7.2, end: 9.2, after: ['optical']},
    ],
  },
};

export const clamp = value => Math.min(1, Math.max(0, value));
export const ease = value => {const u = clamp(value); return u * u * (3 - 2 * u);};
export const interval = (time, from, to) => ease((time - from) / (to - from));

export function getStudy(variant) {
  const study = studies[variant];
  if (!study) throw new Error(`Unknown study: ${variant}. Use pavilion or glyph.`);
  return study;
}

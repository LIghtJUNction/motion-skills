// Original illustrative arrangements. Every picture event comes from its scene module.
import * as gesture from './gesture-material-study.mjs';
import * as representation from './representation-study.mjs';
import * as material from './material-event-study.mjs';

const cue = (id, stem, voice, timing, duration, notes, gainDb, extra = {}) => ({ id, stem, voice, ...timing, duration, notes, gainDb, ...extra });
const bed = (id, at, duration, notes, gainDb, extra = {}) => cue(id, 'music', 'sine', { at }, duration, notes, gainDb, { attack: .5, release: .8, ...extra });

function gestureScore() {
  const cues = [
    bed('light-bed', 0, 5.96, [50, 57, 64], -22, { attack: .7, release: 1.2 }),
    bed('contact-bed', 6, 6, [53, 60, 67], -24, { attack: .4, release: 1.0 }),
  ];
  const notes = [69, 76, 72, 67, 74, 69];
  [.6, 1.2, 2.15, 2.8, 3.45, 4.2].forEach((at, i) => {
    cues.push(cue(`light-motif-${i}`, 'music', 'pluck', { at }, .7, [notes[i]], -19, { pan: i % 2 ? .35 : -.35, decay: .24 }));
  });
  [.35, 1.65, 2.95, 4.25].forEach((at, i) => cues.push(cue(`light-pulse-${i}`, 'music', 'kick', { at }, .35, [38], -24, { decay: .09 })));
  [['light-input-a', 81, -.35], ['light-input-b', 88, .35]].forEach(([event, note, pan]) => cues.push(cue(event + '-touch', 'sfx', 'bell', { event }, .45, [note], -25, { pan, decay: .12 })));
  [['depth-peak', 65], ['depth-reverse', 60], ['depth-final', 67]].forEach(([event, note]) => cues.push(cue(event + '-tone', 'music', 'triangle', { event }, .7, [note], -24, { attack: .08, release: .25 })));
  cues.push(cue('contact-rub', 'sfx', 'noise', { event: 'contact-start' }, 3.5, [], -32, { attack: .3, release: .8, cutoffHz: 750, pan: -.12 }));
  cues.push(cue('release-answer', 'music', 'bell', { event: 'contact-release' }, 1.7, [72, 79], -27, { attack: .03, release: .7, decay: .65 }));
  return { duration: gesture.STUDY_DURATION, sampleRate: 48000, seed: 4201, peakDb: -3, fadeOut: .28, cues };
}

function representationScore() {
  const cues = [
    bed('shape-continuity', 0, 11.2, [48, 55, 62], -25, { attack: 1, release: 1.5 }),
    bed('records-continuity', 11.2, 12.8, [50, 57, 64], -25, { attack: .8, release: 2 }),
  ];
  const phrase = [
    [.55, 67], [1.1, 74], [2.2, 71], [3.4, 67], [4.3, 74], [4.95, 76], [5.65, 71], [6.65, 62],
    [11.6, 69], [12.2, 76], [13, 73], [14.15, 69], [15.2, 66], [17.8, 73], [18.5, 76],
  ];
  phrase.forEach(([at, note], i) => cues.push(cue(`phrase-${i}`, 'music', 'pluck', { at }, .95, [note], -21, { pan: i % 3 === 0 ? -.18 : .12, decay: .32, release: .3 })));
  for (const event of ['shape-transfer', 'record-transfer', 'group-start']) {
    cues.push(cue(`${event}-air`, 'sfx', 'noise', { event }, .4, [], -35, { attack: .08, release: .18, cutoffHz: 3500 }));
  }
  [['bin0-arrival', 69], ['bin1-arrival', 73], ['bin2-arrival', 76]].forEach(([event, note]) => {
    cues.push(cue(event + '-resolution', 'sfx', 'bell', { event }, 1.5, [note], -29, { decay: .65, release: .6 }));
  });
  return { duration: representation.STUDY_DURATION, sampleRate: 48000, seed: 5307, peakDb: -3, fadeOut: .7, cues };
}

function materialScore() {
  return { duration: material.STUDY_DURATION, sampleRate: 48000, seed: 6109, peakDb: -3, fadeIn: .15, fadeOut: .7, cues: [
    bed('ribbon-low-space', 0, 8, [38, 45, 52], -23, { attack: 1.8, release: 2.8 }),
    bed('ribbon-upper-tension', 1.6, 5.8, [62, 69], -29, { attack: 1.8, release: 2.2 }),
    cue('ribbon-tension', 'sfx', 'noise', { event: 'ribbon-load' }, 2.2, [], -26, { attack: 1.6, release: .3, cutoffHz: 500, pan: -.2 }),
    cue('ribbon-release-body', 'sfx', 'kick', { event: 'ribbon-release' }, 1, [33], -24, { attack: .008, release: .5, decay: .2 }),
    cue('ribbon-grain', 'sfx', 'noise', { event: 'ribbon-dispersal' }, 3.4, [], -29, { attack: .25, release: 2.2, cutoffHz: 2500, pan: .18 }),
    bed('shell-air-space', 8, 8, [53, 60, 65], -24, { attack: 1.5, release: 2.5 }),
    cue('shell-tension', 'sfx', 'noise', { event: 'shell-load' }, 1.7, [], -28, { attack: 1.3, release: .3, cutoffHz: 900, pan: .1 }),
    cue('shell-release-body', 'sfx', 'bell', { event: 'shell-release' }, 3.8, [77, 84], -28, { attack: .025, release: 1.7, decay: 1.5, pan: -.2 }),
    cue('shell-air-tail', 'sfx', 'noise', { event: 'shell-aftermath' }, 4.0, [], -32, { attack: .2, release: 2.8, cutoffHz: 1800, pan: .12 }),
  ] };
}

export const STUDIES = [
  { id: 'gesture', title: 'Gesture and response', module: 'gesture-material-study.mjs', scene: gesture, split: 6, score: gestureScore },
  { id: 'representation', title: 'Identity through representation', module: 'representation-study.mjs', scene: representation, split: 11.2, score: representationScore },
  { id: 'material', title: 'A material event', module: 'material-event-study.mjs', scene: material, split: 8, score: materialScore },
];

export function studyPlan(study, width = 960, height = 540) {
  const score = study.score();
  return {
    schema_version: 1,
    video: { width, height, fps: 30, duration: study.scene.STUDY_DURATION, audio: 'required', codec: 'h264', pixel_format: 'yuv420p' },
    shots: [
      { id: `${study.id}-a`, start: 0, end: study.split, purpose: 'Demonstrate the first authored mechanism', focal_subject: study.title, camera_reason: 'A fixed frame keeps the causal relationship readable' },
      { id: `${study.id}-b`, start: study.split, end: study.scene.STUDY_DURATION, purpose: 'Demonstrate a different subject and arrangement with the same mechanism', focal_subject: study.title, camera_reason: 'A new fixed composition demonstrates transfer to another subject' },
    ],
    events: study.scene.SOUND_EVENTS,
    sound_cues: score.cues.filter(c => c.event).map(c => ({ id: c.id, event: c.event, offset: c.offset ?? 0, duration: c.duration })),
    text: [],
  };
}

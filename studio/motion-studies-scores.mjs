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
  // Trace duration belongs to the hand. Give each path a different texture.
  cues.push(cue('first-trace', 'sfx', 'brush', { event: 'light-input-a' }, 3.2, [], -27, { attack: .16, release: 1.2, cutoffHz: 980, pan: -.45 }));
  cues.push(cue('second-trace', 'sfx', 'noise', { event: 'light-input-b' }, 3.3, [], -26, { attack: .8, release: .62, cutoffHz: 430, pan: .45 }));
  cues.push(cue('contact-rub', 'sfx', 'brush', { event: 'contact-start' }, 3.6, [], -23, { attack: .3, release: .26, cutoffHz: 750, pan: -.12 }));
  cues.push(cue('press', 'music', 'triangle', { event: 'depth-peak' }, 2.4, [41, 48], -22, { attack: .35, release: 1.1 }));
  return { duration: gesture.STUDY_DURATION, sampleRate: 48000, seed: 4201, peakDb: -3, fadeOut: .28, cues };
}

function representationScore() {
  const cues = [
    bed('shape-continuity', 0, 11.2, [48, 55, 62], -25, { attack: 1, release: 1.5 }),
    bed('records-continuity', 11.2, 12.8, [50, 57, 64], -25, { attack: .8, release: 2 }),
  ];
  // One two-part phrase returns in a new key, then leaves the bins quiet.
  for (const [focus, transfer, note] of [['shape-focus', 'shape-transfer', 55], ['record-focus', 'record-transfer', 57]]) {
    cues.push(cue(focus + '-line', 'music', 'triangle', { event: focus }, 2.3, [note], -23, { attack: .26, release: .95 }));
    cues.push(cue(transfer + '-line', 'music', 'triangle', { event: transfer }, 2.6, [note + 4], -24, { attack: .56, release: 1.3 }));
  }
  cues.push(cue('group-shuffle', 'sfx', 'brush', { event: 'group-start' }, 1.32, [], -23, { attack: .6, release: .22, cutoffHz: 1800 }));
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
    cue('shell-release-body', 'sfx', 'thud', { event: 'shell-release' }, .38, [], -15, { cutoffHz: 510, decay: .08, pan: -.2 }),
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

// APERTURE / 从线到光 — an authored architectural light instrument.
// These are presentation events, never a claim of recorded construction history.
export const DURATION = 40;
export const FPS = 24;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const KEYFRAMES = [0.35, 2.8, 5.7, 9.5, 13.4, 17.2, 20.8, 26.3, 29.8, 38.5];
export const EVENTS = [
  {time: 0, id: 'first-line', kind: 'begin', description: 'An immediately visible arch trace establishes the opening.'},
  {time: 4, id: 'structure-begins', kind: 'anchor', description: 'The line study acquires a solid base and seated footings.'},
  {time: 5.2, id: 'first-rib', kind: 'assembly', description: 'The front arch begins to meet its sockets.'},
  {time: 7.4, id: 'rib-cascade', kind: 'assembly', description: 'Repeated arches establish the vaulted depth.'},
  {time: 10.6, id: 'structure-settles', kind: 'contact', description: 'Seven ribs and their longitudinal ties are seated.'},
  {time: 11, id: 'optical-core', kind: 'anchor', transition: 'editorial-cut', description: 'An explicit cut moves from the whole structure to the approaching open optical mechanism.'},
  {time: 12.2, id: 'trunnions-seat', kind: 'contact', description: 'The lateral suspension shafts meet the central rib.'},
  {time: 14.2, id: 'radial-arrivals', kind: 'assembly', description: 'Segmented bezels and radial fins converge around the clear opening.'},
  {time: 15.6, id: 'iris-seats', kind: 'contact', description: 'Nine overlapping iris leaves settle into their common axis.'},
  {time: 16.6, id: 'machined-detail', kind: 'refinement', description: 'Gaskets, retaining rings, recessed bolts and edge hardware become present.'},
  {time: 17.2, id: 'diagnostic-view', kind: 'inspection', description: 'Stable functional group colors inspect the completed geometry.'},
  {time: 18, id: 'surface-handoff', kind: 'anchor', description: 'The same constructed object changes from diagnostic color to physical materials.'},
  {time: 21.8, id: 'materials-complete', kind: 'surface', description: 'Ivory ceramic, brushed aluminum, dark anodized metal and champagne brass are finished.'},
  {time: 22.2, id: 'light-ignition', kind: 'light', description: 'Warm integrated illumination and the iris movement begin together.'},
  {time: 24, id: 'finished-passage', kind: 'anchor', description: 'The completed instrument receives a close surface study and a spatial orbit.'},
  {time: 25.72, id: 'front-bay-entry', kind: 'camera-clearance', description: 'The camera crosses the first arch plane at z=1.8 through its real central opening.'},
  {time: 26.3, id: 'inside-first-bay', kind: 'detail', description: 'At z=1.65, past the front rib back face at approximately 1.71, the camera inspects the open iris without crossing the optical mechanism.'},
  {time: 26.92, id: 'front-bay-exit', kind: 'camera-clearance', description: 'The camera leaves through the same clear arch opening.'},
  {time: 28, id: 'vault-reveal', kind: 'cut', description: 'A high diagonal view exposes the seven-rib depth and the rear mechanism.'},
  {time: 31.6, id: 'reverse-study', kind: 'cut', description: 'A low rear view gives weight to the suspension and illuminated structure.'},
  {time: 35, id: 'hero-landing', kind: 'anchor', description: 'A composed frontal three-quarter view begins the final landing.'},
  {time: 37.8, id: 'final-hold', kind: 'hold', description: 'Camera, iris and construction are fully settled.'},
  {time: 40, id: 'end', kind: 'end', description: 'The completed hero image remains on screen.'},
];
export const STAGES = [
  {id: 'spatial-lines', from: 0, to: 4},
  {id: 'clay-structure', from: 4, to: 11},
  {id: 'optical-assembly', from: 11, to: 16.2},
  {id: 'geometry-inspection', from: 16.2, to: 18},
  {id: 'material-and-light', from: 18, to: 24},
  {id: 'finished-exploration', from: 24, to: 35},
  {id: 'hero-ending', from: 35, to: 40},
];
export const SCENE = {ribCount: 7, coreY: 2.16, coreZ: 0, archBaseY: 0.31, outerRadius: 2.15, shoulder: 1.32};
export const clamp = x => Math.max(0, Math.min(1, x));
export const ease = x => {x = clamp(x); return x * x * (3 - 2 * x);};
export const interval = (t, a, b) => ease((t - a) / (b - a));
export const lerp = (a, b, u) => a + (b - a) * u;
export const stageAt = t => STAGES.find(s => t >= s.from && t < s.to)?.id || (t >= DURATION ? 'hero-ending' : 'spatial-lines');

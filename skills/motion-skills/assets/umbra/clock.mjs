import { motionTrack } from '../../scripts/motion-track.mjs';
import { phaseState } from '../../resources/techniques/parametric-curve-anatomy/scripts/folded-swarm.mjs';
import { musicClock } from '../../resources/techniques/abstract-field-sculpture/scripts/ink-field.mjs';

export function pictureClock(lanes) {
  const sound = musicClock(lanes);
  const track = keys => {
    const sample = motionTrack(keys);
    return t => sample(t).value;
  };
  const span = track([[0,4.6],[1.5,3.47],[2.8,1.63],[3.7,1.15],[4.7,1.09],
    [5.5,.72],[6.5,.43],[8,.19],[9,.24],[10.9,.027],[16,.4],
    [17.2,1.94],[18.5,1.65],[20,1.13],[21.6,1.045],[23,1.22],[23.8,1.42],
    [25,.21],[26,.157],[28,.126]]);
  const focus = track([[0,1],[1.22,.945],[2.86,.46],[3.8,0],[28,0]]);
  const sun = track([[0,.49],[5,.44],[6.7,.54],[8.5,.74],[10,.98],[12,.63],
    [13.6,.53],[15,.47],[16.02,.345],[17,.45],[19,.61],[28,.19]]);
  const roll = track([[0,-.57],[2,-.29],[3.53,.09],[5,-.10],[6.75,.25],[7.78,-.35],[10,-1.14],[28,0]]);
  return t => {
    const s = sound(t);
    const { open } = phaseState(t, { delay: 16, openAt: .1, openFor: 1, holdFor: .45, closeFor: .95, cycle: 3 });
    return [t,s.low,s.air,s.hit,s.travel,span(t),focus(t),sun(t),roll(t),open].join(' ');
  };
}

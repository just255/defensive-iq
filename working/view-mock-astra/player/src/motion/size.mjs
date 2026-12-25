// The clip sized to the man. It was made for one height: every place in it is drawn nearer the ground and the middle by one number,
// his leg and trunk against the clip's own, so his feet, hips and shoulders come where a man of his height would have them. What must
// stay where it was, such as the spot where bat and ball meet, is then put back by sliding all of him over the ground.
import { long, minus, plus, times } from './turns.mjs';

const clipHeight = clip => ['Left', 'Right'].reduce((sum, side) => {
  const [hip, knee, ankle] = ['UpLeg', 'Leg', 'Foot'].map(part => clip[side+part].at);
  return sum + (long(minus(knee, hip)) + long(minus(ankle, knee)) + long(minus(clip.Neck.at, hip)))/2;
}, 0);
const ownHeight = at => ['L', 'R'].reduce((sum, side) => {
  const [hip, knee, ankle] = ['hip', 'knee', 'ankle'].map(part => at[`${part}.${side}`]);
  return sum + (long(minus(knee, hip)) + long(minus(ankle, knee)) + long(minus(at.neck, hip)))/2;
}, 0);
export const sizeFor = (standing, at) => ownHeight(at)/clipHeight(standing);

export const sizedPlace = (place, size, slide) => plus(times(place, size), slide);
export const sizedClip = (clip, size, slide = [0,0,0]) => Object.fromEntries(Object.entries(clip).map(([bone, { at, turn }]) => [bone, { at: sizedPlace(at, size, slide), turn }]));
// The bat keeps its length, so it is the place `far` up from the knob, in the bottom hand, that moves with him.
export const sizedBat = ({ knob, along }, far, size, slide = [0,0,0]) => ({ knob: plus(sizedPlace(plus(knob, along, far), size, slide), along, -far), along });
// How far to slide him over the ground so that `now` comes to `wanted`.
export const slideTo = (wanted, now) => { const [x,,z] = minus(wanted, now); return [x,0,z]; };

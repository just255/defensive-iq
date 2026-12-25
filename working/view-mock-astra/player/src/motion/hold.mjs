// How his hands lie on the handle of a bat: the left at the bottom, the right on top of it.
import { boneOf } from './clip-map.mjs';
import { about, after, back, between, dot, frame, minus, plus, times, turned, turnTo, unit } from './turns.mjs';

const PALM = .010, DOWN = .55;     // the palm's face from the wrist's own line, at girth 1; the handle down the hand, in hand lengths
export const INWARD = { L: [-1,0,0], R: [1,0,0] };   // the way the palm faces
const SLANT = [0,-.32,.947];       // how the bat runs through either hand, knob to tip: out past the first finger's middle
const TOP_ROLL = 50;               // degrees the top palm is turned about the bat from facing the bottom one

// The point of the hand the middle of a handle this thick goes through, from the wrist, with `leather` meters of glove on the palm.
export const holdPoint = (side, { length, girth }, radius, leather = 0) => [INWARD[side][0]*(PALM*girth + radius + leather), -DOWN*length, .002*girth];
// How far from the knob the clip's hand holds the bat, in a pose in which both hands are closed on it.
export function fromKnob(side, clip, { knob, along }) {
  const [a,b] = ['Index1', 'Pinky1'].map(name => clip[boneOf('Hand'+name, side)].at);
  return dot(minus(between(a, b, .5), knob), along);
}
// Both hands' turns: the bottom one as the clip turns it, laid along the handle; the top one's palm facing it from the other side.
export function handsOn({ along }, bottomTurn) {
  const bottom = after(turnTo(turned(bottomTurn, SLANT), along), bottomTurn), facing = times(turned(bottom, INWARD.L), -1);
  const top = after(frame(along, turned(about(along, TOP_ROLL*Math.PI/180), facing)), back(frame(SLANT, INWARD.R)));
  return { L: bottom, R: top };
}
export const wristAt = ({ knob, along }, far, turn, point) => minus(plus(knob, times(along, far)), turned(turn, point));
export const HANDLE_WAY = unit(SLANT);

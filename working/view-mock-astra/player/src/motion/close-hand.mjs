// The fingers closed around a handle: each part curls from its open rest until it touches. Worked out once, as turns in the hand.
// In a glove, its leather lies between the two, and the thumb laid over the fingers then opens as a whole to make room for it.
import { DIGITS } from './clip-map.mjs';
import { about, after, cross, dot, long, minus, plus, times, turned, turnTo, unit } from './turns.mjs';

const RADIUS = { thumb: .0115, index: .0088, middle: .0094, ring: .0088, pinky: .0076 };   // half as thick as each finger, at girth 1
const ACROSS = 14;                                            // degrees the fingers slant toward the little one as they leave the palm
const THUMB = [[43,-14,-8], [-12,16,-10], [-5,0,8]];          // the thumb laid over them: turns about x, y and z at its three joints
const MOST = 100, STEP = Math.PI/180;
const mirror = ([x,y,z,w]) => [x,-y,-z,w], across = ([x,y,z]) => [-x,y,z];

// `at` are the figure's joints at rest; `point` and `way` the handle's middle and direction in the hand, `radius` its radius, `leather`
// how thick his glove is there, 0 for a bare hand. All in meters.
// Gives { digit: [turn, turn, turn] }, each in the frame of the hand. All of it is worked out on a left hand.
export function closeHand(side, at, girth, { point, way, radius, leather = 0 }) {
  const left = side === 'L' ? v => v : across, middle = left(point), wrist = at[`wrist.${side}`];
  const out = p => { const v = minus(p, middle); return minus(v, times(way, dot(v, way))); };   // from the handle's middle line straight to `p`
  // How near the middle line of a part comes to the handle's.
  const nearest = (from, turn, part) => Math.min(...[.5,1].map(f => long(out(plus(from, turned(turn, part), f)))));
  return Object.fromEntries(DIGITS.map(digit => {
    const [a,b,c] = [1,2,3].map(n => left(minus(at[`${digit}${n}.${side}`], wrist))), first = minus(b,a), second = minus(c,b);
    const parts = [first, second, times(turned(turnTo(first, second), second), .75)], thick = radius + leather + RADIUS[digit]*girth;
    let from = a, before = [0,0,0,1];
    const turns = parts.map((part, i) => {
      const [x,y,z] = (digit === 'thumb' ? THUMB[i] : i ? [0,0,0] : [ACROSS,0,0]).map(n => n*STEP);
      const start = after(before, after(about([1,0,0],x), after(about([0,1,0],y), about([0,0,1],z)))), curled = angle => after(start, about([0,0,1], -angle*STEP));
      const near = angle => nearest(from, curled(angle), part);
      let angle = 0;
      if (digit !== 'thumb' || i) while (angle < MOST && near(angle) > thick && near(angle+1) <= near(angle) + 1e-5) angle++;
      before = curled(angle);
      from = plus(from, turned(before, part));
      return before;
    });
    const laid = digit === 'thumb' && leather ? opened(a, parts, turns, thick) : turns;
    return [digit, side === 'L' ? laid : laid.map(mirror)];
  }));

  // The thumb turned at its first joint, straight away from the handle, by the fewest whole degrees that leave all of its parts clear.
  function opened(root, parts, turns, thick) {
    const tip = parts.reduce((from, part, i) => plus(from, turned(turns[i], part)), root), axis = unit(cross(minus(tip, root), out(tip)));
    for (let angle = 0; angle <= MOST; angle++) {
      const wide = turns.map(turn => after(about(axis, angle*STEP), turn));
      let from = root;
      if (parts.every((part, i) => { const clear = nearest(from, wide[i], part) >= thick; from = plus(from, turned(wide[i], part)); return clear; })) return wide;
    }
    throw new Error(`The thumb does not clear a handle ${thick} m from its middle line`);
  }
}

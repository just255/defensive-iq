import { forearm } from './arm.mjs';
import { hand } from './hand.mjs';
import { lerp } from './shapes.mjs';

// The bare left hand and forearm as the glove needs them: their own cross-sections, read back from the pieces that build them, so that
// the glove follows whatever they become. Meters from the wrist. Every ring runs from the thumb side over the back of the hand.
export const DIGITS = ['thumb','index','middle','ring','pinky'];

const dot = (p, q) => p.reduce((s,v,i) => s+v*q[i], 0), minus = (p, q) => p.map((v,i) => v-q[i]);
const middleOf = points => [0,1,2].map(k => points.reduce((s,p) => s+p[k], 0)/points.length);
const inOrder = (points, over, thumbward) => {
  const middle = middleOf(points), turn = p => (Math.atan2(dot(minus(p,middle),over), dot(minus(p,middle),thumbward))+2*Math.PI)%(2*Math.PI);
  return points.slice().sort((p,q) => turn(p)-turn(q));
};

// The palm's three rings of eight corners, and for each digit its joints, its four rings of five, and the two points inside each knuckle.
export function bareHand(body) {
  const pieces = hand('L'), at = { 'wrist.L': [0,0,0] };
  for (const [name, joint] of Object.entries(pieces[0].joints(body, { at }))) at[name] = joint.at;
  const pointsOf = name => pieces.find(p => p.name === name+'.L').build(body, { at })[0].points;
  const palm = pointsOf('hand').sort((p,q) => q[1]-p[1]).slice(1);  // without the point inside the forearm
  const across = ring => inOrder(ring, [1,0,0], [0,0,1]);
  const digits = Object.fromEntries(DIGITS.map(digit => {
    const centers = [1,2,3].map(i => at[digit+i+'.L']), rings = [], inside = [];
    for (const [i, center] of centers.entries()) {
      const points = pointsOf(digit+(i+1)), axis = minus(middleOf(points),center).map((v,_,all) => v/Math.hypot(...all));
      const along = points.slice().sort((p,q) => dot(minus(p,q),axis)), first = i ? 1 : 0;
      const over = [-axis[1],axis[0],0];
      rings.push(inOrder(along.slice(first,first+5), over, [0,0,1]));
      if (i) inside.push(along[0]);
      if (i < 2) inside.push(along.at(-1)); else rings.push(inOrder(along.slice(first+5), over, [0,0,1]));
    }
    return [digit, { centers, rings, inside }];
  }));
  return { wrist: across(palm.slice(0,8)), heel: across(palm.slice(8,16)), knuckles: across(palm.slice(16)), digits };
}

// The forearm at a height above the wrist: its outline, ten corners on the straight lines from the wrist to its next ring, and for each
// side of it how far the arm stands out beyond that side, since its long planes are folded from corner to corner.
export function bareForearm(body) {
  const { points, faces } = forearm('L').build(body, { at: { 'elbow.L': [0,body.forearm,0] } })[0];
  const next = Math.min(...points.map(p => p[1]).filter(y => y > .001)), ring = y => inOrder(points.filter(p => Math.abs(p[1]-y) < 1e-6), [1,0,0], [0,0,1]);
  const low = ring(0), high = ring(next), joined = (p, q) => faces.some(face => [p,q].every(point => face.includes(points.indexOf(point))));
  return y => {
    const outline = low.map((p,i) => lerp(p,high[i],y/next));
    const bulge = outline.map((a, i) => {
      const k = (i+1)%10, b = outline[k], fold = joined(low[i],high[k]) ? lerp(low[i],high[k],y/next) : lerp(low[k],high[i],y/next);
      return Math.max(0, ((fold[0]-a[0])*(a[2]-b[2]) + (fold[2]-a[2])*(b[0]-a[0]))/Math.hypot(b[0]-a[0],b[2]-a[2]));
    });
    return { outline, bulge };
  };
}

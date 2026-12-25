import { CUFF, strapMap } from './batting_map.mjs';
import { BACK, aside, isBack } from './batting_palm.mjs';
import { lerp, panel, panels } from './shapes.mjs';

// The cuff around the forearm and the strap around the cuff. They follow the forearm's own outline, so the room is the same on any arm.
const ROOM = .0016, THICK = .0013;                  // between the arm and the cuff, and the cuff itself
const CLOSED = .012;                                // the lining runs down to this height and there into the arm: nothing to see through
const EDGE = .0045;                                 // the band of trim along the opening
const STRAP = { low: .0055, high: .0309, up: .0020, bevel: .0005 };
const TAB = { from: -.019, to: .021, up: .0011, edge: .0016 };  // the strap's end over the back, from the thumb side to the little finger

const closed = ring => [...ring, ring[0]];

export function cuffLeather(arm, wrist, map, back) {
  // The arm's ten corners, and the crest between two of them.
  const at = (y, off) => {
    const { outline: r, bulge } = arm(y);
    return aside([...r.slice(0,3), lerp(r[2],r[3],.5), ...r.slice(3)], [...bulge.slice(0,3), ...bulge.slice(2)].map(b => b+off));
  };
  const outer = ROOM+THICK;
  const mapped = ring => ring.map(p => map.at(p, back(p[2],-p[1])));
  const rings = [wrist, mapped(at(.005,outer)), mapped(at(CUFF-EDGE,outer))].map(closed);
  const mouth = [at(CUFF-EDGE,outer), at(CUFF-.0004,outer), at(CUFF,outer-.0005), at(CUFF,ROOM)].map(closed);
  const lining = [at(CUFF,ROOM), at(CLOSED+.002,ROOM), at(CLOSED,-.001)].map(closed);
  const faces = { back: [], palm: [], trim: [], strap: [], strapEdge: [] };
  const wall = (rows, zone) => rows.slice(1).forEach((up, r) => { for (let i = 0; i < 11; i++) faces[zone(i)].push(...panels(rows[r].slice(i,i+2), up.slice(i,i+2))); });
  wall(rings, i => isBack(i) ? 'back' : 'palm');
  wall(mouth, () => 'trim');
  wall(lining, () => 'palm');
  return { ...faces, ...strap(at, outer, map) };
}

// A ring around the arm with how far each corner is from the middle of the back, measured on the ring itself, so that a word on the strap
// stands straight although the arm widens. It begins and ends under the wrist, where the seam is.
const SEAM = 8;
function measured(ring) {
  const points = Array.from({ length: 12 }, (_, i) => ring[(SEAM+i)%11].slice()), run = [0];
  for (let i = 1; i < 12; i++) run.push(run[i-1]+Math.hypot(...points[i].map((v,k) => v-points[i-1][k])));
  const i = BACK.crest-SEAM+11, [a,b] = points[i][2] > 0 ? [i,i+1] : [i-1,i];
  const zero = run[a]+(run[b]-run[a])*points[a][2]/(points[a][2]-points[b][2]);
  return { points, run: run.map(v => v-zero) };
}

function strap(at, outer, map) {
  const { low, high, up, bevel } = STRAP, middle = (low+high)/2, top = outer+up;
  const ring = (y, off) => measured(at(y,off)), lay = (p, along) => map.at(p, strapMap(along, middle-p[1]));
  const face = [ring(low+bevel,top), ring(high-bevel,top)].map(({ points, run }) => points.map((p,i) => lay(p,run[i])));
  const edges = [...panels(ring(low,outer-.0004).points, face[0]), ...panels(face[1], ring(high,outer-.0004).points)];

  // The loose end lies on the band, bent where the band is, with a slanting edge all round.
  const { from, to, up: rise, edge } = TAB, bends = ring(middle,top).run.flatMap((s,i) => s > from+.002 && s < to-.002 ? [i] : []);
  const line = (y, off, wider) => {
    const { points, run } = ring(y,off), on = s => { const i = run.findIndex(v => v >= s); return lerp(points[i-1], points[i], (s-run[i-1])/(run[i]-run[i-1])); };
    return [[on(from-wider),from], ...bends.map(i => [points[i],run[i]]), [on(to+wider),to]];
  };
  const [bottom, brim] = [low+bevel+edge, high-bevel-edge];
  const [lower, upper] = [bottom,brim].map(y => line(y,top+rise,0).map(([p,s]) => lay(p,s)));
  const [foot, head] = [bottom-edge,brim+edge].map(y => line(y,top-.0002,edge).map(([p]) => p)), last = lower.length-1;
  return { strap: [...panels(...face), ...panels(lower,upper)], strapEdge: edges,
    tabEdge: [...panels(foot,lower), ...panels(upper,head), ...panel(foot[0],lower[0],upper[0],head[0]), ...panel(lower[last],foot[last],head[last],upper[last])] };
}

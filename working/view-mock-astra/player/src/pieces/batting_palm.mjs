import { fan, lerp, panels, sectionLid, standOff } from './shapes.mjs';

// The leather over the hand between the wrist and the fingers, and the knuckle pads on its back.
const LEATHER = .0015, PALM = .0010;  // thinner where it holds the bat
const CREST = .0010;                         // the back is two planes that meet over the middle of the hand

// Eight corners of the hand become eleven: two that the forearm has as well, and the crest. Between corners FIRST and LAST lies the back.
export const BACK = { first: 0, crest: 3, last: 5 };
export const eleven = r => [r[0], lerp(r[0],r[1],.5), r[1], lerp(r[1],r[2],.5), ...r.slice(2,7), lerp(r[6],r[7],.5), r[7]];
export const isBack = i => i >= BACK.first && i < BACK.last;
const thickness = Array.from({ length: 11 }, (_, i) => i > BACK.last && i < 10 ? PALM : LEATHER);

// Stand a level ring off sideways, whatever the heights of its corners.
export function aside(ring, off) {
  return standOff(ring.map(([x,,z]) => [x,0,z]), off).map(([x,,z], i) => [x,ring[i][1],z]);
}
const covered = (ring, crest) => aside(eleven(ring), thickness).map(([x,y,z], i) => i === BACK.crest ? [x+crest,y,z] : [x,y,z]);

export function handLeather({ wrist, heel, knuckles }, map, back) {
  const low = covered(knuckles, CREST).map(([x,y,z]) => [x,y-.001,z]), top = covered(heel, CREST*.7);
  const rings = [covered(wrist,0), top, top.map((p,i) => lerp(p,low[i],.5)).map(([x,y,z], i) => [isBack(i) && i ? x+.0008 : x,y,z]), low]
    .map(ring => ring.map(p => map.at(p, back(p[2],-p[1]))));
  const closed = rings.map(ring => [...ring, ring[0]]), faces = { back: [], palm: [] };
  for (let r = 1; r < closed.length; r++) for (let i = 0; i < 11; i++)
    faces[isBack(i) ? 'back' : 'palm'].push(...panels(closed[r].slice(i,i+2), closed[r-1].slice(i,i+2)));
  return { wrist: rings[0], back: faces.back, palm: faces.palm, end: sectionLid(closed.at(-1)).map(face => face.reverse()) };
}

// Where the back's surface is at a height and a place across it.
function surfaceOf(faces) {
  const triangles = faces.flatMap(f => f.slice(2).map((c,i) => [f[0],f[i+1],c]));
  return (y, z) => Math.max(...triangles.flatMap(([a,b,c]) => {
    const det = (b[1]-a[1])*(c[2]-a[2]) - (c[1]-a[1])*(b[2]-a[2]);
    const s = ((y-a[1])*(c[2]-a[2]) - (c[1]-a[1])*(z-a[2]))/det, t = ((b[1]-a[1])*(z-a[2]) - (y-a[1])*(b[2]-a[2]))/det;
    return s >= -1e-6 && t >= -1e-6 && s+t <= 1+1e-6 ? [a[0]+s*(b[0]-a[0])+t*(c[0]-a[0])] : [];
  }));
}

// A pad over each knuckle: its foot sunk into the leather, a shoulder, and a crown hardly higher. [across, toward the wrist]: shares of
// the hand's girth and length; then half its width and length. Each lies in one plane of the back, so its own planes stay even.
const PADS = { index: [.0326,.405,.0074,.076], middle: [.0130,.412,.0092,.084], ring: [-.0100,.398,.0092,.080], pinky: [-.0312,.368,.0074,.066] };
const OUTLINE = [[.55,-1],[1,-.25],[.80,.70],[0,1],[-.80,.70],[-1,-.25],[-.55,-1]];
const RISE = [[1,-.0002],[.52,.0012],[0,.0019]];

export function knucklePads(body, faces, map, back) {
  const height = surfaceOf(faces);
  return Object.values(PADS).flatMap(([z, down, wide, long]) => {
    const on = (u, v, rise) => {
      const p = [0, (-down+v*long)*body.hand, (z+u*wide)*body.handGirth];
      p[0] = height(p[1],p[2])+rise;
      return map.at(p, back(p[2],-p[1]));
    };
    const [foot, shoulder] = RISE.slice(0,2).map(([k, rise]) => OUTLINE.map(([u,v]) => on(k*u,k*v,rise))).map(ring => [...ring, ring[0]]);
    return [...panels(foot, shoulder), ...fan(shoulder, on(0,0,RISE[2][1]))].map(face => face.slice().reverse());
  });
}

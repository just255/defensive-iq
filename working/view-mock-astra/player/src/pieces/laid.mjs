// What lies on cloth or on a shoe: a pad that follows whatever is under it, a plate bent around it, and a strap with straight edges.
import { boxed, reach } from './rays.mjs';
import { backedPatch, cornerNormals, panels } from './shapes.mjs';

export const less = (p, q) => p.map((v,k) => v-q[k]), dot = (p, q) => p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
export const cross = ([a,b,c],[x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x], sized = v => { const n = Math.hypot(...v); return v.map(x => x/n); };
const triangles = faces => faces.flatMap(face => face.slice(2).map((p,i) => [face[0],face[i+1],p]));

// Where on each of its planes the pad is held off the cloth: shares of its three corners.
const STEPS = 6, INSIDE = Array.from({ length: STEPS+1 }, (_,i) => Array.from({ length: STEPS+1-i }, (_,j) => [i/STEPS,j/STEPS,1-(i+j)/STEPS])).flat();
const ROUNDS = 12;
// The corners of a pad, `aims`, each moved along its line from `center` until it stands `lift` off the outside of the `cloth`; `planes`
// names the corners of each of the pad's triangles. Where the cloth bulges between the corners they stand off farther, so that it never
// comes through.
export function laidOver(cloth, center, aims, planes, lift) {
  const under = boxed(cloth);
  const ways = aims.map(p => sized(less(p,center))), far = ways.map(way => reach(center,way,under)+lift);
  const held = planes.flatMap(plane => INSIDE.map(shares => {
    const way = sized([0,1,2].map(k => plane.reduce((sum,i,n) => sum+shares[n]*far[i]*ways[i][k],0)));
    return { plane, way, least: reach(center,way,under)+lift };
  }));
  for (let round = 0; round < ROUNDS; round++) for (const { plane, way, least } of held) {
    // The pad's plane is where dot(normal, place) = level; along `way` it is `at` far.
    const [a,b,c] = plane.map(i => ways[i].map(v => v*far[i])), normal = cross(less(b,a),less(c,a)), at = dot(normal,a)/dot(normal,way), short = least-at;
    if (!(short > 1e-6)) continue;
    // What each corner has in this place, so that together they raise it by what it is short.
    const place = way.map(v => v*at), size = dot(normal,normal), share = [[b,c],[c,a],[a,b]].map(([p,q]) => Math.max(0,dot(normal,cross(less(q,p),less(place,p)))/size)), all = dot(share,share);
    plane.forEach((i,n) => { far[i] += short*share[n]/all; });
  }
  return ways.map((way,i) => center.map((v,k) => v+far[i]*way[k]));
}

// A plate bent around what is under it, `lift` off it at its corners and closed down into it. Each of its `sections`, from low to high,
// looks from a `center` inside along `front` and turns from there toward his left by each of `turns`, in degrees. Where something under it
// bulges between the corners, they stand off farther, so that it never comes closer than CLEAR.
const CLEAR = .002, SUNK = .002, PARTS = 5;
export function wrapped(cloth, sections, turns, lift) {
  // Every turn is less than a quarter, so what lies behind all the centers is never met.
  const under = boxed(cloth.filter(face => face.some(p => sections.some(({ center, front }) => dot(less(p,center),front) > 0)))), last = [sections.length-1,turns.length-1];
  // A place on the plate, by its row and its turn; between two of them for what lies between.
  const ray = (row, column) => {
    const i = Math.min(Math.floor(row),last[0]-1), j = Math.min(Math.floor(column),last[1]-1), mix = (a,b,f) => a.map((v,k) => v+f*(b[k]-v));
    const front = mix(sections[i].front,sections[i+1].front,row-i), a = (turns[j]+(column-j)*(turns[j+1]-turns[j]))*Math.PI/180;
    return { center: mix(sections[i].center,sections[i+1].center,row-i), way: [Math.sin(a),front[1]*Math.cos(a),front[2]*Math.cos(a)] };
  };
  const rows = sections.map((_,i) => turns.map((turn,j) => {
    const { center, way } = ray(i,j), foot = reach(center,way,under);
    if (!foot) throw new Error(`nothing to lie on from ${center} at ${turn} degrees`);
    return { center, way, foot, far: foot+lift };
  }));
  const at = ({ center, way }, far) => center.map((v,k) => v+far*way[k]);
  const faces = () => { const places = rows.map(row => row.map(p => at(p,p.far))); return places.slice(1).flatMap((row,i) => panels(places[i],row)); };
  const between = Array.from({ length: last[0]*PARTS+1 }, (_,r) => Array.from({ length: last[1]*PARTS+1 }, (_,c) => {
    const { center, way } = ray(r/PARTS,c/PARTS);
    return { center, way, least: reach(center,way,under)+CLEAR, corners: [Math.floor(r/PARTS),Math.ceil(r/PARTS)].flatMap(i => [Math.floor(c/PARTS),Math.ceil(c/PARTS)].map(j => rows[i][j])) };
  })).flat();
  for (let round = 0; round < ROUNDS; round++) {
    const plate = boxed(faces()), low = between.map(p => ({ corners: p.corners, short: p.least-reach(p.center,p.way,plate) })).filter(({ short }) => short > 1e-5);
    if (!low.length) break;
    const raise = new Map();
    for (const { corners, short } of low) for (const corner of corners) raise.set(corner,Math.max(raise.get(corner) ?? 0,short));
    for (const [corner,short] of raise) corner.far += short;
  }
  const foot = new Map(rows.flat().map(p => [at(p,p.far).join(),at(p,p.foot-SUNK)])), face = faces();
  return [...face,...backedPatch(face,p => foot.get(p.join()))];
}

// The middle, from side to side, of what is around `center`.
export function middleOf(cloth, [x,y,z]) {
  const under = boxed(cloth);
  return [x+(reach([x,y,z],[1,0,0],under)-reach([x,y,z],[-1,0,0],under))/2,y,z];
}

// A strap on the `cloth`: what of it lies between the planes `within`, each [a place on it, the way in], taken `lift` off it and closed
// toward it. Its edges are straight, and it turns with every plane of the cloth.
export function strapOn(cloth, within, lift) {
  const round = v => Math.round(v*1e7)/1e7+0;
  const top = cloth.flatMap(face => {
    let part = face;
    for (const [place, way] of within) part = keep(part,p => dot(less(p,place),way));
    part = part.map(p => p.map(round)).filter((p,i,all) => p.join() !== all[(i+1)%all.length].join());
    return part.length > 2 && Math.hypot(...triangles([part]).map(([a,b,c]) => cross(less(b,a),less(c,a))).reduce((sum,n) => sum.map((v,k) => v+n[k]))) > 1e-8 ? [part] : [];
  });
  const raised = new Map([...cornerNormals(top)].map(([key,normal]) => { const way = sized(normal); return [key,key.split(',').map((v,k) => +v+lift*way[k])]; }));
  const foot = new Map([...raised].map(([key,p]) => [p.join(),key.split(',').map(Number)])), faces = top.map(face => face.map(p => raised.get(p.join())));
  return [...faces, ...backedPatch(faces,p => foot.get(p.join()))];
}

// The part of a convex face where `side` is not negative.
function keep(face, side) {
  return face.flatMap((p,i) => {
    const q = face[(i+1)%face.length], s = side(p), t = side(q), here = s >= -1e-9 ? [p] : [];
    if ((s > 1e-9 && t < -1e-9) || (s < -1e-9 && t > 1e-9)) here.push(p.map((v,k) => v+(q[k]-v)*s/(s-t)));
    return here;
  });
}

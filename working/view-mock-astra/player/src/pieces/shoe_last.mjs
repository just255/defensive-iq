import { ankleGirth } from './shapes.mjs';
import { shoeSize } from './muscles.mjs';

// The form every part of the shoe is built on: its landmarks on his left half, front to back, in fractions of the outsole's
// length. x from the middle, y up from the ground, z forward from the back of the outsole.
export const ANKLE = .23, BALL = .68;
export const PIVOT = .030;   // the toe joint's height, in meters
const SIZE = .285;           // the length the fractions were measured for

// The outsole's plan with the heights of its three edges: under the sole, between sole and midsole, top of the midsole.
const PLAN = [
  [.042,.995,[.074,.089,.109]], [.093,.945,[.056,.071,.091]], [.141,.850,[.039,.054,.074]], [.168,BALL,[.032,.048,.068]],
  [.119,.490,[.042,.060,.084]], [.115,.370,[.044,.064,.091]], [.1525,.190,[.044,.065,.092]], [.133,.070,[.044,.065,.092]],
  [.054,.000,[.044,.065,.092]],
];
export const BEND = 3;       // where the toe piece ends and the rear begins, in PLAN and in the crease

// The crease along the side, from the toe cap to the heel.
const CREASE = [[.043,.151,.988],[.095,.150,.936],[.145,.143,.845],[.174,.137,BALL],[.146,.177,.500],[.139,.207,.360],[.157,.253,.170],[.137,.228,.035],[.056,.208,-.022]];
// The dome above it, to the ball: its shoulder behind the toe cap, and the edge of its flat top.
const SHOULDER = [[.111,.188,.840],[.134,.213,BALL]];
const TOP = [[.038,.188,.950],[.049,.226,.840],[.055,.274,BALL]];
// The opening: throat, front corner, lowest at the side, behind the ankle bone, heel top.
// Its back is lower than the ankle needs, so that the heel ends in a soft roll.
const COLLAR = [[.060,.405,.410],[.124,.385,.360],[.145,.315,.205],[.120,.340,.108],[.056,.364,.050]];

export const toeward = b => b.foot*shoeSize(b).length;
export function last(b) {
  // A long foot is not as much wider and higher as it is longer. Near the opening the shoe follows the leg instead.
  const bulk = SIZE*Math.sqrt(b.foot/SIZE), leg = SIZE*ankleGirth(b), size = shoeSize(b), wide = bulk*size.width;
  // Shoe size: the heel and the ankle stay, the length goes forward.
  const reach = z => (z-ANKLE)*(z > ANKLE ? toeward(b) : b.foot);
  const point = (share = 0) => ([x,y,z]) => [
    x*(wide + share*(leg-wide)), y*bulk - b.ankle, reach(z) + share*((z-ANKLE)*leg - reach(z))];
  // The welt spreads a little at the waist, where the wall above it is wider than the sole.
  const edge = (i, spread = 0) => PLAN.map(([x,z,y]) => point()([Math.max(x, Math.min(x+spread, .125)), y[i], z]));
  const collar = COLLAR.map(point(.9)), shoulder = SHOULDER.map(point()), top = TOP.map(point());
  level(collar, 1, top.at(-1), collar[0], shoulder.at(-1));
  // Underneath, one corner is enough for the waist.
  const under = PLAN.map(([x,z,y], i) => [.95*x, y[0], z - .012*(i < BEND ? 1 : i < PLAN.length-1 ? 0 : -1)]);
  under.splice(BEND+1, 2, [.104,.043,.430]);
  const front = reach(.995), back = point(.5)(CREASE.at(-1))[2];
  // Where a point lands on the paint map `shoe`, the same for both sides: u from the back of the heel to the tip of the
  // toe, v from the ground up in the same scale (the canvas is half as high as it is long), so that a logo on the side keeps its
  // proportions at every shoe size. The collar's top then comes to about .8, not 1: a shoe is lower than half its length. Over the forefoot, which
  // lies flat, v goes on across the top instead of standing still.
  const uv = ([x,y,z]) => {
    const u = Math.min(1,Math.max(0,(z-back)/(front-back))), f = Math.min(1,Math.max(0,(z-reach(.60))/(reach(.84)-reach(.60)))), flat = f*f*(3-2*f);
    const inward = Math.max(0,y+b.ankle > .13*bulk ? .150*wide-Math.abs(x) : 0);
    return [u,Math.min(1,Math.max(0,(y+b.ankle+.8*flat*inward)/((front-back)/2)))];
  };
  // The heel counter's border: a plane across the shoe, from the midsole up and back to the collar behind the ankle bone.
  const welt = edge(2,.006), a = welt[5].map((v,k) => v+.22*(welt[6][k]-v)), c = collar[3], n = [0,c[2]-a[2],a[1]-c[1]];
  const behind = p => n[1]*(p[1]-a[1])+n[2]*(p[2]-a[2]);
  return {
    point, uv, behind, under: under.map(point()), seam: edge(1), welt, shoulder, top, collar,
    crease: CREASE.map((p,i) => point(i > 5 ? .5 : 0)(p)),
  };
}

// Set the height of points[i] so that it lies on the plane of a, b and c: the laces need a flat bed.
function level(points, i, a, b, c) {
  const u = b.map((v,k) => v-a[k]), v = c.map((w,k) => w-a[k]), [x,,z] = points[i];
  const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
  points[i] = [x, a[1] - (n[0]*(x-a[0]) + n[2]*(z-a[2]))/n[1], z];
}

// The part of an outline that belongs to the toe, or to the rest of the shoe.
export const toeOf = outline => outline.slice(0, BEND+1);
export const rearOf = outline => outline.slice(BEND);

// Under the bend the rear runs on inside the toe, turned about the joint, so that a bent toe opens on more of the same.
export function knuckle(b, [x,y,z]) {
  const turn = 42*Math.PI/180, up = y + b.ankle - PIVOT, center = (BALL-ANKLE)*toeward(b);
  const along = z - center;
  return [.95*x, PIVOT - b.ankle + up*Math.cos(turn) + along*Math.sin(turn), center - up*Math.sin(turn) + along*Math.cos(turn)];
}

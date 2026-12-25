import { closeHand } from './bat_grip.mjs';
import { fan, panels, sectionLid, sidedPiece, wristRing } from './shapes.mjs';

// The knuckles describe a shallow arch. Each finger has its own reach,
// width and resting flexion, with the little finger curled furthest in.
const fingers = {
  index:  { root: [.011,.485,.032], lengths: [.219,.137,.105], curl: [4,14,26],  spread:  .038, radius: .0094 },
  middle: { root: [.014,.505,.010], lengths: [.237,.149,.111], curl: [7,18,30],  spread:  .010, radius: .0101 },
  ring:   { root: [.013,.490,-.013],lengths: [.221,.143,.102], curl: [10,23,35], spread: -.015, radius: .0094 },
  pinky:  { root: [.008,.450,-.034],lengths: [.177,.113,.094], curl: [14,29,43], spread: -.065, radius: .0081 },
};

function palm(body) {
  const g = body.handGirth, length = body.hand;
  // Broad back of the hand, bevels at the sides, flatter on the palm.
  const profile = [[.48,1],[1,.61],[1,-.57],[.45,-1],[-.60,-1],[-1,-.54],[-.88,.64],[-.45,1],[.48,1]];
  function section(height, x, thickness, width, knuckles = false) {
    return profile.map(([u,v]) => [
      (x+u*thickness)*g,
      (height + (knuckles ? .061*Math.abs(v) - .027*v : 0))*length,
      v*width*g,
    ]);
  }
  const wrist = wristRing(body);
  const heel = section(-.222, .005, .022, .035);
  const knuckles = section(-.547, .010, .0175, .043, true);
  return [['skin', [...fan(wrist,[.005*g,.093*length,0]), ...panels(heel,wrist), ...panels(knuckles,heel),
    ...sectionLid(knuckles).map(f => f.reverse())]]];
}

// Four points per digit: three rotational centers and the fingertip.
// Coordinates are in the standing left wrist's frame.
function landmarks(body, digit) {
  const g = body.handGirth, length = body.hand;
  if (digit === 'thumb') {
    return [[.003,-.185,.017],[-.013,-.310,.034],[-.022,-.435,.044],[-.026,-.538,.043]]
      .map(([x,y,z]) => [x*g,y*length,z*g]);
  }
  const { root: [x,drop,z], lengths, curl, spread } = fingers[digit];
  const points = [[x*g,-drop*length,z*g]];
  for (const [i,fraction] of lengths.entries()) {
    const [px,py,pz] = points[i], a = curl[i]*Math.PI/180, reach = fraction*length;
    points.push([px-reach*Math.sin(a), py-reach*Math.cos(a), pz+reach*spread]);
  }
  return points;
}

const unit = v => v.map(n => n / Math.hypot(...v));
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const digitProfile = [[.45,1],[1,.34],[.72,-1],[-1,-.84],[-1,.76],[.45,1]];

function phalanx(body, digit, i) {
  const pts = landmarks(body, digit);
  const axes = pts.slice(1).map((p,n) => unit(p.map((v,k) => v-pts[n][k])));
  const thumb = digit === 'thumb';
  const radii = (thumb ? [.0145,.0110,.0093,.0074] :
    [1,.93,.82,.64].map(s => s*fingers[digit].radius)).map(r => r*body.handGirth);
  function center(n, axis, extension) {
    return pts[n].map((v,k) => v-pts[i][k]+axis[k]*extension*radii[n]);
  }
  function section(n) {
    const before = axes[Math.max(0,n-1)], after = axes[Math.min(2,n)];
    const axis = unit(before.map((v,k) => v+after[k]));
    const x = unit(cross([0,0,1],axis)), z = cross(axis,x);
    const c = center(n,axis,n === 0 ? -.55 : 0);
    const thickness = thumb && n === 0 ? .74 : 1;
    return digitProfile.map(([u,v]) => c.map((value,k) =>
      value + radii[n]*(x[k]*u*thickness + z[k]*v)));
  }
  const base = section(i), tip = section(i+1);
  // The joint outline is shared in repose. The bevels tucked behind that
  // outline swing into view over the outside of a bent knuckle.
  const top = i === 0 ? sectionLid(base) : fan(base,center(i,axes[i-1],-.94));
  const bottom = i === 2 ? sectionLid(tip) : fan(tip,center(i+1,axes[i+1],.94));
  return [['skin', [...top, ...panels(tip,base), ...bottom.map(f => f.reverse())]]];
}

// The same palm and fingers closed around the handle of the bat, as one piece on the wrist.
function grippingHand(side) {
  const onWrist = model => sidedPiece('handgrip','wrist',side,'hands',model);
  return { ...onWrist(), group: 'option',
    build(body, joints) {
      const digits = Object.fromEntries(['thumb', ...Object.keys(fingers)].map(digit =>
        [digit, { centers: landmarks(body,digit), parts: [0,1,2].map(i => phalanx(body,digit,i)[0][1]) }]));
      const closed = closeHand(body, joints, palm(body)[0][1], digits);
      return closed.flatMap(faces => onWrist(() => [['skin',faces]]).build(body, joints));
    } };
}

// `gripping` gives the hand that holds the bat, to be drawn instead of the open one.
export function hand(side, gripping = false) {
  if (gripping) return [grippingHand(side)];
  const base = sidedPiece('hand','wrist',side,'hands',palm);
  const digits = ['thumb', ...Object.keys(fingers)];
  base.joints = (body, joints) => {
    const wrist = joints.at['wrist.'+side], added = {};
    for (const digit of digits) {
      const centers = landmarks(body, digit);
      let parent = 'wrist.'+side;
      for (let i = 0; i < 3; i++) {
        const name = digit+(i+1)+'.'+side;
        const at = centers[i].map((v,k) => wrist[k]+(side === 'R' && k === 0 ? -v : v));
        added[name] = { at, parent };
        parent = name;
      }
    }
    return added;
  };
  return [base, ...digits.flatMap(digit => [0,1,2].map(i => {
    const name = digit+(i+1);
    return sidedPiece(name,name,side,'hands',body => phalanx(body,digit,i));
  }))];
}

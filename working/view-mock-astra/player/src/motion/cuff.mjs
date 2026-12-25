// The cuffs of his batting gloves, each around its forearm however far he turns the hand about it. An arm is wider one way than the other: a cuff
// that only turned would stand off it on one side and let it through on the other. So a cuff slides around the arm's own oval, as a strap does.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { CUFF } from './blend.mjs';
import { SIDES } from './clip-map.mjs';

const ROOMY = 1.10;   // the arm has corners and flat sides, and a cuff that has slid around it lies with its flat sides over the corners
const SAME_SIZE = new Vector3(1, 1, 1);

// The oval of a forearm `up` meters above the wrist, along x and z: its middle, from the wrist, and how wide it is.
function ovalOf(pieces, at, side, up) {
  const wrist = at[`wrist.${side}`], { surfaces } = pieces.find(({ name }) => name === `forearm.${side}`), cut = [];
  for (const { points, faces } of surfaces) for (const face of faces) face.forEach((n, i) => {
    const a = points[n], b = points[face[(i+1)%face.length]], below = a[1]-wrist[1]-up, above = b[1]-wrist[1]-up;
    if ((below > 0) !== (above > 0)) cut.push([0, 2].map(k => a[k] + (b[k]-a[k])*below/(below-above) - wrist[k]));
  });
  const ends = [0, 1].map(k => { const all = cut.map(place => place[k]); return [Math.min(...all), Math.max(...all)]; });
  return { middle: ends.map(([low, high]) => (low+high)/2), wide: ends.map(([low, high]) => high-low) };
}

// `at` and `pieces` are the figure's at rest, `bones` the bones of its mesh by name, and `up` how far above the wrist a cuff has its middle, in meters.
// show(joints) puts the bones of both cuffs on the arms of a pose; it comes after the mesh's own show().
export function makeCuffs({ at, pieces }, bones, up) {
  const cuffs = SIDES.map(side => {
    const { middle: [x, z], wide: [across, deep] } = ovalOf(pieces, at, side, up), bone = bones[CUFF(side)];
    bone.matrixAutoUpdate = false;   // a place and a turn are not enough for it
    return { bone, joint: CUFF(side), arm: `elbow.${side}`, x, z, oval: across/deep };
  });
  const place = new Vector3(), armTurn = new Quaternion(), about = new Quaternion(), slide = new Matrix4();
  return { show(joints) {
    for (const { bone, joint, arm, x, z, oval } of cuffs) {
      about.fromArray(joints[arm].turn).invert().multiply(armTurn.fromArray(joints[joint].turn));   // about the arm alone: the joint points along it
      const straight = ROOMY*(1 - 2*about.y*about.y), aside = ROOMY*2*about.y*about.w, toX = aside*oval, toZ = -aside/oval;
      slide.set(straight, 0, toX, x - straight*x - toX*z,  0, 1, 0, 0,  toZ, 0, straight, z - toZ*x - straight*z,  0, 0, 0, 1);
      bone.matrix.compose(place.fromArray(joints[joint].at), armTurn.fromArray(joints[arm].turn), SAME_SIZE).multiply(slide);
      bone.matrixWorldNeedsUpdate = true;
    }
  } };
}

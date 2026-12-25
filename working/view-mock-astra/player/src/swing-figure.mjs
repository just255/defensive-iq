// The figure that swings: a man's mesh, his bat and their paint, moved by a hidden skeleton that a clip plays on. Places are in the world, in meters.
import { Vector2, Vector3 } from 'three';
import { makeAssembler } from './assembly.mjs';
import { batFigure } from './bat-figure.mjs';
import { bodyOf } from './choices/player.mjs';
import { figureMesh } from './figure-mesh.mjs';
import { batIn } from './motion/bat-pose.mjs';
import { SIDES } from './motion/clip-map.mjs';
import { clipReader } from './motion/clip-pose.mjs';
import { clipRest } from './motion/clip-rest.mjs';
import { makeCuffs } from './motion/cuff.mjs';
import { makeFigureMotion } from './motion/figure-motion.mjs';
import { solesOf } from './motion/soles.mjs';
import { swingFacts } from './motion/swing-facts.mjs';
import { liftWanted, liftWeight } from './motion/swing-lift.mjs';
import { figureOf, paintedGroup } from './painted-figure.mjs';
import { handleRadius } from './pieces/bat.mjs';
import { CUFF as CUFF_LONG } from './pieces/batting_map.mjs';

const LEATHER = .001;   // meters of a batting glove between hand and handle: PALM in batting_palm.mjs, INNER in batting_fingers.mjs

// `place`, in the own frame of `object`, as it is in the world now.
function inWorld(object, place) {
  object.updateWorldMatrix(true, false);
  return new Vector3(...place).applyMatrix4(object.matrixWorld);
}
// The joint that carries the most of a triangle of a skinned mesh.
function carrierOf(mesh, { a, b, c }) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes, { bones } = mesh.skeleton, shares = new Map();
  for (const corner of [a, b, c]) for (let k = 0; k < skinIndex.itemSize; k++) {
    const { name } = bones[skinIndex.getComponent(corner, k)];
    shares.set(name, (shares.get(name) ?? 0) + skinWeight.getComponent(corner, k));
  }
  return [...shares].reduce((most, one) => one[1] > most[1] ? one : most)[0];
}
// The end of a shoe, from the toe joint: as far ahead as its sole goes, in the middle of it.
function toeEnd(sole) {
  const [xs, ys, zs] = [0, 1, 2].map(i => sole.map(place => place[i]));
  return [(Math.min(...xs) + Math.max(...xs))/2, Math.min(...ys), Math.max(...zs)];
}

// `look` is from atPlate(). `driver` is { body, pose(t), batLine(), clipText, moments: { load, contact }, duration }: `body` holds the skeleton, already as
// large as it stays, pose(t) puts that at a time of the clip in seconds, batLine() gives its bat as { knob, dir, length, sweet }, and clipText is the
// clip's file in base64. The figure's group hangs in `body`. Both are left standing as the clip starts.
export function makeSwingFigure({ look, driver, paint }) {
  const { body, moments, duration } = driver, { hand: length, handGirth: girth } = bodyOf(look), bat = batFigure(look);
  const { at, parent, pieces } = makeAssembler()({ ...look, bat: 'none' }), soles = solesOf(pieces, at);
  const { standing, gripped, stays } = swingFacts(driver, { radius: handleRadius, length: bat.length }), read = clipReader(body), rest = clipReader(clipRest(driver.clipText))();
  const missing = Object.keys(rest).filter(bone => !standing[bone]);
  if (missing.length) throw new Error(`The skeleton lacks bones of its clip: ${missing.join(', ')}`);
  const motion = makeFigureMotion({ rest, standing, at, parent, hand: { length, girth }, soles, bat: { ...gripped, leather: look.batting === 'on' ? LEATHER : 0 }, stays });
  const wanted = liftWanted(motion.pose(stays.clip, { bat: stays }).bat, stays), ends = Object.fromEntries(SIDES.map(side => [side, toeEnd(soles[side].toe)]));

  const man = figureMesh({ at: motion.at, pieces }, look), { mesh } = man, joints = Object.fromEntries(mesh.skeleton.bones.map(bone => [bone.name, bone]));
  const drawn = paintedGroup([man, bat], look, pieces, paint), palmOf = side => inWorld(joints[`wrist.${side}`], motion.grips[side].point);
  drawn.group.scale.setScalar(1/body.getWorldScale(new Vector3()).x);   // the motion's meters are the world's
  const cuffs = look.batting === 'on' ? makeCuffs({ at, pieces }, joints, CUFF_LONG/2) : null;
  let short = 0;

  const figure = figureOf(drawn, {
    liftAt: t => wanted*liftWeight(t, { ...moments, end: duration }),
    // Puts him where the skeleton stands now, with hands and bat `lift` meters higher, and gives how far they came.
    show(lift) {
      if (!Number.isFinite(lift)) throw new Error(`The lift is a number of meters, not ${lift}`);
      const pose = motion.pose(read(), { bat: batIn(driver), lift });
      man.show(pose.joints);
      cuffs?.show(pose.joints);
      bat.show(pose.bat.knob, pose.joints['wrist.L'].turn);
      short = lift - pose.lifted;
      return pose.lifted;
    },
    get short() { return short; },   // meters of the last lift that his arms did not reach
    palms: () => ({ Left: palmOf('L'), Right: palmOf('R') }),
    batLine() {
      const [knob, tip, sweet] = [0, bat.length, stays.far].map(along => inWorld(bat.mesh, [0, along, 0]));
      return { knob, dir: tip.clone().sub(knob).normalize(), length: knob.distanceTo(tip), sweet };
    },
    // For the shadow of the left shoe and of the right one: [x, -z, cosine, sine], the middle between ankle and toe end, and the way it points: a
    // quarter turn from the shoe's side axis, which stays near level when the shoe stands on its toe and the line from ankle to toe end has no way of its own.
    soles: () => SIDES.map(side => {
      const foot = joints[`ankle.${side}`], ankle = inWorld(foot, [0, 0, 0]), beside = inWorld(foot, [1, 0, 0]), end = inWorld(joints[`toe.${side}`], ends[side]), way = new Vector2(ankle.z - beside.z, ankle.x - beside.x).normalize();
      return [(ankle.x + end.x)/2, -(ankle.z + end.z)/2, way.x, way.y];
    }),
    // For what a ray hits on him; null for his bat, which no joint carries.
    jointOf({ object, face }) {
      if (object === bat.mesh) return null;
      if (object !== mesh) throw new Error('The ray hit something that is not this figure');
      return carrierOf(mesh, face);
    },
  });
  figure.show(figure.liftAt(0));
  return figure;
}

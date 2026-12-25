// The figure that runs: a man's mesh and its paint, turned joint by joint as stride.mjs says, with no clip and no bat. The ground is y 0, and he
// runs toward +z, with his hips over the middle of his group. Meters.
import { makeAssembler } from './assembly.mjs';
import { figureMesh } from './figure-mesh.mjs';
import { CAP, THROAT, throatIn, withCaps, withThroat } from './motion/blend.mjs';
import { SIDES } from './motion/clip-map.mjs';
import { solesOf } from './motion/soles.mjs';
import { about, after, halfTurn, minus, plus, turned } from './motion/turns.mjs';
import { figureOf, paintedGroup } from './painted-figure.mjs';
import { strideAt } from './stride.mjs';

// His hands, loosely closed: the three joints of each digit, from the palm out.
const FIST = [[0, 0, -62], [0, 0, -72], [0, 0, -40]];
const LOOSE = { thumb: [[36, -14, -4], [-12, 16, -8], [-5, 0, 10]], index: FIST, middle: FIST, ring: FIST, pinky: FIST };
const HANDS = Object.fromEntries(SIDES.flatMap(side => Object.entries(LOOSE).flatMap(([digit, parts]) => parts.map((angles, i) => [`${digit}${i + 1}.${side}`, angles]))));

// Degrees about x, y and z that a joint is turned from standing straight, in the frame of the joint it hangs from, the turn about y first
// and the one about z last. All are written as for a left limb, and a right one is the mirror image. About x, a limb goes ahead with less than 0
// and back with more, and the trunk leans ahead with more; about z, a limb goes out from him with more.
function turnOf(joint, angles) {
  const [x, y, z] = angles.map(degrees => degrees*Math.PI/180), way = joint.endsWith('.R') ? -1 : 1;
  return after(about([0,0,1], way*z), after(about([1,0,0], x), about([0,1,0], way*y)));
}

// His leg as strideAt() takes it; the two are alike.
const legOf = ({ 'hip.L': hip, 'knee.L': knee, 'ankle.L': ankle, 'toe.L': toe }) => ({ thigh: hip[1] - knee[1], shin: knee[1] - ankle[1], foot: { ahead: toe[2] - ankle[2], down: ankle[1] - toe[1] }, ball: toe[1] });

// The pose of a stride, as figureMesh() takes it: `hips` high, or as much higher as the lowest corner of `soles` needs to be over the ground.
function poseOf({ hips, turns }, { at, parent }, soles) {
  const pose = {};
  // `at` has each joint after the one it hangs from.
  for (const [joint, rest] of Object.entries(at)) {
    const turn = turnOf(joint, turns[joint] ?? HANDS[joint]), from = pose[parent[joint]];
    pose[joint] = from ? { at: plus(from.at, turned(from.turn, minus(rest, at[parent[joint]]))), turn: after(from.turn, turn) } : { at: rest, turn };
  }
  for (const side of SIDES) {   // the sleeve's own joint
    const joint = `shoulder.${side}`;
    pose[CAP(side)] = { at: pose[joint].at, turn: after(pose.chest.turn, halfTurn(minus(at[`elbow.${side}`], at[joint]), turnOf(joint, turns[joint]))) };
  }
  pose[THROAT] = throatIn(pose, at);
  const lowest = Math.min(...SIDES.flatMap(side => Object.entries({ ankle: soles[side].foot, toe: soles[side].toe })
    .flatMap(([part, corners]) => { const { at: [, y], turn } = pose[`${part}.${side}`]; return corners.map(corner => y + turned(turn, corner)[1]); })));
  const up = Math.max(hips - pose['hip.L'].at[1], -lowest);
  return Object.fromEntries(Object.entries(pose).map(([joint, { at: place, turn }]) => [joint, { at: plus(place, [0, up, 0]), turn }]));
}

// `look` is from onBases(), and `paint` as makeSkins() takes it. run(meters, path) shows him after that distance, all he has
// covered since he set off. `path` is how far one base is from the next: with it he has a foot on the ground at every base, without it only where he set off.
export function makeRunnerFigure({ look, paint }) {
  if (look.bat !== 'none') throw new Error(`A runner carries no bat: his look has ${look.bat}, and onBases() takes it away`);
  const { at, parent, pieces } = makeAssembler()(look), soles = solesOf(pieces, at);
  const man = figureMesh({ at: withThroat(withCaps(at)), pieces }, look), leg = legOf(at);
  const run = (meters, path) => man.show(poseOf(strideAt(meters, leg, path), { at, parent }, soles));
  run(0);
  return figureOf(paintedGroup([man], look, pieces, paint), { run });
}

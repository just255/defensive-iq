// A player's body in numbers, and where its joints are. Every part is built from these, so changing a number reshapes
// him. Meters, standing straight, arms down, feet on y = 0, facing +z; his left is +x.
// The head's first size, and what he has of it: `step` of the way from there, 0, to the size the owner picked, 1. The neck grows more than the head.
const FIRST = { headHeight: .235, headWidth: .165, headDepth: .205 };
export const HEAD_SIZES = Object.keys(FIRST);
function headAndNeck(step, first = FIRST) {
  const head = 1 + .12*step, neck = 1 + .22*step;
  return { ...Object.fromEntries(Object.entries(first).map(([name, size]) => [name, head*size])), neckToHead: neck/head };
}
export const BODY = {
  // Joint to joint: the game's own skeleton.
  ankle: .08, shin: .413, thigh: .452, hipWidth: .214, torso: .507, shoulderWidth: .405, shoulderDrop: .03,
  neck: .077, upperArm: .2515, forearm: .2908,
  // Sizes of the parts past the last joint.
  ...headAndNeck(1), hand: .185, foot: .285,
  // How thick, 1 being the athlete's, from .7, a lean ballplayer, to 1.4, a very strong one: FULL in muscles.mjs says how much that
  // is. Each works across, never along; a whole part brings its neighbors along a little.
  jawGirth: 1,
  neckGirth: 1,       // the neck, and the collar around it
  shoulderGirth: 1,   // the deltoid cap
  chestWidth: 1,      // the rib cage, side to side
  pecDepth: 1,        // the chest, forward
  backDepth: 1,       // the lats and upper back, backward and a little outward
  bellyDepth: 1,      // the front of the waist, forward, over the belt
  waistWidth: 1,      // the waist and belt, side to side
  hipsWidth: 1,       // the hips, side to side
  buttDepth: 1,       // the butt, backward
  armGirth: 1,        // biceps and triceps, below the shoulder cap
  forearmGirth: 1,
  handGirth: 1,
  thighGirth: 1,
  calfGirth: 1,
  footWidth: 1,       // shoe size: 1.4 is 15% longer and 6% wider
  // One muscle group alone, on top of its part's number above: see muscles.mjs.
  quads: 1, hamstrings: 1, innerThigh: 1,   // of thighGirth
  calves: 1, shins: 1,                      // of calfGirth
  biceps: 1, triceps: 1,                    // of armGirth
  innerForearm: 1, outerForearm: 1,         // of forearmGirth
  traps: 1,                                 // of neckGirth
  lats: 1, lowerBack: 1,                    // of backDepth
  abs: 1, obliques: 1
};
// The numbers above that are scales.
export const SCALES = Object.keys(BODY).filter(name => BODY[name] === 1);
// Bodies every part must fit, with no gaps, as well as it fits the first.
export const BODIES = {
  athlete: BODY,
  slim: { ...BODY, shoulderWidth: .375, chestWidth: .7, pecDepth: .7, backDepth: .75, waistWidth: .795, bellyDepth: .715, hipsWidth: .73, buttDepth: .735, jawGirth: .88, neckGirth: .845, shoulderGirth: 1.06, armGirth: .905, forearmGirth: .89, thighGirth: .955, calfGirth: .7, calves: .9, biceps: .935, triceps: .93, innerForearm: 1.005, traps: .85, lats: .975, lowerBack: 1.025 },
  stocky: { ...BODY, shin: .385, thigh: .425, torso: .5, shoulderWidth: .435, hipWidth: .232, chestWidth: 1.28, pecDepth: 1.17, backDepth: 1.345, waistWidth: 1.38, bellyDepth: 1.45, hipsWidth: 1.28, buttDepth: 1.25, jawGirth: 1.12, neckGirth: 1.295, shoulderGirth: .935, armGirth: 1.17, forearmGirth: 1.315, thighGirth: 1.38, calfGirth: 1.285, ...headAndNeck(1, { ...FIRST, headWidth: .175 }), quads: .89, hamstrings: .88, innerThigh: .925, calves: .92, shins: .895, biceps: .975, triceps: .97, innerForearm: .935, outerForearm: .935, traps: .91, lats: .895, lowerBack: .88, abs: .98 },
  muscular: { ...BODY, shoulderWidth: .427, chestWidth: 1.15675, waistWidth: 1.12925, pecDepth: 1.22, backDepth: 1.20075, buttDepth: .99175, jawGirth: 1.077, neckGirth: 1.22, shoulderGirth: 1.11, armGirth: 1.198, forearmGirth: 1.21175, thighGirth: 1.1375, calfGirth: 1.209, hipsWidth: 1.01375, quads: 1.01925, innerThigh: 1.09625, calves: .956, shins: .93675, biceps: 1.07425, triceps: 1.0825, innerForearm: .98075, outerForearm: .98075, traps: .956, lats: .97525, lowerBack: .95325, abs: .96425, obliques: 1.01375, bellyDepth: .99725 },
  short: { ...BODY, shin: .35, thigh: .385, torso: .46, upperArm: .22, forearm: .255, hand: .17, foot: .26, ...headAndNeck(.3) },
  tall: { ...BODY, shin: .46, thigh: .5, torso: .545, upperArm: .28, forearm: .318, hand: .2, foot: .305 }
};
// Each joint's place and the joint it hangs from. `.R` mirrors `.L`.
export function joints(b) {
  const hip = b.ankle + b.shin + b.thigh, neck = hip + b.torso, shoulder = neck - b.shoulderDrop;
  const at = { pelvis: [0, hip, 0], spine: [0, hip + .22 * b.torso, 0], chest: [0, hip + .46 * b.torso, 0], neck: [0, neck, 0], head: [0, neck + b.neck, 0] };
  const parent = { pelvis: null, spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck' };
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    const x = s * b.shoulderWidth / 2, h = s * b.hipWidth / 2;
    Object.assign(at, { ['shoulder.' + side]: [x, shoulder, 0], ['elbow.' + side]: [x, shoulder - b.upperArm, 0], ['wrist.' + side]: [x, shoulder - b.upperArm - b.forearm, 0],
      ['hip.' + side]: [h, hip, 0], ['knee.' + side]: [h, b.ankle + b.shin, 0], ['ankle.' + side]: [h, b.ankle, 0] });
    Object.assign(parent, { ['shoulder.' + side]: 'chest', ['elbow.' + side]: 'shoulder.' + side, ['wrist.' + side]: 'elbow.' + side,
      ['hip.' + side]: 'pelvis', ['knee.' + side]: 'hip.' + side, ['ankle.' + side]: 'knee.' + side });
  }
  return { at, parent };
}

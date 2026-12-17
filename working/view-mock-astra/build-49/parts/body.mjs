// A player's body in numbers, and where its joints are. Every part is built from these, so changing a number reshapes
// him. Meters, standing straight, arms down, feet on y = 0, facing +z; his left is +x.
export const BODY = {
  // Joint to joint: the game's own skeleton.
  ankle: .08, shin: .413, thigh: .452, hipWidth: .214, torso: .507, shoulderWidth: .405, shoulderDrop: .03,
  neck: .077, upperArm: .2515, forearm: .2908,
  // Sizes of the parts past the last joint.
  headHeight: .235, headWidth: .165, headDepth: .205, hand: .185, foot: .285,
  // How thick, 1 being an athlete's (player 24's): each scales its part across, not along.
  jawGirth: 1, neckGirth: 1, chestWidth: 1, chestDepth: 1, waistWidth: 1, waistDepth: 1, hipsWidth: 1, hipsDepth: 1,
  armGirth: 1, forearmGirth: 1, handGirth: 1, thighGirth: 1, calfGirth: 1, footWidth: 1
};
// Bodies every part must fit, with no gaps, as well as it fits the first.
export const BODIES = {
  athlete: BODY,
  slim: { ...BODY, shoulderWidth: .375, chestWidth: .9, chestDepth: .88, waistWidth: .86, waistDepth: .85, hipsWidth: .9, hipsDepth: .9, jawGirth: .88, neckGirth: .88, armGirth: .82, forearmGirth: .86, thighGirth: .84, calfGirth: .86 },
  stocky: { ...BODY, shin: .385, thigh: .425, torso: .5, shoulderWidth: .435, hipWidth: .232, chestWidth: 1.14, chestDepth: 1.22, waistWidth: 1.3, waistDepth: 1.42, hipsWidth: 1.15, hipsDepth: 1.2, jawGirth: 1.12, neckGirth: 1.2, armGirth: 1.22, forearmGirth: 1.16, thighGirth: 1.2, calfGirth: 1.16, headWidth: .175 },
  muscular: { ...BODY, shoulderWidth: .445, chestWidth: 1.16, chestDepth: 1.2, jawGirth: 1.14, neckGirth: 1.28, armGirth: 1.32, forearmGirth: 1.22, thighGirth: 1.22, calfGirth: 1.18 },
  short: { ...BODY, shin: .35, thigh: .385, torso: .46, upperArm: .22, forearm: .255, hand: .17, foot: .26 },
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

// Tin League's two-bone arm IK, scripts/game/arm_ik.gd (HEAD) elbow_target and aim_bone, as
// at_bat_swing.gd:1653-1669 uses it on the top arm.
// The elbow for a reach from `shoulder` to `target`, bent toward `pole` (arm_ik.gd:80-109).
function elbowTarget(shoulder, target, pole, lUpper, lFore) {
  const to = target.clone().sub(shoulder), len = to.length();
  const d = clamp(len, abs(lUpper - lFore) + .001, (lUpper + lFore) * .99);
  if (len < 1e-4) return shoulder.clone().addScaledVector(up, -lUpper);
  const dir = to.divideScalar(len);
  const a = Math.acos(clamp((lUpper * lUpper + d * d - lFore * lFore) / (2 * lUpper * d), -1, 1));
  let side = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (side.length() < .001) {
    side = dir.clone().cross(up);
    if (side.length() < .001) side = dir.clone().cross(v(1,0,0));
  }
  side.normalize();
  return shoulder.clone().addScaledVector(dir, cos(a) * lUpper).addScaledVector(side, sin(a) * lUpper);
}
// Turn `bone` so the point it carries at `from` lands on `to`, about `pivot`, all in world space
// (arm_ik.gd:114-132): the world rotation taken into the parent's frame.
function aimBone(bone, pivot, from, to) {
  const have = from.clone().sub(pivot), want = to.clone().sub(pivot);
  if (have.length() < 1e-4 || want.length() < 1e-4) return;
  const q = new THREE.Quaternion().setFromUnitVectors(have.normalize(), want.normalize());
  const parentQ = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  bone.quaternion.premultiply(parentQ.clone().invert().multiply(q).multiply(parentQ));
  bone.updateMatrixWorld(true);
}

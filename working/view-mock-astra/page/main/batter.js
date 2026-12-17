async function loadSwing(player) {
  const r = await loadRig('cmu-swing');
  wearUniform(player, r);
  // The middle of a hand's knuckles, and its knuckle line (pinky to index), in world space.
  const knuckles = side => r.bones[side+'HandPinky1'].getWorldPosition(v()).add(r.bones[side+'HandIndex1']
    .getWorldPosition(v())).multiplyScalar(.5);
  const knuckleLine = side => r.bones[side+'HandIndex1']
    .getWorldPosition(v()).sub(r.bones[side+'HandPinky1'].getWorldPosition(v())).normalize();

  // Batting gloves on the stance: +Y along the knuckle line, +Z toward the thumb's side of the hand bone.
  r.pose(0);
  r.rig.updateMatrixWorld(true);
  for (const [i,side] of ['Right','Left'].entries()) {
    const glove=player.limbs[i].hand, hand=r.bones[side+'Hand'];
    const y=knuckleLine(side).applyQuaternion(worldToLocalTurn(hand));
    const thumb=hand.worldToLocal(r.bones[side+'HandThumb1'].getWorldPosition(v()));
    const z=v(0,0,Math.sign(thumb.z));
    z.addScaledVector(y,-z.dot(y)).normalize();
    const x=y.clone().cross(z);
    glove.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
    glove.position.copy(hand.worldToLocal(knuckles(side)));
    r.wear(side+'Hand',glove);
    batchUniform(glove);
  }

  // The bat, mounted once at the contact frame in the bottom hand's frame, so it follows that hand.
  r.pose(SWING_CONTACT);
  r.rig.updateMatrixWorld(true);
  const hand=r.bones.LeftHand, pivot=knuckles('Left'), line=knuckleLine('Left');
  const dir=line.clone().applyAxisAngle(line.clone().cross(up).normalize(),-BAT_TILT_DEG*PI/180);
  const knob=pivot.addScaledVector(dir,-BAT_KNOB_M);
  const bat=batModel(hand);
  bat.position.copy(hand.worldToLocal(knob));
  bat.quaternion.setFromUnitVectors(up,dir.applyQuaternion(worldToLocalTurn(hand)));
  r.wear('LeftHand',bat);
  batchUniform(bat);
  r.pose(0);

  const {body} = player;
  body.add(r.rig);
  // The bat's knob, unit direction knob to end, drawn length, and the level bat's sweet spot along it (world).
  function batLine() {
    body.updateMatrixWorld(true);
    const knob=bat.getWorldPosition(v());
    const dir=up.clone().applyQuaternion(bat.getWorldQuaternion(new THREE.Quaternion()));
    const length=BAT_LEN*body.scale.x;
    const sweet=knob.clone().addScaledVector(dir,length*new TL.Bat().sweet_spot());
    return {knob,dir,length,sweet};
  }
  // The top hand's place along the bat from the knob: the capture's own grip at the load frame, at scale 1.
  r.pose(SWING_LOAD);
  const loadBat=batLine(), topGrip=knuckles('Right').sub(loadBat.knob).dot(loadBat.dir);
  r.pose(0);

  // at_bat_swing.gd:1653-1669: the top hand reaches its grip with the hip pole, or is released when the grip is
  // beyond TOP_HAND_MAX_REACH of the arm (the arm stays as the clip posed it).
  let topHand = {frac: 0, released: false};
  function driveTopArm() {
    const {knob, dir} = batLine();
    const target=knob.clone().addScaledVector(dir,topGrip*body.scale.x);
    const arm=r.bones.RightArm, fore=r.bones.RightForeArm;
    const shoulder=arm.getWorldPosition(v()), elbow=fore.getWorldPosition(v()), end=knuckles('Right');
    const lUpper=shoulder.distanceTo(elbow), lFore=elbow.distanceTo(end);
    // arm_ik.gd reach's guards (:57, :60).
    if (lUpper < .01 || lFore < .01 || target.distanceTo(shoulder) < 1e-4) {
      topHand = {frac: 0, released: true};
      return;
    }
    const frac=target.distanceTo(shoulder)/(lUpper+lFore);
    topHand = {frac, released: frac > TOP_HAND_MAX_REACH};
    if (topHand.released) return;
    // arm_ik.gd hip_pole: toward the hip from the KNOB, as at_bat_swing.gd:1653 builds it.
    const pole=r.bones.Hips.getWorldPosition(v()).sub(knob).normalize();
    aimBone(arm,shoulder,elbow,elbowTarget(shoulder,target,pole,lUpper,lFore));
    aimBone(fore,fore.getWorldPosition(v()),knuckles('Right'),target);
  }
  const joints = Object.values(r.bones);
  // Where every bone is now, to ease from.
  const snapshot = () => joints.map(bone => ({position: bone.position.clone(), quaternion: bone.quaternion.clone()}));
  let unmixed = null;
  // The clip, then the top arm, then `weight` of the way back toward the snapshot `from`. three's mixer rewrites a
  // bone only when its clip value changed since the last update, so a repeated pose(t) (the hold) starts from the
  // IK'd arm and the IK runs again from there; a mix is undone first, or it would add up.
  function pose(t, from = null, weight = 0) {
    if (unmixed) joints.forEach((bone,i) => {
      bone.position.copy(unmixed[i].position);
      bone.quaternion.copy(unmixed[i].quaternion);
    });
    unmixed = null;
    r.pose(t);
    driveTopArm();
    if (!from || weight <= 0) return;
    unmixed = snapshot();
    joints.forEach((bone,i) => {
      bone.position.lerp(from[i].position, weight);
      bone.quaternion.slerp(from[i].quaternion, weight);
    });
  }
  // Turned to face the pitcher at the pitcher's scale, slid across the ground so the sweet spot is over `ball`
  // at the contact frame.
  function place(ball, scale) {
    body.rotation.y=PI;
    body.scale.setScalar(scale);
    body.position.set(0,0,0);
    r.pose(SWING_CONTACT);
    body.position.add(ball.clone().sub(batLine().sweet).setY(0));
    r.pose(0);
  }
  // The lead (left) and rear foot on the ground for the turf's shadow: [x, -z, heading cos, heading sin], centered
  // between the ankle and the toe end.
  function shadow() {
    body.updateMatrixWorld(true);
    return ['Left','Right'].map(side => {
      const a=r.bones[side+'Foot'].getWorldPosition(v()), b=r.bones[side+'Toe_End'].getWorldPosition(v());
      const heading=new THREE.Vector2(b.x-a.x,-(b.z-a.z)).normalize();
      return [(a.x+b.x)/2,-(a.z+b.z)/2,heading.x,heading.y];
    });
  }
  return {body, bones: r.bones, pose, snapshot, clipPose: r.pose, duration: r.duration,
    get topHand() { return topHand; }, place, batLine, shadow};
}
const hitter = await loadSwing(uniform(scene,true));
// When the batter starts back to his stance, on poseBatter's clock: once he has held his finish, or, with no swing,
// once no tap can count.
function stanceReturnAt(td) {
  if (td < RELEASE || !game.pitch) return Infinity;
  if (!game.swing) return RELEASE + (game.pitch.flightMs + LATE_TAP_MS) / 1000;
  return RELEASE + game.swing.tapMs / 1000 + WHIP_S + hitter.duration - SWING_CONTACT + FINISH_HOLD_S;
}
// The pose he is easing out of, and when that began on poseBatter's clock.
let batterEase = null;
const easeBatterFrom = start => { batterEase = {from: hitter.snapshot(), start}; };
// The batter on the pitch clock: `td` is the pitcher's clip time (the windup, then RELEASE + elapsed).
function poseBatter(td) {
  const back = stanceReturnAt(td), returning = td >= back;
  if (returning && batterEase?.start !== back) easeBatterFrom(back);
  const clip = returning ? 0 : swingClipTime(td, game.swing ? RELEASE + game.swing.tapMs / 1000 : null);
  const left = batterEase ? 1 - THREE.MathUtils.smoothstep(td - batterEase.start, 0, STANCE_EASE_S) : 0;
  hitter.pose(clip, batterEase?.from, left);
  batterShadow(runners[0].visible);
}
// The shadows under the batter's feet, off the field once he has left the plate.
const NO_FEET = [[1e4, 1e4, 1, 0], [1e4, 1e4, 1, 0]];
function batterShadow(away) {
  const [lead, rear] = away ? NO_FEET : hitter.shadow(), u = turf.uniforms;
  u.leadFoot.value.set(...lead); u.rearFoot.value.set(...rear); u.batterScale.value = hitter.body.scale.x;
}

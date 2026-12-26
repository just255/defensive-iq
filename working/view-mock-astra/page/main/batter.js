// The batter in `body`: a hidden skeleton that the clip plays on, with an empty mark for its bat. What is seen of him is the figure he
// wears (player-figures.js), turned from that skeleton.
async function loadSwing(body) {
  const r = await loadRig('cmu-swing');
  // The middle of a hand's knuckles, and its knuckle line (pinky to index), in world space.
  const knuckles = side => r.bones[side+'HandPinky1'].getWorldPosition(v()).add(r.bones[side+'HandIndex1']
    .getWorldPosition(v())).multiplyScalar(.5);
  const knuckleLine = side => r.bones[side+'HandIndex1']
    .getWorldPosition(v()).sub(r.bones[side+'HandPinky1'].getWorldPosition(v())).normalize();

  // The bat, mounted once at the contact frame in the bottom hand's frame, so it follows that hand.
  r.pose(SWING_CONTACT);
  r.rig.updateMatrixWorld(true);
  const hand=r.bones.LeftHand, pivot=knuckles('Left'), line=knuckleLine('Left');
  const dir=line.clone().applyAxisAngle(line.clone().cross(up).normalize(),-BAT_TILT_DEG*PI/180);
  const knob=pivot.addScaledVector(dir,-BAT_KNOB_M);
  const bat=r.wear('LeftHand',new THREE.Group());
  bat.position.copy(hand.worldToLocal(knob));
  bat.quaternion.setFromUnitVectors(up,dir.applyQuaternion(worldToLocalTurn(hand)));
  r.pose(0);

  body.add(r.rig);
  // The bat's knob, unit direction knob to end, length, and the level bat's sweet spot along it (world).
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
  // The figure he wears, or null, and how far its hands were asked to be over the skeleton's when it was last shown, in meters.
  let drawn = null, lift = 0;
  // Takes off the figure he wore, without freeing it, and puts on `figure`; null leaves him unseen.
  function wear(figure) {
    if (figure !== null && typeof figure?.show !== 'function') throw new Error('The batter wears a figure that swings, or null');
    drawn?.group.removeFromParent();
    drawn = figure;
    if (drawn) body.add(drawn.group);
  }
  const joints = Object.values(r.bones);
  // Where every bone is now, and the `lift` of the hands, to ease from.
  const snapshot = () => Object.assign(
    joints.map(bone => ({position: bone.position.clone(), quaternion: bone.quaternion.clone()})), {lift});
  let unmixed = null;
  // The clip, then the top arm, then `weight` of the way back toward the snapshot `from`. three's mixer rewrites a
  // bone only when its clip value changed since the last update, so a repeated pose(t) (the hold) starts from the
  // IK'd arm and the IK runs again from there; a mix is undone first, or it would add up. The figure is shown last, from
  // the mixed bones; with none on, only the bones are posed.
  function pose(t, from = null, weight = 0) {
    if (unmixed) joints.forEach((bone,i) => {
      bone.position.copy(unmixed[i].position);
      bone.quaternion.copy(unmixed[i].quaternion);
    });
    unmixed = null;
    r.pose(t);
    driveTopArm();
    lift = drawn ? drawn.liftAt(t) : 0;
    if (from && weight > 0) {
      unmixed = snapshot();
      joints.forEach((bone,i) => {
        bone.position.lerp(from[i].position, weight);
        bone.quaternion.slerp(from[i].quaternion, weight);
      });
      lift = mix(lift, from.lift, weight);
    }
    drawn?.show(lift);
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
  // The drawn lead (left) and rear shoe on the ground for the turf's shadow: [x, -z, heading cos, heading sin], centered
  // between the ankle and the toe end.
  function shadow() {
    if (!drawn) throw new Error('The batter has no figure on, so no shoes for a shadow: dressPlayer() comes first');
    return drawn.soles();
  }
  return {body, bones: r.bones, pose, snapshot, clipPose: r.pose, duration: r.duration,
    get topHand() { return topHand; }, place, batLine, shadow, wear, get drawn() { return drawn; }};
}
const hitter = await loadSwing(group(scene));
// When the batter starts back to his stance, on poseBatter's clock: once he has held his finish, or, with no swing,
// once no tap can count.
function stanceReturnAt(td) {
  if (td < RELEASE || !game.pitch) return Infinity;
  if (!game.swing) return RELEASE + (game.pitch.flightMs + LATE_TAP_MS) / 1000;
  return RELEASE + game.swing.tapMs / 1000 + swingWhip(game.swing) + hitter.duration - SWING_CONTACT + FINISH_HOLD_S;
}
// The pose he is easing out of, and when that began on poseBatter's clock.
let batterEase = null;
const easeBatterFrom = start => { batterEase = {from: hitter.snapshot(), start}; };
// The batter on the pitch clock: `td` is the pitcher's clip time (the windup, then RELEASE + elapsed).
function poseBatter(td) {
  const back = stanceReturnAt(td), returning = td >= back;
  if (returning && batterEase?.start !== back) easeBatterFrom(back);
  const clip = returning ? 0 : swingClipTime(td, game.swing ? RELEASE + game.swing.tapMs / 1000 : null, swingWhip(game.swing));
  const left = batterEase ? 1 - THREE.MathUtils.smoothstep(td - batterEase.start, 0, STANCE_EASE_S) : 0;
  hitter.pose(clip, batterEase?.from, left);
  batterShadow();
}
// The shadows under the batter's feet, off the field while he is not seen at the plate.
const NO_FEET = [[1e4, 1e4, 1, 0], [1e4, 1e4, 1, 0]];
function batterShadow() {
  const [lead, rear] = hitter.body.visible ? hitter.shadow() : NO_FEET, u = turf.uniforms;
  u.leadFoot.value.set(...lead); u.rearFoot.value.set(...rear); u.batterScale.value = hitter.body.scale.x;
}

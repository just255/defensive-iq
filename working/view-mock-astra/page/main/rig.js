// Mixamo Baseball Pitching Alt is sampled at 60 Hz, frames 1..237.
// The index and middle fingertips reach peak forward velocity at 95 as
// the grip opens. There is no separate ball or event track in the GLB.
const RELEASE = 95 / 60;
// An embedded clip on the Mixamo skeleton (the pitcher's and the batter's share it), posed by clip time.
async function loadRig(id) {
  const bytes = Uint8Array.from(atob($(id).textContent), c => c.charCodeAt(0));
  const {scene: rig, animations: [clip]} = await new Promise((resolve,reject) =>
    new GLTFLoader().parse(bytes.buffer, '', resolve, reject));
  const bones = {};
  rig.traverse(node => {
    // GLTFLoader strips the namespace's colon for PropertyBinding.
    if (node.name.startsWith('mixamorig')) bones[node.name.replace(/^mixamorig:?/, '')] = node;
  });
  const mixer = new THREE.AnimationMixer(rig);
  const action = mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);
  action.clampWhenFinished = true;
  action.play();
  function pose(seconds) {
    action.paused=false;
    mixer.setTime(Math.min(clip.duration,seconds));
  }
  pose(0);
  rig.updateMatrixWorld(true);

  // Bone space is in centimeters. Each limb runs along local +Y. The
  // uniform's garment profiles use meters across and fractions along.
  function wear(name, part, length=1) {
    const joint=bones[name];
    joint.add(part);
    part.scale.multiply(v(100,100*length,100));
    return part;
  }
  return {rig, bones, pose, wear, duration: clip.duration};
}
// The uniform on a rig: head, skinned jersey, legs, arms and cleats. Each figure wears its own hands.
function wearUniform(player, {bones, wear}) {
  const {body,head,limbs,jersey} = player;
  wear('Head',head).position.set(0,4.4,2.2);
  batchUniform(head);

  // Distribute the jersey, belt and pants seat over the four spine joints
  // so the piping follows the twist from the hips through the shoulders.
  batchUniform(jersey);
  const geo=jersey.children.find(o=>o.isMesh).geometry;
  geo.scale(1,.51,1);
  geo.translate(0,-.055,0);
  const spine=[bones.Hips,bones.Spine,bones.Spine1,bones.Spine2];
  const bindY=[0,.0964,.209,.3377];
  const idx=[],weights=[];
  for(let i=0;i<geo.attributes.position.count;i++) {
    const y=geo.attributes.position.getY(i);
    const j=y<bindY[1]?0:y<bindY[2]?1:2;
    const f=THREE.MathUtils.smoothstep(y,bindY[j],bindY[j+1]);
    idx.push(j,j+1,0,0);
    weights.push(1-f,f,0,0);
  }
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(idx,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  jersey.removeFromParent();
  const shirt=new THREE.SkinnedMesh(geo,fabric);
  const inverses=bindY.map(y=>new THREE.Matrix4().makeScale(100,100,100).setPosition(0,-100*y,0));
  shirt.bind(new THREE.Skeleton(spine,inverses),new THREE.Matrix4());
  shirt.frustumCulled=false;
  body.add(shirt);

  for (const [i,side] of ['Right','Left'].entries()) {
    const {thigh,shin,shoe,upper,fore}=limbs[i];
    const len=child=>bones[side+child].position.length()*.01;
    thigh.rotation.y=PI;
    wear(side+'UpLeg',thigh,len('Leg'));
    wear(side+'Leg',shin,len('Foot'));
    wear(side+'Arm',upper,len('ForeArm'));
    wear(side+'ForeArm',fore,len('Hand'));
    // The ankle is well above the sole. Calibrate the cleat to the flat
    // starting pose once, then let the recorded foot lift and roll it.
    const foot=bones[side+'Foot'];
    const ankle=foot.getWorldPosition(v());
    const toe=bones[side+'Toe_End'].getWorldPosition(v()).sub(ankle);
    const inverse=worldToLocalTurn(foot);
    shoe.rotation.y=Math.atan2(toe.x,toe.z);
    shoe.quaternion.premultiply(inverse);
    shoe.position.copy(v(0,.079-ankle.y,0).applyQuaternion(inverse)).multiplyScalar(100);
    wear(side+'Foot',shoe);
    for (const part of [thigh,shin,shoe,upper,fore]) batchUniform(part);
  }
}

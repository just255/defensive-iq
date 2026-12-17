async function loadDelivery(player) {
  const {rig, bones, pose, wear, duration} = await loadRig('pitching-alt');
  wearUniform(player, {bones, wear});
  const {body,head,limbs} = player;
  for (const [i,side] of ['Right','Left'].entries()) {
    const {hand}=limbs[i];
    if(side==='Left') {
      // The palm is +Z on the hand, the padded back is +Z on the mitt.
      hand.rotation.y=PI;
      wear('LeftHand',hand).position.set(1.5,10,0);
    } else {
      wear('RightHand',hand);
      batchUniform(hand);
      for(const finger of ['Thumb','Index','Middle','Ring']) {
        for(let n=1;n<4;n++) {
          const name='RightHand'+finger;
          const end=bones[name+(n+1)].position;
          const r=finger==='Thumb'?1.39:1.15;
          const digit=oval(bones[name+n],kit.skin,r,end.length()/2+.78,r);
          digit.position.copy(end).multiplyScalar(.5);
          digit.quaternion.setFromUnitVectors(up,end.clone().normalize());
        }
      }
    }
  }
  const grip=group(bones.RightHand);
  const pocket=group(limbs[1].hand,30,60,-60);   // where the throwing hand holds the ball in the mitt, mm as the mitt is sewn
  // Center the pivot cleat across the front edge of the rubber. +Z
  // already points home, and the right arm comes through on screen left.
  const pivot=bones.RightFoot.getWorldPosition(v());
  rig.position.set(-pivot.x+.055,0,-pivot.z+.003);
  body.add(rig);
  body.updateMatrixWorld(true);
  const height=new THREE.Box3().setFromObject(head,true).max.y;
  function scale() { return PITCHER_HEIGHT/height; }
  function place() {
    pose(0);
    body.scale.setScalar(scale());
    move({x:0,z:0},0);
  }
  // The ground's height (m) at x, z: the mound's drawn shape, then the grass.
  function groundAt(x,z) {
    const r=Math.hypot(x-hill.position.x,z-hill.position.z), i=moundShape.findIndex(p=>r<p.x);
    if(i<=0) return i===0 ? MOUND_H : 0;
    const a=moundShape[i-1], b=moundShape[i];
    return MOUND_H*mix(a.y,b.y,(r-a.x)/(b.x-a.x));
  }
  // During a play: `moved` (m, x and z) from where his delivery leaves him, turned `turn` rad about his hips from home.
  const hips=()=>bones.Hips.getWorldPosition(v());
  function move(moved,turn) {
    body.position.set(0,MOUND_H,-rubber);
    body.rotation.y=0;
    body.updateMatrixWorld(true);
    const from=hips();
    body.rotation.y=turn;
    body.updateMatrixWorld(true);
    const now=hips();
    body.position.x+=from.x-now.x+moved.x;
    body.position.z+=from.z-now.z+moved.z;
    body.position.y=mix(MOUND_H,groundAt(from.x+moved.x,from.z+moved.z),THREE.MathUtils.smoothstep(Math.hypot(moved.x,moved.z),0,1));
    body.updateMatrixWorld(true);
  }
  function inHand(t) {
    // Roll out of the curled fingers as the index and middle fingers open.
    const open=THREE.MathUtils.smoothstep(t,91/60,RELEASE);
    grip.position.set(.7,9.3+6.6*open,4.4+1.5*open);
    return grip.getWorldPosition(v());
  }
  // The mitt round a ball at `ball`: where its pocket is, and how far in it the ball is, from 1 to 0 as the hand takes it out.
  function gloved(ball) {
    const at=pocket.getWorldPosition(v());
    return {at,share:1-THREE.MathUtils.smoothstep(at.distanceTo(ball),.16,.45)};
  }
  return {pose,place,move,hips,inHand,gloved,scale,duration};
}
const delivery = await loadDelivery(uniform(scene));

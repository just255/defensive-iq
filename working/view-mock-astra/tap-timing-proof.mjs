// SHEET-11 T1 (plan-11 section 7c): contact is judged at the tap plus CONTACT_POSE_MS (bb-1506). A tap
// CONTACT_POSE_MS before the pitch's best moment is judged on time (0 ms, the bar's middle on this middle pitch) and keeps its raw tap time; the
// late gate refuses a tap at its own edge (judged contact at LATE_TAP_MS) and accepts one 1 ms of pitch clock earlier.
// `testTapTiming` runs IN THE PAGE (shoot.mjs's `check` spec passes its source, as with testRules), so it imports
// nothing and closes over nothing: it reads only `proof`, `rig` (RIG_INSTALL), `kit` and `document`.

export function testTapTiming() {
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const {game,screen,LATE_TAP_MS,CONTACT_POSE_MS,RELEASE}=proof, {tap,startMiddle}=rig;
  proof.selectCamera('B');
  // Pitch 1: a tap CONTACT_POSE_MS before the pitch's best moment, on the crossing.
  proof.nextAtBat();
  const p=startMiddle();
  kit.step(p.windupAt+1000*RELEASE+.01);
  check(proof.inTouchArea(p.crossing),'T1 crossing in the touch area');
  let pos=screen(p.crossing);
  tap(pos.x,pos.y,p.releaseAt+(p.flightMs+p.bestMs-CONTACT_POSE_MS)*p.stretch);
  check(game.swing&&Math.abs(game.swing.timingMs)<1e-4,'T1 judged on time');
  check(Math.abs(game.swing.tapMs-(p.flightMs+p.bestMs-CONTACT_POSE_MS))<1e-4,'T1 raw tap kept');
  kit.finish();
  check(game.phase==='review','T1 review');
  check(document.getElementById('timing-error').textContent==='0 ms'&&
    Math.abs(parseFloat(document.getElementById('timing-marker').style.left)-50)<1e-3,'T1 bar');
  // Pitch 2: taps at the late gate's own expression (lastSwingAt's order of operations), at its edge and 1 ms
  // before it.
  proof.nextAtBat();
  const q=startMiddle();
  kit.step(q.windupAt+1000*RELEASE+.01);
  check(proof.inTouchArea(q.crossing),'T1 pitch 2 crossing in the touch area');
  pos=screen(q.crossing);
  tap(pos.x,pos.y,q.releaseAt+(q.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)*q.stretch);
  check(!game.swing,'late gate edge refused');
  tap(pos.x,pos.y,q.releaseAt+(q.flightMs+LATE_TAP_MS-CONTACT_POSE_MS-1)*q.stretch);
  check(game.swing&&Math.abs(game.swing.timingMs-(LATE_TAP_MS-1-q.bestMs))<1e-4,'late gate edge accepted');
  return {t1:'ok',lateEdge:'ok',timingMs:game.swing.timingMs};
}

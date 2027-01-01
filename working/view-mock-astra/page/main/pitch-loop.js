// Is everything held where it is? With `taps`, a pitch that waits for its park counts too: his taps do nothing until it is thrown.
function pitchWaiting(taps=true) {
  return settings.open || stepOut.open || speedTest.running || document.hidden || taps && !!game.toCome;
}
// Is a pitch, or the play after it, on its way? No park changes then, and nothing is made or taken in for one. A pitch that only waits is `game.toCome`.
function pitchUnderway() {
  return ['windup','flight','play'].includes(game.phase);
}
let pitchPause = null;
// Keep the same pitch and shift its clocks by the time without animation. The next frame picks up where it left off.
function syncPitchPause() {
  if(pitchWaiting(false)) {
    // Off that sheet he asks for the next pitch himself.
    if(stepOut.open) game.toCome=null;
    if(!pitchPause && game.frame) {
      cancelAnimationFrame(game.frame);
      pitchPause={pitch:game.pitch,at:performance.now()};
    }
    return;
  }
  if(game.toCome?.canCome) {
    pitchPause=null;
    return beginPitch();
  }
  if(!pitchPause) return;
  const {pitch,at}=pitchPause;
  pitchPause=null;
  if(pitch!==game.pitch) return;
  const waited=performance.now()-at;
  pitch.windupAt+=waited;
  if(pitch.releaseAt!==undefined) pitch.releaseAt+=waited;
  if(mode==='slow') slowMode.shiftClock(waited);
  game.frame=requestAnimationFrame(animatePitch);
}
// Check again when a delayed request arrives. The previous pitch can still be on review.
function pitchBlocked() {
  return !$('swing-end').hidden || game.counted && (pitchUnderway() || order.done || SwingDaily.finished);
}
// Throws the next pitch. While no park stands yet, or a program is being built that would stop the page in the middle of it, the
// pitch waits for that in `game.toCome`: only one, and `nextAtBat` cancels it.
function startPitch() {
  if(pitchWaiting() || pitchBlocked()) return;
  const wait=parkScene.coming() ?? buildAhead.coming();
  if(!wait) return beginPitch();
  const toCome=game.toCome={canCome:false};
  // Held by Settings or a hidden page, it is thrown when that ends.
  wait.then(()=>{
    toCome.canCome=true;
    syncPitchPause();
  });
}
function beginPitch() {
  game.toCome=null;
  if(pitchBlocked()) return;
  parkScene.settle();
  // Neither the new park nor the one from before could be drawn: the pitch waits for one that can.
  if(!parkScene.shown) return startPitch();
  parkCrowd.quiet();
  if(mode!=='slow') battingHint=false;
  cancelAnimationFrame(game.frame);
  derbyMode.cancel();
  if(game.counted) SwingDaily.begin();
  const pitch=game.pitch=makePitch(game.balls,game.strikes,fullGame.on ? fullGame.nextNumber() : ++game.pitchNumber,game.kinds,game.outs,game.bases,
    leverageInForce(game.outs,game.bases,game.balls,game.strikes),memoryInForce());
  game.kinds.push(pitch.type.kind);
  pitch.stretch=pitchStretch(L,slow && mode!=='slow');
  pitch.windupAt=performance.now();
  game.swing=game.result=game.play=null;
  placeFielders();
  // A pitch can start before he is back: the windup finishes the move.
  easeBatterFrom(0);
  game.phase='windup';
  if(mode==='derby') derbyMode.thrown();
  updateUI();
  animatePitch(pitch.windupAt);
}
// `pitch.frameAt` is the frame's time on the page's clock, ms.
// `pitch.clock` is the pitch's own time, s: the delivery's up to the release, then the ball's, which a slower level stretches.
function animatePitch(now) {
  if(pitchWaiting(false)) return;
  const pitch=game.pitch;
  pitch.frameAt=now;
  const t=Math.max(0,now-pitch.windupAt)/1000;
  if(game.phase==='windup' && t<RELEASE) {
    pitch.clock=t;
    delivery.pose(t);
    poseBatter(t);
    baseball.position.copy(delivery.inHand(t));
    baseball.visible=true;
  } else {
    if(game.phase==='windup') {
      // Always render sample 95 and start the flight clock on that
      // displayed frame, even when rAF skips over the release instant.
      delivery.pose(RELEASE);
      throwPitch(pitch,delivery.inHand(RELEASE));
      pitch.releaseAt=performance.now();
      now=pitch.frameAt=pitch.releaseAt;
      game.phase='flight';
      ui.park.dataset.phase='flight';
      if(fullGame.on) fullGame.saveAhead();
      else if(game.counted) SwingDaily.saveAhead();
      // Another tab has moved the game on: this pitch is gone, and so is its next frame.
      if(game.pitch!==pitch) return;
    }
    const realMs=sinceRelease(pitch,now), elapsed=realMs/pitch.stretch;
    const clipTime=RELEASE+realMs/1000;
    delivery.pose(Math.min(clipTime,delivery.duration));
    const {play}=game, contactMs=play ? 1000*play.t_contact : Infinity;
    // Use the flight clock through contact, then spend real time on the play.
    const atContact=elapsed>=contactMs;
    const t=(atContact ? contactMs+(realMs-contactMs*pitch.stretch) : elapsed)/1000;
    const batterTime=RELEASE+t;
    pitch.clock=batterTime;
    poseBatter(batterTime);
    if(game.phase==='flight' && atContact) {
      game.phase='play';
      beginFollow(play,game.swing.contact.state.velocity);
      if(mode==='derby') derbyMode.hit(game.swing.contact);
      updateUI();
    }
    if(game.phase==='flight') {
      // The ball flies on past the plate and is hidden once it reaches the
      // mitt: that close to the camera it would fill the zone (owner, bb-1456).
      pitch.progress=elapsed/pitch.flightMs;
      baseball.position.copy(pitchAt(pitch,elapsed));
      baseball.visible=elapsed<pitch.caughtMs;
      if(pitch.progress<=1) baseball.rotation.set(elapsed*.145,1.13,.34);
      if(elapsed>=pitch.flightMs+LATE_TAP_MS && !play) finishPitch();
    }
    if(game.phase==='play') {
      tickFollow(showPlay(play,t),t);
      homerSign.show(play,t);
      parkCrowd.tick(play,t);
      if(t>=play.t_end) {
        endFollow();
        finishPitch();
      }
    }
    // The same, at the swing his time ran out on or at the end of the pitch.
    if(game.pitch!==pitch) return;
    // Complete the follow-through and the batter's return behind the feedback.
    // A new pitch or level can interrupt them immediately.
    const batterSet=batterTime>=stanceReturnAt(batterTime)+STANCE_EASE_S;
    if(clipTime>=delivery.duration && batterSet && game.phase==='review') {
      render();
      game.frame=0;
      return;
    }
  }
  render();
  game.frame=requestAnimationFrame(animatePitch);
}
// The next batter. The inning goes on, outs and runners as they are, until its third out; `newInning` starts another now.
// Work the Count's at-bats each start one: every one of them is its own situation.
function nextAtBat(newInning=false) {
  if(game.counted && SwingDaily.finished) return;
  L=LEVELS[levelInForce()];
  cancelAnimationFrame(game.frame);
  derbyMode.cancel();
  if(newInning || inningOver() || mode==='slow') Object.assign(game,{outs:0,bases:TL.Regulation.EMPTY_BASES});
  // A level change can end the at-bat mid-play: give the camera back with the rest of the teardown.
  endFollow();
  if(mode==='slow') slowMode.reset();
  Object.assign(game,{phase:'ready',balls:0,strikes:0,kinds:[],pitch:null,swing:null,result:null,play:null,frame:0,toCome:null});
  // Load the daily order before seating the batter.
  if(game.counted) SwingDaily.load();
  else if(order.done) Object.assign(order,{done:false,up:(order.up+1)%Lineup.PLAYERS.length});
  seatBatter();
  if(fullGame.on) fullGame.load();
  placeFielders();
  delivery.pose(0);
  batterEase=null;
  poseBatter(0);
  baseball.visible=true;
  baseball.rotation.set(0,0,0);
  baseball.position.copy(delivery.inHand(0));
  parkScene.settle();
  parkCity.settle();
  parkCrowd.quiet();
  updateUI();
  render();
}

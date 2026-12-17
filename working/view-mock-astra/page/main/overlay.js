function drawReview(pitch,swing,play) {
  const plate=screen(pitch.crossing);
  // Keep low chase pitches and taps clear of the key.
  ui.legend.classList.toggle('high',plate.y>viewHeight-44 ||
    !!swing && screen(swing.point).y>viewHeight-44);
  const end=swing?.contact.contact ? Math.min(pitch.flightMs+swing.timingMs,pitch.flightMs) : pitch.flightMs;
  const path=Array.from({length:65},(_,i)=>pitchAt(pitch,end*i/64));
  ctx.save();
  ctx.setLineDash([3,5]);
  ctx.globalAlpha=.82;
  trail(path,pitch.type.color,1.55);
  if(play) trail(battedTrail(play),'#fff3d8',1.55);
  ctx.restore();
  if(play) markBall(baseball.position);
  if(swing) drawSwing(swing,pitch);
  if(!swing?.contact.contact) drawPitchMark(pitch);
}
function drawOverlay() {
  ctx.clearRect(0,0,viewWidth,viewHeight);
  if(settings.open) return drawSettingsRing();
  if(derbyMode.finished) return;   // the round's card covers the field: nothing of the last swing over it
  const {phase,pitch,swing,play}=game;
  drawHitOval(game);
  drawHoldRing(game);
  if(mode==='slow') slowMode.draw();
  if(mode==='derby') derbyMode.draw();
  if(phase==='review') drawReview(pitch,swing,play);
  if(phase==='flight') {
    if(baseball.visible && ahead(baseball.position)) {
      // A short release flash keeps the regulation-size ball easy to pick
      // up, especially in the wide preset where it starts under 2 px.
      const point=screen(baseball.position);
      // Thin rim for contrast when the pitch passes over the cream jersey.
      const r=screenRadius(baseball.position,BALL_R);
      ellipse(ctx,point.x,point.y,r+.6,r+.6,null,'#08191dbc',1.25);
      const fade=1-clamp(pitch.progress/.19);
      if(fade>0) {
        ctx.save();
        ctx.globalAlpha=fade;
        ellipse(ctx,point.x,point.y,6.5,6.5,null,'#fff1bcbd',1.5);
        ctx.restore();
      }
    }
    if(swing) drawSwing(swing);
  }
  if(phase==='play') {
    ctx.save();
    ctx.setLineDash([3,5]);
    ctx.globalAlpha=.7;
    trail(battedTrail(play,play.now),'#fff3d8',1.4);
    ctx.restore();
    markBall(baseball.position);
  }
}

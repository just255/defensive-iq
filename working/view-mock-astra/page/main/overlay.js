function drawReview(pitch,swing,play) {
  const plate=reviewMark(pitch.crossing,PITCH_MARK_R), tap=swing && reviewMark(swing.point,TAP_MARK_R);
  if(mode==='slow') placeSlowKey(plate,tap);
  const view=[viewWidth,viewHeight,preset,ovalSwitch.checked,...camera.matrixWorld.elements,...camera.projectionMatrix.elements].join(',');
  const c=swing?.contact;
  const pose=reviewContactPose(pitch,c,view);
  const end=c?.contact ? c.geometry ? c.t_contact*1000 : Math.min(c.t_contact*1000,pitch.flightMs) : pitch.flightMs;
  const path=Array.from({length:65},(_,i)=>pitchAt(pitch,end*i/64));
  const flight=play ? battedTrail(play) : [];
  ctx.save();
  ctx.setLineDash([3,5]);
  ctx.globalAlpha=.82;
  trail(path,pitch.type.color,1.55);
  if(play) trail(flight,'#fff3d8',1.55);
  ctx.restore();
  if(play) markBall(baseball.position);
  // Work the Count has no labels to name the plate dot under the ball and the bat, so there it goes on top of them.
  const dotIsUnder=c?.contact && mode!=='slow';
  if(dotIsUnder) drawPitchMark(plate,pitch.type.color);
  const bat=drawReviewContact(pose);
  if(swing) drawSwing(swing,plate,tap);
  if(!dotIsUnder) drawPitchMark(plate,pitch.type.color);
  if(mode!=='slow') {
    const liveBall=baseball.visible && reviewBallMark(baseball.position,BALL_R);
    reviewTags.draw(view,{ plate,tap,bat,balls:[pose?.ball,liveBall].filter(Boolean),touch:pose?.touch,path,flight });
  }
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

let slow=false, viewWidth=0, viewHeight=0;
// The speed a pitch thrown at `mph` is seen at: the one the player reads.
const seenMph = (mph, haste = 1) => Number((mph * haste).toFixed(1));
function fastballGuide({ arm, fastballMs }, stretch) {
  return Staff.KINDS['four-seam'].name+' <span>·</span> '+seenMph(arm.fastball,arm.haste)+' mph <span>·</span> '+Math.round(fastballMs*stretch)+' ms';
}
function pitchStretch(level, slow) {
  return (slow ? 4 : 1) / level.speedShare;
}
// Real time since the release, ms; Work the Count slows it. The ball flies on this over `pitch.stretch`.
function sinceRelease(pitch, now) {
  return mode==='slow' ? slowMode.slowed(pitch,now) : Math.max(0,now-pitch.releaseAt);
}
// A four-seamer down the middle from `arm`, from his hand at release: what the guide names, and how long it takes.
function middleFastball(arm) {
  // From the rubber, wherever the last play left the pitcher.
  delivery.move({x:0,z:0},pitcherTurn=0);
  delivery.pose(RELEASE);
  return throwPitch({type:{kind:'four-seam'},x:0,y:0,speed:arm.fastball,haste:arm.haste},delivery.inHand(RELEASE));
}
function putOnMound(arm) {
  Object.assign(mound,{arm,fastballMs:middleFastball(arm).flightMs});
}

// The touch area on the plate plane: the drawn zone and SWING_MARGIN_ZONE_WIDTH plate widths around it.
function inTouchArea(point) {
  const margin=SWING_MARGIN_ZONE_WIDTH*PLATE_W;
  return abs(point.x)<=PLATE_W/2+margin && point.y>=ZONE.bottom-margin && point.y<=ZONE.top+margin;
}
// Where a pointer is in the canvas, px.
function canvasPoint(event) {
  const box=canvas.getBoundingClientRect();
  return {x:event.clientX-box.left,y:event.clientY-box.top};
}
// Where a pointer is on the plate plane, where the zone is drawn and the pitch crosses, so an inch is an inch in every
// camera.
function platePoint(event) {
  const {x,y}=canvasPoint(event), {width,height}=canvas.getBoundingClientRect();
  const ray=new THREE.Raycaster();
  ray.setFromCamera({x:2*x/width-1,y:1-2*y/height},camera);
  return ray.ray.at(-ray.ray.origin.z/ray.ray.direction.z,v());
}
// A ball in play is simulated at once, from the contact; the animation then plays it from the judged contact (the
// tap plus CONTACT_POSE_MS).
function startSwing(pitch,swing) {
  game.swing=swing;
  game.play=swing.contact.kind==='in_play' ? (mode==='derby' ? derbyMode.struck(swing,pitch.number) : simulatePlay(swing.contact,pitch.number)) : null;
}
// The press being held, or the last one let go: the pitch it was made for, its finger, when it began and ended (`until`,
// null while it is held), on the page's clock, and where the finger is, px in the canvas.
let hold=null;
// From this moment on no swing at `pitch` counts; before he lets the ball go there is none.
function lastSwingAt(pitch) {
  return pitch.releaseAt===undefined ? Infinity : pitch.releaseAt+(pitch.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)*pitch.stretch;
}
function canSwing(pitch,time) {
  return !game.swing && game.phase==='flight' && time>=pitch.releaseAt && time<lastSwingAt(pitch);
}
// Tin League's CPU aim scatter (batter_ai.gd): independent misses, drawn x then y, in meters.
function autoAim(crossing,batter,share,rng) {
  const sigma=(4.5-2.0*TL.Teams.rating(batter,'contact'))*IN;
  return v(crossing.x+rng.randfn(0,sigma)*share,crossing.y+rng.randfn(0,sigma)*share,crossing.z);
}
function swingFrom(pitch,time,point,choice,{tap,heldMs,launchDeg}) {
  const swing=swingAt(pitch,point,sinceRelease(pitch,time)/pitch.stretch,
    {tap,slide:swingScales.slide},{type:Hold.SWINGS[choice].type,launchDeg});
  startSwing(pitch,{...swing,choice,heldMs});
  paintSwingType(game.swing);
  drawOverlay();
}
// A press on the field is either the swing or the start of the load.
function handlePointer(event) {
  if(pitchWaiting()) return;
  if(mode==='slow') return slowMode.press(event);
  const {phase,pitch,swing}=game;
  if(!event.isPrimary || event.button!==0 || swing || preset==='L' || phase!=='windup' && phase!=='flight') return;
  const from=pointerTime(event);
  if(!holdControls()) {
    if(!canSwing(pitch,from)) return;
    const point=platePoint(event);
    if(inTouchArea(point)) swingFrom(pitch,from,point,mode==='derby' ? 'power' : battingOptions.swing,{tap:swingScales.tap});
    return;
  }
  if(hold?.until===null || from<pitch.windupAt) return;
  canvas.setPointerCapture(event.pointerId);
  hold={pitch,finger:event.pointerId,from,until:null,...canvasPoint(event)};
}
// Is `event` from the finger that is holding?
const isHolding=event=>hold?.until===null && event.pointerId===hold.finger;
function moveHold(event) {
  if(!isHolding(event)) return;
  // With another mouse button still down, releasing the swing button arrives as a move.
  if(event.pointerType==='mouse' && event.button===0 && !(event.buttons&1)) return letGo(event);
  Object.assign(hold,canvasPoint(event));
}
// The press is over.
function endHold(event) {
  Object.assign(hold,{until:pointerTime(event)},canvasPoint(event));
}
function cancelHold(event) {
  if(isHolding(event)) hold.until=pointerTime(event);
}
function dropHold() {
  const finger=hold?.finger;
  hold=null;
  if(finger!==undefined && canvas.hasPointerCapture(finger)) canvas.releasePointerCapture(finger);
}
// Letting go is the swing, with what the press has loaded.
function letGo(event) {
  if(!isHolding(event)) return;
  endHold(event);
  const {pitch,from,until}=hold;
  if(pitchWaiting() || pitch!==game.pitch || !canSwing(pitch,until)) return;
  const heldMs=until-from, choice=Hold.level(heldMs);
  const rng=TL.PlayCount.Rng(seededRandom(`${seed}|aim|${pitch.number}`));
  const point=autoAim(pitch.crossing,BATTER,Hold.SWINGS[choice].share,rng);
  swingFrom(pitch,until,point,choice,{tap:1,heldMs,launchDeg:battingOptions.launch});
}

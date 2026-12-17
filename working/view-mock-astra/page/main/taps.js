// The touch area on the plate plane: the drawn zone and SWING_MARGIN_ZONE_WIDTH plate widths around it.
function inTouchArea(point) {
  const margin=SWING_MARGIN_ZONE_WIDTH*PLATE_W;
  return abs(point.x)<=PLATE_W/2+margin && point.y>=ZONE.bottom-margin && point.y<=ZONE.top+margin;
}
// Where a pointer is on the plate plane, where the zone is drawn and the pitch crosses, so an inch is an inch in every
// camera.
function platePoint(event) {
  const box=canvas.getBoundingClientRect();
  const ray=new THREE.Raycaster();
  ray.setFromCamera({
    x: 2*(event.clientX-box.left)/box.width-1,
    y: 1-2*(event.clientY-box.top)/box.height
  },camera);
  return ray.ray.at(-ray.ray.origin.z/ray.ray.direction.z,v());
}
// A ball in play is simulated at once, from the contact; the animation then plays it from the judged contact (the
// tap plus CONTACT_POSE_MS).
function startSwing(pitch,swing) {
  game.swing=swing;
  game.play=swing.contact.kind==='in_play' ? (mode==='derby' ? derbyMode.struck(swing,pitch.number) : simulatePlay(swing.contact,pitch.number)) : null;
}
function handlePointer(event) {
  if(mode==='slow') return slowMode.press(event);
  const {phase,pitch,swing}=game;
  if (!event.isPrimary || event.button!==0 || phase!=='flight' || swing || preset==='L') return;
  const time=pointerTime(event);
  if(time<pitch.releaseAt || time>=pitch.releaseAt+(pitch.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)*pitch.stretch) return;
  const point=platePoint(event);
  if (!inTouchArea(point)) return;
  startSwing(pitch,swingAt(pitch,point,sinceRelease(pitch,time)/pitch.stretch,swingScales,
    // Everybody swings for the fences in the derby.
    mode==='derby' ? { type: TL.Swing.POWER } : undefined));
  drawOverlay();
}

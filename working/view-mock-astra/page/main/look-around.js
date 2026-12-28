// Look around: one finger or the mouse orbits the park, pinch or the wheel
// zooms. Distances use the center-field wall.
const LOOK = {
  fov: 50, near: .5, targetShare: .42, startShare: .8, startPolar: 70 * PI/180,
  minDistance: 12, maxShare: 1.25, minPolar: 6 * PI/180, maxPolar: 84 * PI/180
};
const orbit = new OrbitControls(camera, canvas);
Object.assign(orbit, {
  enabled: false, enablePan: false, minDistance: LOOK.minDistance,
  minPolarAngle: LOOK.minPolar
});
// How low he may go changes with the distance.
function limitLook() {
  orbit.maxPolarAngle=parkCameras.maxPolar(LOOK.maxPolar,orbit.getDistance());
}
// One picture of a change. Farther out he may have to be higher, over the picked park: then the orbit moves once more, and that change draws it.
function drawLook() {
  const ROUNDING = 1e-6;
  limitLook();
  if(orbit.getPolarAngle()>orbit.maxPolarAngle+ROUNDING) orbit.update();
  else render();
}
orbit.addEventListener('change', drawLook);
// The finger or the wheel lets go: the people near him are modeled, all others are pictures.
orbit.addEventListener('end', () => {
  if(!parkScene.on) return;
  parkScene.on.near(camera.position.toArray());
  render();
});
function lookAround() {
  orbit.target.set(0,0,-LOOK.targetShare*wall);
  orbit.maxDistance=LOOK.maxShare*wall;
  camera.position.copy(orbit.target)
    .add(new THREE.Vector3().setFromSphericalCoords(LOOK.startShare*wall,parkCameras.startPolar(LOOK.startPolar),0));
  camera.fov=LOOK.fov;
  camera.near=LOOK.near;
  limitLook();
  orbit.update();
  cameraSettings();
}
// The orbit drags the camera only in Look around, and never while the follow owns it.
function syncOrbit() {
  orbit.enabled=preset==='L' && !follow.on;
  if(!orbit.enabled) parkScene.on?.allFar();
}

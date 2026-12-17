// Look around: one finger or the mouse orbits the park, pinch or the wheel
// zooms. Distances use the center-field wall.
const LOOK = {
  fov: 50, near: .5, targetShare: .42, startShare: .8, startPolar: 70 * PI/180,
  minDistance: 12, maxShare: 1.25, minPolar: 6 * PI/180, maxPolar: 84 * PI/180
};
const orbit = new OrbitControls(camera, canvas);
Object.assign(orbit, {
  enabled: false, enablePan: false, minDistance: LOOK.minDistance,
  minPolarAngle: LOOK.minPolar, maxPolarAngle: LOOK.maxPolar
});
orbit.addEventListener('change', render);
function lookAround() {
  orbit.target.set(0,0,-LOOK.targetShare*wall);
  orbit.maxDistance=LOOK.maxShare*wall;
  camera.position.copy(orbit.target)
    .add(new THREE.Vector3().setFromSphericalCoords(LOOK.startShare*wall,LOOK.startPolar,0));
  camera.fov=LOOK.fov;
  camera.near=LOOK.near;
  orbit.update();
  cameraSettings();
}
// The orbit drags the camera only in Look around, and never while the follow owns it.
function syncOrbit() {
  orbit.enabled=preset==='L' && !follow.on;
}

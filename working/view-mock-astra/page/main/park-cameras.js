// ---- What the cameras need to clear the picked park ----
// Look around and the ball follow hand in their own number and get back the one for the park that is on: while none stands, the same number.
const parkCameras = (() => {
  const CLEAR_M = 2;                                          // over the park's highest point
  const START_POLAR = 50 * PI/180;                            // of Look around, from straight up
  const INSIDE_M = 40, OVER_M = 53;                           // from its target: up to there he is inside the park, from there on over it
  const RISE_M = 6, RISE_FROM_M = 12;                         // of the follow, over the eye and the board, and how far before the fence it begins
  const { smoothstep } = THREE.MathUtils;
  // What the camera must be above when it is outside, or null while no park stands.
  let top = null;
  parkScene.onChange(() => {
    const { on } = parkScene;
    top = on && new THREE.Box3().setFromObject(on.object).max.y + CLEAR_M;
    if (orbit.enabled && !menu.open) drawLook();
  });
  return {
    startPolar: own => top === null ? own : START_POLAR,
    // How low Look around may go, `distance` m from its target, which lies on the grass.
    maxPolar(own, distance) {
      if (top === null) return own;
      // The angle that clears it at OVER_M is kept farther out: lower, though still above it, the roof hides the bases.
      const over = Math.acos(clamp(top / OVER_M));
      return mix(own, Math.min(own, over), smoothstep(distance, INSIDE_M, OVER_M));
    },
    // How much higher the follow goes, `past` m past the fence (less than 0 before it).
    followRise: past => top === null ? 0 : RISE_M * smoothstep(past, -RISE_FROM_M, 0)
  };
})();

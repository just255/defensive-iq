// ==== The ball follow (SHEET-6): Tin League's live camera "O", the original game's chase of the batted ball ====
// Source: E:/dev/baseball-game-tin, scripts/game/at_bat_camera.gd (begin_follow, end_follow, tick_follow,
// follow_want, the landing ring). The owner's rulings quoted there are the rules here:
// - it starts at contact and MOVES from wherever the camera is (no cut), and ends at the play's end by going back to
//   the chosen view (A, B or Look around) through selectCamera;
// - the heading is LATCHED at contact from the ball's horizontal velocity and never re-read: a ball off the wall must
//   not whip the camera round;
// - it aims at the GROUND under the ball (its shadow), not at the ball and not at the predicted landing;
// - it sits on an ORBIT behind that point along the heading, FOLLOW_ANGLE_DEG down at FOLLOW_RANGE, held at most
//   FOLLOW_PAST_WALL past the fence and still looking at the ball.
// It runs on the play's clock. The pose is worked out in Tin League's frame and
// placed through fromTL. The field of view is left as the chosen view's: the source's follow never sets it.
const FOLLOW_ANGLE_DEG = 22.5;   // at_bat_camera.gd:210, the look-down angle
const FOLLOW_RANGE = 21.0;       // at_bat_camera.gd:215, m from the ground point
const FOLLOW_EASE = 6.0;         // at_bat_camera.gd:219, per second
const FOLLOW_PAST_WALL = 8.0;    // at_bat_camera.gd:252, m past the outfield wall
// A derby homer is about the ball, not where it can be caught: there the camera climbs with it and looks near it. Every other
// ball in the derby gets the plain follow.
const DERBY_RISE = .55, DERBY_LOOK = .85;   // share of the ball's height
// A derby homer's first shot: down by the dirt behind the plate, looking up at the ball, then a race to the follow.
// ?shot=up keeps it where it is and only looks up, for the owner to compare.
const LOW_SHOT = { back: 3.1, height: .3, drop: .28, hold: 1.15, chase: 1.05 };   // m, m; s after contact, s after contact, s
const LOOK_UP_ONLY = new URLSearchParams(location.search).get('shot') === 'up';
// A ball this slow across the ground has no heading to latch, and is not followed (at_bat_ball.gd:542, m/s).
const FOLLOW_MIN_SPEED = 4.0;
// The landing ring: flat on the grass where the ball would come down if it stopped curving now (flown on WITHOUT
// spin, so it starts on the no-curve spot and drifts as the ball curves); radius from the ball's height, RING_R_MAX
// at RING_AT_HEIGHT m and up, RING_R_MIN on the ground; the FIRST landing only (at_bat_camera.gd:376-461).
const RING_R_MIN = 0.9, RING_R_MAX = 5.0, RING_AT_HEIGHT = 20.0, RING_SEGMENTS = 48, RING_INNER = 0.86;
const RING_OPACITY = 0.75, RING_LIFT = 0.05;
const landingRing = mesh(scene, new THREE.RingGeometry(RING_INNER, 1, RING_SEGMENTS).rotateX(-PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: RING_OPACITY, side: THREE.DoubleSide,
    depthWrite: false }));
landingRing.visible = false;
const follow = { on: false, dir: null, t: 0, low: null, homer: false };

// Hand the camera to the ball at contact. `velocity`: the ball's launch velocity (TL frame).
function beginFollow(play, velocity) {
  const flat = new TL.Vec3(velocity.x, 0, velocity.z);
  if (flat.length() <= FOLLOW_MIN_SPEED) return;
  const homer = mode === 'derby' && play.scoring === 'home_run';
  const low = homer && !menuMotion.matches ? { at: play.t_contact, from: camera.position.clone() } : null;
  Object.assign(follow, { on: true, dir: flat.normalized(), t: play.t_contact, low, homer });
  syncOrbit();
}
// Give the camera back to the chosen view.
function endFollow() {
  if (!follow.on) return;
  follow.on = false;
  landingRing.visible = false;
  selectCamera(preset);
}
// Where the camera wants to be for ground point `look` and heading `dir` (TL frame): on the orbit, held at the fence.
function followWant(look, dir) {
  const ang = TL.Builtins.deg_to_rad(FOLLOW_ANGLE_DEG);
  let want = look.sub(dir.mul(FOLLOW_RANGE * cos(ang))).add(TL.Vec3.UP.mul(FOLLOW_RANGE * sin(ang)));
  const flat = new TL.Vec2(want.x, want.z);
  if (flat.length() > 0.01) {
    const limit = TL.Launch.wall_at(TL.Field.bearing_of(want), COUNT_PARK) + FOLLOW_PAST_WALL;
    if (flat.length() > limit) {
      const held = flat.normalized().mul(limit);
      want = new TL.Vec3(held.x, want.y, held.y);
    }
  }
  return want;
}
// One frame of the chase for play sample `s` at play time `t`: ease toward the orbit, look at the ground point.
function tickFollow(s, t) {
  if (!follow.on) return;
  const dt = t - follow.t;
  follow.t = t;
  placeLandingRing(s);
  const ground = new TL.Vec3(s.ball.x, 0, s.ball.z), up = follow.homer ? s.ball.y : 0;
  const want = fromTL(followWant(ground, follow.dir).add(TL.Vec3.UP.mul(DERBY_RISE * up)));
  const raced = follow.low ? lowShot(want, t - follow.low.at) : 1;
  if (raced === 1) camera.position.lerp(want, TL.Builtins.clampf(FOLLOW_EASE * dt, 0, 1));
  camera.lookAt(fromTL(ground.add(TL.Vec3.UP.mul(mix(1, DERBY_LOOK, raced) * up))));
}
// The low shot `s` seconds after contact: how far the race to `want` has come, 1 once the follow has the camera.
function lowShot(want, s) {
  const { back, height, drop, hold, chase } = LOW_SHOT, ease = k => k * k * (3 - 2 * k);
  const spot = LOOK_UP_ONLY ? follow.low.from : fromTL(follow.dir.mul(-back)).setY(height), raced = ease(clamp((s - hold) / chase));
  if (raced < 1) camera.position.lerpVectors(follow.low.from, spot, ease(clamp(s / drop))).lerp(want, raced);
  return raced;
}
// The ring while the ball is in the air before its first landing; hidden otherwise.
function placeLandingRing(s) {
  landingRing.visible = s.phase === TL.PlayCount.PHASES.AIR;
  if (!landingRing.visible) return;
  // ZERO SPIN ON PURPOSE (the owner's ruling, at_bat_camera.gd:381-392, 420); the play's still air.
  const air = TL.Air.still();
  const at = fromTL(TL.Flight.predict(s.ball, s.vel, undefined, TL.Vec3.ZERO, air.density, air.wind).landing);
  const r = mix(RING_R_MIN, RING_R_MAX, clamp(s.ball.y / RING_AT_HEIGHT));
  landingRing.position.set(at.x, RING_LIFT, at.z);
  landingRing.scale.set(r, 1, r);
}

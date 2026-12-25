import { BAT_LENGTH_M, SWEET_SPOT_FROM_KNOB_M, createSwing } from "./swing-geom.mjs";

const TIME_TOLERANCE_S = 1e-8;
const AXIS_TOLERANCE_M = 1e-8;
const VELOCITY_STEP_S = 1e-5;
// Standard wood bat, Wolfish et al., Figs. 4 and 6 (NavaTorpedoBatPhysics.pdf).
// Distance from the end in inches, effective normal COR including bending loss.
const WOOD_RESTITUTION = [[0.4, 0.21], [2.2, 0.34], [4, 0.44], [6, 0.50], [10, 0.36], [14, 0.20]];
// Wolfish et al., Fig. 4: the 100 mph standard-bat rebound stays above
// 22 mph from 5.91 to 8.26 in. Convert that envelope to a COR correction
// for this bat's larger recoil. Nathan (2000), Fig. 12, gives the direction
// of the speed correction: bending dissipates more at higher impact speeds.
const LOW_SPEED_BARREL_COR = [[0.4, 0.058], [2.2, 0.048], [4, 0.059], [5.91, 0.036],
  [6, 0.035], [7, 0.054], [8.26, 0.045], [10, 0.014], [14, 0]];
const FREE_BAT_FRICTION = 0.50;
// Nathan et al. (2012), Sec. 4 and Fig. 2, for a fixed 3-inch wood cylinder.
const CLAMPED_CYLINDER = { normalCOR: 0.52, tangentCOR: 0.30, friction: 0.15 };

// Find the minimum of a convex clearance along the bat, or refine a local
// minimum in a bracket across time.
function minimumBracket(valueAt, low, high, tolerance) {
  const split = (Math.sqrt(5) - 1) / 2;
  let left = high - split * (high - low);
  let right = low + split * (high - low);
  let a = valueAt(left), b = valueAt(right);
  while (high - low > tolerance) {
    if (a <= b) {
      high = right;
      right = left;
      b = a;
      left = high - split * (high - low);
      a = valueAt(left);
    } else {
      low = left;
      left = right;
      a = b;
      right = low + split * (high - low);
      b = valueAt(right);
    }
  }
  return [low, high];
}

/** Clearance of the ball from the tapered bat at one time. */
function batClearanceAt(TL, swing, bat, ballAt, time, maxRadius) {
  const { Vec3, Bat, Builtins: { clampf } } = TL;
  const vec = ({ x, y, z }) => new Vec3(x, y, z);
  const pose = swing.geometryAtOffset(time - swing.contact.time);
  const knob = vec(pose.knob);
  const axis = vec(pose.tip).sub(knob).normalized();
  const ball = ballAt(time);
  const delta = ball.sub(knob);
  const projection = delta.dot(axis);
  const radial = delta.sub(axis.mul(projection));
  const perpendicular = radial.length();
  const distanceToSlice = (along, radius) => Math.hypot(along - projection, Math.max(0, perpendicular - radius));
  const nearest = clampf(projection, 0, bat.length);
  if (maxRadius !== undefined) {
    const coarseLower = distanceToSlice(nearest, maxRadius) - Bat.BALL_R;
    if (coarseLower > 0) return { time, gap: coarseLower, lower: coarseLower };
  }

  // The bat ends at the knob and tip. Each radius describes a disk perpendicular
  // to the shaft, so there is no extra hemisphere beyond either end.
  // The radius is increasing and concave, making this clearance convex.
  const gapAt = along => distanceToSlice(along, bat.radius_at(along)) - Bat.BALL_R;
  const [low, high] = minimumBracket(gapAt, nearest, bat.length, AXIS_TOLERANCE_M);
  // Radius grows toward the tip, so the minimum cannot lie below the closest axis point.
  const along = [low, (low + high) / 2, high].reduce((best, next) => gapAt(next) < gapAt(best) ? next : best);
  const lower = distanceToSlice(clampf(projection, low, high), bat.radius_at(high)) - Bat.BALL_R;
  const offset = delta.sub(axis.mul(along));
  const surfaceOffset = perpendicular > 0 ? offset.sub(radial.mul(Math.min(1, bat.radius_at(along) / perpendicular))) : offset;
  return { time, gap: gapAt(along), lower, along, axis, ball, offset, surfaceOffset };
}

/** Diagnostic for misses. Sample the active swing, then refine the smallest sampled gap. */
export function closestApproach(TL, { swing, bat, ballAt, startTime, endTime }) {
  const start = Math.max(swing.startTime, startTime);
  const end = Math.min(swing.endTime, endTime);
  const intervals = Math.max(1, Math.ceil((end - start) / 0.00025));
  const timeAt = i => start + (end - start) * i / intervals;
  const clearanceAt = time => batClearanceAt(TL, swing, bat, ballAt, time);
  let best = clearanceAt(start), bestIndex = 0;
  for (let i = 1; i <= intervals; i++) {
    const sample = clearanceAt(timeAt(i));
    if (sample.gap < best.gap) {
      best = sample;
      bestIndex = i;
    }
  }
  const [low, high] = minimumBracket(t => clearanceAt(t).gap,
    timeAt(Math.max(0, bestIndex - 1)), timeAt(Math.min(intervals, bestIndex + 1)), TIME_TOLERANCE_S);
  const refined = clearanceAt((low + high) / 2);
  return refined.gap < best.gap ? refined : best;
}

/** Earliest ball contact with the continuous tapered bat segment, between the supplied times. */
export function firstContact(TL, { swing, bat, ballAt, ballSpeedBound, startTime, endTime }) {
  const { Vec3 } = TL;
  const vec = ({ x, y, z }) => new Vec3(x, y, z);
  const planned = swing.contact.time;
  const start = Math.max(swing.startTime, startTime);
  const end = Math.min(swing.endTime, endTime);
  if (end < start) return null;
  // A bat point and the ball can close by at most this much per second. The
  // minimum over the bat inherits the same bound, including when the nearest point changes.
  const maxRadius = bat.radius_at(bat.length);
  const closingSpeedBound = swing.speedBound + maxRadius * (swing.angularSpeedBound ?? 0) + ballSpeedBound;
  const clearanceAt = time => batClearanceAt(TL, swing, bat, ballAt, time, maxRadius);

  function search(left, right) {
    if (left.gap <= 0) return left;
    const span = right.time - left.time;
    const middle = clearanceAt(left.time + span / 2);
    if (Math.max(left.lower, right.lower) > closingSpeedBound * span
        || middle.lower > closingSpeedBound * span / 2) return null;
    if (span <= TIME_TOLERANCE_S) {
      if (middle.gap <= 0) return middle;
      if (right.gap <= 0) return right;
      // A grazing touch can turn around entirely inside the final interval.
      const [low, high] = minimumBracket(t => clearanceAt(t).gap, left.time, right.time, TIME_TOLERANCE_S / 1024);
      const closest = clearanceAt((low + high) / 2);
      return closest.gap <= 0 ? closest : null;
    }
    return search(left, middle) ?? search(middle, right);
  }

  const hit = search(clearanceAt(start), clearanceAt(end));
  if (!hit) return null;

  function shaftAt(time) {
    const { knob, tip } = swing.geometryAtOffset(time - planned);
    const start = vec(knob), end = vec(tip);
    return { point: start.lerp(end, hit.along / bat.length), axis: end.sub(start).div(bat.length) };
  }
  const before = Math.max(swing.startTime, hit.time - VELOCITY_STEP_S);
  const after = Math.min(swing.endTime, hit.time + VELOCITY_STEP_S);
  const prior = shaftAt(before), next = shaftAt(after);
  const axisVelocity = next.axis.sub(prior.axis).div(after - before);
  const batVelocity = next.point.sub(prior.point).div(after - before);
  const angularVelocity = hit.axis.cross(axisVelocity);
  const surface = hit.offset.sub(hit.surfaceOffset);
  return {
    time: hit.time, along: hit.along, axis: hit.axis, offset: hit.offset, ball: hit.ball,
    normal: hit.surfaceOffset.normalized(), surface, batVelocity, angularVelocity,
    surfaceVelocity: batVelocity.add(angularVelocity.cross(surface)),
  };
}

// PitchPath position_at is piecewise linear. The largest knot-to-knot speed
// bounds it on the whole thrown clock, independently of velocity_at's interpolation.
export function pitchSpeedBound(TL, path) {
  let speed = 0;
  for (let i = 1; i < path.samples.length; i++) {
    speed = Math.max(speed, path.samples[i][0].distance_to(path.samples[i - 1][0]) / TL.Flight.STEP);
  }
  return speed;
}

function interpolate(points, input) {
  let [previousDistance, previousCOR] = points[0];
  if (input <= previousDistance) return previousCOR;
  for (let i = 1; i < points.length; i++) {
    const [distance, cor] = points[i];
    if (input <= distance) {
      const fraction = (input - previousDistance) / (distance - previousDistance);
      return previousCOR + fraction * (cor - previousCOR);
    }
    previousDistance = distance;
    previousCOR = cor;
  }
  return previousCOR;
}

/** Resolve a measured first touch in the swing frame. Velocities are in m/s and spin in rad/s. */
export function impactResponse(TL, bat, hit, pitchVelocity, pitchSpin, { clampedCylinder = false } = {}) {
  const { Bat, Spin, Units } = TL;
  const { normal, axis, along, surface, surfaceVelocity } = hit;
  const ballArm = normal.mul(-Bat.BALL_R);
  const relative = surfaceVelocity.sub(pitchVelocity.add(pitchSpin.cross(ballArm)));
  const closing = relative.dot(normal);
  let recoil = () => 0;
  let { normalCOR: cor, tangentCOR, friction } = CLAMPED_CYLINDER;
  if (!clampedCylinder) {
    const batArm = axis.mul(along - bat._z_cm).add(surface);
    // Integrate the polar inertia of the same solid taper used by Bat.radius_at.
    const knobR2 = bat.radius_at(0) ** 2, tipR2 = bat.radius_at(bat.length) ** 2;
    const axialInertia = bat.mass * (knobR2 ** 2 + knobR2 * tipR2 + tipR2 ** 2) / (3 * (knobR2 + tipR2));
    recoil = direction => {
      const torque = batArm.cross(direction);
      const axialTorque = torque.dot(axis);
      return 1 / bat.mass + (torque.length_squared() - axialTorque ** 2) / bat._i_cm + axialTorque ** 2 / axialInertia;
    };
    const fromTip = Units.inches(bat.length - along);
    const closingMph = Units.mph(closing);
    const barrelCorrection = Math.min(1, Math.max(0, (130 - closingMph) / 30));
    cor = interpolate(WOOD_RESTITUTION, fromTip) + barrelCorrection * interpolate(LOW_SPEED_BARREL_COR, fromTip);
    // Kensrud et al., Table II (wood, ~77 mph) and Fig. 10 (in-play extrapolation).
    const inPlay = Math.min(1, Math.max(0, (closingMph - 80) / 45));
    tangentCOR = 0.464 + (0.400 - 0.464) * inPlay;
    friction = FREE_BAT_FRICTION;
  }

  // Nathan (2000), Eq. 18, expressed as the change in ball velocity along the contact normal.
  const effectiveMass = 1 / recoil(normal);
  const massRatio = Bat.M_BALL / effectiveMass;
  const efficiency = (cor - massRatio) / (1 + massRatio);
  const normalChange = Math.max(0, closing) * (1 + efficiency);

  // Kensrud et al., Eqs. 6–9: the tangent impulse changes both velocity and spin.
  const sliding = relative.sub(normal.mul(closing));
  const tangent = sliding.normalized();
  const tangentChange = Math.min(friction * normalChange,
    (1 + tangentCOR) * sliding.length() /
      (1 + 1 / Spin.I_OVER_MR2 + Bat.M_BALL * recoil(tangent)));
  const tangentVelocity = tangent.mul(tangentChange);
  return {
    velocity: pitchVelocity.add(normal.mul(normalChange)).add(tangentVelocity),
    spin: pitchSpin.add(ballArm.cross(tangentVelocity).div(Spin.I_OVER_MR2 * Bat.BALL_R ** 2)),
    effectiveMass, efficiency, cor, tangentCOR, friction,
  };
}

/** Lab-only counterpart to the page's swingAt. Tap and planned time share the seen pitch clock. */
export function geometricContact(TL, { bat, pitch, aim, zone, tapMs, contactPoseMs, ballSpeedBound, batter, type, finish,
  allowContact = true, trace }) {
  const { Bat, Contact, Field, Launch, PitchTrajectory, Swing, Units, Vec3, Builtins } = TL;
  const { haste, path } = pitch;
  const planned = (tapMs + contactPoseMs) / Contact.MS_PER_S;
  // Choose the motion from the aim and swing type. The tap translates its clock.
  const targetMph = Swing.bat_speed_mph(type, batter, 0);
  const swing = createSwing({
    x: aim.x, height: aim.y, zoneBottom: zone.bottom, zoneTop: zone.top, contactTime: planned,
    sweetSpotSpeedMps: Units.ms(targetMph), finish,
  });
  const collision = {
    swing, bat, ballSpeedBound: ballSpeedBound * haste,
    startTime: tapMs / Contact.MS_PER_S, endTime: pitch.caughtMs / Contact.MS_PER_S,
    ballAt: time => {
      const { x, y, z } = path.position_at(time * haste);
      return new Vec3(x, y, Field.FRONT_Z - z);
    },
  };
  const hit = allowContact ? firstContact(TL, collision) : null;
  if (trace) Object.assign(trace, collision, { hit, targetMph });
  if (!hit) return { kind: "swinging_strike", contact: false };

  const { time, along, axis, offset, ball, batVelocity, normal } = hit;
  const upAcrossBat = Vec3.UP.sub(axis.mul(axis.y)).normalized();
  const radii = Bat.BALL_R + bat.radius_at(along);
  const offY = Builtins.clampf(offset.dot(upAcrossBat) / radii, -1, 1);
  const flipDepth = ({ x, y, z }) => new Vec3(x, y, -z);
  const pitchVelocity = path.velocity_at(time * haste).mul(haste);
  const pitchInSwingFrame = flipDepth(pitchVelocity);
  const release = path.samples[0][1];
  let pitchSpin;
  if (path.throws === Field.LEFT) {
    // Recreate the right-handed release before applying PitchPath's spin mirror.
    pitchSpin = PitchTrajectory.pitch_spin(new Vec3(-release.x, release.y, release.z), path._pitch);
    pitchSpin = new Vec3(pitchSpin.x, -pitchSpin.y, -pitchSpin.z);
  } else {
    pitchSpin = PitchTrajectory.pitch_spin(release, path._pitch);
  }
  // Spin is an axial vector and changes sign under the frame reflection.
  const spinInSwingFrame = flipDepth(pitchSpin).mul(-1);
  const impact = impactResponse(TL, bat, hit, pitchInSwingFrame, spinInSwingFrame);
  const velocity = flipDepth(impact.velocity);
  const batNormal = hit.surfaceVelocity.dot(normal);
  const pitchNormal = -pitchInSwingFrame.dot(normal);
  const exit = velocity.length();
  if (trace) Object.assign(trace, { normal, offY, pitchVelocity: pitchInSwingFrame, pitchSpin: spinInSwingFrame,
    batNormal, pitchNormal, exit, impact });
  return {
    kind: "in_play", contact: true, t_contact: time, along_m: along,
    bat_mph: Units.mph(batVelocity.length()), exit_mph: Units.mph(exit),
    launch_deg: Launch.launch_deg_of(velocity), spray_deg: Field.bearing_of(velocity),
    attack_direction_deg: -Field.bearing_of(flipDepth(batVelocity)),
    state: { velocity, spin: flipDepth(impact.spin).mul(-1), contact_at: new Vec3(ball.x, ball.y, Field.FRONT_Z - ball.z) },
  };
}

export const makeGeometricBat = TL => TL.Bat.make(BAT_LENGTH_M, TL.Bat.REF_MASS);
// A jam sits more than the game's along-barrel reach toward the knob from the Statcast sweet spot.
export const jamDepth = TL => SWEET_SPOT_FROM_KNOB_M - TL.Contact.BARREL_REACH;

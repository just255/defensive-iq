// Lab geometry. Positions are in metres and times in seconds.
const INCH_M = 0.0254;
const PLATE_HALF_WIDTH_M = 8.5 * INCH_M;
export const BAT_LENGTH_M = 0.840; // Cross's measured bat (batpath research).
export const SWEET_SPOT_FROM_KNOB_M = BAT_LENGTH_M - 6 * INCH_M; // Statcast's six-inch offset.
const DEPTH_SHIFT_M = 5.5 * INCH_M; // Inside/outside depth span proxy (intercept research).
// Nominal sweet-spot axis at the plate-front clock reference. The ball meets
// the front of the barrel near the plate edge (Kodaira and Yanai, Table 2).
const MIDDLE_DEPTH_M = -0.10;
// How far under the ball a line drive's bat goes. Tuned, not measured: the hands bring the bat to it wherever and whenever he meets the ball.
const LINE_DRIVE_DROP_M = 0.0245;
// How far farther around the bat has come at the plate's inside edge than over its middle, and how far less at its outside edge. Tuned so a ball met on
// time leaves about as much farther to the pull side there as Tin League turns it (TL.BattedBall.location_spray), so the page has little to turn: where it comes
// down is page/main/bat-turn.js's, which turns the whole swing.
const WAIST_HIGH_HEADING_TURN_DEG = 6;
const DEFAULT_SPEED_MPS = 30;
const DEFAULT_CONTACT_TIME = 0.400;
const SWING_MS = 145; // Midpoint of Escamilla's and Nicholls's forward-swing means (batpath research).
const SAMPLE_S = 0.001;
const DERIVATIVE_STEP_S = 0.00001;
const RAD_PER_DEG = Math.PI / 180;
// Lo et al. (2015), Table 1. Upper-trunk rotation-plane tilt is the hinge proxy.
const TRUNK_TILT_DEG = { low: 33.0, middle: 24.1, high: 17.7 };
// At waist height the bat plane slopes 37.4°, 13.3° beyond the trunk plane.
// The lab uses that slope difference as a fixed cant about the shared hinge axis.
const MIDDLE_BAT_PLANE_DEG = 37.4;
const BAT_TO_TRUNK_CANT_DEG = MIDDLE_BAT_PLANE_DEG - TRUNK_TILT_DEG.middle;
// Tuned, not measured: how steeply the bat head climbs at contact. Morishita et al. (2019), Tables 1–2, measured 8.9°. With
// SHAFT_LAG below, 10.5° makes a picked line drive come off more often. It also sent an on-time fly about 5° nearer the middle (bb-1950), but which way a ball
// goes is page/main/bat-turn.js's now.
const referenceAttack = 10.5 * RAD_PER_DEG;
// Convert that climb and Morishita's measured +14.458°/m depth slope into phase at the reference waist-high disc.
const referenceTilt = MIDDLE_BAT_PLANE_DEG * RAD_PER_DEG;
const TOUCH_PHASE = Math.asin(Math.sin(referenceAttack) / Math.sin(referenceTilt));
const TOUCH_PHASE_PER_M = 14.458 * RAD_PER_DEG * Math.cos(referenceAttack)
  / (Math.sin(referenceTilt) * Math.cos(TOUCH_PHASE));
const LOAD_PHASE = -116 * RAD_PER_DEG;
const FINISH_PHASE = 230 * RAD_PER_DEG;
// Tuned, not measured: how far the shaft trails the line from the hub through the sweet spot; below 0 it leads. Before the page turned
// the swing, an on-time line drive down the middle landed 26° to the opposite field at 8° and up the middle at -1° (bb-1950). Where it comes down is
// page/main/bat-turn.js's now; this says how little it has to turn.
const SHAFT_LAG = -1 * RAD_PER_DEG;
const FINISH_HAND_HEIGHT_M = 1.45;
// Latest Stage 5 touch is +21.727 ms, and the inside trace samples through +30 ms.
export const FINISH_RISE_START_S = 0.032;
const FINISH_END_S = 0.200;
const FINISH_GRIP_RISE_M = 0.12;
const MAX_FINISH_HEIGHT_CORRECTION_M = 0.10;
const FINISH_SHAFT_LIFT = 34 * RAD_PER_DEG;
const TOP_HAND_RELEASE_S = 0.070;
const TOP_HAND_FROM_KNOB_M = 0.09;
const LATE_REACH_START_S = 0.105;
const ONE_HAND_REACH_M = 0.060;
const ONE_HAND_UPHILL_M = 0.190;
const ONE_HAND_WRAP_LAG = 18 * RAD_PER_DEG;
const ONE_HAND_LIFT_M = 0.018;
const ONE_HAND_LIFT_ANGLE = 2.5 * RAD_PER_DEG;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const lerp = (a, b, weight) => a + (b - a) * weight;
const addScaled = (point, direction, distance) => ({
  x: point.x + direction.x * distance,
  y: point.y + direction.y * distance,
  z: point.z + direction.z * distance,
});
const subtract = (a, b) => addScaled(a, b, -1);
const scale = ({ x, y, z }, factor) => ({ x: x * factor, y: y * factor, z: z * factor });
const elevationDeg = ({ x, y, z }) => Math.atan2(y, Math.hypot(x, z)) / RAD_PER_DEG;
// How far across the plate `x` m from its middle is: -1 at the inside edge and beyond, 1 at the outside one.
const acrossPlate = x => clamp(x / PLATE_HALF_WIDTH_M, -1, 1);
const smoothstep = u => u * u * (3 - 2 * u);

function atHeight(bands, height) {
  return lerp(bands.middle, height < 0 ? bands.low : bands.high, Math.abs(height));
}

function angularTravel(angle, duration, impactRate) {
  // Map rest (u=0) to contact (u=1). The rational curve is monotone for any
  // positive w, with zero slope at rest and slope 2w at contact.
  const w = impactRate * duration / (2 * angle);
  const fractionAt = u => {
    const v = 1 - u;
    return u * u / (u * u + 2 * w * u * v + v * v);
  };
  // The derivative's numerator is 2u(1-u) + 2wu². The denominator
  // before squaring is at least min(1, (1+w)/2) on [0,1].
  const denominatorMin = Math.min(1, (1 + w) / 2);
  return {
    at: u => angle * fractionAt(clamp(u, 0, 1)),
    rateBound: angle / duration * (0.5 + 2 * w) / denominatorMin ** 2,
  };
}

// How far to the pull side the whole swing is turned, its path and its barrel, degrees; 0 when nobody asks. The collision
// (geom-contact.mjs) hands its swing no such thing, so it is set around the call, as withGeometricFlight sets the flight.
let hitTurnDeg = 0;
/** How far moundward of a middle pitch's planned meeting a ball crossing `x` m from the middle is planned to be met, m. */
export const plannedDepthM = x => -DEPTH_SHIFT_M * acrossPlate(x);
// Where the hands carry the whole swing for a ball he is early or late on, m (swing-carry.mjs), set around the call as the turn is.
const NO_CARRY = { x: 0, y: 0 };
let hitCarry = NO_CARRY;
/** Makes the swings of `run` moved by `carry`. */
export function withCarry(carry, run) {
  hitCarry = carry;
  try {
    return run();
  } finally {
    hitCarry = NO_CARRY;
  }
}
/** Makes the swings of `run` turned `deg` farther to the pull side. */
export function withTurn(deg, run) {
  hitTurnDeg = deg;
  try {
    return run();
  } finally {
    hitTurnDeg = 0;
  }
}

/**
 * Right-handed swing. World x is positive outside, y is up, and z is moundward from the plate front.
 * The pitch and zone heights share a datum. Outside the zone, tilt and depth stay at the nearest edge.
 */
export function createSwing({ x, height, zoneBottom, zoneTop, contactTime = DEFAULT_CONTACT_TIME,
  sweetSpotSpeedMps = DEFAULT_SPEED_MPS, finish = "two-hand", turnDeg = hitTurnDeg, carry = hitCarry }) {
  if (![x, height, zoneBottom, zoneTop, contactTime].every(Number.isFinite) || zoneTop <= zoneBottom) {
    throw new RangeError("Expected finite pitch, zone and time values with zoneTop > zoneBottom");
  }
  if (!Number.isFinite(sweetSpotSpeedMps) || sweetSpotSpeedMps <= 0) {
    throw new RangeError("Expected a positive finite sweet-spot speed");
  }
  if (!Number.isFinite(turnDeg)) throw new RangeError("Expected a finite turn");
  if (finish !== "two-hand" && finish !== "one-hand") {
    throw new RangeError('Expected finish to be "two-hand" or "one-hand"');
  }

  const across = acrossPlate(x);
  const zoneHeight = clamp(2 * (height - zoneBottom) / (zoneTop - zoneBottom) - 1, -1, 1);
  const trunkTiltDeg = atHeight(TRUNK_TILT_DEG, zoneHeight);
  const tilt = (trunkTiltDeg + BAT_TO_TRUNK_CANT_DEG) * RAD_PER_DEG;
  const sinTilt = Math.sin(tilt), cosTilt = Math.cos(tilt);
  const crossingPoint = {
    x,
    y: height - LINE_DRIVE_DROP_M,
    z: MIDDLE_DEPTH_M + plannedDepthM(x),
  };

  // Estimate first touch relative to the planned pose using a fixed reference,
  // so timing and bat speed can change the clock without moving the plane.
  const referenceRadiusM = 0.94;
  const combinedRadiiM = 0.067;
  const referencePitchMps = 40;
  const lead = (crossingPoint.z + combinedRadiiM) / (referencePitchMps + DEFAULT_SPEED_MPS)
    * DEFAULT_SPEED_MPS / referenceRadiusM;
  const touchPhase = TOUCH_PHASE + TOUCH_PHASE_PER_M * (crossingPoint.z - MIDDLE_DEPTH_M);
  const impactPhase = touchPhase + lead;

  // Solve the horizontal downhill bearing from the desired contact heading.
  // The downhill basis and its across-slope perpendicular define the disc.
  const heading = (2 + turnDeg - across * (WAIST_HIGH_HEADING_TURN_DEG - 1.25 * zoneHeight)) * RAD_PER_DEG;
  const contactAttack = Math.asin(sinTilt * Math.sin(impactPhase));
  const headingMoundward = { x: -Math.sin(heading), y: 0, z: Math.cos(heading) };
  const headingOutside = { x: headingMoundward.z, y: 0, z: -headingMoundward.x };
  const downhillAlongHeading = -Math.tan(contactAttack) / Math.tan(tilt);
  const downhillFlat = addScaled(scale(headingMoundward, downhillAlongHeading),
    headingOutside, Math.sqrt(1 - downhillAlongHeading ** 2));
  const downhill = { x: cosTilt * downhillFlat.x, y: -sinTilt, z: cosTilt * downhillFlat.z };
  const acrossSlope = { x: -downhillFlat.z, y: 0, z: downhillFlat.x };
  const normal = { x: sinTilt * downhillFlat.x, y: cosTilt, z: sinTilt * downhillFlat.z };
  const radial = phase => addScaled(scale(downhill, Math.cos(phase)), acrossSlope, Math.sin(phase));

  // Set the grip height at the wrapped finish, then translate the entire disc
  // back from the pitch aim. Bound reach when the aim is far outside the zone.
  const finishCos = Math.cos(FINISH_PHASE);
  const radius = clamp(((FINISH_HAND_HEIGHT_M - height) / sinTilt
    - SWEET_SPOT_FROM_KNOB_M * Math.cos(FINISH_PHASE - SHAFT_LAG))
    / (Math.cos(impactPhase) - finishCos), 0.78, 1.15);
  // The carry moves the disc as it is: the turn, the plane and the radius stay those of the planned point.
  const center = addScaled(addScaled(crossingPoint, radial(impactPhase), -radius), { ...carry, z: 0 }, 1);
  const tipReach = BAT_LENGTH_M - SWEET_SPOT_FROM_KNOB_M;
  const tipRadius = Math.hypot(radius + tipReach * Math.cos(SHAFT_LAG), tipReach * Math.sin(SHAFT_LAG));
  const plane = {
    center, normal, tiltDeg: tilt / RAD_PER_DEG, trunkTiltDeg,
    radiusM: tipRadius,
    lowPoint: addScaled(center, downhill, radius),
  };

  const duration = SWING_MS * SAMPLE_S;
  const angularRate = sweetSpotSpeedMps / radius;
  const approach = angularTravel(impactPhase - LOAD_PHASE, duration, angularRate);
  const followThrough = angularTravel(FINISH_PHASE - impactPhase, FINISH_END_S, angularRate);
  const discFinishGripY = center.y - sinTilt * (radius * finishCos
    - SWEET_SPOT_FROM_KNOB_M * Math.cos(FINISH_PHASE - SHAFT_LAG));
  const heightCorrection = clamp(discFinishGripY - FINISH_HAND_HEIGHT_M,
    -MAX_FINISH_HEIGHT_CORRECTION_M, MAX_FINISH_HEIGHT_CORRECTION_M);
  const gripDownslopeM = (FINISH_GRIP_RISE_M * cosTilt + heightCorrection) / sinTilt;

  function geometryAtOffset(offset) {
    const phase = offset <= 0
      ? LOAD_PHASE + approach.at(1 + offset / duration)
      : FINISH_PHASE - followThrough.at(1 - offset / FINISH_END_S);
    const axisInPlane = radial(phase - SHAFT_LAG);
    const spotInPlane = addScaled(center, radial(phase), radius);
    let knob = addScaled(spotInPlane, axisInPlane, -SWEET_SPOT_FROM_KNOB_M);
    let axis = axisInPlane;
    if (offset > FINISH_RISE_START_S) {
      // Ease the grip off the disc and tip the shaft toward its upward normal.
      // The downslope component brings the two-hand grip back to shoulder height.
      const rise = smoothstep(clamp((offset - FINISH_RISE_START_S) / (FINISH_END_S - FINISH_RISE_START_S), 0, 1));
      knob = addScaled(knob, normal, FINISH_GRIP_RISE_M * rise);
      knob = addScaled(knob, downhill, gripDownslopeM * rise ** 2);

      const reach = finish === "one-hand"
        ? smoothstep(clamp((offset - LATE_REACH_START_S) / (FINISH_END_S - LATE_REACH_START_S), 0, 1))
        : 0;
      knob = addScaled(knob, axisInPlane, ONE_HAND_REACH_M * reach);
      knob = addScaled(knob, downhill, -ONE_HAND_UPHILL_M * reach);
      knob = addScaled(knob, normal, ONE_HAND_LIFT_M * reach);
      const lift = FINISH_SHAFT_LIFT * rise + ONE_HAND_LIFT_ANGLE * reach;
      const wrap = radial(phase - SHAFT_LAG - ONE_HAND_WRAP_LAG * reach);
      axis = addScaled(scale(wrap, Math.cos(lift)), normal, Math.sin(lift));
    }
    return {
      time: contactTime + offset, knob,
      tip: addScaled(knob, axis, BAT_LENGTH_M),
      sweetSpot: addScaled(knob, axis, SWEET_SPOT_FROM_KNOB_M),
    };
  }

  function handsAtOffset(offset, firstTouchOffset = 0) {
    const { knob, tip } = geometryAtOffset(offset);
    const released = finish === "one-hand" && offset >= firstTouchOffset + TOP_HAND_RELEASE_S;
    return {
      bottom: knob,
      top: released ? null : addScaled(knob, subtract(tip, knob), TOP_HAND_FROM_KNOB_M / BAT_LENGTH_M),
    };
  }

  const impactTangent = addScaled(scale(downhill, -Math.sin(impactPhase)), acrossSlope, Math.cos(impactPhase));
  function poseAtOffset(offset) {
    const pose = geometryAtOffset(offset);
    const velocity = offset === 0 ? scale(impactTangent, sweetSpotSpeedMps)
      : scale(subtract(geometryAtOffset(offset + DERIVATIVE_STEP_S).sweetSpot,
        geometryAtOffset(offset - DERIVATIVE_STEP_S).sweetSpot), 1 / (2 * DERIVATIVE_STEP_S));
    return { ...pose, sweetSpotVelocity: velocity };
  }

  const impactPose = poseAtOffset(0);
  const { knob, tip, sweetSpot, sweetSpotVelocity: velocity } = impactPose;
  const contact = {
    ...impactPose,
    attackAngleDeg: elevationDeg(velocity),
    verticalBatAngleDeg: elevationDeg(subtract(tip, knob)),
    attackDirectionDeg: Math.atan2(-velocity.x, velocity.z) / RAD_PER_DEG,
    contactDepthM: sweetSpot.z,
    sweetSpotSpeedMps,
  };
  // Bound centerline speed by the disc motion plus the grip and shaft motions
  // of the finish. The maximum derivative of smoothstep on [0, 1] is 1.5.
  const phaseRate = Math.max(approach.rateBound, followThrough.rateBound);
  const riseRate = 1.5 / (FINISH_END_S - FINISH_RISE_START_S);
  const reachRate = finish === "one-hand" ? 1.5 / (FINISH_END_S - LATE_REACH_START_S) : 0;
  const finishTurnRate = FINISH_SHAFT_LIFT * riseRate + (ONE_HAND_WRAP_LAG + ONE_HAND_LIFT_ANGLE) * reachRate;
  const reachSpeed = finish === "one-hand" ? ONE_HAND_REACH_M * phaseRate
    + (ONE_HAND_REACH_M + ONE_HAND_UPHILL_M + ONE_HAND_LIFT_M) * reachRate : 0;
  const speedBound = tipRadius * phaseRate + (FINISH_GRIP_RISE_M + 2 * Math.abs(gripDownslopeM)) * riseRate
    + reachSpeed + BAT_LENGTH_M * finishTurnRate;
  let samples;
  return {
    startTime: contactTime - duration, endTime: contactTime + FINISH_END_S,
    speedBound, angularSpeedBound: phaseRate + finishTurnRate, contact, crossingPoint, plane, finish,
    geometryAtOffset, handsAtOffset, poseAtOffset,
    get samples() {
      return samples ??= Array.from({ length: SWING_MS + 1 }, (_, i) => poseAtOffset((i - SWING_MS) * SAMPLE_S));
    },
  };
}

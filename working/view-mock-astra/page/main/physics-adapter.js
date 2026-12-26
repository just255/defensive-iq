// ==== Tin League physics adapter ====
// FRAME: Tin League puts the origin at the plate's back point and its contact plane at the front edge,
// z = -17 in (field.gd:8-21); the Count puts the front edge at z = 0. x is the first-base side and y is up in
// both, and both pitches travel toward +z, so the two frames differ only by PLATE_DEPTH along z.
const toTL = p => new TL.Vec3(p.x, p.y, p.z - PLATE_DEPTH);
const fromTL = p => v(p.x, p.y, p.z + PLATE_DEPTH);
const geometricBatting = makeGeometricBatting(TL);
// The pitch, thrown by Tin League's physics from the animation's hand at the release frame to the Count's chosen
// target on the plate plane (pitch_path.gd:45-79), in still standard air. Every later query reads this path.
// `haste` is how much faster than thrown the pitch is seen, as from an arm that stands closer (the derby's, bb-1665); 1 when
// the pitch has none. Every `ms` here is the time seen; the path keeps the thrown speed, and so does the ball the bat meets.
function throwPitch(pitch, release) {
  const { haste = 1 } = pitch, seenMs = z => 1000 * path.time_at_z(z) / haste;
  const target = plateTarget(pitch);
  const path = TL.PitchPath.make('R', TL.PitchPath.kind_row(pitch.type.kind), pitch.speed, 1, target, toTL(release));
  const crossing = fromTL(path.crossing());
  return Object.assign(pitch, {
    haste, release, path, flightMs: seenMs(TL.Field.FRONT_Z), crossing, bestMs: bestMomentMs(crossing),
    // When it is as deep as the New bat is planned to meet it.
    meetMs: seenMs(TL.Field.FRONT_Z - geometricBatting.plannedDepthM(crossing.x)),
    // Where the (unmodeled) catcher's mitt stops it.
    caughtMs: seenMs(CATCH_DEPTH - PLATE_DEPTH)
  });
}
// The pitched ball `ms` after release; it rests in the mitt once there.
function pitchAt(pitch, ms) {
  return fromTL(pitch.path.position_at(pitch.haste * Math.min(ms, pitch.caughtMs) / 1000));
}
// The swing (SHEET-5): contact is judged when the drawn bat arrives, the tap plus `CONTACT_POSE_MS` (the whip time;
// bb-1506), so Tin League's click is set one swing time before that moment (contact.gd:55 adds it back), and the
// tap's plate-plane point is the batter's aim, its miss scaled by `scales.tap` and then clamped to the zone
// (SHEET-10); `scales.slide` times TIMING_STRICTNESS scales its timing (SHEET-17). `timingMs` and `aimIn` stay what the player did.
// Off the plate the ball is hit weaker, and past his reach not at all (plate-reach.js).
// Work the Count chooses how early or late its swing is meant to be and how far over the ball. Auto-aim chooses a launch angle.
// A hasty pitch is judged where its thrown path is as many ms from the plate as the swing was, so a tap as early or as late
// counts the same in every mode.
function swingAt(pitch, point, elapsedMs, scales, { type = TL.Swing.NORMAL, meantMs = 0, batOver = 0, launchDeg, exitShare } = {}) {
  const judged = elapsedMs + CONTACT_POSE_MS, savedMs = pitch.flightMs * (pitch.haste - 1);   // how much sooner than thrown it arrives
  const bestS = pitch.bestMs / 1000, { v: speed } = TL.Contact.at_plate(pitch.path), timingMs = timingOf(pitch, elapsedMs);
  const contact = turnedToward(landsAtDeg(pitch, timingMs), turnDeg => {
    const made = TL.Contact.resolve(pitch.path, { type, click_t: (judged - pitch.bestMs + savedMs) / 1000 - TL.Swing.swing_time(type),
      aim: new TL.Vec2(point.x, point.y), zone: ZONE, tap_scale: scales.tap,
      slide_scale: scales.slide * TIMING_STRICTNESS, meant_s: meantMs / 1000, bat_over: batOver, launch_deg: launchDeg, turn_deg: turnDeg,
      least_taper: reachWeakness(pitch.crossing), out_of_reach: isPastReach(pitch.crossing) }, BATTER);
    // Back on the clock that is seen, and the ball where it is then: it was judged as if its best moment were the crossing.
    const { state } = made;
    made.t_contact += bestS - savedMs / 1000;
    if (state.contact_at) state.contact_at = state.contact_at.add(speed.mul(bestS));
    return made;
  }, exitShare);
  return { point, tapMs: elapsedMs, timingMs,
    bestMs: pitch.bestMs, aimIn: point.distanceTo(pitch.crossing) / IN, contact };
}

// For a right-handed batter, the only kind there is (BATTER.bats): a left-handed one needs the angle mirrored.
// Where a swing `timingMs` off its best moment sends the ball down, deg, below 0 to left: his whole miss in time counts, whatever his ratings.
const landsAtDeg = ({ crossing }, timingMs) => TL.BattedBall.bat_angle(timingMs / TL.Contact.MS_PER_S, crossing.x);

// `timingErrorMs` is his whole miss in time, what he meant of it included: New counts both at one share, in every mode.
function forgiveGeometricSwing(crossing, point, aim, tapMs, timingErrorMs, { tap, slide }) {
  const aimCorrection = 1 - tap;
  // Move the aim by the forgiven part of the tap's miss, keeping any chosen spot on the ball.
  return {
    aim: tap === 1 ? aim : v(aim.x + (crossing.x - point.x) * aimCorrection,
      aim.y + (crossing.y - point.y) * aimCorrection, aim.z),
    tapMs: tapMs + timingErrorMs * (slide * TIMING_STRICTNESS * GEOMETRIC_TIMING_SCALE - 1)
  };
}

function swingReachIn(contact, at50) {
  const { base, high, highFactor } = REACH_RATINGS;
  return Math.max(0, at50 * (1 + (highFactor - 1) * (contact - base) / (high - base)));
}

function swingReachOval(at) {
  const { HitOval, BattedBall, Launch } = TL;
  const rx = swingReachIn(BATTER.contact, reachAt50In) * IN;
  // First-touch lean needs a solved collision. Use v64's lean at the crossing to judge reach before solving.
  const { contact } = HitOval.hitter_of(BATTER);
  const lean = BattedBall.vba_for(Launch.VBA_LEAGUE, HitOval.zone_y(at.y, ZONE), at.x, contact);
  return HitOval.tilted({ rx, ry: rx * HitOval.ASPECT }, lean);
}

// The sweet spot of the reach oval `reach`: the same shape and tilt, smaller.
const sweetSpotOf = reach => ({ ...reach, rx: reach.rx * SWEET_SPOT_SHARE, ry: reach.ry * SWEET_SPOT_SHARE });

// How far `point` is from `center` as `oval` measures it, m along its long axis: `oval.rx` anywhere on its edge.
function distanceInOval({ tilt }, center, point) {
  const miss = new TL.Vec2(center.x - point.x, center.y - point.y).rotated(-tilt);
  return Math.hypot(miss.x, miss.y / TL.HitOval.ASPECT);
}

function judgeSwing(pitch, point, tapMs, scales, options = { type: TL.Swing.NORMAL }, aim = point) {
  if (!hittingChoice.isNew) return swingAt(pitch, point, tapMs, scales, options);
  // The old clock adds the time saved by haste to both the swing and the crossing, canceling it out.
  const timingMs = timingOf(pitch, tapMs);
  const { crossing } = pitch, pageAimed = options.launchDeg !== undefined;   // only a swing the page aims is given a launch
  // A swing at its best moment brings the bat when the ball is as deep as the bat is planned to meet it.
  const toBat = pitch.meetMs - pitch.flightMs - pitch.bestMs;
  const reach = swingReachOval(crossing), withinReach = distanceInOval(reach, crossing, point) * (pageAimed ? scales.tap : 1) <= reach.rx;
  const effective = withinReach
    ? forgiveGeometricSwing(crossing, point, aim, tapMs, timingMs, scales)
    : { aim, tapMs };
  // The oval also has a cutoff on the real tap time, even at the most forgiving slider settings. The edge in time goes by what he did not mean.
  const countedMs = Math.abs(timingMs - (options.meantMs ?? 0)) * scales.slide * TIMING_STRICTNESS;
  const allowContact = withinReach && !isPastReach(crossing) && Math.abs(timingMs) / TL.Contact.MS_PER_S <= TL.Contact.foul_window(crossing.x)
    && countedMs <= TIMING_EDGE_MS;
  // The bat stops near the plate, after the forgiveness: that would carry it on to the ball.
  const sentAim = turnDeg => stoppedAim(crossing, effective.aim, at => geometricBatting.seenLeanAt({ aim: at, zone: ZONE, turnDeg }));
  // Where the picked hit meets the ball is no part of his timing, so it is added after the forgiveness. Work the Count picks none.
  const contact = turnedToward(landsAtDeg(pitch, timingMs), turnDeg => geometricBatting.contact({ pitch, aim: sentAim(turnDeg), tapMs: effective.tapMs + toBat + (options.meetMs ?? 0),
    zone: ZONE, contactPoseMs: CONTACT_POSE_MS, batter: BATTER, type: options.type, allowContact,
    turnDeg }), options.exitShare, BALL_PER_TURN.new, pageAimed);
  return { point, tapMs, timingMs, bestMs: pitch.bestMs, aimIn: point.distanceTo(crossing) / IN, contact, reach,
    effectiveAim: withinReach ? contact.geometry.aim : null };
}

function withBattedFlight(contact, run) {
  return contact.geometry ? geometricBatting.flight(run) : run();
}

// ==== Tin League physics adapter ====
// FRAME: Tin League puts the origin at the plate's back point and its contact plane at the front edge,
// z = -17 in (field.gd:8-21); the Count puts the front edge at z = 0. x is the first-base side and y is up in
// both, and both pitches travel toward +z, so the two frames differ only by PLATE_DEPTH along z.
const toTL = p => new TL.Vec3(p.x, p.y, p.z - PLATE_DEPTH);
const fromTL = p => v(p.x, p.y, p.z + PLATE_DEPTH);
// The pitch, thrown by Tin League's physics from the animation's hand at the release frame to the Count's chosen
// target on the plate plane (pitch_path.gd:45-79), in still standard air. Every later query reads this path.
// `haste` is how much faster than thrown the pitch is seen, as from an arm that stands closer (the derby's, bb-1665); 1 when
// the pitch has none. Every `ms` here is the time seen; the path keeps the thrown speed, and so does the ball the bat meets.
function throwPitch(pitch, release) {
  const { haste = 1 } = pitch, seenMs = z => 1000 * path.time_at_z(z) / haste;
  const target = plateTarget(pitch);
  const path = TL.PitchPath.make('R', TL.PitchPath.kind_row(pitch.type.kind), pitch.speed, 1, target, toTL(release));
  return Object.assign(pitch, {
    haste, release, path, flightMs: seenMs(TL.Field.FRONT_Z), crossing: fromTL(path.crossing()),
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
// Work the Count also chooses the swing's `type`, how early or late it is meant to be, and how far over the ball
// (TL.Contact.resolve's `meant_s` and `bat_over`).
// A hasty pitch is judged where its thrown path is as many ms from the plate as the swing was, so a tap as early or as late
// counts the same in every mode.
function swingAt(pitch, point, elapsedMs, scales, { type = TL.Swing.NORMAL, meantMs = 0, batOver = 0 } = {}) {
  const judged = elapsedMs + CONTACT_POSE_MS, savedMs = pitch.flightMs * (pitch.haste - 1);   // how much sooner than thrown it arrives
  const contact = TL.Contact.resolve(pitch.path, { type, click_t: (judged + savedMs) / 1000 - TL.Swing.swing_time(type),
    aim: new TL.Vec2(point.x, point.y), zone: ZONE, tap_scale: scales.tap,
    slide_scale: scales.slide * TIMING_STRICTNESS, meant_s: meantMs / 1000, bat_over: batOver }, BATTER);
  contact.t_contact -= savedMs / 1000;   // back on the clock that is seen
  return { point, tapMs: elapsedMs, timingMs: judged - pitch.flightMs,
    aimIn: point.distanceTo(pitch.crossing) / IN, contact };
}

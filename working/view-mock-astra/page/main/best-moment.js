// ---- When a swing is best (rule: one moment for both hittings, the bar, the words and the aim) ----
// An inside pitch is met sooner than one down the middle and an outside one later, because the bat has to have turned further, or less far, to send
// it where it belongs. How far location turns the ball and how fast the bat turns are Tin League's, so the moment is the turn divided by the
// speed, and place and time cannot count one turn twice. A right-handed batter's. Past the plate's edge it stays at the edge's.
// Given where the pitch crosses, m; gives ms from the crossing, sooner below 0.
function bestMomentMs({ x }) {
  const { Builtins, Field, BattedBall, Contact } = TL;
  const turnDeg = BattedBall.location_spray(Builtins.clampf(x, -Field.PLATE_HALF, Field.PLATE_HALF));
  return turnDeg / BattedBall.timing_spray(1 / Contact.MS_PER_S);
}
// How far off its best moment a swing tapped `tapMs` after the release is, ms, early below 0: the number everything reads.
const timingOf = (pitch, tapMs) => tapMs + CONTACT_POSE_MS - pitch.flightMs - pitch.bestMs;

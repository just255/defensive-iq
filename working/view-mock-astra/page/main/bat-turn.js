// ---- Which way a hit goes (rule: his timing and the pitch's place decide it, the same for every hitter, for every hit and under both hittings) ----
// A swing 50 ms off sends a middle pitch down on the foul line, one on time over second base, evenly between; an inside pitch comes down farther
// to the pull side, an outside one farther the other way (TL.BattedBall.bat_angle). How the bat meets the ball, how hard and how high it goes, is the
// judge's, and so is the way the ball curves in the air: he turns his swing so that with that curve it comes down where it should.

// He looks for the turn with a flight in steps of 1/30 s, 4 times the play's own, on the phone's time between the press and the next picture. It
// comes down within about a third of a degree of the play's.
const TURN_OFF_DEG = .4, TURN_TRIES = 4, TURN_FLIGHT_STEPS = 4;
// A swing the page aims on New meets the ball farther from the middle of the bat, and a ball hit almost straight up or down can move tens of degrees for one of the swing (69 at most, measured):
// 4 tries left 1 in 60 such swings off its place, 12 leave 1 in 160, most of them balls that go back over his shoulder whatever the turn.
const PAGE_AIMED_TURN_TRIES = 12;
// About how far to the right a ball comes down for each degree the swing is turned to the left, for the first step only: Standard turns the ball itself, and
// a ball turned farther curves farther; New turns the bat, and a ball comes off a turned bat about twice as far round. The tries after it measure this.
const BALL_PER_TURN = { standard: -1.1, new: -2 };
// The bearing, deg, below 0 to left, at which the ball `contact` sends off `exitShare` times as fast is ruled fair or foul: where it first is past the
// bases after it touches the ground, else where it stops, and for a ball over the fence where it crosses it.
function ruledAtDeg(contact, exitShare) {
  const { Ball, Field, Flight, PlayCount } = TL, { contact_at, velocity, spin } = contact.state, { STEP } = Flight;
  Flight.STEP = STEP * TURN_FLIGHT_STEPS;
  try {
    const { pos } = withBattedFlight(contact, () => Ball.fly(Ball.start(contact_at, velocity.mul(exitShare), spin), TL.Air.still(),
      ({ grounded_once, pos }) => grounded_once && Field.beyond_bases(pos), PlayCount.COUNT_PARK)).at(-1);
    return Field.bearing_of(pos);
  } finally {
    Flight.STEP = STEP;
  }
}
// The contact of `judge(turnDeg)`, a swing turned `turnDeg` farther to the pull side, that sends the ball down at `targetDeg`. A swing that does not put
// the ball in play is as the judge has it. `longer` looks for the turn in PAGE_AIMED_TURN_TRIES. `exitShare` is how much faster than hit the ball will leave, 1 but for a derby ball on fire.
// `perTurn` is BALL_PER_TURN of the hitting. `contact.turn` keeps the turn and how far off the target the ball still is: a few balls, most of
// them liners and flies near the foul pole, jump over it and cannot be sent closer.
function turnedToward(targetDeg, judge, exitShare = 1, perTurn = BALL_PER_TURN.standard, longer = false) {
  const tries = longer ? PAGE_AIMED_TURN_TRIES : TURN_TRIES;
  const tryAt = deg => {
    const contact = judge(deg);
    return contact.contact && contact.state?.contact_at ? { contact, deg, offDeg: ruledAtDeg(contact, exitShare) - targetDeg } : { contact, deg };
  };
  let last = tryAt(0);
  if (last.offDeg === undefined) return last.contact;
  // The last try on each side of the target: once there are both, the next one is between them.
  const sides = {}, keep = tried => { sides[tried.offDeg > 0 ? 'right' : 'left'] = tried.deg; };
  let best = last, slope = perTurn;
  keep(last);
  for (let i = 0; i < tries && abs(best.offDeg) > TURN_OFF_DEG; i++) {
    const { left, right } = sides, both = left !== undefined && right !== undefined, guess = last.deg - last.offDeg / slope;
    const next = tryAt(both && (guess - left) * (guess - right) >= 0 ? (left + right) / 2 : guess);
    if (next.offDeg === undefined) break;
    // How far the ball moves for each degree of the swing, from the last two; a hop past the bases can make that nonsense for one step.
    const seen = (next.offDeg - last.offDeg) / (next.deg - last.deg);
    slope = seen < -.3 && seen > -4 ? seen : perTurn;
    if (abs(next.offDeg) < abs(best.offDeg)) best = next;
    keep(next);
    last = next;
  }
  return Object.assign(best.contact, { turn: { deg: best.deg, offDeg: best.offDeg } });
}

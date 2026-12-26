// ---- How far off the plate a swing can reach (rule: normal up to 2 in off, weaker up to 6, never touched past it, the same for every hitter) ----
// Off is how far the ball's center is, where it crosses, from the nearest point of the box: the plate's width by the zone's height. It goes by the
// ball, never by the bat after its timing has moved it: judged there, a late swing reached farther. The numbers are PLATE_REACH's (tuning.js).
function offBoxIn({ x, y }) {
  return Math.hypot(x - clamp(x, -ZONE.half_width, ZONE.half_width), y - clamp(y, ZONE.bottom, ZONE.top)) / IN;
}
// Whether no swing can touch a ball that crosses there.
const isPastReach = crossing => offBoxIn(crossing) > PLATE_REACH.endIn;
// How much of the weak part a ball that crosses there has: 0 where it starts, 1 where the reach ends.
const reachWeakness = crossing => clamp((offBoxIn(crossing) - PLATE_REACH.normalIn) / (PLATE_REACH.endIn - PLATE_REACH.normalIn));
// How far past the New bat's stop a ball that crosses there is, m, each way; 0 up to the stop. `bats` is the batter's side of the plate.
function pastStop({ x, y }, bats = BATTER.bats) {
  const { normalIn, insideStopIn } = PLATE_REACH, inside = TL.Field.batter_side(bats);
  const stop = side => ZONE.half_width + (side === inside ? insideStopIn : normalIn) * IN;
  return { x: x - clamp(x, -stop(-1), stop(1)), y: y - clamp(y, ZONE.bottom - normalIn * IN, ZONE.top + normalIn * IN) };
}
// Where the New bat goes when it would be sent to `aim` for a ball that crosses at `crossing`: as far back as the ball is past the stop, so his own
// miss and the spot he picked on the ball stay. Back sideways it also goes up or down along the bat, whose lean seen from the mound is
// `leanAt(aim)`, rad: so its line still passes the ball where he meant it to, and only its end does not get there.
function stoppedAim(crossing, aim, leanAt) {
  const past = pastStop(crossing);
  if (!past.x && !past.y) return aim;
  const stopped = v(aim.x - past.x, aim.y - past.y, aim.z);
  return past.x ? v(stopped.x, stopped.y - past.x * Math.tan(leanAt(stopped)), stopped.z) : stopped;
}

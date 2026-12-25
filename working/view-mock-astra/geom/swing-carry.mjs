// How a hitter's hands carry the bat to a ball he meets sooner or later than planned. The swing (swing-geom.mjs) is one turning disc planned
// through one point. Met earlier or later in its turn, the disc has taken the sweet spot off the ball's line: past it toward the end of the bat
// when he is early, and lower or higher than he meant. The hands move the whole disc back, so what is left of a mistimed
// swing is the way the bat faces.

const HALVINGS = 30, SEARCH_S = 0.05;   // to a tenth of a nanosecond, over more of the turn than a ball can be met in
// From the sweet spot of the bat posed `pose` to the center of a ball touching it `overM` higher, `touchM` from the bat's line. The barrel hangs
// below the hands, so the higher ball is also a little toward the hands or the end: at right angles to the bat, not straight up.
function toBall({ knob, tip }, overM, touchM) {
  const x = tip.x - knob.x, z = tip.z - knob.z, level = Math.hypot(x, z);
  const along = overM * (knob.y - tip.y) / level, out = Math.sqrt(Math.max(0, touchM ** 2 - overM ** 2 - along ** 2));
  return { x: (along * x - out * z) / level, y: overM, z: (along * z + out * x) / level };
}
// The first moment within SEARCH_S of `from` that `isPast` holds. The ball and the bat close all the way, so it holds from there on.
function whenPast(isPast, from) {
  let sooner = from - SEARCH_S, later = from + SEARCH_S;
  for (let i = 0; i < HALVINGS; i++) {
    const middle = (sooner + later) / 2;
    if (isPast(middle)) later = middle; else sooner = middle;
  }
  return later;
}

/**
 * The carry {x, y}, m, of `swing`, made without one and aimed at `aim`, for a ball at `ballAt(time)` that crosses the plate's front at `crossing`.
 * `touchM` is how far the ball's center is from the bat's line as they touch. World axes are swing-geom's.
 */
export function carryFor(swing, { ballAt, crossing, aim, touchM }) {
  const start = swing.contact.time;
  // Where the center of a ball `overM` over the sweet spot is when they touch, `offset` from the planned moment.
  const touchAt = (offset, overM) => {
    const pose = swing.geometryAtOffset(offset), { x, y, z } = pose.sweetSpot, to = toBall(pose, overM, touchM);
    return { x: x + to.x, y: y + to.y, z: z + to.z };
  };
  // How far over the bat's line the ball he aims at is, the same wherever and whenever he meets it.
  const over = aim.y - swing.contact.sweetSpot.y;
  const offset = whenPast(o => ballAt(start + o).z <= touchAt(o, over).z, 0);
  const met = touchAt(offset, over), ball = ballAt(start + offset);
  return { x: aim.x + ball.x - crossing.x - met.x, y: aim.y + ball.y - crossing.y - met.y };
}

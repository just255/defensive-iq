// Statcast's labels that MLB publishes numerically: Barrel and hard-hit. Every ball also gets its Statcast type
// (ground ball < 10, line drive < 25, fly ball <= 50, popup above; ball_type.gd:15-28).
function barrel(mph, deg) {
  if (mph < BARREL_EDGES[0][0]) return false;
  const i = BARREL_EDGES.findIndex(([edge]) => mph < edge);
  if (i < 0) return deg >= BARREL_EDGES.at(-1)[1] && deg <= BARREL_EDGES.at(-1)[2];
  const [m0, lo0, hi0] = BARREL_EDGES[i - 1], [m1, lo1, hi1] = BARREL_EDGES[i], f = (mph - m0) / (m1 - m0);
  return deg >= mix(lo0, lo1, f) && deg <= mix(hi0, hi1, f);
}
const BALL_TYPE_NAMES = { ground_ball: "Ground ball", line_drive: "Line drive", fly_ball: "Fly ball", popup: "Popup" };
function contactLabel(c) {
  const kind = BALL_TYPE_NAMES[TL.BallType.of(c.launch_deg)] ?? TL.BallType.of(c.launch_deg);
  const quality = barrel(c.exit_mph, c.launch_deg) ? "Barrel" : c.exit_mph >= HARD_HIT_MPH ? "Hard-hit" : "";
  return [quality, quality ? kind.toLowerCase() : kind].filter(Boolean).join(" ") +
    ` · ${c.exit_mph.toFixed(1)} mph · ${Math.round(c.launch_deg)}°`;
}

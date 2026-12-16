// SHEET-18 premise probe: the taps the page's own swingAt judges a line drive, found by scanning the touch area.
import { TL, IN, LEVELS, PLATE_W, POSE, pitch, swingAt, v } from "./kit.mjs";
const MARGIN = 0.5 * PLATE_W, STEP_X = 0.5 * IN, STEP_Y = 0.25 * IN;
let calls = 0;
function taps(key, p, ms, sc) {
  const L = LEVELS[key], half = PLATE_W / 2 + MARGIN, cols = [];
  const ld = (x, y) => { calls++; const c = swingAt(p, v(x, y, 0), p.flightMs + ms - POSE, { tap: sc[0], slide: sc[1] }, L).contact;
    return c.kind === "in_play" && TL.BallType.of(c.launch_deg) === TL.BallType.LINE_DRIVE; };
  for (let x = -half; x <= half + 1e-9; x += STEP_X) {
    let runs = 0, was = false, lo = null, hi = null;
    for (let y = L.zone[0] - MARGIN; y <= L.zone[1] + MARGIN + 1e-9; y += STEP_Y) {
      const on = ld(x, y); if (on && !was) runs++; if (on) { lo ??= y; hi = y; } was = on; }
    cols.push({ x, lo, hi, runs });
  }
  return cols;
}
const f = (m) => (m / IN).toFixed(2);
for (const key of Object.keys(LEVELS)) for (const [px, py] of [[0, 0], [-0.9, 0.9], [0.9, -0.9], [0, 1.3]]) for (const sc of [[1 / 3, 0.5], [1, 1], [0.1, 0.5]]) for (const ms of [0, -49, 75, 100]) {
  const p = pitch(key, px, py), c = p.crossing, t0 = performance.now(), n0 = calls, cols = taps(key, p, ms, sc), dt = performance.now() - t0;
  const on = cols.filter((k) => k.runs), near = cols.reduce((a, b) => (Math.abs(b.x - c.x) < Math.abs(a.x - c.x) ? b : a));
  console.log(key, `pitch ${px},${py} scales ${sc.map((s) => s.toFixed(2))} ${ms} ms:`, on.length ? `x ${f(on[0].x - c.x)}..${f(on.at(-1).x - c.x)}, at the ball's x ${near.runs ? f(near.lo - c.y) + ".." + f(near.hi - c.y) : "none"}, max runs ${Math.max(...cols.map((k) => k.runs))}` : "none", `${calls - n0} calls ${dt.toFixed(0)} ms`);
}

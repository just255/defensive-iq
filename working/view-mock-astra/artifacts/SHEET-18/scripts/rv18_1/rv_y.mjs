import { TL, IN, LEVELS, PLATE_W, POSE, pitch, swingAt, swing, v } from "file:///E:/dev/defensive-iq/working/view-mock-astra/artifacts/SHEET-18/scripts/kit.mjs";
const M = 0.5 * PLATE_W;
for (const [key, px, py] of [["mlb",0,0],["mlb",-.9,.9],["mlb",.9,-.9],["youth",-.9,.9],["youth",-.9,-.9],["mlb",0,1.3],["mlb",0,-1.3]]) {
  const L = LEVELS[key], p = pitch(key, px, py), c = p.crossing, half = PLATE_W/2 + M;
  let n = 0, tall = 0, steps = [], prev = null;
  for (let x = -half; x <= half; x += 0.25 * IN) {
    let lo = null, hi = null;
    for (let y = L.zone[0] - M; y <= L.zone[1] + M; y += 0.05 * IN) {
      const k = swingAt(p, v(x, y, 0), p.flightMs - POSE, { tap: 1/3, slide: .5 }, L).contact;
      if (k.kind === "in_play" && TL.BallType.of(k.launch_deg) === TL.BallType.LINE_DRIVE) { lo ??= y; hi = y; n++; }
    }
    if (lo !== null) { tall = Math.max(tall, (hi - lo) / IN); if (prev && (Math.abs(lo - prev[0]) > IN || Math.abs(hi - prev[1]) > IN)) steps.push(`x ${((x - c.x)/IN).toFixed(2)}: ${((prev[0]-c.y)/IN).toFixed(2)}..${((prev[1]-c.y)/IN).toFixed(2)} -> ${((lo-c.y)/IN).toFixed(2)}..${((hi-c.y)/IN).toFixed(2)}`); prev = [lo, hi]; }
  }
  console.log(key, `(${px}, ${py})`, `ball ${((c.y - L.zone[0])/IN).toFixed(2)} in above the zone bottom, zone ${((L.zone[1]-L.zone[0])/IN).toFixed(2)} in tall; on time: taps ${n}, tallest ${tall.toFixed(2)}`, steps.join(" | "));
}
const m = pitch("mlb", 0, 0);
for (const sc of [[1/3,.5],[1,1]]) { const c = swing("mlb", m, 0, 9, 120, sc); console.log("S4 9 in above 120 late", sc, c.kind, c.timing_miss); }

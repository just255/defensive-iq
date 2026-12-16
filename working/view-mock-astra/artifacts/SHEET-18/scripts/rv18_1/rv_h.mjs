import { TL, IN, LEVELS, PLATE_W, POSE, pitch, swingAt, v } from "file:///E:/dev/defensive-iq/working/view-mock-astra/artifacts/SHEET-18/scripts/kit.mjs";
const M = 0.5 * PLATE_W;
for (const [key, px, py, ms, sc] of [["mlb",0,0,0,[1/3,.5]],["mlb",0,0,0,[1,1]],["mlb",0,0,0,[1,.5]],["mlb",.9,-.9,-49,[1/3,.5]],["mlb",0,0,75,[1/3,.5]],["youth",-.9,.9,0,[1/3,.5]],["hs",0,0,0,[1/3,.5]],["mlb",0,-.97,0,[1/3,.5]]]) {
  const L = LEVELS[key], p = pitch(key, px, py), c = p.crossing, half = PLATE_W/2 + M, cols = [];
  for (let i = 0; i <= 68; i++) {
    const x = -half + i * half / 34; let lo = null, hi = null, n = 0, runs = 0, was = false;
    for (let y = L.zone[0] - M; y <= L.zone[1] + M; y += 0.02 * IN) {
      const k = swingAt(p, v(x, y, 0), p.flightMs + ms - POSE, { tap: sc[0], slide: sc[1] }, L).contact;
      const on = k.kind === "in_play" && TL.BallType.of(k.launch_deg) === TL.BallType.LINE_DRIVE;
      if (on) { lo ??= y; hi = y; n++; if (!was) runs++; } was = on;
    }
    cols.push({ x: (x - c.x) / IN, lo: (lo - c.y) / IN, hi: (hi - c.y) / IN, h: n ? (hi - lo) / IN : 0, runs });
  }
  const on = cols.filter(k => k.runs), h = on.map(k => k.h), first = cols.findIndex(k => k.runs), last = cols.findLastIndex(k => k.runs);
  console.log(key, px, py, ms, sc.map(s => s.toFixed(2)).join(), "tallest", Math.max(...h).toFixed(2), "shortest", Math.min(...h).toFixed(2), "columns", on.length, "gap-free", last - first + 1 === on.length, "max runs", Math.max(...cols.map(k => k.runs)));
  console.log("  ", on.filter((_, i) => i % 5 === 0 || i === on.length - 1).map(k => `${k.x.toFixed(1)}:${k.lo.toFixed(2)}..${k.hi.toFixed(2)}`).join("  "));
}

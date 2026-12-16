import { TL, RD, LV, L, zone, IN, F, type, mulberry32 } from "./homers.mjs";
const { Contact, Vec2, Field, PitchPath, Swing } = TL, mid = (zone.bottom + zone.top) / 2;
const run = (T, state, t, seed = 1) => T.PlayCount.simulate({ launch: state, t_contact: t, field: { baseFt: 90, wallFt: 400, tlSpots: true, fenceH: 3, backstopFt: 60 }, rng: mulberry32(seed) });
const swing = (dxIn, dyIn, ms, power = 50, y = mid) => { const p = PitchPath.make("R", PitchPath.kind_row("four-seam"), 94.2, 1, new Vec2(0, y)), c = Contact.at_plate(p);
  return Contact.resolve(p, { type, click_t: c.t + ms / 1000 - Swing.swing_time(type), aim: new Vec2(c.p.x + dxIn * IN, c.p.y + dyIn * IN), zone, tap_scale: 1 / 3, slide_scale: 1 }, { bats: "R", power }); };
const what = (T, r) => { if (!r.contact) return "miss"; if (r.kind !== "in_play") return r.kind; let h = 0; for (let i = 0; i < 6; i++) h += run(T, r.state, r.t_contact, i).ruling === "home_run"; return h === 6 ? "HR" : h ? "HR?" : run(T, r.state, r.t_contact).ruling === "caught" ? "caught" : "in park"; };
const wallH = TL.PlayCount ? 3 : 3;
for (const power of [50, 75, 99]) for (const ms of [0, -10, -20, -27, 20]) { console.log(`power ${power}, ${ms} ms (default 50% timing): tap in below the ball -> mph/deg/spray today|rounded wall`);
  console.log("  " + [0, -1, -2, -3, -4, -5, -6, -7, -8].map((dy) => { const r = swing(0, dy, ms, power); return r.contact ? `${dy}:${r.exit_mph.toFixed(0)}/${r.launch_deg.toFixed(0)}/${r.spray_deg.toFixed(0)} ${what(TL, r)}|${what(RD, r)}` : `${dy}:miss`; }).join("  ")); }
// Share of plausible good swings that leave: tap within 3 in, timing within 25 ms
for (const power of [50, 75, 99]) { const R = mulberry32(5); const t = { n: 0, a: 0, b: 0 }; for (let i = 0; i < 700; i++) { const r = swing((R() - .5) * 8, (R() - .5) * 10, (R() - .5) * 60, power, zone.bottom + R() * (zone.top - zone.bottom)); if (r.kind !== "in_play") continue; t.n++; if (r.launch_deg < 15) continue; t.a += run(TL, r.state, r.t_contact, i).ruling === "home_run"; t.b += run(RD, r.state, r.t_contact, i).ruling === "home_run"; }
 console.log(`power ${power}: of ${t.n} balls in play, HR today ${(100 * t.a / t.n).toFixed(1)}%, rounded wall ${(100 * t.b / t.n).toFixed(1)}%`); }

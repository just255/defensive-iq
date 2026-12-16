// Who gets to the ball, live page: node gaps.mjs <page>   (bb-q: "right to the fielders", 2026-12-16)
import { loadTL, argPage, mulberry32 } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics", "tl-play"], argPage());
const { Vec2, Vec3, Field, Launch, Units, Defense, Body } = TL, F = Units.M_TO_FT;
const kit = (mph, deg, spray) => { const st = Launch.launch_state(mph, deg, spray, { pitch_ms: 38, attack_deg: 9, descent_deg: -6, spin_in: 0 }, new Vec2(0, 0)); st.contact_at = new Vec3(0, .9, Field.FRONT_Z); return st; };
const MLB = { baseFt: 90, wallFt: 400, tlSpots: true, fenceH: 3, backstopFt: 60 };
const play = (b, seed) => TL.PlayCount.simulate({ launch: kit(...b), t_contact: .45, field: MLB, rng: mulberry32(seed) });
const N = 200, pc = (n, d) => (100 * n / d).toFixed(0).padStart(4) + "%";
const first = (p) => [typeof p.fielder === "number" ? Defense.POSITIONS[p.fielder] : p.fielder];
const p0 = play([95, 5, 0], 1); console.log("play keys:", Object.keys(p0).join(), "|", p0.ruling, p0.scoring, p0.out_how, first(p0));
console.log("\n1. Up the middle (launch deg, side at the mound): share the PITCHER fields or catches");
for (const deg of [-8, -3, 3, 5]) for (const mph of [60, 80, 95, 105]) { const out = [];
	for (const ft of [0, 2, 4, 6, 8]) { const spray = Math.atan2(ft, 56) * 180 / Math.PI; let n = 0; for (let i = 0; i < 60; i++) if (first(play([mph, deg, spray], i))[0] === "P") n++; out.push(ft + "ft" + pc(n, 60)); }
	console.log(String(deg).padStart(3), "deg", mph, "mph:", out.join("  ")); }
console.log("\n2. All directions -40..40, 85-107 mph: hit share and who got outs");
const R = mulberry32(3);
for (const [name, lo, hi] of [["ground -15..10", -15, 10], ["line 10..25", 10, 25], ["fly 25..45", 25, 45]]) { let hit = 0, hr = 0; const who = {};
	for (let i = 0; i < 1500; i++) { const p = play([85 + R() * 22, lo + R() * (hi - lo), -40 + R() * 80], 5000 + i);
		if (p.ruling === "home_run") hr++; const out = p.ruling === "caught" || p.out_how; if (!out) hit++; else { const w = first(p)[0]; who[w] = (who[w] ?? 0) + 1; } }
	console.log(name.padEnd(16), "not out", pc(hit, 1500), "(HR", pc(hr, 1500) + ")", "outs first touched by", JSON.stringify(who)); }

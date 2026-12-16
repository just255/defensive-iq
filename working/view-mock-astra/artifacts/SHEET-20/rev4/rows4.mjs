// SHEET-20 rev 4 rows. node rows4.mjs <page> in build-21/
import { loadTL, argPage, mulberry32 } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics", "tl-play"], argPage());
const { Vec2, Vec3, Field, Units, Launch, Defense, Body, PlayCount } = TL, F = Units.M_TO_FT;
const kit = (mph, deg, spray) => { const st = Launch.launch_state(mph, deg, spray, { pitch_ms: 38, attack_deg: 9, descent_deg: -6, spin_in: 0 }, new Vec2(0, 0)); st.contact_at = new Vec3(0, .9, Field.FRONT_Z); return st; };
const mean = (o = {}) => Defense.POSITIONS.map((p) => o[p] ?? o.rest ?? (Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : Body.REACT_IF_MEAN));
const L = { Youth: { baseFt: 70, wallFt: 225 }, "13U": { baseFt: 90, wallFt: 300 }, HS: { baseFt: 90, wallFt: 380 }, MLB: { baseFt: 90, wallFt: 400, tlSpots: true } };
const at = (p) => `${(Math.hypot(p.x, p.z) * F).toFixed(1)} ft @ ${(Math.atan2(p.x, -p.z) * 180 / Math.PI).toFixed(1)}`;
const go = (l, b, e, r) => PlayCount.simulate({ launch: kit(...b), t_contact: .45, field: { ...L[l], fenceH: 3, backstopFt: l === "Youth" ? 25 : 60 }, rng: mulberry32(1), reactions: mean(r), runner_error: e });
for (const [l, b, e, r] of [["MLB", [99.5, 24, 32], 0], ["HS", [99.5, 24, 32], 0], ["MLB", [99.5, 30, 32], 0], ["Youth", [60, 30, -40], 0], ["Youth", [30, -2, -44], 0], ["MLB", [92, 12, -20], 0], ["MLB", [100, 12, -5], 0], ["MLB", [100, 12, 5], 0],
	["Youth", [85, 12, -32], .8], ["MLB", [99.5, 24, 32], .8], ["MLB", [99.5, 24, 32], 0, { "2B": 3 }], ["MLB", [99.5, 24, 32], 0, { "2B": 15 }], ["MLB", [99.5, 24, 32], -40, { RF: 22, rest: 60 }], ["Youth", [50, -2, -15], 0, { "1B": 20, "2B": 20, "3B": 20, SS: 20, P: 20 }]]) {
	let p; try { p = go(l, b, e, r); } catch (x) { console.log(l, b.join("/"), "err", e, JSON.stringify(r ?? {}), "THREW", x.message); continue; }
	console.log(l, b.join("/"), "err", e, JSON.stringify(r ?? {}), p.ruling, p.scoring, "|", p.out_how, "| end", (p.t_end - .45).toFixed(2));
	for (const t of p.throws) { const who = p.sample(t.held_t).holder || "?", pos = (tt) => p.sample(tt).fielders.find((f) => f.position === who)?.pos, a = pos(t.held_t), s = pos(.45);
		console.log("  ", t.by, at(t.from), "->", t.to_base, t.to ? at(t.to) : "", "to", who, "held", (t.held_t - .45).toFixed(2), "from his spot", a && s ? (Math.hypot(a.x - s.x, a.z - s.z) * F).toFixed(1) : "-", "ft"); }
}
// every swing of a seeded sample with random reactions and runner errors: who throws where, and the results beside the base page
const R = mulberry32(7), tot = {}; let straight = 0, relayed = 0, unfinished = 0;
for (let i = 0; i < 3000; i++) { const l = ["Youth", "13U", "HS", "MLB"][i % 4], b = [40 + R() * 75, -15 + R() * 55, -44 + R() * 88];
	const p = PlayCount.simulate({ launch: kit(...b), t_contact: .45, field: { ...L[l], fenceH: 3, backstopFt: l === "Youth" ? 25 : 60 }, rng: mulberry32(1000 + i) });
	const k = p.ruling === "fielded" ? "fielded " + p.scoring + (p.out_how ? " (" + p.out_how + ")" : "") : p.ruling; tot[k] = (tot[k] ?? 0) + 1; if (p.ruling === "error") unfinished++;
	for (const t of p.throws) if (/F$/.test(t.by) || t.by === "LF") (t.to_base >= 0 ? straight++ : relayed++); }
console.log("3000 random:", JSON.stringify(tot)); console.log("outfield throws straight to a base", straight, "to the cutoff man", relayed, "errors", unfinished);

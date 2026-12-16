import { loadTL, argPage, mulberry32 } from "../tl-blocks.mjs";
import { readFileSync } from "node:fs";
const src = readFileSync("../build-19/find20.mjs", "utf8");
const PAGE = argPage();
const TL = loadTL(["tl-physics", "tl-play"], PAGE);
const { Vec2, Vec3, Field, Units, Launch, Defense, Body, PlayCount } = TL;
const F = Units.M_TO_FT;
const kit = (mph, deg, spray) => { const st = Launch.launch_state(mph, deg, spray, { pitch_ms: 38, attack_deg: 9, descent_deg: -6, spin_in: 0 }, new Vec2(0, 0)); st.contact_at = new Vec3(0, .9, Field.FRONT_Z); return st; };
const reactions = Defense.POSITIONS.map((p) => Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : Body.REACT_IF_MEAN);
const L = { Youth: { baseFt: 70, wallFt: 225 }, "13U": { baseFt: 90, wallFt: 300 }, HS: { baseFt: 90, wallFt: 380 }, MLB: { baseFt: 90, wallFt: 400, tlSpots: true } };
const at = (p) => `${(Math.hypot(p.x, p.z) * F).toFixed(0)}ft@${(Math.atan2(p.x, -p.z) * 180 / Math.PI).toFixed(0)}`;
const ERR = Number(process.argv[3]); const len = [], noThrow = [];
for (const [label, f] of Object.entries(L)) for (const mph of [45, 60, 75, 85, 92, 99.5, 108]) for (const deg of [-5, 2, 6, 12, 18, 24, 30, 38]) for (const spray of [-44, -32, -20, -8, 0, 8, 20, 32, 44]) {
	let p; try { p = PlayCount.simulate({ launch: kit(mph, deg, spray), t_contact: .45, field: { ...f, fenceH: 3, backstopFt: 60 }, rng: mulberry32(1), reactions, runner_error: ERR }); } catch (e) { console.log("THROWS", label, mph, deg, spray, e.message); continue; }
	if (p.ruling === "error") console.log("ERROR", label, mph, deg, spray, p.error);
	if (!Defense.is_outfielder(p.fielder)) continue;
	if (p.ruling === "caught") continue; if (p.throws.length === 0) { noThrow.push([label, mph, deg, spray, p.scoring]); continue; }
	const th = p.throws[0];
	if (th.to_base === -1) { const d = Math.hypot(th.to.x - th.from.x, th.to.z - th.from.z) * F; len.push([d, th.arrive_t - th.release_t, label, mph, deg, spray, p.scoring, p.throws.length, `${th.by} ${at(th.from)} -> ${at(th.to)}`]); }
	else console.log("DIRECT", label, mph, deg, spray, p.scoring, p.out_how, th.by, "to", th.to_base);
	if (p.throws.length > 1) console.log("RELAY", label, mph, deg, spray, p.scoring, p.out_how, p.throws.map((t) => `${t.by}->${t.to_base}`).join(" "));
}
len.sort((a, b) => a[0] - b[0]);
console.log("cutoff throws", len.length, "no throw", noThrow.length, JSON.stringify(noThrow.slice(0, 12)));
for (const q of [0, .05, .25, .5, .75, .95, 1]) { const r = len[Math.min(len.length - 1, Math.floor(q * len.length))]; console.log(q, r.map((v) => typeof v === "number" ? +v.toFixed(2) : v).join(" ")); }

import { loadTL, argPage, mulberry32 } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics", "tl-play"], argPage());
const { Vec2, Vec3, Field, Units, Launch, Defense, Body, PlayCount } = TL;
const F = Units.M_TO_FT;
const kit = (mph, deg, spray) => { const st = Launch.launch_state(mph, deg, spray, { pitch_ms: 38, attack_deg: 9, descent_deg: -6, spin_in: 0 }, new Vec2(0, 0)); st.contact_at = new Vec3(0, .9, Field.FRONT_Z); return st; };
const reactions = Defense.POSITIONS.map((p) => Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : Body.REACT_IF_MEAN);
const L = { Youth: { baseFt: 70, wallFt: 225 }, HS: { baseFt: 90, wallFt: 380 }, MLB: { baseFt: 90, wallFt: 400, tlSpots: true } };
const at = (p) => `${(Math.hypot(p.x, p.z) * F).toFixed(1)} ft @ ${(Math.atan2(p.x, -p.z) * 180 / Math.PI).toFixed(1)}`;
for (const [l, b, e] of [["MLB", [99.5, 24, 32], 0], ["HS", [99.5, 24, 32], 0], ["MLB", [99.5, 30, 32], 0], ["Youth", [60, 30, -40], 0], ["MLB", [92, 12, -20], 0], ["MLB", [100, 12, -5], 0], ["MLB", [100, 12, 5], 0], ["Youth", [85, 12, -32], .8], ["Youth", [85, 12, -32], 0]]) {
	const p = PlayCount.simulate({ launch: kit(...b), t_contact: .45, field: { ...L[l], fenceH: 3, backstopFt: l === "Youth" ? 25 : 60 }, rng: mulberry32(1), reactions, runner_error: e });
	console.log(l, b.join("/"), "err", e, p.scoring, p.out_how, "end", (p.t_end - .45).toFixed(2));
	for (const t of p.throws) { const r = p.sample(t.held_t).holder; const who = r || "?"; const pos = (tt) => p.sample(tt).fielders.find((f) => f.position === who)?.pos; console.log("  ", t.by, at(t.from), "->", t.to_base, at(t.to), "to", who, "flight", (t.arrive_t - t.release_t).toFixed(3), "held-arrive", (t.held_t - t.arrive_t).toFixed(4), "from his spot", pos(.45) && (Math.hypot(t.to.x - pos(.45).x, t.to.z - pos(.45).z) * F).toFixed(1) + " ft", "gap", pos(t.held_t) && Math.hypot(t.to.x - pos(t.held_t).x, t.to.z - pos(t.held_t).z).toFixed(5) + " m"); }
}

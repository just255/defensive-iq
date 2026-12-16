import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { argPage, checker, loadTL, mulberry32, pageDecl, pageLevels } from "../tl-blocks.mjs";
const TL_ROOT = "E:/dev/tin-league/";

// The ports' sources are the page's own classic script blocks, `<script id="tl-physics">` and `<script id="tl-play">`
// in index.html, read by tl-blocks.mjs (the one place the ports' sources are read), so the checks test the code the
// page runs.
const PAGE = argPage();
const TL = loadTL(["tl-physics", "tl-play"], PAGE);
if (!TL || !TL.PlayCount) {
	throw new Error("tl-play.js did not add TL.PlayCount");
}
const { Vec2, Vec3, Field, Units, Launch, Flight, Air, Ball, Body, Defense, Read, Play, Bat, PlayCount, BallType } = TL;
const M_TO_FT = Units.M_TO_FT;

const { check, passed, failures } = checker();
const KIT = { pitch_ms: 38.0, attack_deg: 9.0, descent_deg: -6.0, spin_in: 0.0, off_y: 0.0, contact_y_m: 0.9 };
const T_CONTACT = 0.45;
const SHEET_FOUL_LINE_DEG = 45.0; // play_kit.gd:35

// The launch state of a ball struck at `mph`, `deg` up, `spray` deg (play_kit.gd:48-53).
function kitLaunch(mph, deg, spray) {
	const outcome = { pitch_ms: KIT.pitch_ms, attack_deg: KIT.attack_deg, descent_deg: KIT.descent_deg,
		spin_in: KIT.spin_in };
	const state = Launch.launch_state(mph, deg, spray, outcome, new Vec2(0.0, KIT.off_y));
	state.contact_at = new Vec3(0.0, KIT.contact_y_m, Field.FRONT_Z);
	return state;
}
function meanReactions() {
	return Defense.POSITIONS.map((p) => (Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : Body.REACT_IF_MEAN));
}
const PAGE_BACKSTOP_FT = Object.fromEntries(Object.values(pageLevels(PAGE)).map((l) => [l.label, l.backstopFt]));
const LEVELS = [
	["Youth", { baseFt: 70.0, wallFt: 225.0, fenceH: 3.0 }],
	["13U", { baseFt: 90.0, wallFt: 300.0, fenceH: 3.0 }],
	["HS", { baseFt: 90.0, wallFt: 380.0, fenceH: 3.0 }],
	["MLB", { baseFt: 90.0, wallFt: 400.0, fenceH: 3.0, tlSpots: true }],
].map(([label, field]) => [label, { ...field, backstopFt: PAGE_BACKSTOP_FT[label] }]);
for (const [label, field] of LEVELS) for (const mph of [85, 92, 99.5]) for (const deg of [12, 18, 24, 30]) for (const spray of [-40, -20, 20, 32, 40]) {
	const p = PlayCount.simulate({ launch: kitLaunch(mph, deg, spray), t_contact: T_CONTACT, field, rng: mulberry32(1), reactions: meanReactions(), runner_error: 0.0 });
	if (!p.hit || p.ruling === "home_run") continue;
	const seq = []; for (let t = T_CONTACT; t <= p.t_end + .02; t += 1 / 60) { const s = p.sample(t); const w = s.phase === "held" || (s.phase === "over" && s.holder) ? s.holder : s.phase; if (seq.at(-1) !== w) seq.push(w); }
	console.log([label, mph, deg, spray, p.scoring, (p.t_end - T_CONTACT).toFixed(2), seq.join(">")].join(" "));
}

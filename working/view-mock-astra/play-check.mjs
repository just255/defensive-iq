// Checks the JavaScript port in tl-play.js (sub-sheet 5b): Tin League's play layer.
// Run: node play-check.mjs   (exit 0 on PASS, 1 on any failure; last line PLAY: PASS n / PLAY: FAIL ...)
//
// DATA   the park and defense data tl-play.js embeds equal TL's data/park.json and data/defense.json.
// TL     TL's own bases-empty play cases from E:/dev/tin-league/tests/play/, run on TL's park and 90 ft bases, with the
//        cases' own rows, oracles and tolerances (each cites its source). Godot's seeded RandomNumberGenerator cannot
//        be reproduced in JS, so the seeded cases use mulberry32 with TL's seeds: they check the same properties
//        (one seed twice is identical, two seeds differ, the draw order and the class of each draw), not Godot's
//        numbers.
// COUNT the Count's rounded park, seven batted balls with its mean reactions, and SHEET-20's cutoff plays.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { argPage, checker, DEFAULT_PAGE, loadPage, loadTL, mulberry32, pageDecl, tinLeagueSettings } from "./tl-blocks.mjs";

const TL_ROOT = "E:/dev/tin-league/";

// The ports' sources are the page's own classic script blocks, `<script id="tl-physics">` and `<script id="tl-play">`
// in index.html, read by tl-blocks.mjs (the one place the ports' sources are read), so the checks test the code the
// page runs.
const PAGE = argPage();
const TL = loadTL(["tl-physics", "tl-play"], PAGE);
if (!TL || !TL.PlayCount) {
	throw new Error("tl-play.js did not add TL.PlayCount");
}
// The recorded plays were made with Tin League's flight, spin and reactions; the Count's own are real-check.mjs's.
tinLeagueSettings(TL);
const { Vec2, Vec3, Field, Units, Launch, Flight, Air, Ball, Body, Defense, FieldClamp, Read, Choice, Throw, Covers,
	Play, Bat, PlayCount, Regulation, BallType, Bases, Runners, PlayResolve } = TL;
const M_TO_FT = Units.M_TO_FT;
const PARK = PlayCount.COUNT_PARK;

const { check, row: checkRow, passed, failures } = checker();

// ---------------------------------------------------------------------------------------------------------------
// ---- tests/play/play_kit.gd, the parts the ported cases use ----
// The sheet's pitch, swing and contact (play_kit.gd:21-26) and the contact time (play_kit.gd:30).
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

// Every fielder's reaction at Tin's mean, in position order (play_kit.gd:100-104). The infield's is the value the recorded
// plays were made with, not the Count's own.
const RECORDED_REACT_IF_S = 0.25;
function meanReactions(overrides = {}) {
	return Defense.POSITIONS.map((p) =>
		overrides[p] ?? (Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : RECORDED_REACT_IF_S));
}

function countReactions(overrides = {}) {
	return Defense.POSITIONS.map((p) => overrides[p] ?? ((Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : Body.REACT_IF_MEAN)
		+ (Body.SET_PENALTY[p] ?? 0)));
}

// The ball's path alone (play_kit.gd:76-77).
function pathOf(state) {
	return Ball.fly(Ball.start(state.contact_at, state.velocity, state.spin), Air.still());
}

// The first event along `path` whose kind is one of `kinds` (play_kit.gd:169-174), or null.
function firstEvent(path, kinds) {
	for (let i = 0; i < path.length; i++) {
		for (const e of path[i].events) {
			if (kinds.includes(e.kind)) {
				return { i: i, pos: e.pos, kind: e.kind, fair: e.fair };
			}
		}
	}
	return null;
}

// How far `p` lies past a foul line along the ground, m, + on the foul side (play_kit.gd:64-72).
function pastLine(p, side) {
	const a = SHEET_FOUL_LINE_DEG * Math.PI / 180.0;
	return side * Math.cos(a) * p.x + Math.sin(a) * p.z;
}

// The case's sample index of a ball result (play_kit.gd:234-235).
function sampleOf(result) {
	return Math.round((result.t - T_CONTACT) / Flight.STEP);
}

// A play on TL's park and TL's spots (Play.make, as play_kit.gd:134-138 builds it): `bases` (none) and `outs`, a right-handed
// batter (`speeds` overrides ratings), the league-average nine; `reactions` [] draws them from `rng`.
function tlPlay(row, { reactions = meanReactions(), rng = null, runnerError = null, speeds = {}, bases, outs } = {}) {
	const situation = PlayCount.situation(bases, outs);
	Object.assign(situation.speeds, speeds);
	const state = kitLaunch(row[0], row[1], row[2]);
	return Play.make(state, T_CONTACT, situation, PlayCount.defense(), rng === null ? PlayCount.Rng(mulberry32(1)) : rng,
		reactions, runnerError, undefined, bases ? Array(3).fill(meanReactions()[Defense.POSITIONS.indexOf("1B")]) : []);
}

// The play stepped to its end, with each new throw recorded (bases_play_cases.gd:186-201, 264-273).
function traced(play) {
	const throws = [];
	while (!play.play_over && play.i < Play.LIMIT_STEPS) {
		play.step();
		if (play.throw !== null && !throws.includes(play.throw)) {
			throws.push(play.throw);
		}
	}
	const result = play.run();
	return { play, throws, result, events: result.kind === "in_play" ? result.play.events : [],
		scoring: result.kind === "in_play" ? result.play.scoring : "" };
}

function show(r) {
	return `${r.ruling} by ${r.fielder || "-"} at ${(r.t - T_CONTACT).toFixed(3)} s, dive ${r.dive}, ready ` +
		`${(r.ready_t - T_CONTACT).toFixed(3)} s, fair ${r.fair}`;
}

function nearlyEqual(a, b, tol) {
	return Math.abs(a - b) <= tol;
}

// ---------------------------------------------------------------------------------------------------------------
// DATA
function deepEqual(a, b) {
	return JSON.stringify(a) === JSON.stringify(b);
}

function dataChecks() {
	const park = JSON.parse(readFileSync(TL_ROOT + "data/park.json", "utf8"));
	const defense = JSON.parse(readFileSync(TL_ROOT + "data/defense.json", "utf8"));
	const embedded = PlayCount.DATA.park;
	for (const key of Object.keys(embedded)) {
		check(`DATA park.json "${key}" equals tl-play.js's copy`, deepEqual(embedded[key], park[key]));
	}
	const fence = TL.Park.FENCE.map((p) => [p.x, p.y]);
	check("DATA park.json \"wall\" equals TL.Park.FENCE (tl-physics.js)", deepEqual(fence, park.wall),
		`${fence.length} points`);
	check("DATA park.json \"wall_h\" equals TL.Park.FENCE_H", TL.Park.FENCE_H === park.wall_h, `${TL.Park.FENCE_H}`);
	const homeAndWall = [[0.0, 0.0]].concat(park.wall);
	check("DATA park.json \"warning_track\" is home plus the wall (tl-play.js builds it so)",
		deepEqual(park.warning_track, homeAndWall));
	check("DATA park.json \"fair_grass\" is home plus the wall (tl-play.js builds it so)",
		deepEqual(park.fair_grass, homeAndWall));
	check("DATA defense.json \"spots\" equals tl-play.js's Defense.SPOTS", deepEqual(PlayCount.DATA.defense, defense.spots));
	const omitted = Object.keys(park).filter((k) => !(k in embedded) && !["wall", "wall_h", "warning_track",
		"fair_grass"].includes(k));
	check("DATA every park.json key is embedded or built from TL.Park", omitted.length === 0, omitted.join(", "));
	// defense_cases.gd:69: P at the release point's distance; C 2.5 ft behind the plate (defense.gd:22-23).
	const spots = Defense.place(PlayCount.situation());
	check("DATA P stands at TL's release distance (defense_cases.gd:69)",
		spots.P.x === 0.0 && spots.P.y === 0.0 && spots.P.z === Field.RELEASE_Z, `z ${spots.P.z.toFixed(6)} m`);
}

// ---------------------------------------------------------------------------------------------------------------
// TL CASES (tests/play/), TL's park and 90 ft bases.

// read_cases.gd:42-61, rows [exit mph, launch deg, spray deg].
const FLY_CENTER = [90.0, 30.0, 0.0];
const LINER_2M = [85.0, 10.0, -14.5];
const LINER_6M = [85.0, 10.0, -9.5];
const LINER_12M = [85.0, 10.0, -2.0];
const LOOPER = [60.0, 18.0, -24.0];
const GROUNDER_3B = [85.0, -3.0, -26.5];
const GROUNDER_SS = [85.0, -3.0, -23.5];
const SHEET_GETUP_S = 1.0; // read_cases.gd:24

function readCases() {
	const ball = (row, reactions) => tlPlay(row, { reactions }).run_ball();
	const fly = ball(FLY_CENTER);
	check("TL read_cases _fly_center: a routine fly to center is a standing catch by CF",
		fly.ruling === Play.CAUGHT && fly.fielder === "CF" && !fly.dive, show(fly));
	// read_cases.gd:216-220 K2, is_zero_approx.
	check("TL read_cases _standing_ready K2: a standing catch has no get-up (ready_t == t)",
		!fly.dive && nearlyEqual(fly.ready_t - fly.t, 0.0, 1e-5), `ready - t ${(fly.ready_t - fly.t).toFixed(6)} s`);
	const near = ball(LINER_2M);
	check("TL read_cases _liners: LINER_2M is SS's standing catch",
		near.ruling === Play.CAUGHT && near.fielder === "SS" && !near.dive, show(near));
	const far = ball(LINER_12M);
	check("TL read_cases _liners: LINER_12M is NOT caught", far.ruling !== Play.CAUGHT && far.ruling !== Play.ERROR,
		show(far));
	// read_cases.gd:205-211 _dive, is_equal_approx on the get-up.
	const dive = ball(LINER_6M);
	check("TL read_cases _dive: LINER_6M is SS's dive catch, ready 1.0 s later",
		dive.ruling === Play.CAUGHT && dive.fielder === "SS" && dive.dive
			&& nearlyEqual(dive.ready_t - dive.t, SHEET_GETUP_S, 1e-5), show(dive));
	// read_cases.gd:238-247 _standing_beats_dive.
	const o = options(LOOPER);
	const loop = ball(LOOPER);
	check("TL read_cases _standing_beats_dive r1-14: 3B's dive loses to SS's LATER standing catch",
		o["3B"].standing < 0 && o["3B"].dive >= 0 && o.SS.standing > o["3B"].dive && loop.ruling === Play.CAUGHT
			&& loop.fielder === "SS" && !loop.dive,
		`3B dive ${(o["3B"].dive * Flight.STEP).toFixed(3)} s, SS standing ${(o.SS.standing * Flight.STEP).toFixed(3)} s; ${show(loop)}`);
	// read_cases.gd:250-264 _two_candidates.
	const got = [];
	for (const row of [GROUNDER_3B, GROUNDER_SS]) {
		const op = options(row);
		const want = op["3B"].pickup < op.SS.pickup ? "3B" : "SS";
		const r = ball(row);
		got.push(r.fielder);
		check(`TL read_cases _two_candidates: the grounder at ${row[2]} deg goes to the earlier pickup, ${want}`,
			r.ruling === Play.FIELDED && r.fielder === want,
			`3B ${(op["3B"].pickup * Flight.STEP).toFixed(3)} s, SS ${(op.SS.pickup * Flight.STEP).toFixed(3)} s; ${show(r)}`);
	}
	check("TL read_cases _two_candidates: the two grounders do NOT go to the same man",
		got[0] !== got[1] && got.every((f) => f === "3B" || f === "SS"), got.join(", then "));
}

// Each fielder's options for `row` at TL's spots and mean reactions (read_cases.gd:225-235).
function options(row) {
	const path = pathOf(kitLaunch(row[0], row[1], row[2]));
	const spots = Defense.place(PlayCount.situation());
	const reactions = meanReactions();
	const out = {};
	Defense.POSITIONS.forEach((position, k) => {
		out[position] = Read.options(path, spots[position], Body.top_speed(50), reactions[k], Play.LIMIT_STEPS);
	});
	return out;
}

// play_cases.gd:17-35.
const SEED_A = 20261012;
const SEED_B = 7;
const SHEET_UNDECIDED_S = 30.0;
const NEVER_S = 60.0;
const REACT_SEEDS = 200;
const REACT_MEAN_TOL_S = 0.03;
const SHEET_REACT_IF_MEAN = 0.35;
const SHEET_REACT_IF_SD = 0.08;
const REACT_SD_TOL_S = 0.02;
// What the pitcher and the catcher add to their reaction, s (Tin's fielding.gd:203), typed once here.
const SHEET_SET_S = { P: 0.38, C: 0.32 };
const setOf = (k) => SHEET_SET_S[Defense.POSITIONS[k]] ?? 0.0;

function playCases() {
	// play_cases.gd:67-68: GROUNDER_3B, reactions drawn from a seeded generator.
	const seeded = (seed) => tlPlay(GROUNDER_3B, { reactions: [], rng: PlayCount.Rng(mulberry32(seed)) });
	const reactionsOf = (play) => play.fielders.map((f) => f.reaction);
	const a = seeded(SEED_A);
	const aAgain = seeded(SEED_A);
	const b = seeded(SEED_B);
	const ra = a.run_ball();
	const raAgain = aAgain.run_ball();
	b.run_ball();
	check("TL play_cases _determinism: one seed twice gives identical reactions and an identical ball result",
		deepEqual(reactionsOf(a), reactionsOf(aAgain)) && deepEqual(ra, raAgain), `${ra.fielder} / ${ra.t}`);
	check("TL play_cases _determinism: two seeds give different reactions", !deepEqual(reactionsOf(a), reactionsOf(b)));
	// play_cases.gd:90-101 _guard.
	const stuck = tlPlay(GROUNDER_3B, { reactions: Defense.POSITIONS.map(() => NEVER_S) }).run_ball();
	const normal = tlPlay(GROUNDER_3B).run_ball();
	check("TL play_cases _guard: a fair ball nobody reaches is an \"error\" 30 s after contact, not before or after",
		stuck.ruling === Play.ERROR && "error" in stuck
			&& Math.abs(stuck.t - T_CONTACT - SHEET_UNDECIDED_S) < Flight.STEP / 2.0,
		`${stuck.ruling} at ${(stuck.t - T_CONTACT).toFixed(4)} s: ${stuck.error}`);
	check("TL play_cases _guard: the same ball with the fielders reacting is NOT an error",
		normal.ruling === Play.FIELDED, `${normal.ruling} by ${normal.fielder}`);
	// play_cases.gd:220-277 G4, K4(c), L3: seeds 1-200 (mulberry32, see the header).
	const rows = [];
	for (let s = 1; s <= REACT_SEEDS; s++) {
		rows.push(reactionsOf(seeded(s)));
	}
	const outfield = [];
	const others = [];
	for (const row of rows) {
		row.forEach((v, k) => (Defense.is_outfielder(Defense.POSITIONS[k]) ? outfield : others).push(v - setOf(k)));
	}
	const mean = (v) => v.reduce((t, x) => t + x, 0.0) / v.length;
	const sd = (v) => Math.sqrt(v.reduce((t, x) => t + (x - mean(v)) ** 2, 0.0) / v.length);
	check(`TL play_cases G4: an outfielder's reaction has the outfield's mean (${mean(outfield).toFixed(5)} s)`,
		Math.abs(mean(outfield) - Body.REACT_OF_MEAN) <= REACT_MEAN_TOL_S, `REACT_OF_MEAN ${Body.REACT_OF_MEAN}`);
	check(`TL play_cases G4: everyone else's, less his set time, is the infield's mean (${mean(others).toFixed(5)} s)`,
		Math.abs(mean(others) - SHEET_REACT_IF_MEAN) <= REACT_MEAN_TOL_S, `sheet ${SHEET_REACT_IF_MEAN}`);
	check(`TL play_cases K4(c): the outfield's SD (${sd(outfield).toFixed(5)} s)`,
		Math.abs(sd(outfield) - Body.REACT_OF_SD) <= REACT_SD_TOL_S, `REACT_OF_SD ${Body.REACT_OF_SD}`);
	check(`TL play_cases K4(c): the infield's SD (${sd(others).toFixed(5)} s)`,
		Math.abs(sd(others) - SHEET_REACT_IF_SD) <= REACT_SD_TOL_S, `sheet ${SHEET_REACT_IF_SD}`);
	const walk = (seed, reverse) => {
		const rng = PlayCount.Rng(mulberry32(seed));
		const order = Defense.POSITIONS.map((_, k) => k);
		if (reverse) {
			order.reverse();
		}
		const out = [];
		for (const k of order) {
			out[k] = Body.reaction(Defense.is_outfielder(Defense.POSITIONS[k]), rng) + setOf(k);
		}
		return out;
	};
	let matched = 0;
	let differed = 0;
	rows.forEach((row, n) => {
		matched += deepEqual(row, walk(n + 1, false)) ? 1 : 0;
		differed += deepEqual(row, walk(n + 1, true)) ? 0 : 1;
	});
	check("TL play_cases L3: reactions are drawn in make, in position order (1-9)", matched === rows.length,
		`${matched} of ${rows.length} seeds match`);
	check("TL play_cases L3: they are NOT drawn RF first", differed === rows.length,
		`${differed} of ${rows.length} seeds differ`);
}

// ruling_cases.gd:23-36, 78-90: the seven `_case` rows. The landing's "foul_clear" keeps "past a line" and "inside
// the closed field" and drops the 10 ft edge clearance (it reads ParkCases.sheet_field_m, not ported).
const RULING_ROWS = [
	["FAIR BALL lands foul beyond first base: foul", [95.0, 8.0, 49.0], Play.FOUL, false, "foul_beyond"],
	["FAIR BALL lands fair beyond third base: fair (fielded)", [95.0, 8.0, -38.0], Play.FIELDED, true, "fair_beyond"],
	["FAIR TERRITORY lands on the third-base line, beyond the base: fair (fielded)", [95.0, 8.0, -41.934664],
		Play.FIELDED, true, "on_line"],
	["FAIR BALL Comment: lands fair in front of first, rolls foul before the base: foul", [60.0, -10.0, 46.5],
		Play.FOUL, false, "fair_short"],
	["FOUL BALL / CATCH a foul pop past first base is caught: an out", [50.0, 50.0, 46.0], Play.CAUGHT, false,
		"foul_clear"],
	["5.05(a)(5) over the fence in flight: a home run", [110.0, 28.0, 0.0], Play.HOME_RUN, true, "any"],
	["5.06(b)(4)(F) fair, then bounces over the wall: a ground-rule double", [100.0, 28.0, -12.0],
		Play.GROUND_RULE_DOUBLE, true, "fair_beyond"],
];
const SHEET_BASE_FT = 90.0; // play_kit.gd:34

function rulingCases() {
	const baseM = SHEET_BASE_FT / M_TO_FT;
	for (const [name, row, ruling, fair, landing] of RULING_ROWS) {
		const state = kitLaunch(row[0], row[1], row[2]);
		const land = firstEvent(pathOf(state), [Ball.LANDED]);
		let ok = landing === "any";
		let where = "never lands";
		if (land !== null) {
			const p = land.pos;
			const past = Math.max(pastLine(p, 1.0), pastLine(p, -1.0));
			const a = SHEET_FOUL_LINE_DEG * Math.PI / 180.0;
			const along = Math.abs(p.x) * Math.sin(a) - p.z * Math.cos(a); // ruling_cases.gd:236
			where = `lands ${(Field.ground_distance(p) * M_TO_FT).toFixed(1)} ft at ${Field.bearing_of(p).toFixed(1)} deg, ` +
				`${past.toFixed(4)} m past a line, ${along.toFixed(2)} m along`;
			if (landing === "foul_beyond") {
				ok = past > Bat.BALL_R && along > baseM;
			} else if (landing === "fair_beyond") {
				ok = past < 0.0 && along > baseM;
			} else if (landing === "on_line") {
				ok = past > 0.0 && past <= Bat.BALL_R && along > baseM;
			} else if (landing === "fair_short") {
				ok = past < 0.0 && along < baseM;
			} else if (landing === "foul_clear") {
				ok = past > Bat.BALL_R && PlayCount.TL_PARK.in_field(new Vec2(p.x, p.z), false);
			}
		}
		const r = tlPlay(row).run_ball();
		check(`TL ruling_cases ${name}`, ok && r.ruling === ruling && r.fair === fair, `${where} -> ${show(r)}`);
	}
}

// bases_play_cases.gd:41-55, 91, 422-423, 574-604: PL-63 and PL-IS, runner_error 0.
const SHEET_HOW_BASE = "base";
const SHEET_IS_SPEED = 90;
const SC_IS = [30.0, -2.0, -44.0]; // PR1's hit: P pickup at sample 277 (bases_play_cases.gd:91)

function basesPlayCases() {
	const guarded = (c) => c.play.i >= Play.LIMIT_STEPS;
	const outsOf = (c, who) => c.events.filter((e) => e.kind === "out" && e.who === who);
	const pl63 = traced(tlPlay(GROUNDER_SS, { runnerError: 0.0 }));
	check("TL bases_play_cases PL-63 the play is in play and ends short of the 30 s guard (J2's checks not ported)",
		pl63.result.kind === "in_play" && !guarded(pl63), `${pl63.play.i} steps`);
	const out = outsOf(pl63, "batter");
	const ssThrow = pl63.throws.find((th) => th.by === "SS" && th.to_base === 1);
	check("TL bases_play_cases PL-63 a grounder to short: the batter is out at first (base, force, 0), scored out, " +
		"the SS throws to first",
		out.length === 1 && out[0].how === SHEET_HOW_BASE && out[0].force === true && out[0].base === 0
			&& pl63.scoring === "out" && ssThrow !== undefined,
		`scoring ${pl63.scoring}; throws ${JSON.stringify(pl63.throws.map((th) => [th.by, th.to_base]))}`);

	const isPlay = tlPlay(SC_IS, { runnerError: 0.0, speeds: { batter: SHEET_IS_SPEED } });
	// The re-check of SC-IS's criteria (bases_play_cases.gd:422-423, 463-530): the primary is P/C/3B picking it up at
	// sample >= 276, the ball 30-90 ft from home, 0-10 ft inside the third-base line, and J5a rules it fielded.
	const prim = isPlay._primary;
	const position = prim === null ? "none" : Defense.POSITIONS[prim.fielder];
	const point = prim === null ? null : Read.ball_at(isPlay.path, prim.i).pos;
	const fromHomeFt = point === null ? -1 : Field.ground_distance(point.sub(Field.base_pos(0))) * M_TO_FT;
	const past3bFt = point === null ? 99 : pastLine(point, -1.0) * M_TO_FT;
	const j5a = tlPlay(SC_IS, { runnerError: 0.0, speeds: { batter: SHEET_IS_SPEED } }).run_ball();
	check("TL bases_play_cases PL-IS the ball still meets SC-IS's criteria (PR1: P pickup at sample 277)",
		prim !== null && ["P", "C", "3B"].includes(position) && prim.kind === Read.PICKUP && prim.i >= 276
			&& prim.i <= Play.LIMIT_STEPS && fromHomeFt >= 30.0 && fromHomeFt <= 90.0 && past3bFt >= -10.0
			&& past3bFt <= 0.0 && j5a.ruling === Play.FIELDED,
		`${position} ${prim && prim.kind} at sample ${prim && prim.i}; ${fromHomeFt.toFixed(2)} ft from home; ` +
			`${past3bFt.toFixed(2)} ft past the 3B line; J5a ${j5a.ruling}`);
	const is = traced(isPlay);
	const safe = is.events.find((e) => e.kind === "safe" && e.who === "batter");
	check("TL bases_play_cases PL-IS the play is in play and ends short of the 30 s guard",
		is.result.kind === "in_play" && !guarded(is), `${is.play.i} steps`);
	check("TL bases_play_cases PL-IS a slow roller near the third-base line, a speed-90 batter: safe at first, a single",
		outsOf(is, "batter").length === 0 && safe !== undefined && safe.base === 1 && is.scoring === "single",
		`scoring ${is.scoring}; events ${JSON.stringify(is.events.map((e) => [e.kind, e.who, e.base]))}`);
	// Not a TL case: the batter's speed reaches his run. TL's PL-IS pins only the speed-90 batter, and a speed-50
	// batter is safe on this ball too in the port, so the case alone cannot tell whether the rating is read.
	const avg = traced(tlPlay(SC_IS, { runnerError: 0.0 }));
	const avgSafe = avg.events.find((e) => e.kind === "safe" && e.who === "batter");
	check("PORT PL-IS's ball: the speed-90 batter is safe at first sooner than a speed-50 batter",
		safe !== undefined && avgSafe !== undefined && safe.t < avgSafe.t,
		`speed 90 safe at ${safe && safe.t.toFixed(3)} s, speed 50 ${avg.scoring} ` +
			`${avgSafe ? "safe at " + avgSafe.t.toFixed(3) + " s" : "not safe"}`);
}

// ---------------------------------------------------------------------------------------------------------------
// [name, exit mph, launch deg, spray deg]; spray + toward right field, the batter right-handed (pulled = -).
const DEEP_FLY = "deep fly";
const BALLS = [
	["popup", 75.0, 60.0, 5.0],
	["high fly to center", 95.0, 32.0, 0.0],
	["liner up the middle", 100.0, 12.0, 0.0],
	["grounder to short", 90.0, -8.0, -20.0],
	["slow roller", 50.0, -10.0, -27.0],
	[DEEP_FLY, 112.0, 28.0, 0.0],
	["pulled foul", 95.0, 25.0, -55.0],
];

// SHEET-20 T5, with the current fielders' reactions, in BALLS order.
// [ruling, primary fielder, out words, out events, t_ball]
const levelOut = (how, force, t) => ({ kind: "out", who: "batter", base: 0, how, force, t });
const LEVEL_BASELINE = [
		["caught", "SS", "caught", [levelOut("caught", false, 5.716666666666667)], 5.716666666666667],
		["caught", "CF", "caught", [levelOut("caught", false, 4.775)], 4.775],
		["fielded", "CF", "", [], 3.216666666666667],
		["fielded", "SS", "thrown out at first", [levelOut("base", true, 4.1499999999999995)], 2.3666666666666667],
		["fielded", "3B", "", [], 2.8666666666666667],
		["home_run", "", "", [], 4.866666666666667],
		["foul", "", "", [], 4.125],
];

// Use the page's simulation and keep its Play to inspect state the view does not expose.
function levelPlay(launch, { reactions = meanReactions(), runnerError = 0.0, onContact, onChoice, onRelease } = {}) {
	const make = Play.make;
	let play;
	Play.make = (...args) => {
		play = make(...args);
		onContact?.(play);
		if (onChoice) {
			const choose = play._choose;
			play._choose = function () {
				const onBase = this.runners[0].on_base;
				choose.call(this);
				onChoice(this.holder, onBase, this.decision);
			};
		}
		if (onRelease) {
			const release = play._release;
			play._release = function () {
				release.call(this);
				onRelease(this);
			};
		}
		return play;
	};
	try {
		const result = PlayCount.simulate({ launch, t_contact: T_CONTACT, rng: mulberry32(1),
			reactions, runner_error: runnerError });
		return { result, play };
	} finally {
		Play.make = make;
	}
}

function finished(play) {
	return play.play_over && play.i < Play.LIMIT_STEPS && play.throw === null
		&& (play.holder !== "" || ["foul", "home_run", "ground_rule_double"].includes(play.ruling));
}

const RIGHT_WALL_DOUBLE = [99.5, 30, 32];

function wallChecks() {
	const depths = [[-45, 329.1], [-30, 364.6], [-22.5, 379.2], [-15, 390.5], [-7.5, 397.6], [0, 400.0],
		[7.5, 397.8], [15, 391.2], [22.5, 380.7], [30, 367.1], [45, 334.2]];
	for (const [b, ft] of depths) {
		const got = PARK.solve(b) * M_TO_FT;
		check(`W1 MLB radius at ${b} degrees`, nearlyEqual(got, ft, 0.06), `${got.toFixed(3)} ft, expected ${ft} ft`);
	}
	check("W1 MLB foul side", PARK.solve(-45.1) === -1 && PARK.solve(45.1) === -1
		&& PARK.radius_at(-45.1) === PARK.solve(-45) && PARK.radius_at(45.1) === PARK.solve(45),
		`solve ${PARK.solve(-45.1)} / ${PARK.solve(45.1)}`);
	for (const [ball, ruling, scoring, fielder, event] of [
		[[99.5, 30, -32], Play.HOME_RUN, "home_run", "", Ball.OVER_FENCE],
		[[103, 30, 32], Play.HOME_RUN, "home_run", "", Ball.OVER_FENCE],
		[RIGHT_WALL_DOUBLE, Play.FIELDED, "double", "RF", Ball.WALL],
		[[99.5, 30, 0], Play.CAUGHT, "out", "CF"],
		[BALLS.find(([name]) => name === DEEP_FLY).slice(1), Play.HOME_RUN, "home_run", "", Ball.OVER_FENCE],
	]) {
		const { play, result } = levelPlay(kitLaunch(...ball), { reactions: countReactions() });
		const touch = event ? firstEvent(play.path, [Ball.WALL, Ball.OVER_FENCE]) : null;
		check(`W2 MLB ${ball.join(" / ")}`, result.ruling === ruling && result.scoring === scoring
			&& result.fielder === fielder && (!event || (touch?.kind === event && touch.fair)) && finished(play),
			`${result.ruling} ${result.scoring} ${result.fielder || "-"}, wall event ${touch?.kind ?? "-"}`);
	}
	for (const [b, angle] of [[-30, 18.61], [0, 0], [30, -17.25]]) {
		const dir = Field.ground_point(b, 1);
		const n = PARK.wall_normal(new Vec2(dir.x, dir.z));
		const tangent = new Vec3(-dir.z, 0, dir.x);
		const turn = TL.Builtins.rad_to_deg(Math.atan2(n.dot(tangent), -n.dot(dir)));
		check(`W3 MLB normal at ${b} degrees`, nearlyEqual(turn, angle, 0.05), `${turn.toFixed(3)} degrees`);
	}
	const b = 30, radius = 367.1 / M_TO_FT;
	const edge = PARK.solve(b) - Bat.BALL_R;
	const at = (r) => Field.ground_point(b, r);
	check("W3 MLB ball touches the wall one ball radius inside", nearlyEqual(edge, radius - Bat.BALL_R, 0.06 / M_TO_FT)
		&& !TL.Surface.beyond_wall(at(edge - 0.001), PARK) && TL.Surface.beyond_wall(at(edge + 0.001), PARK),
		`contact at ${(edge * M_TO_FT).toFixed(3)} ft`);
	for (const rolling of [false, true]) {
		const air = Air.still();
		const start = Ball.start(at(edge - 1).add(new Vec3(0, rolling ? Flight.GROUND_Y : 1.5, 0)), at(30), Vec3.ZERO);
		start.rolling = rolling;
		const path = Ball.fly(start, air, (state) => state.events.some((event) => event.kind === Ball.WALL), PARK);
		const end = path.at(-1), distance = Field.ground_distance(end.pos);
		check(`W3 MLB ${rolling ? "rolling" : "fly"} rebound`, end.events.some((event) => event.kind === Ball.WALL)
			&& nearlyEqual(distance, edge - TL.Surface.BALL_CLEAR, 1e-6)
			&& nearlyEqual(Field.bearing_of(end.pos), b, 1e-6) && end.vel.dot(at(1)) < 0,
			`${(distance * M_TO_FT).toFixed(3)} ft at ${Field.bearing_of(end.pos).toFixed(3)} degrees`);
	}
	for (const [bearing, ft] of [[0, 400], [37.5, 351.213]]) {
		const projected = (d) => Field.ground_point(bearing, d / M_TO_FT);
		const xy = (d) => { const p = projected(d); return new Vec2(p.x, p.z); };
		const inside = xy(ft - 1), outside = xy(ft + 1);
		const clamped = PARK.nearest_in_field(outside);
		check(`W4 MLB field at ${bearing} degrees`, PARK.in_field(inside) && !PARK.in_field(outside)
			&& PARK.nearest_in_field(inside) === inside && nearlyEqual(clamped.length() * M_TO_FT, ft, 0.06),
			`nearest ${(clamped.length() * M_TO_FT).toFixed(3)} ft, sampled at ${ft - 1} / ${ft + 1} ft`);
		const layer = (key, d) => { const p = projected(d); return PARK.in_layer(key, p.x, p.z); };
		const surface = (d) => { const p = projected(d); return TL.Surface.at(p.x, p.z, PARK).name; };
		check(`W4 MLB track and grass at ${bearing} degrees`, layer("fair_grass", ft - 1) && !layer("fair_grass", ft + 1)
			&& layer("warning_track", ft - 1) && !layer("warning_track", ft + 1)
			&& layer("warning_inner", ft - 16) && !layer("warning_inner", ft - 14)
			&& surface(ft - 16) === "grass" && surface(ft - 14) === "warning track",
			`track edge ${(PARK.solve(bearing) * M_TO_FT - 15).toFixed(3)} ft, ${surface(ft - 16)} / ${surface(ft - 14)}`);
	}
	// TL's park has dugouts: a ball rolling low into one (foul-wall edge 2, kind "dugout", park.json) is
	// dead under its lip; the same ball cannot be dead at the open field. Aimed at the edge's middle, off the plate.
	const dugout = PlayCount.TL_PARK, edgeIn = [[33.406553, -10.129729], [18.750775, 4.526049]].map(([x, z]) => new Vec3(x, 0, z));
	const mid = edgeIn[0].add(edgeIn[1]).mul(0.5), aim = mid.normalized();
	const lowBall = Ball.fly(Ball.start(new Vec3(0, 2.0, 0), new Vec3(20 * aim.x, 3, 20 * aim.z), Vec3.ZERO), Air.still());
	const dead = lowBall.at(-1);
	check("W5 a ball rolling into the dugout is dead under its lip", dugout.FOUL_WALL_KIND[dead.out] === "dugout" && dead.out_mode === Ball.OUT_LIP
		&& dead.events.some((event) => event.kind === Ball.OUT_OF_PLAY) && dead.pos.x > mid.x, `edge ${dead.out}, ${dead.out_mode}, x ${dead.pos.x.toFixed(2)}`);
}

function rpmOfSpin(spin) {
	return spin.length() * 60.0 / (2.0 * Math.PI);
}

// sample() over the whole play: finite positions, nine fielders, the batter; the right phase at each end.
function sampleProblem(res, launch) {
	const step = Flight.STEP / 2.0;
	for (let t = T_CONTACT - 0.1; t <= res.t_end + 0.1; t += step) {
		const s = res.sample(t);
		const pts = [s.ball, ...s.runners.map((r) => r.pos)].concat(s.fielders.map((f) => f.pos));
		if (s.fielders.length !== 9 || pts.some((p) => !Number.isFinite(p.x + p.y + p.z))) {
			return `bad frame at t ${t.toFixed(3)}`;
		}
	}
	const first = res.sample(T_CONTACT);
	if (first.ball.sub(launch.contact_at).length() > 1e-9) {
		return "the ball is not at contact_at at t_contact";
	}
	const last = res.sample(res.t_end);
	if (last.phase !== PlayCount.PHASES.OVER) {
		return `phase at t_end is ${last.phase}`;
	}
	return "";
}

function levelChecks() {
	console.log("");
	console.log("level  ball                  mph  deg  spray backspin  type        ruling              scoring   " +
		"bases out_how                     fielder t_ball  t_end");
	console.log("MLB backstopFt read from the page: " + PlayCount.BACKSTOP.distanceFt);
	let sampleCalls = 0;
	let sampleMs = 0.0;
	const changes = [];
	const unfinished = [];
	let longest = 0;
	let outCount = 0;
	const level = "MLB";
	for (const [i, [name, mph, deg, spray]] of BALLS.entries()) {
		const launch = kitLaunch(mph, deg, spray);
		const label = `${level} ${name}`;
		let res = null;
		let problem = "";
		try {
			const { result, play } = levelPlay(launch, { reactions: countReactions() });
			res = result;
			longest = Math.max(longest, play.i);
			if (!finished(play)) {
				unfinished.push(`${label} at step ${play.i}`);
			}
		} catch (e) {
			problem = "threw " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join(" ") : e);
			unfinished.push(label);
			changes.push(label);
		}
		if (res !== null) {
			const outs = res.events.filter((e) => e.kind === "out");
			outCount += outs.length;
			const got = [res.ruling, res.fielder, res.out_how, outs, res.t_ball];
			if (!deepEqual(got, LEVEL_BASELINE[i])) {
				changes.push(`${label} ${JSON.stringify(got)}`);
			}
			if (res.ruling === Play.ERROR) {
				problem += ` error: ${res.error}`;
			}
			problem += sampleProblem(res, launch);
			if (name === DEEP_FLY && res.ruling !== Play.HOME_RUN) {
				problem += ` the MLB deep fly is ${res.ruling}, not a home run`;
			}
			const t0 = performance.now();
			const n = 2000;
			for (let k = 0; k < n; k++) {
				res.sample(T_CONTACT + (res.t_end - T_CONTACT) * (k / n));
			}
			sampleMs += performance.now() - t0;
			sampleCalls += n;
			console.log(`${level.padEnd(6)} ${name.padEnd(21)} ${String(mph).padStart(4)} ${String(deg).padStart(4)} ` +
				`${String(spray).padStart(5)} ${rpmOfSpin(launch.spin).toFixed(0).padStart(8)}  ${res.ball_type.padEnd(11)} ` +
				`${res.ruling.padEnd(19)} ${(res.scoring || "-").padEnd(9)} ${String(res.bases).padStart(5)} ` +
				`${(res.out_how || "-").padEnd(27)} ${(res.fielder || "-").padEnd(7)} ` +
				`${(res.t_ball - T_CONTACT).toFixed(2).padStart(6)} ${(res.t_end - T_CONTACT).toFixed(2).padStart(6)}`);
		}
		check(`LEVEL ${label}`, problem === "", problem.trim());
	}
	const count = BALLS.length;
	check("W7 / T5 MLB rulings, primary fielders, out words, out events and ball times match the baseline",
		changes.length === 0, changes.join("; ") || `${count} balls, ${outCount} out events`);
	check("W7 / T7 MLB fixtures end before the guard with no throw in the air", unfinished.length === 0,
		unfinished.join("; ") || `${count} balls, longest ${longest}/${Play.LIMIT_STEPS} steps`);
	console.log("(t_ball: the catch / pickup / call, s after contact; t_end: the play over, s after contact; backspin: " +
		"the spin's magnitude from TL's launch_state, rpm)");
	console.log(`sample(): ${(1000.0 * sampleMs / sampleCalls).toFixed(3)} us per call over ${sampleCalls} calls`);
	// The page's seeded path: the same seed twice is the same play; the nine reactions drawn through Box-Muller.
	const seededRun = (seed) => PlayCount.simulate({ launch: kitLaunch(95.0, 32.0, 0.0), t_contact: T_CONTACT,
		rng: mulberry32(seed) });
	const a = seededRun(SEED_A);
	const b = seededRun(SEED_A);
	check("LEVEL simulate with a seeded rng: one seed twice gives the same play",
		a.ruling === b.ruling && a.t_end === b.t_end && a.fielder === b.fielder, `${a.ruling} by ${a.fielder}`);
}

function cutoffSelector() {
	const cases = [
		["first too late", [0.1, 0.4], 2],
		["both in time", [0.3, 0.4], 1],
		["exact margin", [0.2, 0.4], 1],
		["just under", [0.199999, 0.4], 2],
		["none in time", [0.1, 0.15, 0.05, 0.0], 4],
	];
	for (const [name, arrivals, base] of cases) {
		const entries = arrivals.map((arrive_t, i) => ({ base: i + 1, arrive_t, throw_t: 0 }));
		const chosen = Choice.line_up(entries);
		check(`T2 ${name}`, chosen === base, `base ${chosen}, margins ${arrivals.join(" / ")} s`);
	}
}

const DOUBLE_TO_RIGHT = [99.5, 24, 32];
const cutoffRoles = (play) => play.fielders.filter((f) => f.role === "cutoff").map((f) => f.position);
const routes = (result) => result.throws.map((th) => [th.by, th.to_base]);

function cutoffPlays() {
	for (const row of [DOUBLE_TO_RIGHT, RIGHT_WALL_DOUBLE]) {
		const { result } = levelPlay(kitLaunch(...row), { reactions: countReactions() });
		const pickup = result.sample(result.t_ball);
		const end = result.sample(result.t_end);
		check(`W7 / T1 MLB ${row.join(" / ")}`,
			result.scoring === "double" && result.fielder === "RF" && pickup.holder === "RF" && pickup.phase === "held"
				&& deepEqual(routes(result), [["RF", -1]]) && end.holder === "2B",
			`${result.scoring}; ${pickup.holder || "-"} ${pickup.phase}, throws ${JSON.stringify(routes(result))}, ends ${end.holder || "-"}`);
	}

	let rollerRoles;
	const roller = levelPlay(kitLaunch(...SC_IS), {
		onContact(play) { rollerRoles = cutoffRoles(play); },
	});
	const hold = roller.play.decision;
	check(`T4 MLB ${SC_IS.join(" / ")}, P holds`,
		hold?.by === "P" && hold.kind === "hold" && roller.result.scoring === "single" && roller.result.throws.length === 0
			&& roller.play.holder === "P",
		`${roller.result.scoring || roller.result.error}; ${hold?.by} ${hold?.kind}, ${roller.result.throws.length} throws`);
	check("T11 the infield primary has no cutoff man", rollerRoles.length === 0 && cutoffRoles(roller.play).length === 0,
		`${rollerRoles.length} at contact, ${cutoffRoles(roller.play).length} at the end`);

	for (const [row, primary, receiver] of [
		[[92, 12, -20], "LF", "SS"], [[100, 12, -5], "CF", "SS"], [[100, 12, 5], "CF", "2B"],
	]) {
		let roles;
		const { result } = levelPlay(kitLaunch(...row), {
			reactions: countReactions(),
			onContact(play) { roles = cutoffRoles(play); },
		});
		const [th] = result.throws;
		const caughtBy = th && result.sample(th.held_t).holder;
		check(`T6 MLB ${row.join(" / ")}`, deepEqual(routes(result), [[primary, -1]]) && caughtBy === receiver
			&& deepEqual(roles, [receiver]), `${th?.by ?? "-"} to ${caughtBy || "-"}, cutoff ${roles.join(", ") || "-"}`);
	}
}

function cutoffGrid() {
	// The full find20.mjs grid behind plays-cut.txt, including the balls it did not print.
	const launches = [85, 92, 99.5].flatMap((mph) => [12, 18, 24, 30].flatMap((deg) =>
		[-40, -20, 20, 32, 40].map((spray) => [mph, deg, spray])));
	let count = 0;
	let longest = 0;
	const unfinished = [];
	const triples = [];
	for (const row of launches) {
		const { play, result } = levelPlay(kitLaunch(...row), { reactions: countReactions() });
		if (result.scoring === "triple") {
			triples.push(row.join(" / "));
		}
		const end = result.sample(result.t_end).ball;
		const bearing = Field.bearing_of(end), depth = PARK.solve(bearing);
		if (result.fair && result.ruling !== Play.HOME_RUN && depth > 0 && Field.ground_distance(end) > depth + 1e-6) {
			unfinished.push(`${row.join(" / ")} fair ball ended outside wall`);
		}
		count += 1;
		longest = Math.max(longest, play.i);
		if (!finished(play)) {
			unfinished.push(`${row.join(" / ")} at step ${play.i}`);
		}
	}
	check("W7 / T7 plays-cut grid ends before the guard with no throw in the air", unfinished.length === 0,
		unfinished.join("; ") || `${count} balls, longest ${longest}/${Play.LIMIT_STEPS} steps; ${triples.length} triples ${triples.join("; ")}`.trimEnd());
}

function cutoffTiming() {
	const cases = [
		["mean reaction", countReactions(), 99.2, 220.6],
		["3 s reaction", countReactions({ "2B": 3 }), 84.2, 207.9],
		["15 s reaction", countReactions({ "2B": 15 }), 0.0, 145.0],
	];
	for (const [name, reactions, fromSpotFt, fromHomeFt] of cases) {
		checkRow(`T8 MLB cutoff reception, ${name}`, () => {
			const { result, play } = levelPlay(kitLaunch(...DOUBLE_TO_RIGHT), { reactions });
			const [th] = result.throws;
			if (!th?.to) {
				return [false, "missing throw endpoint"];
			}
			const posAt = (t) => result.sample(t).fielders.find((f) => f.position === "2B").pos;
			const at = posAt(th.held_t);
			const ft = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) * M_TO_FT;
			const spot = ft(th.to, posAt(T_CONTACT));
			const home = ft(th.to, Field.base_pos(0));
			const gap = th.to.sub(at).length();
			const arm = Throw.release_mph(play.fielders.find((f) => f.position === "RF"));
			const arrivalAt = (p) => th.release_t + Throw.flight_s(ft(p, th.from), arm);
			const heldStep = Math.round((th.held_t - T_CONTACT) / Flight.STEP);
			const prev = T_CONTACT + (heldStep - 1) * Flight.STEP;
			const late = arrivalAt(posAt(prev)) - prev;
			const spare = th.held_t - arrivalAt(at);
			return [result.sample(th.held_t).holder === "2B" && gap <= 0.01
				&& nearlyEqual(spot, fromSpotFt, fromSpotFt === 0 ? 1e-9 : 0.5)
				&& nearlyEqual(home, fromHomeFt, 0.5)
				&& nearlyEqual(th.arrive_t, arrivalAt(th.to), 1e-9) && prev > th.release_t && late > 0 && spare >= -1e-9,
			`${spot.toFixed(1)} ft from spot, ${home.toFixed(1)} ft from home, gap ${gap.toFixed(4)} m; ` +
			`previous late by ${(1000 * late).toFixed(2)} ms, held with ${(1000 * spare).toFixed(2)} ms to spare`];
		});
	}
}

function cutoffRelays() {
	const run = (runnerError) => levelPlay(kitLaunch(...DOUBLE_TO_RIGHT), { reactions: countReactions(), runnerError });
	const { result: double, play: safe } = run(0.8);
	check("T9 MLB RF hits 2B and the batter holds at second",
		deepEqual(routes(double), [["RF", -1]]) && double.scoring === "double" && double.bases === 2
			&& double.out_how === "" && safe._outs.length === 0 && safe.holder === "2B" && finished(safe),
		`${JSON.stringify(routes(double))}; ${double.scoring}, ${double.bases} bases, ${safe._outs.length} outs`);
	const { result: right, play } = run(1.4);
	const [rf, relay] = right.throws;
	const [tag] = right.events.filter((e) => e.kind === "out");
	const at = play._outs.find((o) => o.event === tag)?.at;
	const relayGap = relay?.to?.sub(Field.base_pos(3)).length();
	check("T9 MLB RF throws to 2B, who relays for a tag out at third with runner error 1.4",
		deepEqual(routes(right), [["RF", -1], ["2B", 3]]) && right.sample(rf.held_t).holder === "2B" && relayGap === 0
			&& right.scoring === "double" && right.out_how === "thrown out at third"
			&& play._outs.length === 1 && tag?.who === "batter" && tag.how === "tag" && tag.force === false && at === 3,
		`${JSON.stringify(routes(right))}; ${right.scoring}, ${right.out_how}; ${tag?.how} at ${at}, last safe base ${tag?.base}`);
}

function cutoffLatePickup() {
	for (const [delay, expectedRoutes, holder] of [[22, [["RF", -1]], "2B"], [24, [], "RF"]]) {
		checkRow(`T10 late RF pickup with ${delay} s reaction ends held by ${holder}`, () => {
			const reactions = Defense.POSITIONS.map((p) => p === "RF" ? delay : 60);
			const { result, play } = levelPlay(kitLaunch(...DOUBLE_TO_RIGHT), { reactions, runnerError: -40 });
			return [result.ruling === Play.FIELDED && result.error === "" && result.scoring === "single"
				&& deepEqual(routes(result), expectedRoutes) && play.holder === holder && play.decision?.kind === "hold" && finished(play),
			`${result.scoring || result.error}; ${play.holder || "-"} ${play.decision?.kind}, ${result.throws.length} throws, ` +
			`${play.i}/${Play.LIMIT_STEPS} steps`];
		});
	}
}

// RF picks the ball up as the batter comes home: thrown if he releases before the run scores, held if not.
function cutoffAfterRun() {
	for (const [reaction, thrown] of [[8.2, 1], [8.4, 1], [10, 0]]) {
		checkRow(`T10 RF reacting in ${reaction} s ${thrown ? "throws" : "holds"}: the batter is all the way round`, () => {
			const reactions = Defense.POSITIONS.map((p) => p === "RF" ? reaction : 60);
			const { result, play } = levelPlay(kitLaunch(...DOUBLE_TO_RIGHT), { reactions });
			const scored = play._events.some((e) => e.who === "batter" && e.base === 4);
			return [result.error === "" && scored && result.throws.length === thrown
				&& play.holder === (thrown ? "2B" : "RF") && finished(play),
			`${result.scoring || result.error}; scored ${scored}; ${play.holder || "-"}, ${result.throws.length} throws`];
		});
	}
}

function pagePlayText() {
	const scope = Object.fromEntries(["CATCH_NAMES", "HIT_NAMES", "HOMER_NAMES", "MULTI_OUTS", "FIELDER_PLACES"]
		.map((name) => [name, pageDecl(PAGE, name)]));
	scope.TL = TL;
	const fieldOfBearing = pageDecl(PAGE, "fieldOfBearing", { TL });
	scope.fieldOf = pageDecl(PAGE, "fieldOf", { TL, fieldOfBearing });
	return pageDecl(PAGE, "playText", scope);
}

function cutoffRecord() {
	const launch = kitLaunch(...DOUBLE_TO_RIGHT);
	let contactRoles;
	let firstChoice;
	let released;
	const { result, play } = levelPlay(launch, {
		onContact(p) { contactRoles = cutoffRoles(p); },
		onChoice(holder, onBase, decision) {
			if (holder === "RF") {
				firstChoice ??= decision;
			}
		},
		onRelease(p) {
			released ??= { t: p.t, holder: p.holder, throw: p.throw, roles: cutoffRoles(p), next: p._next_hold() };
		},
	});
	const [th] = result.throws;
	const decision = firstChoice && { by: firstChoice.by, kind: firstChoice.kind, base: firstChoice.base,
		who: firstChoice.who, margin: firstChoice.margin };
	check("T11 2B is the only cutoff and the RF decision uses the cutoff sentinel",
		Play.CUTOFF === "cutoff" && [contactRoles, released?.roles, cutoffRoles(play)].every((roles) => deepEqual(roles, ["2B"]))
			&& deepEqual(decision, { by: "RF", kind: "throw", base: -1, who: "", margin: 0 }),
		`roles ${JSON.stringify([contactRoles, released?.roles, cutoffRoles(play)])}, ${JSON.stringify(decision)}`);
	checkRow("T11 the sampled ball follows the recorded line and 2B is the next holder", () => {
		const t = (th.release_t + th.arrive_t) / 2;
		const mid = result.sample(t).ball;
		const line = th.from.lerp(th.to, 0.5);
		const gap = Math.hypot(mid.x - line.x, mid.z - line.z);
		const holders = [result.sample(result.t_ball).holder, result.sample(released.t).holder, play.holder];
		return [deepEqual(holders, ["RF", "", "2B"]) && released.holder === "" && released.throw === th
			&& released.next.position === "2B" && released.next.pos === th.to && released.next.hold === th.held_t
			&& released.next.touch === -Infinity && released.next.exchange === 0.45 && gap <= 0.01,
		`${holders.map((h) => h || "none").join(" / ")}, midpoint gap ${gap.toFixed(4)} m, ` +
		`next holder ${released.next.position}, exchange ${released.next.exchange} s`];
	});

	const display = pagePlayText()(result);
	const context = loadPage([], DEFAULT_PAGE, ["stats-record.js"]);
	context.TL = TL;
	const [exit_mph, launch_deg, spray_deg] = DOUBLE_TO_RIGHT;
	const record = context.CountStats.record.of({
		at: 0, level: "mlb", balls: 0, strikes: 0, text: display, play: result,
		pitch: { type: { kind: "four-seam" }, speed: 94.2, x: 0, y: 0, inZone: true, crossing: launch.contact_at },
		swing: {
			timingMs: 0, aimIn: 0, point: launch.contact_at,
			contact: { kind: "in_play", contact: true, timing_miss: false, exit_mph, launch_deg, spray_deg, state: launch,
				oval: { off: Vec2.ZERO, taper: 0, sweet: true, onBarrel: true } },
		},
	});
	const words = "Double to right";
	check("T11 the page and stats record a double to right",
		display === words && record.text === words && record.swing.ruling === "fielded" && result.bases === 2,
		`page "${display}", stats "${record.text}", ruling ${record.swing.ruling}`);
}

// SHEET-19 F1. The fingerprint covers the unchanged rulings, events, throws and ground positions
// at every frame and half-frame of the two PL-63 plays.
function playFingerprint(play, samples) {
	const number = (key, value) => typeof value === "number" ? Number(value.toFixed(9)) : value;
	const throws = play.throws.map(({ to, ...th }) => th);
	return createHash("sha256").update(JSON.stringify([
		play.ruling, play.scoring, play.out_how, play.fielder, play.t_ball, play.t_end, play.events, throws,
		samples.map(([t, s]) => [t, s.ball.x, s.ball.z, s.holder, s.phase]),
	], number)).digest("hex");
}

function throwHeights() {
	const cases = [["MLB", 1.619416, 1.663432, "3fae50a2d4c7ee91f03cc3aa254f6475c646764c1a5b9b1ceba3c76f9b379c88"]];
	const launch = kitLaunch(...GROUNDER_SS);
	const playOn = (state = launch) => PlayCount.simulate({ launch: state, t_contact: T_CONTACT,
		reactions: meanReactions(), runner_error: 0.0, rng: mulberry32(1) });
	const fmt = (n) => n.toFixed(6);
	const near = (a, b) => Math.abs(a - b) < 1e-6;
	for (const [label, hand, rise, before] of cases) {
		const play = playOn();
		const sampleAt = (t) => play.sample(t).ball.y;
		const th = play.throws.find((th) => th.to_base === 1);
		if (!th) {
			check(`F1 ${label} PL-63 throws to first`, false);
			continue;
		}
		const flight = th.arrive_t - th.release_t;
		const quarter = sampleAt(th.release_t + flight / 4) - hand;
		const halfway = sampleAt(th.release_t + flight / 2) - hand;
		const held = (play.t_ball + th.release_t) / 2;
		const hands = [play.t_ball, held, th.release_t, th.arrive_t, th.held_t].map(sampleAt);
		const beforePickup = play.sample(play.t_ball - Flight.STEP / 2);
		check(`F1 ${label} PL-63 free-ball sample immediately before pickup`,
			beforePickup.holder === "" && beforePickup.phase === "ground" && beforePickup.ball.y === 0.01,
			`${beforePickup.phase} at y ${fmt(beforePickup.ball.y)} m`);
		check(`F1 ${label} PL-63 held, release and arrival height; quarter and halfway arc`,
			play.sample(held).holder !== "" && hands.every((y) => near(y, hand))
			&& near(quarter, 0.75 * rise) && near(halfway, rise),
			`hands ${hands.map(fmt).join("/")}, quarter +${fmt(quarter)}, halfway +${fmt(halfway)} m, flight ${fmt(flight)} s`);
		const step = Flight.STEP / 2;
		const samples = Array.from({ length: Math.round((play.t_end - T_CONTACT) / step) + 1 }, (_, i) => {
			const t = T_CONTACT + i * step;
			return [t, play.sample(t)];
		});
		const fingerprint = playFingerprint(play, samples);
		check(`F1 ${label} PL-63 baseline rulings, events, times and x/z`, fingerprint === before,
			`${play.out_how} to ${play.fielder}, ball/end times ${fmt(play.t_ball)}/${fmt(play.t_end)}, ${fingerprint}`);
	}
	const carry = playOn(kitLaunch(70.0, -8.0, 40.0));
	const early = carry.sample(carry.t_ball + 0.1);
	const late = carry.sample(carry.t_ball + 0.3);
	const distance = Math.hypot(late.ball.x - early.ball.x, late.ball.z - early.ball.z);
	check("F1 MLB first baseman carries the ball at hand height",
		carry.out_how === "out unassisted at first" && early.holder === "1B" && late.holder === "1B" &&
		distance > 0 && near(early.ball.y, cases[0][1]) && near(late.ball.y, cases[0][1]),
		`moved ${fmt(distance)} m at y ${fmt(early.ball.y)}/${fmt(late.ball.y)} m`);

}

function outWording() {
	const playText = pagePlayText();
	const places = { P: "the pitcher", C: "the catcher", "1B": "first", "2B": "second", "3B": "third",
		SS: "short", LF: "left", CF: "center", RF: "right" };
	const caught = [["line_drive", "Lineout"], ["ground_ball", "Lineout"], ["fly_ball", "Flyout"], ["popup", "Pop out"]];
	const landing = (bearing) => ({ t_ball: 1, sample: () => ({ ball: Field.ground_point(bearing, 60) }) });
	const cases = [
		...caught.flatMap(([ball_type, name]) => Object.entries(places).map(([fielder, place]) => {
			const pop = ball_type === "fly_ball" && !["LF", "CF", "RF"].includes(fielder);
			return [{ out_how: "caught", ball_type, fielder }, `${pop ? "Pop out" : name} to ${place}`];
		})),
		...[[1, "Home run"], [2, "2-run homer"], [3, "3-run homer"], [4, "Grand slam"]].map(([runs, name]) =>
			[{ scoring: "home_run", hit: true, bases: 4, runs }, name]),
		...[[1, "Single"], [2, "Double"], [3, "Triple"]].flatMap(([bases, name]) =>
			[[-30, "left"], [0, "center"], [30, "right"]].map(([bearing, field]) =>
				[{ hit: true, scoring: name.toLowerCase(), bases, runs: 1, outs: 1, runner_out: "third", ...landing(bearing) }, `${name} to ${field}`])),
		[{ hit: true, scoring: "single", bases: 1, out_how: "thrown out at second", ...landing(0) }, "Single to center"],
		[{ hit: true, scoring: "ground_rule_double", bases: 2, runs: 1, ...landing(30) }, "Ground-rule double"],
		[{ out_how: "thrown out at first", fielder: "SS", throws: [{ to_base: 1, by: "3B" }] }, "Groundout to short"],
		[{ out_how: "thrown out at first", fielder: "", throws: [
			{ to_base: 1, by: "3B" }, { to_base: 1, by: "2B" }, { to_base: 2, by: "RF" },
		] }, "Groundout to second"],
		[{ out_how: "out unassisted at first", fielder: "1B" }, "Groundout to first"],
		[{ out_how: "caught", ball_type: "fly_ball", fielder: "" }, "Flyout"],
		[{ out_how: "thrown out at first", fielder: "", throws: [] }, "Groundout"],
		[{ out_how: "thrown out at second" }, "Out"],
		[{ ruling: "error" }, "Play not decided"],
		[{ out_how: "thrown out at first", fielder: "SS", throws: [], outs: 1, runs: 1 }, "Groundout to short"],
		[{ out_how: "thrown out at first", fielder: "SS", throws: [], outs: 2, runs: 0 }, "Double play"],
		[{ out_how: "caught", ball_type: "line_drive", fielder: "SS", outs: 3, runs: 0 }, "Triple play"],
		[{ out_how: "caught", ball_type: "fly_ball", fielder: "CF", scoring: "sacrifice_fly", outs: 1, runs: 1 }, "Sac fly to center"],
		[{ out_how: "caught", ball_type: "fly_ball", fielder: "", scoring: "sacrifice_fly", outs: 1, runs: 1 }, "Sac fly"],
		[{ out_how: "", scoring: "fielders_choice", outs: 1, runs: 2, runner_out: "second" }, "Fielder's choice"],
	];
	const mismatches = cases.flatMap(([play, want]) => {
		const got = playText(play);
		return got === want ? [] : [`${got} vs ${want}`];
	});
	check("W1 result wording", mismatches.length === 0, mismatches.join("; ") || `${cases.length} strings`);
}

// The pitcher fields a soft ball back at him and is late for a hot one (the owner's report; Tin's SET_PENALTY).
function pitcherSet() {
	const near = (a, b) => Math.abs(a - b) < 1e-9;
	check("P2 he reaches 0.9 m to the side at his shoulder and below, less above it, nothing at 2.4 m",
		near(Read.side_reach(0.3), 0.9) && near(Read.side_reach(1.5), 0.9) && near(Read.side_reach(2.04), 0.72)
			&& near(Read.side_reach(2.4), 0.0), `${[0.3, 1.5, 2.04, 2.4].map((y) => Read.side_reach(y).toFixed(3))}`);
	const SEEDS = 60;
	const share = (mph, deg) => {
		let mine = 0;
		for (let seed = 1; seed <= SEEDS; seed++) {
			const play = PlayCount.simulate({ launch: kitLaunch(mph, deg, 0.0), t_contact: T_CONTACT, rng: mulberry32(seed) });
			mine += play.fielder === "P" ? 1 : 0;
		}
		return mine / SEEDS;
	};
	for (const [mph, deg, ok, text] of [[60.0, -3.0, (s) => s >= 0.9, "he fields it"], [95.0, -3.0, (s) => s <= 0.1, "it is past him"],
		[95.0, 3.0, (s) => s <= 0.1, "it is past him"], [105.0, 3.0, (s) => s <= 0.1, "it is past him"]]) {
		const got = share(mph, deg);
		check(`P1 a ${mph} mph ball at ${deg} deg back at the pitcher: ${text}`, ok(got), `${(got * 100).toFixed(0)}% of ${SEEDS}`);
	}
}

// ---------------------------------------------------------------------------------------------------------------
function fielderJobs() {
	const home = Regulation.HOME_PLATE;
	const slot = (position) => Defense.POSITIONS.indexOf(position);
	const target = (play, position) => play._spot_run_target(slot(position));
	const role = (play, position) => play.fielders[slot(position)].role;
	const covers = (play, base, position) => play._covers.get(base) === slot(position)
		&& role(play, position) === Play.COVER;
	const close = (a, b) => a.distance_to(b) < 1e-8;
	const behind = (play, primary, base, extra = 0) => {
		const bag = Field.base_pos(base);
		return bag.add(bag.sub(target(play, primary)).normalized().mul(38 / M_TO_FT + extra));
	};
	const short = levelPlay(kitLaunch(...GROUNDER_SS), { reactions: meanReactions({ RF: 1.5 }) });
	const first = levelPlay(kitLaunch(70, -8, 40));
	const left = levelPlay(kitLaunch(92, 12, -20));
	const deep = levelPlay(kitLaunch(...DOUBLE_TO_RIGHT), { reactions: Defense.POSITIONS.map(() => 10) });

	check("B01 P covers first while 1B fields", first.result.fielder === "1B" && covers(first.play, 1, "P"));
	check("B02 P backs up third on the outfield ball", left.result.fielder === "LF"
		&& role(left.play, "P") === Play.BACKUP && close(target(left.play, "P"), behind(left.play, "LF", 3)));
	check("B03 P backs up home when the outfield ball lines up there", deep.result.fielder === "RF"
		&& close(deep.play._cutoff.to, target(deep.play, "RF").lerp(Field.base_pos(home), 0.38))
		&& role(deep.play, "P") === Play.BACKUP && close(target(deep.play, "P"), behind(deep.play, "RF", home)));
	for (const [name, position, base, extra] of [
		["B04 P backs up first on the grounder to short", "P", 1, 4],
		["B05 RF backs up first", "RF", 1, 0],
		["B06 C backs up first", "C", 1, 2],
		["B07 LF backs up third", "LF", 3, 0],
		["B08 CF backs up second", "CF", 2, 0],
	]) {
		check(name, short.result.fielder === "SS" && role(short.play, position) === Play.BACKUP
			&& close(target(short.play, position), behind(short.play, "SS", base, extra)));
	}

	const from = target(left.play, "LF");
	const outward = from.sub(Field.base_pos(home)).normalized();
	check("B09 CF and RF back up LF farther out on the same line",
		[["CF", 0], ["RF", 2]].every(([position, extra]) => role(left.play, position) === Play.BACKUP
			&& close(target(left.play, position), from.add(outward.mul(30 / M_TO_FT + extra)))));

	const third = Field.base_pos(3);
	const backup = target(short.play, "LF").sub(third);
	check("B10 base backup is 38 ft beyond the bag on the throw line",
		nearlyEqual(backup.length() * M_TO_FT, 38, 1e-8)
		&& close(backup.normalized(), third.sub(target(short.play, "SS")).normalized()));
	check("B11 a backup with a near-zero throw line falls on the bag",
		close(Covers.spot_for({ role: Play.BACKUP, base: 3, slot: 0 }, third.add(new Vec3(0.001, 0, 0)), Vec3.ZERO),
			third));

	const holderStart = first.result.sample(T_CONTACT).fielders[slot("2B")].pos;
	const toBall = target(first.play, "1B").sub(holderStart);
	const hold = { role: Play.HOLD };
	const nearby = holderStart.add(toBall.normalized());
	check("B12 hold shades toward the play up to 14 ft and stops at a closer target",
		role(first.play, "2B") === Play.HOLD
		&& close(target(first.play, "2B"), holderStart.add(toBall.normalized().mul(14 / M_TO_FT)))
		&& close(Covers.spot_for(hold, nearby, holderStart), nearby));

	const spots = Defense.POSITIONS.map((position) => target(short.play, position));
	check("B13 all nine spots are distinct and first-base backups are spaced 2 m",
		spots.every((spot, i) => spots.slice(0, i).every((other) => !close(spot, other)))
		&& nearlyEqual(target(short.play, "RF").distance_to(target(short.play, "C")), 2, 1e-8)
		&& nearlyEqual(target(short.play, "C").distance_to(target(short.play, "P")), 2, 1e-8));

	const rfAt = (t) => short.result.sample(t).fielders[slot("RF")].pos;
	const rfStart = rfAt(T_CONTACT);
	const rfDirection = target(short.play, "RF").sub(rfStart).normalized();
	const rfRun = Body.run_distance(0.5, Body.top_speed(short.play.fielders[slot("RF")].speed));
	check("B14 RF waits for his own reaction and then uses the same run as covers",
		close(rfAt(T_CONTACT + 1.5), rfStart)
		&& close(rfAt(T_CONTACT + 2), rfStart.add(rfDirection.mul(rfRun))));
	check("B15 a hold run stops at its assigned spot",
		close(first.result.sample(first.result.t_end).fielders[slot("2B")].pos, target(first.play, "2B"))
		&& close(first.play._spot_pos_at(slot("2B"), T_CONTACT + 15), target(first.play, "2B")));
	check("B16 C covers home on an outfield ball", covers(left.play, home, "C")
		&& close(target(left.play, "C"), Field.base_pos(home)));

	let offered = 0;
	let lookedUp = 0;
	const toBase = Throw.to_base;
	Throw.to_base = (holder, base, ...args) => {
		offered += Number(base === home);
		return toBase(holder, base, ...args);
	};
	try {
		const { result, play } = levelPlay(kitLaunch(66.72323984652758, -18.431136094033718, 38.132990065962076), {
			reactions: Defense.POSITIONS.map(() => 4),
			runnerError: 0.5,
			onContact(play) {
				const get = play._covers.get.bind(play._covers);
				play._covers.get = (base) => {
					lookedUp += Number(base === home);
					return get(base);
				};
			},
		});
		check("B17 open home is neither offered as a throw nor looked up",
			result.fielder === "1B" && !play._covers.has(home) && offered === 0 && lookedUp === 0,
			`${offered} throw offers, ${lookedUp} receiver lookups`);
	} finally {
		Throw.to_base = toBase;
	}

	const catcher = levelPlay(kitLaunch(40, -8, 28), {
		reactions: [6, 0.7, 24, 24, 24, 24, 24, 24, 24], runnerError: 0.5,
	});
	check("B18 P covers home when C fields the delayed infield ball",
		catcher.result.fielder === "C" && covers(catcher.play, home, "P")
		&& close(target(catcher.play, "P"), Field.base_pos(home))
		&& catcher.result.scoring === "triple" && catcher.result.throws.length === 0,
		`${catcher.result.fielder} fields, home cover ${catcher.play.fielders[catcher.play._covers.get(home)]?.position ?? "none"}, ${catcher.result.scoring}`);

	const beyondFence = target(deep.play, "CF");
	const clamped = FieldClamp.feet(beyondFence, deep.play._park);
	check("B19 the backup run keeps the fielder's feet on the field",
		!close(beyondFence, clamped) && close(deep.play._spot_pos_at(slot("CF"), T_CONTACT + 30), clamped));
	check("B20 the outfield starts strictly beyond 150 ft from home",
		!Covers.to_outfield(new Vec3(0, 0, -150 / M_TO_FT))
		&& Covers.to_outfield(new Vec3(0, 0, -150.01 / M_TO_FT)));
}

// The Count's own reads: a runner leaves before a ball he is sure will drop, waits on one that may be caught, and gets back
// when he was wrong. TL's rows run with the read off (tinLeagueSettings).
function airReads() {
	Runners.READS_AIR = true;
	try {
		const run = (row, bases, runnerError = 0) => {
			const play = tlPlay(row, { runnerError, bases, outs: 0 });
			const left = {};
			while (!play.play_over && play.i < Play.LIMIT_STEPS) {
				play.step();
				for (const r of play.runners) if (r.air_sure && !(r.who in left)) left[r.who] = { touched: play._touched, t: play.t - T_CONTACT, r: r.react_end - T_CONTACT };
			}
			return { left, play, ends: (play.run().play?.events ?? []).map((e) => [e.who, e.kind, e.base]), spare: play._in_air.spare[0] };
		};
		const say = (name, ok, c) => check(`AIR ${name}`, ok, `spare ${c.spare.toFixed(2)}; left ${JSON.stringify(c.left)}; ${JSON.stringify(c.ends)}`);
		const base = (c, who) => c.ends.find(([w, kind]) => w === who && kind === "safe")?.[2];
		const gap = run([95, 14, 40], on(1));
		say("man on first leaves as his reaction ends on a ball nobody can reach", gap.left.r1 && !gap.left.r1.touched
			&& gap.left.r1.t - gap.left.r1.r < 2 * Flight.STEP && base(gap, "r1") >= 3 && base(gap, "batter") === 2, gap);
		// The batter reaches first while the man ahead is still short of second, and goes on once that man heads for third.
		let looked = 0, went = 0;
		const decide = Runners.decide;
		Runners.decide = function (r, ...rest) { const again = r.who === "batter" && r.held_up, go = decide.call(Runners, r, ...rest); looked += again ? 1 : 0; went += again && go ? 1 : 0; return go; };
		try {
			for (let deg = 14; deg <= 40; deg += 2) for (let spray = -40; spray <= 40; spray += 4) run([99.5, deg, spray], on(1));
		} finally {
			Runners.decide = decide;
		}
		check("AIR a batter held at first looks again, and sometimes goes on", looked > 0 && went > 0, `looked ${looked}, went ${went}`);
		const second = run(DOUBLE_TO_RIGHT, on(2));
		say("man on second scores on it", second.left.r2 && !second.left.r2.touched && base(second, "r2") === 4, second);
		const third = run(DOUBLE_TO_RIGHT, on(3));
		const lands = third.play._in_air.land_t, home = third.play._events.find((ev) => ev.who === "r3").t - T_CONTACT;
		say("man on third leaves early too, but is home only after it lands", third.left.r3 && !third.left.r3.touched && base(third, "r3") === 4 && home > lands, third);
		const both = run([95, 14, 40], on(2, 3));
		say("two men run home one behind the other", base(both, "r3") === 4 && base(both, "r2") === 4, both);
		// Mixed speeds and bad judgment: nobody passes a man or takes the base he is standing on.
		let passed_by = 0, shared = 0, plays = 0;
		const rnd = mulberry32(44);
		for (let i = 0; i < 1500; i++) {
			const p = tlPlay([60 + rnd() * 50, 5 + rnd() * 50, -44 + rnd() * 88], { bases: on(...[1, 2, 3].filter(() => rnd() < 0.6)), outs: Math.floor(rnd() * 3),
				runnerError: rnd() * 4 - 2, speeds: { batter: rnd() * 99, r1: rnd() * 99, r2: rnd() * 99, r3: rnd() * 99 } });
			while (!p.play_over && p.i < Play.LIMIT_STEPS) {
				p.step();
				const live = p.runners.filter((q) => !Runners.done(q));
				for (let k = 1; k < live.length; k++) {
					passed_by += live[k].path_m > live[k - 1].path_m + 0.01 ? 1 : 0;
					shared += live[k].who !== "batter" && live[k].on_base > 0 && live[k].on_base === live[k - 1].on_base ? 1 : 0;
				}
			}
			plays += p.play_over ? 1 : 0;
		}
		check("AIR nobody passes a man or shares his base, 1,500 plays", plays === 1500 && passed_by === 0 && shared === 0, `${plays} ended, ${passed_by} passed, ${shared} shared`);
		const easy = run(PR1.SF360, on(1, 2));
		say("nobody leaves on an easy fly", easy.spare > 0 && Object.keys(easy.left).length === 0, easy);
		const wrong = run(PR1.LFL, on(2), 5);
		say("a man who misread it is gone, and is put out or goes back", wrong.left.r2 && !wrong.left.r2.touched
			&& wrong.ends.some(([w, kind, b]) => w === "r2" && b === 2) && !wrong.ends.some(([w, , b]) => w === "r2" && b > 2), wrong);
		const r = { air_e: 0, margin_s: Runners.RUN_MARGIN_S }, sure = (spare, left) => Runners.sure_it_drops(r, spare, left);
		check("AIR his doubt shrinks to nothing as it comes down", !sure(-0.2, 1) && sure(-0.2, 0.5) && !sure(0, 0) && sure(-0.001, 0)
			&& !sure(0.01, 0), [sure(-0.2, 1), sure(-0.2, 0.5), sure(0, 0), sure(-0.001, 0), sure(0.01, 0)].join(" "));
		let differ = 0, caught = 0, n = 0;
		for (let mph = 60; mph <= 110; mph += 5) for (let deg = 8; deg <= 60; deg += 4) for (let spray = -40; spray <= 40; spray += 10) {
			const p = tlPlay([mph, deg, spray], { bases: on(1), outs: 0, runnerError: 0 });
			if (p._primary === null) continue;
			const will = p._primary.kind !== Read.PICKUP;
			n += 1; caught += will ? 1 : 0; differ += will === (p._in_air.spare[0] >= 0) ? 0 : 1;
		}
		check("AIR what the runner watches agrees with the fielder on every ball", differ === 0 && caught > 100 && n - caught > 100, `${n} balls, ${caught} caught, ${differ} differ`);
		// He is timed against the cutoff's throw home, not one the outfielder never makes.
		const p = tlPlay(DOUBLE_TO_RIGHT, { bases: on(2), outs: 0, runnerError: 0 });
		const direct = Throw.delivery(p._next_hold(), 4, p._cover_time(4), p.t, null).t - p.t, relay = p._defense_dt(4);
		check("AIR the runner times the relay", p._cutoff !== null && Math.abs(relay - direct) > 0.05, `relay ${relay.toFixed(2)} s, direct ${direct.toFixed(2)} s`);
	} finally {
		Runners.READS_AIR = false;
	}
}

// Runners on base. TL's own cases (bases_play_cases.gd:607-1010), with the balls PR1 chose (:89-111), then every state of the
// bases and the outs over a spread of balls in the Count's park.
const HOME_RUN = [110, 28, 0], BOUNCES_OVER = [100, 28, -12]; // ruling_cases.gd:36-38
const PR1 = { DP: [103, -1, -20.5], SF360: [98, 35, -10], SF180: [60, 32, -12], DBL: [51, 24, 0], DBL1B: [50, 22, 42],
	LFL: [78, 24, -26], Q3: [56, 24, -1], ONE: [98, -1, 42.5], LEFT: [80, 4, -28] };
const on = (...held) => [1, 2, 3].map((base) => held.includes(base) ? PlayCount.RUNNER : Regulation.EMPTY);
function runnerCases() {
	const play = (row, bases, outs, extra = {}) => traced(tlPlay(row, { runnerError: 0, bases, outs, ...extra }));
	const out = (c, who) => c.events.find((e) => e.who === who && e.kind === "out");
	const safe = (c, who) => c.events.find((e) => e.who === who && e.kind === "safe");
	const is = (e, how, force, base) => e !== undefined && e.how === how && e.force === force && e.base === base;
	const story = (c) => `${c.scoring || c.result.kind}; ${c.events.map((e) => `${e.who} ${e.kind} ${e.how ?? ""} ${e.base} ${e.t.toFixed(3)}`).join(", ")}; ${
		c.throws.map((th) => `${th.by}-${th.to_base}`).join(" ")}`;
	const say = (name, ok, c) => check(`TL bases_play_cases ${name}`, ok, story(c));
	const pairs = (c) => c.throws.map((th) => [th.by, th.to_base]);

	const dp = play(PR1.DP, on(1), 0);
	say("PL-DP50 r1, nobody out: 6-4-3, both forced", is(out(dp, "r1"), "base", true, 1) && is(out(dp, "batter"), "base", true, 0)
		&& dp.scoring === "out" && deepEqual(pairs(dp), [["SS", 2], ["2B", 1]]), dp);
	const fast = play(PR1.DP, on(1), 0, { speeds: { batter: 99 } });
	say("PL-DP99 a speed-99 batter beats the relay: a fielder's choice", is(out(fast, "r1"), "base", true, 1) && !out(fast, "batter")
		&& fast.scoring === "fielders_choice", fast);
	const sf = play(PR1.SF360, on(3), 1);
	say("PL-SF r3 tags and scores on a 360 ft fly: a sacrifice fly", is(out(sf, "batter"), "caught", false, 0)
		&& safe(sf, "r3")?.base === 4 && safe(sf, "r3").t > out(sf, "batter").t && sf.scoring === "sacrifice_fly", sf);
	const short = play(PR1.SF180, on(3), 1);
	say("PL-SF180 r3 holds on a 180 ft fly", !out(short, "r3") && safe(short, "r3")?.base === 3 && short.scoring === "out", short);
	const dbl = play(PR1.DBL, on(2), 0);
	say("PL-DBL r2 doubled off second on a liner", is(out(dbl, "r2"), "appeal", false, 2) && dbl.scoring === "out", dbl);
	const dbl1 = play(PR1.DBL1B, on(1), 0);
	say("PL-DBL1B r1 doubled off by the first baseman holding him", is(out(dbl1, "r1"), "appeal", false, 1)
		&& out(dbl1, "r1").t === out(dbl1, "batter").t && dbl1.scoring === "out", dbl1);
	const lf = play(PR1.LFL, on(2), 0);
	say("PL-LF r2 gets back on a liner to left", !out(lf, "r2") && safe(lf, "r2")?.base === 2, lf);
	const q3 = play(PR1.Q3, on(1), 0);
	say("PL-Q3 r1 gets back on a liner at second", !out(q3, "r1") && safe(q3, "r1")?.base === 1 && q3.scoring === "out", q3);
	const r4 = play(PR1.ONE, on(1), 0);
	say("PL-R4 the batter first, so r1 is tagged at second", is(out(r4, "batter"), "base", true, 0) && is(out(r4, "r1"), "tag", false, 1)
		&& r4.events.indexOf(out(r4, "batter")) < r4.events.indexOf(out(r4, "r1")), r4);
	const hr = play(HOME_RUN, on(1, 2), 0);
	say("PL-HR three home at the same time, lead runner first", deepEqual(hr.events.map((e) => [e.who, e.base]), [["r2", 4], ["r1", 4], ["batter", 4]])
		&& hr.scoring === "home_run" && new Set(hr.events.map((e) => e.t)).size === 1, hr);
	const grd = play(BOUNCES_OVER, on(1), 0);
	say("PL-GRD the batter to second and r1 to third", deepEqual(grd.events.map((e) => [e.who, e.base]), [["r1", 3], ["batter", 2]])
		&& grd.scoring === "ground_rule_double", grd);
	// No two men ever stand on one base, a fast man behind a slow one.
	const cap = tlPlay(PR1.LEFT, { runnerError: 0, bases: on(1, 2), outs: 0, speeds: { r1: 99, r2: 0 } });
	let shared = 0;
	while (!cap.play_over && cap.i < Play.LIMIT_STEPS) {
		cap.step();
		const stood = cap.runners.filter((r) => !Runners.done(r) && r.on_base > 0).map((r) => r.on_base);
		shared += new Set(stood).size < stood.length ? 1 : 0;
	}
	say("PL-CAP1 a fast r1 never shares a base with a slow r2", shared === 0 && cap.play_over, { ...traced(cap) });
	// J2's award and the third out (play_resolve.gd:80-112).
	const walk = (...held) => { const a = Bases.award_first(on(...held), PlayCount.RUNNER); return [Bases.occupied(a.bases), a.scored.length]; };
	check("BASES a walk moves only forced runners", deepEqual([walk(), walk(1), walk(2), walk(3), walk(1, 3), walk(1, 2, 3)],
		[[[1], 0], [[1, 2], 0], [[1, 2], 0], [[1, 3], 0], [[1, 2, 3], 0], [[1, 2, 3], 1]]));
	const e = (who, kind, base, at, force = false) => ({ who, kind, base, t: at, force });
	const runs = (events, outs) => PlayResolve.resolve(events, outs).run_events.length;
	check("BASES a run before the third out counts, and not on a force, on the batter before first, or after it",
		deepEqual([runs([e("r3", "safe", 4, 1), e("r1", "out", 2, 2)], 2), runs([e("r3", "safe", 4, 1), e("r1", "out", 1, 2, true)], 2),
			runs([e("r3", "safe", 4, 1), e("batter", "out", 0, 2)], 2), runs([e("r1", "out", 2, 2), e("r3", "safe", 4, 3)], 2),
			runs([e("r3", "safe", 4, 1), e("batter", "out", 0, 2, true)], 1)], [1, 0, 0, 0, 1]));
}

function everyBaseState() {
	const playText = pagePlayText();
	const seen = {}, words = new Map(), bad = [];
	let plays = 0, seed = 0;
	for (const held of [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]]) {
		for (const outs of [0, 1, 2]) {
			for (const mph of [35, 62, 80, 94, 104]) {
				for (const deg of [-12, 2, 12, 24, 36, 55]) {
					for (const spray of [-38, -20, -3, 11, 29, 43]) {
						const before = on(...held);
						const r = PlayCount.simulate({ launch: kitLaunch(mph, deg, spray), t_contact: T_CONTACT, rng: mulberry32(++seed), bases: before, outs });
						plays += 1;
						const name = `${held.join("") || "-"}/${outs} ${mph}/${deg}/${spray} seed ${seed}`;
						if (r.ruling === "foul") {
							if (r.outs || r.runs || !deepEqual(r.bases_after, before)) bad.push(`${name}: a foul moved the runners`);
							continue;
						}
						const stay = Bases.occupied(r.bases_after).length;
						if (r.error) bad.push(`${name}: ${r.error}`);
						else if (r.third_out !== (outs + r.outs === 3)) bad.push(`${name}: third out ${r.third_out} at ${outs + r.outs}`);
						else if (!r.third_out && 1 + held.length !== r.outs + r.runs + stay) bad.push(`${name}: ${1 + held.length} men, ${r.outs} out, ${r.runs} in, ${stay} on`);
						else if (r.third_out && stay) bad.push(`${name}: ${stay} left on after the third out`);
						const text = playText(r);
						if (/undefined|NaN|^Out/.test(text)) bad.push(`${name}: "${text}" (${r.scoring}, ${r.out_how})`);
						const kind = text.replace(/ to (?:the )?\w+$/, "");
						words.set(kind, (words.get(kind) ?? 0) + 1);
						seen[r.scoring] = (seen[r.scoring] ?? 0) + 1;
					}
				}
			}
		}
	}
	check("BASES every state of the bases and outs: no man lost or counted twice, the words all known", bad.length === 0,
		`${plays} plays, ${bad.length} bad: ${bad.slice(0, 8).join("; ")}`);
	console.log(JSON.stringify(seen));
	for (const [text, n] of [...words].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(6), text);
}

// Godot's randi is a uint32 drawn from the injected uniform: a quarter of the way is 2^30, and it never reaches 2^32.
function rngDraws() {
	const quarter = PlayCount.Rng(() => 0.25).randi(), last = PlayCount.Rng(() => 1 - 2 ** -32).randi();
	check("RNG randi is the uniform's floor times 2^32", quarter === 1073741824 && last === 4294967295, `${quarter}, ${last}`);
}

// What the defense does with men on base, by the Count's own rules (the list at the top of tl-play.js). The bases and the times are typed here.
function menOnBase() {
	const HOME = Regulation.HOME_PLATE;
	const play = (row, bases, outs) => tlPlay(row, { runnerError: 0, bases: on(...bases), outs });
	// The base whose line from the ball the cutoff man stands on: 38% of the way there.
	const linedUpOn = (p) => {
		const ball = p._spot_targets[p._primary.fielder];
		return [1, 2, 3, HOME].filter((base) => p._cutoff.to.distance_to(ball.lerp(Field.base_pos(base), 0.38)) < 1e-6).join();
	};
	checkRow("M1 on a single to left the cutoff man lines up on the lead runner's base: third with a man on first, home with one on second or third", () => {
		// After contact the throw is at second in 5.07 s, at third in 5.38 and at home in 6.38. The man from first is at third in 7.02 s, the one from
		// second there in 3.88 and home in 7.15, the one from third home in 3.88. The batter needs 7.33 s to second: lined up on him it is second.
		const seen = [[1], [2], [3]].map((bases) => linedUpOn(play([92, 12, -20], bases, 0)));
		return [deepEqual(seen, ["3", "4", "4"]), `a man on first, second, third: base ${seen.join(", ")}`];
	});
	const homeCover = (...bases) => Defense.POSITIONS[play(GROUNDER_SS, bases, 0)._covers.get(HOME)] ?? "nobody";
	for (const [id, base, name] of [["M2", 2, "second"], ["M3", 3, "third"]]) {
		checkRow(`${id} on a grounder to short the catcher covers home with a man on ${name} only, and nobody does with a man on first only`, () => {
			const seen = [homeCover(base), homeCover(1)];
			return [deepEqual(seen, ["C", "nobody"]), `a man on ${name}: ${seen[0]}; on first: ${seen[1]}`];
		});
	}
	checkRow("M4 on a slow grounder to the right side with a man on first and two out the ball goes to first, the surest force; with one out to second", () => {
		// The ball beats the man from first to second by 0.73 s, and the batter to first by 1.20.
		const seen = [2, 1].map((outs) => {
			const p = play([70, -8, 30], [1], outs);
			while (p.decision === null && !p.play_over) p.step();
			const { by, kind, base } = p.decision;
			return { by, kind, base, out: traced(p).events.find((e) => e.kind === "out")?.who };
		});
		return [deepEqual(seen.map(({ base, out }) => [base, out]), [[1, "batter"], [2, "r1"]]),
			seen.map(({ by, kind, base, out }, i) => `${2 - i} out: ${by} ${kind} to ${base}, ${out} is out`).join("; ")];
	});
}

function main() {
	for (const part of [pitcherSet, dataChecks, readCases, playCases, rulingCases, basesPlayCases, runnerCases, airReads, everyBaseState, wallChecks, levelChecks, cutoffSelector,
		cutoffPlays, cutoffGrid, cutoffTiming, cutoffRelays, cutoffLatePickup, cutoffAfterRun, cutoffRecord, throwHeights,
		outWording, fielderJobs, menOnBase, rngDraws]) {
		try {
			part();
		} catch (e) {
			check(`${part.name} ran to its end`, false, e && e.stack ? e.stack.split("\n").slice(0, 4).join(" ") : String(e));
		}
	}
	if (failures.length === 0) {
		console.log(`PLAY: PASS ${passed()}`);
	} else {
		console.log(`PLAY: FAIL ${failures.length} of ${passed() + failures.length}: ${failures.join("; ")}`);
		process.exitCode = 1;
	}
}

main();

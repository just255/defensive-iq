// Checks the JavaScript port in tl-play.js (sub-sheet 5b): Tin League's play layer, bases empty.
// Run: node play-check.mjs   (exit 0 on PASS, 1 on any failure; last line PLAY: PASS n / PLAY: FAIL ...)
//
// DATA   the park and defense data tl-play.js embeds equal TL's data/park.json and data/defense.json.
// TL     TL's own bases-empty play cases from E:/dev/tin-league/tests/play/, run on TL's park and 90 ft bases, with the
//        cases' own rows, oracles and tolerances (each cites its source). Godot's seeded RandomNumberGenerator cannot
//        be reproduced in JS, so the seeded cases use mulberry32 with TL's seeds: they check the same properties
//        (one seed twice is identical, two seeds differ, the draw order and the class of each draw), not Godot's
//        numbers.
// LEVELS the Count's four fields (Youth, 13U, HS, MLB), seven batted balls each, through TL.Launch -> simulate with
//        TL's league-mean reactions through the seam and runner_error 0. The table is printed; a row fails only on an
//        "error" ruling, a thrown exception, a broken sample(), Field.BASE_FT not restored, or (MLB) the deep fly
//        not being a home run.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { argPage, checker, loadTL, mulberry32, pageDecl, pageLevels } from "./tl-blocks.mjs";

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
function meanReactions() {
	return Defense.POSITIONS.map((p) => (Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : RECORDED_REACT_IF_S));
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

// A play on TL's park and TL's spots (Play.make, as play_kit.gd:134-138 builds it): bases empty, a right-handed
// batter (`speeds` overrides ratings), the league-average nine; `reactions` [] draws them from `rng`.
function tlPlay(row, { reactions = meanReactions(), rng = null, runnerError = null, speeds = {} } = {}) {
	const situation = PlayCount.situation();
	Object.assign(situation.speeds, speeds);
	const state = kitLaunch(row[0], row[1], row[2]);
	return Play.make(state, T_CONTACT, situation, PlayCount.defense(), rng === null ? PlayCount.Rng(mulberry32(1)) : rng,
		reactions, runnerError);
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
// LEVELS: the Count's four fields, seven balls each; each one's backstop distance is the page's (tl-blocks'
// pageLevels, matched by label).
const PAGE_BACKSTOP_FT = Object.fromEntries(Object.values(pageLevels(PAGE)).map((l) => [l.label, l.backstopFt]));
const LEVELS = [
	["Youth", { baseFt: 70.0, wallFt: 225.0, fenceH: 3.0 }],
	["13U", { baseFt: 90.0, wallFt: 300.0, fenceH: 3.0 }],
	["HS", { baseFt: 90.0, wallFt: 380.0, fenceH: 3.0 }],
	["MLB", { baseFt: 90.0, wallFt: 400.0, fenceH: 3.0, tlSpots: true }],
].map(([label, field]) => [label, { ...field, backstopFt: PAGE_BACKSTOP_FT[label] }]);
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

function rpmOfSpin(spin) {
	return spin.length() * 60.0 / (2.0 * Math.PI);
}

// sample() over the whole play: finite positions, nine fielders, the batter; the right phase at each end.
function sampleProblem(res, launch) {
	const step = Flight.STEP / 2.0;
	for (let t = T_CONTACT - 0.1; t <= res.t_end + 0.1; t += step) {
		const s = res.sample(t);
		const pts = [s.ball, s.batter].concat(s.fielders.map((f) => f.pos));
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
	const reactions = meanReactions();
	const tlBase = Field.BASE_FT;
	console.log("");
	console.log("level  ball                  mph  deg  spray backspin  type        ruling              scoring   " +
		"bases out_how                     fielder t_ball  t_end");
	console.log("backstopFt read from the page: " + LEVELS.map(([l, f]) => l + " " + f.backstopFt).join(", "));
	let sampleCalls = 0;
	let sampleMs = 0.0;
	for (const [level, field] of LEVELS) {
		for (const [name, mph, deg, spray] of BALLS) {
			const launch = kitLaunch(mph, deg, spray);
			let res = null;
			let problem = "";
			try {
				res = PlayCount.simulate({ launch, t_contact: T_CONTACT, field, rng: mulberry32(1), reactions,
					runner_error: 0.0 });
			} catch (e) {
				problem = "threw " + (e && e.stack ? e.stack.split("\n").slice(0, 3).join(" ") : e);
			}
			if (Field.BASE_FT !== tlBase) {
				problem += ` Field.BASE_FT left at ${Field.BASE_FT}`;
			}
			if (res !== null) {
				if (res.ruling === Play.ERROR) {
					problem += ` error: ${res.error}`;
				}
				problem += sampleProblem(res, launch);
				if (level === "MLB" && name === DEEP_FLY && res.ruling !== Play.HOME_RUN) {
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
			check(`LEVEL ${level} ${name}`, problem === "", problem.trim());
		}
	}
	console.log("(t_ball: the catch / pickup / call, s after contact; t_end: the play over, s after contact; backspin: " +
		"the spin's magnitude from TL's launch_state, rpm)");
	console.log(`sample(): ${(1000.0 * sampleMs / sampleCalls).toFixed(3)} us per call over ${sampleCalls} calls`);
	// The page's seeded path: the same seed twice is the same play; the nine reactions drawn through Box-Muller.
	const seededRun = (seed) => PlayCount.simulate({ launch: kitLaunch(95.0, 32.0, 0.0), t_contact: T_CONTACT,
		field: LEVELS[1][1], rng: mulberry32(seed) });
	const a = seededRun(SEED_A);
	const b = seededRun(SEED_A);
	check("LEVEL simulate with a seeded rng: one seed twice gives the same play",
		a.ruling === b.ruling && a.t_end === b.t_end && a.fielder === b.fielder, `${a.ruling} by ${a.fielder}`);
}

// SHEET-19 F1. The fingerprint covers the unchanged rulings, events, throws and ground positions
// at every frame and half-frame of the two PL-63 plays.
function playFingerprint(play, samples) {
	const number = (key, value) => typeof value === "number" ? Number(value.toFixed(9)) : value;
	return createHash("sha256").update(JSON.stringify([
		play.ruling, play.scoring, play.out_how, play.fielder, play.t_ball, play.t_end, play.events, play.throws,
		samples.map(([t, s]) => [t, s.ball.x, s.ball.z, s.holder, s.phase]),
	], number)).digest("hex");
}

function throwHeights() {
	const levels = pageDecl(PAGE, "LEVELS", { IN: 0.0254 });
	const playField = pageDecl(PAGE, "playField", {
		LEVELS: levels, FENCE_H: pageDecl(PAGE, "FENCE_H"), playerScale: pageDecl(PAGE, "playerScale"),
	});
	const cases = [
		["youth", 1.292087, 1.027536, "55d9804b4e41619464174792970c7e9abcb1e8d421471edc88ed3c50cacbd645"],
		["13u", 1.404068, 1.663432, "3fae50a2d4c7ee91f03cc3aa254f6475c646764c1a5b9b1ceba3c76f9b379c88"],
	];
	const launch = kitLaunch(...GROUNDER_SS);
	const playOn = (field, state = launch) => PlayCount.simulate({ launch: state, t_contact: T_CONTACT, field,
		reactions: meanReactions(), runner_error: 0.0, rng: mulberry32(1) });
	const fmt = (n) => n.toFixed(6);
	const near = (a, b) => Math.abs(a - b) < 1e-6;
	for (const [key, hand, rise, before] of cases) {
		const level = levels[key];
		const play = playOn(playField(level));
		const sampleAt = (t) => play.sample(t).ball.y;
		const th = play.throws.find((th) => th.to_base === 1);
		if (!th) {
			check(`F1 ${level.label} PL-63 throws to first`, false);
			continue;
		}
		const flight = th.arrive_t - th.release_t;
		const quarter = sampleAt(th.release_t + flight / 4) - hand;
		const halfway = sampleAt(th.release_t + flight / 2) - hand;
		const held = (play.t_ball + th.release_t) / 2;
		const hands = [play.t_ball, held, th.release_t, th.arrive_t, th.held_t].map(sampleAt);
		const beforePickup = play.sample(play.t_ball - Flight.STEP / 2);
		check(`F1 ${level.label} PL-63 free-ball sample immediately before pickup`,
			beforePickup.holder === "" && beforePickup.phase === "ground" && beforePickup.ball.y === 0.01,
			`${beforePickup.phase} at y ${fmt(beforePickup.ball.y)} m`);
		check(`F1 ${level.label} PL-63 held, release and arrival height; quarter and halfway arc`,
			play.sample(held).holder !== "" && hands.every((y) => near(y, hand))
			&& near(quarter, 0.75 * rise) && near(halfway, rise),
			`hands ${hands.map(fmt).join("/")}, quarter +${fmt(quarter)}, halfway +${fmt(halfway)} m, flight ${fmt(flight)} s`);
		const step = Flight.STEP / 2;
		const samples = Array.from({ length: Math.round((play.t_end - T_CONTACT) / step) + 1 }, (_, i) => {
			const t = T_CONTACT + i * step;
			return [t, play.sample(t)];
		});
		const fingerprint = playFingerprint(play, samples);
		check(`F1 ${level.label} PL-63 baseline rulings, events, times and x/z`, fingerprint === before,
			`${play.out_how} to ${play.fielder}, ball/end times ${fmt(play.t_ball)}/${fmt(play.t_end)}, ${fingerprint}`);
	}
	const field = playField(levels["13u"]);
	const carry = playOn(field, kitLaunch(70.0, -8.0, 40.0));
	const early = carry.sample(carry.t_ball + 0.1);
	const late = carry.sample(carry.t_ball + 0.3);
	const distance = Math.hypot(late.ball.x - early.ball.x, late.ball.z - early.ball.z);
	check("F1 13U first baseman carries the ball at hand height",
		carry.out_how === "out unassisted at first" && early.holder === "1B" && late.holder === "1B" &&
		distance > 0 && near(early.ball.y, cases[1][1]) && near(late.ball.y, cases[1][1]),
		`moved ${fmt(distance)} m at y ${fmt(early.ball.y)}/${fmt(late.ball.y)} m`);
	const { playerScale, ...unscaled } = field;
	const direct = playOn(unscaled, kitLaunch(70.0, -8.0, 40.0));
	const directHeight = direct.sample(direct.t_ball + 0.1).ball.y;
	check("F1 direct simulate caller defaults to full hand height", near(directHeight, 1.584960), `${fmt(directHeight)} m`);
}

function outWording() {
	const scope = Object.fromEntries(["CATCH_NAMES", "POSITION_NAMES"].map((name) => [name, pageDecl(PAGE, name)]));
	const playText = pageDecl(PAGE, "playText", scope);
	const positions = [
		["P", "pitcher"], ["C", "catcher"], ["1B", "first base"], ["2B", "second base"], ["3B", "third base"],
		["SS", "shortstop"], ["LF", "left field"], ["CF", "center field"], ["RF", "right field"],
	];
	const caught = [["line_drive", "Lined"], ["ground_ball", "Lined"], ["fly_ball", "Flied"], ["popup", "Popped"]];
	const cases = [
		...caught.flatMap(([ball_type, verb]) => positions.map(([fielder, name]) =>
			[{ out_how: "caught", ball_type, fielder }, `${verb} out to ${name}`])),
		[{ out_how: "thrown out at first", fielder: "SS", throws: [{ to_base: 1, by: "3B" }] }, "Grounded out to shortstop"],
		[{ out_how: "thrown out at first", fielder: "", throws: [
			{ to_base: 1, by: "3B" }, { to_base: 1, by: "2B" }, { to_base: 2, by: "RF" },
		] }, "Grounded out to second base"],
		[{ out_how: "out unassisted at first", fielder: "CF" }, "Grounded out to center field, unassisted"],
		[{ out_how: "caught", ball_type: "fly_ball", fielder: "" }, "Flied out to a fielder"],
		[{ out_how: "thrown out at first", fielder: "", throws: [] }, "Grounded out to a fielder"],
		[{ out_how: "thrown out at second" }, "Out: thrown out at second"],
		[{ ruling: "error" }, "Play not decided"],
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
	const field = { baseFt: 90.0, wallFt: 400.0, tlSpots: true, fenceH: 3.0, backstopFt: 60.0 };
	const share = (mph, deg) => {
		let mine = 0;
		for (let seed = 1; seed <= SEEDS; seed++) {
			const play = PlayCount.simulate({ launch: kitLaunch(mph, deg, 0.0), t_contact: T_CONTACT, field, rng: mulberry32(seed) });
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
function main() {
	for (const part of [pitcherSet, dataChecks, readCases, playCases, rulingCases, basesPlayCases, levelChecks, throwHeights, outWording]) {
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

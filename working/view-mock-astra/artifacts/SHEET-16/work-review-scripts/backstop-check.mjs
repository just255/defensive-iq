// Checks the backstop behind home plate in the page's physics park (SHEET-9 phase 2, plan-9-p2 "The checks"): each
// level's distance read from the page (K0), a ball that reaches the backstop rebounds and stops (K1), one over the net
// is out of play (K2), the strip behind it is out of the field (K3, K4), park_of needs the distance (K5), TL's park
// unchanged by the move into ParkGeom (K6), and the stand behind home is Astra's park-home.js, with no retyped size or
// step (K7, K8), and the physics park's net is as high as SHEET-9 orders (K9).
// Run: node backstop-check.mjs [page]   (page defaults to the index.html beside this file; exit 0 on PASS, 1 on any
// failure; one [PASS]/[FAIL] line per row K0-K9, last line BACKSTOP: PASS n / BACKSTOP: FAIL <rows>)
//
// Every size, height and formula comes from the page (its LEVELS, FENCE_H, PARK_JSON and TL's members); the launch
// is the page's own Launch.launch_velocity. K9's expected height is the sheet's (backstop-sheet.mjs), never the
// page's. Each sweep prints how many flights or steps it ran.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { BACKSTOP_SHEET_FT } from "./backstop-sheet.mjs";
import { argPage, checker, loadTL, pageLevels, pageNumber } from "./tl-blocks.mjs";

const PAGE = argPage();
const BLOCKS = ["tl-physics", "tl-play"];
// K6's reference: the page before the backstop (SHEET-8's delivery).
const REFERENCE_PAGE = new URL("index-v8.html", import.meta.url);
// K8's reference: Astra's stand behind home, the file beside this script.
const PARK_HOME_FILE = new URL("park-home.js", import.meta.url);

const TL = loadTL(BLOCKS, PAGE);
const { Ball, Vec2, Vec3 } = TL;
const { BACKSTOP, DATA, TL_PARK, park_of } = TL.PlayCount;
const BALL_R = TL.Bat.BALL_R;

// K0, K3, K9: an exact value, to rounding.
const EXACT_TOL = 1e-9;
// K1: the wall event's z against D - (BALL_R + BALL_CLEAR).
const WALL_Z_TOL = 1e-6;
// Where every flight starts (m) and its launch: spray in deg from center field, 180 straight back at the backstop.
const START = new Vec3(0, 1, 0);
const SPRAY_BACK = 180;
// K1/K2: the speed sweep (mph) and each row's launch angle (deg up).
const SWEEP_MPH = { from: 10, to: 90, step: 0.5 };
const K1_UP = 30;
const K2_UP = 60;
// K3 and K5's level: the page's LEVELS key.
const K3_LEVEL = "13u";
// K4: the grid of launches flown at every level.
const K4_MPH = { from: 20, to: 90, step: 10 };
const K4_UP = { from: 20, to: 80, step: 10 };
const K4_SPRAY = { from: 140, to: 220, step: 10 };
// K6: a LATTICE x LATTICE lattice of points on [-LATTICE_HALF, LATTICE_HALF]^2 (m), and its preconditions.
const LATTICE = 13;
const LATTICE_HALF = 80;
const K6_MIN_NON_NULL = 50;
const K6_MIN_EDGES = 5;
// K7: the backstop's sizes in m (PARK_JSON's 40 ft and 4 ft, 24 ft, 80 ft) that parkHome must read, never type, and
// STAND_STEP's rise and run typed as numbers.
const K7_SIZES = ["12.192", "1.2192", "7.3152", "24.384"];
const K7_STEP_NUMBER = /(^|[^0-9])0?\.(34|81)([^0-9]|$)/;
const K7_READS_STEP = "const step=STAND_STEP.rise, run=STAND_STEP.run";
const K7_TYPED_STEP = "step=.34, run=.81";
// The first and last lines of parkHome's text (K7, K8).
const PARK_HOME_FIRST = "function parkHome(kit) {";
const PARK_HOME_LAST = "}";

const { row, passed, failures } = checker();

// from, from + step, ... up to `to`.
function steps({ from, to, step }) {
	const list = [];
	for (let v = from; v <= to; v += step) {
		list.push(v);
	}
	return list;
}

// Half the length of PARK_JSON's foul-wall edge of kind backstop, from the data (never BACKSTOP.halfWidth).
function backstopHalfWidth() {
	const park = DATA.park;
	const k = park.foul_wall_kind.indexOf(TL_PARK.BACKSTOP);
	if (k < 0) {
		throw new Error("PARK_JSON.foul_wall_kind has no " + TL_PARK.BACKSTOP + " edge");
	}
	const [a, b] = [park.foul_wall[k], park.foul_wall[k + 1]];
	return Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
}

// One flight in still air from START at `mph`, `upDeg` up, `sprayDeg` round: its states and its events, each event
// once, in order.
function flyFrom(park, mph, upDeg, sprayDeg) {
	const velocity = TL.Launch.launch_velocity(mph, upDeg, sprayDeg);
	const states = Ball.fly(Ball.start(START, velocity, Vec3.ZERO), TL.Air.still(), null, park);
	const events = [];
	for (const st of states) {
		for (const e of st.events || []) {
			if (!events.includes(e)) {
				events.push(e);
			}
		}
	}
	return { states, events };
}

// The height at z = D, linear between the last state with z <= D and the first with z > D; null if none passes D.
function crossingHeight(states, D) {
	const i = states.findIndex((st) => st.pos.z > D);
	if (i < 1) {
		return null;
	}
	const a = states[i - 1].pos;
	const b = states[i].pos;
	return a.y + ((b.y - a.y) * (D - a.z)) / (b.z - a.z);
}

// Is ground point (x, z) in the strip behind the backstop (open, as the page's)?
function inStrip(pos, D, hw) {
	return Math.abs(pos.x) < hw && pos.z > D;
}

// The page's `parkHome` function: from the line PARK_HOME_FIRST to the first following line PARK_HOME_LAST.
function parkHomeText(text) {
	const lines = text.split("\n");
	const first = lines.indexOf(PARK_HOME_FIRST);
	if (first < 0) {
		throw new Error(`no line "${PARK_HOME_FIRST}"`);
	}
	const last = lines.indexOf(PARK_HOME_LAST, first + 1);
	if (last < 0) {
		throw new Error(`no line "${PARK_HOME_LAST}" after "${PARK_HOME_FIRST}"`);
	}
	return lines.slice(first, last + 1).join("\n");
}

// How many times `needle` occurs in `text`.
function occurrences(text, needle) {
	return text.split(needle).length - 1;
}

// K0: the page's levels, each with its field and park.
function k0Levels() {
	let levels = null;
	row("K0 levels read from the page", () => {
		const rows = Object.entries(pageLevels(PAGE));
		const fenceH = pageNumber(PAGE, "FENCE_H");
		levels = rows.map(([key, lv]) => {
			const field = { baseFt: lv.baseFt, wallFt: lv.wallFt, backstopFt: lv.backstopFt, fenceH };
			const park = park_of(field);
			return { key, row: lv, label: lv.label, field, park, D: park.FOUL_WALL[0].y };
		});
		const ok = levels.length === 4 && levels.every((lv) => lv.field.backstopFt > 0
			&& Math.abs(lv.D - lv.field.backstopFt / TL.Units.M_TO_FT) <= EXACT_TOL);
		const detail = levels.map((lv) => `${lv.label} backstopFt ${lv.field.backstopFt} D ${lv.D.toFixed(4)}`);
		return [ok, `${levels.length} levels, fenceH ${fenceH}: ${detail.join(", ")}`];
	});
	return levels;
}

// K1: 30 deg up, straight back; the first speed whose first wall event is between the padding's top and the net's.
function k1Wall(level) {
	row(`K1 wall ${level.label}`, () => {
		const { park, D } = level;
		const wallZ = D - (BALL_R + TL.Surface.BALL_CLEAR);
		for (const mph of steps(SWEEP_MPH)) {
			const { states, events } = flyFrom(park, mph, K1_UP, SPRAY_BACK);
			const wall = events.find((e) => e.kind === Ball.WALL);
			if (!wall || !(wall.pos.y > BACKSTOP.wallH + BALL_R && wall.pos.y < BACKSTOP.netH - BALL_R)) {
				continue;
			}
			const walls = events.filter((e) => e.kind === Ball.WALL).length;
			const lastEvent = events[events.length - 1];
			const lastZ = states[states.length - 1].pos.z;
			const ok = walls === 1 && Math.abs(wall.pos.z - wallZ) <= WALL_Z_TOL && lastEvent.kind === Ball.STOPPED
				&& lastZ < D;
			return [ok, `${mph} mph, wall y ${wall.pos.y.toFixed(3)} z ${wall.pos.z} vs D-(R+clear) ${wallZ}, `
				+ `${walls} wall events, last ${lastEvent.kind} at z ${lastZ.toFixed(3)} (D ${D.toFixed(4)})`];
		}
		return [false, `no speed up to ${SWEEP_MPH.to} mph puts the first wall event in (wallH + R, netH - R)`];
	});
}

// K2: 60 deg up, straight back; the first speed that crosses the backstop's line over the net.
function k2Net(level, hw) {
	row(`K2 net ${level.label}`, () => {
		const { park, D } = level;
		for (const mph of steps(SWEEP_MPH)) {
			const { states, events } = flyFrom(park, mph, K2_UP, SPRAY_BACK);
			const y = crossingHeight(states, D);
			if (y === null || !(y > BACKSTOP.netH + BALL_R)) {
				continue;
			}
			const lastEvent = events[events.length - 1];
			const last = states[states.length - 1];
			const ok = lastEvent.kind === Ball.OUT_OF_PLAY && last.out_mode === Ball.OUT_NET && last.pos.z > D
				&& Math.abs(last.pos.x) < hw;
			return [ok, `${mph} mph, crossing y ${y.toFixed(3)}, last ${lastEvent.kind} out_mode ${last.out_mode} `
				+ `at x ${last.pos.x.toFixed(2)} z ${last.pos.z.toFixed(2)} (D ${D.toFixed(4)}, hw ${hw})`];
		}
		return [false, `no speed up to ${SWEEP_MPH.to} mph crosses D above netH + R`];
	});
}

// K3: the 13U park's field rule at the strip, one row per case.
function k3Strip(level, hw) {
	const { park, D } = level;
	const nearest = [
		["(0, D+1) -> (0, D)", new Vec2(0, D + 1), new Vec2(0, D)],
		["(hw-.192, D+5) -> (hw, D+5)", new Vec2(hw - 0.192, D + 5), new Vec2(hw, D + 5)],
		["(hw-.192, D+.1) -> (hw-.192, D)", new Vec2(hw - 0.192, D + 0.1), new Vec2(hw - 0.192, D)],
		["tie (hw-.5, D+.5) -> (hw-.5, D)", new Vec2(hw - 0.5, D + 0.5), new Vec2(hw - 0.5, D)],
	];
	for (const [name, p, want] of nearest) {
		row(`K3 ${level.label} nearest_in_field ${name}`, () => {
			const got = park.nearest_in_field(p);
			const ok = Math.abs(got.x - want.x) <= EXACT_TOL && Math.abs(got.y - want.y) <= EXACT_TOL;
			return [ok, `got (${got.x}, ${got.y}), want (${want.x}, ${want.y})`];
		});
	}
	const inField = [
		["(hw, D+5) true", new Vec2(hw, D + 5), true],
		["(0, D+1) false", new Vec2(0, D + 1), false],
	];
	for (const [name, p, want] of inField) {
		row(`K3 ${level.label} in_field ${name}`, () => {
			const got = park.in_field(p);
			return [got === want, `got ${got}`];
		});
	}
}

// K4: a grid of launches; no ball may come to rest in the strip unless it is out of play.
function k4Sweep(level, hw) {
	row(`K4 sweep ${level.label}`, () => {
		const { park, D } = level;
		let flights = 0;
		let walls = 0;
		let nets = 0;
		let resting = 0;
		let beside = 0;
		for (const mph of steps(K4_MPH)) {
			for (const up of steps(K4_UP)) {
				for (const spray of steps(K4_SPRAY)) {
					const { states, events } = flyFrom(park, mph, up, spray);
					const lastEvent = events[events.length - 1];
					const last = states[states.length - 1];
					const out = lastEvent !== undefined && lastEvent.kind === Ball.OUT_OF_PLAY;
					flights += 1;
					walls += events.some((e) => e.kind === Ball.WALL) ? 1 : 0;
					nets += out && last.out_mode === Ball.OUT_NET ? 1 : 0;
					resting += inStrip(last.pos, D, hw) && !out ? 1 : 0;
					beside += last.pos.z > D && Math.abs(last.pos.x) >= hw ? 1 : 0;
				}
			}
		}
		return [resting === 0 && walls >= 1 && nets >= 1, `${flights} flights, ${walls} with a wall event, `
			+ `${nets} net outs, ${resting} resting in the strip, ${beside} beside it`];
	});
}

// K9: the physics park's net height (NET_H, read from park_of as K0 reads FOUL_WALL) is the sheet's, in m.
function k9NetHeight(level) {
	row(`K9 net height ${level.label}`, () => {
		const want = BACKSTOP_SHEET_FT.net / TL.Units.M_TO_FT;
		const got = level.park.NET_H;
		return [Math.abs(got - want) <= EXACT_TOL, `NET_H ${got} m, sheet ${BACKSTOP_SHEET_FT.net} ft = ${want} m`];
	});
}

// K5: park_of without the distance throws, naming it.
function k5NoDistance(field13u) {
	row("K5 park_of needs backstopFt", () => {
		const { backstopFt, ...rest } = field13u;
		try {
			park_of(rest);
		} catch (e) {
			const message = String(e && e.message);
			return [message.includes("backstopFt"), `threw: ${message}`];
		}
		return [false, `park_of(${JSON.stringify(rest)}) did not throw (the row's backstopFt was ${backstopFt})`];
	});
}

// K6: TL's park's foul crossings on the page against the reference page's, over every ordered pair of lattice points.
function k6TlPark() {
	row("K6 TL_PARK.foul_crossing equals index-v8's", () => {
		const reference = loadTL(BLOCKS, REFERENCE_PAGE).PlayCount.TL_PARK;
		const coords = steps({ from: 0, to: LATTICE - 1, step: 1 })
			.map((i) => -LATTICE_HALF + (2 * LATTICE_HALF * i) / (LATTICE - 1));
		const points = coords.flatMap((x) => coords.map((z) => new Vec2(x, z)));
		let count = 0;
		let nonNull = 0;
		let differ = 0;
		const edges = new Set();
		for (const a of points) {
			for (const b of points) {
				if (a === b) {
					continue;
				}
				const got = TL_PARK.foul_crossing(a, b);
				const want = reference.foul_crossing(a, b);
				count += 1;
				if (got !== null) {
					nonNull += 1;
					edges.add(got.edge);
				}
				const same = got === null ? want === null : want !== null && got.edge === want.edge && got.t === want.t;
				differ += same ? 0 : 1;
			}
		}
		const ok = differ === 0 && nonNull >= K6_MIN_NON_NULL && edges.size >= K6_MIN_EDGES;
		return [ok, `${count} steps, ${nonNull} non-null, ${edges.size} edges with a non-null, ${differ} differ`];
	});
}

// K7: parkHome reads the backstop's sizes and STAND_STEP, and the bleachers read STAND_STEP.
function k7NoRetyped(text) {
	row("K7 parkHome holds no retyped size or step", () => {
		const hits = [];
		parkHomeText(text).split("\n").forEach((line, i) => {
			if (K7_SIZES.some((size) => line.includes(size)) || K7_STEP_NUMBER.test(line)) {
				hits.push(`parkHome line ${i + 1}: ${line.trim()}`);
			}
		});
		return [hits.length === 0, hits.length ? hits.join(" ; ") : "0 hits"];
	});
	row("K7 bleachers reads STAND_STEP", () => {
		const reads = occurrences(text, K7_READS_STEP);
		const typed = occurrences(text, K7_TYPED_STEP);
		const detail = `"${K7_READS_STEP}" ${reads} (want 1), "${K7_TYPED_STEP}" ${typed} (want 0)`;
		return [reads === 1 && typed === 0, detail];
	});
}

// K8: the page's parkHome is park-home.js's, byte for byte.
function k8ParkHome(text) {
	row("K8 the page's parkHome is park-home.js's", () => {
		const page = parkHomeText(text);
		const file = parkHomeText(readFileSync(PARK_HOME_FILE, "utf8"));
		const md5 = (s) => createHash("md5").update(s).digest("hex");
		const [pageLines, fileLines] = [page.split("\n"), file.split("\n")];
		let detail = `page md5 ${md5(page)} ${pageLines.length} lines, park-home.js md5 ${md5(file)} `
			+ `${fileLines.length} lines`;
		if (page !== file) {
			const i = pageLines.findIndex((line, j) => line !== fileLines[j]);
			const at = i < 0 ? pageLines.length : i;
			detail += `; first differing line ${at + 1}: page "${pageLines[at]}" file "${fileLines[at]}"`;
		}
		return [page === file, detail];
	});
}

const levels = k0Levels();
if (levels) {
	const hw = backstopHalfWidth();
	for (const level of levels) {
		k1Wall(level);
	}
	for (const level of levels) {
		k2Net(level, hw);
	}
	const level13u = levels.find((lv) => lv.key === K3_LEVEL);
	k3Strip(level13u, hw);
	for (const level of levels) {
		k4Sweep(level, hw);
	}
	k5NoDistance(level13u.row);
	for (const level of levels) {
		k9NetHeight(level);
	}
}
k6TlPark();
const pageText = readFileSync(PAGE, "utf8");
k7NoRetyped(pageText);
k8ParkHome(pageText);

console.log("BACKSTOP: " + (failures.length ? "FAIL " + failures.join(", ") : "PASS " + passed()));
process.exitCode = failures.length ? 1 : 0;

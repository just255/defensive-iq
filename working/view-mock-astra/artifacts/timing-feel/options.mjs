// Checks the Count's stats files (SHEET-11, plan-11 section 7b) run in ONE vm context with the page's TL blocks, the
// way the page loads them: S0 the page values the stats read and the page readers' throw contracts, S1 the record,
// S2 the store, S3 the filter, T6 the owner's swing at the page's scales (SHEET-17); S4-S9 the math and text against
// the lead's hand count of a fixture (S4 outcomes, summary and decisions, S5 zones, S6 timing, S7 aim, S8 spray, S9
// by count).
// Run: node stats-check.mjs [page]   (page defaults to the index.html beside this file; the stats files are read
// from the page's folder; exit 0 on PASS, 1 on any failure; one [PASS]/[FAIL] line per row, last line
// STATS: PASS n / STATS: FAIL <rows>)
//
// Expected values are the plan's literals, times and records written here, or the page's own objects the record
// copies (read through the page's own functions) - never read from the stats files under test.

import { readFileSync } from "node:fs";
import vm from "node:vm";
import { argPage, checker, loadPage, pageDecl } from "../tl-blocks.mjs";

const PAGE = argPage();
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching"];
// The stats files in the page's load order (plan-11 1a.1: record, store, filter, math, text, kit, zones, timing,
// spray, aim, log, summary, count, panel): the ones that exist so far. Each later builder appends its own.
const STATS_FILES = [];
// The lead's hand count (../build-11/lead-handcount.py): its `params` are the page values it was counted with, its
// `cases` every number S4-S9 compare, counted from its fixture's records.
const EXPECTED = JSON.parse(readFileSync(new URL("../build-11/stats-expected.json", import.meta.url), "utf8"));
const FIXTURE = JSON.parse(readFileSync(new URL("../build-11/stats-fixture.json", import.meta.url), "utf8"));

// S0: a number read from the page equals the hand count's within this (BALL_R / IN is a float quotient).
const PARAM_TOL = 1e-9;
// S1: a rounded field may differ from its source by half its last place plus this, and must sit on that place
// (its value times 10^places within ON_PLACE_TOL of a whole number).
const HALF_PLACE_TOL = 1e-9;
const ON_PLACE_TOL = 1e-6;
// S4-S9: a number equals the hand count's within this (the same sums in the same order; atan2 and hypot may differ
// from Python's in the last bits).
const NUM_TOL = 1e-9;

const { row, passed, failures } = checker();
const context = loadPage(BLOCKS, PAGE, STATS_FILES);
const { TL, CountStats } = context;

const IN = pageDecl(PAGE, "IN");
const ZONE_WIDTH_IN = pageDecl(PAGE, "ZONE_WIDTH_IN");
const LEVELS = pageDecl(PAGE, "LEVELS", { IN });
const PITCH_TYPES = pageDecl(PAGE, "PITCH_TYPES");
const BATTER = pageDecl(PAGE, "BATTER");
const CONTACT_POSE_MS = pageDecl(PAGE, "CONTACT_POSE_MS");

// [ok, detail]: `call` must throw, with a message holding every string of `parts`.
function throwsWith(call, parts) {
	let value;
	try {
		value = call();
	} catch (e) {
		const lacks = parts.filter((part) => !String(e.message).includes(part));
		return [lacks.length === 0, lacks.length === 0 ? e.message : `message lacks ${lacks.join(", ")}: ${e.message}`];
	}
	return [false, `returned ${typeof value} instead of throwing`];
}

// Runs `body` with `ctx`'s console swapped for one that keeps each error, warning and log line, then restores it.
function captured(body, ctx = context) {
	const said = { error: [], warn: [], log: [] };
	const saved = ctx.console;
	const keep = (list) => (...args) => list.push(args.join(" "));
	ctx.console = { error: keep(said.error), warn: keep(said.warn), log: keep(said.log) };
	try {
		said.value = body();
	} finally {
		ctx.console = saved;
	}
	return said;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// A copy of `object` without its field `key`.
const without = (object, key) => Object.fromEntries(Object.entries(object).filter(([k]) => k !== key));

// ---- S0: the page values the stats read are the ones the hand count used (re-run lead-handcount.py if not) ----
const PARAMS = {
	onTimeMs: () => pageDecl(PAGE, "ON_TIME_MS"),
	hardHitMph: () => pageDecl(PAGE, "HARD_HIT_MPH"),
	strikesForOut: () => TL.Count.STRIKES_FOR_OUT,
	ballRIn: () => pageDecl(PAGE, "BALL_R", { IN, ZONE_WIDTH_IN }) / IN,
	bats: () => BATTER.bats,
	foulLineDeg: () => TL.Field.FOUL_LINE_DEG,
	pitchTypes: () => PITCH_TYPES.map((type) => [type.kind, type.name]),
};
row("S0 every param of stats-expected.json has a page reader", () => {
	const keys = Object.keys(EXPECTED.params);
	const unread = keys.filter((key) => !Object.hasOwn(PARAMS, key));
	return [keys.length > 0 && unread.length === 0, `${keys.length} params, unread: [${unread}]`];
});
for (const [name, want] of Object.entries(EXPECTED.params)) {
	row(`S0 param ${name}`, () => {
		const got = PARAMS[name]();
		const ok = typeof want === "number" ? Math.abs(got - want) <= PARAM_TOL : same(got, want);
		return [ok, `page ${JSON.stringify(got)}, hand count ${JSON.stringify(want)}`];
	});
}
// The readers' throw contracts (plan-11 2b). LATE_TAP_MS reads TL, which an empty scope lacks.
row("S0 pageDecl of a name the page lacks throws naming it",
	() => throwsWith(() => pageDecl(PAGE, "NO_SUCH_NAME"), ["NO_SUCH_NAME"]));
row("S0 pageDecl of LATE_TAP_MS without TL throws naming it and the error",
	() => throwsWith(() => pageDecl(PAGE, "LATE_TAP_MS"), ["LATE_TAP_MS", "TL is not defined"]));
row("S0 loadPage of a block the page lacks throws naming it",
	() => throwsWith(() => loadPage(["no-such-block"], PAGE), ["no-such-block"]));
row("S0 loadPage of a file the page's folder lacks throws naming it",
	() => throwsWith(() => loadPage(["tl-physics"], PAGE, ["no-such-file.js"]), ["no-such-file.js"]));

// The `page` the panel is handed at mount (plan-11 1b), the keys the filter, math and text read: S0's own reads,
// and the page's fieldOfBearing.
const PANEL_PAGE = {
	levels: LEVELS,
	pitchTypes: PITCH_TYPES,
	onTimeMs: PARAMS.onTimeMs(),
	hardHitMph: PARAMS.hardHitMph(),
	ballRIn: PARAMS.ballRIn(),
	bats: PARAMS.bats(),
	fieldOfBearing: pageDecl(PAGE, "fieldOfBearing", { TL }),
};

// ---- S1: the record of six page-shaped pitches (plan-11 7b "S1 record") ----
// The builders are the page's own: index.html's `throwPitch` (the pitch and its path) and `swingAt` (the swing: the
// raw tap, the judged contact CONTACT_POSE_MS later, TL.Contact.resolve), each read with pageDecl and handed what it
// reads. `TL` is this context's, so swingType's `TL.Swing.TYPES[key] ??=` lands where Contact.resolve reads it.
const PLATE_W = pageDecl(PAGE, "PLATE_W", { ZONE_WIDTH_IN, IN });
const PLATE_DEPTH = pageDecl(PAGE, "PLATE_DEPTH", { ZONE_WIDTH_IN, IN });
const CATCH_DEPTH = pageDecl(PAGE, "CATCH_DEPTH", { IN });
const zoneOf = pageDecl(PAGE, "zoneOf", { PLATE_W });
const cellOf = pageDecl(PAGE, "cellOf");
const plateTarget = pageDecl(PAGE, "plateTarget", { TL, cellOf, zoneOf });
const inCallZone = pageDecl(PAGE, "inCallZone", { TL, plateTarget, zoneOf });
const toTL = pageDecl(PAGE, "toTL", { TL, PLATE_DEPTH });
// The one stand-in: the page's `v` makes a THREE.Vector3 (a CDN module node lacks); fromTL, toTL, throwPitch and
// swingAt read only x, y, z and distanceTo, and this distance is TL's own distance_to.
const v = (x, y, z) => Object.assign(new TL.Vec3(x, y, z), { distanceTo(o) { return this.distance_to(o); } });
const fromTL = pageDecl(PAGE, "fromTL", { v, PLATE_DEPTH });
const throwPitch = pageDecl(PAGE, "throwPitch", { TL, plateTarget, toTL, fromTL, CATCH_DEPTH, PLATE_DEPTH });
const swingType = pageDecl(PAGE, "swingType", { TL });
const batterFor = pageDecl(PAGE, "batterFor", { BATTER, IN, TL });
const swingAt = pageDecl(PAGE, "swingAt", { TL, CONTACT_POSE_MS, IN, swingType, zoneOf, batterFor });
// The page's own pitch maker (SHEET-12: Tin's rated pitcher throws each pitch, and his effort sets its speed), read
// with what it reads, so S1's pitches are thrown at speeds the page throws (orchestrator ruling 2b,
// ../build-11/orchestrator-rulings.md). `seed` is the page's `?seed=` value, fixed here.
const PITCH_BASES = pageDecl(PAGE, "PITCH_BASES", { TL });
const makePitch = pageDecl(PAGE, "makePitch", {
	TL, seed: "stats-s1", seededRandom: pageDecl(PAGE, "seededRandom"), zoneOf,
	pitchesOf: pageDecl(PAGE, "pitchesOf", { PITCH_TYPES }),
	PITCHER_CARD: pageDecl(PAGE, "PITCHER_CARD",
		{ TL, PITCH_TYPES, PITCHER_CONTROL: pageDecl(PAGE, "PITCHER_CONTROL") }),
	PITCHER_TIREDNESS: pageDecl(PAGE, "PITCHER_TIREDNESS"), METER_DIALS: pageDecl(PAGE, "METER_DIALS", { TL }),
	PITCH_BASES, BATTER, PITCH_TYPES, pitchXY: pageDecl(PAGE, "pitchXY"), inCallZone,
	pitchLeverage: pageDecl(PAGE, "pitchLeverage", { TL, PITCH_BASES }),
});
// The first pitch numbers searched for a page pitch of the wanted kind (a level throws 2 or 3 kinds).
const MAX_PITCH_NUMBER = 40;
// Passed explicitly to throwPitch, inCallZone and swingAt, so their `level = L` default is never evaluated.
const LEVEL_KEY = "13u";
const LEVEL = LEVELS[LEVEL_KEY];
// The fixture moment every S1 and S2 record is made at (ms since epoch).
const AT = Date.UTC(2026, 11, 15, 20, 0, 0);

// A page-shaped pitch of PITCH_TYPES[type] at the Count's (x, y) (makePitch's fields), thrown from TL's own release
// point for the page's right-handed pitcher. Its speed is the page's own: makePitch's at `balls`-`strikes`, from the
// first pitch number whose kind is `type`'s; only the location is the fixture's.
function pitchOf(type, x, y, balls, strikes) {
	const kind = PITCH_TYPES[type].kind;
	let made = null;
	for (let number = 1; number <= MAX_PITCH_NUMBER && made === null; number++) {
		const p = makePitch(LEVEL, balls, strikes, number);
		made = p.type.kind === kind ? p : null;
	}
	if (made === null) {
		throw new Error(`S1: makePitch threw no ${kind} at ${balls}-${strikes} in pitches 1-${MAX_PITCH_NUMBER}`);
	}
	const pitch = { type: made.type, speed: made.speed, x, y };
	pitch.inZone = inCallZone(pitch, LEVEL);
	return throwPitch(pitch, fromTL(TL.Field.release_point(TL.Field.RIGHT)), LEVEL);
}
// The tap's miss and the timing's slide as the player made them, which S1's classes are stated at (SHEET-17).
const REAL_SCALES = { tap: 1, slide: 1 };
// The page's swing at `pitch` whose judged contact is `dt` ms late, the tap `dx`, `dy` inches off the crossing.
function swingOf(pitch, [dt, dx, dy], scales = REAL_SCALES, level = LEVEL) {
	const c = pitch.crossing;
	return swingAt(pitch, v(c.x + dx * IN, c.y + dy * IN, c.z), pitch.flightMs + dt - CONTACT_POSE_MS, scales, level);
}
const REL = fromTL(TL.Field.release_point(TL.Field.RIGHT)), LV = LEVELS.mlb; TL.Field.BASE_FT = LV.baseFt;
const W0 = TL.Contact.WINDOW_CONTACT;
for (const [nm, slide, win] of [["today 100%", 1, 0.05], ["slide 1.5, foul line 50", 1.5, 0.05], ["A slide 1.5, foul line 33", 1.5, 0.0333], ["B slide 2, foul line 25", 2, 0.025], ["slide 1.25, foul line 40", 1.25, 0.04]]) {
	TL.Contact.WINDOW_CONTACT = win; const pitch = throwPitch({ type: PITCH_TYPES[0], speed: LV.mph, x: 0, y: 0 }, REL, LV); const out = [];
	for (const ms of [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]) { const c = swingOf(pitch, [-ms, 0, 0], { tap: 1 / 3, slide }, LV).contact; out.push(ms + ":" + (c.contact ? c.exit_mph.toFixed(0) + "/" + c.spray_deg.toFixed(0) : "miss")); }
	console.log(nm, "|", out.join("  "), "window now", TL.Contact.WINDOW_CONTACT);
}
TL.Contact.WINDOW_CONTACT = W0;

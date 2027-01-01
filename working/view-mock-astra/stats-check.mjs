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
import { plannedDepthM } from "./geom/swing-geom.mjs";
import { argPage, checker, loadPage, pageDecl } from "./tl-blocks.mjs";

const PAGE = argPage();
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff"];
// The stats files in the page's load order (plan-11 1a.1: record, store, filter, math, text, kit, zones, timing,
// spray, aim, log, summary, count, panel): the ones that exist so far. Each later builder appends its own.
const STATS_FILES = ["stats-record.js", "stats-store.js", "stats-filter.js", "stats-math.js", "stats-text.js"];
// The lead's hand count (build-11/lead-handcount.py): its `params` are the page values it was counted with, its
// `cases` every number S4-S9 compare, counted from its fixture's records.
const EXPECTED = JSON.parse(readFileSync(new URL("build-11/stats-expected.json", import.meta.url), "utf8"));
const FIXTURE = JSON.parse(readFileSync(new URL("build-11/stats-fixture.json", import.meta.url), "utf8"));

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
const { TL, Staff, CountStats } = context;

const IN = pageDecl(PAGE, "IN");
const ZONE_WIDTH_IN = pageDecl(PAGE, "ZONE_WIDTH_IN");
const LEVELS = pageDecl(PAGE, "LEVELS");
const FASTBALL_MPH = pageDecl(PAGE, "FASTBALL_MPH");
const PITCH_TYPES = pageDecl(PAGE, "PITCH_TYPES", { Staff });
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
// reads.
const PLATE_W = pageDecl(PAGE, "PLATE_W", { ZONE_WIDTH_IN, IN });
const PLATE_DEPTH = pageDecl(PAGE, "PLATE_DEPTH", { ZONE_WIDTH_IN, IN });
const CATCH_DEPTH = pageDecl(PAGE, "CATCH_DEPTH", { IN });
const ZONE = pageDecl(PAGE, "ZONE", { PLATE_W });
const cellOf = pageDecl(PAGE, "cellOf");
const plateTarget = pageDecl(PAGE, "plateTarget", { TL, cellOf, ZONE });
const inCallZone = pageDecl(PAGE, "inCallZone", { TL, plateTarget, ZONE });
const toTL = pageDecl(PAGE, "toTL", { TL, PLATE_DEPTH });
// The one stand-in: the page's `v` makes a THREE.Vector3 (a CDN module node lacks); fromTL, toTL, throwPitch and
// swingAt read only x, y, z and distanceTo, and this distance is TL's own distance_to.
const v = (x, y, z) => Object.assign(new TL.Vec3(x, y, z), { distanceTo(o) { return this.distance_to(o); } });
const fromTL = pageDecl(PAGE, "fromTL", { v, PLATE_DEPTH });
const throwPitch = pageDecl(PAGE, "throwPitch", { TL, plateTarget, toTL, fromTL, CATCH_DEPTH, PLATE_DEPTH,
	bestMomentMs: pageDecl(PAGE, "bestMomentMs", { TL }), geometricBatting: { plannedDepthM } });
const TIMING_STRICTNESS = pageDecl(PAGE, "TIMING_STRICTNESS");
const timingOf = pageDecl(PAGE, "timingOf", { CONTACT_POSE_MS });
// How far off the plate he reaches, the page's own: what it does to a hit is reach-check.mjs's.
const REACH = { PLATE_REACH: pageDecl(PAGE, "PLATE_REACH"), offBoxIn: pageDecl(PAGE, "offBoxIn", { ZONE, IN, clamp: pageDecl(PAGE, "clamp") }), clamp: pageDecl(PAGE, "clamp") };
// The judge alone is asked here, with a swing nobody turns: where the turn sends the ball is turn-check.mjs's.
const swingAt = pageDecl(PAGE, "swingAt", { TL, CONTACT_POSE_MS, IN, BATTER, ZONE, TIMING_STRICTNESS, timingOf,
	reachWeakness: pageDecl(PAGE, "reachWeakness", REACH), isPastReach: pageDecl(PAGE, "isPastReach", REACH),
	landsAtDeg: () => 0, turnedToward: (_target, judge, _exitShare, _perTurn) => judge(0) });
// The page's own pitch maker (SHEET-12: Tin's rated pitcher throws each pitch, and his effort sets its speed), read
// with what it reads, so S1's pitches are thrown at speeds the page throws (orchestrator ruling 2b,
// build-11/orchestrator-rulings.md). `seed` is the page's `?seed=` value, fixed here.
const makePitch = pageDecl(PAGE, "makePitch", {
	TL, seed: "stats-s1", seededRandom: pageDecl(PAGE, "seededRandom"), ZONE, habits: null,
	mound: { arm: pageDecl(PAGE, "PRACTICE_ARM", { TL, FASTBALL_MPH, PITCH_TYPES, PITCHER_CARD: pageDecl(PAGE, "PITCHER_CARD",
		{ TL, PITCH_TYPES, PITCHER_CONTROL: pageDecl(PAGE, "PITCHER_CONTROL") }) }) },
	PITCHER_TIREDNESS: pageDecl(PAGE, "PITCHER_TIREDNESS"), METER_DIALS: pageDecl(PAGE, "METER_DIALS", { TL }),
	BATTER, pitchXY: pageDecl(PAGE, "pitchXY"), inCallZone,
	pitchLeverage: pageDecl(PAGE, "pitchLeverage", { TL }),
});
// The first pitch numbers searched for a page pitch of the wanted kind.
const MAX_PITCH_NUMBER = 40;
const LEVEL_KEY = "mlb";
// The fixture moment every S1 and S2 record is made at (ms since epoch).
const AT = Date.UTC(2026, 11, 15, 20, 0, 0);

// A page-shaped pitch of PITCH_TYPES[type] at the Count's (x, y) (makePitch's fields), thrown from TL's own release
// point for the page's right-handed pitcher. Its speed is the page's own: makePitch's at `balls`-`strikes`, from the
// first pitch number whose kind is `type`'s; only the location is the fixture's.
function pitchOf(type, x, y, balls, strikes) {
	const kind = PITCH_TYPES[type].kind;
	let made = null;
	for (let number = 1; number <= MAX_PITCH_NUMBER && made === null; number++) {
		const p = makePitch(balls, strikes, number);
		made = p.type.kind === kind ? p : null;
	}
	if (made === null) {
		throw new Error(`S1: makePitch threw no ${kind} at ${balls}-${strikes} in pitches 1-${MAX_PITCH_NUMBER}`);
	}
	const pitch = { type: made.type, speed: made.speed, x, y };
	pitch.inZone = inCallZone(pitch);
	return throwPitch(pitch, fromTL(TL.Field.release_point(TL.Field.RIGHT)));
}
// The tap's miss and Tin's own timing, half the slider (bb-q1289), which S1's classes are stated at (SHEET-17).
const REAL_SCALES = { tap: 1, slide: 1 / 2 };
// The page's swing at `pitch` whose judged contact is `dt` ms after its best moment, the tap `dx`, `dy` inches off the crossing.
function swingOf(pitch, [dt, dx, dy], scales = REAL_SCALES) {
	const c = pitch.crossing;
	return swingAt(pitch, v(c.x + dx * IN, c.y + dy * IN, c.z), pitch.flightMs + pitch.bestMs + dt - CONTACT_POSE_MS, scales);
}
// A ball in play's first landing (TL frame, m), the check's own TL.Flight.predict call; null for any other swing.
function landingOf(swing) {
	const c = swing?.contact;
	return c?.kind === "in_play"
		? TL.Flight.predict(c.state.contact_at, c.state.velocity, undefined, c.state.spin).landing : null;
}
// The input's class, read off the page's swing (never off a stats file).
function classOf(swing, landing) {
	if (swing === null) {
		return "take";
	}
	const c = swing.contact;
	if (c.kind === "swinging_strike") {
		return c.contact ? "foul tip" : "whiff";
	}
	if (c.kind === "foul") {
		return "foul straight back";
	}
	if (c.kind === "in_play") {
		return Math.abs(TL.Field.bearing_of(landing)) > TL.Field.FOUL_LINE_DEG ? "in play ruled foul" : "in play fair";
	}
	return `unknown contact kind ${c.kind}`;
}

// The six inputs (13U; plan-11 7b, prototype build-11/lead-proto3.txt): the pitch type index and (x, y), the swing's
// [dt, dx, dy] (null: a take, no tap), the class it must land in, the stub play's ruling (TL.Play's name; the page's
// play comes from simulatePlay, which needs the scene's fielders, and record.of reads only `play.ruling`), and the
// fixture count it was thrown in. The ruled-foul input is 30 ms early on the batter's inside edge (x -1): tin-look's
// spray (SHEET-15) is fair to 50 ms at mid-plate, so the pull needs timing and location together.
const S1_INPUTS = [
	{ type: 1, x: 1.6, y: -0.4, tap: null, cls: "take", ruling: null, balls: 3, strikes: 1 },
	{ type: 0, x: 0, y: 0, tap: [0, 0, 4.6], cls: "whiff", ruling: null, balls: 0, strikes: 2 },
	{ type: 0, x: 0, y: 0, tap: [0, 0, 4.4], cls: "foul tip", ruling: null, balls: 1, strikes: 1 },
	{ type: 0, x: 0, y: 0, tap: [0, 0, 3.6], cls: "foul straight back", ruling: null, balls: 2, strikes: 0 },
	{ type: 0, x: -1, y: 0, tap: [-30, 0, 0], cls: "in play ruled foul", ruling: "FOUL", balls: 0, strikes: 1 },
	{ type: 0, x: 0, y: 0, tap: [12, 1, 0], cls: "in play fair", ruling: "FAIR", balls: 2, strikes: 2 },
].map((spec, i) => {
	const pitch = pitchOf(spec.type, spec.x, spec.y, spec.balls, spec.strikes);
	const swing = spec.tap === null ? null : swingOf(pitch, spec.tap);
	const play = spec.ruling === null ? null : { ruling: TL.Play[spec.ruling] };
	const name = `${pitch.type.kind} at (${spec.x}, ${spec.y}) ${swing ? `dt dx dy ${spec.tap.join(" ")}` : "no swing"}`;
	const input = { at: AT + i, level: LEVEL_KEY, pitch, swing, play, balls: spec.balls, strikes: spec.strikes,
		text: `S1 ${spec.cls}` };
	return { ...spec, name, input, landing: landingOf(swing) };
});

// Every stored field (plan-11 section 2's table) as [path in the record, its source, decimal places (0.1, 0.01 in,
// 0.001) or null when copied exactly]. The aim's source is the tap's offset itself (dx, dy inches off the crossing).
function fieldsOf({ input, tap, landing }) {
	const { at, level, pitch, swing, play, balls, strikes, text } = input;
	const fields = [["t", at, null], ["level", level, null], ["kind", pitch.type.kind, null], ["mph", pitch.speed, 1],
		["balls", balls, null], ["strikes", strikes, null], ["zx", pitch.x, 3], ["zy", pitch.y, 3],
		["inZone", pitch.inZone, null], ["text", text, null]];
	if (swing === null) {
		return [...fields, ["swing", null, null]];
	}
	const c = swing.contact;
	const ft = landing && [TL.Units.ft(landing.x), TL.Units.ft(landing.z)];
	return [...fields, ["swing.ms", swing.timingMs, 1], ["swing.aimIn", swing.aimIn, 2], ["swing.aimX", tap[1], 2],
		["swing.aimY", tap[2], 2], ["swing.kind", c.kind, null], ["swing.contact", c.contact, null],
		["swing.timingMiss", c.timing_miss, null], ["swing.off.0", c.oval.off.x, 3], ["swing.off.1", c.oval.off.y, 3],
		["swing.taper", c.oval.taper, 3], ["swing.sweet", c.oval.sweet, null],
		["swing.onBarrel", c.oval.onBarrel, null], ["swing.exit", c.exit_mph, 1], ["swing.launch", c.launch_deg, 1],
		["swing.spray", c.spray_deg, 1], ["swing.ruling", play === null ? null : play.ruling, null],
		...(ft ? [["swing.landing.0", ft[0], 1], ["swing.landing.1", ft[1], 1]] : [["swing.landing", null, null]])];
}
const valueAt = (r, path) => path.split(".").reduce((o, key) => o?.[key], r);
// Whether `got` is `want` rounded to `places` (or `want` itself when places is null).
function rounded(got, want, places) {
	if (places === null) {
		return got === want;
	}
	const scaled = got * 10 ** places;
	return Number.isFinite(got) && Math.abs(got - want) <= 0.5 * 10 ** -places + HALF_PLACE_TOL
		&& Math.abs(scaled - Math.round(scaled)) < ON_PLACE_TOL;
}
// The record's own keys (and its swing's), sorted, against the top-level names of `fields`.
function keysOf(r, fields) {
	const want = (prefix) => [...new Set(fields.filter(([p]) => p.startsWith(prefix))
		.map(([p]) => p.slice(prefix.length).split(".")[0]))].sort();
	const top = Object.keys(r).sort();
	const swing = r.swing ? Object.keys(r.swing).sort() : [];
	return [same(top, want("")), same(swing, r.swing ? want("swing.") : []), `keys [${top}], swing [${swing}]`];
}

for (const spec of S1_INPUTS) {
	row(`S1 input ${spec.name} is ${spec.cls}`, () => {
		const got = classOf(spec.input.swing, spec.landing);
		return [got === spec.cls, `class ${got}`];
	});
	row(`S1 record ${spec.cls}: every field equals its source after rounding`, () => {
		const r = CountStats.record.of(spec.input);
		const fields = fieldsOf(spec);
		const wrong = fields.filter(([path, want, places]) => !rounded(valueAt(r, path), want, places))
			.map(([path, want]) => `${path} ${JSON.stringify(valueAt(r, path))} from ${want}`);
		const [topOk, swingOk, keys] = keysOf(r, fields);
		return [wrong.length === 0 && topOk && swingOk,
			`${fields.length} fields, ${wrong.length} wrong${wrong.length ? ": " + wrong.join("; ") : ""}; ${keys}`];
	});
}

// ---- T6 (SHEET-17): the owner's swing, 49 ms early, 0.75 in over and 1.55 in high of an 80.9 mph fastball that crosses
// at the Count's (0.3706, -0.3084), through the page's swingAt. Expected since the bat's real lean (SHEET-19): weak
// contact off the tip at the true scales (a miss before the arc, bb-1612), the swing the owner felt at the forgiving ones. ----
const OWNER_TAP = [-49, 0.75, 1.55];
const OWNER_AIM_IN = Math.hypot(0.75, 1.55);
const OWNER_AIM_TOL = 1e-6;
const FORGIVING = { tap: 1 / 3, slide: 1 / 4 };
for (const [key, scales, mph, deg] of [["mlb", REAL_SCALES, 56, -24], ["mlb", FORGIVING, 112, -1]]) {
	row(`T6 the owner's swing at ${key}, scales ${scales.tap.toFixed(2)} and ${scales.slide.toFixed(2)}: ${mph ? `${mph} mph, ${deg} deg` : "a miss"}`, () => {

		const pitch = throwPitch({ type: PITCH_TYPES[0], speed: 80.9, x: 0.3706, y: -0.3084 },
			fromTL(TL.Field.release_point(TL.Field.RIGHT)));
		const swing = swingOf(pitch, OWNER_TAP, scales);
		const c = swing.contact;
		return [c.kind === (mph ? "in_play" : "swinging_strike") && Math.round(c.exit_mph) === mph && Math.round(c.launch_deg) === deg
			&& Math.abs(swing.aimIn - OWNER_AIM_IN) <= OWNER_AIM_TOL && Math.abs(swing.timingMs - OWNER_TAP[0]) <= OWNER_AIM_TOL,
			`${c.kind}, ${c.exit_mph.toFixed(2)} mph, ${c.launch_deg.toFixed(2)} deg; still read as ${swing.aimIn.toFixed(2)} in, `
			+ `${swing.timingMs.toFixed(1)} ms`];
	});
}

// ---- T7 (bb-q1289): the 100% and 50% timing slider on an MLB fastball down the middle. The spray angles record the
// timing-feel reference, before the swing is turned: 1.8 deg a ms at 100%, .9 at 50%. Exit mph comes from the arc and
// the bat-speed curve (bb-1612, bb-1703). At 50% the slider needs twice the timing error for the same slide. ----
const START = { tap: TL.HitOval.aim_share(BATTER), ...pageDecl(PAGE, "START_SCALES") };
const pitchAt = pageDecl(PAGE, "pitchAt", { fromTL });
const pitchStretch = pageDecl(PAGE, "pitchStretch");
const sinceRelease = pageDecl(PAGE, "sinceRelease", { mode: "live" });
const seenMph = pageDecl(PAGE, "seenMph");
const fastballGuide = pageDecl(PAGE, "fastballGuide", { seenMph, Staff });
const release = fromTL(TL.Field.release_point(TL.Field.RIGHT));
const shares = { youth: 0.68, "13u": 0.78, hs: 0.86, mlb: 1 };
const sampleMs = [0, 100, 200, 300, 400];
function levelPitch(key) {
	const pitch = throwPitch(makePitch(0, 0, 1), release);
	pitch.releaseAt = 2000;
	pitch.stretch = pitchStretch(LEVELS[key], false);
	return pitch;
}
function pitchAndSwing(pitch) {
	return [sampleMs.map((t) => pitchAt(pitch, t)), pitch.crossing, pitch.speed, pitch.type.kind, pitch.path.spin,
		swingOf(pitch, [0, 0, 0], START).contact];
}
const mlbSnapshot = pitchAndSwing(levelPitch("mlb"));
const guidePitch = throwPitch({ type: PITCH_TYPES[0], speed: FASTBALL_MPH, x: 0, y: 0 }, release);
for (const [key, share] of Object.entries(shares)) {
	row(`LEVEL ${key} pitch at five times, crossing, speed, swing and flight display`, () => {
		const pitch = levelPitch(key);
		const guide = fastballGuide({ arm: { fastball: FASTBALL_MPH }, fastballMs: guidePitch.flightMs }, pitch.stretch);
		const [shown] = guide.match(/\d+ ms/);
		const ms = parseInt(shown, 10);
		return [Object.keys(LEVELS[key]).sort().join() === "label,speedShare" && same(mlbSnapshot, pitchAndSwing(pitch))
			&& Math.abs(ms - guidePitch.flightMs / share) <= 1
			&& pitch.stretch === 1 / share && pitchStretch(LEVELS[key], true) === 4 / share
			&& guide.startsWith("4-seam ") && guide.includes("94.2 mph"),
			`${pitch.type.kind} ${pitch.speed.toFixed(3)} mph, five samples at ${sampleMs.join("/")} ms; `
			+ `fastball guide ${FASTBALL_MPH} mph, ${guidePitch.flightMs.toFixed(3)} ms real, ${ms} ms displayed`];
	});
}
row("LEVEL Youth 20 ms late in real time is 13.6 ms late in the swing", () => {
	const pitch = levelPitch("youth");
	const stamp = pitch.releaseAt + (pitch.flightMs + pitch.bestMs - CONTACT_POSE_MS) * pitch.stretch + 20;
	const swing = swingAt(pitch, pitch.crossing, sinceRelease(pitch, stamp) / pitch.stretch, START);
	return [Math.abs(swing.timingMs - 13.6) < 1e-9, `${swing.timingMs.toFixed(3)} ms`];
});
// The derby's toss (bb-1665): 68 mph at the bat, seen at 94.2. A swing as many ms off gives the ball a plain 68 mph toss gives.
row("HASTE a 68 mph toss seen at 94.2 arrives with the 94.2 mph fastball, and a swing off it gives what a swing off a 68 mph pitch gives", () => {
	const toss = { type: PITCH_TYPES[0], speed: 68, x: 0, y: 0 }, plain = throwPitch({ ...toss }, release), hasty = throwPitch({ ...toss, haste: 94.2 / 68 }, release);
	const worst = Math.max(...[-60, -25, -10, 0, 10, 25, 60].flatMap((ms) => {
		const [a, b] = [plain, hasty].map((pitch) => ({ pitch, ...swingOf(pitch, [ms, -2, 0], START) }));
		return [b.timingMs - ms, b.contact.dt_ms - ms, b.contact.exit_mph - a.contact.exit_mph, b.contact.launch_deg - a.contact.launch_deg,
			b.contact.spray_deg - a.contact.spray_deg, 1000 * b.contact.t_contact - b.pitch.flightMs - b.pitch.bestMs - ms,
			a.contact.kind === b.contact.kind && a.contact.timing_miss === b.contact.timing_miss ? 0 : Infinity].map(Math.abs);
	}));
	const gap = hasty.flightMs - guidePitch.flightMs, off = pitchAt(hasty, hasty.flightMs).distanceTo(hasty.crossing);
	return [plain.flightMs > 550 && Math.abs(gap) < 3 && off < 1e-6 && worst < 1e-6 && seenMph(68, 94.2 / 68) === 94.2,
		`${plain.flightMs.toFixed(1)} ms as thrown, ${hasty.flightMs.toFixed(1)} as seen, ${guidePitch.flightMs.toFixed(1)} for the fastball; worst difference in a swing ${worst}`];
});
for (const [part, rows] of [[1, [[0, 122, 0], [-15, 120, -27], [-20, 116, -36], [20, null, 36], [-30, 0, 0], [30, 0, 0]]],
	[START.slide, [[-30, 119, -27], [-40, 113, -36]]]]) {
	for (const [ms, mph, spray] of rows) {
		row(`T7 timing slider at ${part * 100}%, ${ms} ms: ${mph === 0 ? "a miss" : `${mph ?? "any"} mph, ${spray} deg`}`, () => {

			const pitch = throwPitch({ type: PITCH_TYPES[0], speed: FASTBALL_MPH, x: 0, y: 0 },
				fromTL(TL.Field.release_point(TL.Field.RIGHT)));
			const c = swingOf(pitch, [ms, 0, 0], { tap: START.tap, slide: part }).contact;
			return [c.contact === (mph !== 0) && (mph === null || Math.round(c.exit_mph) === mph)
				&& Math.abs(c.spray_deg - spray) <= 0.6, `${c.kind}, ${c.exit_mph.toFixed(2)} mph, ${c.spray_deg.toFixed(2)} deg`];
		});
	}
}

const FAIR = S1_INPUTS.find((spec) => spec.cls === "in play fair");
const NO_TYPE = { ...FAIR.input, pitch: { ...FAIR.input.pitch, type: undefined } };
row("S1 record.of with pitch.type missing throws naming it",
	() => throwsWith(() => CountStats.record.of(NO_TYPE), ["pitch.type"]));
row("S1 record.hand with pitch.type missing records nothing, reports it, one console.error", () => {
	const store = CountStats.store.make(fakeStorage(), CountStats.record.problemOf);
	const said = captured(() => CountStats.record.hand(NO_TYPE, store));
	const ok = store.all().length === 0 && String(store.problem).startsWith("A pitch could not be recorded: ")
		&& store.problem.includes("pitch.type") && said.error.length === 1
		&& said.error[0].startsWith("Count stats: pitch not recorded: ") && said.error[0].includes("pitch.type");
	return [ok, `records ${store.all().length}, problem ${JSON.stringify(store.problem)}, errors ` +
		JSON.stringify(said.error)];
});
row("S1 record.hand adds the record of a resolved pitch to the store", () => {
	const store = CountStats.store.make(fakeStorage(), CountStats.record.problemOf);
	const said = captured(() => CountStats.record.hand(FAIR.input, store));
	const all = store.all();
	const ok = all.length === 1 && same(all[0], CountStats.record.of(FAIR.input)) && store.problem === null
		&& said.error.length + said.warn.length === 0;
	return [ok, `records ${all.length}, problem ${JSON.stringify(store.problem)}, errors ${said.error.length}`];
});

// ---- S2: the store (plan-11 section 2 "Storage") ----
// A Storage stand-in the check can read and break: `items` is what was written, `writes` how many setItem calls
// succeeded; `failWrites` (a message) makes every setItem throw.
function fakeStorage(items = {}, failWrites = null) {
	return {
		items,
		writes: 0,
		getItem(key) {
			return Object.hasOwn(this.items, key) ? this.items[key] : null;
		},
		setItem(key, value) {
			if (failWrites !== null) {
				throw new Error(failWrites);
			}
			this.writes += 1;
			this.items[key] = String(value);
		},
	};
}
// The stored format's identity (plan-11 section 2), written here as the device holds it.
const STORE_KEY = "count-stats";
// Two whole records, written here (a take and a ball in play).
const TAKE = { t: AT, level: LEVEL_KEY, kind: PITCH_TYPES[1].kind, mph: 57.2, balls: 3, strikes: 1, zx: 1.6,
	zy: -0.4, inZone: false, swing: null, text: "S2 take" };
const HIT = { ...TAKE, t: AT + 1, kind: PITCH_TYPES[0].kind, mph: 65, zx: 0, zy: 0, inZone: true, text: "S2 hit",
	swing: { ms: 12, aimIn: 1, aimX: 1, aimY: 0, kind: "in_play", contact: true, timingMiss: false, off: [0.1, 0],
		taper: 0, sweet: true, onBarrel: true, exit: 80.9, launch: 9, spray: 3.5, ruling: "fair",
		landing: [10.5, -200.3] } };
const makeStore = (storage) => CountStats.store.make(storage, CountStats.record.problemOf);

row("S2 problemOf: null for a whole record, else the first field it lacks", () => {
	const got = [TAKE, HIT, { ...HIT, swing: without(HIT.swing, "landing") }, { ...TAKE, mph: "57.2" },
		without(TAKE, "swing")]
		.map((r) => CountStats.record.problemOf(r));
	return [same(got, [null, null, "swing.landing", "mph", "swing"]), `got ${JSON.stringify(got)}`];
});
row("S2 round trip: records added to a store are read back by a new store over the same storage", () => {
	const storage = fakeStorage();
	const said = captured(() => {
		const store = makeStore(storage);
		store.add(TAKE);
		store.add(HIT);
		return [store, makeStore(storage)];
	});
	const [store, again] = said.value;
	const ok = same(again.all(), [TAKE, HIT]) && same(store.all(), [TAKE, HIT]) && store.problem === null
		&& again.problem === null && said.warn.length === 0;
	return [ok, `read back ${again.all().length}, problems ${store.problem} ${again.problem}, warnings ${said.warn}`];
});
row(`S2 stored format: one key ${STORE_KEY} holding {"version": 1, "records": [...]} oldest first`, () => {
	const storage = fakeStorage();
	const store = makeStore(storage);
	store.add(TAKE);
	store.add(HIT);
	const keys = Object.keys(storage.items);
	const ok = same(keys, [STORE_KEY])
		&& same(JSON.parse(storage.items[STORE_KEY]), { version: 1, records: [TAKE, HIT] });
	return [ok, `keys [${keys}], value ${String(storage.items[keys[0]]).slice(0, 60)}...`];
});
// Each stored value the store cannot read as its own: the problem it must name. The value stays byte-equal, a
// record added afterwards stays in memory only, and there is exactly one warning.
const UNREADABLE = "Saved stats could not be read and were left as they are; Reset clears them";
const TAKE_NO_KIND = without(TAKE, "kind");
const FOREIGN = [
	["unparsable JSON", '{"version": 1, "records": [', UNREADABLE],
	["no records array", '{"version": 1}', UNREADABLE],
	["a record lacking a field", JSON.stringify({ version: 1, records: [TAKE_NO_KIND] }), UNREADABLE],
	["version 2", '{"version": 2, "records": []}', "Saved stats are version 2; this page reads version 1"],
];
for (const [what, raw, problem] of FOREIGN) {
	row(`S2 stored value with ${what}: problem named, value left byte-equal, one warning`, () => {
		const storage = fakeStorage({ [STORE_KEY]: raw });
		const said = captured(() => {
			const store = makeStore(storage);
			const before = store.all().length;
			store.add(TAKE);
			return [store, before];
		});
		const [store, before] = said.value;
		const ok = store.problem === problem && same(said.warn, ["Count stats: " + problem]) && before === 0
			&& same(store.all(), [TAKE]) && storage.items[STORE_KEY] === raw && storage.writes === 0;
		return [ok, `problem ${JSON.stringify(store.problem)}, warnings ${said.warn.length}, read ${before}, ` +
			`writes ${storage.writes}, value equal ${storage.items[STORE_KEY] === raw}`];
	});
}
row("S2 a write that throws keeps the record in memory and names the problem once", () => {
	const storage = fakeStorage({}, "quota by the check");
	const said = captured(() => {
		const store = makeStore(storage);
		store.add(TAKE);
		return store;
	});
	const store = said.value;
	const problem = "Stats are not saved on this device: quota by the check";
	const ok = same(store.all(), [TAKE]) && store.problem === problem && same(said.warn, ["Count stats: " + problem]);
	return [ok, `records ${store.all().length}, problem ${JSON.stringify(store.problem)}, warnings ${said.warn}`];
});
row("S2 clear (Reset) writes an empty version-1 value over a foreign one and clears the problem", () => {
	const storage = fakeStorage({ [STORE_KEY]: '{"version": 2, "records": []}' });
	const said = captured(() => {
		const store = makeStore(storage);
		const had = store.problem;
		store.clear();
		const cleared = JSON.parse(storage.items[STORE_KEY]);
		store.add(TAKE);
		return [store, had, cleared];
	});
	const [store, had, cleared] = said.value;
	const ok = had !== null && store.problem === null && same(cleared, { version: 1, records: [] })
		&& same(JSON.parse(storage.items[STORE_KEY]), { version: 1, records: [TAKE] }) && said.warn.length === 1;
	return [ok, `problem before ${JSON.stringify(had)}, after ${store.problem}, cleared ${JSON.stringify(cleared)}`];
});
// T-13: store.main over a localStorage whose read throws, in a context of its own. The getter is defined INSIDE the
// context: one defined on the context object from outside is not seen (build-11/lead-proto4.txt).
row("S2 blocked storage: store.main keeps records in memory and says why, one warning (T-13)", () => {
	const blocked = loadPage(BLOCKS, PAGE, STATS_FILES);
	vm.runInContext('Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new ' +
		'Error("blocked by the check"); } });', blocked);
	const said = captured(() => {
		const main = vm.runInContext("CountStats.store.main", blocked);
		const again = vm.runInContext("CountStats.store.main", blocked);
		main.add(TAKE);
		return [main, again];
	}, blocked);
	const [main, again] = said.value;
	const problem = String(main.problem);
	const ok = problem.startsWith("Stats are not saved on this device (storage blocked):")
		&& problem.endsWith("blocked by the check") && said.warn.length === 1 && main === again
		&& same(main.all(), [TAKE]);
	return [ok, `problem ${JSON.stringify(main.problem)}, warnings ${said.warn.length}, same ${main === again}, ` +
		`records ${main.all().length}`];
});

// ---- S3: the filter (plan-11 section 3 items 3-4), local-day edges from local Date parts (time-zone free) ----
const local = (day, h, m, s = 0, ms = 0) => new Date(2026, 11, day, h, m, s, ms).getTime();
const NOW = local(15, 21, 0);
const KINDS = PITCH_TYPES.map((type) => type.kind);
const KEYS = Object.keys(LEVELS);
const S3_RECORDS = [
	{ id: "a", t: local(13, 12, 0), level: KEYS[0], kind: KINDS[0] }, // two days before
	{ id: "b", t: local(14, 23, 59, 59, 999), level: KEYS[1], kind: KINDS[1] }, // yesterday's last ms, 21 h before now
	{ id: "c", t: local(15, 0, 0), level: KEYS[1], kind: KINDS[0] }, // today's first ms
	{ id: "d", t: local(15, 20, 59), level: KEYS[2], kind: KINDS[2] },
	{ id: "e", t: local(15, 23, 59, 59, 999), level: KEYS[1], kind: KINDS[1] }, // today's last ms, after now
	{ id: "f", t: local(16, 0, 0), level: KEYS[3], kind: KINDS[0] }, // tomorrow's first ms, 3 h after now
];
const ALL = { kind: "all", level: "all", span: "all", now: NOW };
const selected = (opts) => CountStats.filter.select(S3_RECORDS, { ...ALL, ...opts }, PANEL_PAGE).map((r) => r.id)
	.join("");
const S3_CASES = [
	[`kind ${KINDS[0]} keeps only that type, of every level and day`, { kind: KINDS[0] }, "acf"],
	[`level ${KEYS[1]} keeps only that level, of every type and day`, { level: KEYS[1] }, "bce"],
	["kind, level and span all keep every record", {}, "abcdef"],
	["span today keeps now's local day, its first and last ms", { span: "today" }, "cde"],
	[`kind ${KINDS[1]}, level ${KEYS[1]}, today together`, { kind: KINDS[1], level: KEYS[1], span: "today" }, "e"],
];
for (const [what, opts, want] of S3_CASES) {
	row(`S3 ${what}`, () => {
		const got = selected(opts);
		return [got === want, `selected "${got}", want "${want}"`];
	});
}
row("S3 an unknown kind throws", () => throwsWith(() => selected({ kind: "no-such-kind" }), ["no-such-kind"]));
row("S3 an unknown level throws", () => throwsWith(() => selected({ level: "no-such-level" }), ["no-such-level"]));
row("S3 an unknown span throws", () => throwsWith(() => selected({ span: "week" }), ["week"]));

// ---- S4-S9: the math and text on the lead's fixture, against his hand count (plan-11 7b; cases C1-C5) ----
// The fixture's records with `t` in ms (the hand count writes local date-times, which Date reads as local time, so
// the day edges are time-zone free) and `n`, the record's number from 1 (the hand count's `ns`).
const FIXTURE_RECORDS = FIXTURE.records.map((r, i) => ({ ...r, t: new Date(r.t).getTime(), n: i + 1 }));
const FIXTURE_NOW = new Date(EXPECTED.now).getTime();
const { math, text } = CountStats;

// The first place `got` differs from `want` ("" when none): numbers within NUM_TOL, anything else exactly, objects
// and arrays key by key with no key on one side only.
function differs(got, want, at = "value") {
	if (typeof want === "number" && typeof got === "number") {
		return Math.abs(got - want) <= NUM_TOL ? "" : `${at} ${got}, want ${want}`;
	}
	if (want === null || typeof want !== "object" || got === null || typeof got !== "object"
		|| Array.isArray(want) !== Array.isArray(got)) {
		return got === want ? "" : `${at} ${JSON.stringify(got)}, want ${JSON.stringify(want)}`;
	}
	for (const key of new Set([...Object.keys(want), ...Object.keys(got)])) {
		const d = key in got && key in want ? differs(got[key], want[key], `${at}.${key}`)
			: `${at}.${key} on one side`;
		if (d) {
			return d;
		}
	}
	return "";
}
// [ok, detail] for a row comparing `got` with the hand count's `want`.
function matches(got, want) {
	const d = differs(got, want);
	return [d === "", d || `equal: ${JSON.stringify(got).slice(0, 90)}`];
}
const pick = (object, keys) => Object.fromEntries(keys.map((key) => [key, object[key]]));
// The habit's numbers and head (its leans have their own row).
const HABIT_KEYS = ["head", "avg", "sd", "hard"];
// The mock's HABIT_MIN_SWINGS: the fewest swings of a type that name its lean.
const LEAN_MIN_SWINGS = 4;

for (const [id, c] of Object.entries(EXPECTED.cases)) {
	const records = () => CountStats.filter.select(FIXTURE_RECORDS, { ...c.filter, now: FIXTURE_NOW }, PANEL_PAGE);
	const sample = () => math.timingSample(records());
	row(`S4 ${id} filter selects the hand count's pitches`, () => matches(records().map((r) => r.n), c.ns));
	row(`S4 ${id} outcome of each pitch`,
		() => matches(records().map((r) => math.outcomeOf(r, PANEL_PAGE)), c.outcomes));
	row(`S4 ${id} summary and swing decisions`,
		() => matches({ ...math.summary(records(), PANEL_PAGE), ...math.decisions(records()) }, c.summary));
	row(`S5 ${id} zone cell of each pitch`, () => matches(records().map((r) => math.zoneCellOf(r)), c.cells));
	for (const [metric, cells] of Object.entries(c.zones)) {
		row(`S5 ${id} zone metric ${metric}, gray under the minimum sample`, () => matches(Object.fromEntries(
			math.zones(records(), metric, PANEL_PAGE).map(({ zone, n, v }) => [String(zone), { n, v }])), cells));
	}
	row(`S6 ${id} histogram bars and best outcome`,
		() => matches(math.histogram(sample(), PANEL_PAGE), c.histogram));
	const habit = () => math.habit(sample(), c.filter.kind, PANEL_PAGE);
	row(`S6 ${id} habit head, average, spread and hard-hit share`, () => {
		const got = habit();
		const want = c.habit === null ? null : pick(c.habit, HABIT_KEYS);
		return matches(got === null ? null : pick(got, HABIT_KEYS), want);
	});
	row(`S6 ${id} per-type timing leans`, () => matches(habit()?.leans ?? null, c.habit?.leans ?? null));
	row(`S6 ${id} average ms of the timing sample`, () => {
		// The hand count states the average inside its habit; with no habit, only an empty sample has a known one.
		if (c.habit === null && c.summary.swings !== 0) {
			return [false, "the hand count states no average for this case"];
		}
		return matches(math.averageMs(sample()), c.habit === null ? null : c.habit.avg);
	});
	const aim = () => math.aim(records(), c.filter.kind, PANEL_PAGE);
	row(`S7 ${id} aim averages`, () => matches(pick(aim(), ["x", "y"]), pick(c.aim, ["x", "y"])));
	row(`S7 ${id} per-type aim leans`, () => matches(aim().leans, c.aim.leans));
	const spray = () => math.spray(records(), PANEL_PAGE);
	row(`S8 ${id} spray fair, foul, not shown`,
		() => matches(pick(spray(), ["fair", "fouls", "notShown"]), pick(c.spray, ["fair", "fouls", "notShown"])));
	row(`S8 ${id} spray pull, center, oppo`,
		() => matches(pick(spray(), ["pull", "center", "oppo"]), pick(c.spray, ["pull", "center", "oppo"])));
	row(`S8 ${id} each ball's feet and bearing`,
		() => matches(spray().balls.map(({ record, ft, deg }) => ({ n: record.n, ft, deg })), c.spray.balls));
	row(`S9 ${id} by count`, () => matches(math.byCount(records(), PANEL_PAGE), c.byCount));
}

// The edges of the page's comparisons (plan-11 section 3), on records and values written here.
const FAIR_FIXTURE = FIXTURE_RECORDS.find((r) => r.swing !== null && r.swing.kind === "in_play" && !r.swing.ruling);
const withSwing = (r, fields) => ({ ...r, swing: { ...r.swing, ...fields } });
row("S4 hard-hit edge: 95.0 mph is hard, 94.9 is not", () => matches(
	[95.0, 94.9].map((exit) => math.outcomeOf(withSwing(FAIR_FIXTURE, { exit }), PANEL_PAGE)), ["hard", "play"]));
row("S6 on-time edges: 7.99 and 0 ms on time, 8.0 and -8.0 not",
	() => matches([7.99, 0, 8.0, -8.0].map((ms) => text.msWay(ms, PANEL_PAGE)),
		["on time", "on time", "late", "early"]));
// A type's lean is named only off time: four fastball swings (the fixture's first fair ball's type) at each ms.
row("S6 per-type timing lean edge: a type's mean of 7.99 ms names none, 8.0 and -8.0 name one", () => {
	const leans = [7.99, 8.0, -8.0].map((ms) => math.habit(Array.from({ length: LEAN_MIN_SWINGS },
		() => withSwing(FAIR_FIXTURE, { ms })), "all", PANEL_PAGE).leans);
	return matches(leans, ["", "late on 4-seams (+8 ms)", "early on 4-seams (-8 ms)"]);
});

if (failures.length === 0) {
	console.log(`STATS: PASS ${passed()}`);
} else {
	console.log(`STATS: FAIL ${failures.join("; ")}`);
	process.exitCode = 1;
}

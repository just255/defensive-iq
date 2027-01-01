// node tables-check.mjs [page]: every table the page looks up by a name has a row for every name it can be asked for.
// The bug this guards: v50 added the "sweeper" pitch to a pitcher and to the page's lists but not to Tin League's
// Arsenal.KINDS, and the first sweeper stopped the game. Each row below lists the missing names when it fails.
// What it reads: the pitch kinds (Arsenal.KINDS, Staff.KINDS, PitchSpots.WAY_PCT, PitchingPlans.FAMILY_OF,
// Pitcher.PRACTICE_ROLES, Pitch.KIND_NAMES, the page's PITCH_TYPES) against every kind a pitcher or the practice arm
// throws; the twelve counts (BAND_PCT, COUNT_RUNS, FAST_PCT, the role odds) and the stages and places Staff reads;
// the pitchers' and hitters' cards (season, photo file, position, batting-order word); the play's words (BALL_TYPE_NAMES,
// CATCH_NAMES, HIT_NAMES, HOMER_NAMES, MULTI_OUTS) against every value the play layer returns; and the
// levels (LEVELS, the level select, SLOW's per-level tables, SLOW's picks and Hold's swings against the pick buttons).
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { argPage, checker, DEFAULT_PAGE, loadPage, mulberry32, pageDecl } from "./tl-blocks.mjs";

const PAGE = argPage();
const text = readFileSync(PAGE, "utf8");
const { TL, Staff, Lineup, Hold } = loadPage(["tl-physics", "tl-play", "tl-pitching", "staff", "lineup", "hold"], PAGE);
const { PitchSpots, PitchingPlans, Pitcher, Pitch, Arsenal, BallType, Defense, PlayCount, Launch, Vec2, Vec3, Field } = TL;
const { row, passed, failures } = checker();
const { PITCHERS } = Staff;
// Where cards/<photo>.jpg lives: beside the live page, whichever copy of the page (a mutant, say) is being read.
const folder = DEFAULT_PAGE;

const keys = (table) => Object.keys(table);
// The names `wanted` has and `table` has no row for.
const missing = (wanted, table) => [...new Set(wanted)].filter((name) => !Object.hasOwn(table, name));
const same = (name, wanted, table) => row(name, () => [wanted.length > 0 && missing(wanted, table).length === 0, `${new Set(wanted).size} names, missing: ${missing(wanted, table).join(", ") || "none"}`]);
// The first word in quotes of each match of `pattern` in the page (the names its markup asks the tables for).
const pageWords = (pattern) => [...text.matchAll(pattern)].map((m) => m[1]);

// ---- Pitch kinds: every kind anyone throws needs a row in every table keyed by kind ----
const PITCH_TYPES = pageDecl(PAGE, "PITCH_TYPES", { Staff });
row("T1 the practice arm and the staff call the four-seam pitch 4-seam", () => {
	const name = PITCH_TYPES.find(t => t.kind === "four-seam").name;
	return [name === "4-seam" && Staff.KINDS["four-seam"].name === name, name];
});
const arsenal = Object.fromEntries(Arsenal.KINDS.map((k) => [k.name, k]));
const tables = { "Arsenal.KINDS": arsenal, "Staff.KINDS": Staff.KINDS, "PitchSpots.WAY_PCT": PitchSpots.WAY_PCT,
	"PitchingPlans.FAMILY_OF": PitchingPlans.FAMILY_OF, "Pitcher.PRACTICE_ROLES": Pitcher.PRACTICE_ROLES,
	"Pitch.KIND_NAMES": Object.fromEntries(Pitch.kind_names().map((k) => [k, true])) };
const thrown = [...PITCHERS.flatMap((p) => p.pitches.map(([kind]) => kind)), ...PITCH_TYPES.map((t) => t.kind)];
for (const [name, table] of Object.entries(tables)) {
	same(`T1 ${name} has a row for every pitch kind that is thrown or listed in another table`,
		[...thrown, ...Object.values(tables).flatMap(keys)], table);
}
row("T2 every Arsenal.KINDS row has the numbers a pitch is made from", () => {
	const bad = Arsenal.KINDS.filter((k) => !["mph", "rpm", "tilt", "efficiency"].every((key) => Number.isFinite(k[key]) && k[key] > 0)).map((k) => k.name);
	return [bad.length === 0 && Arsenal.KINDS.length === keys(Staff.KINDS).length, `bad: ${bad.join(", ") || "none"}, ${Arsenal.KINDS.length} rows`];
});
row("T3 every Staff.KINDS row has its name, speed ratio and two colors", () => {
	const bad = Object.entries(Staff.KINDS).filter(([, k]) => !(k.name && k.ratio > 0.5 && k.ratio <= 1 && /^#/.test(k.color) && /^#/.test(k.ink))).map(([name]) => name);
	return [bad.length === 0, `bad: ${bad.join(", ") || "none"}`];
});
row("T4 every pitcher's leans name only kinds that exist", () => {
	const named = PITCHERS.flatMap((p) => [...keys(p.lean.ways ?? {}), ...keys(p.lean.kinds ?? {}), ...keys(p.lean.runner ?? {}),
		...Object.values(p.lean.stage ?? {}).flatMap(keys)]);
	return [missing(named, Staff.KINDS).length === 0, `unknown: ${missing(named, Staff.KINDS).join(", ") || "none"}`];
});
row("T5 every pitcher's role names a role the plan knows", () => {
	const bad = PITCHERS.flatMap((p) => p.pitches.filter(([, role]) => !TL.PitchRoles.ROLES.includes(role)).map(([kind]) => `${p.id}/${kind}`));
	return [bad.length === 0, `bad: ${bad.join(", ") || "none"}`];
});

// ---- Counts, stages and places ----
const counts = [0, 1, 2, 3].flatMap((balls) => [0, 1, 2].map((strikes) => `${balls}-${strikes}`));
for (const [name, table] of [["PitchSpots.BAND_PCT", PitchSpots.BAND_PCT], ["Staff.COUNT_RUNS", Staff.COUNT_RUNS], ["Staff.FAST_PCT", Staff.FAST_PCT]]) {
	same(`T6 ${name} has a row for each of the twelve counts`, counts, table);
}
row("T7 every count has a situation, and every situation has role odds", () => {
	const seen = counts.map((c) => PitchingPlans.situation({ balls: +c[0], strikes: +c[2] }, []));
	return [missing(seen, TL.PitchRoles.ROLE_PCT).length === 0 && seen.length === 12, `situations ${[...new Set(seen)].join(", ")}`];
});
row("T8 Staff's stage and place tables cover every stage and place it can name", () => {
	const stages = counts.map((c) => Staff.stageOf({ balls: +c[0], strikes: +c[2] }));
	const places = ["in", "up", "down", "side"];
	const bad = [...missing(stages, Staff.SWING_PCT), ...[...new Set(stages)].flatMap((s) => missing(places, Staff.SWING_PCT[s]).map((p) => `${s}/${p}`)), ...missing(places, Staff.SWING_RUNS)];
	return [bad.length === 0 && new Set(stages).size === 4, `missing: ${bad.join(", ") || "none"}, stages ${[...new Set(stages)].join(", ")}`];
});
row("T9 the pitchers' band leans name only stages, and each stage has four bands", () => {
	const stages = ["first", "even", "behind", "two"];
	const bad = PITCHERS.flatMap((p) => [...missing(keys(p.lean.bands), Object.fromEntries(stages.map((s) => [s, 1]))), ...missing(keys(p.lean.stage ?? {}), Object.fromEntries(stages.map((s) => [s, 1])))].map((s) => `${p.id}/${s}`));
	return [bad.length === 0, `bad: ${bad.join(", ") || "none"}`];
});
row("T10 a hit's bases 0 to 4 each have a worth in runs", () => [Staff.HIT_RUNS.length === 5 && Staff.HIT_RUNS.every(Number.isFinite), `${Staff.HIT_RUNS.length} values`]);

// ---- The cards: a pitcher's season and photo, a hitter's photo, position and place in the order ----
row("T11 each pitcher has a season, a plan in words and a photo that is in cards/", () => {
	const bad = PITCHERS.filter((p) => !(p.season && p.plan && p.beat && existsSync(new URL(`cards/${p.photo}.jpg`, folder)))).map((p) => p.id);
	return [bad.length === 0, `bad: ${bad.join(", ") || "none"}`];
});
row("T12 each hitter has his own photo in cards/ and a position the card can name", () => {
	const photos = new Set(Lineup.PLAYERS.map((h) => h.photo));
	const bad = Lineup.PLAYERS.filter((h) => h.photo !== h.id || !existsSync(new URL(`cards/${h.photo}.jpg`, folder))
		|| !Object.hasOwn(Lineup.POSITIONS, h.pos)).map((h) => h.id);
	return [photos.size === 9 && photos.size === Lineup.PLAYERS.length && !bad.length, `${photos.size} photos, bad: ${bad.join(", ") || "none"}`];
});
row("T13 the batting-order words reach the last hitter", () => {
	const words = text.match(/const ORDINALS = \[([^\]]*)\]/)[1].split(",").length;
	return [words >= Lineup.PLAYERS.length, `${words} words for ${Lineup.PLAYERS.length} hitters`];
});

// ---- The play's words, against every value the play layer returns ----
const BALL_TYPE_NAMES = pageDecl(PAGE, "BALL_TYPE_NAMES"), CATCH_NAMES = pageDecl(PAGE, "CATCH_NAMES");
const HIT_NAMES = pageDecl(PAGE, "HIT_NAMES"), HOMER_NAMES = pageDecl(PAGE, "HOMER_NAMES"), MULTI_OUTS = pageDecl(PAGE, "MULTI_OUTS");
const ballTypes = [BallType.GROUND_BALL, BallType.LINE_DRIVE, BallType.FLY_BALL, BallType.POPUP];
same("T15 BALL_TYPE_NAMES has a name for every ball type", ballTypes, BALL_TYPE_NAMES);
same("T16 CATCH_NAMES has a word for every ball type a catch can be", ballTypes, CATCH_NAMES);
row("T17 every launch angle is one of the ball types", () => {
	const seen = new Set();
	for (let deg = -90; deg <= 90; deg += 0.5) seen.add(BallType.of(deg));
	return [missing([...seen], BALL_TYPE_NAMES).length === 0 && seen.size === 4, `types ${[...seen].join(", ")}`];
});
row("T18 a single, a double and a triple are named, and a home run by its runs, one to four", () => [
	[1, 2, 3].every((b) => HIT_NAMES[b]) && [1, 2, 3, 4].every((r) => HOMER_NAMES[r]) && [2, 3].every((n) => MULTI_OUTS[n]), "bases 1-3, runs 1-4, outs 2-3"]);
row("T19 every result the play layer gives over 480 plays is a name the result text has", () => {
	const bad = new Map();
	const flag = (what) => bad.set(what, (bad.get(what) ?? 0) + 1);
	const outcome = { pitch_ms: 38.0, attack_deg: 9.0, descent_deg: -6.0, spin_in: 0.0 };
	let seed = 0, plays = 0, hits = 0, catches = 0, homers = 0;
	for (const held of [[], [1, 2, 3]]) for (const outs of [0, 1]) for (const mph of [35, 62, 80, 94, 104]) for (const deg of [-12, 2, 12, 24, 36, 55]) for (const spray of [-38, -3, 29, 43]) {
		const launch = Launch.launch_state(mph, deg, spray, outcome, new Vec2(0.0, 0.0));
		launch.contact_at = new Vec3(0.0, 0.9, Field.FRONT_Z);
		const bases = [1, 2, 3].map((b) => held.includes(b) ? PlayCount.RUNNER : TL.Regulation.EMPTY);
		const r = PlayCount.simulate({ launch, t_contact: 0.45, rng: mulberry32(++seed), bases, outs });
		plays += 1;
		if (r.ruling === "foul") continue;
		if (!BALL_TYPE_NAMES[BallType.of(deg)]) flag(`ball type ${BallType.of(deg)}`);
		hits += r.hit ? 1 : 0;
		catches += r.out_how === "caught" ? 1 : 0;
		homers += r.scoring === "home_run" ? 1 : 0;
		if (r.scoring === "home_run" && !HOMER_NAMES[r.runs]) flag(`homer for ${r.runs}`);
		if (r.hit && r.scoring !== "home_run" && r.scoring !== "ground_rule_double" && !HIT_NAMES[r.bases]) flag(`hit of ${r.bases} bases`);
		if (r.outs > 1 && !MULTI_OUTS[r.outs]) flag(`${r.outs} outs`);
		if (r.out_how === "caught" && !CATCH_NAMES[r.ball_type]) flag(`catch of a ${r.ball_type}`);
		if (r.out_how === "caught" && !Defense.POSITIONS.includes(r.fielder)) flag(`catch by "${r.fielder}"`);
	}
	return [bad.size === 0 && plays === 480 && hits > 0 && catches > 0 && homers > 0, `${plays} plays, ${hits} hits, ${homers} homers, ${catches} catches, unnamed: ${[...bad].map(([k, n]) => `${k} x${n}`).join(", ") || "none"}`];
});

// ---- Levels: the key set is the select's options, and every per-level table has all of them ----
const LEVELS = pageDecl(PAGE, "LEVELS"), SLOW = pageDecl(PAGE, "SLOW", { TL });
const select = text.match(/<select\b[^>]*\bid="level"[^>]*>([\s\S]*?)<\/select>/)[1];
const options = [...select.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
row("T20 the level select offers exactly the levels LEVELS has", () => [options.length === keys(LEVELS).length && missing(options, LEVELS).length === 0, `select ${options.join(", ")}; LEVELS ${keys(LEVELS).join(", ")}`]);
for (const name of ["limitMs", "seen"]) {
	same(`T21 SLOW.${name} has a value for every level in the select`, options, SLOW[name]);
}
row("T22 every level-named table in SLOW is complete", () => {
	const levelled = Object.entries(SLOW).filter(([, v]) => v && typeof v === "object" && keys(v).some((k) => options.includes(k)));
	const bad = levelled.filter(([, v]) => missing(options, v).length).map(([k]) => k);
	return [bad.length === 0 && levelled.length >= 2, `${levelled.map(([k]) => k).join(", ")}; incomplete: ${bad.join(", ") || "none"}`];
});
const START_LEVEL = text.match(/const START_LEVEL = '?"?(\w+)/)?.[1];
row("T23 the level the page opens at is one of the levels", () => [Object.hasOwn(LEVELS, START_LEVEL), `${START_LEVEL}`]);
same("T24 SLOW.timingMs has a row for every timing button", pageWords(/chip\('timing', '(\w+)'/g), SLOW.timingMs);
row("T25 the shared swing picker renders all three valid swing types", () => {
	const render = text.match(/^function battingChips\([\s\S]*?^\}/m)?.[0];
	const buttons = render ? runInNewContext(`${render}\nbattingChips("swing", Hold.SWINGS, "normal")`, { Hold }) : "";
	const values = [...buttons.matchAll(/data-pick="swing" data-value="(\w+)"/g)].map((m) => m[1]);
	const types = values.map((key) => Hold.SWINGS[key]?.type);
	return [values.join(",") === "contact,normal,power" && types.every((type) => Object.hasOwn(TL.Swing.TYPES, type)), values.join(", ") || "no swing buttons"];
});
row("T26 each at-bat's situation pays for a single, a double, a triple and a home run", () => {
	const bad = pageDecl(PAGE, "SITUATIONS").filter((s) => s.worth.hits.length !== 4 || !Number.isFinite(s.worth.walk)).map((s) => s.when);
	return [bad.length === 0, `bad: ${bad.join(", ") || "none"}`];
});

console.log(failures.length ? `TABLES: FAIL ${failures.length} of ${passed() + failures.length}: ${failures.join("; ")}` : `TABLES: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

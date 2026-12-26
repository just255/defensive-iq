// node full-game-check.mjs [page]: Work the Count's full game without its screens. The seven scripts under every way his at-bats can end
// (full-game-walk.mjs), the rules, the result points, the clutch points, and the pressure of each of his at-bats. The first word of a row is its case's id.
// full-game-cases.json holds the games of the prototype the scripts were found with. Whole games on the page's code: full-game-page-check.mjs.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LAST_INNING, walkDay } from "./full-game-walk.mjs";
import { BOTTOM_HALF, TIN_SOURCE, tinTable } from "./leverage-slice.mjs";
import { readText } from "./read-text.mjs";
import { argPage, checker, loadPage } from "./tl-blocks.mjs";

const PAGE = argPage(), { row, passed, failures } = checker();
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "leaderboard-rivals", "lineup", "game-rules", "game-endings", "game-days", "game-script", "result-points"];
const page = loadPage(BLOCKS, PAGE), { GameDays, GameRules, GameScript, ResultPoints, TL } = page;
const DAYS = [1, 2, 3, 4, 5, 6, 7], HIS_TO_DECIDE = [2, 3, 5, 7];
const { EMPTY, OUTS_PER_HALF } = TL.Regulation, { AWAY, HOME } = GameRules, OUTS = [0, 1, 2], NAMES = { K: "all outs", "1B": "all singles" };
const text = JSON.stringify, same = (a, b) => text(a) === text(b), on = (bases) => bases.filter((slot) => slot !== EMPTY);

// The day's whole game when he makes `result` every time, moved as a teammate's would be.
function playDay({ GameDays: days, GameRules: rules, GameScript: script }, number, result) {
	let state = script.start(number);
	while (script.waits(state) !== "over") {
		if (script.waits(state) === "scripted") {
			state = script.next(state);
			continue;
		}
		const { words, ...play } = rules.resolve(result, state.game.outs, state.game.bases, days.HIM, (slot) => days.TEAMS[HOME].men[slot].speed);
		state = script.his(state, play, words, { scores: [], line: {} });
	}
	return state;
}
const won = ({ game }) => game.runs[HOME] > game.runs[AWAY];

// ---- G8: the walk ----
// What walkDay gives for a day of `at`; throws on the first thing wrong with the day.
function checkDay(at, number) {
	const day = at.GameDays.DAYS.find((one) => one.day === number), need = (ok, what) => { if (!ok) throw new Error(what); };
	need(at.Staff.PITCHERS.some(({ id }) => id === day.pitcher), `no pitcher "${day.pitcher}"`);
	need(day.line.length === LAST_INNING && day.away.length === LAST_INNING, `the other team needs ${LAST_INNING} innings`);
	need(day.home.every((turn) => turn.split(" ").length === at.GameDays.HIM), "a time through the order is not eight teammates");
	for (const results of [...day.away, ...day.home]) results.split(" ").forEach(at.GameRules.parse);
	const walk = walkDay(at, number);
	need(!day.swings || !won(playDay(at, number, "K")) && won(playDay(at, number, "1B")), "called a day his bat decides, and it is not");
	return walk;
}
// The days together; `walks` are checkDay's.
function checkWeek(at, walks) {
	const { DAYS: days } = at.GameDays, missing = at.GameEndings.KINDS.filter((kind) => !walks.some(({ kinds }) => kinds.has(kind)));
	if (!same(days.map(({ day }) => day), DAYS)) throw new Error("not days 1 to 7");
	if (days.filter(({ swings }) => swings).length < 2) throw new Error("fewer than two days are decided by his bat");
	if (missing.length) throw new Error(`no day ever walks: ${missing.join(", ")}`);
}
const walks = [];
for (const number of DAYS) row(`G8 day ${number}: every ending of every at-bat of his, to the end of the game`, () => {
	const walk = checkDay(page, number), { situations, endings, games, most, last } = walk;
	walks.push(walk);
	return [situations > 0, `${situations} situations, ${endings} endings, ${Number(games).toExponential(1)} games, at most ${most} at-bats, last inning ${last}`];
});
row("G8 the week: seven days, two or more his bat decides, every kind of ending walked", () => {
	checkWeek(page, walks);
	return [walks.length === DAYS.length, `${walks.length} days walked`];
});

// The page with `old`, which its text must hold exactly once, changed to `wrong`.
function pageWith(old, wrong) {
	const source = readText(PAGE), found = source.split(old).length - 1;
	if (found !== 1) throw new Error(`the page's text has this ${found} times, not once: ${old}`);
	const folder = mkdtempSync(join(tmpdir(), "count-rule-")), file = join(folder, "index.html");
	try {
		writeFileSync(file, source.replace(old, () => wrong));
		return loadPage(BLOCKS, file);
	} finally {
		rmSync(folder, { recursive: true });
	}
}
// Each must be refused, and for its own reason. `day`: a change to one day in a page of its own; `rule`: a change to the page's text.
const brokenDay = (number, change) => () => {
	const own = loadPage(BLOCKS, PAGE);
	change(own.GameDays.DAYS[number - 1]);
	checkDay(own, number);
};
const brokenRule = (number, old, wrong) => () => checkDay(pageWith(old, wrong), number);
const BROKEN = [
	["the other team stops after two outs", brokenDay(1, (day) => { day.away[0] = "F8 K"; }), /no result 3 for the other team/],
	["the other team bats on after three outs", brokenDay(1, (day) => { day.away[0] += " 1B7"; }), /results left after its third out/],
	["the other team's line does not match its at-bats", brokenDay(2, (day) => { day.line[3] = 2; }), /its line says 2/],
	["too few times through the order", brokenDay(4, (day) => { day.home.length = 4; }), /no result for teammate/],
	["seven teammates in one time through", brokenDay(3, (day) => { day.home[2] = day.home[2].slice(3); }), /not eight teammates/],
	["a result that does not exist", brokenDay(3, (day) => { day.home[0] = day.home[0].replace("1B9", "4B9"); }), /unknown result/],
	["a game that can still be tied after the 12th", brokenDay(7, (day) => {
		for (const i of [9, 10, 11]) {
			day.away[i] = "K K K";
			day.line[i] = 0;
		}
		day.home.fill("K K K K K K K K", 4);
	}), /no result 1 for the other team in inning 13/],
	["a pitcher who is not on the staff", brokenDay(5, (day) => { day.pitcher = "nobody"; }), /no pitcher/],
	["a day called his to decide that is won anyway", brokenDay(1, (day) => { day.swings = true; }), /his bat decides/],
	["a week with one day he decides", () => {
		const own = loadPage(BLOCKS, PAGE);
		for (const day of own.GameDays.DAYS) day.swings = day.day === 2;
		checkWeek(own, walks);
	}, /fewer than two/],
	["rule off: a walk-off does not end the game", brokenRule(7, "if (last && next.runs[HOME] > next.runs[AWAY]) {", "if (false) {"), /walk-off does not end/],
	["rule off: every run counts on a walk-off", brokenRule(7, "if (last && !play.homer) {", "if (false) {"), /more runs than it needs/],
	["rule off: the home team bats in the 9th when ahead", brokenRule(1, "next.over = late && next.runs[HOME] > next.runs[AWAY];", "next.over = false;"), /goes on after it is decided/],
	["rule off: runners stay on after the third out", brokenRule(3, "Object.assign(next, { outs: 0, bases: [...EMPTY_BASES] });", "Object.assign(next, { outs: 0, bases: [...game.bases] });"), /does not start clean|in two places/],
	["rule off: the order starts over each inning", brokenRule(3, "next.up[side] = (game.up[side] + 1) % ORDER;", "next.up[side] = next.outs >= OUTS ? 0 : (game.up[side] + 1) % ORDER;"), /order skips/],
	["the walk leaves out the double play", brokenRule(2, "put(\"double play\");", ""), /an ending is not walked/],
	["rule off: a tie after nine ends the game", brokenRule(7, "} else if (late && next.runs[AWAY] !== next.runs[HOME]) {", "} else if (late) {"), /ends too early/],
];
for (const [name, run, want] of BROKEN) row(`G8 refused: ${name}`, () => {
	let said = "accepted";
	try {
		run();
	} catch (error) {
		said = error.message;
	}
	return [want.test(said), said];
});

// ---- G6, G7: the page's game and the prototype's ----
const GAMES = JSON.parse(readText(new URL("full-game-cases.json", import.meta.url)));
for (const number of DAYS) for (const [his, name] of Object.entries(NAMES)) row(`G6 day ${number}, ${name}: score, outs and runners after every at-bat are the prototype's`, () => {
	const { after: want } = GAMES.find((game) => game.day === number && game.his === his), { game, log } = playDay(page, number, his);
	const got = [...log.map(({ after }) => after), game].map(({ runs, outs, bases }) => [runs, outs, bases]), whole = [...want, want.at(-1)];
	const at = whole.findIndex((one, i) => !same(one, got[i]));
	return [want.length > 0 && got.length === whole.length && at < 0, at < 0 ? `${log.length} at-bats, the prototype's ${want.length}` : `at-bat ${at + 1}: ${text(got[at])}, not ${text(whole[at])}`];
});
for (const number of HIS_TO_DECIDE) row(`G7 day ${number} is lost on all outs and won on all singles`, () => {
	const outs = playDay(page, number, "K"), singles = playDay(page, number, "1B");
	return [!won(outs) && won(singles), `${outs.game.runs.join("-")} and ${singles.game.runs.join("-")}, the other team first`];
});

// ---- G10: a walk-off ----
// Bottom of the 9th, tied at 3, men on first and second.
function walkOff(play) {
	const { game, runs } = GameRules.fold({ ...GameRules.newGame(), inning: 9, half: HOME, bases: [0, 1, EMPTY], runs: [3, 3], up: [0, 2] }, play);
	return { score: game.runs, over: game.over, runs };
}
const lastSwing = (name, play, want) => row(`G10 ${name}`, () => { const got = walkOff(play); return [same(got, want), text(got)]; });
lastSwing("a walk-off double, men on first and second, tied: wins by one", { outs: 0, scored: [1, 0], bases: [EMPTY, 2, EMPTY], homer: false }, { score: [3, 4], over: true, runs: 1 });
lastSwing("a walk-off homer, the same men on: all three count", { outs: 0, scored: [1, 0, 2], bases: [EMPTY, EMPTY, EMPTY], homer: true }, { score: [3, 6], over: true, runs: 3 });

// ---- G11, U3, U4: the points ----
const RESULT_PART = 20;   // points: the Result part of a pitch
const { WORTH } = ResultPoints, share = (before, runs, gap, outs) => ResultPoints.withRuns(before, { runs, gap, outs });
row("G11 the five examples, in points", () => {
	const examples = [
		["a soft fly brings in the run that ties it", share(0, 1, -1, 1), 10],
		["the same fly, down 7", share(0, 1, -7, 1), 2],
		["a soft double-play ball brings in a run, down 3", share(0, 1, -3, 2), 3],
		["a single with nobody on, tied", share(WORTH.hits[0], 0, 0, 0), 14],
		["a single brings in one, down 4", share(WORTH.hits[0], 1, -4, 0), 19],
	].map(([name, got, want]) => ({ name, got: Math.round(RESULT_PART * got), want }));
	return [examples.every(({ got, want }) => got === want), examples.map(({ name, got, want }) => `${name} ${got}${got === want ? "" : `, not ${want}`}`).join("; ")];
});
// [name, what the page gives, what it must be], one row.
const equal = (name, cases) => row(name, () => {
	const wrong = cases.filter(([, got, want]) => !same(got, want));
	return [cases.length > 0 && !wrong.length, wrong.map(([what, got, want]) => `${what}: ${text(got)}, not ${text(want)}`).join("; ") || `${cases.length} cases`];
});
const each = [[2, 0.5], [3, 0.25], [4, 0.25], [5, 0.1]];
equal("U3 a run by the score's difference, ahead and behind; the cap; one out and two", [
	...each.flatMap(([gap, want]) => [[`${gap} ahead`, share(0, 1, gap, 0), want], [`${gap} behind`, share(0, 1, -gap, 0), want]]),
	["a single and one run, tied", share(0.7, 1, 0, 0), 1], ["one out", share(0, 1, 0, 1), 0.5], ["two outs", share(0, 1, 0, 2), 0.25],
]);
equal("G11 what each result is worth by itself: a walk .6, a single .7, a double .85, a triple .95, a homer 1", [
	["a walk", WORTH.walk, 0.6], ["the hits", WORTH.hits, [0.7, 0.85, 0.95, 1]],
]);
equal("U4 the day's score is rounded once", [["[[1, 2], [1, 1]]", ResultPoints.day([[1, 2], [1, 1]]), 1]]);

// ---- T4 to T8: the clutch points ----
// Every number here is typed from the owner's table or worked out by hand from the scores beside it. His at-bat in `inning` that takes the home
// lead from `was` to `is`; `over`: the game ends on it.
const swing = (inning, was, is, over = false) => ({ before: { inning, runs: [10, 10 + was] }, after: { inning, runs: [10, 10 + is], over }, runs: is - was });
// [what, was, is, points in innings 1 to 3, 4 to 6, 7 on].
const CLUTCH = [
	["no run, tied", 0, 0, 0, 0, 0], ["no run, one behind", -1, -1, 0, 0, 0], ["no run, one ahead", 1, 1, 0, 0, 0],
	["takes the lead from a tie", 0, 1, 8, 12, 16], ["takes the lead by four", 0, 4, 8, 12, 16], ["takes the lead from one behind", -1, 1, 8, 12, 16], ["takes the lead from three behind", -3, 1, 8, 12, 16],
	["ties it from one behind", -1, 0, 6, 9, 12], ["ties it from four behind", -4, 0, 6, 9, 12],
	["one ahead already", 1, 2, 4, 6, 8], ["still one behind", -2, -1, 4, 6, 8], ["from three behind to two", -3, -2, 4, 6, 8], ["from five behind to two", -5, -2, 4, 6, 8],
	["two ahead already", 2, 3, 4, 6, 8], ["two ahead already, by four more", 2, 6, 4, 6, 8],
	["still three behind", -4, -3, 0, 0, 0], ["three ahead already", 3, 4, 0, 0, 0],
];
const INNINGS_OF = [[1, 2, 3], [4, 5, 6], [7, 8, 9, 10, 12]];
equal("T4 clutch: what an at-bat's runs do to the game, in every inning: each line of the table from both sides of its bounds", CLUTCH.flatMap(([what, was, is, ...wants]) =>
	INNINGS_OF.flatMap((innings, part) => innings.map((inning) => [`${what}, inning ${inning}`, ResultPoints.clutch(swing(inning, was, is)), wants[part]]))));
equal("T4 clutch: the game won on it is 20, however it stood", [[-3, 1], [-1, 1], [0, 1], [0, 4]].flatMap(([was, is]) => [9, 10, 12].map((inning) => [`${was} to ${is}, inning ${inning}`, ResultPoints.clutch(swing(inning, was, is, true)), 20])));
// His at-bat as the rules take it: from the score, the visitors' first, with `outs` out and `bases`, to what `play` makes of it.
function batted([inning, runs, outs, bases], play) {
	const before = { ...GameRules.newGame(), inning, half: HOME, outs, bases, runs, up: [0, GameDays.HIM] }, { game: after, runs: scored } = GameRules.fold(before, { homer: false, bases: [EMPTY, EMPTY, EMPTY], ...play });
	return { before, after, runs: scored };
}
// [the score after it, whether the game is over, its inning, the points].
const clutchAt = (moment, play) => { const entry = batted(moment, play); return [entry.after.runs, entry.after.over, entry.after.inning, ResultPoints.clutch(entry)]; };
equal("T5 clutch: a run as the game is lost wins nothing: day 5, two out in the 9th, down 5-3, a single brings one home and the runner is the third out", [
	["the single", clutchAt([9, [5, 3], 2, [7, EMPTY, EMPTY]], { outs: 1, scored: [7] }), [[5, 4], true, 9, 8]],
]);
equal("T6 clutch: a run on the third out counts in the inning the at-bat began in, and one on a double play as any other", [
	["the 3rd, a tie", clutchAt([3, [1, 0], 2, [EMPTY, EMPTY, 7]], { outs: 1, scored: [7] }), [[1, 1], false, 4, 6]],
	["the 6th, a tie: day 5", clutchAt([6, [5, 4], 2, [EMPTY, EMPTY, 7]], { outs: 1, scored: [7] }), [[5, 5], false, 7, 9]],
	["a double play in the 5th, a tie", clutchAt([5, [2, 1], 0, [7, EMPTY, 6]], { outs: 2, scored: [6] }), [[2, 2], false, 5, 9]],
]);
equal("T7 clutch: a walk-off is 20, with runs it does not need (day 3, two men home and one counts) and on a homer", [
	["day 3's error", clutchAt([9, [3, 3], 2, [7, 6, EMPTY]], { outs: 0, scored: [6, 7], bases: [GameDays.HIM, EMPTY, EMPTY] }), [[3, 4], true, 9, 20]],
	["a homer, a man on", clutchAt([9, [3, 3], 0, [7, EMPTY, EMPTY]], { outs: 0, scored: [7, GameDays.HIM], homer: true }), [[3, 5], true, 9, 20]],
	["a grand slam, three behind", clutchAt([9, [6, 3], 2, [7, 6, 5]], { outs: 0, scored: [5, 6, 7, GameDays.HIM], homer: true }), [[6, 7], true, 9, 20]],
]);
// The clutch points of each at-bat of his on the seven days, all singles and all homers, by hand from the score before and after each.
const CLUTCH_DAYS = { "1B": [[0, 0, 0, 0], [0, 0, 0], [0, 0, 0, 8], [0, 0, 0, 0], [0, 0, 9, 0], [0, 0, 12, 0], [0, 0, 0, 0]],
	HR: [[0, 0, 0, 0], [8, 6, 0], [8, 6, 6, 0], [4, 6, 0, 8], [0, 6, 12, 0], [6, 6, 6, 0], [8, 0, 0, 0]] };
for (const [result, wants] of Object.entries(CLUTCH_DAYS)) equal(`T8 clutch: each at-bat of the seven days and each day's sum, all ${result}`, DAYS.flatMap((number, i) => {
	const his = playDay(page, number, result).log.filter(({ side, slot }) => side === HOME && slot === GameDays.HIM);
	return [[`day ${number}`, his.map((entry) => ResultPoints.clutch(entry)), wants[i]], [`day ${number}, the sum`, ResultPoints.dayClutch(his), wants[i].reduce((a, b) => a + b)]];
}));

// ---- G12, G13: the pressure ----
const COUNTS = [0, 1, 2, 3].flatMap((balls) => [0, 1, 2].map((strikes) => [balls, strikes]));
const maskOf = (bases) => bases.reduce((mask, slot, i) => mask + (slot === EMPTY ? 0 : 2 ** i), 0);
const pressure = ({ inning, outs, bases, diff }, [balls, strikes]) => TL.Leverage.li(inning, BOTTOM_HALF, outs, maskOf(bases), diff, balls, strikes);
row("G12 the pressure of each day's first and last at-bat of his is the source table's, and the 11th's is the 9th's", () => {
	const source = tinTable(TIN_SOURCE.repo, TIN_SOURCE.commit, TIN_SOURCE.path), wrong = [];
	const wanted = ({ inning, outs, bases, diff }, count) => {
		const held = Math.max(source.diff_min, Math.min(source.diff_max, diff));
		return source.rows[[Math.min(inning, 9), BOTTOM_HALF, outs, maskOf(bases)].join()][held - source.diff_min][source.counts.indexOf(count.join("-"))];
	};
	let reads = 0;
	const read = (moment, count, want) => {
		const got = pressure(moment, count);
		reads += 1;
		if (!Number.isFinite(want) || got !== want) wrong.push(`${text(moment)} at ${count.join("-")}: ${got}, not ${want}`);
	};
	for (const number of DAYS) for (const his of Object.keys(NAMES)) {
		const atBats = playDay(page, number, his).log.filter(({ side, slot }) => side === HOME && slot === GameDays.HIM);
		for (const { before: { inning, outs, bases, runs } } of [atBats[0], atBats.at(-1)]) for (const count of COUNTS) {
			const moment = { inning, outs, bases, diff: runs[HOME] - runs[AWAY] };
			read(moment, count, wanted(moment, count));
			read({ ...moment, inning: 11 }, count, wanted({ ...moment, inning: 9 }, count));
		}
	}
	return [reads > 0 && !wrong.length, `${reads} reads, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});
row("G13 every situation the walk meets has its pressure at every count, and no missing row is logged", () => {
	const errors = [], moments = walks.flatMap((walk) => walk.moments), shared = page.console;
	page.console = { error: (said) => errors.push(said) };
	let odd = 0;
	try {
		for (const moment of moments) for (const count of COUNTS) odd += !Number.isFinite(pressure(moment, count));
	} finally {
		page.console = shared;
	}
	return [walks.length === DAYS.length && !odd && !errors.length, `${walks.length} days, ${moments.length * COUNTS.length} reads, ${odd} not a number, ${errors.length} logged${errors.length ? `; first ${errors[0]}` : ""}`];
});

// ---- U1, U2, U2b: what a result does to the men on base ----
const CODES = ["K", "PO", "F", "GO", "RO", "DP", "FC", "BB", "1B", "2B", "3B", "HR", "E"], BATTER = 5, SPEEDS = [30, 50, 80];
const basesOf = (mask) => [0, 1, 2].map((slot) => (mask >> slot & 1 ? slot : EMPTY));
row("U1 no result loses or makes a man, and a man forced to run is not where he was", () => {
	const wrong = [];
	let tried = 0;
	for (const code of CODES) for (const outs of OUTS) for (let mask = 0; mask < 8; mask++) for (const speed of SPEEDS) {
		const bases = basesOf(mask), men = [...on(bases), BATTER], play = GameRules.resolve(code, outs, bases, BATTER, () => speed);
		const placed = [...play.scored, ...on(play.bases)], ended = outs + play.outs >= OUTS_PER_HALF;
		tried += 1;
		const kept = ended ? !placed.length : men.length === play.outs + placed.length && new Set(placed).size === placed.length && placed.every((slot) => men.includes(slot));
		if (!kept) wrong.push(`${code}, ${outs} out, ${text(bases)}: ${text(play)}`);
	}
	for (const code of ["GO", "BB", "FC", "DP"]) {
		const bases = basesOf(7), play = GameRules.resolve(code, 0, bases, BATTER, () => SPEEDS[1]);
		if (play.bases.some((slot, i) => slot === bases[i])) wrong.push(`${code}, bases full: ${text(play.bases)}, a man stayed`);
	}
	return [tried === CODES.length * 24 * SPEEDS.length && !wrong.length, `${tried} results, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});
// What a result says for each number of outs and each set of men on, by hand. Most say one thing. Of three it hangs on the moment: a fly out
// with a man on third and an out to spare is a sacrifice; two are out only with a man on first and an out to spare; a choice needs a man on first.
const PLACE_WORDS = ["the mound", "the catcher", "first", "second", "third", "short", "left", "center", "right"];
const ALWAYS = { K: "Strikeout", PO4: "Pop out to second", RO3: "Ground out to first", BB: "Walk", "1B7": "Single to left", "2B9": "Double to right", "3B8": "Triple to center", HR7: "Home run to left", E5: "Safe on an error to third" };
row("U1b what a result is called, with every number of outs and any men on: the nine places, and a homer is the only homer", () => {
	const wrong = [], ON_FIRST = [1, 3, 5, 7], ON_THIRD = [4, 5, 6, 7];   // sets of men on, as basesOf numbers them
	let asked = 0;
	const says = (token, outs, mask, words) => {
		const got = GameRules.resolve(token, outs, basesOf(mask), BATTER, () => SPEEDS[1]), homer = token.startsWith("HR");
		asked += 1;
		if (got.words !== words || got.homer !== homer) wrong.push(`${token}, ${outs} out, ${text(basesOf(mask))}: "${got.words}", homer ${got.homer}, not "${words}", ${homer}`);
	};
	PLACE_WORDS.forEach((place, i) => says(`GO${i + 1}`, 0, 0, `Ground out to ${place}`));
	for (const outs of OUTS) for (let mask = 0; mask < 8; mask++) {
		for (const [token, words] of Object.entries(ALWAYS)) says(token, outs, mask, words);
		says("F8", outs, mask, outs < 2 && ON_THIRD.includes(mask) ? "Sacrifice fly to center" : "Fly out to center");
		says("DP6", outs, mask, outs < 2 && ON_FIRST.includes(mask) ? "Double play" : "Ground out to short");
		says("FC6", outs, mask, ON_FIRST.includes(mask) ? "Fielder's choice to short" : "Ground out to short");
	}
	return [asked > 0 && !wrong.length, `${asked} results, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});
// Where the man on `from` stands after `code`, at `speed`: 1 to 3, or 4 when he scored.
function reached(code, from, speed, outs) {
	const bases = [EMPTY, EMPTY, EMPTY];
	bases[from - 1] = 0;
	const play = GameRules.resolve(code, outs, bases, BATTER, () => speed);
	return play.scored.includes(0) ? 4 : play.bases.indexOf(0) + 1;
}
equal("U2 who takes the extra base: speeds 39 and 40, 74 and 75, with 0, 1 and 2 outs", [
	["1B", 2, 39, [3, 3, 4]], ["1B", 2, 40, [4, 4, 4]], ["1B", 1, 74, [2, 2, 2]], ["1B", 1, 75, [3, 3, 3]], ["2B", 1, 74, [3, 3, 4]], ["2B", 1, 75, [4, 4, 4]],
].map(([code, from, speed, want]) => [`${code} from ${from} at ${speed}`, OUTS.map((outs) => reached(code, from, speed, outs)), want]));
row("U2b every man has a running speed, his is 50, and a man without one is an error", () => {
	const { HIM, TEAMS } = GameDays, without = TEAMS.flatMap(({ men }) => men).filter(({ speed }) => !Number.isFinite(speed)).map(({ name }) => name);
	const his = TEAMS[HOME].men[HIM].speed;
	const said = [["1B", 1], ["1B", 2], ["2B", 1]].map(([code, from]) => {
		try {
			return `${code} from ${from}: he reached ${reached(code, from, undefined, 0)}`;
		} catch (error) {
			return error.message;
		}
	});
	return [TEAMS.every(({ men }) => men.length === 9) && !without.length && his === 50 && said.every((one) => /has no running speed/.test(one)), `without: ${without.join(", ") || "nobody"}; his ${his}; ${said.join("; ")}`];
});

// ---- U7 ----
row("U7 a script that runs out says so", () => {
	const own = loadPage(BLOCKS, PAGE);
	own.GameDays.DAYS[2].home.length = 4;
	try {
		return [false, `day 3 was played to its end, ${playDay(own, 3, "K").game.runs.join("-")}`];
	} catch (error) {
		return [error instanceof own.GameScript.RanOut, error.message];
	}
});

console.log(failures.length ? `FULL GAME: FAIL ${failures.length} of ${passed() + failures.length}` : `FULL GAME: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

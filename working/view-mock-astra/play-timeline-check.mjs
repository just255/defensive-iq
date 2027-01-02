// node play-timeline-check.mjs [page]: the full game's scripted plays as timelines (page/blocks/play-timeline.js), what a timeline says at a
// moment (page/blocks/play-moment.js), how a man gets about (page/blocks/motion.js), who is named (page/blocks/play-names.js), and the kind and
// fielder the rules hand out for them. Every play of the seven days that the walk (full-game-walk.mjs) meets, each once. Each row is also run on wrong versions of the code, which it must refuse; it says what it caught.
// Expected places and times are worked out here by hand, never read from the blocks. The first word of a row is its case's id.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { scriptedPlays } from "./full-game-walk.mjs";
import { batsLeft, batSign } from "./play-stake.mjs";
import { openPage, phone, playDay, pressButton, strikeOut } from "./stand-in-page.mjs";
import { argPage, checker, loadPage } from "./tl-blocks.mjs";
import { brokenBlock, withPage } from "./wrong-versions.mjs";

const PAGE = argPage(), { row, passed, failures } = checker(), text = JSON.stringify, same = (a, b) => text(a) === text(b);
const FOLDER = PAGE instanceof URL ? dirname(fileURLToPath(PAGE)) : dirname(PAGE);
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "leaderboard-rivals", "lineup", "game-rules", "game-endings", "game-days", "game-script", "motion", "play-hands", "play-timeline", "play-moment", "play-names"];
const page = loadPage(BLOCKS, PAGE), { GameDays, GameRules } = page, WALL = page.TL.PlayCount.COUNT_PARK;
const EMPTY = -1, OUTS_PER_HALF = 3, AWAY = 0, HOME_SIDE = 1, BATTER = 5, DAYS = [1, 2, 3, 4, 5, 6, 7];
// A diamond of 90 ft sides, in meters: first, second and third.
const D = 90 * .3048 / Math.SQRT2, PLACES = { home: [0, 0], first: [D, D], second: [0, 2 * D], third: [-D, D] };
const HAIR = 1e-6;   // meters, or ms: what a sum of floats may be off
const near = (a, b, by = HAIR) => Math.hypot(a[0] - b[0], a[1] - b[1]) < by;
const placeOf = (p) => Object.keys(PLACES).find((name) => near(p, PLACES[name])) ?? `${p.map((v) => v.toFixed(1))}`;

// ---- Wrong versions ----
const broken = (id, edits) => brokenBlock(BLOCKS, PAGE, id, edits);
// One row: `find(blocks)` gives { tried, wrong: [what is wrong] }. The page's own blocks have nothing wrong, and each of `mutants`,
// [name, block id, edits], has.
function held(name, find, mutants) {
	row(name, () => {
		const { tried, wrong } = find(page);
		const caught = mutants.map(([what, id, edits]) => ({ what, found: find(broken(id, edits)).wrong }));
		const missed = caught.filter(({ found }) => !found.length).map(({ what }) => what);
		return [tried > 0 && !wrong.length && !missed.length, [`${tried} tried, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`,
			...caught.map(({ what, found }) => found.length ? `caught "${what}": ${found.length} wrong, first ${found[0]}` : `MISSED "${what}"`)].join("; ")];
	});
}

// ---- The plays ----
const { all: ALL, met } = scriptedPlays(page, DAYS), called = ({ day, before, words, runs }) => `${day ? `day ${day}, ` : ""}${before.half ? "bottom" : "top"} ${before.inning}, ${before.outs} out, ${text(before.bases)}: ${words}, ${runs} in`;
const perKind = ALL.reduce((sum, { play: { kind } }) => ({ ...sum, [kind]: (sum[kind] ?? 0) + 1 }), {});
row("the walk hands out every scripted play", () => [ALL.length > 0, `${met} met, ${ALL.length} different; ${Object.entries(perKind).map(([kind, n]) => `${kind} ${n}`).join(", ")}`]);
// The entry of the result `token` in a game of our own: the other team's 3rd inning unless `game` says else.
function entryOf(token, outs, bases, { speed = 50, game = {} } = {}) {
	const before = { ...GameRules.newGame(), inning: 3, outs, bases, up: [BATTER, BATTER], ...game }, { words, ...play } = GameRules.resolve(token, outs, bases, BATTER, () => speed);
	const { game: after, runs } = GameRules.fold(before, play);
	return { side: before.half, slot: BATTER, before, play, runs, words, after };
}
// Looks at every play of `entries` with `look(play, entry, say)`; one that cannot be drawn is wrong too.
function through({ PlayTimeline }, entries, look, park = WALL) {
	const wrong = [];
	for (const entry of entries) {
		const say = (what) => wrong.push(`${called(entry)}: ${what}`);
		try {
			look(PlayTimeline.make(entry, park), entry, say);
		} catch (error) {
			say(`threw ${error.message}`);
		}
	}
	return { tried: entries.length, wrong };
}

// ---- C1: the totals, the order and the end ----
// Every number in `value`, however deep. These alone may be null: a man who does not run, slide, go out or leave, and a ball with nobody to it.
const NULLABLE = ["end", "breaks", "there", "slide", "outAt", "sender", "taker", "sign"];
const numbers = (value, key = "") => typeof value === "number" ? [value] : value === null && !NULLABLE.includes(key) ? [NaN]
	: value && typeof value === "object" ? Object.entries(value).flatMap(([name, one]) => numbers(one, name)) : [];
const READ = 1000, READ_THIRD = 1300, SIGN = 1420;   // ms a result stays, a third out does, and a run does
const totals = (at) => through(at, ALL, (play, entry, say) => {
	const { before, after } = entry, { events, dur } = play, board = at.PlayMoment.boardAt(play, dur), outs = before.outs + entry.play.outs, ends = outs === OUTS_PER_HALF;
	if (!same(board.runs, after.runs)) say(`runs ${board.runs}, not ${after.runs}`);
	if (board.outs !== outs) say(`${board.outs} outs, not ${outs}`);
	if (!same(board.bases, after.bases)) say(`bases ${board.bases}, not ${after.bases}`);
	if (board.inning !== before.inning || board.half !== before.half) say("another half on the board");
	if (!numbers({ ...play, entry: 0 }).every(Number.isFinite)) say("a number is not finite");
	if (events.some(({ t }, i) => t < (events[i - 1]?.t ?? 0) || t > dur)) say("events out of order, or after the end");
	if (events.filter(({ what }) => what === "call").length !== 1) say("not told once");
	const third = ends ? events.findLastIndex(({ what }) => what === "out") : events.length;
	if (events.slice(third + 1).some(({ what }) => what !== "call")) say(`after the third out: ${events.slice(third + 1).map(({ what }) => what)}`);
	const shown = events.filter(({ what }) => ["call", "out", "run"].includes(what)).at(-1).t, stays = ends ? READ_THIRD : READ;
	if (dur - shown < stays) say(`the result stays ${dur - shown} ms, not ${stays}`);
	const run = events.findLast(({ what }) => what === "run");
	if (run && dur - run.t < SIGN - HAIR) say(`the run stays ${dur - run.t} ms, not ${SIGN}`);
	if (!same(play, at.PlayTimeline.make(entry, WALL))) say("another timeline the second time");
});
const STANDING = ["the third-out man left standing", "play-timeline", [
	["out(runner, relay, SECOND);", "if (!ends || twice) out(runner, relay, SECOND);"],
	["if (made !== play.outs) throw", "if (false) throw"]]];
held("C1 every play: runs, outs and bases at its end are the game's, its times are finite and in order, nothing follows a third out, and the result stays long enough", totals, [
	STANDING,
	["every man home counts at a walk-off", "play-timeline", [["play.scored.slice(0, entry.runs)", "play.scored"]]],
	["the mock's 420 ms", "play-timeline", [["READING = 1000, READING_THIRD = 1300", "READING = 420, READING_THIRD = 420"]]]]);

// ---- T2: who ends where, who is out, and who fields it ----
// The one play of the seven days in the top of `inning` of day `day` that came of `token` with a man on first.
function real(day, inning, token) {
	const { kind, fielder } = GameRules.resolve(token, 1, [0, EMPTY, EMPTY], BATTER, () => 50);
	const found = ALL.filter((one) => one.day === day && one.side === AWAY && one.before.inning === inning && one.play.kind === kind && one.play.fielder === fielder);
	if (found.length !== 1) throw new Error(`day ${day}, inning ${inning}: ${found.length} plays as ${token}`);
	return found[0];
}
const E = EMPTY;
row("P2 a given landing place wins", () => {
	const cases = [["GO6", 105, -22], ["PO4", 93, 19], ["F8", 324, -7], ["1B7", 151, -31], ["2B8", 311, 14], ["3B9", 285, 39], ["HR7", 351, -36]];
	for (const [token, feet, degrees] of cases) {
		const entry = entryOf(token, 0, [E, E, E]), a = degrees * Math.PI / 180;
		entry.play.landing = [feet, degrees];
		const { to } = page.PlayTimeline.make(entry, WALL).ball[1];
		if (!near(to, [feet * .3048 * Math.sin(a), feet * .3048 * Math.cos(a)])) return [false, `${token} went to ${to}`];
	}
	return [true, `${cases.length} landings`];
});
if (process.env.TIMELINE_BEFORE) row("P2 without a landing place", () => {
	const prior = loadPage(BLOCKS, process.env.TIMELINE_BEFORE);
	const changed = ALL.filter((entry) => !same(page.PlayTimeline.make(entry, WALL), prior.PlayTimeline.make(entry, WALL)));
	return [!changed.length, `${ALL.length} compared, ${changed.length} changed`];
});
// [what, entry, the base each man on base ends on, first to third, the batter's, the outs in order, who fields it]. A man's base is the one he
// runs for, `to`; he is there when the timeline says he touches it. A batter out in the air has run for first.
const CASES = [
	["day 2, top 6th, DP5: two outs", () => real(2, 6, "DP5"), ["second"], "first", ["second", "first"], "3B"],
	["day 5, top 5th, FC6: one out", () => real(5, 5, "FC6"), ["second"], "first", ["second"], "SS"],
	["double play for the third out, the others go", () => entryOf("DP6", 1, [1, 2, 3]), ["second", "third", "home"], "first", ["second", "first"], "SS"],
	["fielder's choice for the third out, the others go", () => entryOf("FC4", 2, [1, 2, 3]), ["second", "third", "home"], "first", ["second"], "2B"],
	["ground out for the third out, men on", () => entryOf("GO6", 2, [1, 2, 3]), ["second", "third", "home"], "first", ["second"], "SS"],
	["fly out for the third out, men on", () => entryOf("F8", 2, [1, E, 3]), ["first", E, "third"], "first", ["air"], "CF"],
	["double play, a man on third", () => entryOf("DP6", 0, [1, E, 3]), ["second", E, "home"], "first", ["second", "first"], "SS"],
	["double play the first baseman fields", () => entryOf("DP3", 0, [1, E, E]), ["second"], "first", ["second", "first"], "1B"],
	["bases-full walk", () => entryOf("BB", 1, [1, 2, 3]), ["second", "third", "home"], "first", [], ""],
	["error", () => entryOf("E5", 1, [1, 2, E]), ["second", "third"], "first", [], "3B"],
	["error by the second baseman", () => entryOf("E4", 1, [1, 2, E]), ["second", "third"], "first", [], "2B"],
	["sacrifice fly", () => entryOf("F9", 0, [1, E, 3]), ["first", E, "home"], "first", ["air"], "RF"],
	["ground out to first", () => entryOf("RO3", 0, [E, 2, E]), [E, "third"], "first", ["first"], "1B"],
	["single, a slow man held at third", () => entryOf("1B7", 0, [E, 2, E], { speed: 39 }), [E, "third"], "first", [], "LF"],
	["single, a fast man from first to third", () => entryOf("1B9", 0, [1, E, E], { speed: 75 }), ["third"], "first", [], "RF"],
	["walk-off single: the second man home does not count", () => entryOf("1B8", 0, [1, 2, 3], { game: { inning: 9, half: HOME_SIDE, runs: [3, 3] } }), ["second", "home", "home"], "first", [], "CF"],
];
const BASE_NAMES = ["home", "first", "second", "third", "home"], TOUCH = .2;   // meters between two keys of a man at full speed
const menAndOuts = (at) => {
	const wrong = [];
	for (const [what, entry, men, batter, outs, fielder] of CASES) wrong.push(...through(at, [entry()], (play, { before, slot }, say) => {
		const last = (who) => {
			const found = play.runners.filter((man) => man.slot === who);
			if (found.length !== 1) return `${found.length} of him`;
			const [{ to, there, keys }] = found, base = BASE_NAMES[to];
			if (there !== null && !near(at.PlayMoment.manAt(keys, there).p, PLACES[base], TOUCH)) say(`slot ${who} is not at ${base} when he touches it`);
			return base;
		};
		before.bases.forEach((who, i) => { if (who !== EMPTY && last(who) !== men[i]) say(`the man on ${i + 1} ends at ${last(who)}, not ${men[i]}`); });
		if (last(slot) !== batter) say(`the batter ends at ${last(slot)}, not ${batter}`);
		const landed = play.ball.find(({ kind }) => kind === "fly")?.to, made = play.events.filter(({ what: done }) => done === "out").map(({ p }) => landed && near(p, landed) ? "air" : placeOf(p));
		if (!same(made, outs)) say(`out at ${made}, not ${outs}`);
		if (play.runners.filter((man) => man.out).length !== outs.length) say("the men put out are not as many as the outs");
		if (!fielder) return;
		// The first time a fielder is where the ball comes to rest after the bat, it is he.
		const { t1, to } = play.ball.find((flight) => flight.t0 >= play.contact && Object.values(play.fielders).some((keys) => near(at.PlayMoment.manAt(keys, flight.t1).p, flight.to)));
		const there = Object.keys(play.fielders).filter((who) => near(at.PlayMoment.manAt(play.fielders[who], t1).p, to));
		if (!same(there, [fielder])) say(`${there} fields it, not ${fielder}`);
	}).wrong.map((one) => `${what} (${one})`));
	return { tried: CASES.length, wrong };
};
const WORDS = `{ first: "1B", second: "2B", third: "3B", short: "SS", left: "LF", center: "CF", right: "RF" }`;
held("T2 who ends on which base, who is out where, and who fields the ball", menAndOuts, [
	STANDING,
	["fielder read from the words", "play-timeline", [["const { kind, fielder } = entry.play;", `const { kind } = entry.play, fielder = ${WORDS}[entry.words.split(" to ")[1]];`]]]]);
row("T2 a play that cannot be drawn throws, with its words", () => {
	const bent = (token, change) => { const entry = entryOf(token, 0, [1, E, E]); return { ...entry, play: { ...entry.play, ...change } }; };
	const cases = [["unknown kind", bent("K", { kind: "balk" }), /^Strikeout: .*"balk"/], ["no fielder", bent("GO6", { fielder: "" }), /^Groundout to short: .*to ""/],
		["to the catcher", bent("PO2", {}), /^Popout to the catcher: .*"C"/], ["a single to an infielder", bent("1B6", {}), /^Single to short: .*single to "SS"/],
		["outs that differ", bent("GO6", { outs: 2 }), /^Groundout to short: 1 out in the picture, 2/], ["a man who is nowhere", bent("BB", { bases: [BATTER, E, E] }), /^Walk: .*is lost/]];
	const said = cases.map(([what, entry, want]) => {
		try {
			page.PlayTimeline.make(entry, WALL);
			return [false, `${what}: drawn`];
		} catch (error) {
			return [want.test(error.message), error.message];
		}
	});
	return [said.every(([ok]) => ok), said.map(([, message]) => message).join("; ")];
});

const lastGrounders = ALL.filter(({ before, play }) => before.outs + play.outs === OUTS_PER_HALF && before.bases.some((slot) => slot !== E)
	&& ["ground out", "fielder's choice", "double play"].includes(play.kind));
held("T2 on the last grounder everyone goes on contact with two outs, nobody reaches or scores", (at) => through(at, lastGrounders, (play, { before }, say) => {
	const { contact, runners, events } = play;
	before.bases.forEach((slot, i) => {
		if (slot === E) return;
		const man = runners.find((r) => r.slot === slot), bag = PLACES[BASE_NAMES[i + 2]];
		if (before.outs < 2 && man.out) return;   // the pivot of a double play
		const distance = (t) => { const [x, y] = at.PlayMoment.manAt(man.keys, t).p; return Math.hypot(x - bag[0], y - bag[1]); };
		if (man.to !== i + 2 || man.breaks !== contact || distance(contact + 300) >= distance(contact)) say(`slot ${slot} did not go on contact`);
	});
	const board = at.PlayMoment.boardAt(play, events.findLast(({ what }) => what === "out").t);
	if (events.some(({ what }) => what === "reach" || what === "run") || board.bases.some((slot) => slot !== E) || !same(board.runs, before.runs)) say("a base or run counted");
}), [
	["a late start", "play-timeline", [['run(it, base, CONTACT, home ?', 'run(it, base, CONTACT + READ_ON_GROUND, home ?']]],
	["a base credited", "play-timeline", [['event(CONTACT, "leave", { base: it.from });', 'event(CONTACT, "reach", { base: it.from, slot: it.slot });']]]]);

const forces = [entryOf("GO5", 2, [1, 2, E]), ...["GO6", "GO4", "GO5"].map((token) => entryOf(token, 2, [1, E, E]))];
held("T2 with two outs take third or second and let the batter run through first", (at) => through(at, forces, (play, { before, play: { fielder } }, say) => {
	const third = before.bases[1] !== E, base = third ? 3 : 2, bag = third ? PLACES.third : PLACES.second;
	const runner = play.runners.find((r) => r.slot === before.bases[base - 2]), bats = play.runners.find((r) => !r.from);
	const out = play.events.find(({ what }) => what === "out"), throws = play.ball.filter(({ kind }) => kind === "throw");
	if (!runner.out || runner.outAt !== out.t || runner.slide === null || !near(out.p, bag)) say("wrong force or no slide");
	if (!near(at.PlayMoment.manAt(play.fielders[third ? "3B" : "2B"], out.t).p, bag)) say("nobody covers the bag");
	if (third || fielder === "2B" ? throws.length : throws.length !== 1 || throws[0].taker !== "2B" || !near(throws[0].to, bag)) say("wrong throw");
	if (bats.out || bats.to !== 1 || !(bats.there < play.dur) || at.PlayMoment.manAt(bats.keys, play.dur).p[0] <= D) say("batter did not run through");
}), [["always throwing to first", "play-timeline", [["if (slot === EMPTY) break;", "if (from) break;"]]]]);

// ---- T3: the wall ----
const IN_THE_AIR = ["fly out", "sacrifice fly", "pop out", "single", "double", "triple", "homer"], WALLS = [1, .85, 1.15];
const BALL_SHORT = 2, ROLL_SHORT = 1.5, MAN_SHORT = 1, HOMER_PAST = 7;   // meters
const foul = ([x, y]) => y <= Math.abs(x);   // foul ground has no wall
const landings = (at) => {
	const flown = ALL.filter(({ play: { kind } }) => IN_THE_AIR.includes(kind)), all = { tried: 0, wrong: [] };
	for (const share of WALLS) {
		const park = { radius_at: (degrees) => share * WALL.radius_at(degrees) };
		const past = ([x, y]) => Math.hypot(x, y) - park.radius_at(Math.atan2(x, y) * 180 / Math.PI);   // meters beyond the wall
		const { tried, wrong } = through(at, flown, (play, entry, say) => {
			const homer = entry.play.kind === "homer", hit = play.ball.find(({ kind }) => kind === "fly"), where = `wall at ${share}`;
			if (homer && !(past(hit.to) >= HOMER_PAST - HAIR)) say(`${where}: the homer comes down ${past(hit.to).toFixed(1)} m past it`);
			const short = entry.play.kind === "triple" ? ROLL_SHORT : BALL_SHORT;
			for (const { to } of play.ball) if (!foul(to) && !(homer && to === hit.to) && !(past(to) <= -short + HAIR)) say(`${where}: the ball ends ${past(to).toFixed(1)} m past it`);
			for (const [who, keys] of Object.entries(play.fielders)) for (const { p } of keys) if (!foul(p) && !(past(p) <= -MAN_SHORT + HAIR)) say(`${where}: ${who} is ${past(p).toFixed(1)} m past it`);
		}, park);
		all.tried += tried;
		all.wrong.push(...wrong);
	}
	return all;
};
held("T3 every fly and hit in three parks: a homer comes down past the wall, every other ball and every fielder stays inside it", landings, [
	["no wall for a ball in play", "play-timeline", [["toward(HOME, p, Math.min(1, (wallAt(p, park) - short) / Math.hypot(...p)))", "p"]]],
	["a homer always at the mock's distance", "play-timeline", [["Math.max(far, park.radius_at(degrees) + HOMER_PAST)", "far"]]]]);

// ---- T4: when the words come ----
// By hand, ms from the play's start: the bat meets the ball at 1560 (a pitch leaves the hand at 1150 and takes 410). A fly is caught 4900 later,
// a pop-up 4600. A single is told as it comes down, 2300 after the bat. A double and a triple are told as the batter touches his base: how long he
// takes is his running, so it is a span, 8 to 9 s to second and 11.7 to 12.7 s to third.
const BAT = 1560, GONE = 4300, FIRST_AT = [5600, 6100], E3 = [E, E, E], BEFORE = 500;   // ms. After the bat, a homer is over at GONE and the batter at first within FIRST_AT. BEFORE: how long before he
// touches a base he is surely not there yet.
const FLIES_TOLD = [["F7", E3, 6460], ["F8", [1, E, E], 6460], ["PO6", E3, 6160]];
const HITS_TOLD = [["1B7", E3, 3860], ["2B8", E3, [BAT + 8000, BAT + 9000], "second"], ["3B9", E3, [BAT + 11700, BAT + 12700], "third"]];
// The first ms of `play` at which `shows(t)` is so.
const firstMs = (play, shows) => { for (let t = 0; t <= play.dur; t++) if (shows(t)) return t; return Infinity; };
// The words of each of `cases`, [token, bases, when, the batter's base], come at just that ms, or within that span as he touches the base, and no
// out, run, base or tag shows before it.
const toldOnTime = (cases) => (at) => {
	const wrong = cases.flatMap(([token, bases, when, base]) => through(at, [entryOf(token, 0, bases)], (play, { before }, say) => {
		const words = firstMs(play, (t) => at.PlayMoment.toldAt(play, t).told), marks = firstMs(play, (t) => {
			const { runs, outs, bases: on } = at.PlayMoment.boardAt(play, t);
			return at.PlayMoment.tagsAt(play, t).length > 0 || !same([runs, outs, on], [before.runs, before.outs, before.bases]);
		});
		if (base) {
			const { keys } = play.runners.find((man) => !man.from), off = (t) => Math.hypot(...at.PlayMoment.manAt(keys, t).p.map((v, i) => v - PLACES[base][i]));
			if (!(words >= when[0] && words <= when[1])) say(`told at ${words}, not from ${when[0]} to ${when[1]}`);
			else if (off(words) > TOUCH || off(words - BEFORE) < TOUCH) say(`told at ${words}, not as the batter touches ${base}`);
		} else if (words !== when) say(`told at ${words}, not ${when}`);
		if (marks < words) say(`the board or a tag shows it at ${marks}, before ${words}`);
	}).wrong);
	return { tried: cases.length, wrong };
};
held("T4 a fly out and a pop out tell nothing before the catch", toldOnTime(FLIES_TOLD), [
	["a fly out told at the bat", "play-timeline", [["return finish(homeAt ?? down, true);", "return finish(CONTACT, true);"], ["return finish(down, false); }", "return finish(CONTACT, false); }"]]]]);
// A sacrifice fly with a man on third: at the catch, 6460, it is only an out. It is told as he is home, at the same ms as his run.
const sacrificed = (at) => through(at, [entryOf("F9", 0, [E, E, 3])], (play, { side, before }, say) => {
	const CAUGHT = 6460, { keys } = play.runners.find((man) => man.from === 3), home = (t) => near(at.PlayMoment.manAt(keys, t).p, PLACES.home, TOUCH);
	const shown = (t) => [at.PlayMoment.boardAt(play, t).runs[side] - before.runs[side], at.PlayMoment.boardAt(play, t).outs, at.PlayMoment.tagsAt(play, t).map(({ text: words }) => words), at.PlayMoment.toldAt(play, t).told];
	for (const [t, want] of [[CAUGHT - 1, [0, 0, [], false]], [CAUGHT, [0, 1, ["OUT"], false]]]) if (!same(shown(t), want)) say(`at ${t}: ${text(shown(t))}, not ${text(want)}`);
	const words = firstMs(play, (t) => at.PlayMoment.toldAt(play, t).told), run = firstMs(play, (t) => at.PlayMoment.boardAt(play, t).runs[side] > before.runs[side]);
	if (words !== run) say(`told at ${words}, the run at ${run}`);
	else if (!home(words) || home(words - BEFORE)) say(`told at ${words}, not as he is home`);
});
held("T4 a sacrifice fly is only an out at the catch, and is told as its run is in", sacrificed, [
	["told at the catch", "play-timeline", [["return finish(homeAt ?? down, true);", "return finish(down, true);"]]]]);
held("T4 a single, a double and a triple tell nothing before their own moment", toldOnTime(HITS_TOLD), [
	["a hit told at the bat", "play-timeline", [["return finish(took === 1 ? down : there, true);", "return finish(CONTACT, true);"]]]]);

// ---- U1: kind and fielder ----
const NINE = ["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"];
// Each code with every fielder's number it can have, and what it is with `outs` out and men on `first` and `third`.
const KIND_OF = { K: () => "strikeout", PO: () => "pop out", F: ({ outs, third }) => third && outs < 2 ? "sacrifice fly" : "fly out", GO: () => "ground out", RO: () => "ground out",
	DP: ({ outs, first }) => first && outs < 2 ? "double play" : "ground out", FC: ({ first }) => first ? "fielder's choice" : "ground out", BB: () => "walk",
	"1B": () => "single", "2B": () => "double", "3B": () => "triple", HR: () => "homer", E: () => "error" };
const kinds = ({ GameRules: rules }) => {
	const wrong = [];
	let tried = 0;
	for (const [code, kindOf] of Object.entries(KIND_OF)) for (const outs of [0, 1, 2]) for (let mask = 0; mask < 8; mask++) {
		const bases = [0, 1, 2].map((slot) => mask >> slot & 1 ? slot : EMPTY), want = kindOf({ outs, first: mask & 1, third: mask & 4 });
		for (const [token, fielder] of [[code, ""], ...["K", "BB"].includes(code) ? [] : NINE.map((who, i) => [`${code}${i + 1}`, who])]) {
			const got = rules.resolve(token, outs, bases, BATTER, () => 50);
			tried += 1;
			if (got.kind !== want || got.fielder !== fielder) wrong.push(`${token}, ${outs} out, ${text(bases)}: "${got.kind}" by "${got.fielder}", not "${want}" by "${fielder}"`);
		}
	}
	return { tried, wrong };
};
held("U1 the kind of play and the fielder, for every code with any outs and men on", kinds, [
	["kind from the code", "game-rules", [["if (!on(first) || outs === OUTS - 1) {\n\t\t\t\t\treturn groundOut();", 'if (!on(first) || outs === OUTS - 1) {\n\t\t\t\t\treturn { ...groundOut(), kind: "double play" };']]]]);

// ---- U2: where they are kept, and where not ----
// The page of `folder` with day 1 played up to the end of his first at-bat, three strikes taken: what the phone keeps of that at-bat's play.
function savedPlay(folder) {
	const storage = phone(), room = openPage(folder, "?mode=slow&seed=timeline", storage), box = room.find("full-game");
	if (!room.look("menu").open) room.look("toMenu")();
	playDay(room, 1);
	pressButton(box, { do: "skip" });
	room.pass(1000);   // "Go bat" takes no press in its first moment
	pressButton(box, { do: "step" });
	strikeOut(room);
	const kept = Object.values(storage.texts).map((one) => { try { return JSON.parse(one); } catch { return null; } });   // some keep a bare word
	const found = kept.map((one) => (one?.game ?? one)?.his).filter(Array.isArray);
	if (found.length !== 1 || found[0].length !== 1) throw new Error(`the phone keeps ${found.map(({ length }) => length)} at-bats of his: ${Object.keys(storage.texts)}`);
	return found[0][0].play;
}
row("U2 a scripted play in the log has its kind and fielder, and his own at-bat is saved with outs, scored, bases and homer alone", () => {
	const lacking = ALL.filter(({ play: { kind, fielder } }) => typeof kind !== "string" || (["strikeout", "walk"].includes(kind) ? fielder !== "" : !NINE.includes(fielder)));
	const keys = (folder) => Object.keys(savedPlay(folder)).sort().join(), want = "bases,homer,outs,scored", got = keys(FOLDER);
	const wrong = withPage(FOLDER, "page/main/full-game.js", "homer: game.play?.scoring === 'home_run' });", "homer: game.play?.scoring === 'home_run', kind: 'out' });", keys);
	return [ALL.length > 0 && !lacking.length && got === want && wrong !== want, `${ALL.length} plays, ${lacking.length} without; saved ${got}; ${wrong === want ? "MISSED" : "caught"} "played() gives kind too": ${wrong}`];
});

// ---- U6: a timeline at a moment ----
// A homer is over the wall and down 4300 after the bat (by hand); everything else of it comes as the batter touches first, `first`, 5600 to 6100
// after the bat: the timeline's own moment, checked against that span. On a double play the outs are at second (2300 to 3000 after the bat) and at
// first (3700 to 4500).
const moments = ({ PlayTimeline, PlayMoment }) => {
	const homer = PlayTimeline.make(entryOf("HR7", 0, [1, E, 3]), WALL), double = PlayTimeline.make(entryOf("DP6", 0, [1, E, E]), WALL);
	const gone = BAT + GONE, first = homer.events.find(({ what }) => what === "run")?.t, [second, third] = double.events.filter(({ what }) => what === "out").map(({ t }) => t);
	const within = (t, from, to) => t >= BAT + from && t <= BAT + to;
	const tags = (play, t) => PlayMoment.tagsAt(play, t).map(({ what, text: words, p, t: since }) => [what, words, what === "gone" ? "" : placeOf(p), since]);
	const told = (t) => { const { told: is, runs } = PlayMoment.toldAt(homer, t); return [is, runs]; };
	const board = (play, t) => { const { runs, outs, bases } = PlayMoment.boardAt(play, t); return [runs[AWAY], outs, bases]; };
	const keys = [{ t: 0, p: [0, 0] }, { t: 100, p: [0, 0] }, { t: 200, p: [10, 0] }], man = (t, of = keys) => { const { p, moving, toward } = PlayMoment.manAt(of, t); return [p, moving, toward]; };
	const flights = [{ t0: 100, t1: 200, from: [0, 0], to: [10, 20], h0: 1, h1: 3, peak: 5, kind: "throw" }, { t0: 300, t1: 400, from: [10, 20], to: [0, 0], h0: 2, h1: 0, peak: 0, kind: "fly" }];
	const ball = (t) => { const at = PlayMoment.ballAt(flights, t); return at && [at.p, at.h, at.kind, at.done]; };
	const rolled = PlayMoment.ballAt([{ ...flights[0], kind: "ground", peak: 0 }], 150);
	const burst = ["gone", "", "", gone], home = ["run", "+3", "home", first];
	const still = PlayMoment.ballAt([{ ...flights[0], kind: "rest", h0: .1, h1: .1, peak: 0 }], 150);
	const cases = [
		["when the outs and runs come", [within(first, ...FIRST_AT), within(second, 2300, 3000), within(third, 3700, 4500)], [true, true, true]],
		["told just before he is at first", told(first - 1), [false, 0]], ["told as he is", told(first), [true, 3]],
		["homer's board just before", board(homer, first - 1), [0, 0, [1, E, 3]]], ["at first", board(homer, first), [3, 0, E3]],
		["homer's tags before it is over", tags(homer, gone - 1), []], ["as it is", tags(homer, gone), [burst]], ["just before first", tags(homer, first - 1), [burst]], ["at first", tags(homer, first), [burst, home]],
		["double play's tags before second", tags(double, second - 1), []], ["at second", tags(double, second), [["out", "OUT", "second", second]]],
		["at first base", tags(double, third), [["out", "OUT", "second", second], ["out", "OUT", "first", third]]],
		["double play's board before second", board(double, second - 1), [0, 0, E3]], ["at second base", board(double, second), [0, 1, E3]], ["at first", board(double, third), [0, 2, E3]],
		["a man before he goes", man(50), [[0, 0], false, [0, 0]]], ["on his way", man(150), [[5, 0], true, [10, 0]]], ["there", man(200), [[10, 0], false, [10, 0]]], ["and after", man(300), [[10, 0], false, [10, 0]]],
		["a man who waits", man(0, keys.slice(1)), [[0, 0], false, [10, 0]]], ["a man of one place", man(0, keys.slice(2)), [[10, 0], false, [10, 0]]],
		["the ball before the pitch", ball(99), null], ["at a flight's start", ball(100), [[0, 0], 1, "throw", false]], ["half way", ball(150), [[5, 10], 7, "throw", false]],
		["at its end", ball(200), [[10, 20], 3, "throw", true]], ["held", ball(299), [[10, 20], 3, "throw", true]], ["a fly's start", ball(300), [[10, 20], 2, "fly", false]], ["a fly's end", ball(400), [[0, 0], 0, "fly", true]],
		["a ground ball half way, at the top of its second hop", [rolled.p, Number(rolled.h.toFixed(6))], [[5, 10], 2.55]],
		["a ball that lies still does not hop", [still.h, still.kind], [.1, "rest"]],
	];
	return { tried: cases.length, wrong: cases.filter(([, got, want]) => !same(got, want)).map(([what, got, want]) => `${what}: ${text(got)}, not ${text(want)}`) };
};
held("U6 the board, the tags, what is told, a man's place and the ball's, just before and at their moments", moments, [
	["all runs told at once", "play-moment", [['runs: count("run") };', "runs: play.entry.runs };"]]]]);

// ---- C4: nobody holds it long, and nobody strolls after a triple ----
const HOLDS = 1200, TURNS = 250, STOOPS = 600, PACE = 6, SOONEST = 7000, LATEST = 8600;   // ms, and PACE in m/s
const gapOf = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const got = (play, leg) => play.ball.findLast(({ taker, kind, t1 }) => taker === leg.sender && kind !== "carry" && t1 <= leg.t0)?.t1;
const holds = (at) => through(at, ALL, (play, entry, say) => {
	const throws = play.ball.filter(({ kind }) => kind === "throw");
	for (const leg of throws) {
		const from = got(play, leg);
		if (from === undefined) say(`${leg.sender} throws a ball he never got`);
		else if (leg.t0 - from > HOLDS) say(`${leg.sender} holds it ${Math.round(leg.t0 - from)} ms`);
	}
	if (entry.play.kind !== "triple") return;
	const turn = play.ball.find(({ kind }) => kind === "fly").t1 + TURNS, has = got(play, throws[0]), keys = play.fielders[entry.play.fielder];
	let run = 0, was = at.PlayMoment.manAt(keys, turn).p;
	for (let t = turn + 10; t <= has; t += 10) { const { p } = at.PlayMoment.manAt(keys, t); run += gapOf(was, p); was = p; }
	const pace = run / (has - turn - STOOPS) * 1000;
	if (!(pace >= PACE)) say(`${entry.play.fielder} goes after it at ${pace.toFixed(1)} m/s`);
	if (!(has - play.contact >= SOONEST && has - play.contact <= LATEST)) say(`picked up ${Math.round(has - play.contact)} ms after the hit`);
});
held("C4 nobody holds the ball over 1.2 s before he throws it, and after a triple the fielder runs for it", holds, [
	["the mock's triple hold", "play-timeline", [["const lets = got + OUTFIELD, inRelay", "const lets = got + 3920, inRelay"]]],
	["the ball lying still at the first spot", "play-timeline", [["on <= ALONG_MOST && near(rolls)", "false"]]]]);

// ---- C9: a homer ----
const ENDS = [7000, 7400];   // ms after the bat
const HOMERS = ALL.filter(({ play: { kind } }) => kind === "homer");
const homers = (at) => through(at, HOMERS, (play, entry, say) => {
	const after = (t) => Math.round(t - play.contact), { events } = play, gone = events.find(({ what }) => what === "gone"), runs = events.filter(({ what }) => what === "run");
	const first = runs[0]?.t, batter = play.runners.find((man) => !man.from);
	if (!gone || after(gone.t) !== GONE) say(`over the wall at ${gone && after(gone.t)}`);
	if (runs.length !== entry.runs) say(`${runs.length} runs, not ${entry.runs}`);
	if (!(after(first) >= FIRST_AT[0] && after(first) <= FIRST_AT[1])) say(`the runs come ${after(first)} after the bat`);
	if (events.some(({ what, t }) => what !== "gone" && t !== first)) say("the bases, runs and words do not come together");
	if (!near(at.PlayMoment.manAt(batter.keys, first).p, PLACES.first, TOUCH)) say("the batter is not at first when the runs come");
	if (!(after(play.dur) >= ENDS[0] && after(play.dur) <= ENDS[1])) say(`ends ${after(play.dur)} after the bat`);
	const [x, y] = at.PlayMoment.manAt(play.fielders[entry.play.fielder], play.contact + GONE).p, short = WALL.radius_at(Math.atan2(x, y) * 180 / Math.PI) - Math.hypot(x, y);
	if (Math.abs(short - MAN_SHORT) > .05) say(`${entry.play.fielder} is ${short.toFixed(2)} m short of the wall when the ball is over it`);
});
held("C9 a homer is over the wall 4.3 s after the bat with the fielder at it, the runs come as the batter touches first, and it ends by 7.4 s", homers, [
	["runs told as the ball goes over", "play-timeline", [["safe(it, { left: bats.next, at: bats.next })", "safe(it, { left: ball.t1, at: ball.t1 })"]]],
	["a fielder late to the wall", "play-timeline", [["WALL_PACE = 3.5;", "WALL_PACE = 2.5;"]]]]);

// ---- C10: a strikeout and a walk ----
const TOLD = 60, TURNS_AWAY = 450, BALL_FOUR = 350, LEFT = 400, REACHED = 600, FORCED = 1000, SHORT_END = 1500, FORCED_END = 2500;   // ms after the plate
const UNHIT = ALL.filter(({ play: { kind } }) => kind === "strikeout" || kind === "walk"), MITT = [0, -1.2];
const unhit = (at) => through(at, UNHIT, (play, entry, say) => {
	const after = (t) => Math.round(t - play.contact), walk = entry.play.kind === "walk", batter = play.runners.find((man) => !man.from), [pitch, pulled] = play.ball;
	const when = (kind, ms) => { for (const { what, t } of play.events) if (what === kind && after(t) !== ms) say(`"${what}" at ${after(t)}, not ${ms}`); };
	const run = play.events.some(({ what }) => what === "run");
	if (pitch.taker !== "C" || pulled?.kind !== "carry" || pulled.sender !== "C" || !near(pulled.to, MITT) || play.ball.length !== 2) say("the catcher does not have the pitch");
	if (batter.swings !== false) say("he swings");
	when("call", TOLD);
	if (walk) {
		// Ball four crosses on the far side of the plate from him.
		if (!(pitch.to[0] * batSign(entry.side, entry.slot) > .4 && pitch.to[1] >= 0)) say(`ball four ends at ${pitch.to}`);
		when("leave", LEFT); when("reach", REACHED); when("run", FORCED);
		if (after(batter.breaks) !== BALL_FOUR) say(`he goes at ${after(batter.breaks)}`);
	} else {
		when("out", TOLD);
		if (after(batter.breaks) !== TURNS_AWAY) say(`he turns away at ${after(batter.breaks)}`);
	}
	// The men forced on ball four go one base; everybody else stays.
	let forced = walk;
	for (const base of [1, 2, 3]) {
		const slot = entry.before.bases[base - 1], man = play.runners.find((one) => one.from === base);
		forced &&= slot !== EMPTY;
		if (slot !== EMPTY && (!man || man.to !== base + (forced ? 1 : 0))) say(`the man on ${base} goes to ${man?.to}`);
	}
	if (batter.to !== (walk ? 1 : 0)) say(`the batter goes to ${batter.to}`);
	if (after(play.dur) > (run ? FORCED_END : SHORT_END)) say(`ends ${after(play.dur)} after the plate`);
});
held("C10 a strikeout and a walk are told at once and end within 1.5 s, or 2.5 when a run is forced in", unhit, [
	["told late", "play-timeline", [["CALLED = 60,", "CALLED = 900,"]]],
	["a walk that waits for the jog", "play-timeline", [["until(CONTACT + FORCED_IN);", "until(CONTACT + 3000);"]]]]);

// ---- C32: the sign for the runs ----
const SIGN_STAYS = 1400;   // ms: the least the sign is up
const SCORING = ALL.filter(({ runs }) => runs > 0), GIVEN = ["walk", "homer"];   // GIVEN: the game has the run before the man is home
const signs = (at) => through(at, SCORING, (play, entry, say) => {
	const throws = play.ball.filter(({ kind }) => kind === "throw").map(({ t1 }) => t1), given = GIVEN.includes(entry.play.kind);
	// When each counted man is in: the game's own moment on a walk and a homer, else the first of his places after he goes that is on the plate.
	const home = entry.play.scored.slice(0, entry.runs).map((slot) => {
		if (given) return play.events.findLast(({ what }) => what === "run")?.t;
		const man = play.runners.find((one) => one.slot === slot);
		return man?.keys.find(({ t, p }) => t > man.breaks && near(p, PLACES.home))?.t;
	});
	if (!home.every(Number.isFinite)) return say("a man who scores is never on the plate");
	const want = Math.max(...home, ...throws);
	if (!Number.isFinite(play.sign)) return say(`the sign comes at ${play.sign}`);
	if (play.sign < Math.max(0, ...throws) - HAIR) say(`the sign at ${Math.round(play.sign)}, before the last throw is there at ${Math.round(Math.max(...throws))}`);
	if (Math.abs(play.sign - want) > HAIR) say(`the sign at ${Math.round(play.sign)}, not ${Math.round(want)}`);
	if (play.dur - play.sign < SIGN_STAYS) say(`the sign stays ${Math.round(play.dur - play.sign)} ms`);
});
const WAITS = `Math.max(...scored, ...ball.filter(({ kind }) => kind === "throw").map(({ t1 }) => t1))`;
held("C32 every play with a run: the sign comes once the last man is home and the last throw has arrived (on a walk and a homer when the game has the run), and stays 1.4 s", signs, [
	["the old timing, the sign with the run", "play-timeline", [[WAITS, "Math.max(...scored)"]]],
	["a sign that waits for every ball, the walk in with it too", "play-timeline", [[`kind === "throw").map`, `kind !== "pitch").map`]]],
	["a play that ends as it did", "play-timeline", [["...(sign === null ? [] : [sign + SCORED])", "...scored.map((t) => t + SCORED)"]]]]);

// ---- C16, C17: names ----
// By hand: the last names, by side (the Lanterns, then the Herons), in the order they bat and by position; and who pitches for the Lanterns each day.
const ORDERS = [["Sato", "Ocampo", "Calderon", "Maddox", "Brisco", "Pike", "Haverty", "Lindqvist", "Farrow"], ["Bell", "Lindgren", "Rivers", "Castellano", "Okafor", "Vargas", "Whitlock", "Pruitt", "You"]];
const FIELDERS = [{ C: "Farrow", "1B": "Maddox", "2B": "Sato", "3B": "Haverty", SS: "Ocampo", LF: "Lindqvist", CF: "Pike", RF: "Calderon" },
	{ P: "Tully", C: "Pruitt", "1B": "Rivers", "2B": "Lindgren", "3B": "Okafor", SS: "You", LF: "Vargas", CF: "Bell", RF: "Castellano" }];
const THEIR_PITCHERS = ["Dufresne", "Mercer", "Holloway", "Serrano", "Brannigan", "Dufresne", "Holloway"];
const WITHOUT_TEAM = ["lookup by slot without the team", "play-names", [["const man = TEAMS[side]?.men[slot];", "const man = TEAMS[HOME]?.men[slot];"]]];
const positions = ({ PlayNames }) => {
	const wrong = [];
	let tried = 0;
	const check = (side, position, day, want) => {
		tried += 1;
		let name;
		try { name = PlayNames.fielder(side, position, day, ""); } catch { name = "threw"; }
		if (name !== want) wrong.push(`day ${day}, side ${side}, ${position}: ${name}, not ${want}`);
	};
	for (const day of DAYS) for (const side of [AWAY, HOME_SIDE]) for (const position of NINE) check(side, position, day, FIELDERS[side][position] ?? THEIR_PITCHERS[day - 1]);
	// Nobody: no such position, no such day, no such side.
	for (const [side, position, day] of [[AWAY, "XX", 1], [HOME_SIDE, "XX", 1], [AWAY, "P", 8], [2, "P", 1], [2, "CF", 1]]) check(side, position, day, "threw");
	return { tried, wrong };
};
held("C16 every position of both teams on all days has the right last name, and nobody's throws", positions, [WITHOUT_TEAM]);
const batters = (at) => through(at, ALL, (play, { side, slot, before }, say) => {
	const slots = play.runners.map((man) => man.slot), want = [slot, ...before.bases.filter((one) => one !== EMPTY)];
	if (!same([...slots].sort(), [...want].sort())) say(`the runners are ${slots}, not ${want}`);
	for (const one of slots) {
		const name = at.PlayNames.batter(side, one, "");
		if (name !== ORDERS[side][one]) say(`slot ${one} is ${name}, not ${ORDERS[side][one]}`);
	}
});
held("C17 the batter and every runner of every play has the last name of his own team", batters, [
	["the fielding team's names", "play-names", [["const man = TEAMS[side]?.men[slot];", "const man = TEAMS[1 - side]?.men[slot];"]]]]);

// ---- C21: how a man gets about ----
const TOP = 8, RUNS = 8.7, OVER = .05, AT_REST = 2;   // m/s: the walkers' top here, the game's fastest, a hair, and what a man who has stopped had in his last 40 ms
const speedsOf = (keys) => keys.slice(1).map((key, i) => gapOf(key.p, keys[i].p) / (key.t - keys[i].t) * 1000);
const walking = ({ Motion }) => {
	const wrong = [], ways = [["straight", [[20, 0]], {}], ["round a corner", [[10, 0], [10, 10]], {}], ["a step", [[.5, 0]], {}], ["not before 6 s", [[10, 0]], { by: 6000 }]];
	const fast = (what, keys) => { const most = Math.max(...speedsOf(keys)); if (!(most <= TOP + OVER)) wrong.push(`${what}: ${most.toFixed(1)} m/s`); };
	for (const [what, points, how] of ways) {
		const man = Motion.walker([0, 0]), times = man.go(0, points, { top: TOP, ...how });
		fast(what, man.keys);
		points.forEach((p, i) => { if (!near(man.at(times[i]).p, p, .2)) wrong.push(`${what}: not at ${p} when he says`); });
		if (!near(man.at(times.at(-1) + 1000).p, points.at(-1))) wrong.push(`${what}: does not stop where he is sent`);
		if (!(speedsOf(man.keys).at(-1) <= AT_REST)) wrong.push(`${what}: ${speedsOf(man.keys).at(-1).toFixed(1)} m/s as he stops`);
		if (how.by && !(times.at(-1) >= how.by - 10)) wrong.push(`${what}: there at ${Math.round(times.at(-1))}`);
	}
	const turned = Motion.walker([0, 0]);
	turned.go(0, [[20, 0]], { top: TOP });
	turned.go(1500, [[0, 5]], { top: TOP });
	fast("sent elsewhere", turned.keys);
	if (turned.keys.some((key, i) => i && !(key.t > turned.keys[i - 1].t)) || !near(turned.keys.at(-1).p, [0, 5])) wrong.push("sent elsewhere: his way is broken");
	return { tried: ways.length + 1, wrong };
};
held("C21 a man keeps to his top speed, stops where he is sent and is not there before he is wanted", walking, [
	["times cut short", "motion", [["ms.push(ms[i - 1] + 2000 * long[i]", "ms.push(ms[i - 1] + 1200 * long[i]"]]],
	["no easier pace", "motion", [["if (by !== null && run.ms.at(-1) < by - from) {", "if (false) {"]]],
	["no braking", "motion", [["cap[n - 1] = min(cap[n - 1], last);", ""]]]]);
row("C21 nobody in any play goes faster than the fastest runner", () => {
	const { tried, wrong } = through(page, ALL, (play, entry, say) => {
		for (const [who, keys] of [...Object.entries(play.fielders), ...play.runners.map((man) => [`slot ${man.slot}`, man.keys])]) {
			const most = Math.max(0, ...speedsOf(keys));
			if (!(most <= RUNS + OVER)) say(`${who} goes at ${most.toFixed(1)} m/s`);
		}
	});
	return [tried > 0 && !wrong.length, `${tried} tried, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});

// ---- C22: the scene with no play ----
const stands = (at) => through(at, ALL, (play, { side, slot, before: { bases, outs } }, say) => {
	const still = at.PlayTimeline.standing({ bases, outs, half: side, batter: slot }, WALL), where = (keys) => at.PlayMoment.manAt(keys, 0).p;
	const places = ({ fielders, runners }) => [...Object.entries(fielders).map(([who, keys]) => [who, where(keys)]), ...runners.map((man) => [`slot ${man.slot}`, where(man.keys)])].sort(([a], [b]) => a < b ? -1 : 1);
	if (!same(places(still), places(play))) say("not as the play's first picture");
	if (still.events.length || still.ball.length || still.dur !== 0) say("something happens in it");
	const bare = at.PlayTimeline.standing({ bases, outs, half: side, batter: EMPTY }, WALL);
	if (bare.runners.length !== still.runners.length - 1 || bare.runners.some((man) => man.slot === slot)) say("a batter where there is none");
});
held("C22 standing is the first picture of a play with the same bases and outs, the catcher too", stands, [
	["the batter on first", "play-timeline", [["if (batter !== EMPTY) man(batter, 0);", "if (batter !== EMPTY) man(batter, 1);"]]]]);

// ---- C23: the ground Big park's roof hides ----
// Measured once from the picture's camera: by meters from the middle, the highest y that is hidden.
const HIDDEN = [[0, -1], [.9, -1], [.95, 1.25], [2, 1.25], [3, 1.5], [4, 1.5], [5, 1.75], [6, 1.75], [8, 2.25], [10, 2.5], [12, 1.5], [14, 3.75], [16, 4.5], [18, 5.25], [20, 6.25], [22, 5.5], [24, 8.5], [26, 10], [28, 11.5], [30, 13]];
function hiddenTo(x) {
	const a = Math.abs(x), i = HIDDEN.findIndex(([from]) => from >= a);
	if (i <= 0) return i ? HIDDEN.at(-1)[1] : HIDDEN[0][1];
	const [[x0, y0], [x1, y1]] = [HIDDEN[i - 1], HIDDEN[i]];
	return y0 + (y1 - y0) * (a - x0) / (x1 - x0);
}
// The batter and the catcher must stand at their places, hidden or not: a meter round each is his alone.
const boxOf = (side, slot) => [-batSign(side, slot), .7];   // the batter's: on his own side of the plate
const OWN = 1, EVERY = 100, LEAVES = 250;   // ms after his end a runner is still seen
const clear = (at) => through(at, ALL, (play, entry, say) => {
	const men = [...Object.entries(play.fielders).map(([who, keys]) => [who, keys, play.dur, who === "C" ? MITT : null]),
		...play.runners.map((man) => [`slot ${man.slot}`, man.keys, Math.min(play.dur, (man.end ?? Infinity) + LEAVES), man.from ? null : boxOf(entry.side, man.slot)])];
	for (const [who, keys, until, own] of men) for (let t = 0; t <= until; t += EVERY) {
		const { p } = at.PlayMoment.manAt(keys, t);
		if (p[1] <= hiddenTo(p[0]) && !(own && gapOf(p, own) <= OWN)) { say(`${who} is on hidden ground at ${p.map((v) => v.toFixed(2))}, ${Math.round(t)} ms`); break; }
	}
});
held("C23 every man of every play stays on ground Big park's roof leaves in sight", clear, [
	["the mock's pitcher behind the plate", "play-timeline", [["BACKS_HOME = [11, 4.5]", "BACKS_HOME = [9, -1]"]]]]);

// ---- L1 to L3: who is left-handed, and what that changes in a play ----
// By hand: of those in the field, Maddox on first for the Lanterns (the other side's four bat left but Maddox alone throws left), and the Herons'
// pitcher.
const THROWS_LEFT = { [AWAY]: ["1B"], [HOME_SIDE]: ["P"] }, IN_FIELD = ["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"], ORDERED = 9;
const hands = ({ PlayHands }) => {
	let tried = 0;
	const wrong = [], is = (what, got, wanted) => { tried += 1; if (got !== wanted) wrong.push(`${what}: ${got}, not ${wanted}`); };
	for (const side of [AWAY, HOME_SIDE]) {
		for (let slot = 0; slot < ORDERED; slot++) {
			is(`side ${side} slot ${slot} bats left`, PlayHands.bats(side, slot), batsLeft(side, slot));
			is(`side ${side} slot ${slot} at bat or running is drawn left`, PlayHands.left({ team: side, runs: true, slot }), batsLeft(side, slot));
		}
		for (const who of IN_FIELD) is(`side ${side} ${who} is drawn left`, PlayHands.left({ team: side, who, runs: false }), THROWS_LEFT[side].includes(who));
	}
	return { tried, wrong };
};
held("L1 left-handed are the Lanterns' four at bat, Maddox in the field and the Herons' pitcher, and nobody else", hands, [
	["`throws` read for a batter", "play-hands", [["TEAMS[side].men[slot].bats", "TEAMS[side].men[slot].throws"]]]]);

const BALL_FOUR_AT = [.75, .4];   // for a right-handed batter; on the other side of the plate for a left-handed one
const startsAt = (at) => through(at, ALL, (play, { side, slot, before: { bases, outs } }, say) => {
	const box = boxOf(side, slot), first = ({ runners }) => at.PlayMoment.manAt(runners.find((man) => !man.from).keys, 0).p;
	const still = at.PlayTimeline.standing({ bases, outs, half: side, batter: slot }, WALL);
	if (!near(first(play), box)) say(`he begins the play at ${first(play)}, not ${box}`);
	if (!near(first(still), box)) say(`he stands at ${first(still)} between plays, not ${box}`);
	const four = [batSign(side, slot) * BALL_FOUR_AT[0], BALL_FOUR_AT[1]];
	if (play.entry.play.kind === "walk" && !near(play.ball[0].to, four)) say(`ball four crosses at ${play.ball[0].to}, not ${four}`);
});
held("L2 a left-handed batter begins every play and waits between plays in the box on first base's side, a right-handed one on third base's, and ball four crosses on the far side of the plate from him", startsAt, [
	["standing without the side", "play-timeline", [["scene(bases, outs, park, half)", "scene(bases, outs, park, 1)"]]],
	["ball four at the right-hander's place for all", "play-timeline", [["sided(plate, PlayHands.bats(side, batter))", "plate"]]]]);

// The same plays with nobody left-handed, which is how they were before there were hands.
const NOBODY = broken("play-hands", [['TEAMS[side].men[slot].bats === "L"', "false"]]);
const NEARER = 300, NEARER_WALK = 400;   // ms: the most a time of a left-hander's play may move, he being about 1.4 m nearer first; a walk is jogged, so by more
const results = (at) => through(at, ALL, (play, entry, say) => {
	const was = NOBODY.PlayTimeline.make(entry, WALL);
	if (!batsLeft(entry.side, entry.slot)) {
		if (!same(play, was)) say("not the play it was, and he bats right");
		return;
	}
	const told = (line) => line.events.map(({ what, base, slot }) => [what, base ?? null, slot ?? null]);
	if (!same(told(play), told(was))) return say("other events, or in another order");
	const times = (line) => [line.dur, ...line.events.map(({ t }) => t), ...line.ball.flatMap(({ t0, t1 }) => [t0, t1]),
		...line.runners.flatMap(({ breaks, there, slide, end, outAt }) => [breaks, there, slide, end, outAt].map((t) => t ?? 0))];
	const before = times(was), now = times(play);
	if (now.length !== before.length) return say("more or fewer flights or runners");
	const moved = Math.max(...now.map((t, i) => Math.abs(t - before[i])));
	if (moved > (entry.play.kind === "walk" ? NEARER_WALK : NEARER)) say(`a time of it moved by ${moved.toFixed(0)} ms`);
});
held("L3 every play tells what it told, in the same order: a right-handed batter's is the same in all, and a left-handed one's times move by 300 ms at most, 400 on a walk", results, [
	["everybody moved to the other box", "play-timeline", [["const BOX = [-1, .7]", "const BOX = [1, .7]"]]]]);

console.log(failures.length ? `PLAY TIMELINE: FAIL ${failures.length} of ${passed() + failures.length}` : `PLAY TIMELINE: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

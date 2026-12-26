// node play-timeline-check.mjs [page]: the full game's scripted plays as timelines (page/blocks/play-timeline.js), what a timeline says at a
// moment (page/blocks/play-moment.js), and the kind and fielder the rules hand out for them. Every play of the seven days that the walk
// (full-game-walk.mjs) meets, each once. Each row is also run on wrong versions of the code, which it must refuse; it says what it caught.
// Expected places and times are worked out here by hand, never read from the blocks. The first word of a row is its case's id.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { walkDay } from "./full-game-walk.mjs";
import { openPage, phone, playDay, pressButton, strikeOut } from "./stand-in-page.mjs";
import { argPage, checker, loadPage } from "./tl-blocks.mjs";
import { brokenBlock, withPage } from "./wrong-versions.mjs";

const PAGE = argPage(), { row, passed, failures } = checker(), text = JSON.stringify, same = (a, b) => text(a) === text(b);
const FOLDER = PAGE instanceof URL ? dirname(fileURLToPath(PAGE)) : dirname(PAGE);
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "leaderboard-rivals", "lineup", "game-rules", "game-endings", "game-days", "game-script", "play-timeline", "play-moment"];
const page = loadPage(BLOCKS, PAGE), { GameDays, GameRules } = page, WALL = page.TL.PlayCount.COUNT_PARK;
const EMPTY = -1, OUTS_PER_HALF = 3, AWAY = 0, HOME_SIDE = 1, BATTER = 5, DAYS = [1, 2, 3, 4, 5, 6, 7];
// A diamond of 90 ft sides, in meters: first, second and third.
const D = 90 * .3048 / Math.SQRT2, PLACES = { home: [0, 0], first: [D, D], second: [0, 2 * D], third: [-D, D] };
const near = (a, b, by = 1e-6) => Math.hypot(a[0] - b[0], a[1] - b[1]) < by;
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
const plays = new Map();
let met = 0;
for (const number of DAYS) walkDay(page, number, (entry) => {
	if ("scores" in entry) return;   // his own at-bat, which is not drawn
	// The whole play is in the key: "GO3" and "RO3" are one kind and one fielder, and move a man on second differently.
	const { play, before: { outs, bases }, slot, runs, side } = entry, key = text([play, outs, bases, slot, runs, side]);
	met += 1;
	if (!plays.has(key)) plays.set(key, { ...entry, day: number });
});
const ALL = [...plays.values()], called = ({ day, before, words, runs }) => `${day ? `day ${day}, ` : ""}${before.half ? "bottom" : "top"} ${before.inning}, ${before.outs} out, ${text(before.bases)}: ${words}, ${runs} in`;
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

// ---- T1: the totals, the order and the end ----
// Every number in `value`, however deep. Only a runner's `end` may be null.
const numbers = (value, key = "") => typeof value === "number" ? [value] : value === null && key !== "end" ? [NaN]
	: value && typeof value === "object" ? Object.entries(value).flatMap(([name, one]) => numbers(one, name)) : [];
const READ = 900, READ_THIRD = 1200, SIGN = 1420;   // ms a result stays, a third out does, and a run does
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
	if (run && dur - run.t < SIGN) say(`the run stays ${dur - run.t} ms, not ${SIGN}`);
	if (!same(play, at.PlayTimeline.make(entry, WALL))) say("another timeline the second time");
});
const STANDING = ["the third-out man left standing", "play-timeline", [
	['taken = twice || kind === "fielder\'s choice" ? before.bases[0] : EMPTY;', 'taken = before.outs + (twice ? 2 : 1) < 3 && (twice || kind === "fielder\'s choice") ? before.bases[0] : EMPTY;'],
	["if (made !== play.outs) throw", "if (false) throw"]]];
held("T1 every play: runs, outs and bases at its end are the game's, its times are finite and in order, nothing follows a third out, and the result stays long enough", totals, [
	STANDING,
	["every man home counts at a walk-off", "play-timeline", [["play.scored.slice(0, entry.runs)", "play.scored"]]],
	["the mock's 420 ms", "play-timeline", [["READ = 900, READ_THIRD = 1200", "READ = 420, READ_THIRD = 420"]]]]);

// ---- T2: who ends where, who is out, and who fields it ----
// The one play of the seven days in the top of `inning` of day `day` that came of `token` with a man on first.
function real(day, inning, token) {
	const { kind, fielder } = GameRules.resolve(token, 1, [0, EMPTY, EMPTY], BATTER, () => 50);
	const found = ALL.filter((one) => one.day === day && one.side === AWAY && one.before.inning === inning && one.play.kind === kind && one.play.fielder === fielder);
	if (found.length !== 1) throw new Error(`day ${day}, inning ${inning}: ${found.length} plays as ${token}`);
	return found[0];
}
const E = EMPTY;
// [what, entry, where each man on base ends, first to third, where the batter does, the outs in order, who fields it]. A man put out is where he
// was put out; a batter out in the air has run toward first.
const CASES = [
	["day 2, top 6th, DP5: two outs", () => real(2, 6, "DP5"), ["second"], "first", ["second", "first"], "3B"],
	["day 5, top 5th, FC6: one out", () => real(5, 5, "FC6"), ["second"], "first", ["second"], "SS"],
	["double play for the third out, the others stay", () => entryOf("DP6", 1, [1, 2, 3]), ["second", "second", "third"], "first", ["second", "first"], "SS"],
	["fielder's choice for the third out, the others stay", () => entryOf("FC4", 2, [1, 2, 3]), ["second", "second", "third"], "first", ["second"], "2B"],
	["ground out for the third out, men on", () => entryOf("GO6", 2, [1, 2, 3]), ["first", "second", "third"], "first", ["first"], "SS"],
	["fly out for the third out, men on", () => entryOf("F8", 2, [1, E, 3]), ["first", E, "third"], "first", ["air"], "CF"],
	["double play, a man on third", () => entryOf("DP6", 0, [1, E, 3]), ["second", E, "home"], "first", ["second", "first"], "SS"],
	["double play the first baseman fields", () => entryOf("DP3", 0, [1, E, E]), ["second"], "first", ["second", "first"], "1B"],
	["bases-full walk", () => entryOf("BB", 1, [1, 2, 3]), ["second", "third", "home"], "first", [], ""],
	["error", () => entryOf("E5", 1, [1, 2, E]), ["second", "third"], "first", [], "3B"],
	["sacrifice fly", () => entryOf("F9", 0, [1, E, 3]), ["first", E, "home"], "first", ["air"], "RF"],
	["ground out to first", () => entryOf("RO3", 0, [E, 2, E]), [E, "third"], "first", ["first"], "1B"],
	["single, a slow man held at third", () => entryOf("1B7", 0, [E, 2, E], { speed: 39 }), [E, "third"], "first", [], "LF"],
	["single, a fast man from first to third", () => entryOf("1B9", 0, [1, E, E], { speed: 75 }), ["third"], "first", [], "RF"],
	["walk-off single: the second man home does not count", () => entryOf("1B8", 0, [1, 2, 3], { game: { inning: 9, half: HOME_SIDE, runs: [3, 3] } }), ["second", "home", "home"], "first", [], "CF"],
];
const menAndOuts = (at) => {
	const wrong = [];
	for (const [what, entry, men, batter, outs, fielder] of CASES) wrong.push(...through(at, [entry()], (play, { before, slot }, say) => {
		const last = (who) => { const found = play.runners.filter((man) => man.slot === who); return found.length === 1 ? placeOf(found[0].keys.at(-1).p) : `${found.length} of him`; };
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
		["to the catcher", bent("PO2", {}), /^Pop out to the catcher: .*"C"/], ["a single to an infielder", bent("1B6", {}), /^Single to short: .*single to "SS"/],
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

// ---- T3: the wall ----
const IN_THE_AIR = ["fly out", "sacrifice fly", "pop out", "single", "double", "triple", "homer"], WALLS = [1, .85, 1.15];
const BALL_SHORT = 2, MAN_SHORT = 1, HOMER_PAST = 7, HAIR = 1e-6;   // meters
const landings = (at) => {
	const flown = ALL.filter(({ play: { kind } }) => IN_THE_AIR.includes(kind)), all = { tried: 0, wrong: [] };
	for (const share of WALLS) {
		const park = { radius_at: (degrees) => share * WALL.radius_at(degrees) };
		const past = ([x, y]) => Math.hypot(x, y) - park.radius_at(Math.atan2(x, y) * 180 / Math.PI);   // meters beyond the wall
		const { tried, wrong } = through(at, flown, (play, entry, say) => {
			const homer = entry.play.kind === "homer", hit = play.ball.find(({ kind }) => kind === "fly"), where = `wall at ${share}`;
			if (homer && !(past(hit.to) >= HOMER_PAST - HAIR)) say(`${where}: the homer comes down ${past(hit.to).toFixed(1)} m past it`);
			for (const { to } of play.ball) if (!(homer && to === hit.to) && !(past(to) <= -BALL_SHORT + HAIR)) say(`${where}: the ball ends ${past(to).toFixed(1)} m past it`);
			for (const [who, keys] of Object.entries(play.fielders)) for (const { p } of keys) if (!(past(p) <= -MAN_SHORT + HAIR)) say(`${where}: ${who} is ${past(p).toFixed(1)} m past it`);
		}, park);
		all.tried += tried;
		all.wrong.push(...wrong);
	}
	return all;
};
held("T3 every fly and hit in three parks: a homer comes down past the wall, every other ball and every fielder stays inside it", landings, [
	["no wall for a ball in play", "play-timeline", [["toward(HOME, p, Math.min(1, (wallAt(p, park) - gap) / Math.hypot(...p)))", "p"]]],
	["a homer always at the mock's distance", "play-timeline", [["Math.max(far, park.radius_at(degrees) + HOMER_PAST)", "far"]]]]);

// ---- T4: when the words come ----
// By hand from the mock's paces, in ms: the bat meets the ball at 720. A fly is caught 1300 later, a pop-up 1150. A single is told as it comes down, 640
// after the bat; a double and a triple 160 before the batter is there, who leaves at 780 at 620 a base.
const FLIES_TOLD = [["F7", [E, E, E], 2020], ["F8", [1, E, E], 2020], ["F9", [E, E, 3], 2020], ["PO6", [E, E, E], 1870]];
const HITS_TOLD = [["1B7", [E, E, E], 1360], ["2B8", [E, E, E], 1860], ["3B9", [E, E, E], 2480]];
// The words of each of `cases`, [token, bases, when], come at just that ms, and no out, run, base or tag shows before it.
const toldOnTime = (cases) => (at) => {
	const wrong = cases.flatMap(([token, bases, when]) => through(at, [entryOf(token, 0, bases)], (play, { before }, say) => {
		const first = (shows) => { for (let t = 0; t <= play.dur; t++) if (shows(t)) return t; return Infinity; };
		const words = first((t) => at.PlayMoment.toldAt(play, t).told), marks = first((t) => {
			const { runs, outs, bases: on } = at.PlayMoment.boardAt(play, t);
			return at.PlayMoment.tagsAt(play, t).length > 0 || !same([runs, outs, on], [before.runs, before.outs, before.bases]);
		});
		if (words !== when) say(`told at ${words}, not ${when}`);
		if (marks < when) say(`the board or a tag shows it at ${marks}, before ${when}`);
	}).wrong);
	return { tried: cases.length, wrong };
};
held("T4 a fly out, a sacrifice fly and a pop out tell nothing before the catch", toldOnTime(FLIES_TOLD), [
	["a fly out told at the bat", "play-timeline", [["return finish(down, !pop);", "return finish(CONTACT, !pop);"]]]]);
held("T4 a single, a double and a triple tell nothing before their own moment", toldOnTime(HITS_TOLD), [
	["a hit told at the bat", "play-timeline", [["return finish(took === 1 ? down : there - 160, true);", "return finish(CONTACT, true);"]]]]);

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
// By hand from the mock's paces: the bat meets the ball at 720; on a homer they leave at 1140 at 440 ms a base, it comes down at 1770 and is told
// at 1620. On a double play the ball is fielded at 1180, at second at 1600 and at first at 2100.
const moments = ({ PlayTimeline, PlayMoment }) => {
	const homer = PlayTimeline.make(entryOf("HR7", 0, [1, E, 3]), WALL), double = PlayTimeline.make(entryOf("DP6", 0, [1, E, E]), WALL);
	const tags = (play, t) => PlayMoment.tagsAt(play, t).map(({ what, text: words, p, t: since }) => [what, words, what === "gone" ? "" : placeOf(p), since]);
	const told = (t) => { const { told: is, runs } = PlayMoment.toldAt(homer, t); return [is, runs]; };
	const board = (play, t) => { const { runs, outs, bases } = PlayMoment.boardAt(play, t); return [runs[AWAY], outs, bases]; };
	const keys = [{ t: 0, p: [0, 0] }, { t: 100, p: [0, 0] }, { t: 200, p: [10, 0] }], man = (t, of = keys) => { const { p, moving, toward } = PlayMoment.manAt(of, t); return [p, moving, toward]; };
	const flights = [{ t0: 100, t1: 200, from: [0, 0], to: [10, 20], h0: 1, h1: 3, peak: 5, kind: "throw" }, { t0: 300, t1: 400, from: [10, 20], to: [0, 0], h0: 2, h1: 0, peak: 0, kind: "fly" }];
	const ball = (t) => { const at = PlayMoment.ballAt(flights, t); return at && [at.p, at.h, at.kind, at.done]; };
	const rolled = PlayMoment.ballAt([{ ...flights[0], kind: "ground", peak: 0 }], 150);
	const gone = ["gone", "", "", 1770];
	const cases = [
		["told at 1579", told(1579), [false, 0]], ["told at 1580", told(1580), [false, 1]], ["told at 1619", told(1619), [false, 1]], ["told at 1620", told(1620), [true, 1]],
		["told at 2459", told(2459), [true, 1]], ["told at 2460", told(2460), [true, 2]], ["told at 2899", told(2899), [true, 2]], ["told at 2900", told(2900), [true, 3]],
		["homer's board at 1139", board(homer, 1139), [0, 0, [1, E, 3]]], ["at 1140", board(homer, 1140), [0, 0, [E, E, E]]], ["at 1580", board(homer, 1580), [1, 0, [E, E, E]]],
		["homer's tags at 1579", tags(homer, 1579), []], ["at 1580", tags(homer, 1580), [["run", "+1", "home", 1580]]], ["at 1769", tags(homer, 1769), [["run", "+1", "home", 1580]]],
		["at 1770", tags(homer, 1770), [["run", "+1", "home", 1580], gone]], ["at 2900", tags(homer, 2900), [gone, ["run", "+3", "home", 2900]]],
		["double play's tags at 1599", tags(double, 1599), []], ["at 1600", tags(double, 1600), [["out", "OUT", "second", 1600]]],
		["at 2100", tags(double, 2100), [["out", "OUT", "second", 1600], ["out", "OUT", "first", 2100]]],
		["double play's board at 1599", board(double, 1599), [0, 0, [E, E, E]]], ["at 1600", board(double, 1600), [0, 1, [E, E, E]]], ["at 2100", board(double, 2100), [0, 2, [E, E, E]]],
		["a man before he goes", man(50), [[0, 0], false, [0, 0]]], ["on his way", man(150), [[5, 0], true, [10, 0]]], ["there", man(200), [[10, 0], false, [10, 0]]], ["and after", man(300), [[10, 0], false, [10, 0]]],
		["a man who waits", man(0, keys.slice(1)), [[0, 0], false, [10, 0]]], ["a man of one place", man(0, keys.slice(2)), [[10, 0], false, [10, 0]]],
		["the ball before the pitch", ball(99), null], ["at a flight's start", ball(100), [[0, 0], 1, "throw", false]], ["half way", ball(150), [[5, 10], 7, "throw", false]],
		["at its end", ball(200), [[10, 20], 3, "throw", true]], ["held", ball(299), [[10, 20], 3, "throw", true]], ["a fly's start", ball(300), [[10, 20], 2, "fly", false]], ["a fly's end", ball(400), [[0, 0], 0, "fly", true]],
		["a ground ball half way, at the top of its second hop", [rolled.p, Number(rolled.h.toFixed(6))], [[5, 10], 2.55]],
	];
	return { tried: cases.length, wrong: cases.filter(([, got, want]) => !same(got, want)).map(([what, got, want]) => `${what}: ${text(got)}, not ${text(want)}`) };
};
held("U6 the board, the tags, what is told, a man's place and the ball's, just before and at their moments", moments, [
	["all runs told at once", "play-moment", [['runs: count("run") };', "runs: play.entry.runs };"]]]]);

console.log(failures.length ? `PLAY TIMELINE: FAIL ${failures.length} of ${passed() + failures.length}` : `PLAY TIMELINE: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

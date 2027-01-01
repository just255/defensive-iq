// node full-game-words-check.mjs [folder]: what Work the Count's full game says (GameWords) and what its screens show, on the page of `folder`
// (stand-in-page.mjs), this file's when left out. The first word of a row is its case's id. Every expected word and number here is worked out
// by this check from the game's own outs, bases and runs, never by asking GameWords. The rules and the scripts are full-game-check.mjs's.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { boardOf, boxMove, boxWait, daysOn, openPage, playDay, pressButton, toHisCard } from "./stand-in-page.mjs";
import { readText } from "./read-text.mjs";
import { checker } from "./tl-blocks.mjs";
import { brokenBlock } from "./wrong-versions.mjs";

const FOLDER = process.argv[2] ?? dirname(fileURLToPath(import.meta.url));
const { row, passed, failures } = checker(), text = JSON.stringify, same = (a, b) => text(a) === text(b);
const { look } = openPage(FOLDER, "?mode=slow&seed=words"), { TEAMS, DAYS } = look("GameDays"), GameRules = look("GameRules"), GameScript = look("GameScript"), Lineup = look("Lineup");
const AWAY = 0, HOME = 1, HIS_SLOT = 8, EMPTY = -1, INNINGS = 9;
// Everything GameWords says to this check is kept, by the function that said it. A text that is always the same is kept as it is.
const said = {}, GameWords = {};
for (const [name, tell] of Object.entries(look("GameWords"))) {
	if (typeof tell === "string") { said[name] = [GameWords[name] = tell]; continue; }
	said[name] = [];
	GameWords[name] = (...given) => { const told = tell(...given); said[name].push(told); return told; };
}
// [ok, detail] of a row that met `seen`, with what was wrong.
const verdict = (ok, seen, wrong) => [ok && !wrong.length, `${seen}, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
// Puts what is not as it should be into `wrong`.
const holds = (wrong, what, seen, want) => { if (!same(seen, want)) wrong.push(`${what}: ${text(seen)}, want ${text(want)}`); };

row("P1 saved words, a batting line and counts shared by both games", () => {
	const wrong = [];
	holds(wrong, "a saved result", GameWords.playWords({ words: "Pop out to left" }), "Popout to left");
	holds(wrong, "no at-bat", GameWords.battingLine({ h: 0, ab: 0 }), "0-for-0");
	for (const label of ["HR", "BB", "K", "RBI"]) {
		for (const n of [0, 1, 2]) holds(wrong, label, GameWords.some(n, label), `${n} ${label}`);
	}
	return verdict(true, "saved play, batting line and abbreviations", wrong);
});

// ---- U8: what a homer gives ----
// [inning, the visitors' runs, the home team's, the words with 0, 1, 2 and 3 men on].
const HOMERS = [
	[5, 4, 1, ["you’re down 4–2", "you’re down 4–3", "you tie it 4–4", "you lead 5–4"]],
	[5, 3, 3, ["you lead 4–3", "you lead 5–3", "you lead 6–3", "you lead 7–3"]],
	[8, 2, 6, ["you lead 7–2", "you lead 8–2", "you lead 9–2", "you lead 10–2"]],
	[8, 5, 4, ["you tie it 5–5", "you lead 6–5", "you lead 7–5", "you lead 8–5"]],
	[9, 3, 3, ["you win 4–3", "you win 5–3", "you win 6–3", "you win 7–3"]],
	[9, 5, 3, ["you’re down 5–4", "you tie it 5–5", "you win 6–5", "you win 7–5"]],
	[10, 4, 3, ["you tie it 4–4", "you win 5–4", "you win 6–4", "you win 7–4"]],
];
row("U8 what a homer gives: behind, tied and ahead, in the 5th, 8th, 9th and 10th, with men on any bases", () => {
	const wrong = [], ON = [3, 5, 7];   // the men on first, second and third
	let asked = 0;
	for (const [inning, away, home, words] of HOMERS) for (let mask = 0; mask < 8; mask++) for (const outs of [0, 1, 2]) {
		const bases = ON.map((slot, i) => mask & 2 ** i ? slot : EMPTY), men = bases.filter((slot) => slot !== EMPTY).length;
		asked += 1;
		holds(wrong, `inning ${inning}, ${away} to ${home}, ${text(bases)}`, GameWords.stakes({ inning, half: HOME, outs, bases, runs: [away, home], up: [0, HIS_SLOT], over: false }), words[men]);
	}
	return verdict(asked === 168, `${asked} moments`, wrong);
});

// ---- G17: whole games ----
// His results in turn, with the page's own kinds of words for them, and what is left of those in a few words. Each game starts one further on.
const RESULTS = [
	{ token: "K", words: () => "Strikeout swinging — late", short: "Strikeout swinging" },
	{ token: "BB", words: (runs) => `Walk${runs ? `, ${runs} run${runs > 1 ? "s score" : " scores"}` : ""}`, short: "Walk" },
	{ token: "1B", words: () => "Single to left", short: "Single to left" },
	{ token: "2B", words: () => "Double to center", short: "Double to center" },
	{ token: "HR", words: () => "Home run", short: "Home run" },
	{ token: "K", words: () => "Strikeout swinging (foul tip)", short: "Strikeout swinging" },
];
const HITS = { "1B": { bases: 1, scoring: "" }, "2B": { bases: 2, scoring: "" }, HR: { bases: 4, scoring: "home_run" } };
const isHis = ({ side, slot }) => side === HOME && slot === HIS_SLOT;
// Where he stands after an at-bat of his that brought no run in, by its first word; "" when he is out.
const ON = { Walk: "You’re on first", Single: "You’re on first", Double: "You’re on second" };
const standsOn = (short, runs) => runs ? "" : ON[short.split(" ")[0]] ?? "";
const TH = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const OUT = ["nobody out", "1 out", "2 out"];
const MEN = ["nobody on", "a runner on first", "a runner on second", "runners on first and second", "a runner on third", "runners on first and third", "runners on second and third", "bases loaded"];
const scoreline = ([away, home]) => away > home ? `${away}–${home}` : `${home}–${away}`;
const stand = ([away, home]) => `${away > home ? "Down" : away < home ? "Up" : "Tied"} ${scoreline([away, home])}`;
const runsOf = (n) => n === 1 ? "1 run" : `${n} runs`;
const menOn = ({ bases }) => bases.filter((slot) => slot !== EMPTY).length;
const momentOf = ({ inning, outs, bases }) => `Bottom of the ${TH[inning]}, ${OUT[outs]}, ${MEN[bases.reduce((sum, slot, i) => sum + (slot === EMPTY ? 0 : 2 ** i), 0)]}`;
// The score a homer of his gives, and whether that wins the game at once.
function homerOf(game) {
	const { inning, runs: [away, home] } = game, then = [away, home + menOn(game) + 1], win = inning >= INNINGS && then[HOME] > away;
	return { win, words: `${win ? "you win" : then[HOME] > away ? "you lead" : then[HOME] === away ? "you tie it" : "you’re down"} ${scoreline(then)}` };
}
// The runs of at-bat `i` of the log, his, in words, and whether a teammate then brings him home.
const scoring = ({ runs }) => runs ? `${runsOf(runs)} ${runs === 1 ? "scores" : "score"}` : "";
function drivenIn(log, i) {
	for (let j = i + 1; j < log.length && log[j].side === HOME && log[j].before.inning === log[i].before.inning && !isHis(log[j]); j++) {
		if (comesHome(log[j])) return true;
	}
	return false;
}
// Whether he comes home on an at-bat of his team, among the runs that count.
function comesHome({ play: { scored }, runs }) {
	const place = scored.indexOf(HIS_SLOT);
	return place >= 0 && place < runs;
}

// The clutch points of his at-bat `entry`, and the words for `points` of them.
function clutchOf({ before, after, runs }) {
	const [was, is] = [before, after].map(({ runs: [away, home] }) => home - away), by = (early, middle, late) => before.inning > 6 ? late : before.inning > 3 ? middle : early;
	if (runs === 0) return 0;
	if (is > 0) return after.over ? 20 : was < 1 ? by(8, 12, 16) : was < 3 ? by(4, 6, 8) : 0;
	return is === 0 ? by(6, 9, 12) : is > -3 ? by(4, 6, 8) : 0;
}
const clutchWords = (points) => points === 0 ? "" : `+${points} clutch`;

// Day `day` to its end, his results from the list's place `first` on: { day, log, game, shorts: each at-bat of his in short }. `up(game, turn)`
// is called before each of them.
function play(day, first, up = () => {}) {
	const shorts = [];
	let state = GameScript.start(day);
	while (GameScript.waits(state) !== "over") {
		if (GameScript.waits(state) === "scripted") {
			state = GameScript.next(state);
			continue;
		}
		const { game } = state, { token, words, short } = RESULTS[(first + shorts.length) % RESULTS.length], hit = HITS[token];
		const { words: plain, ...made } = GameRules.resolve(token, game.outs, game.bases, HIS_SLOT, (slot) => TEAMS[HOME].men[slot].speed), { runs } = GameRules.fold(game, made);
		shorts.push(short);
		up(game, shorts.length);
		const line = Lineup.credit({ walk: token === "BB", strikeout: token === "K", play: hit ? { hit: true, outs: 0, ...hit } : null, runs });
		state = GameScript.his(state, made, words(runs), { scores: [], line });
	}
	return { day, log: state.log, game: state.game, shorts };
}
const games = [];
row("a batter's day and a side's strikeouts from finished turns", () => {
	const wrong = [], log = [], check = (what, h, ab, hr = 0, bb = 0) =>
		holds(wrong, what, GameWords.today(log, AWAY, 0), { h, ab, hr, bb });
	check("yet to bat", 0, 0);
	for (const [kind, h, ab, hr] of [["walk", 0, 0], ["sacrifice fly", 0, 0], ["error", 0, 1], ["fielder's choice", 0, 2],
		["double play", 0, 3], ["single", 1, 4], ["double", 2, 5], ["triple", 3, 6], ["homer", 4, 7, 1]]) {
		log.push({ side: AWAY, slot: 0, play: { kind }, words: "Strikeout" });
		check(kind, h, ab, hr, 1);
	}
	const own = (line) => ({ side: HOME, slot: HIS_SLOT, play: {}, line });
	holds(wrong, "his own", GameWords.today([own(Lineup.credit({ walk: true })), own(Lineup.credit({ play: { hit: true, ...HITS.HR } }))], HOME, HIS_SLOT),
		{ h: 1, ab: 1, hr: 1, bb: 1 });
	const first = play(3, 0).log.slice(0, 20);
	// Day 3, his first turn a strikeout. Hits, at-bats and walks in batting order.
	const walk = [0, 0, 1], out = [0, 1], hit = [1, 1];
	for (const [side, order] of [[AWAY, [[0, 2], walk, out, walk, hit, out, walk, out, out]],
		[HOME, [[1, 2], hit, out, walk, out, hit, out, hit, out]]]) {
		order.forEach(([h, ab, bb = 0], slot) => holds(wrong, `day 3, side ${side}, slot ${slot}`, GameWords.today(first, side, slot), { h, ab, hr: 0, bb }));
	}
	holds(wrong, "Tully", GameWords.strikeouts(first, AWAY), 1);
	holds(wrong, "Holloway", GameWords.strikeouts(first, HOME), 2);
	return verdict(true, "all 18 slots after 20 turns", wrong);
});
row("G17 at every at-bat of his: how he stands, what a homer gives, which at-bat it is, and the moment", () => {
	const wrong = [];
	let atBats = 0, withMen = 0, wins = 0;
	for (const { day } of DAYS) for (let first = 0; first < RESULTS.length; first++) games.push(play(day, first, (game, n) => {
		const { runs: [away, home] } = game, at = `day ${day}, list from ${first}, at-bat ${n}`, { win, words } = homerOf(game);
		atBats += 1; withMen += menOn(game) > 0; wins += win;
		holds(wrong, at, GameWords.standing(game.runs), stand([away, home]));
		holds(wrong, at, GameWords.stakes(game), words);
		holds(wrong, at, GameWords.turn(n), `Your ${TH[n]} at-bat`);
		holds(wrong, at, GameWords.moment(game), momentOf(game));
		holds(wrong, at, GameWords.score(game), `Lanterns ${away}, Herons ${home}`);
	}));
	return verdict(games.length === DAYS.length * RESULTS.length && withMen > 0 && wins > 0, `${games.length} games, ${atBats} at-bats, ${withMen} with men on, ${wins} a homer wins`, wrong);
});
row("G17 each at-bat of both teams in a row: its inning, the man's last name, what he did and the runs on the board", () => {
	const wrong = [];
	let rows = 0, scored = 0;
	for (const { day, log } of games) for (const entry of log) {
		const { side, slot, before, words, runs } = entry, name = TEAMS[side].men[slot].name.match(/\S+$/)[0];
		rows += 1; scored += runs > 0;
		holds(wrong, `day ${day}`, GameWords.row(entry), { inning: `${before.inning}`, half: side, name, words: words + (runs ? ` · ${runsOf(runs)}` : ""), scored: runs > 0 });
		holds(wrong, `day ${day}`, GameWords.inning(before), `${side === AWAY ? "Top" : "Bottom"} of the ${TH[before.inning]}`);
	}
	return verdict(rows > 0 && scored > 0, `${rows} at-bats, ${scored} with runs`, wrong);
});
row("G17 what each at-bat of his changed: the score just before and just after, and whether a teammate drives him in", () => {
	const wrong = [], drives = { true: 0, false: 0 };
	let changes = 0;
	for (const { day, log, shorts } of games) {
		let n = 0;
		log.forEach((entry, i) => {
			if (!isHis(entry)) return;
			const { before, after, runs } = entry, result = shorts[n++], then = drivenIn(log, i);
			drives[then] += 1; changes += runs > 0;
			holds(wrong, `day ${day}, at-bat ${n}`, GameWords.result(entry), result);
			holds(wrong, `day ${day}, at-bat ${n}`, GameWords.changed(log, i), { inning: TH[before.inning], result, runs: scoring(entry), then,
				before: stand(before.runs), after: stand(after.runs), change: runs ? stand(after.runs) : "No change", on: standsOn(result, runs), better: runs > 0 });
		});
	}
	return verdict(drives.true > 0 && drives.false > 0 && changes > 0, `${drives.true} driven in by a teammate, ${drives.false} not, ${changes} changed the score`, wrong);
});
// A hit and an error by the words of a play.
const HIT_WORDS = /^(Single|Double(?! play)|Triple|Home run|\d-run HR|Grand slam)/, ERROR_WORDS = /on an error/;
row("G17 the end of each game and its line score: who won, the innings add up to the final runs, and the hits and errors are the plays'", () => {
	const wrong = [], met = { won: 0, lost: 0, extra: 0, "not batted in": 0, hits: 0, errors: 0 };
	for (const { day, log, game } of games) {
		const { runs } = game, won = runs[HOME] > runs[AWAY], last = Math.max(...log.map(({ before }) => before.inning)), at = `day ${day}`;
		met[won ? "won" : "lost"] += 1; met.extra += last > INNINGS;
		holds(wrong, at, GameWords.final(game), { title: `You ${won ? "win" : "lose"}, ${scoreline(runs)}`, won, innings: last });
		const lines = GameWords.lineScore(log, game), length = Math.max(INNINGS, last);
		holds(wrong, at, lines.map(({ name }) => name), ["Lanterns", "Herons"]);
		const told = (side, words) => log.filter((entry) => entry.before.half === side && words.test(entry.words)).length;
		lines.forEach(({ innings, runs: total, hits, errors }, side) => {
			// An error stands with the side in the field.
			const plays = [told(side, HIT_WORDS), told(side === AWAY ? HOME : AWAY, ERROR_WORDS)];
			met.hits += plays[0]; met.errors += plays[1];
			holds(wrong, `${at}, ${TEAMS[side].name}, hits and errors`, [hits, errors], plays);
			// An inning's runs by the score as its half began and as it ended.
			const want = Array.from({ length }, (_, i) => {
				const half = log.filter((entry) => entry.side === side && entry.before.inning === i + 1);
				return half.length ? half.at(-1).after.runs[side] - half[0].before.runs[side] : null;
			});
			met["not batted in"] += want.includes(null);
			holds(wrong, `${at}, ${TEAMS[side].name}`, innings, want);
			holds(wrong, `${at}, ${TEAMS[side].name}, all`, [total, innings.reduce((sum, n) => sum + n, 0)], [runs[side], runs[side]]);
		});
		holds(wrong, `${at}, the script's line`, lines[AWAY].innings.slice(0, last), DAYS.find((one) => one.day === day).line.slice(0, last));
	}
	return verdict(Object.values(met).every((n) => n > 0), Object.entries(met).map(([what, n]) => `${what} ${n}`).join(", "), wrong);
});

// Logs made up by hand, with each side's line. An entry: [side, inning, runs, the play's kind, his batting line's hits when the at-bat is his].
const made = (entries) => entries.map(([side, inning, runs, kind, h]) => ({ side, before: { inning, half: side }, runs, play: { kind }, ...h !== undefined && { line: { h } } }));
const sideLine = (name, innings, runs, hits, errors) => ({ name, innings, runs, hits, errors });
const _ = null, LINES = {
	// Top of the 11th with nobody done: a scoreless half, a hit without a run, an error, his own hit and his own out, and extra innings.
	"in extra innings": [made([[AWAY, 1, 0, "single"], [HOME, 1, 0, "error"], [HOME, 1, 2, "homer"], [AWAY, 2, 0, "strikeout"], [HOME, 9, 0, undefined, 1], [HOME, 9, 0, undefined, 0],
		[AWAY, 10, 1, "double"], [HOME, 10, 1, "triple"]]), { inning: 11, half: AWAY, over: false },
		[sideLine("Lanterns", [0, 0, _, _, _, _, _, _, _, 1, 0], 1, 2, 1), sideLine("Herons", [2, _, _, _, _, _, _, _, 0, 1, _], 3, 3, 0)]],
	// The home team ahead after the top of the 9th: it does not bat, and the game is over.
	"a home win without the last of the 9th": [made([[AWAY, 1, 0, "walk"], [HOME, 1, 1, "homer"], [AWAY, 9, 0, "ground out"]]), { inning: 9, half: HOME, over: true },
		[sideLine("Lanterns", [0, _, _, _, _, _, _, _, 0], 0, 0, 0), sideLine("Herons", [1, _, _, _, _, _, _, _, _], 1, 1, 0)]],
};
// Wrong versions of GameWords, one for each case: [the text it has, the wrong one].
const LINE_WRONGS = {
	"a scoreless half left empty": ["innings[entry.before.inning - 1] += entry.runs;", "if (entry.runs) innings[entry.before.inning - 1] += entry.runs;"],
	"no zero for the half now on": ["if (side === half && !over) innings[last - 1] = 0;", ""],
	"zero for an inning not begun": ["Array(Math.max(INNINGS, last)).fill(null)", "Array(Math.max(INNINGS, last)).fill(0)"],
	"the line cut at nine": ["return { name, innings, runs: total, hits, errors };", "return { name, innings: innings.slice(0, INNINGS), runs: total, hits, errors };"],
	"hits counted from runs": ["hits += hitsOf(entry);", "hits += entry.runs;"],
	"an error for the side at bat": ["entry.side !== side && entry.play.kind", "entry.side === side && entry.play.kind"],
	"a finished game taken for one going on": ["if (side === half && !over)", "if (side === half)"],
};
const LINE_BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "leaderboard-rivals", "lineup", "game-rules", "game-days", "game-words"];
row(`G17 the line score of logs made up by hand: ${Object.keys(LINES).join("; ")}`, () => {
	const off = (words) => Object.entries(LINES).flatMap(([what, [log, game, want]]) => {
		const wrong = [];
		holds(wrong, what, words.lineScore(log, game), want);
		return wrong;
	});
	const wrong = off(GameWords), missed = Object.entries(LINE_WRONGS).filter(([, edit]) => !off(brokenBlock(LINE_BLOCKS, join(FOLDER, "index.html"), "game-words", [edit]).GameWords).length);
	wrong.push(...missed.map(([name]) => `not caught: ${name}`));
	return verdict(true, `${Object.keys(LINES).length} logs, wrong versions caught: ${Object.keys(LINE_WRONGS).length - missed.length} of ${Object.keys(LINE_WRONGS).length} (${Object.keys(LINE_WRONGS).join("; ")})`, wrong);
});

row("T9 the words for clutch points: none for none", () => {
	const wrong = [];
	for (const [points, want] of [[0, ""], [4, "+4 clutch"], [12, "+12 clutch"]]) holds(wrong, `${points}`, GameWords.clutch(points), want);
	return verdict(true, "3 numbers", wrong);
});
row("T11 where an unfinished game left him: his next at-bat, or in it once a pitch of it is over", () => {
	const wrong = [];
	for (const [over, pitches, want] of [[0, 0, "Your 1st at-bat is next"], [2, 0, "Your 3rd at-bat is next"], [2, 1, "You are in your 3rd at-bat"], [3, 4, "You are in your 4th at-bat"]]) {
		holds(wrong, `${over} over, ${pitches} pitches`, GameWords.nextUp({ turn: over, trip: { scores: Array(pitches).fill(50) } }), want);
	}
	return verdict(true, "4 moments", wrong);
});
row("U9 the question names the day he picked as the one that erases, and the unfinished one as the game he would lose", () => {
	const wrong = [];
	for (const [day, unfinished, want] of [[7, 3, "Starting day 7 erases your day 3 game."], [1, 6, "Starting day 1 erases your day 6 game."]]) holds(wrong, `day ${day} over ${unfinished}`, GameWords.erases(day, unfinished), want);
	return verdict(true, "2 questions", wrong);
});

// ---- G17: his day ----
// His at-bats as `line` has them, then the team's at-bats that brought men home: [the side, who scored, the runs on the board].
const OUT_MADE = { ab: 1 }, SINGLE = { ab: 1, h: 1 }, DOUBLE = { ...SINGLE, d: 1 }, TRIPLE = { ...SINGLE, t: 1 }, HOMER = { ...SINGLE, hr: 1 }, WALK = { bb: 1 };
const BY_DAY = [
	["no hits", [OUT_MADE, OUT_MADE, OUT_MADE, OUT_MADE], [], "0-for-4", ""],
	["a walk only", [WALK], [], "0-for-0", "1 BB"],
	["two homers and a double", [{ ...HOMER, rbi: 1 }, OUT_MADE, { ...HOMER, rbi: 3 }, DOUBLE], [[HOME, [8], 1], [HOME, [2, 5, 8], 3]], "3-for-4, 2 HR, 2B", "4 RBI · 2 runs"],
	["a double that drives in three, and he scores", [SINGLE, OUT_MADE, { ...DOUBLE, rbi: 3 }], [[HOME, [8, 0], 2]], "2-for-3, 2B", "3 RBI · 1 run"],
	["all three kinds: the best two are told", [DOUBLE, TRIPLE, { ...HOMER, rbi: 1 }], [[HOME, [8], 1]], "3-for-3, HR, 3B", "1 RBI · 1 run"],
	["two doubles and a triple", [DOUBLE, DOUBLE, TRIPLE, OUT_MADE], [], "3-for-4, 3B, 2 2B", ""],
	["two walks and a single, driven in once", [WALK, SINGLE, WALK, OUT_MADE], [[HOME, [7, 8], 2]], "1-for-2", "1 run · 2 BB"],
	["a sacrifice fly", [{ sf: 1, rbi: 1 }, OUT_MADE], [[HOME, [3], 1]], "0-for-1", "1 RBI"],
	["home after the winning run, and a Lantern in his slot scores", [SINGLE], [[HOME, [7, 8], 1], [AWAY, [8], 1]], "1-for-1", ""],
];
row("G17 the day board adds only the lines supplied for the card", () => {
	const wrong = [], blank = Lineup.blank();
	holds(wrong, "empty card", GameWords.sumLines([]), blank);
	const days = [{ line: { ...blank, ab: 2, h: 1, r: 1 } }, { line: { ...blank, ab: 3, h: 2, d: 1, bb: 1 } }];
	holds(wrong, "two days", GameWords.sumLines(days), { ...blank, ab: 5, h: 3, r: 1, d: 1, bb: 1 });
	return verdict(true, "empty and two days", wrong);
});
row("G17 T17 his whole day, against nine written by hand, and his line again from what the phone keeps", () => {
	const wrong = [];
	for (const [what, his, home, line, more] of BY_DAY) {
		const log = [...his.map((made) => ({ side: HOME, slot: HIS_SLOT, play: { scored: [] }, runs: 0, line: { ...Lineup.blank(), ...made } })),
			...home.map(([side, scored, runs]) => ({ side, slot: side === AWAY ? HIS_SLOT : 1, play: { scored }, runs }))];
		holds(wrong, what, GameWords.day(log), { line, more });
		// T17: worded again from the line as the phone keeps it.
		holds(wrong, `${what}, from the saved line`, GameWords.hits(JSON.parse(JSON.stringify(GameWords.hisLine(log)))), line);
	}
	return verdict(BY_DAY.length === 9, `${BY_DAY.length} days`, wrong);
});
row("G17 his day in every game: what he drove in is on the board, and his hits, runs and walks are the log's", () => {
	const wrong = [], HOMER_OF_HIS = "a homer of his", BY_A_MATE = "a teammate bringing him in", NOT_HOME = "him on base and not home", met = { [HOMER_OF_HIS]: 0, [BY_A_MATE]: 0, [NOT_HOME]: 0 };
	let most = 0, runs = 0;
	for (const { day, log, game } of games) {
		const { line, more } = GameWords.day(log), number = (from, pattern) => Number(from.match(pattern)?.[1] ?? 0), his = log.filter(isHis);
		// What became of him after each at-bat of his, followed from there on.
		const ways = log.flatMap((entry, i) => !isHis(entry) ? [] : comesHome(entry) ? HOMER_OF_HIS : drivenIn(log, i) ? BY_A_MATE : entry.words.startsWith("Strikeout") ? "an out" : NOT_HOME);
		const driven = number(more, /(\d+) RBI/), home = ways.filter((way) => way === HOMER_OF_HIS || way === BY_A_MATE).length;
		for (const way of Object.keys(met)) met[way] += ways.includes(way);
		const plays = his.map(({ words }) => words.match(/^\w+/)[0]), walks = plays.filter((word) => word === "Walk").length, hits = plays.filter((word) => ["Single", "Double", "Home"].includes(word)).length;
		if (driven > game.runs[HOME]) wrong.push(`day ${day}: ${driven} driven in of ${game.runs[HOME]} runs`);
		holds(wrong, `day ${day}`, [driven, number(more, /(\d+) runs?\b/), number(more, /(\d+) BB/), line.split(",")[0]],
			[his.reduce((sum, entry) => sum + entry.runs, 0), home, walks, `${hits}-for-${his.length - walks}`]);
		holds(wrong, `day ${day}, his at-bats`, log.filter((entry) => GameWords.isHis(entry)), his);
		holds(wrong, `day ${day}, his line`, GameWords.hisLine(log), Object.fromEntries(Lineup.STATS.map((stat) => [stat, stat === "r" ? home : his.reduce((sum, entry) => sum + entry.line[stat], 0)])));
		most = Math.max(most, driven); runs += home;
	}
	return verdict(most > 0 && Object.values(met).every((n) => n > 0), `${games.length} games, at most ${most} driven in, ${runs} runs of his; days with ${Object.entries(met).map(([way, n]) => `${way} ${n}`).join(", ")}`, wrong);
});

// ---- The screens, played on the page through their own buttons ----
// A page with the full game's elements, and the hands. `seen` is called after every change of the screen.
function openScreens(seen = () => {}) {
	const room = openPage(FOLDER, "?mode=slow&seed=screens"), { look, find, game } = room, box = find("full-game"), deck = find("deck");
	const press = (panel, data) => { pressButton(panel, data); seen(at); };
	const at = { ...room, box, deck,
		get state() { return look("fullGame.state"); },
		get waits() { return look("GameScript.waits(fullGame.state)"); },
		boxDo: (what) => boxMove(room, what, () => seen(at)), boxWait: () => boxWait(room, () => seen(at)), hisCard: () => toHisCard(room, () => seen(at)), deckDo: (what) => press(deck, { do: what }),
		// From the day's start: an unfinished game is given up first. Going on with one is game-save-check.mjs's.
		enter(day) {
			if (!look("menu.open")) look("toMenu")();
			look("fullGame").drop();
			seen(at);
			playDay(room, day);
			seen(at);
		},
		// Throws the next pitch and, `then` told, ends it with that on the field: { outs, bases, scored, result, play }. `watch` is told as he
		// scouts it, as he picks, as the ball he hit is in play, and in the review.
		watch: () => {},
		throwPitch(then) {
			const paint = (when) => { look("updateUI")(); at.watch(when); seen(at); };
			at.watch("scouts");
			at.deckDo("step");
			room.wait(1001);   // the stand-in lets go after 1 s
			paint("picks");
			if (!then) return;
			if (then.play) {
				Object.assign(game, { phase: "play", swing: { contact: HIT_BALL } });
				paint("play");
				game.swing = null;
			}
			Object.assign(game, { phase: "review", ...then });
			look("slowMode.finish")();
			paint("review");
		} };
	return at;
}
// Any ball in play, for the words of the panel while it is.
const HIT_BALL = { exit_mph: 90, launch_deg: 12 };
// The page's own words for a homer, by its runs.
const HOMER_WORDS = ["", "Home run", "2-run HR", "3-run HR", "Grand slam"];
// His at-bat on the page: a ball, then the result at place `n` of RESULTS. `panel` is called while its last pitch is still shown. Gives its
// words in short and the points of its two pitches, as the panel says them.
function batOnPage(at, n, panel = () => {}) {
	const { game: before } = at.state, { token, words: say, short } = RESULTS[n % RESULTS.length], hit = HITS[token];
	const { words: plain, homer, ...made } = GameRules.resolve(token, before.outs, before.bases, HIS_SLOT, (slot) => TEAMS[HOME].men[slot].speed), { runs } = GameRules.fold(before, { homer, ...made });
	const words = token === "HR" ? HOMER_WORDS[runs] : say(runs), points = [];
	const pitch = (then) => { at.throwPitch(then); points.push(Number(at.deck.innerHTML.match(/<strong>(\d+) \/ 100/)[1])); };
	at.boxDo("step");
	pitch({ balls: 1, result: { text: "Ball" } });
	at.deckDo("step");
	pitch({ outs: before.outs + made.outs, bases: made.bases, scored: made.scored, play: hit ? { hit: true, outs: 0, ...hit } : null,
		result: { text: words, terminal: true, walk: token === "BB", strikeout: token === "K" } });
	panel();
	at.deckDo("step");
	return { short: token === "HR" ? words : short, points };
}
// Day `day` on the page, his results from the list's place `first` on. `move` is "step", a play at a time, "wait", the same without a press, or "skip".
// `line` is called after each move and on opening after his at-bat, with the first frame of what comes shown, `up` when he is up, `panel` as in batOnPage. Gives what batOnPage gave, an at-bat each.
function playOnPage(at, day, first, { move = "step", line = () => {}, up = () => {}, panel } = {}) {
	const his = [];
	const shown = () => { at.pass(20); line(his); };
	at.enter(day);
	shown();
	while (at.waits !== "over") {
		if (at.waits === "his") {
			at.hisCard();
			up(his.length + 1);
			his.push(batOnPage(at, first + his.length, panel));
		} else if (move === "wait") at.boxWait();
		else at.boxDo(move);
		shown();
	}
	return his;
}
const STARTS = [0, 2, 4];   // places in RESULTS

// An inning's mark as words: "Top 3rd".
const marks = (html) => html.replace(/<svg[^>]*aria-label="(\w+)".*?<\/svg>/g, "$1");
const plain = (html) => marks(html).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const SCORE = /<span>(\w+)<\/span><strong[^>]*>(\d+)<\/strong><\/div><div class="(\w*)"><span>(\w+)<small>Your team<\/small><\/span><strong[^>]*>(\d+)<\/strong><\/div><div class="inning">(\w+ \w+)<\/div>/;
// The score over the count must say which team is his, have `runs` and stand in the inning and half of `game`.
function holdsScore(wrong, where, at, { inning, half }, runs) {
	const found = marks(at.find("game-score").innerHTML).match(SCORE)?.slice(1);
	holds(wrong, `${where}, the score`, found, ["Lanterns", `${runs[AWAY]}`, half === HOME ? "bats" : "", "Herons", `${runs[HOME]}`, `${half === HOME ? "Bottom" : "Top"} ${TH[inning]}`]);
	holds(wrong, `${where}, the score read out`, at.find("game-score").getAttribute("aria-label"), `Lanterns ${runs[AWAY]}, Herons ${runs[HOME]}, ${half === HOME ? "Bottom" : "Top"} of the ${TH[inning]}`);
}
row("T17 the scoreboard and the score follow the game: every play, every Skip and on opening after his at-bat, all seven days", () => {
	const at = openScreens(), wrong = [], moves = { step: 0, skip: 0 };
	let ended = 0, turned = 0, drawn = null, drawnAtBat = null;   // the men on base when the page last drew them, and at his at-bat
	at.watch = (when) => { if (when === "scouts") drawnAtBat = drawn; };
	// As in the page, placing the fielders draws the runners too.
	at.look("(draw) => { placeRunners = placeFielders = draw; }")(() => { drawn = [...at.game.bases]; });
	for (const move of Object.keys(moves)) for (const { day } of DAYS) playOnPage(at, day, day, { move,
		line() {
			const { game, trip } = at.state, { outs, bases, runs } = game, on = ["first", "second", "third"].filter((_, i) => bases[i] !== EMPTY);
			const where = `day ${day}, ${move}, after ${at.state.log.length}`, out = `${outs} ${outs === 1 ? "out" : "outs"}`;
			moves[move] += 1;
			holds(wrong, `${where}, count and outs`, [at.find("count").textContent, at.find("outs").textContent], [`${trip.balls}–${trip.strikes}`, out]);
			holds(wrong, `${where}, the scoreboard`, at.find("scoreboard").getAttribute("aria-label"),
				`${trip.balls} balls, ${trip.strikes} strikes, ${out}, ${on.length ? `${on.length > 1 ? "runners" : "runner"} on ${on.join(" and ")}` : "bases empty"}`);
			// Between his at-bats the men are in the picture from above.
			holds(wrong, `${where}, the men drawn on the bases`, at.waits === "over" ? drawn : at.view.moment.bases, bases);
			holdsScore(wrong, where, at, game, runs);
			holds(wrong, `${where}, the screen`, at.look("document").body.dataset.gameScreen, at.waits === "over" ? "final" : "between");
		},
		// The pitch that ended his at-bat is still shown: its own inning, the new runs, and "Go on".
		panel() {
			const { log, game } = at.state, { before } = log.at(-1);
			ended += 1; turned += game.half !== before.half;
			holds(wrong, `day ${day}, ${move}, the men drawn on the bases at his at-bat`, drawnAtBat, before.bases);
			holdsScore(wrong, `day ${day}, ${move}, his at-bat over`, at, before, game.runs);
			if (!plain(at.deck.innerHTML).endsWith("Go on")) wrong.push(`day ${day}: the button after his at-bat: ${plain(at.deck.innerHTML).slice(-20)}`);
		} });
	return verdict(moves.step > 0 && moves.skip > 0 && turned > 0, `${moves.step} moves a play at a time, ${moves.skip} with Skip, ${ended} at-bats of his ended, ${turned} of them the half`, wrong);
});
row("T17 left between his at-bats, during one and from the final screen: the menu, Exhibition and Practice have no name of a full game's screen, which hides their scoreboard", () => {
	const at = openScreens(), wrong = [], name = () => at.look("document").body.dataset.gameScreen;
	const LEFT = { between: () => {}, "at-bat": () => { at.boxDo("skip"); at.boxDo("step"); }, final: () => playOnPage(at, 1, 0, { move: "skip" }) };
	for (const [screen, reach] of Object.entries(LEFT)) for (const mode of ["live", "slow"]) {
		at.enter(1);
		reach();
		holds(wrong, `${screen}, before he leaves`, name(), screen);
		at.look("toMenu")();
		holds(wrong, `${screen}, in the menu`, name(), undefined);
		at.look("enterGame")(mode);
		holds(wrong, `${screen}, then "${mode}"`, name(), undefined);
	}
	return verdict(true, `${Object.keys(LEFT).length} screens left`, wrong);
});
row("G17 on the screens, at every at-bat of his: the sign has the moment and what a homer gives, the scouting panel has its number, the score and what a homer gives, and the tag over the field only what a homer gives", () => {
	const at = openScreens(), wrong = [], met = {};
	let atBats = 0, withMen = 0;
	for (const { day } of DAYS) for (const first of STARTS) {
		playOnPage(at, day, first, { up(n) {
			const now = at.state.game, { words } = homerOf(now), standing = stand(now.runs), where = `day ${day}, list from ${first}, at-bat ${n}`;
			atBats += 1; withMen += menOn(now) > 0;
			holds(wrong, `${where}, the sign`, plain(at.find("play-sign").innerHTML), `You’re up · ${momentOf(now)} · With a home run: ${words}`);
			// The scouting panel before each pitch, the tag while he picks, and nothing over the field at any other time.
			at.watch = (when) => {
				met[when] = (met[when] ?? 0) + 1;
				if (when === "scouts") holds(wrong, `${where}, the scouting panel`, plain(at.deck.innerHTML.split('<div class="card">')[1]), `Your ${TH[n]} at-bat · ${standing}With a home run: ${words}`);
				holds(wrong, `${where}, over the field, ${when}`, plain(at.find("game-over-field").innerHTML), when === "picks" ? `With a home run ${words[0].toUpperCase()}${words.slice(1)}` : "");
			};
		} });
	}
	return verdict(withMen > 0 && met.play > 0, `${atBats} at-bats, ${withMen} with men on; ${Object.entries(met).map(([when, n]) => `${when} ${n}`).join(", ")}`, wrong);
});
row("G17 on the card between his at-bats: the day before the first, then what his last one changed, with its clutch points when there are some; and the sign of a mate's at-bat that brings him home gives the scoring news", () => {
	const at = openScreens(), wrong = [], met = { first: 0, changed: 0, "on base": 0, "no change": 0, "you score": 0, clutch: 0, "a run and no clutch": 0 };
	for (const { day, pitcher } of DAYS) for (const first of STARTS) playOnPage(at, day, first, { line(his) {
		if (at.waits === "over") return;
		const { log } = at.state, i = log.findLastIndex(isHis), card = plain(at.find("play-card").innerHTML), where = `day ${day}, list from ${first}, after ${log.length}`, next = at.waits === "scripted" && at.look("fullGame").ahead();
		if (next && next.side === HOME && next.play.scored.slice(0, next.runs).includes(HIS_SLOT)) {
			let sign = "";
			met["you score"] += 1;
			boxWait(at, () => { sign = at.find("play-sign").innerHTML || sign; });
			const { large, score } = GameWords.runSign(next);
			if (!plain(sign).endsWith(large + (/\d$/.test(large) ? ", " : " ") + score)) wrong.push(`${where}, the sign: ${plain(sign)}`);
		}
		// The card comes once, before the first play after it.
		if (log.length !== i + 1) return;
		if (i < 0) {
			met.first += 1;
			holds(wrong, where, card, `Day ${day}You bat 9th for the HeronsPitching for the Lanterns: ${at.look("Staff").PITCHERS.find(({ id }) => id === pitcher).name}`);
			return;
		}
		const { before, after, runs } = log[i], scored = scoring(log[i]), clutch = clutchOf(log[i]), { short } = his.at(-1), on = standsOn(short, runs);
		met.clutch += clutch > 0; met["a run and no clutch"] += runs > 0 && !clutch;
		met[runs ? "changed" : on ? "on base" : "no change"] += 1;
		holds(wrong, where, card, `Your ${TH[his.length]} at-bat · ${short}${stand(before.runs)}${runs ? ` → ${stand(after.runs)}` : `. ${on || "No change"}`}${scored}${clutch ? ` · ${clutchWords(clutch)}` : ""}`);
	} });
	return verdict(Object.values(met).every((n) => n > 0), Object.entries(met).map(([what, n]) => `${what} ${n}`).join(", "), wrong);
});
row("G17 the final screen: the line score adds up, his day score, the clutch points of each at-bat and of the day, and each at-bat's score before and after are the game's on each side of it", () => {
	const at = openScreens(), wrong = [], met = { won: 0, lost: 0, extra: 0, rows: 0, changed: 0, clutch: 0, "a day with none": 0 };
	for (const { day } of DAYS) for (let first = 0; first < RESULTS.length; first++) {
		const his = playOnPage(at, day, first, { move: "skip" }), { log, game: { runs, inning } } = at.state, html = at.box.innerHTML, where = `day ${day}, list from ${first}`, won = runs[HOME] > runs[AWAY];
		met[won ? "won" : "lost"] += 1; met.extra += inning > INNINGS;
		const table = [...html.matchAll(/<tr>(.*?)<\/tr>/g)].map(([, cells]) => [...cells.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/g)].map(([, cell]) => cell));
		holds(wrong, `${where}, the innings`, table[0], ["Final", ...Array.from({ length: Math.max(INNINGS, inning) }, (_, i) => `${i + 1}`), "R"]);
		[AWAY, HOME].forEach((side) => {
			const [name, ...cells] = table[side + 1], total = cells.pop();
			holds(wrong, `${where}, ${name}`, [name, cells.length, cells.reduce((sum, cell) => sum + (cell === "–" ? 0 : Number(cell)), 0), Number(total)], [TEAMS[side].name, table[0].length - 2, runs[side], runs[side]]);
		});
		holds(wrong, `${where}, the title`, plain(at.find("game-over-field").innerHTML), `You ${won ? "win" : "lose"}, ${scoreline(runs)}Day ${day}${inning > INNINGS ? ` · ${inning} innings` : ""}`);
		const means = his.map(({ points }) => points.reduce((sum, n) => sum + n, 0) / points.length);
		holds(wrong, `${where}, the day score`, html.match(/Day score<\/span><strong>(\d+)<\/strong><small> \/ 100/)?.[1], `${Math.round(means.reduce((sum, n) => sum + n, 0) / means.length)}`);
		const clutch = log.filter(isHis).reduce((sum, entry) => sum + clutchOf(entry), 0);
		met[clutch ? "clutch" : "a day with none"] += 1;
		holds(wrong, `${where}, the day's clutch points and what both measure`, plain(html.match(/<div class="card yours">(.*?)<div class="card changes">/s)?.[1] ?? "").split("/ 100")[1]?.trim(), `${clutch ? `${clutchWords(clutch)} ` : ""}Day score: how well you read and played each pitch. Clutch: runs that tie it, take the lead or keep it close. More late in the game.`);
		const rows = [...html.matchAll(/<div><em>(.*?)<\/em><span><b>(.*?)<\/b><small>(.*?)<\/small><\/span><strong class="(\w*)"><small>(.*?)<\/small>(.*?)<\/strong><\/div>/g)].map(([, ...found]) => found.map(plain));
		const want = log.flatMap((entry, i) => isHis(entry) ? [[entry, drivenIn(log, i)]] : []).map(([entry, then], n) => {
			const points = Math.round(means[n]), clutch = clutchWords(clutchOf(entry)), what = then ? entry.runs ? `${scoring(entry)}, then you score · ` : "Then you score · " : entry.runs ? `${scoring(entry)} · ` : "";
			met.rows += 1; met.changed += entry.runs > 0;
			return [TH[entry.before.inning], his[n].short, `${what}${points} ${points === 1 ? "point" : "points"}${clutch && ` · ${clutch}`}`, entry.runs ? "good" : "", stand(entry.before.runs), entry.runs ? stand(entry.after.runs) : "No change"];
		});
		holds(wrong, `${where}, how he changed the game`, rows, want);
		holds(wrong, `${where}, the buttons`, at.box.querySelectorAll("button").map(({ textContent }) => textContent), ["Another day", "Play again"]);
	}
	return verdict(Object.values(met).every((n) => n > 0), Object.entries(met).map(([what, n]) => `${what} ${n}`).join(", "), wrong);
});
row("G17 no line of the game going by names its runs twice, all seven days", () => {
	const wrong = [], met = { walk: 0, homer: 0 };
	let lines = 0;
	const at = openScreens(({ state, look }) => {
		if (!state?.log.length) return;
		const list = look("gameSoFar").whole(state.log.slice(-1));
		for (const [, name, did] of list.matchAll(/<\/i><span>(.*?)<\/span><b>(.*?)<\/b><\/p>/g)) {
			lines += 1;
			met.walk += name === "You" && /^Walk.*run/.test(did); met.homer += name === "You" && /^\d-run/.test(did);
			if ([...did.matchAll(/\d+[ -]runs?\b/g)].length > 1) wrong.push(`${name}: ${did}`);
		}
	});
	for (const { day } of DAYS) for (const first of STARTS) playOnPage(at, day, first);
	return verdict(lines > 0 && met.walk > 0 && met.homer > 0, `${lines} lines shown, his walks with a run ${met.walk}, his homers with men on ${met.homer}`, wrong);
});

// ---- R5: it plays by itself ----
// That it does, stands still when it must, and ends alike by waiting, pressing and skipping: plays-from-above-check.mjs, T5 and T6.
// The page's one timer is the final screen's hold.
// The check's own clock in place of the page's timers.
function clockOf(at) {
	const waiting = new Map();
	let now = 0, last = 0;
	const clock = {
		pass(ms) {
			const end = now + ms;
			for (;;) {
				const due = [...waiting].filter(([, one]) => one.at <= end).sort(([, a], [, b]) => a.at - b.at)[0];
				if (!due) break;
				waiting.delete(due[0]);
				now = due[1].at;
				due[1].act();
			}
			now = end;
		} };
	at.look("(set, clear) => { setTimeout = set; clearTimeout = clear; }")((act, ms) => {
		waiting.set(++last, { act, at: now + ms });
		return last;
	}, (id) => waiting.delete(id));
	return clock;
}
// ---- P6, R14, and the day board ----
// The page's own Update button on the open page `at`, with a newer version waiting. `opened` is every address it has gone to.
async function updateButton(at) {
	const part = (name) => readText(`${FOLDER}/page/main/${name}.js`), opened = [], page = at.look("globalThis");
	page.fetch = async () => ({ ok: true, json: async () => ({ version: 999 }) });
	at.look("location").replace = (address) => opened.push(String(address));
	at.look("location").protocol = "https:";
	page.window = {};
	page.setInterval = () => 0;
	const updates = page.updates = at.look(`${part("version")}\n${part("update-button")}\nupdates`);
	updates.watch();
	await new Promise((done) => setTimeout(done, 0));   // its answer comes as a promise
	return { opened, tap() { at.find("update").onclick({ detail: 1 }); return updates.open; } };
}
const updateRow = await (async () => {
	const wrong = [], REACH = { "before the first line": () => {}, "between his at-bats": (at) => at.boxDo("step"), "picking a pitch": (at) => { at.boxDo("skip"); at.boxDo("step"); at.throwPitch(); },
		"after a pitch": (at) => { at.boxDo("skip"); at.boxDo("step"); at.throwPitch({ balls: 1, result: { text: "Ball" } }); }, "the final screen": (at) => playOnPage(at, 1, 0, { move: "skip" }) };
	for (const [when, reach] of Object.entries(REACH)) {
		const at = openScreens(), button = await updateButton(at);
		at.enter(1);
		reach(at);
		const before = text(at.state), says = button.tap();
		holds(wrong, when, [button.opened, says, at.look("menu.open"), text(at.state) === before], [[], true, false, true]);
		at.look("toMenu")();
		button.tap();
		holds(wrong, `${when}, then the menu`, button.opened.map((address) => new URL(address).searchParams.get("v")), ["999"]);
	}
	return verdict(true, `${Object.keys(REACH).length} moments of a game`, wrong);
})().catch((error) => [false, `${error.name}: ${error.message}`]);
row("P6 the Update button never starts in a full game, at any moment of it: it says to finish first, and it starts from the menu", () => updateRow);
row("P6 the space bar on the final screen changes nothing, and Play again starts the day", () => {
	const at = openScreens(), clock = clockOf(at), wrong = [];
	for (const { day } of DAYS) {
		playOnPage(at, day, day, { move: "skip" });
		clock.pass(1000);
		const { state } = at, { innerHTML } = at.box;
		at.look("advance")();
		if (at.state !== state || at.box.innerHTML !== innerHTML) {
			wrong.push(`day ${day}: the space bar leaves ${plain(at.box.innerHTML).slice(0, 60)}`);
			continue;
		}
		at.boxDo("again");
		holds(wrong, `day ${day}, played again`, [at.state.day, at.state.log.length, at.waits], [day, 0, "scripted"]);
	}
	return verdict(true, `${DAYS.length} days`, wrong);
});
row("P6b a tap meant for the next play does not start the day over: 100 and 590 ms after the final screen replaces the plays a press does nothing, 610 ms after it does", () => {
	const wrong = [], met = { "Skip play": 0, Skip: 0, waiting: 0, "his own at-bat": 0 };
	const LAST = { "Skip play": (at) => at.boxDo("step"), Skip: (at) => at.boxDo("skip"), waiting: (at) => at.boxWait() };
	for (const [way, go] of Object.entries(LAST)) for (const { day } of DAYS) {
		const at = openScreens(), clock = clockOf(at);
		let n = 0, scripted = false;
		at.enter(day);
		while (at.waits !== "over") {
			scripted = at.waits === "scripted";
			if (scripted) go(at); else batOnPage(at, day + n++);
		}
		const { state } = at;
		if (scripted) {
			met[way] += 1;
			let now = 0;
			const passTo = (ms) => { clock.pass(ms - now); now = ms; };
			const taken = [100, 590].flatMap((ms) => ["again", "days"].map((what) => [ms, what])).find(([ms, what]) => {
				passTo(ms);
				at.boxDo(what);
				return at.state !== state || at.look("menu.open");
			});
			if (taken) {
				wrong.push(`day ${day}, ${way}: "${taken[1]}" at ${taken[0]} ms is taken`);
				continue;
			}
			passTo(610);
		} else met["his own at-bat"] += 1;
		at.boxDo("again");
		holds(wrong, `day ${day}, ${scripted ? `${way}, "again" at 610 ms` : "his at-bat ended it, at once"}`, [at.state.day, at.state.log.length, at.waits], [day, 0, "scripted"]);
	}
	return verdict(met["Skip play"] > 0 && met.Skip > 0 && met.waiting > 0, Object.entries(met).map(([what, n]) => `${what} ${n}`).join(", "), wrong);
});
row("R14 after an undecided play the scouting panel says so, until the next pitch is thrown", () => {
	const at = openScreens(), wrong = [], SAID = "Play not decided. Same count, new pitch.", card = () => plain(at.deck.innerHTML.split('<div class="card">')[1] ?? "");
	const undecided = () => {
		at.throwPitch();
		at.game.play = { ruling: "error" };
		at.look("finishPitch")();
		if (!card().startsWith(`${SAID}With a home run: `)) wrong.push(`after the play: ${card()}`);
	};
	const upOn = (day) => { at.enter(day); at.boxDo("skip"); at.boxDo("step"); };
	upOn(4);
	const before = card();
	undecided();
	at.throwPitch({ balls: 1, result: { text: "Ball" } });
	if (plain(at.deck.innerHTML).includes(SAID)) wrong.push("still said in the next pitch's review");
	at.deckDo("step");
	holds(wrong, "after the next pitch", card(), before);
	undecided();
	upOn(6);
	if (!card().startsWith("Your 1st at-bat · ")) wrong.push(`another day: ${card()}`);
	return verdict(before.startsWith("Your 1st at-bat · "), "2 plays given up on", wrong);
});
row("G3 T17 the day board: all seven days, each with its newest result, and his line, day score and clutch points as the final screen had them", () => {
	const at = openScreens(), wrong = [], results = {}, yours = {}, seen = { Won: 0, Lost: 0, clutch: 0, "no clutch": 0 };
	const list = (what) => {
		if (!at.look("menu.open")) at.look("toMenu")();
		holds(wrong, what, daysOn(at), DAYS.map(({ day }) => `Day ${day}${results[day] ? ` ${results[day]}` : ""}`));
		for (const { day } of DAYS) {
			pressButton(at.find("day-tabs"), { day: String(day) });
			holds(wrong, `${what}, his own part of day ${day}`, boardOf(at).his, yours[day] ?? "You bat 9th for the Herons");
		}
	};
	list("before any game");
	for (const first of [0, 4]) for (const { day } of DAYS) {
		playOnPage(at, day, first, { move: "skip" });
		const { runs } = at.state.game, how = runs[HOME] > runs[AWAY] ? "Won" : "Lost";
		seen[how] += 1;
		results[day] = `${how} ${runs.join("–")}`;
		const [, hits, points, clutch] = plain(at.box.innerHTML.replace(/<\/(h2|strong|small|span)>/g, "|")).match(/Your day\|([^|]*)\|.*?Day score\|(\d+)\| \/ 100\|(\+\d+ clutch)?/);
		yours[day] = `${hits} Day score ${points} / 100${clutch ? ` ${clutch}` : ""}`;
		seen[clutch ? "clutch" : "no clutch"] += 1;
		list(`after day ${day}`);
	}
	return verdict(Object.values(seen).every((n) => n > 0), Object.entries(seen).map(([way, n]) => `${way} ${n}`).join(", "), wrong);
});

// ---- G18: what it never says ----
const NEVER = ["of 162", "lineup", "friend", "average", "season", "record"], neverSaid = (told) => NEVER.filter((word) => told.toLowerCase().includes(word));
row(`G18 the full game never says ${NEVER.map((word) => `"${word}"`).join(", ")}`, () => {
	const wrong = [];
	let texts = 0;
	// The words of the plays from above, asked for every at-bat of the same games. What they have to be is plays-from-above-check.mjs's T8.
	for (const { log } of games) log.forEach((entry, i) => {
		if (entry.runs) GameWords.runSign(entry);
		GameWords.sinceHis(log.slice(0, i));
		GameWords.sidesCard(entry.before, !i);
	});
	for (const [name, all] of Object.entries(said)) {
		if (!all.length) wrong.push(`${name} was never asked`);
		for (const told of new Set(all.map((one) => text(one)))) {
			texts += 1;
			const found = neverSaid(told);
			if (found.length) wrong.push(`${name} says ${found}: ${told}`);
		}
	}
	return verdict(texts > 0, `${texts} different texts of ${Object.keys(said).length} parts of GameWords`, wrong);
});

// The at-bat's panel is Practice's too, and one sentence of its own has the word: it is about the ball.
const WATCH_THE_BALL = "Watch it out of his hand";
const screens = { texts: new Set(), buttons: new Set() };
row(`G18 no screen of the full game says ${NEVER.map((word) => `"${word}"`).join(", ")}`, () => {
	const wrong = [], { texts, buttons } = screens;
	const at = openScreens(({ box, deck, find }) => {
		for (const part of [box, deck, ...["day-tabs", "day-detail", "game-score", "game-over-field", "play-sign", "play-card"].map((id) => find(id))]) {
			texts.add(plain(part.innerHTML));
			for (const { textContent } of part.querySelectorAll("button")) buttons.add(textContent.replace(/\s+/g, " "));
		}
		texts.add(find("game-score").getAttribute("aria-label") ?? "");
		texts.add(find("play-told").textContent);
	});
	// Waited through once, for the words and the signs that come while a play goes on.
	for (const { day } of DAYS) for (const first of STARTS) playOnPage(at, day, first, { move: first === STARTS[0] ? "wait" : "step" });
	for (const told of texts) {
		const found = neverSaid(told);
		if (found.length) wrong.push(`${found}: ${told.slice(0, 160)}`);
	}
	return verdict(texts.size > 0, `${texts.size} different texts`, wrong);
});
row('G1 no button or text of the same screens says "Watch"', () => {
	const wrong = [], { texts, buttons } = screens;
	for (const told of texts) if (/watch/i.test(told.replace(WATCH_THE_BALL, ""))) wrong.push(told.slice(0, 160));
	for (const name of buttons) if (/watch/i.test(name)) wrong.push(`a button says ${name}`);
	return verdict(texts.size > 0 && buttons.has("Skip to my at-bat") && buttons.has("Play again"), `${texts.size} different texts, ${buttons.size} different buttons`, wrong);
});

console.log(failures.length ? `FULL GAME WORDS: FAIL ${failures.length} of ${passed() + failures.length}` : `FULL GAME WORDS: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

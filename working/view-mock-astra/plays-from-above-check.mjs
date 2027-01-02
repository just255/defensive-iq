// node plays-from-above-check.mjs [page]: the full game's plays from above without a browser: their words (page/blocks/game-words.js), the next play
// looked at before it counts (page/main/full-game.js), and the screen that shows them (page/main/plays-from-above.js). What is drawn is
// plays-from-above-spec.mjs's. The full game's rows are also run on wrong versions, which it must refuse. The first word of a row is its case's id.
import assert from "node:assert/strict";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { boxMove, boxWait, drawingParts, openPage, phone, playDay, playStep, pressButton, strikeOut, toHisCard } from "./stand-in-page.mjs";
import { argPage, checker, loadPage } from "./tl-blocks.mjs";
import { brokenBlock, withPage } from "./wrong-versions.mjs";
import { pagePieces } from "./build-page.mjs";

const PAGE = argPage(), { row, passed, failures } = checker(), text = JSON.stringify;
const FOLDER = PAGE instanceof URL ? dirname(fileURLToPath(PAGE)) : dirname(PAGE);
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "leaderboard-rivals", "lineup", "game-rules", "game-endings", "game-days", "game-script", "game-words"];
const RIVAL = 0, HIS_TEAM = 1, HIM = 8, MATE = 3;

// ---- T8: the words ----
// The at-bat of `side` that brings the men `home` in, from the score `from`. `over`: it ends the game. `spare`: men who cross the plate too late to count.
function scores(side, from, home, { over = false, spare = [] } = {}) {
	const to = from.map((runs, i) => runs + (i === side ? home.length : 0));
	return { side, slot: MATE, runs: home.length, before: { runs: from }, after: { runs: to, over }, play: { scored: [...home, ...spare] } };
}
const at = (side, slot, runs) => ({ side, slot, runs }), HIS_OWN = at(HIS_TEAM, HIM, 2);
const SIGNS = [
	["the rival takes the lead", scores(RIVAL, [1, 1], [1, 2]), ["Lanterns score 2", "Lanterns lead", "3–1", false]],
	["the rival ties", scores(RIVAL, [1, 2], [1]), ["Lanterns score 1", "Tie game", "2–2", false]],
	["the rival adds", scores(RIVAL, [3, 1], [1]), ["Lanterns lead", "Lanterns score 1", "4–1", false]],
	["the rival comes nearer", scores(RIVAL, [0, 3], [1]), ["Herons lead", "Lanterns score 1", "3–1", false]],
	["his team takes the lead", scores(HIS_TEAM, [3, 1], [1, 2, 3]), ["Herons score 3", "Herons lead", "4–3", true]],
	["his team ties", scores(HIS_TEAM, [2, 1], [1]), ["Herons score 1", "Tie game", "2–2", true]],
	["his team adds", scores(HIS_TEAM, [1, 2], [1, 2]), ["Herons lead", "Herons score 2", "4–1", true]],
	["he scores alone, and it leads", scores(HIS_TEAM, [0, 0], [HIM]), ["You score", "Herons lead", "1–0", true]],
	["he scores alone, and it adds", scores(HIS_TEAM, [0, 1], [HIM]), ["Herons lead", "You score", "2–0", true]],
	["he and 1 more", scores(HIS_TEAM, [5, 1], [HIM, 1]), ["Lanterns lead", "You and 1 more score", "5–3", true]],
	["he and 2 more", scores(HIS_TEAM, [2, 1], [HIM, 1, 2]), ["You and 2 more score", "Herons lead", "4–2", true]],
	["the rival's 9th man", scores(RIVAL, [0, 0], [HIM]), ["Lanterns score 1", "Lanterns lead", "1–0", false]],
	["a walk-off", scores(HIS_TEAM, [4, 4], [1], { over: true }), ["Herons score 1", "Herons win", "5–4", true]],
	["a walk-off by him", scores(HIS_TEAM, [4, 4], [HIM], { over: true }), ["You score", "Herons win", "5–4", true]],
	["he is home too late to count", scores(HIS_TEAM, [4, 4], [1], { over: true, spare: [HIM] }), ["Herons score 1", "Herons win", "5–4", true]],
];
const SINCE = [
	["before his first at-bat", [at(RIVAL, 1, 2), at(HIS_TEAM, 1, 0)], "So far: Lanterns 2, Herons 0"],
	["no runs before his first at-bat", [at(RIVAL, 1, 0)], "No runs so far"],
	["both teams since", [at(RIVAL, 1, 4), HIS_OWN, at(HIS_TEAM, 1, 3), at(RIVAL, HIM, 1), at(RIVAL, 1, 1)], "Since your last at-bat: Lanterns +2, Herons +3"],
	["one team since", [HIS_OWN, at(HIS_TEAM, 1, 1)], "Since your last at-bat: Lanterns +0, Herons +1"],
	["no runs since", [at(RIVAL, 1, 4), HIS_OWN, at(RIVAL, 1, 0)], "No runs since your last at-bat"],
];
const CARDS = [
	["the first sides card", [{ inning: 1, half: RIVAL }, true], { inning: "Top of the 1st", why: "", large: "Lanterns bat" }],
	["a later one, his team bats", [{ inning: 4, half: HIS_TEAM }, false], { inning: "Bottom of the 4th", why: "3 outs · Sides change", large: "Your team bats" }],
	["a later one, the rival bats", [{ inning: 5, half: RIVAL }, false], { inning: "Top of the 5th", why: "3 outs · Sides change", large: "Lanterns bat" }],
];
function wrongWords({ GameWords }) {
	const seen = [
		...SIGNS.map(([what, entry, want]) => { const { small, large, score, good } = GameWords.runSign(entry); return [what, [small, large, score, good], want]; }),
		...SINCE.map(([what, log, want]) => [what, GameWords.sinceHis(log), want]),
		...CARDS.map(([what, asked, want]) => [what, GameWords.sidesCard(...asked), want]),
	];
	return seen.filter(([, got, want]) => text(got) !== text(want)).map(([what, got, want]) => `${what}: ${text(got)}, not ${text(want)}`);
}
// [ok, detail] of a row: nothing `wrong`, and each of `caught`, [name, what a wrong version got wrong], has something.
const held = (tried, wrong, caught) => [tried > 0 && !wrong.length && caught.every(([, found]) => found.length), [`${tried} tried, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`,
	...caught.map(([what, found]) => found.length ? `caught "${what}": ${found.length} wrong, first ${found[0]}` : `MISSED "${what}"`)].join("; ")];
row("T8 the run sign, the line of the runs since his last at-bat and the sides card, word for word", () => {
	const wrong = (...edits) => wrongWords(brokenBlock(BLOCKS, PAGE, "game-words", edits));
	return held(SIGNS.length + SINCE.length + CARDS.length, wrongWords(loadPage(BLOCKS, PAGE)), [
		["the mock's 'You are down' and 'You are up'", wrong(["{ down: `${nameOf(AWAY)} lead`, up: `${nameOf(HOME)} lead` }", '{ down: "You are down", up: "You are up" }'])],
		["his own at-bat's runs are in the line", wrong(["log.slice(last + 1)", "log.slice(Math.max(0, last))"])],
	]);
});

// ---- The page, with day 1 on ----
const DAYS = [1, 2, 3, 4, 5, 6, 7];
// A page of `folder` between his at-bats of day `day`, from its start.
function openDay(folder, day = 1) {
	const storage = phone(), room = openPage(folder, "?mode=slow&seed=plays", storage);
	if (!room.look("menu").open) room.look("toMenu")();
	playDay(room, day);
	return { room, storage, box: room.find("full-game"), full: room.look("fullGame"), kept: () => text(storage.texts), kind: () => playStep(room) };
}
const waits = ({ room, full }) => room.look("GameScript").waits(full.state);

// Every scripted play of the day looked at by ahead(), and a board of it put on the field, before it counts.
function lookAhead(folder) {
	const at = openDay(folder), { room, box, full } = at, { PlayTimeline, PlayMoment, COUNT_PARK } = Object.fromEntries(["PlayTimeline", "PlayMoment", "COUNT_PARK"].map((name) => [name, room.look(name)]));
	const wrong = [];
	let tried = 0;
	while (waits(at) !== "over") {
		if (waits(at) === "his") {
			room.look("playsFromAbove").skip();
			room.pass(1000);
			pressButton(box, { do: "step" });
			strikeOut(room);
			if (waits(at) !== "over") pressButton(room.find("deck"), { do: "step" });
			continue;
		}
		const { state } = full, was = [text(state), at.kept()], entry = full.ahead(), play = PlayTimeline.make(entry, COUNT_PARK), board = PlayMoment.boardAt(play, play.dur);
		full.load(board);
		const { outs, bases } = room.game, say = (what) => wrong.push(`play ${tried} (${entry.words}): ${what}`);
		tried += 1;
		if (full.state !== state || text(state) !== was[0]) say("the state changed");
		if (at.kept() !== was[1]) say("the saved text changed");
		if (text([outs, bases]) !== text([board.outs, board.bases])) say("the board is not on the field");
		if (wrong.length) break;   // a wrong version may never come to the end
		full.forward();
		if (text(full.state.log.at(-1)) !== text(entry)) say("another play counted than ahead() gave");
	}
	return { tried, wrong };
}
row("U3 ahead() and load(board) change neither the state nor what is saved, at every play of day 1", () => {
	const { tried, wrong } = lookAhead(FOLDER), broken = (old, now) => withPage(FOLDER, "page/main/full-game.js", old, now, (folder) => lookAhead(folder).wrong);
	return held(tried, wrong, [
		["ahead() that saves", broken("ahead: () => GameScript.next(state).log.at(-1),", "ahead() { reach(GameScript.next(state)); return state.log.at(-1); },")],
		["load(board) that writes the state", broken("const { outs, bases } = board, {", "state = { ...state, game: { ...state.game, ...board } };\n      const { outs, bases } = board, {")],
	]);
});

// ---- What the page shows, read from its own elements ----
const words = (html) => html.replace(/<svg[^>]*aria-label="(\w+)".*?<\/svg>/g, "$1").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const rowsIn = (html) => [...html.matchAll(/<p[^>]*>(.*?)<\/p>/g)].map(([, one]) => words(one));
const scoreOn = ({ room }) => [...room.find("game-score").innerHTML.matchAll(/<strong[^>]*>(\d+)<\/strong>/g)].map(([, runs]) => Number(runs));
const saidOn = ({ room }) => words(room.find("play-sign").innerHTML).split(" · ")[0];
function firstOn({ room }) {
	const plays = room.look("playsFromAbove"), list = room.find("play-list");
	list.hidden = true;
	plays.list();
	const first = list.hidden ? "" : rowsIn(list.innerHTML)[0];
	if (!list.hidden) {
		plays.press();
		room.pass(1, 1);   // The first frame after closing Plays advances the clock by zero.
	}
	return first;
}
function seenOn(at, readList = true) {
	const { room } = at, first = readList ? firstOn(at) : "";
	return { runs: scoreOn(at), outs: room.game.outs, bases: [...room.game.bases], words: saidOn(at), first, sign: /\d+–\d+$/.test(words(room.find("play-sign").innerHTML)) };
}
const nameOf = ({ room }, { side, slot }) => room.look("GameDays").TEAMS[side].men[slot].name.match(/\S+$/)[0];
const TH = ["", "1st", "2nd", "3rd", ...Array.from({ length: 20 }, (_, i) => `${i + 4}th`)], OUTS = 3, NOBODY = [-1, -1, -1];
// The row the list has to have for `entry` with `runs` home. His own result is there in short: up to its first comma, dash or bracket.
function rowOf(at, entry, runs = entry.runs) {
	const { before, scores } = entry, shown = at.room.look("GameWords").playWords(entry), did = scores ? shown.split(/,| — | \(/)[0] : shown;
	return `${before.half === HIS_TEAM ? "Bottom" : "Top"} ${TH[before.inning]} ${nameOf(at, entry)} ${did}${runs && !(scores && /\d[ -]runs?\b/.test(did)) ? ` · ${runs} run${runs > 1 ? "s" : ""}` : ""}`;
}

// ---- His card when he reached base ----
// [what, his play on the field from the bases empty and `out` out, the runs it brought, the end of the card's large line].
const REACHED = [
	["a walk", { outs: 0, bases: [HIM, -1, -1] }, 0, "You’re on first"],
	["a single, a man on third", { outs: 0, bases: [HIM, -1, MATE] }, 0, "You’re on first"],
	["a double", { outs: 0, bases: [-1, HIM, -1] }, 0, "You’re on second"],
	["a triple", { outs: 0, bases: [-1, -1, HIM] }, 0, "You’re on third"],
	["another man out on his play", { outs: 1, bases: [HIM, -1, -1] }, 0, "You’re on first"],
	["another man out on his play, the third out", { outs: 1, bases: [HIM, -1, -1], out: 2 }, 0, "No change"],
	["an out", { outs: 1, bases: [-1, -1, -1] }, 0, "No change"],
	["an out, a man on second", { outs: 1, bases: [-1, MATE, -1] }, 0, "No change"],
	["a double that brings a run", { outs: 0, bases: [-1, HIM, -1] }, 1, "Up 3–1"],
];
function wrongCards(folder) {
	const { look } = openPage(folder, "?mode=slow&seed=plays"), playCards = look("playCards"), fullGame = look("fullGame"), wrong = [];
	fullGame.set(1);
	for (const [what, { outs, bases, out = 0 }, runs, want] of REACHED) {
		const before = { inning: 4, half: HIS_TEAM, outs: out, bases: [-1, -1, -1], runs: [1, 2] }, play = { outs, bases, scored: Array(runs).fill(MATE), homer: false };
		fullGame.state.log.splice(0, Infinity, { side: HIS_TEAM, slot: HIM, before, play, runs, words: "Any", after: { ...before, runs: [1, 2 + runs] }, scores: [50] });
		const seen = words(playCards.card("his").match(/<h2>(.*?)<\/h2>/)[1]), line = runs ? `Up 2–1 → ${want}` : `Up 2–1. ${want}`;
		if (seen !== line) wrong.push(`${what}: "${seen}", not "${line}"`);
	}
	return wrong;
}
row("his card names the base he stands on when no run came, also with another man put out; an out, or the end of the half, changes nothing", () => {
	const broken = (file, old, now) => withPage(FOLDER, file, old, now, wrongCards);
	return held(REACHED.length, wrongCards(FOLDER), [
		["the old words", broken("page/main/play-cards.js", "${on || change}", "${change}")],
		["a base after the third out", broken("index.html", "base < 0 || before.outs + play.outs >= TL.Regulation.OUTS_PER_HALF", "base < 0")],
	]);
});

// ---- Through a day ----
// His at-bat, from "You're up" or a card before it to what comes after it: three strikes, all taken.
function hisAtBat(at) {
	boxMove(at.room, "step");
	strikeOut(at.room);
	pressButton(at.room.find("deck"), { do: "step" });
}
// To the end of the day, `go` at every scripted at-bat. Stops when `go` gives false.
function toTheEnd(at, go) {
	for (let turns = 0; waits(at) !== "over"; turns++) {
		if (turns > 3000) throw new Error(`the day does not end: ${at.kind()}`);
		if (waits(at) === "his") hisAtBat(at);
		else if (go(at) === false) return;
	}
}
const step = ({ room }) => pressButton(room.find("full-game"), { do: "step" });
// Past the cards to the start of the next play: it is shown, at its 0 ms. Gives whether a press brought it: then the clock's first frame is its 0.
function toPlay(at) {
	let cards = 0;
	if (!at.room.view.isOpen) at.room.pass(10, 10);   // the first frame brings the first step
	for (; at.kind() !== "play"; cards++) {
		if (cards > 5) throw new Error(`no play comes: ${at.kind()}`);
		at.room.pass(420);
		step(at);
	}
	return cards > 0;
}
// The play on the screen, and `to(t)`, which lets the clock run on to exactly that moment of it, or to its end. The clock's first frame after a press is its 0.
function playOf({ room }) {
	const { play } = room.view.moment, left = (t) => t - room.view.moment.t;
	return { play, entry: play.entry, to(t) {
		while (room.framesAsked && room.view.moment.play === play && left(t) > 1e-6) {
			const ms = Math.min(50, left(t));
			room.pass(ms, ms);
		}
	} };
}
const shownEntry = ({ room }) => room.view.moment?.play?.entry ?? null;

// ---- T4: nothing is told early ----
// The board and the words of `entry` once `events` have happened, by this check's own count of them, and whether its run sign is up: `signed`.
function wanted(at, entry, events, signed) {
	const { before } = entry, runs = [...before.runs], count = (kind) => events.filter(({ what }) => what === kind).length, { log } = at.full.state;
	let bases = [...before.bases];
	for (const { what, base, slot } of events) {
		if (what === "leave") bases[base - 1] = -1;
		if (what === "reach") bases[base - 1] = slot;
	}
	const outs = before.outs + count("out"), told = count("call") > 0, home = count("run");
	if (outs === OUTS) bases = NOBODY;
	runs[entry.side] += home;
	return { runs, outs, bases, words: told ? at.room.look("GameWords").playWords(entry) : "", first: told ? rowOf(at, entry, home) : log.length ? rowOf(at, log.at(-1)) : "", sign: signed };
}
const NEAR = .01;   // ms before and after an event
function nothingEarly(folder, days = DAYS) {
	const wrong = [], met = { plays: 0, events: 0, "+N": 0, "third outs": 0, signs: 0, "signs after the last run": 0 };
	for (const day of days) {
		const at = openDay(folder, day);
		toTheEnd(at, () => {
			toPlay(at);
			const { play, entry, to } = playOf(at), say = (what) => wrong.push(`day ${day}, ${at.full.state.log.length} (${entry.words}): ${what}`);
			// The sign's moment is the timeline's own, `play.sign`: C32 of play-timeline-check.mjs says when that is.
			const signed = (t) => play.sign !== null && t >= play.sign, runs = play.events.filter(({ what }) => what === "run");
			const holds = (when, events, t) => { const seen = text(seenOn(at)), want = text(wanted(at, entry, events, signed(t))); if (seen !== want) say(`${when}: ${seen}, not ${want}`); };
			met.plays += 1; met["+N"] += entry.runs > 1; met["third outs"] += entry.before.outs + entry.play.outs === OUTS;
			if (entry.before.runs[entry.side] + entry.runs !== entry.after.runs[entry.side]) say("the runs do not add up");
			holds("at its start", [], 0);
			met.signs += play.sign !== null; met["signs after the last run"] += play.sign > runs.at(-1)?.t;
			for (const time of [...new Set([...play.events.map(({ t }) => t), ...(play.sign === null ? [] : [play.sign])])].sort((a, b) => a - b)) {
				met.events += play.events.some(({ t }) => t === time);
				to(time - NEAR);
				holds(`before ${time}`, play.events.filter(({ t }) => t < time), time - NEAR);
				to(time + NEAR);
				holds(`after ${time}`, play.events.filter(({ t }) => t <= time), time + NEAR);
			}
			step(at);
			return !wrong.length;   // a wrong version is known by its first
		});
		if (wrong.length) break;
	}
	return { met, wrong };
}
row("T4 every play of all seven days: just before each event, and the sign's moment, the score, outs, bases, list, words and sign do not show it, just after they do, and the list's runs grow with each +N", () => {
	const { met, wrong } = nothingEarly(FOLDER), broken = (old, now) => withPage(FOLDER, "page/main/plays-from-above.js", old, now, (folder) => nothingEarly(folder).wrong);
	const [ok, told] = held(met.plays, wrong, [
		["the score is painted from the state after", broken("return { inning, half, runs: score, outs, bases, since: step?.since ?? score };", "return { inning, half, runs: step?.play ? step.play.entry.after.runs : score, outs, bases, since: step?.since ?? score };")],
		["the row has all its runs at once", broken("{ ...step.play.entry, runs: home }", "{ ...step.play.entry }")],
		["the sign comes with the last run, over a throw still on its way", broken("play && play.sign !== null && at() >= play.sign", "all && entry.runs")],
	]);
	return [ok && Object.values(met).every((n) => n > 0), `${Object.entries(met).map(([what, n]) => `${what} ${n}`).join(", ")}; ${told}`];
});

// ---- T5: holds, presses and pauses, on one clock ----
const READ_MS = 1000, READ_THIRD_MS = 1300, RUN_MS = 1420, AFTER_MS = 300, STILL_MS = 1600, CARD_MS = 2300, SIDES_MS = 1900, LATE_SIDES_MS = 1200, LATE = 4;
// How long each result stays, from what is seen on the page to the next step: its words stand for their time, a run on the board for its sign's, and
// nothing changes on the board in the last moment. A single and a run stay longer, for the men and the ball still on their way; an out, a strikeout and
// a third out have to be met at exactly their time too.
function readTimes(folder) {
	const wrong = [], exact = { "an out": 0, "a strikeout": 0, "a third out": 0 }, longer = { "a single": 0, "a rival run": 0 };
	for (const day of [1, 2, 3]) {
		const at = openDay(folder, day), { full } = at, marks = () => text([saidOn(at), scoreOn(at), at.room.game.outs]);
		toTheEnd(at, () => {
			toPlay(at);
			const { play, entry, to } = playOf(at), third = entry.before.outs + entry.play.outs === OUTS, must = third ? READ_THIRD_MS : READ_MS, { length } = full.state.log;
			let until = 0, was = marks();
			const runs = () => text(scoreOn(at));
			for (const { t } of play.events) {
				const [words, score] = [saidOn(at), runs()];
				to(t + NEAR);
				if (marks() !== was) until = Math.max(until, t + AFTER_MS);
				if (saidOn(at) !== words && saidOn(at)) until = Math.max(until, t + must);
				if (runs() !== score) until = Math.max(until, t + RUN_MS);
				was = marks();
			}
			longer["a rival run"] += entry.runs > 0 && entry.side === RIVAL; longer["a single"] += entry.words.startsWith("Single");
			to(until - 1);
			if (full.state.log.length !== length) wrong.push(`day ${day}, ${length} (${entry.words}): gone before ${until} ms`);
			else {
				to(until + NEAR);
				const kind = third ? "a third out" : entry.words.startsWith("Strikeout") ? "a strikeout" : entry.play.outs ? "an out" : null;
				if (full.state.log.length === length) step(at);
				else if (kind) exact[kind] += 1;
			}
			return wrong.length < 3;
		});
	}
	for (const [kind, n] of Object.entries({ ...exact, ...longer })) if (!n) wrong.push(`${kind} never seen at its time`);
	return { tried: Object.values({ ...exact, ...longer }).reduce((sum, n) => sum + n, 0), wrong };
}

// A click on the page: the document's own handler has it first, and may keep it.
function click({ room }, reach) {
	let kept = false;
	room.onDocument("click", { stopPropagation() { kept = true; } });
	if (!kept) reach();
}
const picture = ({ room }) => room.find("plays-from-above");
const WAYS = { "the button": (at) => click(at, () => step(at)), "the picture": (at) => click(at, () => picture(at).fire("click")), "the space bar": ({ room }) => room.look("advance")() };
// A new page of day 1 at a step of `kind`, at its 0 ms. "late sides" is the sides card from the 4th inning on. All but the opening card have an at-bat before them.
function atStep(folder, kind) {
	const at = openDay(folder), { room, full } = at;
	const there = () => at.kind() === kind.replace("late ", "") && (kind === "opening" || full.state.log.length > 0) && (kind !== "late sides" || full.state.game.inning >= LATE);
	room.pass(10, 10);
	for (let n = 0; !there(); n++) {
		if (n > 400) throw new Error(`no "${kind}" comes`);
		if (at.kind() === "up") {
			hisAtBat(at);
			room.pass(10, 10);
		} else {
			room.pass(420);
			step(at);
		}
	}
	return at;
}
// Runs the step that has just begun on to its moment `ms`. After a press the clock's first frame is its 0. "You're up" stands still after its hold.
function runTo({ room, kind }, ms) {
	if (room.view.moment.t !== 0) throw new Error("the step has begun");
	for (let frames = 0; room.view.moment.t < ms; frames++) {
		if (!room.framesAsked && kind() === "up") return;
		if (frames > ms) throw new Error("the clock stands still");
		const by = Math.min(10, ms - room.view.moment.t);
		room.pass(by, by);
	}
}
const placeOf = ({ box, full, kind }) => text([box.hidden ? "his at-bat" : kind(), full.state.log.length]);
function presses(folder) {
	const wrong = [];
	let tried = 0;
	const holds = (what, seen, want) => { tried += 1; if (seen !== want) wrong.push(`${what}: ${seen}, not ${want}`); };
	for (const kind of ["play", "opening", "his", "sides", "up"]) for (const [way, press] of Object.entries(WAYS)) for (const ms of [390, 410]) {
		const at = atStep(folder, kind), before = placeOf(at), { length } = at.full.state.log, what = `${kind}, ${way} at ${ms} ms`;
		runTo(at, ms);
		press(at);
		if (ms === 390 || kind === "up" && way === "the picture") holds(what, placeOf(at), before);
		else if (kind === "up") holds(what, placeOf(at), text(["his at-bat", length]));
		else if (kind !== "play") holds(what, placeOf(at) !== before && at.full.state.log.length === length, true);
		else {
			holds(what, at.full.state.log.length, length + 1);
			// The second of two quick taps finds a step that has just begun.
			const next = placeOf(at);
			at.room.pass(60);
			press(at);
			holds(`two quick taps by ${way}`, placeOf(at), next);
		}
	}
	const at = atStep(folder, "play");
	boxMove(at.room, "skip");
	holds("Skip to my at-bat at 0 ms", text([at.kind(), waits(at)]), text(["up", "his"]));
	return { tried, wrong };
}
// How long each card stays, by itself.
function cardTimes(folder) {
	const wrong = [], TIMES = { opening: CARD_MS, his: CARD_MS, sides: SIDES_MS, "late sides": LATE_SIDES_MS };
	for (const [kind, ms] of Object.entries(TIMES)) {
		const at = atStep(folder, kind), before = at.kind();
		runTo(at, ms - 1);
		if (at.kind() !== before) wrong.push(`${kind}: gone before ${ms} ms`);
		at.room.pass(1, 1);
		if (at.kind() === before) wrong.push(`${kind}: still there at ${ms} ms`);
	}
	return { tried: Object.keys(TIMES).length, wrong };
}
// Everything that could move, as text.
const stands = (at) => { const { play, step, ...moment } = at.room.view.moment; return text([moment, seenOn(at, false), placeOf(at)]); };
function pauses(folder) {
	const wrong = [], lift = ({ room }) => room.release();
	const STOPS = {
		Settings: [({ room }) => room.press("open-settings"), ({ room }) => room.press("settings-done")],
		"a hidden page": [({ room }) => room.hide(true), ({ room }) => room.hide(false)],
		"a finger on the picture": [(at) => picture(at).fire("pointerdown"), lift],
		"a finger on the buttons": [({ box }) => box.fire("pointerdown"), lift],
		"a press turned into a scroll": [(at) => picture(at).fire("pointerdown"), ({ room }) => room.release("pointercancel")],
	};
	for (const [way, press] of Object.entries(WAYS)) STOPS[`the list, closed by ${way}`] = [(at) => click(at, () => boxMove(at.room, "list")), press];
	for (const [what, [stop, go]] of Object.entries(STOPS)) {
		const at = atStep(folder, "play"), { room } = at, say = (told) => wrong.push(`${what}: ${told}`), list = room.find("play-list"), listed = what.startsWith("the list");
		runTo(at, 900);
		const before = stands(at), { t } = room.view.moment;
		stop(at);
		if (listed && (list.hidden || !rowsIn(list.innerHTML).length)) say("it does not open");
		room.pass(8000);
		if (stands(at) !== before) say(`it moved to ${stands(at).slice(0, 120)}`);
		if (room.framesAsked) say("a frame is asked for");
		go(at);
		if (listed && !list.hidden) say("it does not close");
		if (stands(at) !== before) say("the way back did more than that");
		room.pass(10, 10);
		if (room.view.moment.t !== t) say(`it goes on from ${room.view.moment.t} ms, not ${t}`);
		room.pass(10, 10);
		if (room.view.moment.t !== t + 10) say(`10 ms later it is at ${room.view.moment.t}, not ${t + 10}`);
	}
	return { tried: Object.keys(STOPS).length, wrong };
}
// With reduced motion a play is one still picture with everything told. The setting holds from the next play on.
function stillPlays(folder) {
	const wrong = [], at = atStep(folder, "play"), { room, full } = at;
	let tried = 0;
	runTo(at, 500);
	room.calm = true;
	room.pass(100);
	if (room.view.moment.still || room.view.moment.t !== 600) wrong.push("the setting changes the play it is made in");
	step(at);
	room.pass(1, 1);
	toTheEnd(at, () => {
		if (toPlay(at)) room.pass(1, 1);
		const entry = shownEntry(at), { length } = full.state.log, say = (what) => wrong.push(`${length} (${entry.words}): ${what}`), third = entry.before.outs + entry.play.outs === OUTS;
		const want = { runs: entry.after.runs, outs: entry.before.outs + entry.play.outs, bases: third ? NOBODY : entry.play.bases, words: room.look("GameWords").playWords(entry), first: rowOf(at, entry), sign: entry.runs > 0 };
		tried += 1;
		if (!room.view.moment.still || text(seenOn(at)) !== text(want)) say(`at its start ${text(seenOn(at))}, not ${text(want)}`);
		const still = stands(at), pass = (ms) => { for (let left = ms; left > 0; left -= 41) room.pass(Math.min(41, left), Math.min(41, left)); };
		pass(STILL_MS - 1);
		if (stands(at) !== still) say(`it changed before ${STILL_MS} ms`);
		pass(1);
		if (full.state.log.length !== length + 1) say(`it does not end at ${STILL_MS} ms`);
		return !wrong.length;
	});
	return { tried, wrong };
}
row("C6 (T5) how long a result and a card stay, when a press counts, what stops the clock, and reduced motion", () => {
	const PARTS = { "results' times": readTimes, presses, "cards' times": cardTimes, pauses, "still plays": stillPlays }, IN = "page/main/";
	const seen = Object.entries(PARTS).map(([what, part]) => [what, part(FOLDER)]), broken = (file, old, now, part) => withPage(FOLDER, file, old, now, (folder) => part(folder).wrong);
	const [ok, told] = held(seen.reduce((sum, [, { tried }]) => sum + tried, 0), seen.flatMap(([, { wrong }]) => wrong), [
		["the mock's 420 ms", broken("index.html", "READING = 1000, READING_THIRD = 1300", "READING = 420, READING_THIRD = 420", readTimes)],
		["no hold", broken(`${IN}plays-from-above.js`, "const HOLD_MS = 400;", "const HOLD_MS = 0;", presses)],
		["a clock that never stands still", broken(`${IN}play-clock.js`, "reasons.add(reason);", "", pauses)],
	]);
	return [ok && seen.every(([, { tried }]) => tried > 0), `${seen.map(([what, { tried }]) => `${what} ${tried}`).join(", ")}; ${told}`];
});

// One frame that comes seconds after the last one. A browser runs none while the page is hidden, so none runs here either: the first comes when it is back.
const SLOW_MS = 5000, MOST_MS = 60;
function slowFrame(folder) {
	const wrong = [], GAPS = { "a phone that hangs": () => {}, "a hidden page with no frame": ({ room }) => { room.hide(true); room.hide(false); } };
	for (const [what, gap] of Object.entries(GAPS)) {
		const at = atStep(folder, "play"), { room } = at, before = placeOf(at);
		runTo(at, 900);
		const { t } = room.view.moment;
		gap(at);
		room.pass(SLOW_MS, SLOW_MS);
		const by = room.view.moment.t - t;
		if (placeOf(at) !== before) wrong.push(`${what}: one frame after ${SLOW_MS} ms ends the play`);
		else if (!(by > 0 && by <= MOST_MS)) wrong.push(`${what}: one frame after ${SLOW_MS} ms moves the play on by ${by} ms`);
	}
	return { tried: Object.keys(GAPS).length, wrong };
}
row("T5 one frame that comes seconds late, on a slow phone or after a hidden page, moves the play on by 60 ms at most", () => {
	const { tried, wrong } = slowFrame(FOLDER);
	return held(tried, wrong, [["no limit on a slow frame", withPage(FOLDER, "page/main/play-clock.js", "Math.min(LONGEST_MS, now - last)", "now - last", (folder) => slowFrame(folder).wrong)]]);
});

// ---- T6: three ways through a day, one result ----
const GOES = { waiting: ({ room }) => boxWait(room), "Skip play": ({ room }) => boxMove(room, "step"), "Skip to my at-bat": ({ room }) => boxMove(room, "skip") };
function threeWays(folder, days = DAYS) {
	const wrong = [];
	let tried = 0, most = 0;
	for (const day of days) {
		const ends = Object.entries(GOES).map(([way, go]) => {
			const at = openDay(folder, day), { room } = at, { pass } = room, say = (what) => wrong.push(`day ${day}, ${way}: ${what}`), stops = [];
			room.pass = (...given) => { pass(...given); most = Math.max(most, room.framesAsked); };
			// Left in the middle of a play first: nothing runs on in the menu.
			toPlay(at);
			room.pass(600);
			room.look("toMenu")();
			if (room.framesAsked) say("a frame is asked for in the menu");
			playDay(room, day);
			toTheEnd(at, () => {
				go(at);
				if (waits(at) !== "his") return;
				stops.push(text(at.full.state));
				toHisCard(room);
				room.pass(1500);
				if (at.kind() !== "up" || room.framesAsked) say(`"You're up" is ${at.kind()}, with ${room.framesAsked} frames asked for`);
			});
			room.pass(1000);
			if (room.framesAsked) say("a frame is asked for at the end");
			if (room.errors.length + room.warnings.length) say([...room.errors, ...room.warnings][0]);
			tried += 1;
			return [way, text([stops, at.full.state, at.box.innerHTML, at.kept()])];
		});
		for (const [way, end] of ends) if (end !== ends[0][1]) wrong.push(`day ${day}: ${way} ends otherwise than waiting`);
		if (wrong.length) break;
	}
	if (most !== 1) wrong.push(`${most} frames asked for at once`);
	return { tried, wrong };
}
row("C6 (T6) all seven days by waiting, by Skip play and by Skip to my at-bat: the same game at each at-bat of his, the same final screen and saved text, one frame asked for at most, and none in the menu, at \"You're up\", at the end or when the script runs out", () => {
	const { tried, wrong } = threeWays(FOLDER), out = openDay(FOLDER, 2), { room } = out;
	room.look("toMenu")();
	room.look("GameDays").DAYS[2].home.length = 0;
	playDay(room, 3);
	for (let n = 0; n < 100 && out.kind() !== "stuck"; n++) boxWait(room);
	room.pass(1000);
	if (out.kind() !== "stuck" || room.framesAsked || room.errors.length !== 1) wrong.push(`the script ran out: ${out.kind()}, ${room.framesAsked} frames, ${room.errors.length} errors`);
	return held(tried, wrong, [["the clock runs on in the menu", withPage(FOLDER, "page/main/plays-from-above.js", "    playClock.stop();\n", "", (folder) => threeWays(folder, [1]).wrong)]]);
});

// ---- T7: leaving and coming back ----
// The ways to leave the page `at` and come back to day `day`. After a refresh `at` is the new page.
const LEAVES = {
	"the logo": (at, day) => { at.room.look("toMenu")(); playDay(at.room, day); },
	Back: (at, day) => { at.room.look("history").back(); playDay(at.room, day); },
	"a refresh": (at) => { const room = at.room.refresh(); Object.assign(at, { room, box: room.find("full-game"), full: room.look("fullGame"), kind: () => playStep(room) }); },
};
// When he leaves a play: before the bat meets the ball, while a man runs, and with everything told.
const WHENS = { "in the pitch": () => 500, "in mid-run": ({ runners, contact }) => (runners[0]?.keys[0].t ?? contact) + 200, "on its sign": ({ sign, events }) => (sign ?? events.at(-1).t) + 300 };
function leaving(folder) {
	const wrong = [], met = { "with a card": 0, "with no card": 0, "the last play": 0, "on a run's sign": 0 };
	const ways = Object.entries(LEAVES).flatMap(([way, leave]) => Object.entries(WHENS).map(([when, timeOf]) => ({ way, leave, when, timeOf })));
	let tried = 0;
	for (const day of [1, 2]) {
		const unbroken = openDay(FOLDER, day);   // the right page's, for a wrong version too
		toTheEnd(unbroken, () => boxMove(unbroken.room, "step"));
		const { log } = unbroken.full.state, end = text([unbroken.full.state, unbroken.kept()]);
		const at = openDay(folder, day);
		toTheEnd(at, () => {
			const { length } = at.full.state.log, last = length === log.length - 1, kept = at.kept();
			at.room.pass(10, 10);
			const card = at.kind();
			for (const { way, leave, when, timeOf } of last ? ways : [ways[tried % ways.length]]) {
				const say = (what) => wrong.push(`day ${day}, ${length}, ${way} ${when}: ${what}`);
				toPlay(at);
				const { play, entry, to } = playOf(at);
				tried += 1; met["the last play"] += last; met[card === "play" ? "with no card" : "with a card"] += 1; met["on a run's sign"] += when === "on its sign" && entry.runs > 0;
				to(timeOf(play));
				if (shownEntry(at) !== entry) say("the play is over before he leaves");
				leave(at, day);
				if (at.full.state?.log.length !== length || at.kept() !== kept) say(`${at.full.state?.log.length} at-bats count, not ${length}, or the save has changed`);
				at.room.pass(10, 10);
				if (at.kind() !== card) say(`he comes back to "${at.kind()}", not "${card}"`);
				if (wrong.length) return false;
				toPlay(at);
				if (text(shownEntry(at)) !== text(entry) || at.room.view.moment.t !== 0) say("another play than the one he left, or not from its start");
			}
			// Pressed away it counts once, and the next step is another.
			const was = shownEntry(at);
			at.room.pass(420);
			step(at);
			if (at.full.state.log.length !== length + 1) wrong.push(`day ${day}, ${length}: pressed away, ${at.full.state.log.length - length} at-bats count`);
			else if (waits(at) !== "over" && shownEntry(at) === was) wrong.push(`day ${day}, ${length}: pressed away and counted, it is still there`);
			return !wrong.length;
		});
		if (wrong.length) return { tried, wrong };
		if (text([at.full.state, at.kept()]) !== end) wrong.push(`day ${day} ends otherwise than unbroken`);
	}
	for (const [what, n] of Object.entries(met)) if (!n) wrong.push(`never ${what}`);
	return { tried, wrong };
}
// Another tab moves the game on while this one is at a moment of a play.
function otherTab(folder) {
	const wrong = [];
	for (const [when, timeOf] of Object.entries(WHENS)) {
		const at = openDay(folder), { room, full, storage } = at, say = (what) => wrong.push(`another tab, ${when}: ${what}`);
		for (let n = 0; n < 4; n++) boxMove(room, "step");
		toPlay(at);
		const { play, to } = playOf(at), other = openPage(folder, "?mode=slow&seed=plays", storage);
		to(timeOf(play));
		if (!other.look("menu").open) other.look("toMenu")();
		playDay(other, 1);
		for (let n = 0; n < 2; n++) boxMove(other, "step");
		const newer = text(other.look("fullGame").state), kept = at.kept();
		room.pass(6000);
		if (full.on || !room.look("menu").open || room.framesAsked) say("this one is not back in the menu");
		if (at.kept() !== kept) say("it wrote over the newer game");
		playDay(room, 1);
		if (text(full.state) !== newer) say("he does not go on with the newer game");
		toPlay(at);
		if (text(shownEntry(at)) !== text(full.ahead()) || room.view.moment.t !== 0) say("not the play that comes next, from its start");
	}
	return { tried: Object.keys(WHENS).length, wrong };
}
row("T7 left in the pitch, in mid-run, on the sign and in the last play of a day, by the logo, Back and a refresh, or moved on by another tab: the same play again from its start, its card first when it had one, and nothing lost or counted twice", () => {
	const parts = [leaving(FOLDER), otherTab(FOLDER)], broken = (old, now) => withPage(FOLDER, "page/main/plays-from-above.js", old, now, (folder) => leaving(folder).wrong);
	return held(parts.reduce((sum, { tried }) => sum + tried, 0), parts.flatMap(({ wrong }) => wrong), [
		["it counts as it begins", broken("next.dur = still ? STILL_MS : next.play.dur;", "next.dur = still ? STILL_MS : next.play.dur;\n      fullGame.forward();")],
		["a press counts it, and the clock again", broken("    end();\n    goOn();", "    if (step.play) fullGame.forward();\n    else end();\n    goOn();")],
	]);
});

// ---- T8: which side is his ----
const TEAM_LINE = { [RIVAL]: "Top", [HIS_TEAM]: "Bottom" };
// Day 1: the line at each step that follows an at-bat, at the start and the end of each play, and at each "You're up".
function teamLine(folder) {
	const wrong = [], met = { [RIVAL]: 0, [HIS_TEAM]: 0 }, at = openDay(folder), { room, full } = at;
	const holds = (side, when) => {
		const board = room.find("play-board").innerHTML, seen = board.includes("Your team") && board.match(/aria-label="(Top|Bottom)/)?.[1];
		met[side] += 1;
		if (seen !== TEAM_LINE[side]) wrong.push(`${full.state.log.length}, ${when}: "${seen}", not "${TEAM_LINE[side]}"`);
	};
	toTheEnd(at, () => {
		room.pass(10, 10);
		holds(full.state.game.half, at.kind());
		toPlay(at);
		const { play, entry, to } = playOf(at);
		holds(entry.side, `${entry.words} at its start`);
		to(play.dur - 1);
		holds(entry.side, `${entry.words} at its end`);
		step(at);
		if (waits(at) === "his") {
			toHisCard(room);
			holds(HIS_TEAM, at.kind());
		}
		return !wrong.length;
	});
	if (!wrong.length) for (const [side, n] of Object.entries(met)) if (!n) wrong.push(`never "${TEAM_LINE[side]}"`);
	return { tried: met[RIVAL] + met[HIS_TEAM], wrong };
}
row('T8 the board marks his team and shows the half in every inning of day 1', () => {
	const { tried, wrong } = teamLine(FOLDER);
	return held(tried, wrong, [["the two lines swapped", withPage(FOLDER, "page/main/scorebug.js", "GameWords.moment(s)", "GameWords.moment({ ...s, half: 1 - s.half })", (folder) => teamLine(folder).wrong)]]);
});

// ---- U4: the whole list ----
function wholeList(folder) {
	const wrong = [];
	let tried = 0;
	for (const day of DAYS) {
		const at = openDay(folder, day), { room, full } = at, list = room.find("play-list");
		toTheEnd(at, () => {
			boxMove(room, "step");
			if (waits(at) === "over") return true;
			boxMove(room, "list");
			const seen = rowsIn(list.innerHTML), { log } = full.state;
			tried += 1;
			if (list.hidden || text(seen) !== text(log.map((entry) => rowOf(at, entry)).reverse())) wrong.push(`day ${day}, after ${log.length}: ${seen.length} rows, the first ${seen[0]}`);
			WAYS["the picture"](at);
			return !wrong.length;
		});
		if (wrong.length) break;
	}
	return { tried, wrong };
}
row("U4 the opened list has every at-bat of the game so far, the newest first, after every play of all seven days", () => {
	const { tried, wrong } = wholeList(FOLDER);
	return held(tried, wrong, [["11 rows", withPage(FOLDER, "page/main/game-so-far.js", "</h2>${lines(rows)}`", "</h2>${lines(rows.slice(-11))}`", (folder) => wholeList(folder).wrong)]]);
});

// ---- The list before the first result ----
function emptyList(folder) {
	const wrong = [], at = openDay(folder), { room, box, full } = at, met = { line: 0, rows: 0 };
	const say = (what) => wrong.push(`${full.state.log.length} at-bats, ${at.kind()}: ${what}`);
	const look = () => {
		const told = full.state.log.length > 0 || saidOn(at) !== "";
		const button = [...box.querySelectorAll("button")].find(b => b.dataset.do === "list");
		met[told ? "rows" : "line"] += 1;
		if (button?.disabled !== !told) say(`told ${told}, disabled ${button?.disabled}`);
	};
	look();
	while (full.state.log.length < 2 && !wrong.length) {
		room.pass(50);
		look();
	}
	return { tried: met.line && met.rows, wrong };
}
row("Plays stays disabled until the first result", () => {
	const { tried, wrong } = emptyList(FOLDER);
	return held(tried, wrong, [
		["an empty button", withPage(FOLDER, "page/main/scorebug.js", "!any || held", "held", (folder) => emptyList(folder).wrong)],
		["the line stays", withPage(FOLDER, "page/main/scorebug.js", "!any || held", "true", (folder) => emptyList(folder).wrong)],
	]);
});

// ---- U5: what a screen reader hears ----
function heard(folder) {
	const wrong = [];
	let tried = 0;
	for (const day of DAYS) for (const [way, go] of Object.entries(GOES)) {
		const at = openDay(folder, day), { room, full } = at, told = [], where = `day ${day}, ${way}`;
		// Each line as it is written, with the at-bats that count then and the score on the board.
		Object.defineProperty(room.find("play-told"), "textContent", { get: () => told.at(-1)?.line ?? "", set(line) { told.push({ line, after: full.state.log.length, runs: scoreOn(at) }); } });
		toTheEnd(at, () => {
			go(at);
			room.look("updateUI")();
			return told.length < 500;
		});
		const said = told.filter(({ line }) => !line.startsWith("You’re up. ")), mates = full.state.log.map((entry, i) => ({ entry, i })).filter(({ entry }) => !entry.scores);
		const lineOf = (entry) => `${nameOf(at, entry)}: ${entry.words}${entry.runs ? `. Lanterns ${entry.after.runs[0]}, Herons ${entry.after.runs[1]}` : ""}`;
		tried += said.length;
		if (way === "Skip to my at-bat") {
			if (said.length) wrong.push(`${where}: "${said[0].line}" is told`);
			continue;
		}
		if (said.length !== mates.length) wrong.push(`${where}: ${said.length} lines for ${mates.length} at-bats`);
		// By waiting its last run is on the board first. At a skip it comes with the press, before the board.
		const bad = mates.find(({ entry, i }, n) => said[n]?.line !== lineOf(entry) || said[n].after !== i || way === "waiting" && text(said[n].runs) !== text(entry.after.runs));
		if (bad) wrong.push(`${where}, ${bad.i}: not "${lineOf(bad.entry)}" once, at its time`);
		if (wrong.length) return { tried, wrong };
	}
	return { tried, wrong };
}
row("U5 a screen reader hears each result once, not before its last run, and at a press that skips it; painting again tells nothing again", () => {
	const { tried, wrong } = heard(FOLDER);
	return held(tried, wrong, [["told at each paint", withPage(FOLDER, "page/main/play-told.js", "if (entry === last) return;", "", (folder) => heard(folder).wrong)]]);
});

// ---- C3 and C30: a play that cannot be drawn ----
// The blocks as they are, but no joints for any strikeout: what Acts.of does with a play it cannot read.
const NO_ACTS = ["const legs = play.ball.map((leg) => ({ ...leg })), ballAt", "if (play.entry?.words.startsWith(\"Strikeout\")) throw new Error(\"no joints\");\n    const legs = play.ball.map((leg) => ({ ...leg })), ballAt"];
// Day 1 with every at-bat of the script skipped, on the page of `folder`: the game's state at its end, the strikeouts of the script and what was said.
function skipped(folder) {
	const at = openDay(folder), { room, full } = at;
	let shown = 0;
	toTheEnd(at, () => {
		boxMove(room, "step");
		shown += at.kind() === "play" && Boolean(shownEntry(at)?.words.startsWith("Strikeout"));
	});
	const struck = full.state.log.filter(({ side, slot, words }) => words.startsWith("Strikeout") && !(side === HIS_TEAM && slot === HIM)).length;
	return { end: text([full.state, at.kept()]), struck, shown, said: [...room.errors, ...room.warnings] };
}
function passedOver(folder, right) {
	try {
		const { end, struck, shown, said } = skipped(folder), wrong = [];
		if (end !== right.end) wrong.push("the game ends otherwise than with every play drawn");
		if (shown) wrong.push(`${shown} strikeouts shown`);
		if (said.length !== struck || !said.every((line) => line.startsWith("A play is not shown: day 1"))) wrong.push(`${said.length} complaints for ${struck} strikeouts, first ${said[0]}`);
		return { tried: struck, wrong };
	} catch (error) {
		return { tried: 0, wrong: [`the game stops: ${error.message}`] };
	}
}
row("C3 a play that cannot be drawn counts, with one warning, and the next step comes: a whole day with no strikeout that can be drawn ends as with every play drawn", () => {
	const right = skipped(FOLDER), unready = (folder) => withPage(folder, "page/main/play-runner.js", "    playView.ready(play);\n", "", (one) =>
		withPage(one, "page/main/plays-from-above.js", "      next.dur = still ?", "      playView.ready(next.play);\n      next.dur = still ?", (two) => passedOver(two, right).wrong));
	const { tried, wrong } = withPage(FOLDER, "index.html", ...NO_ACTS, (folder) => passedOver(folder, right));
	if (right.said.length) wrong.push(`with every play drawn: ${right.said[0]}`);
	return held(tried, wrong, [["the joints are made outside the try", withPage(FOLDER, "index.html", ...NO_ACTS, unready)]]);
});

// The game with the page's own playView behind it, on a canvas of stand-ins: the box changes its size in a play, then nothing can be made for the
// next size, then the scene with no play cannot be made either. The day still ends.
function resized(folder) {
	const wrong = [], at = openDay(folder), { room, full } = at, say = (what) => wrong.push(what);
	let clock = 0, tried = 0;
	const real = drawingParts(room, { given: { performance: { now: () => (clock += 1) } } }), { PlayLabels, PlayTimeline } = room.page, { of } = PlayLabels, { standing } = PlayTimeline;
	const asked = new Set(), broken = new Set();
	PlayLabels.of = (play, how) => {
		asked.add(how.width);
		if (broken.has(how.width)) throw new Error(`no labels ${how.width} wide`);
		return of(play, how);
	};
	Object.assign(room.view, { ready: real.view.ready, viewOf: real.view.viewOf, draw(moment) { room.view.moment = moment; real.view.draw(moment); } });
	const wide = () => real.painted.at(-1)?.width, run = (ms) => { for (let left = ms; left > 0; left -= 40) room.pass(40, 40); };
	const holds = (what, right) => { tried += 1; if (!right) say(`${what}: ${wide()} wide, ${room.warnings.length} warnings, ${room.warnings.at(-1)}`); };
	try {
		toPlay(at);
		run(600);
		holds("the first play", wide() === 385 && asked.has(385) && !room.warnings.length);
		real.resize(334, 300);
		run(200);
		holds("another size in the play", wide() === 334 && asked.has(334) && !room.warnings.length);
		broken.add(320);
		const { length } = full.state.log;
		real.resize(320, 290);
		run(400);
		holds("a size nothing can be made for", wide() === 320 && room.warnings.length === 1 && room.warnings[0].startsWith("The play from above is not drawn: no labels"));
		for (let n = 0; n < 2000 && full.state.log.length === length; n++) room.pass(40, 40);
		// The plays after it cannot be made ready for that size either: each counts, unshown, and the step they end at is warned of once.
		const after = room.warnings.slice(1), undrawn = after.filter((line) => line.startsWith("The play from above is not drawn"));
		holds("that play goes on to its end and counts", full.state.log.length > length && undrawn.length <= 1 && after.length - undrawn.length === full.state.log.length - length - 1);
		broken.clear();
		PlayTimeline.standing = () => { throw new Error("nobody stands"); };
		toTheEnd(at, () => {
			room.pass(420);
			step(at);
		});
		room.pass(1000);
		holds("the day ends, with no play to stand in either", waits(at) === "over" && room.warnings.some((line) => line.endsWith("nobody stands")));
	} catch (error) {
		say(`the game stops: ${error.message}`);
	} finally {
		PlayLabels.of = of;
		PlayTimeline.standing = standing;
	}
	return { tried, wrong };
}
row("C30 another size in a play makes the view and the labels again; an error there, or in the scene with no play, is warned of and the game goes on", () => {
	const { tried, wrong } = resized(FOLDER), broken = (old, now) => withPage(FOLDER, "page/main/play-view.js", old, now, (folder) => resized(folder).wrong);
	return held(tried, wrong, [
		["an error of drawing is let through", broken("  function paint(moment) {\n", "  function paint(moment) {\n    return compose(moment);\n")],
		["the labels stay those of the first size", broken("const box = () => ({ toImage: parkFromAbove.toImage, width, height, room });", "const box = () => ({ toImage: parkFromAbove.toImage, width: 385, height: 395, room });")],
	]);
});

row("landing ring follows height until the catch, only for a fly in the park", () => {
	const { marks } = drawingParts(openPage(FOLDER)), strokes = [];
	let path;
	const g = { beginPath() {}, ellipse(...args) { path = args.slice(0, 4); }, stroke() { strokes.push([...path, this.strokeStyle]); }, fill() {} };
	const lens = { place: ([x, y]) => ({ x, y }), meter: () => 2, flat: () => .5 };
	function draw(kind, h, result = "fly out", flying = true) {
		const live = { kind, to: [10, 20] }, play = { ball: [live], entry: { play: { kind: result } } };
		const air = marks.air({ live, play, flying }, [{ at: () => ({ ground: { x: 1, y: 2 }, h }) }], lens);
		if (air) marks.shadow(g, air);
	}
	draw("fly", 0);
	draw("fly", 25);
	draw("fly", 2, "fly out", false);
	draw("fly", 20, "homer");
	draw("ground", 0);
	draw("throw", 2);
	return [text(strokes) === text([[10, 20, 1.8, .9, "#ffffff"], [10, 20, 10, 5, "#ffffff"]]), text(strokes)];
});

// Use the page's own turf uniforms, camera and take(), with only the scene and drawing surface standing in.
function fieldTurf(room) {
	const ground = pagePieces(FOLDER).find(({ file }) => file === "page/main/ground.js").text;
	return vm.runInNewContext(ground.slice(ground.indexOf("const turf ="), ground.indexOf("const ground =")) + "\nturf", {
		THREE: room.page.THREE, COUNT_PARK: room.look("COUNT_PARK"), tile: null, turfTile: null, fieldLight: { uniforms: {} }, LIGHT_TEXT: "",
	});
}
row("Home plate and boxes grow only during take(), even on a drawing error or lost graphics memory", () => {
	const room = openPage(FOLDER), turf = fieldTurf(room), { plateExtra, boxExtra } = turf.uniforms;
	const sizes = () => [plateExtra.value, boxExtra.value], normal = () => assert.deepEqual(sizes(), [0, 0]);
	const body = { visible: true }, drawn = [], restored = [];
	let lost = false, fail = false, take;
	const renderer = { getContext: () => ({ isContextLost: () => lost }), render() {
		drawn.push(sizes());
		if (fail) throw Error("drawing stopped");
	} };
	drawingParts(room, { park(real) { take = real.take; return { ...real, take() {} }; }, given: {
		turf, renderer, canvas: { width: 1600, height: 1200, addEventListener() {} }, scene: {}, render: () => restored.push(sizes()),
		zone: body, baseball: body, landingRing: body, delivery: { body }, hitter: { body }, fielders: [], runners: [], parkPeople: { body }, batterShadow() {},
	} });
	normal();
	take(385, 395);
	normal();
	const pieces = drawn.length;
	fail = true;
	assert.throws(() => take(385, 395), /drawing stopped/);
	normal();
	lost = true;
	take(385, 395);
	normal();
	assert.deepEqual(restored, [[0, 0], [0, 0]]);
	assert.equal(drawn.length, pieces + 1);
	for (const pair of drawn) assert.deepEqual(pair, [1.5, .75]);
	return [pieces > 0 && room.warnings.length === 1 && room.warnings[0].includes("graphics memory"), text({ pieces, restored, warnings: room.warnings })];
});

row("Plate and boxes stay apart with the chalk still .028 m on either side of the line", () => {
	const room = openPage(FOLDER), { ENLARGED, BOX_SCALE } = room.page.PlayPlaces;
	const shader = fieldTurf(room).fragmentShader.replace(/\s/g, "");
	// Measure the edges from the turf's distance functions, including the inside half of the chalk.
	const [, half] = shader.match(/plateX=x\/\(1\.\+plateExtra\).*?plate=max\(max\(plateX-(\.\d+),plateZ\)/);
	const [, center, width, chalk] = shader.match(/box=abs\(vec2\(x-(\.\d+)\*scale,z\+\.10795\)\)-vec2\((\.\d+),\.9144\)\*scale;floatboxes=abs\(max\(box.x,box.y\)\)-(\.\d+);/);
	const plate = half * ENLARGED, inside = (center - width) * BOX_SCALE, outside = (+center + +width) * BOX_SCALE;
	assert.ok(shader.includes("chalked(col,u,dotM,specks,1.+boxExtra)"));
	return [plate.toFixed(2) === "0.54" && inside.toFixed(2) === "0.64" && outside.toFixed(2) === "2.78" && +chalk === .028 && inside - chalk > plate,
		text({ plate, inside, outside, chalk: +chalk })];
});

row("Swing Away shows three empty bags before the chart on the final", () => {
	const room = openPage(FOLDER), { view, figure, marks, painted } = drawingParts(room), { man } = figure, fielders = new Set();
	const saved = { date: "2027-01-01", length: 3, status: "finished", runsByInning: [0, 0, 0], hits: 0, homers: 0 };
	let labels = 0;
	const order = [], { bags } = marks;
	marks.bags = (g, lens, bases) => { order.push([...bases]); bags(g, lens, bases); };
	figure.man = (g, player) => {
		if (!player.runs && player.alpha > 0) fielders.add(player.who);
		man(g, player);
	};
	marks.labels = () => { labels++; };
	room.view.draw = moment => view.draw(moment.chart ? { ...moment, chart(...args) { order.push("chart"); moment.chart(...args); } } : moment);
	room.look("swingScreen").result(saved, { [saved.date]: { [saved.length]: saved } });
	return [painted.length === 1 && text(order) === text([[-1, -1, -1], "chart"]) && !fielders.size && !labels && !room.warnings.length, text({ parks: painted.length, order, fielders: [...fielders], labels, warnings: room.warnings })];
});

// ---- The two corners ----
const batBox = room => room.find("play-batter"), armBox = room => room.find("play-pitcher");
const line = box => box.querySelector(".arm > span"), stats = room => batBox(room).querySelector(".corner-stats");
const empty = room => assert.equal(batBox(room).innerHTML + armBox(room).innerHTML, "");
function sides(room, right) {
	assert.equal(room.find("plays-from-above").classList.contains("bat-right"), right);
	assert.equal(words(batBox(room).innerHTML).match(/AT BAT/g)?.length, 1);
	assert(!armBox(room).innerHTML.includes("AT BAT"));
}
const skipTo = (at, count) => {
	while (at.full.state.log.length < count) boxMove(at.room, "step");
	toPlay(at);
};
const callAt = play => play.events.find(event => event.what === "call").t;
row("the batter and pitcher count the play at the call, also after a skip or a refresh", () => {
	const at = openDay(FOLDER, 3), { room } = at;
	room.pass(10, 10);
	assert.equal(at.kind(), "opening");
	empty(room);
	room.pass(420);
	step(at);
	assert.equal(at.kind(), "sides");
	empty(room);
	skipTo(at, 1);
	sides(room, false);
	const tully = line(armBox(room)), ocampo = line(batBox(room)), walk = playOf(at);
	assert.equal(words(armBox(room).innerHTML), "LHP Tully");
	assert.equal(words(batBox(room).innerHTML), "SS Ocampo AT BAT");
	walk.to(callAt(walk.play) + NEAR);
	assert.equal(line(batBox(room)), ocampo);
	assert(ocampo.classList.contains("good"));
	skipTo(at, 14);
	const sato = playOf(at), k = callAt(sato.play);
	assert.equal(words(batBox(room).innerHTML), "2B Sato AT BAT");
	sato.to(k - NEAR);
	const arm = line(armBox(room));
	assert.equal(arm.textContent, "0 K today");
	sato.to(k + NEAR);
	assert.equal(line(armBox(room)), arm);
	assert.equal(arm.textContent, "1 K today");
	assert.equal(line(batBox(room)).textContent, "0-2 today");
	assert.notEqual(arm, tully);   // a change of sides between the two
	skipTo(at, 16);
	sides(room, true);
	const holloway = line(armBox(room));
	boxMove(room, "step");
	assert.equal(line(armBox(room)), holloway);
	for (const [i, when] of [-NEAR, NEAR, NEAR].entries()) {
		if (i) {
			LEAVES["a refresh"](at);
			toPlay(at);
		}
		const { room } = at, { play, to } = playOf(at), call = callAt(play), panel = stats(room);
		sides(room, true);
		assert.match(batBox(room).innerHTML, /Pruitt/);
		assert.equal(words(armBox(room).innerHTML), "RHP 48 Holloway 4-seam avg 99");
		to(call - NEAR);
		assert.equal(words(panel.innerHTML), "0-0 Today");
		to(call + when);
		assert.equal(stats(room), panel);
		assert.equal(words(panel.innerHTML), when > 0 ? "1-1 Today" : "0-0 Today");
		assert.equal(panel.innerHTML.includes("numbers good"), when > 0);
		assert(call + when < play.events.find(event => event.what === "run").t);
	}
	boxMove(at.room, "step");
	assert.equal(at.kind(), "up");
	sides(at.room, true);
	assert.equal(words(batBox(at.room).innerHTML), "SS You AT BAT");
	assert.equal(line(batBox(at.room)).textContent, "0-0 today");
	hisAtBat(at);
	at.room.pass(10, 10);
	assert.equal(at.kind(), "his");
	empty(at.room);
	return [true, "Ocampo, Sato and Pruitt before Vargas scores"];
});

row("T5 replay field names dodge only the panels showing on this frame", () => {
	const at = openDay(FOLDER, 3), { room } = at, runner = room.look("playRunner"), width = 741, height = 411, top = 328;
	skipTo(at, 5);
	const { play } = playOf(at), second = play.runners.find(man => man.from === 2);
	room.page.innerWidth = width;
	room.find("play-board").getBoundingClientRect = () => ({ left: 12, top, width: width - 24, height: 72 });
	room.find("swing-batter").getBoundingClientRect = () => ({ left: 16, width: 76 });
	let fit, bottom;
	room.view.open = (_, measure) => { fit = measure(height); };
	runner.open({});
	const { marks, canvas, park } = drawingParts(room, { width, height });
	const how = { width, height, room: fit, toImage: park.toImage, measure: marks.measure(canvas.context), names: { day: 3 } };
	Object.defineProperty(canvas.context, "roundRect", { value: (x, y, w, h) => { bottom = y + h; } });
	function labelAt(x, corners) {
		const names = { corners, holder: () => "C", fielders: { C: { text: "C", px: 12, width: 10 } } };
		const man = { at: { x, y: top }, size: 20, team: 0, who: "C", alpha: 1 };
		marks.labels(canvas.context, [man], names, 0, null, width, height);
		return bottom;
	}
	const step = runner.step("play", 1000);
	function draw(pitcherCard, told) {
		runner.draw(step, {}, { batterCard: true, pitcherCard, told });
		const names = room.page.PlayLabels.of(play, how);
		return { side: names.side(second.slot, 3500), bottom: [40, 120, width - 40].map(x => labelAt(x, names.corners)) };
	}
	const phases = [draw(true, false), draw(false, false), draw(false, true)];
	assert.deepEqual(phases.map(p => p.side), ["right", "upper left", "upper left"]);
	assert.deepEqual(draw(true, false), phases[0]);
	const [before, during, after] = phases.map(p => p.bottom);
	assert(before[0] === during[0] && during[0] === after[0] && during[0] < top - 100);
	for (const i of [1, 2]) {
		assert(during[i] > before[i] && during[i] > after[i], text({ before, during, after }));
	}
	return [true, "runner from second changes sides and the holder uses the space the panels leave"];
});

// Keep the boxes and the words the real canvas is asked to draw, with the frame measured as on the phone.
row("field names clear the tab, both pieces and the scoreboard in either half", () => {
	for (const [width, height, top, face] of [[360, 640, 503, 68], [411, 741, 604, 76], [741, 411, 328, 76]]) {
		const at = openDay(FOLDER, 3), { room } = at, open = room.view.open;
		let measure;
		room.view.open = function(names, fit) { measure = fit; open.call(this, names, fit); };
		room.page.innerWidth = width;
		room.find("play-board").getBoundingClientRect = () => ({ left: 12, top, width: width - 24, height: height === 411 ? 72 : 120 });
		batBox(room).getBoundingClientRect = () => ({ left: room.find("plays-from-above").classList.contains("bat-right") ? width - 16 - face : 16, width: face });
		const { view, canvas } = drawingParts(room, { width, height }), names = new Map();
		let box;
		Object.defineProperties(canvas.context, {
			roundRect: { value: (x, y, w, h) => { box = [x, y, w, h]; } },
			fillText: { value: label => names.set(label.split(" ").at(-1), box) },
		});
		for (const [index, name, time] of [[2, "Ocampo", width === 360 && 7100], [5, "Brisco", width === 741 && 4800], [11, "Pruitt"], [17, "Vargas"]]) {
			skipTo(at, index);
			const { play, to } = playOf(at), batter = nameOf(at, play.entry), home = play.entry.side === HIS_TEAM;
			sides(room, home);
			const fit = measure(height), pieces = fit.corners(play.entry);
			view.open(null, () => fit);
			// Try a tag directly over each piece, even when the men are well up the field.
			const above = x => top - room.page.PlayLabels.inside({ x, y: top, w: 20, h: 16 }, width, height, pieces).y - 16;
			assert(above(home ? width - 60 : 40) >= (home ? face * 7 / 5 : 72) + 19);
			assert.equal(above(home ? 40 : width - 60), 74);
			if (home) assert(above(width - face - 50) >= 76);
			for (const t of time ? [500, play.contact + 100, time] : [index === 11 ? callAt(play) + NEAR : 500]) {
				to(t);
				assert(Math.abs(room.view.moment.t - t) < NEAR);
				names.clear();
				view.draw(room.view.moment);
				assert(!names.has(batter) && !names.has(home ? "Holloway" : "Tully"), text([...names]));
				assert(names.has(name), `${width} at ${t}: ${text([...names])}`);
				for (const [x, y, w, h] of names.values()) {
					assert(pieces.every(p => x + w <= p.x || x >= p.x + p.w || y + h <= p.y), text([name, t, x, y, w, h]));
				}
				// Haverty's walk: the crown starts at 566 upright. Sideways the catcher stands over the buttons.
				const [, y, , h] = names.get(name);
				assert(y + h <= (index === 11 && width === 411 ? 566 : top));
			}
		}
	}
	return [true, "Ocampo, Brisco, Pruitt and Vargas at 360, 411 and 741 wide"];
});

row("his saved name fits the panel, the list and trot cover both corners and leaving clears them", () => {
	const css = pagePieces(FOLDER).find(part => part.file === "page/styles/play-screen.css").text;
	assert.match(css, /#plays-from-above:has\(#play-list:not\(\[hidden\]\)\) \.play-corner, \[data-trot\] \.play-corner \{ visibility: hidden;/);
	for (const name of ["<Ace>", "W".repeat(12)]) {
		const { room, kind } = openDay(FOLDER, 3), box = batBox(room), query = box.querySelector.bind(box);
		room.page.innerWidth = 360;
		room.page.dayPortrait = { reset() {} };
		room.look("dayBoard").dressed(name);
		// Give the stand-in the width of the band and a wide letter.
		box.querySelector = selector => {
			const part = query(selector);
			if (selector === ".arm b") {
				part.clientWidth = 98;
				part.querySelector("span").offsetWidth = name.length * 15;
			}
			return part;
		};
		room.pass(10, 10);
		boxMove(room, "skip");
		room.pass(1000);
		assert.equal(kind(), "up");
		sides(room, true);
		assert.equal(words(box.innerHTML), "SS " + (name === "<Ace>" ? "&lt;Ace&gt;" : name) + " AT BAT");
		assert.match(words(armBox(room).innerHTML), /Holloway/);
		const band = query(".arm b"), scale = band.querySelector("span").style.transform;
		if (name.length === 12) assert(Number(scale.match(/scaleX\((.+)\)/)[1]) * 180 <= 98);
		const plays = room.look("playsFromAbove");
		plays.list();
		assert(!room.find("play-list").hidden);
		plays.press();
		assert(room.find("play-list").hidden && band === query(".arm b") && armBox(room).innerHTML);
		plays.press();
		empty(room);
	}
	const at = openDay(FOLDER), { room } = at;
	skipTo(at, 12);
	let covered = false;
	room.find("body").toggleAttribute = (key, on) => { if (key === "data-trot") covered = on; };
	room.page.getComputedStyle = () => ({ top: "0px" });
	room.look("parkScene").on = true;
	const trot = room.look("homerTrot");
	Object.assign(trot, { plan: () => ({ shown: { to: 5000 }, sign: {} }), show: () => 1, leave() {} });
	boxMove(room, "step");
	assert(covered);
	trot.show = () => { throw new Error("lost the field"); };
	room.pass(50);
	assert(!covered && batBox(room).innerHTML && armBox(room).innerHTML);
	room.look("toMenu")();
	empty(room);
	return [true, "360 wide, list closed at rest, GO BAT, failed trot and menu"];
});

// ---- The screen itself, once through ----
// Day 1 up to the first "You're up", with `go` at every step before it: what stands then.
function toHisTurn(folder, go) {
	const at = openDay(folder), { room, full } = at;
	let steps = 0, most = 0;
	for (; at.kind() !== "up"; steps++) {
		if (steps > 5000) throw new Error(`"You're up" never comes: ${at.kind()}`);
		go(at);
		most = Math.max(most, room.framesAsked);
	}
	room.pass(1000);
	return { seen: { state: text(full.state), kept: at.kept() }, plays: full.state.log.length, steps, most, asked: room.framesAsked, open: room.view.isOpen, errors: [...room.errors, ...room.warnings] };
}
row("the first at-bats of day 1 waited through and pressed through come to the same game, and no frame is asked for in the end", () => {
	const wait = ({ room }) => room.pass(100), press = ({ room, box }) => { room.pass(420); if (box.innerHTML.includes("Skip play")) pressButton(box, { do: "step" }); };
	const good = ({ most, asked, open, errors }) => most === 1 && asked === 0 && open && !errors.length, waited = toHisTurn(FOLDER, wait), pressed = toHisTurn(FOLDER, press);
	const told = ({ plays, steps, most, asked, errors }) => `${plays} plays in ${steps} steps, ${most} frame at most, ${asked} in the end, ${errors.length} complaints${errors.length ? `, first ${errors[0]}` : ""}`;
	const restless = withPage(FOLDER, "page/main/plays-from-above.js", "return !rests();", "return true;", (folder) => toHisTurn(folder, press));
	return [text(waited.seen) === text(pressed.seen) && waited.plays > 0 && good(waited) && good(pressed) && !good(restless),
		`waited: ${told(waited)}; pressed: ${told(pressed)}; ${good(restless) ? "MISSED" : "caught"} "the clock never rests": ${told(restless)}`];
});

console.log(failures.length ? `PLAYS FROM ABOVE: FAIL ${failures.length} of ${passed() + failures.length}` : `PLAYS FROM ABOVE: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

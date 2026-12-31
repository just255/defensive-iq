// node game-save-check.mjs [folder]: the full game's save, on the page's own code (stand-in-page.mjs) of `folder`, this file's when left out.
// The first word of a row is its case's id.
// T18, T19, T23 to T26: two tabs on one phone never cost him a game or a finished day. T27: "Leave game" in Settings.
// T1 to T3: a finished day with its clutch points and without, in this page and one from before them.
// G15: he leaves the page at any moment and comes back to the same game. G16: a save that cannot be read, and a phone that keeps nothing.
// U6: what is saved is what is read, and no damaged field is. U9: another day asks before an unfinished one is lost. G3: the finished days.
// U10: the page works out what a pitch comes to as he lets go of it and again at the swing, and puts everything back. Two pages with the same
// seed and the same hands, one with that look ahead and one without, are held side by side through whole games: all they have must stay equal.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inspect } from "node:util";
import { readText } from "./read-text.mjs";
import { openPage, boardOf, boxMove, daysOn, phone, picking, playDay, pressButton, putInPlay, toHisCard } from "./stand-in-page.mjs";
import { checker } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? dirname(fileURLToPath(import.meta.url));
const { row, passed, failures } = checker();
const DAYS = [1, 2, 3, 4, 5, 6, 7], EMPTY = -1, FRAME_MS = 16, RELEASE_MS = 1001;   // the stand-in lets go after 1 s
const IN = .0254, MOMENTS = 20, SHOWN = 160;

// ---- Everything a page has, as text ----
// Whole: every field at any depth, and each number to its last digit.
const whole = (value) => inspect(value, { depth: Infinity, maxArrayLength: Infinity, maxStringLength: Infinity, breakLength: Infinity });
// By name: each field of `game`, whichever there are, then what the full game keeps and what is on the screen.
function everything({ look, game, find, warnings, errors }) {
	const full = look("fullGame"), { play } = game, all = {};
	for (const [name, value] of Object.entries(game)) all[`game.${name}`] = whole(value);
	// A play answers for any moment by a function, which has no fields to compare.
	if (play) all["the play, moment by moment"] = whole(Array.from({ length: MOMENTS + 1 }, (_, i) => play.sample(play.t_contact + (play.t_end - play.t_contact) * i / MOMENTS)));
	return { ...all, state: whole(full.state), "the memory's rows": whole(full.memory.seen), "the pitch number": whole(full.number), "the situation": whole(full.situation()),
		"the finished days": whole(full.finished), "the panel": find("deck").innerHTML, "the game's screen": find("full-game").innerHTML,
		"what the page said": whole([...warnings, ...errors]) };
}
// The first thing that is not the same in `seen` as in `want`, in words from where they part; empty when all is.
function difference(seen, want) {
	for (const name of new Set([...Object.keys(seen), ...Object.keys(want)])) {
		const a = seen[name] ?? "nothing", b = want[name] ?? "nothing";
		if (a === b) continue;
		let from = 0;
		while (a[from] === b[from]) from += 1;
		const part = (text) => text.slice(Math.max(0, from - SHOWN / 2), from + SHOWN / 2);
		return `${name} is ${part(a)}, not ${part(b)}`;
	}
	return "";
}

// ---- The two pages and the player's hands ----
// What he does, a pitch each, in turn. `names`: the pitch he calls. `at`: the place he marks, in inches off where it is going. `ball`: the spot
// on the ball, -1 its bottom, 1 its top. `late`: he picks once the pitch has slowed, not in the windup. `act`: "judge" swings at a strike and
// takes a ball, "wait" lets his time run out, which swings when he picked anything.
const HANDS = [
	{ names: "right", at: [0, 0], timing: "middle", swing: "normal", ball: 0, act: "judge" },
	{ names: "right", at: [0, 0], timing: "early", swing: "normal", ball: 0, late: true, act: "judge" },
	{ names: "right", at: [0, 0], act: "take" },
	{ names: "right", at: [0, 0], timing: "middle", swing: "power", ball: -.3, late: true, act: "judge" },
	{ names: "wrong", at: [3, 2], timing: "late", swing: "contact", ball: .3, act: "swing" },
	{ names: "right", at: [0, 0], timing: "late", swing: "normal", ball: .4, act: "judge" },
	{ names: "wrong", at: [0, 6], late: true, act: "take" },
	{ names: "right", at: [0, 0], timing: "middle", swing: "power", ball: -.3, act: "judge" },
	{ act: "wait" },
	{ names: "right", at: [0, 0], timing: "early", swing: "power", ball: -.2, act: "judge" },
	{ names: "none", at: [-2, -3], timing: "middle", swing: "normal", ball: .2, act: "wait" },
	{ act: "take" },
	{ names: "right", at: [0, 0], timing: "middle", swing: "contact", ball: .3, late: true, act: "judge" },
];
// Swings at everything with the bat far over or under the ball to look for fouls.
const FOULING = [-1, 1].map((ball) => ({ names: "right", at: [0, 0], timing: "middle", swing: "power", ball, act: "swing" }));
const LOOKED = [...HANDS, ...FOULING];
// Lets the pitch come until he may swing at it.
function slowDown(room) {
	for (let i = 0; i < 400 && !picking(room); i++) room.wait(FRAME_MS);
	if (!picking(room)) throw new Error("the pitch never slows down");
}
function pick(room, { names, at, timing, swing, ball }) {
	const { game: { pitch }, look, find } = room, deck = find("deck");
	if (names === "right") pressButton(deck, { pick: "type", value: pitch.type.kind });
	if (names === "wrong") pressButton(deck, { pick: "type", value: look("mound.arm.types").find(({ kind }) => kind !== pitch.type.kind).kind });
	if (at) {
		// In the windup the pitch has no release yet, and the stand-in's tap counts from it.
		const { x, y } = look("plateTarget")(pitch), { releaseAt } = pitch;
		pitch.releaseAt ??= pitch.frameAt;
		room.tap({ x: x + at[0] * IN, y: y + at[1] * IN }, pitch.frameAt - pitch.releaseAt);
		if (releaseAt === undefined) delete pitch.releaseAt;
	}
	if (timing) pressButton(deck, { pick: "timing", value: timing });
	if (swing) pressButton(deck, { pick: "swing", value: swing });
	// The drawn ball is 100 high and its spots reach 34 from its middle.
	if (ball !== undefined) deck.fire("pointerdown", { target: deck.querySelector(".big-ball"), clientY: 50 - 34 * ball, buttons: 1, pointerId: 1 });
}
function act(room, { act: what }) {
	const { game: { pitch }, find } = room;
	if (what !== "wait") return pressButton(find("deck"), { do: what === "judge" ? pitch.inZone ? "swing" : "take" : what });
	for (let i = 0; i < 4000 && picking(room); i++) room.wait(FRAME_MS);
	if (picking(room)) throw new Error("his time never runs out");
}

// The first thing that went wrong ends its row, in words.
class Wrong extends Error {}
const told = (body) => () => {
	try {
		return body();
	} catch (error) {
		if (!(error instanceof Wrong)) throw error;
		return [false, error.message];
	}
};

// Plays `days` in turn on both pages with `?contact` set to `hitting` and adds what it met to `met`. `spoil`: every second ball put in play is one the page gives up on.
function sideBySide(hitting, days, met, spoil = false) {
	const pages = [1, 2].map(() => openPage(FOLDER, `?mode=slow&seed=full-game&contact=${hitting}`)), [ahead, plain] = pages, full = ahead.look("fullGame"), { foresee } = full;
	const both = (move) => pages.forEach(move);
	let day, said = [], left = "";   // what the look ahead said of this pitch, and the first thing it did not put back
	full.foresee = () => {
		const before = everything(ahead), saw = foresee();
		said.push(saw);
		left ||= difference(everything(ahead), before);
		return saw;
	};
	plain.look("fullGame").foresee = () => null;
	if (spoil) both(({ look }) => {
		let balls = 0;
		look("(change) => { const make = simulatePlay; simulatePlay = (...given) => change(make(...given)); }")((play) => {
			if (play.ruling !== "foul" && ++balls % 2) play.ruling = "error";
			return play;
		});
	});
	const wrong = (when, what) => { throw new Wrong(`?contact=${hitting}, day ${day}, pitch ${full.number}, ${when}: ${what}`); };
	function compare(when) {
		if (left) wrong(when, `the look ahead left something: ${left}`);
		const apart = difference(everything(ahead), everything(plain));
		if (apart) wrong(when, `with the look ahead ${apart}`);
	}
	const waits = () => ahead.look("GameScript.waits(fullGame.state)");

	function onePitch() {
		both(({ find }) => pressButton(find("deck"), { do: "step" }));
		said = [];
		const { game } = ahead, hand = LOOKED[full.number % LOOKED.length], seen = full.memory.seen.length, menOn = game.bases.some((slot) => slot !== EMPTY);
		compare("in the windup");
		if (!hand.late) both((room) => pick(room, hand));
		both((room) => room.wait(RELEASE_MS));
		compare("as he lets go");
		both(slowDown);
		if (hand.late) both((room) => pick(room, hand));
		both((room) => act(room, hand));
		compare("at the swing or the take");
		const { swing } = game;
		if (said.length !== (swing ? 2 : 1)) wrong("at the swing or the take", `the page looked ahead ${said.length} times`);
		both((room) => room.finish());
		if (game.phase !== "review") throw new Error("the pitch does not end");
		compare("when it is over");
		const { play, result, scored } = game, rows = full.memory.seen.length - seen;
		if (play?.ruling === "error") {
			if (said[1] !== null) wrong("at the swing", `it said ${whole(said[1])} of a play nobody decided`);
			if (rows) wrong("when it is over", `${rows} rows more in the memory from a pitch that does not count`);
			met.undecided += 1;
			return;
		}
		if (rows !== 1) wrong("when it is over", `${rows} rows more in the memory, not 1`);
		// A take is known as he lets go, but for the points of what he picks after that.
		const last = said.at(-1), truth = { state: whole(full.state), row: whole(full.memory.seen.at(-1)) };
		if (swing || !hand.late) {
			const apart = difference(last ? { state: whole(last.state), row: whole(last.row) } : {}, truth);
			if (apart) wrong(swing ? "at the swing" : "as he let go", `it said ${apart}`);
			met[swing ? "swings foreseen" : "takes foreseen"] += 1;
		} else met["takes picked for after the release"] += 1;
		met.pitches += 1;
		met.fouls += result.text === "Foul ball";
		met.walks += !!result.walk;
		met.strikeouts += !!result.strikeout;
		met.homers += play?.scoring === "home_run";
		met["hits with men on"] += !!play?.hit && menOn;
		met["double plays"] += play?.ruling !== "foul" && play?.outs === 2;
		met.runs += scored.length;
	}
	for (day of days) {
		both(({ look, find }) => {
			if (!look("menu").open) look("toMenu")();
			playDay({ find }, day);
		});
		for (let moves = 0; waits() !== "over"; moves++) {
			if (moves > 200) throw new Error("the game does not end");
			const his = waits() === "his";
			both((room) => boxMove(room, his ? "step" : "skip"));
			compare("between his at-bats");
			if (!his) continue;
			for (let pitches = 0; pitches === 0 || !ahead.game.result.terminal; pitches++) {
				if (pitches > 60) throw new Error("the at-bat does not end");
				// A pitch that did not count goes straight back to the scouting.
				if (pitches && !ahead.find("deck").innerHTML.includes("arsenal")) both(({ find }) => pressButton(find("deck"), { do: "step" }));
				onePitch();
			}
			both(({ find }) => pressButton(find("deck"), { do: "step" }));
			compare("after his at-bat");
		}
		met.games += 1;
	}
}
const nothingMet = () => ({ games: 0, pitches: 0, "swings foreseen": 0, "takes foreseen": 0, "takes picked for after the release": 0, fouls: 0, walks: 0, strikeouts: 0,
	"hits with men on": 0, homers: 0, "double plays": 0, runs: 0, undecided: 0 });
const list = (met) => Object.entries(met).map(([what, n]) => `${what} ${n}`).join(", ");

// ---- U10: the look ahead changes nothing ----
row("U10 whole games with the look ahead and without: every pitch the same, and what it said is what the pitch came to", told(() => {
	const LEAST = 300, met = { old: nothingMet(), new: nothingMet() };
	const total = (what) => met.old[what] + met.new[what], missing = () => Object.keys(met.old).filter((what) => what !== "undecided" && !total(what));
	// Each day twice: the pitch number runs on, so the second time brings other pitches. Then more days, at most four rounds more, until there is enough to tell.
	function* days(enough) {
		yield* [...DAYS, ...DAYS];
		for (let i = 0; i < 4 * DAYS.length && !enough(); i++) yield DAYS[i % DAYS.length];
	}
	sideBySide("old", days(() => met.old.pitches >= LEAST / 2), met.old);
	sideBySide("new", days(() => total("pitches") >= LEAST && !missing().length), met.new);
	const missed = missing();
	return [total("pitches") >= LEAST && !missed.length, `${total("pitches")} pitches${missed.length ? `, never met: ${missed}` : ""}; ?contact=old: ${list(met.old)}; ?contact=new: ${list(met.new)}`];
}));
row("U10 a play the page gives up on: the look ahead says nothing of it and leaves everything as it was", told(() => {
	const met = nothingMet();
	sideBySide("old", DAYS.slice(0, 2), met, true);
	return [met.undecided > 0 && met.pitches > 0, list(met)];
}));

// ---- What a reload brings back ----
const KEY = "count-full-game", AWAY = 0, HOME = 1;
const GAME_LOST = "Your unfinished game could not be read. Pick a day to start again.", GAME_OLD = "Your unfinished game is from an older version. Pick a day to start again.";
const DAYS_LOST = "Your finished days could not be read.", NOT_SAVING = "This phone is not saving your games. You can still play.";
const fullOf = ({ look }) => look("fullGame"), waitsOf = ({ look }) => look("GameScript.waits(fullGame.state)");
const deckDo = ({ find }, what) => pressButton(find("deck"), { do: what });
const scouts = ({ find }) => find("full-game").hidden && find("deck").innerHTML.includes("arsenal");
const logo = ({ look }) => look("toMenu")();
// The day board: a day picked and played, or a press on an answer of its question, and what it says. `on`: the day on it and its button.
const listDo = (room, { day, do: answer }) => day ? playDay(room, day) : pressButton(room.find("day-detail"), { do: answer });
const plainText = (html) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const listOf = (room) => { const { find } = room, { picked, button } = boardOf(room); return { problem: find("day-problem").hidden ? null : find("day-problem").textContent, heading: find("days-heading").textContent,
	said: plainText(find("day-detail").innerHTML), on: [...picked, button], get rows() { return daysOn(room); } }; };
const enter = (room, day) => { if (!room.look("menu").open) logo(room); listDo(room, { day: String(day) }); };

// All that must be the same after a reload, between two pitches or two at-bats, by name.
function standing({ look, game, find }) {
	const full = look("fullGame"), { balls, strikes, outs, bases, kinds } = game, box = find("full-game");
	// A run that has just come in pops once, and not again after he comes back: that is left out of the score.
	return { "the state": whole(full.state), "the field": whole({ balls, strikes, outs, bases, kinds }), "the memory's rows": whole(full.memory.seen), "the pitch number": whole(full.number),
		"the finished days": whole(full.finished), "the situation": whole(full.situation()), "the screen": look("document.body.dataset.gameScreen") ?? "none", "the panel": find("deck").innerHTML,
		"the game's screen": box.hidden ? "hidden" : box.innerHTML, "the score": find("game-score").innerHTML.replace(/ class="pop[^"]*"/g, ""), "over the field": find("game-over-field").innerHTML };
}

// ---- G15: come back at any moment ----
// Two pages with one seed and the same hands. One is left at some moment of every pitch and come back to by `back`, the other is played on: a
// pitch in the air is a take there. The seed is in the address, so what follows must be the same too, to the last pitch of the day.
// `logo`: he comes back by the list, where a day that is over starts anew.
function interrupted(back, { hitting = "old", seed = "reload", days = DAYS, hands = HANDS, byList = false }, met) {
	const count = (what) => { met[what] = (met[what] ?? 0) + 1; };
	const pages = [1, 2].map(() => openPage(FOLDER, `?mode=slow&seed=${seed}&contact=${hitting}`)), plain = pages[1], both = (move) => pages.forEach(move);
	const { game } = plain, full = fullOf(plain);
	let day, pitches = 0, lines = 0;
	function comeBack(when, settled = () => {}) {
		pages[0] = back(pages[0], day);
		settled();
		const wrong = (what) => { throw new Wrong(`?contact=${hitting}, day ${day}, pitch ${full.number}, ${when}: ${what}`); };
		const over = waitsOf(plain) === "over";
		if (byList && over) {
			const apart = difference({ days: whole(fullOf(pages[0]).finished) }, { days: whole(full.finished) });
			if (apart) wrong(`after he came back ${apart}`);
		} else {
			// Before the first pitch of an at-bat he comes back to the screen before it.
			if (scouts(plain) && !full.state.trip.scores.length) {
				if (waitsOf(pages[0]) !== "his" || pages[0].find("full-game").hidden) wrong("he does not come back to the screen before his at-bat");
				boxMove(pages[0], "step");
			}
			// Back between his at-bats he sees the cards of that moment again, "You're up" after them. A Skip before the first frame puts the outs on the
			// field in that frame.
			if (waitsOf(plain) === "his" && !plain.find("full-game").hidden) both((room) => { toHisCard(room); room.pass(20); });
			if (waitsOf(plain) === "scripted") both((room) => { if (!room.view.isOpen) room.pass(20); });
			const apart = difference(standing(pages[0]), standing(plain));
			if (apart) wrong(`after he came back ${apart}`);
		}
		count(when);
	}
	const stepOut = (room) => { if (!scouts(room)) deckDo(room, "step"); };
	const over = () => { plain.finish(); stepOut(plain); };
	// One pitch, left at one of its moments.
	function onePitch() {
		const hand = hands[pitches % hands.length], turn = pitches++ % 4, at = `${game.balls}-${game.strikes}`, full32 = at === "3-2", menOn = game.bases.some((slot) => slot !== EMPTY);
		if (turn === 0 && !full32) comeBack(`before a pitch at ${at}`);
		both((room) => deckDo(room, "step"));
		if (!hand.late) both((room) => pick(room, hand));
		both((room) => room.wait(RELEASE_MS));
		if (turn === 1 || full32) {
			// Played on, it is a take with the picks he had as it left the hand.
			comeBack(`in the air at ${at}${full32 ? game.pitch.inZone ? ", a strike" : ", a ball" : ""}`, () => { slowDown(plain); act(plain, { act: "take" }); over(); });
			return;
		}
		both(slowDown);
		if (hand.late) both((room) => pick(room, hand));
		both((room) => act(room, hand));
		const { swing, play, pitch } = game;
		if (swing && (turn !== 3 || play?.outs === 2)) {
			const kind = swing.contact.kind === "foul" || play?.ruling === "foul" ? "that goes foul" : !play ? "and a miss" : play.outs === 2 ? "into a double play" : play.hit && menOn ? "for a hit with men on" : "put in play";
			comeBack(`after a swing ${kind}`, over);
			return;
		}
		both((room) => room.finish());
		const { terminal } = game.result, late = !swing && hand.late;
		if (terminal && late && pitch.inZone) count("a take that ends the at-bat, picked for after the release");
		if (turn === 3) comeBack("with the pitch over", () => stepOut(plain));
		else both(stepOut);
		if (terminal && late && turn !== 3) comeBack("in fast forward after a take picked for after the release");
	}
	for (day of days) {
		both((room) => enter(room, day));
		for (let moves = 0; waitsOf(plain) !== "over"; moves++) {
			if (moves > 300) throw new Error("the game does not end");
			if (waitsOf(plain) === "scripted") {
				const turn = lines++ % 9;
				if (turn === 4) comeBack("in fast forward");
				both((room) => boxMove(room, turn === 7 ? "skip" : "step"));
				if (turn === 7 && waitsOf(plain) === "his") comeBack("just after Skip");
				continue;
			}
			both((room) => boxMove(room, "step"));
			while (scouts(plain)) onePitch();
		}
		if (!byList) comeBack("on the final screen");
		count("games");
	}
}
const metOf = (met) => Object.entries(met).sort().map(([what, n]) => `${what} ${n}`).join("; ");
const metAll = (met, needed) => { const missed = needed.filter((what) => !met[what]); return [!missed.length, `${missed.length ? `never met: ${missed.join("; ")}. Met: ` : ""}${metOf(met)}`]; };
const TAKEN = [{ act: "take" }, { names: "right", at: [0, 0], late: true, act: "take" }, { names: "right", at: [0, 3], act: "take" }];
// He swings at everything and tops the ball: fouls, and grounders for two outs.
const TOPPED = ["late", "early", "middle"].map((timing) => ({ names: "right", at: [0, 0], timing, swing: timing === "middle" ? "contact" : "normal", ball: .4, act: "swing" }));
const reload = (room) => room.refresh(), byTheList = (room, day) => { enter(room, day); return room; };
row("G15 the page loaded again at any moment, whole games: the game goes on as if it had not been", told(() => {
	const met = {};
	interrupted(reload, { hitting: "old" }, met);
	interrupted(reload, { hitting: "new", days: DAYS.slice(0, 4) }, met);
	interrupted(reload, { days: DAYS.slice(0, 5), hands: TAKEN }, met);
	interrupted(reload, { seed: "a", hands: TOPPED }, met);
	// Reload during a two-out play even if this set of pitches needed another week of grounders.
	for (let n = 1; n <= 3 && !met["after a swing into a double play"]; n++) interrupted(reload, { seed: `ground-${n}`, hands: TOPPED }, met);
	// Few of those swings go foul: when none did, whole weeks of swings that often do, until one has.
	for (let n = 1; n <= 10 && !met["after a swing that goes foul"]; n++) interrupted(reload, { seed: `foul-${n}`, hands: FOULING }, met);
	return metAll(met, ["before a pitch at 0-0", "before a pitch at 2-1", "in the air at 0-0", "in the air at 3-2, a strike", "in the air at 3-2, a ball", "after a swing that goes foul",
		"after a swing for a hit with men on", "after a swing into a double play", "in fast forward", "just after Skip", "on the final screen", "with the pitch over",
		"in fast forward after a take picked for after the release"]);
}));
row("G15 left by the logo at any moment and the day picked again: the same", told(() => {
	const met = {};
	interrupted(byTheList, { byList: true }, met);
	interrupted(byTheList, { byList: true, days: DAYS.slice(0, 3), hands: TAKEN }, met);
	return metAll(met, ["before a pitch at 0-0", "in the air at 0-0", "after a swing put in play", "in fast forward", "with the pitch over"]);
}));
// The corner of the zone farthest from the pitch, as `at` of a hand. Use the opposite edges to put the ball outside the fitted reach.
function farCorner({ look, game }) {
	const { x, y } = look("plateTarget")(game.pitch), { top, bottom } = look("ZONE"), side = look("PLATE_W") / 2;
	return [((x > 0 ? -side : side) - x) / IN, ((y > (top + bottom) / 2 ? bottom : top) - y) / IN];
}
row("G15 with no seed in the address each reload draws a new one: the bad pitch stays, and the next one is another", told(() => {
	let room = openPage(FOLDER, "?mode=slow&contact=new");
	enter(room, 3);
	boxMove(room, "skip");
	boxMove(room, "step");
	let checked = 0;
	const places = new Set(), seeds = new Set();
	for (const what of ["take", "swing", "take"]) {
		deckDo(room, "step");
		room.game.pitch.inZone = true;
		room.wait(RELEASE_MS);
		if (what === "swing") {
			slowDown(room);
			pick(room, { at: farCorner(room) });
			act(room, { act: "swing" });
			must("the swing at the far corner touches the ball", room.game.swing.contact.contact, false);
		}
		const strikes = 1 + checked, points = room.look("fullGame").state.trip.scores.length + 1;
		for (let times = 0; times < 3; times++) {
			room = room.refresh();
			seeds.add(room.look("seed"));
			const { state: { trip, log } } = fullOf(room);
			if (strikes < 3 ? trip.strikes !== strikes || trip.scores.length !== points : !log.at(-1).words.startsWith("Strikeout")) throw new Wrong(`after strike ${strikes} and ${times + 1} reloads: ${whole(trip)}`);
		}
		checked += 1;
		if (strikes === 3) break;
		const twin = room.refresh();
		for (const one of [room, twin]) {
			deckDo(one, "step");
			places.add(one.game.pitch.x);
		}
		room = room.refresh();
	}
	must("different seeds of nine reloads, and places of the four pitches thrown after them", [seeds.size, places.size], [9, 4]);
	return [checked === 3, `${checked} strikes, ${seeds.size} seeds, ${places.size} places of the next pitch`];
}));

// ---- A day played through, for the rows below ----
// The day under way, by its own buttons, to its end or until `until` says so. `strikes`: every pitch is a strike. `air` is called as
// each pitch leaves the hand, `swung` once he has swung or taken, and `each` once the game stands still again. `hands`: a list he goes round, or what gives his hand for the pitch to come.
function playOut(room, { hands = TAKEN, strikes = false, move = "skip", air = () => {}, swung = () => {}, each = () => {}, until = () => false } = {}) {
	for (let moves = 0; waitsOf(room) !== "over" && !until(room); moves++) {
		if (moves > 1000) throw new Error("the game does not end");
		if (!room.find("full-game").hidden) boxMove(room, waitsOf(room) === "his" ? "step" : move);
		else {
			const hand = typeof hands === "function" ? hands(room) : hands[moves % hands.length];
			deckDo(room, "step");
			if (strikes) room.game.pitch.inZone = true;
			if (!hand.late) pick(room, hand);
			room.wait(RELEASE_MS);
			air(room);
			slowDown(room);
			if (hand.late) pick(room, hand);
			act(room, hand);
			swung(room);
			room.finish();
			if (!scouts(room)) deckDo(room, "step");
		}
		each(room);
	}
	return room;
}
// He has an at-bat behind him and a pitch of the next one.
const midAtBat = (room) => { const { log, trip } = fullOf(room).state; return trip.scores.length > 0 && log.some(({ scores }) => scores); };
const savedIn = ({ storage }) => JSON.parse(storage.texts[KEY]);
const resultIn = ([away, home]) => `${home > away ? "Won" : "Lost"} ${away}–${home}`;
// Throws what is wrong unless what was seen is what is wanted.
function must(what, seen, want) {
	if (whole(seen) !== whole(want)) throw new Wrong(`${what}: ${whole(seen).slice(0, 2 * SHOWN)}, not ${whole(want).slice(0, 2 * SHOWN)}`);
}
// ---- G15: a swing whose play the page gives up on, and the modes that keep nothing ----
row("G15 a swing whose play is undecided, reloaded in the air and once the page has given up on it: the count before that pitch, and the pitch number", told(() => {
	const room = openPage(FOLDER, "?mode=slow&seed=undecided"), at = { "at 0-0": 0, "within an at-bat": 0 };
	room.look("(change) => { const make = simulatePlay; simulatePlay = (...given) => change(make(...given)); }")((play) => {
		if (play.ruling !== "foul") play.ruling = "error";
		return play;
	});
	const NAMES = ["the state", "the memory's rows", "the pitch number", "the field"], kept = (from) => { const all = standing(from); return Object.fromEntries(NAMES.map((name) => [name, all[name]])); };
	for (const day of DAYS.slice(0, 4)) {
		enter(room, day);
		let before = null;
		playOut(room, { hands: [{ ...HANDS[0], act: "swing" }, { act: "take" }], air() { before = kept(room); }, swung() {
			if (room.game.play?.ruling !== "error") return;
			// The field shows the pitch in the air; the count before it is the state's.
			const { balls, strikes, kinds } = fullOf(room).state.trip, { outs, bases } = fullOf(room).state.game;
			const apart = difference(kept(room.refresh()), { ...before, "the field": whole({ balls, strikes, outs, bases, kinds }) });
			if (apart) throw new Wrong(`day ${day}, in the air: ${apart}`);
			at[strikes + balls ? "within an at-bat" : "at 0-0"] += 1;
		}, each() {
			if (room.game.play?.ruling !== "error") return;
			const apart = difference(kept(room.refresh()), kept(room));
			if (apart) throw new Wrong(`day ${day}, once the page had given up on it: ${apart}`);
		} });
	}
	return [at["at 0-0"] > 0 && at["within an at-bat"] > 0, Object.entries(at).map(([when, n]) => `${when} ${n}`).join(", ")];
}));

// ---- G16: a save that cannot be read ----
// A phone with day 2 finished and day 3 under way, the page on it.
function sample() {
	const room = openPage(FOLDER, "?seed=sample");
	enter(room, 2);
	playOut(room);
	// Read before day 3 starts: a start that lost them is then a red row, not a check that stops.
	const { days } = savedIn(room);
	enter(room, 3);
	// Take the first pitch of the second at-bat so a full phone still has a later at-bat to resume.
	let next = 0;
	const hands = (one) => fullOf(one).state.log.some(row => row.scores) ? TAKEN[0] : HANDS[next++ % HANDS.length];
	return [playOut(room, { hands, until: midAtBat }), days];
}
const [SAMPLE, FINISHED] = sample(), TEXT = SAMPLE.storage.texts[KEY], WON = resultIn(FINISHED[2].runs);
// The page loaded again on day 3 with `text` on the phone.
function opened(text) {
	SAMPLE.storage.texts[KEY] = text;
	return SAMPLE.refresh();
}
// A clean start of day 3, the message in the list until he picks a day, and `days` still finished.
function cleanStart(what, text, message, days = FINISHED) {
	const room = opened(text), { day, log, trip } = fullOf(room).state;
	must(`${what}: the day, its at-bats and pitches`, [day, log.length, trip.scores.length, fullOf(room).memory.seen.length], [3, 0, 0, 0]);
	must(`${what}: its errors`, room.errors, []);
	const kept = Object.keys(days).length;
	logo(room);
	const { problem, rows } = listOf(room);
	must(`${what}: the message in the list`, problem, message);
	must(`${what}: the list`, rows, DAYS.map((one) => one === 2 && kept ? `Day 2 ${WON}` : `Day ${one}`));
	must(`${what}: the finished days on the phone`, savedIn(room).days, days);
	const told = room.warnings.filter((one) => one.startsWith("The full game's save"));
	must(`${what}: how many warnings`, told.length, message.split(". Your ").length);
	// He has read it and picked a day: it is not said again beside his new game.
	enter(room, 4);
	logo(room);
	must(`${what}: the message once he has started a day`, listOf(room).problem, null);
}
row("G16 a save cut off anywhere: a clean start, the message in the list, and the finished days still there when the cut is in the game", told(() => {
	const line = TEXT.indexOf("\n"), STEPS = 9;
	const inGame = [line, line + 1, line + 2, ...Array.from({ length: STEPS }, (_, i) => line + 3 + Math.floor((TEXT.length - line - 4) * i / (STEPS - 1)))];
	for (const at of inGame) cleanStart(`cut at ${at} of ${TEXT.length}`, TEXT.slice(0, at), GAME_LOST);
	const inDays = [0, 1, 12, 25, Math.floor(line / 2), line - 1];
	for (const at of inDays) cleanStart(`cut at ${at} of ${TEXT.length}`, TEXT.slice(0, at), `${GAME_LOST} ${DAYS_LOST}`, {});
	for (const text of ["null", "5", "[]", "not a save"]) cleanStart(text, text, `${GAME_LOST} ${DAYS_LOST}`, {});
	// Opened on the menu, with no day in the tab: the list says it at once.
	const menu = openPage(FOLDER, "", phone({ [KEY]: TEXT.slice(0, -1) }));
	must("opened on the menu, the message", [listOf(menu).problem, listOf(menu).rows[1]], [GAME_LOST, `Day 2 ${WON}`]);
	return [inGame.length > 9, `${inGame.length} cuts in the game, ${inDays.length} in the days, 4 texts that are no save`];
}));
row("G16 an unfinished game of version 0: a clean start that says so, and the finished days of that version stay", told(() => {
	const old = TEXT.replaceAll('"version":1', '"version":0'), days = JSON.parse(old).days;
	must("the version of the finished day", days[2].version, 0);
	cleanStart("version 0", old, GAME_OLD, days);
	cleanStart("a version still to come", TEXT.replace('"version":1', '"version":2'), GAME_LOST);
	return [true, "version 0 and version 2"];
}));
const refusing = () => ({ ...phone(), setItem() { throw new Error("the storage is full"); } });
const STORAGES = { "no storage at all": () => null, "a storage that throws on writing": refusing, "a full phone that still gives back its old save": () => ({ ...phone({ [KEY]: TEXT }), setItem() { throw new Error("the storage is full"); } }), "a storage that throws on reading too": () => phone({}, KEY), "a storage that keeps nothing": () => ({ getItem: () => null, setItem() {} }) };
for (const [what, make] of Object.entries(STORAGES)) row(`G16 ${what}: a whole day is played, and the list says it is not saved`, told(() => {
	const room = openPage(FOLDER, "?seed=refused", make());
	enter(room, 3);
	// Beyond any game the phone already has.
	const { length } = fullOf(room).state.log;
	playOut(room, { until: (one) => midAtBat(one) && fullOf(one).state.log.length > length });
	must("paused during a later at-bat", midAtBat(room), true);
	const before = standing(room);
	enter(room, 3);
	must("left and picked again", difference(standing(room), before), "");
	playOut(room);
	const { runs } = fullOf(room).state.game;
	logo(room);
	const { problem, rows } = listOf(room);
	must("the message", problem, NOT_SAVING);
	must("day 3 in the list", rows[2], `Day 3 ${resultIn(runs)}`);
	must("errors", room.errors, []);
	must("warnings about it", room.warnings.filter((one) => one.includes(NOT_SAVING)).length, 1);
	return [true, rows[2]];
}));

row("G16 a phone that fails to read the save once and can still write: nothing is written over it, the list says so, and the finished days are back after a reload", told(() => {
	const storage = phone({ [KEY]: TEXT }), { getItem } = storage;
	let failed = 0;
	storage.getItem = (key) => {
		if (key === KEY && !failed++) throw new Error("the storage is busy");
		return getItem.call(storage, key);
	};
	const room = openPage(FOLDER, "?seed=busy", storage);
	must("reads that failed", failed, 1);
	enter(room, 4);
	playOut(room, { until: midAtBat });
	must("the save on the phone", storage.texts[KEY], TEXT);
	logo(room);
	must("the message", listOf(room).problem, NOT_SAVING);
	const { rows, problem } = listOf(openPage(FOLDER, "", storage));
	must("loaded again: day 2 and the message", [rows[1], problem], [`Day 2 ${WON}`, null]);
	return [true, rows[1]];
}));

// The save `text` as the page before clutch points would have written it.
function withoutClutch(text) {
	const saved = JSON.parse(text);
	for (const one of Object.values(saved.days)) delete one.clutch;
	return saved;
}

// ---- U6: what is saved is what is read ----
const bookOf = (room, text) => room.look("GameSave").open(phone({ [KEY]: text }));
row("U6 save, then load: the same state, memory and pitch number, at every line and pitch of the seven games", told(() => {
	const room = openPage(FOLDER, "?seed=round"), full = fullOf(room), replay = room.look("GameSave.replay"), memoryOf = room.look("GameSave.memoryOf");
	let states = 0, over = 0, inAtBat = 0;
	for (const day of DAYS) {
		enter(room, day);
		playOut(room, { hands: HANDS, move: "step", each() {
			const { game, problem, days } = bookOf(room, room.storage.texts[KEY]), when = `day ${day}, after ${full.state.log.length} at-bats`;
			must(`${when}, the problem`, problem, null);
			const apart = difference({ state: whole(replay(game)), memory: whole(memoryOf(game.memory).seen), number: whole(game.number), days: whole(days) },
				{ state: whole(full.state), memory: whole(full.memory.seen), number: whole(full.number), days: whole(full.finished) });
			if (apart) throw new Wrong(`${when}: read back, ${apart}`);
			states += 1; over += full.state.game.over; inAtBat += full.state.trip.scores.length > 0;
		} });
	}
	return [states > 400 && over === DAYS.length && inAtBat > 0, `${states} states, ${inAtBat} within an at-bat, ${over} over`];
}));
row("U6 a grand slam of his and a triple play, loaded again: the game goes on with them in it", told(() => {
	const isOn = (slot) => slot !== EMPTY, NOBODY = [EMPTY, EMPTY, EMPTY], HIM = 8, seen = [];
	const ENDS = {
		"a grand slam": [({ bases }) => bases.every(isOn), (bases) => ({ hit: true, bases: 4, scoring: "home_run", outs: 0, scored: [...bases].reverse().concat(HIM), bases_after: NOBODY })],
		"a triple play": [({ outs, bases }) => outs === 0 && bases.filter(isOn).length > 1, () => ({ outs: 3, scored: [], bases_after: NOBODY })],
	};
	for (const [what, [fits, endOf]] of Object.entries(ENDS)) {
		const room = openPage(FOLDER, "?seed=slam"), comesUp = (one) => waitsOf(one) === "his" && !one.find("full-game").hidden && fits(fullOf(one).state.game);
		// The first at-bat of his, striking out before it, that the scripts bring to such a moment.
		const day = DAYS.find((one) => { enter(room, one); playOut(room, { strikes: true, hands: [{ act: "take" }], until: comesUp }); return comesUp(room); });
		if (!day) throw new Wrong(`no day brings him up for ${what}`);
		boxMove(room, "step");
		deckDo(room, "step");
		room.wait(RELEASE_MS);
		putInPlay(room, endOf(fullOf(room).state.game.bases));
		const { play, runs } = fullOf(room).state.log.at(-1);
		must(`${what}: its outs, the men home and the runs`, [play.outs, play.scored.length, runs], what === "a grand slam" ? [0, 4, 4] : [3, 0, 0]);
		must(`${what}: the game is not over`, waitsOf(room), "scripted");
		const again = room.refresh();
		must(`${what}, loaded again: the message`, fullOf(again).problem, null);
		const apart = difference({ state: whole(fullOf(again).state) }, { state: whole(fullOf(room).state) });
		if (apart) throw new Wrong(`${what}, loaded again: ${apart}`);
		seen.push(`${what} on day ${day}`);
	}
	return [seen.length === 2, seen.join(", ")];
}));
// Out of range, by the field's name; the numbers of a list are under the list's. A field left out here has no upper end.
const OUT_OF_RANGE = { day: [0, 8], number: [-1], played: [-1, 1000], balls: [-1, 4], strikes: [-1, 3], outs: [-1, 4], scored: [-1, 9], bases: [-2, 9], scores: [-1, 101], runs: [-1], score: [-1, 101],
	version: [-1], worth: [-9, 9], words: [""], ...Object.fromEntries(["kind", "kinds", "stage", "region", "first", "latest", "hitting"].map((name) => [name, ["other"]])) };
const LINE = ["ab", "h", "d", "t", "hr", "r", "rbi", "bb", "so", "sf"];
for (const stat of LINE) OUT_OF_RANGE[stat] = [-1];
const WRONG_TYPES = { number: [null, "1", true, [1]], string: [null, 5, ["sinker"], {}], boolean: [null, 1, "true"], list: [null, {}, "x", 5], object: [null, 5, "x", []] };
const typeOf = (value) => Array.isArray(value) ? "list" : typeof value;
// Every way to damage one field at any depth of `value`: [in words, change(a fresh copy)]. Of a list, its first and its last.
function damages(value, name = "", path = []) {
	const found = [], type = typeOf(value), at = path.join(".");
	const set = (what, put) => found.push([`${at} ${what}`, (root) => { const last = path.at(-1), holder = path.slice(0, -1).reduce((one, key) => one[key], root); put(holder, last); }]);
	if (path.length) {
		if (!/^\d+$/.test(path.at(-1))) set("missing", (holder, key) => { delete holder[key]; });
		for (const wrong of WRONG_TYPES[type]) set(`as ${JSON.stringify(wrong)}`, (holder, key) => { holder[key] = wrong; });
		if (type === "number" || type === "string") {
			if (!OUT_OF_RANGE[name]) throw new Error(`no range for ${at}`);
			for (const wrong of [...OUT_OF_RANGE[name], ...type === "number" && name !== "worth" ? [.5] : []]) set(`as ${JSON.stringify(wrong)}`, (holder, key) => { holder[key] = wrong; });
		}
		// `scored` can be any length up to four.
		if (type === "list" && name !== "scored") {
			set("one longer", (holder, key) => { holder[key].push(holder[key].at(-1)); });
			set("one shorter", (holder, key) => { holder[key].pop(); });
		}
	}
	if (type === "list") for (const i of new Set([0, value.length - 1])) { if (value.length) found.push(...damages(value[i], name, [...path, String(i)])); }
	if (type === "object") for (const [key, one] of Object.entries(value)) found.push(...damages(one, key, [...path, key]));
	return found;
}
row("U6 every field of the save damaged in turn, missing, of a wrong type and out of range: each is refused, and what is sound stays", told(() => {
	const { days, game } = withoutClutch(TEXT), two = { ...days, 5: { ...structuredClone(days[2]), day: 5 } }, all = () => structuredClone({ version: 1, days: two, game });
	const read = (saved) => bookOf(SAMPLE, JSON.stringify(saved)), untouched = read(all());
	must("the sound save", [untouched.problem, whole(untouched.game), whole(untouched.days)], [null, whole(game), whole(two)]);
	const inGame = damages(game), inDay = damages(two[5]), fields = new Set();
	inGame.push(["played one less", (root) => { root.played -= 1; }], ["played one more", (root) => { root.played += 1; }]);
	inDay.push(["day of another", (root) => { root.day = 4; }], ["latest not the runs'", (root) => { root.latest = root.latest === "won" ? "lost" : "won"; }], ["runs tied", (root) => { root.runs = [3, 3]; }]);
	for (const [what, change] of inGame) {
		const saved = all();
		change(saved.game);
		const { game: kept, problem, days: left } = read(saved);
		must(`game.${what}: the game, the problem and the days`, [kept, problem, whole(left)], [null, GAME_LOST, whole(two)]);
		fields.add(what.split(" ")[0].replace(/\d+/g, "*"));
	}
	for (const [what, change] of inDay) {
		const saved = all();
		change(saved.days[5]);
		const { game: kept, problem, days: left } = read(saved);
		must(`day 5's ${what}: the day, the problem, the other day and the game`, [5 in left, problem, whole(left[2]), whole(kept)], [false, DAYS_LOST, whole(two[2]), whole(game)]);
	}
	for (const version of [undefined, null, "1", -1, .5, true]) must(`version ${version}: the game, the problem and the days`, (({ game: kept, problem, days: left }) => [kept, problem, whole(left)])(read({ ...all(), version })), [null, GAME_LOST, whole(two)]);
	for (const wrong of [undefined, null, 5, "x", []]) must(`days ${wrong}: the days, the problem and the game`, (({ game: kept, problem, days: left }) => [whole(left), problem, whole(kept)])(read({ ...all(), days: wrong })), ["{}", DAYS_LOST, whole(game)]);
	for (const wrong of [undefined, 5, "x", []]) must(`game ${wrong}: the game, the problem and the days`, (({ game: kept, problem, days: left }) => [kept, problem, whole(left)])(read({ ...all(), game: wrong })), [null, GAME_LOST, whole(two)]);
	return [fields.size > 30 && inDay.length > 50, `${inGame.length} in the game, in ${fields.size} fields, and ${inDay.length} in a finished day`];
}));

// ---- U9: another day asks first ----
row("U9 the heading over the days is \"Pick a day\", and over the question the unfinished day's own number", told(() => {
	const room = openPage(FOLDER, "?seed=heading");
	// Day 3 left for day 5, then day 6 left for day 2: the number is the unfinished day's, not the asked one's.
	for (const [left, asked] of [[3, 5], [6, 2]]) {
		enter(room, left);
		playOut(room, { hands: HANDS, until: midAtBat });
		logo(room);
		must(`the list with day ${left} unfinished`, listOf(room).heading, "Pick a day");
		listDo(room, { day: String(asked) });
		must(`day ${asked} picked`, listOf(room).heading, `Day ${left} is not finished`);
		listDo(room, { do: "start" });
		logo(room);
		must(`the list after day ${asked} was started`, listOf(room).heading, "Pick a day");
	}
	return [true, "two unfinished days, each asked about once"];
}));
row("U9 another day asks before an unfinished one is lost: \"Go on\" opens that one at once as he left it, the phone's Back leaves the save as it was, \"Erase and start\" drops it", told(() => {
	const room = openPage(FOLDER, "?seed=asks"), history = room.look("history"), { back } = history, coming = [];
	// As in a browser, a step back is taken a moment later, and not within the press that asked for it.
	history.back = () => coming.push(back);
	const arrive = () => coming.splice(0).forEach((step) => step()), leave = () => { logo(room); arrive(); };
	const text = () => room.storage.texts[KEY], step = () => room.look("history.state");
	history.pushState({ group: "days" }, "");
	leave();
	enter(room, 3);
	playOut(room, { hands: HANDS, until: midAtBat });
	const { inning, runs } = fullOf(room).state.game, before = standing(room), kept = text();
	leave();
	const going = `Day 3 Inning ${inning} ${runs.join("–")} · Go on`, ASKED = "Starting day 5 erases your day 3 game. Erase and start Go on with day 3";
	const listed = (what) => { must(what, listOf(room).rows, DAYS.map((day) => day === 3 ? going : `Day ${day}`)); must(`${what}, the save`, text(), kept); };
	const ask = (what) => { listDo(room, { day: "5" }); must(what, [listOf(room).said, text(), room.look("menu").open], [ASKED, kept, true]); };
	listed("the list with an unfinished day");
	ask("day 5 picked");
	must("the colors of the two signs", [...room.find("day-detail").innerHTML.matchAll(/class="action ?(\w*)" data-do="(\w+)"/g)].map(([, tone, what]) => `${what} ${tone}`.trim()), ["start erase", "resume"]);
	listDo(room, { do: "resume" });
	must("day 3 gone on with: the menu, the day and the tab's step", [room.look("menu").open, fullOf(room).day, step()], [false, 3, { mode: "slow", day: 3 }]);
	must("day 3 gone on with: as he left it", difference(standing(room), before), "");
	leave();
	must("the step of the tab one back from day 3", whole(step()), whole({ group: "days" }));
	listed("after it was gone on with and left");
	ask("day 5 picked again");
	history.back();
	arrive();
	listed("after the phone's Back");
	must("the step of the tab after Back", whole(step()), whole({ group: "days" }));
	enter(room, 3);
	must("day 3 picked: it goes on, unasked", difference(standing(room), before), "");
	leave();
	ask("day 5 picked a third time");
	listDo(room, { do: "start" });
	must("day 5 started", [fullOf(room).day, fullOf(room).state.log.length, savedIn(room).game.day, savedIn(room).game.his.length], [5, 0, 5, 0]);
	leave();
	must("the step of the tab one back from day 5", whole(step()), whole({ group: "days" }));
	must("the list with a day he has seen no pitch of", listOf(room).rows, DAYS.map((day) => `Day ${day}`));
	// Untouched, though its first lines have gone by.
	enter(room, 5);
	boxMove(room, "step");
	leave();
	enter(room, 5);
	must("an untouched game goes on", fullOf(room).state.log.length, 1);
	boxMove(room, "skip");
	boxMove(room, "step");
	deckDo(room, "step");
	leave();
	enter(room, 6);
	must("day 6 over an untouched day 5, its first pitch not thrown yet: unasked", [fullOf(room).day, room.look("menu").open], [6, false]);
	boxMove(room, "skip");
	boxMove(room, "step");
	deckDo(room, "step");
	room.wait(RELEASE_MS);
	leave();
	listDo(room, { day: "7" });
	must("day 7 over day 6 with its first pitch in the air", listOf(room).said, "Starting day 7 erases your day 6 game. Erase and start Go on with day 6");
	listDo(room, { do: "resume" });
	playOut(room);
	leave();
	enter(room, 7);
	must("day 7 over a finished day 6: unasked", [fullOf(room).day, room.look("menu").open], [7, false]);
	leave();
	enter(room, 6);
	must("a finished day picked again starts anew", [fullOf(room).day, fullOf(room).state.log.length], [6, 0]);
	return [true, going];
}));

row("U9 left between two at-bats, one of his over and none under way: another day asks too", told(() => {
	const room = openPage(FOLDER, "?seed=between");
	enter(room, 3);
	playOut(room, { until: (one) => { const { log, trip } = fullOf(one).state; return !trip.scores.length && log.some(({ scores }) => scores); } });
	const kept = room.storage.texts[KEY];
	must("where he leaves", waitsOf(room), "scripted");
	logo(room);
	listDo(room, { day: "5" });
	must("day 5 picked", [listOf(room).said, room.look("menu").open, room.storage.texts[KEY]], ["Starting day 5 erases your day 3 game. Erase and start Go on with day 3", true, kept]);
	return [true, listOf(room).said];
}));

// ---- G3: the finished days ----
row("G3 a day finished again: the first result stays, the newest is shown, and the hitting is the one in force at the end", told(() => {
	const room = openPage(FOLDER, "?seed=twice"), seen = new Set();
	let scored = 0, clutched = 0;   // the days he scored in, and those with clutch points
	for (const day of DAYS) {
		let first = null;
		for (const time of [0, 1, 2]) {
			// Alternate strikeouts with correctly timed swings at strikes to exercise both changes of result.
			const strikes = (day + time) % 2 === 0, hands = strikes ? [{ act: "take" }] : [HANDS[0]];
			const hitting = "new";
			enter(room, day);
			playOut(room, { hands, strikes });
			const { log, game: { runs } } = fullOf(room).state, his = log.filter(({ scores }) => scores), latest = runs[HOME] > runs[AWAY] ? "won" : "lost";
			first ??= latest;
			if (latest !== first) seen.add(`${first}, then ${latest}`);
			const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length, score = Math.round(mean(his.map(({ scores }) => mean(scores))));
			// His runs are those the final screen tells: "1 driven in · 2 runs". It says nothing of none.
			const [, yours] = room.find("full-game").innerHTML.match(/<div class="card yours">.*?<p>(.*?)<\/p>/) ?? [];
			must(`day ${day}, time ${time + 1}, his day on the final screen`, typeof yours, "string");
			const r = Number(yours.match(/(\d+) runs?\b/)?.[1] ?? 0);
			scored += r > 0;
			const clutch = Number(room.find("full-game").innerHTML.match(/ \/ 100<\/small><span class="clutch">\+(\d+) clutch</)?.[1] ?? 0);
			clutched += clutch > 0;
			const line = Object.fromEntries(LINE.map((stat) => [stat, stat === "r" ? r : his.reduce((sum, one) => sum + one.line[stat], 0)])), want = { day, version: 1, first, latest, runs, line, score, hitting, clutch };
			const names = Object.keys(want), sorted = (one) => names.map((name) => `${name} ${whole(JSON.parse(JSON.stringify(one[name])))}`).join(", ");
			must(`day ${day}, time ${time + 1}, on the phone`, sorted(savedIn(room).days[day]), sorted(want));
			must(`day ${day}, time ${time + 1}, after the page is loaded again`, room.refresh().look("fullGame").finished[day].hitting, hitting);
			logo(room);
			must(`day ${day}, time ${time + 1}, in the list`, listOf(room).rows[day - 1], `Day ${day} ${resultIn(runs)}`);
		}
	}
	return [seen.size === 2 && scored > 0 && clutched > 0, `${[...seen].join("; ")}; he scored in ${scored} of the days, ${clutched} with clutch points`];
}));
row("G3 the page closed with the pitch in the air that ends the game: the day has its result then, and not before, because he may still swing; also a day finished before with another result", told(() => {
	const DAY = 5, SEEDS = 60, mets = [1, 2].map(() => ({ "as he lets go": 0, "after his swing": 0, "swung at after all": 0 }));   // one for each of BEFORE
	// What the phone has of the day before: nothing, or a loss no game here ends with.
	const BEFORE = [{}, { [DAY]: { ...FINISHED[2], day: DAY, first: "lost", latest: "lost", runs: [40, 0] } }];
	// He takes until two strikes and then swings at everything, on top of the ball. Few days end with him at bat, so games are played until each moment came up.
	const lastSwing = ({ game, look }) => game.strikes < 2 ? { act: "take" } : TOPPED[look("fullGame.number") % TOPPED.length];
	for (const [i, earlier] of BEFORE.entries()) for (let n = 1, met = mets[i]; n <= SEEDS && Object.values(met).includes(0); n++) {
		const seed = `last-${n}`;
		const room = openPage(FOLDER, `?seed=${seed}`, phone({ [KEY]: JSON.stringify({ version: 1, days: earlier, game: null }) })), { replay } = room.look("GameSave");
		let ends = false;
		const closed = (when) => () => {
			const now = replay(savedIn(room).game), tab = { steps: [{ state: { mode: "slow", day: DAY }, href: "https://count.example/" }], at: 0 };
			if (when === "after his swing" && ends) met["swung at after all"] += 1;
			ends = now.game.over;
			if (!ends) return;
			must(`${when}, the finished days`, savedIn(room).days, earlier);
			const told = `Day ${DAY} ${resultIn(now.game.runs)}`, again = openPage(FOLDER, "", phone({ ...room.storage.texts }), tab), menu = openPage(FOLDER, "", phone({ ...room.storage.texts }));
			must(`${when}, loaded again: the screen and the runs`, [again.look("document.body.dataset.gameScreen"), whole(fullOf(again).state.game.runs)], ["final", whole(now.game.runs)]);
			for (const one of [again, menu]) must(`${when}, the result on the phone`, [savedIn(one).days[DAY]?.hitting, savedIn(one).days[DAY]?.runs, savedIn(one).days[DAY]?.score], ["new", now.game.runs, room.look("ResultPoints").day(now.log.filter(({ scores }) => scores).map(({ scores }) => scores))]);
			must(`${when}, opened on the menu`, listOf(menu).rows[DAY - 1], told);
			met[when] += 1;
		};
		enter(room, DAY);
		playOut(room, { hands: lastSwing, strikes: true, air: closed("as he lets go"), swung: closed("after his swing") });
		must("the day at its end", savedIn(room).days[DAY].runs, fullOf(room).state.game.runs);
	}
	return metAll(Object.fromEntries(Object.keys(mets[0]).map((what) => [what, Math.min(...mets.map((met) => met[what]))])), Object.keys(mets[0]));
}));
row("G3 New judges the day with either setting kept and an older Standard result stays", told(() => {
	// The names in hitting-choice.js, the select of the settings, and what the address can ask for.
	const [, names] = readText(join(FOLDER, "page/main/hitting-choice.js")).match(/const (NEW = '.*);/) ?? [], open = (search) => openPage(FOLDER, search).look("hittingChoice").value;
	const inCode = [...(names ?? "").matchAll(/'([^']*)'/g)].map(([, value]) => value), wanted = whole(["new", "standard"]), sorted = (values) => whole([...new Set(values)].sort());
	const earlier = { ...FINISHED[2], day: 3, hitting: "standard" };
	const room = openPage(FOLDER, "?seed=hitting", phone({ [KEY]: JSON.stringify({ version: 1, days: { 3: earlier }, game: null }) })), { options } = room.find("hitting");
	must("the names in the code, in the settings and by the address", [sorted(inCode), sorted(options), sorted([open("?contact=new"), open("?contact=old"), open("")])], [wanted, wanted, wanted]);
	for (const [i, value] of options.entries()) {
		room.choose("hitting", value);
		enter(room, i + 1);
		playOut(room);
		const again = room.refresh();
		must(`finished with ${value} kept: read back`, [fullOf(again).finished[i + 1]?.hitting, fullOf(again).problem], ["new", null]);
		must("earlier day", savedIn(again).days[3], earlier);
		logo(room);
		must("back at the menu", room.look("hittingChoice").value, value);
	}
	return [options.length === 2, options.join(", ")];
}));

// ---- T18, T19, T23 to T26: two tabs on one phone ----
const MOVED = "This game went on in another tab. Here it is as your phone has it now.";
// A tab on the day board, on `storage`. As in a browser, a step back or forward is taken a moment later, once `arrive` is called.
function tabOf(storage, search = "?seed=tabs") {
	const room = openPage(FOLDER, search, storage), history = room.look("history"), coming = [];
	for (const way of ["back", "forward"]) {
		const step = history[way];
		history[way] = () => coming.push(step);
	}
	const arrive = () => { while (coming.length) coming.shift()(); };
	if (!room.look("menu.open")) logo(room);
	history.pushState({ group: "days" }, "");
	return { ...room, history, arrive, leave() { logo(room); arrive(); } };
}
const unfinishedIn = (room) => { const { log, trip } = fullOf(room).state; return `day ${fullOf(room).state.day}, ${log.length} at-bats, ${trip.scores.length} pitches`; };
const phoneHas = ({ texts }) => { const { days, game } = JSON.parse(texts[KEY]); return `finished ${Object.keys(days).join(" ") || "none"}; day ${game?.day}, ${game?.played} at-bats, ${game?.his.length} of his`; };
// Until one more at-bat of his is over and the next one has a pitch.
const oneMore = (room) => { const mine = () => fullOf(room).state.log.filter(({ scores }) => scores).length, before = mine(); return (one) => mine() > before && midAtBat(one); };
// Where a tab stands: on the list or in a game, and all that may be left behind of the game it was in.
const whereIs = ({ look, find, game, history }) => ({ menu: look("menu.open"), "a full game": look("fullGame").on, "its screen": !find("full-game").hidden, "the screen's name": look("document.body.dataset.gameScreen") ?? "none",
	"the pitch": game.pitch && "in the air", "a frame asked for": game.frame, step: history.state });
const ON_THE_LIST = { menu: true, "a full game": false, "its screen": false, "the screen's name": "none", "the pitch": null, "a frame asked for": 0, step: { group: "days" } };
// The tab is on the list with `line` over it, the list is the one a tab opened now has, and the phone still has `text`.
function onTheList(what, room, line, text) {
	must(`${what}: the save on the phone`, phoneHas(room.storage), phoneHas({ texts: { [KEY]: text } }));
	must(`${what}: its text`, room.storage.texts[KEY] === text, true);
	must(`${what}: where he is`, whereIs(room), ON_THE_LIST);
	const list = listOf(room), { problem, heading } = list, now = listOf(tabOf(phone({ [KEY]: text })));
	must(`${what}: the line`, problem, line);
	must(`${what}: the day the board is open on`, list.on, now.on);
	must(`${what}: the list`, [heading, ...list.rows], ["Pick a day", ...now.rows]);
	must(`${what}: errors`, room.errors, []);
}
row("T18 a day finished in one tab and another begun there: both are still on the phone after the older tab plays, which asks for nothing it has not read", told(() => {
	const store = phone(), old = tabOf(store), fresh = tabOf(store);
	enter(fresh, 1);
	playOut(fresh);
	fresh.leave();
	enter(fresh, 3);
	playOut(fresh, { hands: HANDS, until: midAtBat });
	fresh.leave();
	const text = store.texts[KEY], has = phoneHas(store);
	enter(old, 2);
	if (!old.look("menu.open")) playOut(old, { until: midAtBat });
	must("after day 2 is picked in the older tab, the phone has", phoneHas(store), has);
	old.arrive();
	onTheList("day 2 picked", old, MOVED, text);
	listDo(old, { day: "2" });
	must("day 2 picked again: the question, for a game he now sees", listOf(old).heading, "Day 3 is not finished");
	listDo(old, { do: "resume" });
	must("day 3 goes on in the older tab", unfinishedIn(old), unfinishedIn(tabOnGame(store, 3)));
	playOut(old);
	old.leave();
	must("the line once a day has started", listOf(old).problem, null);
	// The newer tab has not seen day 3 end: its next day goes beside that result.
	listDo(fresh, { day: "4" });
	listDo(fresh, { do: "start" });
	fresh.arrive();
	must("day 4 started over a day 3 that is over by now: the newer tab's list", listOf(fresh).rows.slice(0, 4), ["Day 1", "Day 2", "Day 3", "Day 4"].map((name, i) => i % 2 ? name : `${name} ${resultIn(savedIn(old).days[i + 1].runs)}`));
	enter(fresh, 4);
	playOut(fresh);
	must("the finished days on the phone", Object.keys(savedIn(fresh).days), ["1", "3", "4"]);
	return [true, `${has}; at the end finished ${Object.keys(savedIn(fresh).days)}`];
}));
row("T19 a page loaded again on day 2 while the phone has an unfinished day 5: day 5 stays, and he sees the day board", told(() => {
	let steps = 0;
	for (const search of ["?seed=tabs", "?mode=slow&seed=tabs"]) {
		const store = phone(), old = tabOf(store, search);
		enter(old, 2);
		const fresh = tabOf(store);
		enter(fresh, 5);
		playOut(fresh, { until: midAtBat });
		const text = store.texts[KEY], { length } = old.history, again = old.refresh();
		must(`${search}, loaded again: the phone has`, phoneHas(store), phoneHas({ texts: { [KEY]: text } }));
		onTheList(`${search}, loaded again`, { ...again, history: again.look("history") }, null, text);
		must(`${search}: the steps of the tab`, again.look("history.length"), length);
		steps += length;
	}
	return [steps > 0, "day 5 kept, from a plain address and from one that names the mode"];
}));
// A tab that has gone on with the phone's day `day`.
function tabOnGame(store, day) {
	const room = tabOf(store);
	enter(room, day);
	return room;
}
row("T23 the older tab goes on after another has: at the release, the swing, the end of his time, the end of a take, an undecided play, a line and Skip nothing is written, and he is on the list with its line", told(() => {
	// The older tab up to the moment, then what it does once the newer one has moved the game on.
	const inTheAir = (room) => { deckDo(room, "step"); room.wait(RELEASE_MS); }, atBat = (room) => { boxMove(room, "skip"); boxMove(room, "step"); };
	const run = (room) => { for (let i = 0; i < 4000 && !room.look("menu.open") && room.game.phase !== "review"; i++) room.wait(FRAME_MS); };
	const swings = (room) => { slowDown(room); pick(room, HANDS[0]); act(room, { act: "swing" }); };
	const MOMENTS_LEFT = {
		"as he lets go": [atBat, inTheAir],
		"at the swing": [(room) => { atBat(room); inTheAir(room); }, swings],
		"when his time runs out": [(room) => { atBat(room); inTheAir(room); slowDown(room); pick(room, HANDS[0]); }, run],
		"at the end of a take": [(room) => { atBat(room); inTheAir(room); slowDown(room); act(room, { act: "take" }); }, run],
		"when a play is undecided": [(room) => { atBat(room); inTheAir(room); swings(room); Object.assign(room.game, { play: { ...room.game.play, ruling: "error" } }); }, (room) => room.look("finishPitch")()],
		"at a line": [() => {}, (room) => boxMove(room, "step")],
		"at Skip": [() => {}, (room) => boxMove(room, "skip")],
	};
	for (const [when, [reach, act]] of Object.entries(MOMENTS_LEFT)) {
		const store = phone(), old = tabOnGame(store, 3);
		reach(old);
		const fresh = tabOnGame(store, 3);
		playOut(fresh, { until: oneMore(fresh) });
		const text = store.texts[KEY];
		act(old);
		must(`${when}, the phone has`, phoneHas(store), phoneHas({ texts: { [KEY]: text } }));
		old.arrive();
		onTheList(when, old, MOVED, text);
		enter(old, 3);
		must(`${when}, day 3 picked: the newer tab's game`, unfinishedIn(old), unfinishedIn(fresh));
	}
	return [true, Object.keys(MOMENTS_LEFT).join(", ")];
}));
row("T23 both tabs in turn on one day, to its end: each goes on from where the other left, no at-bat is lost or played twice, and no pitch that counted comes again", told(() => {
	const store = phone(), tabs = [tabOf(store), tabOf(store)], counted = [], numberOf = (room) => fullOf(room).number;
	let turns = 0, told = 0, state = null;
	while (!(state?.game.over)) {
		if (turns > 40) throw new Error("the day does not end");
		const room = tabs[turns++ % 2];
		if (room.look("menu.open")) {
			// The list it opened with knows nothing of the other tab's game yet.
			enter(room, 3);
			room.arrive();
			if (room.look("menu.open")) enter(room, 3);
		} else {
			// It still shows the game as it left it: the first thing he does there leads to the list.
			boxMove(room, "step");
			if (!room.look("menu.open")) { deckDo(room, "step"); room.wait(RELEASE_MS); }
			must(`turn ${turns}: on the list`, room.look("menu.open"), true);
			room.arrive();
			must(`turn ${turns}: the line`, listOf(room).problem, MOVED);
			told += 1;
			enter(room, 3);
		}
		if (state) must(`turn ${turns}: the game he goes on with`, unfinishedIn(room), `day 3, ${state.log.length} at-bats, ${state.trip.scores.length} pitches`);
		const mine = () => fullOf(room).state.log.filter(({ scores }) => scores).length, before = mine();
		playOut(room, { air: () => counted.push(numberOf(room)), until: (one) => mine() > before && !one.find("full-game").hidden });
		({ state } = fullOf(room));
	}
	must("numbers of pitches that counted, thrown twice", counted.filter((number, i) => counted.indexOf(number) !== i), []);
	must("the pitches the game has", counted.length, state.log.reduce((sum, { scores = [] }) => sum + scores.length, 0));
	return [turns > 2 && told > 0, `${turns} turns, ${told} times led to the list, ${counted.length} pitches`];
}));
row("T24 a day that does not start, by a sign, by \"Go on\", from the question, by Forward and by Play again: the list with its line, no game, no Practice, and no new step", told(() => {
	const begin = (store, day) => { const room = tabOf(store); listDo(room, { day: String(day) }); if (listOf(room).heading !== "Pick a day") listDo(room, { do: "start" }); playOut(room, { until: oneMore(room) }); return room; };
	const WAYS = {
		"a sign": [() => {}, 5, (room) => listDo(room, { day: "2" })],
		"Go on": [(room) => { enter(room, 3); playOut(room, { until: midAtBat }); room.leave(); }, 5, (room) => listDo(room, { day: "3" })],
		"the question": [(room) => { enter(room, 3); playOut(room, { until: midAtBat }); room.leave(); listDo(room, { day: "2" }); must("the question", listOf(room).heading, "Day 3 is not finished"); }, 3, (room) => listDo(room, { do: "start" })],
		"Forward": [(room) => { enter(room, 2); room.history.back(); room.arrive(); }, 5, (room) => { room.history.forward(); room.arrive(); }],
		"Play again": [(room) => { enter(room, 2); playOut(room); }, 5, (room) => boxMove(room, "again")],
	};
	for (const [way, [reach, day, start]] of Object.entries(WAYS)) {
		const store = phone(), old = tabOf(store);
		reach(old);
		const { length } = old.history;
		begin(store, day);
		const text = store.texts[KEY];
		start(old);
		must(`${way}, the phone has`, phoneHas(store), phoneHas({ texts: { [KEY]: text } }));
		old.arrive();
		onTheList(way, old, MOVED, text);
		must(`${way}: the steps of the tab`, old.history.length, length);
	}
	return [true, Object.keys(WAYS).join(", ")];
}));
row("T10 the board opens on the unfinished day, else the first not played, else day 1, each time from the top; a day he pressed stays until he leaves the board, and through the question and Back, after a refresh too", told(() => {
	const room = tabOf(phone(), "?seed=opens-on"), show = room.look("showGroup"), face = room.find("days-heading").parentElement;
	const opens = (what, act, day, button) => { face.scrollTop = 250; act(); must(`${what}: the day and its button`, listOf(room).on, [day, button]); must(`${what}: how far it is scrolled`, face.scrollTop, 0); };
	const press = (day) => pressButton(room.find("day-tabs"), { day: String(day) }), again = () => { show("count"); show("days"); };
	opens("nothing played", again, 1, "Play");
	opens("day 4 pressed", () => press(4), 4, "Play");
	opens("the board left and opened again", again, 1, "Play");
	enter(room, 1);
	playOut(room);
	opens("day 1 over", () => room.leave(), 2, "Play");
	enter(room, 3);
	playOut(room);
	opens("day 3 over too", () => room.leave(), 2, "Play");
	enter(room, 5);
	playOut(room, { until: midAtBat });
	opens("day 5 left under way", () => room.leave(), 5, "Go on");
	opens("day 1 pressed", () => press(1), 1, "Play again");
	pressButton(room.find("day-detail"), { do: "play" });
	must("the question is up", [listOf(room).heading, listOf(room).on], ["Day 5 is not finished", ["Erase and start | Go on with day 5"]]);
	const reloaded = room.refresh();
	must("loaded again on the question", listOf(reloaded).heading, "Day 5 is not finished");
	reloaded.look("history").back();
	must("Back from it", [listOf(reloaded).heading, listOf(reloaded).on], ["Pick a day", [1, "Play again"]]);
	opens("Back from the question", () => { room.history.back(); room.arrive(); }, 1, "Play again");
	opens("the board left and opened again with day 5 under way", again, 5, "Go on");
	// A day finished while another was pressed before it.
	press(6);
	listDo(room, { day: "5" });
	playOut(room);
	opens("day 5 over", () => room.leave(), 2, "Play");
	const all = tabOf(phone({ [KEY]: JSON.stringify({ version: 1, days: Object.fromEntries(DAYS.map((day) => [day, { ...FINISHED[2], day }])), game: null }) }));
	must("all seven finished", listOf(all).on, [1, "Play again"]);
	const lost = tabOf(phone({ [KEY]: JSON.stringify({ version: 1, days: { 1: { ...FINISHED[2], day: 1, latest: "lost", runs: [2, 1] } }, game: null }) }));
	must("day 1 lost", listOf(lost).on, [2, "Play"]);
	return [true, "12 openings"];
}));
row("T11 each state of a day on its tab and on the board, by hand: not played, won, lost, under way between two at-bats and in one, and a finished day under way again", told(() => {
	const line = { ...FINISHED[2].line, ab: 5, h: 3, hr: 2, d: 2, t: 0 }, day = (n, more) => ({ ...FINISHED[2], day: n, line, score: 68, ...more });
	const days = { 1: day(1, { latest: "won", runs: [5, 10], clutch: 12 }), 2: day(2, { latest: "lost", runs: [10, 8], clutch: 0 }), 3: day(3, { latest: "won", runs: [1, 2], clutch: 4 }), 4: day(4, { latest: "won", runs: [3, 4] }) };
	delete days[4].clutch;
	const { game } = JSON.parse(TEXT), open = (now) => opened(JSON.stringify({ version: 1, days, game: now })), room = open(game), { state } = fullOf(room), { inning, runs } = state.game;
	const NOTE = "A new result replaces this one.", HIT = "3 for 5, 2 homers, 2 doubles", TH = ["", "1st", "2nd", "3rd", "4th", "5th"], his = game.his.length;
	must("the sample: day 3, in an at-bat", [game.day, game.trip.scores.length > 0, his > 0], [3, true, true]);
	logo(room);
	must("the tabs", boardOf(room).tabs, [[1, "Won", "Day 1, Won", "won"], [2, "Lost", "Day 2, Lost", "lost"], [3, `Inn. ${inning}`, `Day 3, inning ${inning}`, "going"], [4, "Won", "Day 4, Won", "won"],
		[5, "", "Day 5", "new"], [6, "", "Day 6", "new"], [7, "", "Day 7", "new"]]);
	const WANT = {
		1: [`Facing ${fullOf(room).pitcher({ day: 1 }).name} · Crafty`, "5–10", "Final Won", `${HIT} Day score 68 / 100 +12 clutch`, NOTE, "Play again"],
		2: [`Facing ${fullOf(room).pitcher({ day: 2 }).name} · Painter`, "10–8", "Final Lost", `${HIT} Day score 68 / 100`, NOTE, "Play again"],
		3: [`Facing ${fullOf(room).pitcher({ day: 3 }).name} · Power`, runs.join("–"), `Inning ${inning}`, `You are in your ${TH[his + 1]} at-bat`, "", "Go on"],
		4: [`Facing ${fullOf(room).pitcher({ day: 4 }).name} · Chaser`, "3–4", "Final Won", `${HIT} Day score 68 / 100`, NOTE, "Play again"],
		5: [`Facing ${fullOf(room).pitcher({ day: 5 }).name} · Ground ball`, "–––", "Not played", "You bat 9th for the Herons", "", "Play"],
	};
	for (const [n, want] of Object.entries(WANT)) {
		pressButton(room.find("day-tabs"), { day: n });
		const { picked, title, pitcher, runs: board, stands, his: own, note, button } = boardOf(room);
		must(`day ${n}`, [picked, title, pitcher, board, stands, own, note, button], [[Number(n)], `Day ${n}`, ...want]);
	}
	// The same game before the first pitch of that at-bat.
	const { trip } = game, before = open({ ...game, memory: game.memory.slice(0, game.memory.length - trip.scores.length), trip: { balls: 0, strikes: 0, kinds: [], scores: [] } });
	logo(before);
	must("between two at-bats", [boardOf(before).his, boardOf(before).button], [`Your ${TH[his + 1]} at-bat is next`, "Go on"]);
	return [true, `day 3 in inning ${inning}, ${his} at-bats behind him`];
}));
row("T12 no way starts another day over an unfinished one without the question: every other day, played before or not, and the save stays as it is until \"Erase and start\"", told(() => {
	const { game } = JSON.parse(TEXT), days = { 1: { ...FINISHED[2], day: 1 }, 2: FINISHED[2] }, text = JSON.stringify({ version: 1, days, game }), others = DAYS.filter((day) => day !== game.day);
	for (const day of others) {
		const room = tabOf(phone({ [KEY]: text })), is = (what, want) => must(`day ${day}, ${what}`, [listOf(room).heading, room.look("menu.open"), room.storage.texts[KEY] === text], want);
		pressButton(room.find("day-tabs"), { day: String(day) });
		is("picked", ["Pick a day", true, true]);
		must(`day ${day}: its button`, boardOf(room).button, days[day] ? "Play again" : "Play");
		pressButton(room.find("day-detail"), { do: "play" });
		is("its button pressed", [`Day ${game.day} is not finished`, true, true]);
		listDo(room, { do: "start" });
		must(`day ${day} started`, [savedIn(room).game.day, savedIn(room).game.his.length], [day, 0]);
		must(`day ${day} started, the finished days`, savedIn(room).days, days);
	}
	return [others.length === 6, `${others.length} days`];
}));
row("U9 left by the logo and the day picked again before that step back has come: the tab's step has the day, and loaded again it is on, not Practice", told(() => {
	const room = tabOnGame(phone(), 3);
	playOut(room, { until: midAtBat });
	const before = unfinishedIn(room);
	logo(room);
	listDo(room, { day: "3" });
	room.arrive();
	must("the step", room.history.state, { mode: "slow", day: 3 });
	const again = room.refresh();
	must("loaded again: a full game, and where it stands", [fullOf(again).on, unfinishedIn(again)], [true, before]);
	return [true, before];
}));
// A game as `keep` takes it, one line further than TEXT's.
const further = (n = 1) => { const { game } = JSON.parse(TEXT); return { ...game, number: game.number + n }; };
row("T25 a full phone, which throws on writing and still gives back the old save: never another tab's game, the page's own goes on, and what was not kept is once there is room", told(() => {
	const storage = phone({ [KEY]: TEXT }), { setItem } = storage, book = SAMPLE.look("GameSave").open(storage), day4 = { ...FINISHED[2], day: 4 };
	storage.setItem = () => { throw new Error("the storage is full"); };
	for (const n of [1, 2]) {
		must(`save ${n}: whether it stands`, book.keep(further(n)), true);
		must(`save ${n}: the game in force`, whole(book.game), whole(further(n)));
		must(`save ${n}: read again, another tab's`, [book.read(), whole(book.game)], [false, whole(further(n))]);
	}
	must("a day finished", [book.finish(day4), book.read(), Object.keys(book.days), book.problem], [true, false, ["2", "4"], NOT_SAVING]);
	must("the text on the phone", storage.texts[KEY], TEXT);
	// Another tab finishes day 6, and there is room again.
	storage.texts[KEY] = TEXT.replace('"days":{', `"days":{"6":${JSON.stringify({ ...FINISHED[2], day: 6 })},`);
	storage.setItem = setItem;
	must("a save with room", [book.keep(further(3)), book.problem], [true, null]);
	const { days, game } = JSON.parse(storage.texts[KEY]);
	must("on the phone then", [Object.keys(days), game.number], [["2", "4", "6"], further(3).number]);
	return [true, "two saves and a finished day"];
}));
row("T25 one day finished in two tabs: the newest result is shown and the first one on the phone stays, whichever tab writes next, also when one tab's result was not kept at first", told(() => {
	const won = { ...FINISHED[2], day: 4, latest: "won", runs: [2, 3] }, lost = { ...won, latest: "lost", runs: [3, 2] }, open = (storage) => SAMPLE.look("GameSave").open(storage);
	const day4 = ({ texts }) => { const { first, latest, runs } = JSON.parse(texts[KEY]).days[4]; return `first ${first}, latest ${latest}, ${runs.join("-")}`; };
	const store = phone({ [KEY]: TEXT }), one = open(store), other = open(store);
	must("both finish day 4, and the first tab saves again", [one.finish(won), other.finish(lost), one.keep(further())], [true, true, true]);
	must("day 4 on the phone", day4(store), "first won, latest lost, 3-2");
	// The phone is full for one tab's result, and the other's is kept before there is room for it.
	const full = phone({ [KEY]: TEXT }), { setItem } = full, late = open(full);
	full.setItem = () => { throw new Error("the storage is full"); };
	late.finish(won);
	full.setItem = setItem;
	open(full).finish(lost);
	must("the late tab saves", late.keep(further()), true);
	must("day 4 on the phone, kept late", day4(full), "first lost, latest won, 2-3");
	return [true, "kept at once and kept late"];
}));
row("T26 a page that has read no game, and then one of another version is on the phone: it writes nothing, whatever that game looks like", told(() => {
	const empty = JSON.stringify({ version: 1, days: FINISHED, game: null });
	let tried = 0;
	for (const before of [null, empty]) for (const version of [2, 0]) for (const game of [JSON.parse(TEXT).game, { inning: 4 }]) {
		const storage = phone(before === null ? {} : { [KEY]: before }), book = SAMPLE.look("GameSave").open(storage), text = JSON.stringify({ version, days: FINISHED, game }), what = `version ${version}, a page that read ${before === null ? "nothing" : "no game"}`;
		storage.texts[KEY] = text;
		const answers = [book.keep(further())];
		must(`${what}: the text on the phone`, storage.texts[KEY], text);
		answers.push(book.finish({ ...FINISHED[2], day: 4 }), book.drop(), book.read(), book.keep(further()));
		must(`${what}: what keep, finish, drop, read and keep say, and the text`, [answers, storage.texts[KEY] === text], [[false, false, false, true, false], true]);
		tried += 1;
	}
	return [tried === 8, `${tried} saves`];
}));

// ---- T1 to T3: the clutch points of a finished day ----
row("T1 a game under way goes on from a save of the page before clutch points, and that page can read this one's: version 1, and one more field of a finished day", told(() => {
	const at = whole(fullOf(SAMPLE).state), GAME = ["day", "number", "memory", "played", "his", "trip"], DAY = ["day", "latest", "runs", "line", "score", "hitting", "version", "first"];
	for (const [what, text] of [["an older save", JSON.stringify(withoutClutch(TEXT))], ["this page's", TEXT]]) {
		const room = opened(text), { state, problem } = fullOf(room);
		must(`${what}: the game and the problem`, [whole(state) === at, problem], [true, null]);
		playOut(room, { hands: HANDS, until: oneMore(room) });
		const saved = savedIn(room);
		must(`${what}, played on: the version and the parts`, [saved.version, Object.keys(saved)], [1, ["version", "days", "game"]]);
		must(`${what}, played on: the game's fields`, Object.keys(saved.game).sort(), [...GAME].sort());
		must(`${what}, played on: day 2's fields and its version`, [Object.keys(saved.days[2]).sort(), saved.days[2].version], [[...DAY, ...what === "this page's" ? ["clutch"] : []].sort(), 1]);
	}
	return [Number.isInteger(FINISHED[2].clutch), `day 2 with ${FINISHED[2].clutch} clutch points and without`];
}));
row("T2 a day finished before clutch points: it is in the list, nothing is said, it stays as it is when the page writes, and played again it has them", told(() => {
	const before = withoutClutch(TEXT), room = opened(JSON.stringify(before));
	logo(room);
	must("the list and the message", [listOf(room).rows[1], listOf(room).problem], [`Day 2 ${WON}`, null]);
	enter(room, 3);
	playOut(room);
	must("the day once the page has written", savedIn(room).days[2], before.days[2]);
	enter(room, 2);
	playOut(room);
	must("played again: whole clutch points", Number.isInteger(savedIn(room).days[2].clutch), true);
	must("warnings about the save", room.warnings.filter((one) => one.startsWith("The full game's save")), []);
	// The game that ended a day stays on the phone until another starts. It does not finish an older page's day a second time.
	const ended = withoutClutch(room.storage.texts[KEY]);
	must("its game is over", room.look("GameSave").replay(ended.game).game.over, true);
	must("loaded again with that game on the phone: the day", fullOf(openPage(FOLDER, "", phone({ [KEY]: JSON.stringify(ended) }))).finished[2], ended.days[2]);
	logo(room);
	return [true, listOf(room).rows[1]];
}));
row("T3 clutch points that are no whole number from 0 up: the day stays without them, one warning however often it is read, and nothing in the list", told(() => {
	const BAD = [null, "12", true, -1, .5, [1], {}], two = { ...FINISHED, 5: { ...FINISHED[2], day: 5, clutch: 7 }, 6: { ...FINISHED[2], day: 6 } };
	for (const bad of BAD) {
		const saved = { version: 1, days: structuredClone(two), game: null }, had = SAMPLE.warnings.length;
		saved.days[2].clutch = saved.days[6].clutch = bad;
		const want = structuredClone(two), book = bookOf(SAMPLE, JSON.stringify(saved));
		delete want[2].clutch;
		delete want[6].clutch;
		book.read();
		must(`${JSON.stringify(bad)}: the days and the message`, [whole(book.days), book.problem], [whole(want), null]);
		must(`${JSON.stringify(bad)}: warnings`, SAMPLE.warnings.slice(had).map((one) => one.startsWith("The full game's save: the clutch points of day 2 ")), [true]);
	}
	for (const good of [0, 57]) must(`${good}`, bookOf(SAMPLE, JSON.stringify({ version: 1, days: { 2: { ...FINISHED[2], clutch: good } }, game: null })).days[2].clutch, good);
	return [true, `${BAD.length} values`];
}));

// ---- T27: "Leave game" in Settings ----
// The rule of the page's styles that hides `what`, as it is built: hidden under this mark of the body.
const HIDES = "[data-menu] .settings-controls.leave, body:not([data-full-game]) .leave .in-force { display: none; }";
row("T27 Leave game in every mode, started by its sign and from an address: one press closes Settings and shows the menu, on the step the game was started from; a full game is kept, and its note is for a full game only", told(() => {
	must("the rule of the styles", readText(join(FOLDER, "index.html")).split(HIDES).length - 1, 1);
	const seen = [], openTab = (search) => {
		const room = tabOf(phone(), search), body = room.look("document.body"), marks = new Set();
		body.toggleAttribute = (name, on) => { marks[on ? "add" : "delete"](name); };
		room.leave();   // the menu's mark is on from here
		return { ...room, marks: () => [marks.has("data-menu"), marks.has("data-full-game")] };
	};
	const leaveBySettings = (what, room, full, step) => {
		must(`${what}: the marks of the menu and of a full game`, room.marks(), [false, full]);
		room.press("open-settings");
		must(`${what}: Settings is open`, room.look("settings").open, true);
		const { length } = room.history;
		room.press("leave-game");
		must(`${what}: before the step back has come`, [room.look("menu.open"), room.look("settings").open], [false, true]);
		room.arrive();
		must(`${what}: Settings, the menu, a full game and the marks`, [room.look("settings").open, room.look("menu.open"), room.look("fullGame").on, room.marks()], [false, true, false, [true, false]]);
		must(`${what}: the step, and how many`, [room.history.state, room.history.length], [step, length]);
		must(`${what}: errors`, room.errors, []);
		seen.push(what);
	};
	for (const [from, search] of [["a plain address", "?seed=leave"], ["an address with a mode", "?mode=live&seed=leave"]]) {
		const room = openTab(search);
		for (const mode of ["slow", "live", "derby"]) {
			room.look("enterGame")(mode);
			leaveBySettings(`${mode} by its sign, ${from}`, room, false, { group: "days" });
		}
		enter(room, 3);
		playOut(room, { until: midAtBat });
		const kept = room.storage.texts[KEY], before = standing(room);
		leaveBySettings(`the full game, ${from}`, room, true, { group: "days" });
		must("the full game's save", room.storage.texts[KEY], kept);
		enter(room, 3);
		must("day 3 picked again", difference(standing(room), before), "");
	}
	// Opened in a mode by its address, the page has no step under the game: the menu comes over it, as by the logo.
	for (const mode of ["slow", "live", "derby"]) {
		const room = openPage(FOLDER, `?mode=${mode}&seed=leave`), history = room.look("history"), { back } = history, coming = [];
		history.back = () => coming.push(back);
		const arrive = () => { while (coming.length) coming.shift()(); }, marks = new Set();
		room.look("document.body").toggleAttribute = (name, on) => { marks[on ? "add" : "delete"](name); };
		leaveBySettings(`${mode} from its address`, { ...room, history, arrive, marks: () => [marks.has("data-menu"), marks.has("data-full-game")] }, false, null);
	}
	// Done after it closes the sheet and leaves nothing.
	const room = openTab("?seed=leave");
	room.look("enterGame")("live");
	room.press("open-settings");
	room.press("settings-done");
	room.arrive();
	must("Done: Settings and the menu", [room.look("settings").open, room.look("menu.open")], [false, false]);
	return [seen.length === 11, seen.join(", ")];
}));

// ---- What the other modes leave alone ----
row("G15 Practice, Exhibition and the derby never write the full game's save, with one on the phone and without", told(() => {
	const PITCHES = 4, thrown = new Set();   // so many in each mode, and those that ended
	for (const text of [null, TEXT]) {
		const written = [], storage = phone(text === null ? {} : { [KEY]: text }), { setItem } = storage;
		storage.setItem = (key, value) => { written.push(key); setItem.call(storage, key, value); };
		const room = openPage(FOLDER, "", storage);
		for (const mode of ["slow", "live", "derby", "slow"]) {
			const before = thrown.size;
			room.look("enterGame")(mode);
			for (let i = 0; i < PITCHES; i++) {
				if (mode === "slow") {
					while (!scouts(room)) deckDo(room, "step");
					deckDo(room, "step");
					pick(room, HANDS[0]);
					room.wait(RELEASE_MS);
					slowDown(room);
					act(room, { act: i % 2 ? "swing" : "take" });
				} else {
					// After the last pitch of an at-bat the first press only brings up the next batter.
					room.press("action");
					if (room.game.phase === "ready") room.press("action");
					must(`${mode}, pitch ${i + 1}: after the presses that throw it`, room.game.phase, "windup");
					room.wait(RELEASE_MS);
				}
				room.finish();
				if (room.game.phase === "review") thrown.add(room.game.pitch);
			}
			must(`${mode}: the pitches played to their end`, thrown.size - before, PITCHES);
			logo(room);
		}
		must("the keys written", [written.includes(KEY), storage.texts[KEY] ?? null, written.length > 0], [false, text, true]);
	}
	return [thrown.size > 0, `${thrown.size} pitches`];
}));

console.log(failures.length ? `GAME SAVE: FAIL ${failures.length} of ${passed() + failures.length}` : `GAME SAVE: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

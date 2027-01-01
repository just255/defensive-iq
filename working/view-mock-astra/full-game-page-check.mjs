// node full-game-page-check.mjs [folder] [at-bats]: Work the Count's full game on the page's own code (stand-in-page.mjs), played through its
// own buttons: who bats, how his at-bats end, what is pressed and shown between them, and what the game leaves alone.
// The first word of a row is its case's id. The rules and the seven scripts by themselves are full-game-check.mjs's.
// folder: the page to check, this file's when left out. at-bats: G9 plays until this many with men on.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { AIM_KEY, HITTING_KEY, IN, boxMove, countSwing, openPage, phone, picking, playDay, pressAt, pressButton, putInPlay, seat } from "./stand-in-page.mjs";
import { checker } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? dirname(fileURLToPath(import.meta.url)), WITH_MEN = Number(process.argv[3] ?? 120);
if (!(WITH_MEN > 0)) throw new Error(`"${process.argv[3]}" is not a number of at-bats`);
const { row, passed, failures } = checker(), text = JSON.stringify, same = (a, b) => text(a) === text(b);
const DAYS = [1, 2, 3, 4, 5, 6, 7], AWAY = 0, HOME = 1, HIS_SLOT = 8, ORDER = 9, EMPTY = -1, LINES = 3, FRAME_MS = 16;
const on = (bases) => bases.filter((slot) => slot !== EMPTY);

// ---- The player's hands ----
function open(search = "", storage = undefined) {
	const room = openPage(FOLDER, `?mode=slow&seed=full-game${search}`, storage), deck = room.find("deck"), box = room.find("full-game");
	return { ...room, room, deck, box,
		// By the day board of the menu, from the day's start: an unfinished game is given up first. Going on with one is game-save-check.mjs's.
		enter(day) {
			if (!room.look("menu").open) room.look("toMenu")();
			room.look("fullGame").drop();
			playDay(room, day);
		},
		get state() { return room.look("fullGame.state"); },
		get waits() { return room.look("GameScript.waits(fullGame.state)"); },
		// The buttons of the panel under the field, and of the full game's screen.
		deckDo: (what) => pressButton(deck, { do: what }), boxDo: (what) => boxMove(room, what),
		choosePick: (pick, value) => pressButton(deck, { pick, value }),
		// Open Plays and read the rows, the oldest first; on the screen the newest is.
		get lines() {
			if (box.hidden) return [];
			room.pass(FRAME_MS);   // The first frame after his turn opens the view and enables Plays.
			if (!box.querySelectorAll("button").some(b => b.dataset.do === "list" && !b.disabled)) return [];
			pressButton(box, { do: "list" });
			const list = room.find("play-list");
			if (list.hidden) throw new Error("Plays did not open");
			room.look("playsFromAbove").press();
			return [...list.innerHTML.matchAll(/<p[^>]*><i><svg[^>]*aria-label="(\w+)".*?<\/svg> (\w+)<\/i><span>(.*?)<\/span><b>(.*?)<\/b><\/p>/g)]
				.map(([, half, inning, name, did]) => ({ half, inning, name, did: did.replace(/<[^>]*>/g, "") })).reverse();
		},
		get buttons() { return box.querySelectorAll("button").map(({ dataset }) => dataset.do); } };
}
// Whether the panel under the field shows what he throws, as before each pitch.
const scouts = (at) => at.deck.innerHTML.includes("arsenal");
const RELEASE_MS = 1001;   // the stand-in lets go after 1 s
// Calls `watch` with what makePitch is given for each pitch made from here on, the scouting's among them: theirs have a text for a number.
const watchPitches = ({ look }, watch) => look("(watch) => { const make = makePitch; makePitch = (...given) => { watch(given); return make(...given); }; }")(watch);
// Throws the next pitch, made into `like`, and waits until he may swing.
function throwPitch(at, like = {}) {
	at.deckDo("step");
	Object.assign(at.game.pitch, like);
	at.room.wait(RELEASE_MS);
	for (let i = 0; i < 400 && !picking(at); i++) at.room.wait(FRAME_MS);
	if (!picking(at)) throw new Error("the pitch never slows down");
}
function endPitch(at) {
	at.room.finish();
	if (at.game.phase !== "review") throw new Error("the pitch does not end");
}
// What he does with a pitch he may swing at. `strike`: he takes one made a strike down the middle, so three of them are always a strikeout.
// `take`: he takes it. `bat`: he takes one strike in five and three balls in four, and swings at the rest: named right and aimed at its cell, early,
// on time and late in turn.
function strike({ game, deckDo }) {
	game.pitch.inZone = true;
	deckDo("take");
}
const take = ({ deckDo }) => deckDo("take");
function swing(at) {
	const { game: { pitch } } = at;
	at.choosePick("type", pitch.type.kind);
	at.choosePick("timing", ["early", "middle", "late"][pitch.number % 3]);
	at.room.tap(pitch.crossing, pitch.frameAt - pitch.releaseAt);
	at.deckDo("swing");
}
const bat = (at) => { const { number, inZone } = at.game.pitch; (inZone ? number % 5 : number % 4 === 0) ? swing(at) : take(at); };
// As `bat`, but every other swing is on top of the ball: grounders, and with men on now and then two outs.
const batLow = (at) => {
	const { deck, game: { pitch: { number } } } = at;
	if (number % 2) deck.fire("pointerdown", { target: deck.querySelector(".big-ball"), clientY: 50 - 34 * .4, buttons: 1, pointerId: 1 });   // the drawn ball is 100 high and its spots reach 34 from its middle
	bat(at);
};

// His at-bat, from "Go bat" to the game's screen again. `began` is called before its first pitch, `thrown` as each pitch may be swung at,
// `over` when the at-bat is over and the field still shows its last pitch.
function atBat(at, act, { began, thrown, over } = {}) {
	at.boxDo("step");
	began?.();
	for (let pitches = 0; ; pitches++) {
		if (pitches > 60) throw new Error("the at-bat does not end");
		throwPitch(at);
		thrown?.(pitches);
		act(at);
		endPitch(at);
		if (at.game.result.terminal) break;
		if (!scouts(at)) at.deckDo("step");   // a pitch that did not count goes straight back there
	}
	over?.();
	at.deckDo("step");
}
// The rest of the day. `forward` gets the game to his next at-bat or its end, `his` plays that at-bat.
function playOut(at, his, forward = () => at.boxDo("skip")) {
	for (let turns = 0; at.waits !== "over"; turns++) {
		if (turns > 200) throw new Error("the game does not end");
		if (at.waits === "his") his();
		else forward();
	}
}
const moment = ({ inning, half, outs, bases, runs }) => ({ inning, half, outs, bases, runs });

// ---- G4, G21: who bats, and a day played twice ----
row("G4 every at-bat of his: slot 8 with the mode's ratings, and each man on base under his own name and at his own speed", () => {
	const at = open(), { look, game } = at, wrong = [];
	const ratings = () => { const { contact, timing, power, speed, aggressive } = look("BATTER"); return { contact, timing, power, speed, aggressive }; };
	const practice = ratings(), team = look("GameDays.TEAMS")[HOME].men, pinned = look("order").pinned;
	let atBats = 0, men = 0;
	for (const day of DAYS) {
		at.enter(day);
		playOut(at, () => atBat(at, strike, { began() {
			const inPlay = look("menInPlay()"), slot = look("batterSlot()"), { bases } = at.state.game, say = (what) => wrong.push(`day ${day}, at-bat ${atBats}: ${what}`);
			atBats += 1;
			if (slot !== HIS_SLOT) say(`he is slot ${slot}`);
			if (!same(ratings(), practice) || inPlay.batter !== look("SLUGGER")) say(`at bat ${text(ratings())}, not ${text(practice)}`);
			if (!same(game.bases, bases)) say(`on the field ${text(game.bases)}, not ${text(bases)}`);
			bases.forEach((who, i) => {
				if (who === EMPTY) return;
				men += 1;
				const man = inPlay[`r${i + 1}`], { name, speed } = team[who];
				if (man === look("SLUGGER") || man?.name !== name || man.speed !== speed) say(`on base ${i + 1} ${man?.name} at ${man?.speed}, not ${name} at ${speed}`);
			});
		} }));
	}
	return [pinned === null && atBats > 0 && men > 0 && !wrong.length, `pinned ${pinned}, ${atBats} at-bats, ${men} men on, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});
row("G4 he runs in the scripts at the speed he has on the page", () => {
	const at = open();
	at.enter(DAYS[0]);
	const page = at.look(`manIn(${HIS_SLOT}).speed`), script = at.look("GameDays.TEAMS")[HOME].men[HIS_SLOT].speed;
	return [Number.isFinite(page) && page === script, `${page} and ${script}`];
});
row("G4 a speed moved on a player's card in Exhibition does not change how fast that man runs in the scripts", () => {
	const at = open(), players = at.look("Lineup.PLAYERS"), speeds = () => at.look("GameDays.TEAMS")[HOME].men.slice(0, HIS_SLOT).map(({ speed }) => speed), before = speeds();
	for (const man of players) man.speed = man.speed > 50 ? 1 : 98;   // as the card's slider does (main/player-cards.js)
	const after = speeds();
	return [before.length === HIS_SLOT && before.every(Number.isFinite) && same(after, before), `${after}, before ${before}`];
});
// The man on the mound of days 1 to 7, typed here on purpose: a day whose pitcher changes is another day.
const ON_THE_MOUND = ["dufresne", "mercer", "holloway", "serrano", "brannigan", "dufresne", "holloway"];
row("R4 each day has its own pitcher on the mound, whoever the address asks for, and the card before the first pitch names him", () => {
	const wrong = [];
	for (const search of ["", "&pitcher=mercer", "&pitcher=holloway"]) {
		const at = open(search);
		DAYS.forEach((day, i) => {
			at.enter(day);
			at.pass(20);   // the first frame brings the card
			const { id, name } = at.look("mound.arm.man"), named = at.find("play-card").innerHTML.includes(`: ${name}</p>`);
			if (id !== ON_THE_MOUND[i] || !named) wrong.push(`day ${day}${search}: ${id}, want ${ON_THE_MOUND[i]}${named ? "" : ", and the card names another"}`);
		});
	}
	return [!wrong.length, `${DAYS.length} days at 3 addresses, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});
row("G21 a day played twice with the same results: the same situations, other pitches, and a pitcher who has not seen him", () => {
	const at = open("&mode=live"), { look } = at, wrong = [], kinds = [];
	look("enterGame")("live");
	for (let i = 0; i < 5; i++) {
		at.room.pitch();
		if (at.room.finish().terminal) look("nextAtBat")();
	}
	const exhibition = look("habits").seen.length;
	let atBats = 0, learned = 0;
	for (const day of DAYS) {
		const plays = [1, 2].map((play) => {
			at.enter(day);
			const seen = [look("fullGame").memory.seen.length, look("memoryInForce()").seen.length], first = [];
			if (!same(seen, [0, 0])) wrong.push(`day ${day}, play ${play}: he starts with ${seen} pitches seen`);
			playOut(at, () => atBat(at, strike, { thrown(pitches) {
				const { type: { kind }, x, y } = at.game.pitch;
				if (!pitches) first.push({ kind, place: [x, y] });
			} }));
			learned += look("fullGame").memory.seen.length;
			return { first, log: at.state.log };
		});
		// The first play's results, given to the script by themselves.
		const script = look("GameScript"), results = plays[0].log.filter(({ scores }) => scores);
		let fed = script.start(day);
		while (script.waits(fed) !== "over") {
			if (script.waits(fed) === "scripted") fed = script.next(fed);
			else { const { play, words, scores, line } = results.shift(); fed = script.his(fed, play, words, { scores, line }); }
		}
		const [one, two, three] = [...plays, fed].map(({ log }) => log.map(({ before }) => moment(before)));
		if (!same(one, two) || !same(one, three)) wrong.push(`day ${day}: the situations differ`);
		const [a, b] = plays.map(({ first }) => first);
		if (!a.length || a.some(({ place }, i) => same(place, b[i]?.place))) wrong.push(`day ${day}: a first pitch in the same place twice`);
		if (!same(a.map(({ kind }) => kind), b.map(({ kind }) => kind))) kinds.push(day);
		atBats += a.length;
	}
	return [exhibition > 0 && learned > 0 && kinds.length > 0 && !wrong.length,
		`${exhibition} pitches seen in Exhibition, ${learned} in the full games, ${atBats} at-bats twice, first kinds differ on days ${kinds}, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});

row("G21 the throw and every scouting pitch are made with this game's memory of him, not with what Exhibition taught", () => {
	const at = open("&mode=live"), { look } = at, EXHIBITION = 5, wrong = [], made = { "the throw": 0, scouting: 0 };
	look("enterGame")("live");
	for (let i = 0; i < EXHIBITION; i++) {
		at.room.pitch();
		if (at.room.finish().terminal) look("nextAtBat")();
	}
	at.enter(DAYS[0]);
	let thrown = 0;   // pitches of this game he has seen the end of
	watchPitches(at, ([, , number, , , , , known]) => {
		const what = typeof number === "number" ? "the throw" : "scouting", seen = known?.seen.length;
		made[what] += 1;
		if (seen !== thrown) wrong.push(`${what} after ${thrown} pitches: made with ${seen}`);
	});
	for (let atBats = 0; atBats < 2; atBats++) {
		at.boxDo("skip");
		atBat(at, (now) => { strike(now); thrown += 1; });
	}
	// Three strikes twice, and 240 scouting pitches or more before each.
	return [look("habits").seen.length === EXHIBITION && made["the throw"] === 6 && made.scouting > 6 * 200 && !wrong.length,
		`${made["the throw"]} throws, ${made.scouting} scouting pitches, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});

// ---- G10, G11: what a result of his is worth, and what it puts on the board ----
// His first at-bat of a day, put at `moment` ({ inning, outs, bases, runs }) and ended by `end`: a ball in play as putInPlay takes it, or
// "walk". Gives the panel's Result points, the board after it, whether the game is over, and the runs he drove in.
function endAtBat(at, moment, end) {
	at.enter(DAYS[0]);
	at.boxDo("skip");
	Object.assign(at.state.game, moment);
	at.boxDo("step");
	at.deckDo("step");
	at.room.wait(RELEASE_MS);
	if (end === "walk") {
		at.game.balls = 3;
		at.game.pitch.inZone = false;
		at.look("finishPitch")();
	} else putInPlay(at.room, end);
	const { log, game: { runs, over } } = at.state, { play, line } = log.at(-1), { inning, outs, bases, runs: [away, home] } = moment;
	if (at.waits === "his" || !same([log.at(-1).before.inning, log.at(-1).before.outs], [inning, outs])) throw new Error("the at-bat is not the one asked for");
	if (!at.look("GameEndings").covers(outs, bases, HIS_SLOT, play)) throw new Error(`no at-bat ends so: ${text(play)} from ${outs} out, ${text(bases)}, ${away}-${home}`);
	return { points: Number(at.deck.innerHTML.match(/<span>Result<\/span><em>[^<]*<\/em><b>(\d+)\/20<\/b>/)[1]), board: runs, over, driven: line.rbi };
}
const NOBODY = [EMPTY, EMPTY, EMPTY], ON_THIRD = [EMPTY, EMPTY, 2], SECOND_AND_THIRD = [EMPTY, 1, 2], CORNERS = [0, EMPTY, 2], FULL = [0, 1, 2];
const fifth = (runs, bases = NOBODY, outs = 0) => ({ inning: 5, outs, bases, runs }), ninth = (runs, bases) => ({ inning: 9, outs: 0, bases, runs });
const single = (...scored) => ({ hit: true, bases: 1, scoring: "single", outs: 0, scored, bases_after: [HIS_SLOT, EMPTY, EMPTY] });
const fly = (...scored) => ({ scoring: "sacrifice_fly", outs: 1, scored, bases_after: NOBODY });
const twoOuts = (...scored) => ({ scoring: "", outs: 2, scored, bases_after: NOBODY });
// [what, the moment, how the at-bat ends, the Result points of 20]. By hand: a walk is 12, a single 14, a double 17, a homer 20, a hard-hit out 8,
// another out 0. Each run on the board adds 10 with the score within 2 before the pitch, 5 within 4, 2 beyond, half of it with two outs made; 20 is the most.
const WORTH_IT = [
	["a single, nobody on, tied", fifth([3, 3]), single(), 14],
	["a walk, nobody on, tied", fifth([3, 3]), "walk", 12],
	["a double, nobody on, down 7", fifth([8, 1]), { hit: true, bases: 2, scoring: "double", outs: 0, scored: [], bases_after: [EMPTY, HIS_SLOT, EMPTY] }, 17],
	["a single brings in one, tied: 14 and 10, at most 20", fifth([3, 3], ON_THIRD), single(2), 20],
	["a single brings in one, down 4: 14 and 5", fifth([5, 1], ON_THIRD), single(2), 19],
	["a single brings in one, down 7: 14 and 2", fifth([8, 1], ON_THIRD), single(2), 16],
	["a walk with the bases full, down 5: 12 and 2", fifth([6, 1], FULL), "walk", 14],
	["a soft fly brings in one, up 2, then up 3: 10", fifth([1, 3], ON_THIRD), fly(2), 10],
	["a soft fly brings in one, up 4, then up 5: 5", fifth([1, 5], ON_THIRD), fly(2), 5],
	["a soft fly brings in one, down 3, then down 2: 5", fifth([4, 1], ON_THIRD), fly(2), 5],
	["a soft fly brings in one, down 5, then down 4: 2", fifth([6, 1], ON_THIRD), fly(2), 2],
	["a hard-hit fly brings in one, down 7: 8 and 2", fifth([8, 1], ON_THIRD), { ...fly(2), exit_mph: 100 }, 10],
	["a soft double play brings in one, down 1: half of 10", fifth([2, 1], CORNERS), twoOuts(2), 5],
	["a soft double play brings in one, down 7: half of 2", fifth([8, 1], CORNERS), twoOuts(2), 1],
	["a soft fly in the 9th, tied, brings two men home where one wins: 10 for the one", ninth([3, 3], SECOND_AND_THIRD), fly(2, 1), 10],
];
row("G11 the panel's Result points of his at-bats, with nobody and with men on, against sums made by hand from the runs, the score before the pitch and the outs", () => {
	const at = open(), wrong = [];
	for (const [what, moment, end, want] of WORTH_IT) {
		const { points } = endAtBat(at, moment, end);
		if (points !== want) wrong.push(`${what}: ${points}, not ${want}`);
	}
	return [!wrong.length && !at.errors.length, `${WORTH_IT.length} at-bats, ${wrong.length} wrong${wrong.length ? `: ${wrong.join("; ")}` : ""}`];
});
row("G10 his own walk-off, tied at 3 with men on second and third: a homer puts all three on the board, a double or a fly only the one that wins, and he drove in as many", () => {
	const at = open(), wrong = [];
	for (const [what, end, home, driven] of [
		["a homer", { hit: true, bases: 4, scoring: "home_run", outs: 0, scored: [2, 1, HIS_SLOT], bases_after: NOBODY }, 6, 3],
		["a double", { hit: true, bases: 2, scoring: "double", outs: 0, scored: [2, 1], bases_after: [EMPTY, HIS_SLOT, EMPTY] }, 4, 1],
		["a fly", fly(2, 1), 4, 1],
	]) {
		const got = endAtBat(at, ninth([3, 3], SECOND_AND_THIRD), end), seen = [got.board, got.over, got.driven], want = [[3, home], true, driven];
		if (!same(seen, want)) wrong.push(`${what}: ${text(seen)}, not ${text(want)}`);
	}
	return [!wrong.length, `3 walk-offs, ${wrong.length} wrong${wrong.length ? `: ${wrong.join("; ")}` : ""}`];
});

// ---- G9: how his at-bats end ----
row(`G9 ${WITH_MEN} at-bats of his with men on, New hitting: each ends in a way the walk covers`, () => {
	const at = open("&contact=old"), { look, game } = at, met = {}, wrong = [];
	let atBats = 0, withMen = 0, twoOuts = 0;
	for (let games = 0; withMen < WITH_MEN; games++) {
		at.enter(DAYS[games % DAYS.length]);
		playOut(at, () => {
			let result, scoring, left;   // of the field's last pitch
			atBat(at, batLow, { over() { ({ result } = game); scoring = game.play?.scoring; left = { outs: game.outs, scored: game.scored, bases: game.bases }; } });
			const { before, play, words } = at.state.log.at(-1), { outs, bases } = before;
			atBats += 1;
			const kind = result.walk ? "walk" : result.strikeout ? "strikeout" : `${scoring}${play.outs > 1 ? `, ${play.outs} outs` : ""}`;
			const field = { ...left, outs: left.outs - outs };
			if (!on(bases).length) return;
			withMen += 1;
			twoOuts += play.outs === 2;
			met[kind] = (met[kind] ?? 0) + 1;
			if (!same({ outs: play.outs, scored: play.scored, bases: play.bases }, field) || !look("GameEndings").covers(outs, bases, HIS_SLOT, play)) {
				wrong.push(`${words}: ${text(play)} from ${outs} out, ${text(bases)}, on the field ${text(field)}`);
			}
		});
	}
	const said = [...at.warnings, ...at.errors];
	return [twoOuts > 0 && met.walk > 0 && !wrong.length && !said.length, `${atBats} at-bats, ${withMen} with men on, ${wrong.length} not covered${wrong.length ? `; first ${wrong[0]}` : ""}, ${said.length} warnings${said.length ? `; first ${said[0]}` : ""}${twoOuts && met.walk ? "" : "; never met: two outs or a walk"}; met ${
		Object.entries(met).sort(([, a], [, b]) => b - a).map(([kind, n]) => `${kind} ${n}`).join("; ")}`];
});

// ---- G22: the reach off the plate ----
// How far off is typed here and never asked of the page. Swings of 14 in reach (`?reach=14`) at a pitch he named right, so that only the limit makes them a miss.
for (const hitting of ["old", "new"]) row(`G22 ?contact=${hitting}: 6.1 in off, either side, three swings of an at-bat of his miss and are called as Swing Away calls them, and 5.9 off is touched`, () => {
	const EDGE_IN = 8.5, NEAREST = { x: .14, y: .765 }, search = `&contact=${hitting}&reach=14`, wrong = [], place = (side, off) => ({ x: side * (EDGE_IN + off) / EDGE_IN, y: 0 });
	const upToBat = () => {
		const at = open(search);
		at.enter(DAYS[0]);
		while (at.waits !== "his") at.boxDo("skip");
		at.boxDo("step");
		return at;
	};
	// Mark the inner square along that side of the zone, about 9 in from the ball.
	const swingAt = (at, side, off) => {
		throwPitch(at, place(side, off));
		at.choosePick("type", at.game.pitch.type.kind);
		at.choosePick("timing", "middle");
		at.room.tap({ ...NEAREST, x: side * NEAREST.x }, 1);
		at.deckDo("swing");
		const { contact } = at.game.swing.contact;
		endPitch(at);
		return { contact, text: at.game.result.text };
	};
	let words = "", near;
	for (const [name, side] of [["inside", -1], ["outside", 1]]) {
		const at = upToBat(), away = openPage(FOLDER, `?mode=live&seed=full-game${search}`), full = [], live = [];
		for (let n = 0; n < 3 && !full.at(-1)?.contact; n++) {   // a ball he touched may end the at-bat
			if (n) at.deckDo("step");
			full.push(swingAt(at, side, 6.1));
			const pitch = away.pitch(place(side, 6.1)), { contact } = away.tap(pitch.crossing, pressAt(pitch)).contact;
			live.push({ contact, text: away.finish().text });
		}
		words = full.map(({ text: said }) => said).join(", ");
		const want = ["Swinging strike", "Swinging strike", "Strikeout swinging"].map((said) => ({ contact: false, text: `${said} — out of reach` }));
		if (!same(full, want) || !same(live, want)) wrong.push(`${name}: ${text(full)}, in Swing Away ${text(live)}`);
		near = swingAt(upToBat(), side, 5.9);
		if (!near.contact) wrong.push(`5.9 off ${name}: ${near.text}`);
	}
	return [!wrong.length, wrong.length ? wrong.join("; ") : `6.1 off: ${words}; 5.9 off: ${near.text}`];
});

// ---- G23: who aims his swings ----
// He always places the aim in a full game, so the page's own aim and its miss never reach him there, whatever the settings say.
// [the pitch's place, the cell he marks, his timing]: on the ball, and up to 4 inches off it. Compare with Practice on New.
// The middle row's cells, a third of the plate's 17 in wide: the spots are worked out here and never read from the page.
// Last, how far off the ball the bat is sent, in, worked out by hand for the middle square, so that a fault both modes share is seen too. At contact 50 that square
// alone reaches 8.447 in, to its corner, and its sweet spot is 3 x 6 / 8.447 = 2.131; a third of what is past it counts. The oval leans -.562 rad and is .58 as wide
// as long, so 1 in across is 1.249 in it and 1 in down 1.553. 2.125 across: 2.655, 2.125 x (1 - 2.131 / 2.655) / 3 = .140. 3.002 down: 4.663, 3.002 x (1 - 2.131 / 4.663)
// / 3 = .543, which is .844 in it, and the limit of 4 leaves 4 x tanh(.844 / 4) / .844 = .985 of that: .535.
const [LEFT, MIDDLE, RIGHT] = [-1, 0, 1].map((column) => ({ x: column * 17 / 3 * IN, y: .765 })), ON_TIME = "middle", AIMED = [
	[{ x: 0, y: 0 }, MIDDLE, ON_TIME, 0], [{ x: .25, y: 0 }, MIDDLE, ON_TIME, .140], [{ x: 0, y: .25 }, MIDDLE, ON_TIME, .535],
	[{ x: .4, y: -.15 }, RIGHT, ON_TIME], [{ x: -.45, y: .2 }, LEFT, ON_TIME], [{ x: .3, y: .2 }, RIGHT, ON_TIME],
	[{ x: .25, y: 0 }, MIDDLE, "early", .140], [{ x: 0, y: .25 }, MIDDLE, "late", .535],
], SENT_SAME_IN = .003;
for (const hitting of ["standard", "new"]) row(`G23 ${hitting} kept: the same swing as in Practice on New, independent of the Aim setting, and the bat sent as far off the ball as by hand`, () => {
	const kept = (aim) => phone({ [HITTING_KEY]: hitting, [AIM_KEY]: aim }), result = ({ point, contact }) => [point.x, point.y, contact.contact, contact.exit_mph, contact.launch_deg];
	const rooms = ["tap", "auto"].map((aim) => open("", kept(aim)));
	const practice = openPage(FOLDER, "?mode=slow&seed=full-game", phone({ [HITTING_KEY]: "new", [AIM_KEY]: "tap" })), wrong = [], read = [];
	seat(practice, rooms[0].look("BATTER"));
	let touched = 0;
	AIMED.forEach(([place, cell, timing, byHand], i) => {
		let like = place;   // from the first room on, the whole pitch
		const [own, automatic] = rooms.map((at) => {
			at.enter(DAYS[0]);
			at.boxDo("skip");
			at.boxDo("step");
			throwPitch(at, like);
			const { type, speed, haste, x, y } = at.game.pitch;
			like = { type, speed, haste, x, y };
			at.choosePick("type", type.kind);
			at.choosePick("timing", timing);
			at.room.tap(cell, 1);
			at.deckDo("swing");
			return at.game.swing;
		});
		const [full, set] = [own, automatic].map(result);
		read.push(`${own.aimIn.toFixed(1)} in off ${timing} ${full[2] ? `${full[3].toFixed(1)} mph` : "miss"}`);
		if (!same(full, set)) wrong.push(`pitch ${i + 1}: ${text(set)} on Automatic, ${text(full)} on Where I tap`);
		practice.look("putOnMound")(rooms[0].look("mound.arm"));
		const tapped = countSwing(practice, { timing, swing: "normal", named: true, spots: [cell] }, like).swing;
		const live = result(tapped), { crossing } = rooms[0].game.pitch, sent = Math.hypot(own.effectiveAim.x - crossing.x, own.effectiveAim.y - crossing.y) / IN;
		if (byHand !== undefined && Math.abs(sent - byHand) > SENT_SAME_IN) wrong.push(`pitch ${i + 1}: the bat ${sent.toFixed(3)} in off the ball, by hand ${byHand}`);
		touched += full[2] && live[2];
		if (!own.contact.geometry || !automatic.contact.geometry || tapped.pageAimed || full.some((value, k) => Math.abs(value - live[k]) > .001)) wrong.push(`pitch ${i + 1}: ${text(full)}, in Practice ${text(live)}`);
	});
	return [touched >= 4 && !wrong.length, `${touched} touched in both, ${read.join(", ")}; ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});

// ---- G20: a play the page gave up on ----
row("G20 a play the page gives up on in Practice and in Exhibition ends the at-bat as it did before the full game came: only a full game throws again", () => {
	const wrong = [], modes = ["slow", "live"];
	for (const mode of modes) {
		const at = open(), { look, game } = at;
		look("enterGame")(mode);
		at.room.pitch();
		let seen;
		try {
			putInPlay(at.room, { ruling: "error", outs: 1, scored: [], bases_after: NOBODY });
			seen = [game.phase, game.result.terminal, game.outs, at.errors.length];
		} catch (error) {
			seen = [`${error}`];
		}
		if (!same(seen, ["review", true, 1, 0])) wrong.push(`${mode}: ${text(seen)}`);
	}
	return [!wrong.length, `${modes.length} modes, ${wrong.length} wrong${wrong.length ? `: ${wrong.join("; ")}` : ""}`];
});
row("G20 an undecided play does not count: the same count, outs, men and points, and a new pitch at that count", () => {
	const WANTED = 8, at = open(), { look, game } = at, wrong = [], pitches = [];
	watchPitches(at, ([balls, strikes, number, , outs, bases]) => {
		if (typeof number === "number") pitches.push({ balls, strikes, number, outs, bases });
	});
	// All that must stay: the whole state holds the score, the log and the trip's points.
	const kept = () => structuredClone({ balls: game.balls, strikes: game.strikes, outs: game.outs, bases: game.bases, kinds: game.kinds, state: at.state, seen: look("fullGame").memory.seen.length });
	let undecided = 0, later = 0, withMen = 0, wouldBeOuts = 0;
	for (let games = 0; undecided < WANTED || !later || !withMen || !wouldBeOuts; games++) {
		if (games > 30) throw new Error(`only ${undecided} plays to give up on, ${later} later in the count, ${withMen} with men on, ${wouldBeOuts} outs`);
		at.enter(DAYS[games % DAYS.length]);
		playOut(at, () => {
			let given = null;   // what stood before the play given up on, until the pitch after it is over
			atBat(at, () => {
				if (given) {
					const pitch = pitches.at(-1), { balls, strikes, outs, bases } = given;
					if (!same(pitch, { balls, strikes, number: given.number + 1, outs, bases })) wrong.push(`the next pitch is ${text(pitch)} after ${text({ ...given, state: undefined })}`);
					take(at);
					endPitch(at);
					// The points of the at-bat, wherever it stands now: one pitch's more, the one given up on not among them.
					const points = (game.result.terminal ? at.state.log.at(-1) : at.state.trip).scores, had = given.state.trip.scores;
					if (points.length !== had.length + 1 || !same(points.slice(0, -1), had)) wrong.push(`points ${points} after ${had}`);
					given = null;
					return;
				}
				const before = kept(), { number } = pitches.at(-1);
				// The pitch in the air is already in `kinds`.
				before.kinds.pop();
				(before.strikes || before.balls ? swing : bat)(at);
				if (!game.play || game.play.ruling === "foul") return;
				const { outs } = game.play;
				game.play.ruling = "error";
				endPitch(at);
				undecided += 1; later += before.balls + before.strikes > 0; withMen += on(before.bases).length > 0; wouldBeOuts += outs > 0;
				const after = kept(), said = look("fullGame").number;
				if (!same(after, before)) wrong.push(`before ${text({ ...before, state: before.state.trip })}, after ${text({ ...after, state: after.state.trip })}`);
				if (said !== number) wrong.push(`pitch number ${said} after pitch ${number}`);
				if (game.result.terminal) wrong.push("the at-bat is over");
				given = { ...before, number };
			});
		});
	}
	return [!wrong.length, `${undecided} given up on, ${later} later in the count, ${withMen} with men on, ${wouldBeOuts} that were outs, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});

// ---- G12, U5: the pressure he pitches under ----
// One at-bat of his behind and one ahead, as [{ diff, inning, counts: [{ count, want, flipped, scouting, thrown, asked }] }]: at each count
// the pressures the scouting pitches and the throw were made with, and what the table was asked for: [inning, half, difference].
let measured = null;
function pressures() {
	if (measured) return measured;
	const at = open(), { TL, game } = at, { li } = TL.Leverage, pitch = TL.ComputerPitch.throw, found = {};
	let made = [], asked = [];
	TL.Leverage.li = (...given) => { asked.push([given[0], given[1], given[4]]); return li(...given); };
	TL.ComputerPitch.throw = (...given) => { made.push(given[3]); return pitch(...given); };
	const watched = (act) => { made = []; asked = []; act(); return { made: [...new Set(made)], n: made.length, asked: [...new Set(asked.map(text))] }; };
	for (let games = 0; !found.behind || !found.ahead; games++) {
		if (games > 30) throw new Error(`met ${Object.keys(found)} only`);
		at.enter([4, 6][games % 2]);
		playOut(at, () => {
			const { inning, outs, bases, runs } = at.state.game, diff = runs[HOME] - runs[AWAY], counts = [];
			const mask = bases.reduce((sum, slot, i) => sum + (slot === EMPTY ? 0 : 2 ** i), 0);
			let scouting = watched(() => at.boxDo("step"));
			for (;;) {
				const { balls, strikes } = game, pressure = (by) => li(inning, 1, outs, mask, by, balls, strikes);
				const thrown = watched(() => throwPitch(at));
				counts.push({ count: `${balls}-${strikes}`, want: pressure(diff), flipped: pressure(-diff), scouting, thrown });
				take(at);
				endPitch(at);
				if (game.result.terminal) break;
				scouting = watched(() => at.deckDo("step"));
			}
			at.deckDo("step");
			if (diff && counts.every(({ want, flipped }) => want !== flipped)) found[diff < 0 ? "behind" : "ahead"] ??= { diff, inning, counts };
		});
	}
	return measured = Object.values(found);
}
const said = (trips) => trips.map(({ diff, inning, counts }) => `inning ${inning}, ${diff > 0 ? "+" : ""}${diff}: ${counts.map(({ count, want, flipped }) => `${count} ${want} (flipped ${flipped})`).join(", ")}`).join("; ");
row("G12 the throw and every scouting pitch are made under the pressure of the game's own moment, behind and ahead", () => {
	const trips = pressures();
	const wrong = trips.flatMap(({ diff, counts }) => counts.flatMap(({ count, want, scouting, thrown }) =>
		[["scouting", scouting, 100], ["the throw", thrown, 1]].filter(([, { made, n }, least]) => n < least || !same(made, [want]))
			.map(([what, { made, n }]) => `at ${diff}, ${count}, ${what}: ${made} over ${n}, not ${want}`)));
	return [trips.length === 2 && !wrong.length, `${wrong.length ? `${wrong.length} wrong, first ${wrong[0]}; ` : ""}${said(trips)}`];
});
row("U5 the table is asked for the inning, the bottom half, and home minus visitors", () => {
	const trips = pressures();
	const wrong = trips.flatMap(({ diff, inning, counts }) => counts.flatMap(({ count, scouting, thrown }) =>
		[scouting, thrown].filter(({ asked }) => !same(asked, [text([inning, HOME, diff])])).map(({ asked }) => `at ${count}: ${asked}, not ${text([inning, HOME, diff])}`)));
	return [trips.length === 2 && !wrong.length, `${wrong.length ? `${wrong.length} wrong, first ${wrong[0]}` : trips.map(({ inning, diff }) => text([inning, HOME, diff])).join(" and ")}`];
});

// ---- G14: one level for everyone ----
// How long he may think: the frames from the slowdown until the pitch goes on by itself, ms.
function thinkingMs(at) {
	const STEP_MS = 50;
	throwPitch(at);
	let left = 0;
	while (picking(at) && left < 100_000) { at.room.wait(STEP_MS); left += STEP_MS; }
	endPitch(at);
	return left;
}
for (const [how, search, pick] of [["picked in the header", "", (at) => at.room.choose("level", "hs")], ["from the address", "&level=hs", () => {}]]) {
	row(`G14 High school ${how}: the full game is MLB with 25 s a pick, and High school is back after it`, () => {
		const at = open(`&mode=live${search}`), { look } = at, level = () => look("Object.keys(LEVELS).find((key) => LEVELS[key] === L)");
		pick(at);
		look("enterGame")("live");
		const before = level(), levels = new Set(), times = [];
		at.enter(DAYS[0]);
		playOut(at, () => atBat(at, strike, { began() { levels.add(level()); } }));
		at.enter(DAYS[1]);
		at.boxDo("skip");
		at.boxDo("step");
		times.push(thinkingMs(at));
		levels.add(level());
		look("toMenu")();
		look("enterGame")("live");
		const after = level(), picker = at.find("level").value, kept = Object.entries(at.storage.texts);
		const saved = kept.filter((one) => /level|\bhs\b|high school/i.test(one.join(" ")));
		// The frame that slows the pitch has already used up to its own length.
		const right = times.every((ms) => ms > 25_000 - 2 * 50 && ms <= 25_000);
		return [before === "hs" && same([...levels], ["mlb"]) && right && after === "hs" && picker === "hs" && kept.length > 0 && !saved.length,
			`Exhibition ${before}, the full game ${[...levels]} with ${times} ms, Exhibition again ${after}, the picker ${picker}; the phone keeps ${kept.map(([key]) => key)}, of the level ${saved.length}`];
	});
}

// How long after the release his pitch slows for his picks, ms, in the first at-bat of day 2 with `level` in the header.
function slowsAfterMs(level) {
	const at = open();
	at.room.choose("level", level);
	at.enter(DAYS[1]);
	at.boxDo("skip");
	at.boxDo("step");
	at.deckDo("step");
	at.room.wait(RELEASE_MS);
	let ms = 0;
	for (; !picking(at) && ms < 9000; ms += 1) at.room.wait(1);
	return ms;
}
row("T20 with another level picked in the header, a full game's pitch slows for his picks at the same moment as with MLB", () => {
	const seen = ["mlb", "youth", "13u", "hs"].map((level) => [level, slowsAfterMs(level)]), [[, mlb]] = seen;
	return [mlb > 0 && mlb < 9000 && seen.every(([, ms]) => ms === mlb), seen.map(([level, ms]) => `${level} ${ms} ms`).join(", ")];
});

// ---- T21: left between two at-bats or at the end of the day ----
row("T21 a full game left between two at-bats, then Practice or Exhibition: the full game's panel is hidden, and Practice's own is there", () => {
	const seen = ["slow", "live"].map((mode) => {
		const at = open();
		at.enter(DAYS[1]);
		at.boxDo("step");
		const before = at.box.hidden;
		at.look("toMenu")();
		const inMenu = at.box.hidden;
		at.look("enterGame")(mode);
		return { mode, "between two at-bats": before, "in the menu": inMenu, "in the mode": at.box.hidden, "Practice scouts": scouts(at) };
	});
	return [seen.every((one) => !one["between two at-bats"] && one["in the menu"] && one["in the mode"]) && seen[0]["Practice scouts"], `the panel hidden: ${text(seen)}`];
});
row("T21 the final words over the field are gone in the menu and in Exhibition or Practice", () => {
	const seen = ["live", "slow"].map((mode) => {
		const at = open(), field = at.find("game-over-field");
		at.enter(DAYS[0]);
		playOut(at, () => atBat(at, strike));
		const final = at.find("body").dataset.gameScreen === "final" && field.innerHTML.replace(/<[^>]*>/g, " ").trim();
		at.look("toMenu")();
		const menu = field.innerHTML;
		at.look("enterGame")(mode);
		return { mode, final, menu, entered: field.innerHTML };
	});
	return [seen.every(({ final, menu, entered }) => final && menu === "" && entered === ""), text(seen)];
});

// ---- G5, T16: the game going by ----
// Whether a line shown is this at-bat's: its half and inning, its man, and what he did. Its own words, not GameWords', on purpose.
// His own result is told in short: what stands before the first comma, dash or bracket.
function tells(at, line, { side, slot, before, words, runs, scores }) {
	if (!line) return false;
	const man = at.look("GameDays.TEAMS")[side].men[slot].name, [did, ...more] = line.did.split(" · ");
	const told = did === words || scores !== undefined && words.startsWith(did) && /^(?:,| —| \()/.test(words.slice(did.length));
	return line.half === (side === AWAY ? "Top" : "Bottom") && new RegExp(`^${before.inning}(?:st|nd|rd|th)$`).test(line.inning) && line.name === man.match(/\S+$/)[0]
		&& told && same(more, runs && !/^\d-run/.test(did) ? [`${runs} run${runs > 1 ? "s" : ""}`] : []);
}
row("G5 whole days a tap at a time: each tap that ends a play adds one at-bat and shows it, and every at-bat of both teams is shown", () => {
	const at = open(), wrong = [];
	let taps = 0, total = 0;
	for (const day of DAYS) {
		const say = (what) => wrong.push(`day ${day}, at-bat ${at.state.log.length}: ${what}`);
		let shown = 0, his = 0;
		const added = (move) => {
			const { length } = at.state.log;
			move();
			const { log } = at.state;
			if (log.length !== length + 1) say(`${log.length - length} at-bats more`);
			// The one that ends the game is told by the final screen.
			if (at.waits === "over") shown += 1;
			else if (tells(at, at.lines.at(-1), log.at(-1))) shown += 1;
			else say(`shown ${text(at.lines.at(-1))}, not ${log.at(-1).words}`);
		};
		at.enter(day);
		playOut(at, () => { his += 1; added(() => atBat(at, strike)); }, () => { taps += 1; added(() => at.boxDo("step")); });
		const { log } = at.state, { away } = at.look("GameDays.DAYS").find((one) => one.day === day);
		// Every result of each inning the other team batted in, and an unbroken order of the home team, him in his place.
		const lanterns = log.filter(({ side }) => side === AWAY), herons = log.filter(({ side }) => side === HOME), innings = Math.max(...lanterns.map(({ before }) => before.inning));
		const theirs = away.slice(0, innings).reduce((sum, results) => sum + results.split(" ").length, 0);
		if (lanterns.length !== theirs) say(`${lanterns.length} at-bats of the other team, not ${theirs}`);
		if (herons.some(({ slot }, i) => slot !== i % ORDER) || Math.floor(herons.length / ORDER) !== his) say(`the home order is broken: ${herons.map(({ slot }) => slot)}`);
		if (shown !== theirs + herons.length) say(`${shown} shown of ${theirs + herons.length}`);
		total += shown;
	}
	return [taps > 0 && !wrong.length, `${taps} taps, ${total} at-bats shown, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});
row("G5 Skip ends where the taps do, with the last three at-bats in Plays", () => {
	const [taps, skips] = [open(), open()], wrong = [];
	let skipped = 0;
	for (const day of DAYS) {
		for (const at of [taps, skips]) at.enter(day);
		playOut(skips, () => { for (const at of [taps, skips]) atBat(at, strike); }, () => {
			skips.boxDo("skip");
			while (taps.waits === "scripted") taps.boxDo("step");
			skipped += 1;
			const { state: { log }, waits } = skips, lines = skips.lines.slice(-LINES);
			if (!same(skips.state, taps.state)) wrong.push(`day ${day}: ${log.length} at-bats and ${skips.look("GameWords.moment(fullGame.state.game)")}, the taps ${taps.state.log.length} and ${taps.look("GameWords.moment(fullGame.state.game)")}`);
			if (waits !== "over" && (lines.length !== LINES || !lines.every((line, i) => tells(skips, line, log.at(i - LINES))))) wrong.push(`day ${day}: shown ${text(lines)}`);
			if (!same(lines, taps.lines.slice(-LINES))) wrong.push(`day ${day}: other lines than the taps'`);
		});
	}
	return [skipped > 0 && !wrong.length, `${skipped} skips, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}`];
});
row("T16 the page painted again after every play, all seven days: no error, and nobody scouts while he is not up", () => {
	const at = open(), wrong = [];
	let painted = 0, scouted = 0;
	const again = (day) => {
		at.look("updateUI")();
		painted += 1;
		if (at.waits !== "his" && scouts(at)) wrong.push(`day ${day}, after ${at.state.log.length} at-bats: the hidden panel scouts`);
	};
	for (const day of DAYS) {
		at.enter(day);
		again(day);
		playOut(at, () => atBat(at, strike, { began() { scouted += scouts(at); } }), () => { at.boxDo("step"); again(day); });
	}
	return [painted > 0 && scouted > 0 && !wrong.length && !at.errors.length,
		`painted ${painted} times, scouted at ${scouted} at-bats of his, ${wrong.length} wrong${wrong.length ? `; first ${wrong[0]}` : ""}, ${at.errors.length} errors${at.errors.length ? `; first ${at.errors[0]}` : ""}`];
});

// ---- U7: a script that runs out ----
row("U7 day 3 cut to four times through the order: it says so, and its one button leads back to the days", () => {
	const at = open(), { look, box } = at;
	look("GameDays.DAYS")[2].home.length = 4;
	const told = ["step", "skip"].map((way) => {
		const errors = at.errors.length;
		at.enter(3);
		for (let moves = 0; at.waits !== "over" && at.errors.length === errors; moves++) {
			if (moves > 300) throw new Error("the game does not end");
			if (at.waits === "his") atBat(at, strike);
			else at.boxDo(way);
		}
		const heading = box.innerHTML.match(/<h2>(.*?)<\/h2>/)?.[1], { buttons, lines } = at, logged = at.errors.slice(errors);
		if (!same(buttons, ["step"])) return `by ${way}: "${heading}", buttons ${buttons}, ${logged.length} errors`;
		at.boxDo("step");
		const out = !look("fullGame.on") && look("menu").open && box.hidden;
		return heading === "This game cannot go on: its story ran out." && !lines.length && logged.length === 1 && /stopped.*day 3/.test(logged[0]) && out ? "" : `by ${way}: "${heading}", ${text(logged)}, out ${out}`;
	});
	return [told.every((one) => one === ""), told.filter(Boolean).join("; ") || at.errors[0]];
});
row("T22 after a day's story ran out, the next day he picks opens with its own card, and nothing of that message", () => {
	const at = open(), { look, box, find } = at, heading = (part) => part.innerHTML.match(/<h2>(.*?)<\/h2>/)?.[1];
	look("GameDays.DAYS")[2].home.length = 0;
	at.enter(3);
	at.boxDo("skip");
	const said = heading(box);
	at.boxDo("step");
	at.enter(4);
	at.pass(20);   // the first frame brings the card
	const card = heading(find("play-card"));
	return [said === "This game cannot go on: its story ran out." && card === "You bat 9th for the Herons" && !heading(box) && same(at.buttons, ["list", "skip", "step"]), `first "${said}", then "${card}" with the buttons ${at.buttons}`];
});

console.log(failures.length ? `FULL GAME PAGE: FAIL ${failures.length} of ${passed() + failures.length}` : `FULL GAME PAGE: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

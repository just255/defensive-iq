// Walks a day of Work the Count's full game through every way each of his at-bats can end (GameEndings.every), to the end of the game,
// on the page's own script, and audits every at-bat on the way. The audit imports no rule: it counts men, outs and runs from what stood
// before and after, and the numbers of the game below are its own on purpose.
const AWAY = 0, HOME = 1, OUTS = 3, EMPTY = -1, ORDER = 9, HIS_SLOT = 8, INNINGS = 9;
export const LAST_INNING = 12;

const on = (bases) => bases.filter((slot) => slot !== EMPTY);

// One entry of the log. Throws on the first broken rule.
function audit({ before, play, after, runs, words }) {
	const say = (what) => {
		throw new Error(`${what} (inning ${before.inning} ${before.half ? "bottom" : "top"}, ${before.outs} out, ${JSON.stringify(before.bases)}: ${words})`);
	};
	const side = before.half, batter = before.up[side], outs = before.outs + play.outs;
	if (before.over) say("an at-bat after the game was over");
	if (side === HOME && before.inning >= INNINGS && before.runs[HOME] > before.runs[AWAY]) say("the home team bats when it has already won");
	if (before.outs >= OUTS || outs > OUTS) say("more than three outs");
	if (after.runs[side] !== before.runs[side] + runs || after.runs[1 - side] !== before.runs[1 - side]) say("a run lost or made up");
	if (after.up[side] !== (batter + 1) % ORDER || after.up[1 - side] !== before.up[1 - side]) say("the batting order skips");
	const men = [...on(before.bases), batter];
	if (new Set(men).size !== men.length) say("a man bats while he is on base");
	const placed = [...play.scored, ...on(play.bases)];
	if (new Set(placed).size !== placed.length || placed.some((slot) => !men.includes(slot))) say("a man in two places, or from nowhere");
	if (outs < OUTS && men.length !== play.outs + placed.length) say("batters do not equal outs, runs and men on base");
	if (outs === OUTS && on(play.bases).length) say("men left on base after the third out");
	const won = side === HOME && before.inning >= INNINGS && after.runs[HOME] > after.runs[AWAY];
	if (won && !play.homer && after.runs[HOME] - after.runs[AWAY] > 1) say("a walk-off counts more runs than it needs");
	if (runs !== play.scored.length && !(won && runs < play.scored.length)) say("runs that scored are not on the board");
	if (won && !after.over) say("a walk-off does not end the game");
	if (!won && outs < OUTS && (after.half !== side || after.outs !== outs || after.over)) say("the half ends before its third out");
	if (outs === OUTS && !won) {
		if (after.outs || on(after.bases).length) say("the next half does not start clean");
		const homeAhead = after.runs[HOME] > after.runs[AWAY], level = after.runs[HOME] === after.runs[AWAY], late = before.inning >= INNINGS;
		const ends = late && (side === AWAY ? homeAhead : !level);
		if (after.over !== ends) say(ends ? "the game goes on after it is decided" : "the game ends too early");
		if (!ends && (after.half !== 1 - side || after.inning !== before.inning + side)) say("the wrong half comes next");
	}
}

// At the end of the other team's half, whose last at-bat is the last of `log`: every result of its inning was used, and its runs are its line's.
function auditInning(day, log) {
	const { inning } = log.at(-1).before, batted = log.filter(({ side, before }) => side === AWAY && before.inning === inning);
	const results = day.away[inning - 1].split(" ").length, scored = batted.reduce((sum, { runs }) => sum + runs, 0), line = day.line[inning - 1];
	if (batted.length !== results) throw new Error(`the other team has results left after its third out in inning ${inning}`);
	if (scored !== line) throw new Error(`the other team scores ${scored} in inning ${inning}, its line says ${line}`);
}

// The kinds of ending his situation allows, worked out apart from GameEndings: a double play needs a man on, a triple play two and
// nobody out, a sacrifice a man on third and an out to spare.
function allowed({ outs, bases }) {
	const men = on(bases).length, kinds = ["out", "walk", "single", "double", "triple", "homer", "error"];
	if (men) kinds.push("fielder's choice");
	if (men && outs < 2) kinds.push("double play");
	if (men > 1 && !outs) kinds.push("triple play");
	if (bases[2] !== EMPTY && outs < 2) kinds.push("sacrifice");
	return kinds.sort().join();
}

function finish({ inning, runs }) {
	if (runs[AWAY] === runs[HOME]) throw new Error("the game ends in a tie");
	if (inning < INNINGS || inning > LAST_INNING) throw new Error(`the game ends in inning ${inning}`);
}

// Every scripted play of `days` of `page` that the walk meets, each once, for the node checks of the plays from above: { all: [the entry, with its
// day], met: how many times the walk came on one }.
export function scriptedPlays(page, days) {
	const found = new Map();
	let met = 0;
	for (const day of days) walkDay(page, day, (entry) => {
		if ("scores" in entry) return;   // his own at-bat, which is not drawn
		// The whole play is in the key: "GO3" and "RO3" are one kind and one fielder, and move a man on second differently.
		const { play, before: { outs, bases }, slot, runs, side } = entry, key = JSON.stringify([play, outs, bases, slot, runs, side]);
		met += 1;
		if (!found.has(key)) found.set(key, { ...entry, day });
	});
	return { all: [...found.values()], met };
}

// Walks day `number` of `page` (loadPage's context). Gives { situations, endings, games, most: his most at-bats, last: the last inning,
// kinds, moments: [{ inning, outs, bases, diff: home minus away }], each once }. Throws on the first broken rule. `each` is given every
// entry of the log that is audited, his own too.
export function walkDay({ GameDays, GameEndings, GameScript }, number, each = () => {}) {
	const day = GameDays.DAYS.find((one) => one.day === number), gamesFrom = new Map(), kinds = new Set(), moments = new Map();
	let situations = 0, endings = 0, most = 0, last = 0;
	const audited = (state) => {
		const entry = state.log.at(-1);
		audit(entry);
		each(entry);
		if (entry.side === AWAY && (entry.after.half === HOME || entry.after.over)) auditInning(day, state.log);
		return state;
	};
	const toHim = (state) => {
		let at = state;
		while (GameScript.waits(at) === "scripted") at = audited(GameScript.next(at));
		return at;
	};
	// The number of ways the game can go on from here. A situation already walked is not walked again.
	function below(state) {
		const { game, turn } = state;
		if (GameScript.waits(state) === "over") {
			finish(game);
			last = Math.max(last, game.inning);
			return 1n;
		}
		const { inning, outs, bases, runs } = game, key = JSON.stringify([turn, inning, outs, bases, runs]);
		if (gamesFrom.has(key)) return gamesFrom.get(key);
		if (game.up[HOME] !== HIS_SLOT) throw new Error(`man ${game.up[HOME] + 1} is up in his place`);
		situations += 1;
		most = Math.max(most, turn + 1);
		const moment = { inning, outs, bases, diff: runs[HOME] - runs[AWAY] };
		moments.set(JSON.stringify(moment), moment);
		const every = GameEndings.every(outs, bases, HIS_SLOT), met = [...new Set(every.map(({ kind }) => kind))].sort().join();
		if (met !== allowed(game)) throw new Error(`an ending is not walked: ${met}, not ${allowed(game)}`);
		let games = 0n;
		for (const play of every) {
			endings += 1;
			kinds.add(play.kind);
			games += below(toHim(audited(GameScript.his(state, play, play.kind, { scores: [], line: {} }))));
		}
		gamesFrom.set(key, games);
		return games;
	}
	const games = below(toHim(GameScript.start(number)));
	return { situations, endings, games, most, last, kinds, moments: [...moments.values()] };
}

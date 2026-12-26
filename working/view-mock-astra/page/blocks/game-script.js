// Plays one scripted day, an at-bat at a time. The other team's results and the teammates' are fixed lists; only his own at-bats are
// open. Pure: a state is plain data that can be saved, and no function changes the one it is given. Uses game-rules, game-days.
//
// A state: { day, game (GameRules' game), turn: his at-bats so far, given: teammates used since his last one, ball: opponents used in
// this half, log, trip }. `log` holds every finished at-bat of both teams: { side, slot, before, play, runs (on the board), words, after },
// and for his own also { scores: each pitch's points, line: Lineup's }. A scripted
// `play` is GameRules.resolve's without its words, so it has `kind` and `fielder`; his own comes from the field and has neither. `trip` is his at-bat under way: { balls, strikes, kinds, scores }.
globalThis.GameScript = (() => {
	"use strict";

	const { AWAY, HOME, newGame, resolve, fold } = GameRules;
	const NEW_TRIP = { balls: 0, strikes: 0, kinds: [], scores: [] };

	// The script has no result for an at-bat the game came to.
	class RanOut extends Error {}

	const dayOf = (state) => GameDays.DAYS.find(({ day }) => day === state.day);
	function start(day) {
		if (!GameDays.DAYS.some((one) => one.day === day)) {
			throw new Error(`no day ${day}`);
		}
		return { day, game: newGame(), turn: 0, given: 0, ball: 0, log: [], trip: NEW_TRIP };
	}

	// Who the state waits for: "his" at-bat, a "scripted" one, or nobody, "over".
	const waits = ({ game, given }) => game.over ? "over" : game.half === HOME && given === GameDays.HIM ? "his" : "scripted";

	function add(state, play, words, more, counters) {
		const { game } = state, folded = fold(game, play), side = game.half;
		const entry = { side, slot: game.up[side], before: game, play, runs: folded.runs, words, after: folded.game, ...more };
		return { ...state, ...counters(folded.game), game: folded.game, log: [...state.log, entry] };
	}

	// The state after the next scripted at-bat.
	function next(state) {
		if (waits(state) !== "scripted") {
			throw new Error(`no scripted at-bat is next: ${waits(state)}`);
		}
		const { game, turn, given, ball } = state, away = game.half === AWAY, day = dayOf(state);
		const token = away ? day.away[game.inning - 1]?.split(" ")[ball] : day.home[turn]?.split(" ")[given];
		if (!token) {
			throw new RanOut(away ? `day ${day.day} has no result ${ball + 1} for the other team in inning ${game.inning}`
				: `day ${day.day} has no result for teammate ${given + 1}, time ${turn + 1} through the order`);
		}
		const { words, ...play } = resolve(token, game.outs, game.bases, game.up[game.half], (slot) => GameDays.TEAMS[game.half].men[slot].speed);
		return add(state, play, words, {}, (after) => away ? { ball: after.half === AWAY && !after.over ? ball + 1 : 0 } : { given: given + 1 });
	}

	// The state after his at-bat: `play` ({ outs, scored, bases, homer }) is what it came to on the field, folded in whatever it is.
	function his(state, play, words, { scores, line }) {
		if (waits(state) !== "his") {
			throw new Error(`he is not up: ${waits(state)}`);
		}
		return add(state, play, words, { scores, line }, () => ({ turn: state.turn + 1, given: 0, ball: 0, trip: NEW_TRIP }));
	}

	return { RanOut, dayOf, start, waits, next, his };
})();

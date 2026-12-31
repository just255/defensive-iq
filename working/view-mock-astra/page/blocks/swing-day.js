// One side bats. A settled pitch already includes every run, out and hit it earned.
globalThis.SwingDay = (() => {
	"use strict";

	const { EMPTY_BASES, OUTS_PER_HALF } = TL.Regulation;
	const blank = () => ({ atBats: 0, hits: 0, homers: 0, runs: 0, walks: 0, strikeouts: 0, outs: 0 });
	function start(date, length, version, hitting, aim) {
		return { date, length, planVersion: SwingPlan.VERSION, ...SwingPlan.assignment(date, length), status: "underway", revision: 0,
			startVersion: version, endVersion: null, hitting, aim, runsByInning: Array(length).fill(0), runs: 0, hits: 0, homers: 0, longestFt: 0,
			inning: 1, outs: 0, bases: [...EMPTY_BASES], balls: 0, strikes: 0, up: 0, pitchNumber: 0, kinds: [], tally: blank(), memory: [], swings: [], atBats: [] };
	}
	function copy(game) {
		return { ...game, runsByInning: [...game.runsByInning], tally: { ...game.tally }, swings: game.swings.map((swing) => [...swing]),
			bases: [...game.bases], kinds: [...game.kinds], memory: game.memory.map((row) => ({ ...row })),
			...game.atBats && { atBats: [...game.atBats] } };   // Rows are never edited. Older games stay without a list.
	}
	function checkOpen(game) {
		if (game.status !== "underway") throw new Error("This game is over");
	}
	function end({ memory, bases, balls, strikes, up, kinds, ...game }, status, version) {
		return { ...game, status, endVersion: version };
	}
	function close(game, version) {
		checkOpen(game);
		return end(copy(game), "closed", version);
	}

	// Both the take and its replacement start at the same pre-pitch state. null is an undecided play.
	// row is settlePitch's memory row, swing is the optional saved row. SwingSave owns revisions.
	function next(before, settled, version) {
		checkOpen(before);
		const game = copy(before);
		game.pitchNumber++;
		if (!settled) return game;
		const { result, tally, row, bases, outs, balls, strikes, feet = 0, swing } = settled;
		const { runs, hits, homers } = tally;
		game.runsByInning[game.inning - 1] += runs - before.runs;
		Object.assign(game, { tally: { ...tally }, runs, hits, homers, bases: [...bases], outs, balls, strikes });
		if (homers > before.homers) game.longestFt = Math.max(before.longestFt, feet);
		if (swing) game.swings.push([...swing]);
		if (result.terminal) {
			if (game.atBats) game.atBats.push(settled.atBat);
			game.up = (game.up + 1) % Lineup.PLAYERS.length;
			game.balls = game.strikes = 0;
			game.kinds = [];
			if (outs >= OUTS_PER_HALF) {
				if (game.inning === game.length) return end(game, "finished", version);
				game.inning++;
				game.outs = 0;
				game.bases = [...EMPTY_BASES];
			}
		} else {
			game.kinds.push(row.kind);
		}
		game.memory = GameSave.memoryOf([...game.memory, { ...row }]).seen;
		return game;
	}

	// Only the line score is required of an older result.
	function result({ date, length, inning, status, runsByInning, hits, homers, longestFt }) {
		return { date, length, inning, status, runsByInning: [...runsByInning], runs: runsByInning.reduce((sum, runs) => sum + runs, 0), hits, homers, longestFt };
	}
	const played = (games, length) => Object.values(games).map((day) => day[length]).filter((game) => game && game.status !== "underway");
	function best(games, length) {
		const scores = played(games, length).map((game) => result(game).runs);
		return scores.length ? Math.max(...scores) : null;
	}
	function streak(games, length) {
		const days = played(games, length).map(({ date }) => SwingPlan.day(date)).sort((a, b) => b - a);
		let count = 0;
		while (count < days.length && days[count] === days[0] - count) count++;
		return count;
	}

	return { blank, start, next, close, result, best, streak };
})();

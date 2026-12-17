// The player's own finished derby rounds, the best ones kept on this phone. Pure: the page hands in the storage. Loaded after
// the leaderboard's rules (board.js), which say which rounds are best.
globalThis.DerbyRounds = (() => {
	"use strict";

	const KEEP = 10, VERSION = 1;
	// Who he is on the board.
	const ME = { id: "you", name: "You", kind: "you" };
	const sound = (round) => Leaderboard.SCORES.every((score) => Number.isFinite(round?.[score]));

	// The saved rounds in `store` (anything Storage-shaped), best first. A store it cannot read warns and the book starts empty;
	// one it cannot write warns and the rounds last until the page closes.
	function book(store, key = "count-derby-rounds") {
		let rounds = [];
		try {
			const read = JSON.parse(store.getItem(key) ?? "null");
			if (read !== null) {
				if (read.version !== VERSION || !Array.isArray(read.rounds) || !read.rounds.every(sound)) throw new Error("not rounds this page can read");
				rounds = read.rounds;
			}
		} catch (error) {
			console.warn(`The derby's saved rounds could not be read (${error.message})`);
		}
		return {
			get rounds() { return rounds; },
			// Keeps a finished round: `by` is the hitter's name, `date` the day, yyyy-mm-dd.
			add({ feet, homers, longest, best }, by, date) {
				rounds = Leaderboard.rank([...rounds, { feet, homers, longest, best, by, date }]).slice(0, KEEP).map(({ place, ...round }) => round);
				try { store.setItem(key, JSON.stringify({ version: VERSION, rounds })); } catch (error) { console.warn(`The derby's rounds were not saved (${error.message})`); }
			},
			// His one row for the board, in an array; empty before any round. `recordFeet` is the record kept since before rounds were
			// saved (the `derby` block's book). That book keeps each best apart, so when its feet are higher than every saved round's,
			// the rest of that round is not known.
			mine(recordFeet) {
				const [top] = rounds;
				if (recordFeet > (top?.feet ?? 0)) return [{ ...ME, feet: recordFeet, homers: null, longest: null, best: null }];
				return top ? [{ ...top, ...ME }] : [];
			}
		};
	}

	return { KEEP, ME, book };
})();

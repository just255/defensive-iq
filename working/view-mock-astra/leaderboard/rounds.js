// The player's own finished derby rounds, the best ones kept on this phone, and what they say is his on the board: his row, and
// which of the typed rows are his too. Pure: the page hands in the storage. Loaded after the leaderboard's rules (board.js),
// which say which rounds are best.
globalThis.DerbyRounds = (() => {
	"use strict";

	const KEEP = 10, VERSION = 1;
	// Who he is on the board.
	const ME = { id: "you", name: "You", kind: "you" };
	const sound = (round) => Leaderboard.SCORES.every((score) => Number.isFinite(round?.[score]));
	// What makes a typed row and a saved round the same round. Not `best`: a typed row may not know it.
	const SAME = ["feet", "homers", "longest", "by"];
	const same = (row, round) => SAME.every((field) => row[field] === round[field]);

	// A list kept in `store` (anything Storage-shaped) under `key`; `name` is what it holds, in the store and in a warning. Other tabs save
	// there too: see SharedSave. A list it cannot read, or with an item that is not `sound`, warns and counts as none, and the next change
	// writes over it; but a newer page's list, by its version number, is left alone, and the changes wait. One it cannot write warns.
	function shelf(store, key, name, sound) {
		return SharedSave.open({
			load: () => store.getItem(key),
			store: (text) => store.setItem(key, text),
			parse(text) {
				const read = JSON.parse(text);
				if (read === null) return null;
				if (read.version !== VERSION || !Array.isArray(read[name]) || !read[name].every(sound)) {
					throw Object.assign(new Error(`not ${name} this page can read`), { newer: read.version > VERSION });
				}
				return read[name];
			},
			format: (list) => JSON.stringify({ version: VERSION, [name]: list }),
			start: [],
			leaves: ({ newer }) => newer === true,
			unreadable: (error) => console.warn(`The derby's saved ${name} could not be read (${error.message})`),
			unsaved: (error) => console.warn(`The derby's ${name} were not saved (${error.message})`),
		});
	}

	// The saved rounds in `store`, best first, and the ids of the typed rows that are his. With a store that fails, both last until
	// the page closes.
	function book(store, key = "count-derby-rounds", ownKey = "count-derby-own-rows") {
		const rounds = shelf(store, key, "rounds", sound), own = shelf(store, ownKey, "ownRows", (id) => typeof id === "string");
		// The typed rows that are someone else's: his own round is on the board as "You".
		const others = (rows) => rows.filter(({ id }) => !own.value.includes(id));
		return {
			get rounds() { return rounds.value; },
			// Keeps a finished round: `by` is the hitter's name, `date` the day, yyyy-mm-dd.
			add({ feet, homers, longest, best }, by, date) {
				rounds.change((now) => Leaderboard.rank([...now, { feet, homers, longest, best, by, date }]).slice(0, KEEP).map(({ place, ...round }) => round));
			},
			// Remembers which of the typed `rows` are his: those of a round saved here. Called before each round, while the rounds still
			// hold it; a row once his stays his, whatever he plays or is typed later.
			claim(rows) {
				const found = others(rows).filter((row) => rounds.value.some((round) => same(row, round))).map(({ id }) => id);
				if (found.length) own.change((now) => [...new Set([...now, ...found])]);
			},
			others,
			// His one row for the board, in an array; empty before any round. `recordFeet` is the record kept since before rounds were
			// saved (the `derby` block's book). That book keeps each best apart, so when its feet are higher than every saved round's,
			// the rest of that round is not known.
			mine(recordFeet) {
				const [top] = rounds.value;
				if (recordFeet > (top?.feet ?? 0)) return [{ ...ME, feet: recordFeet, homers: null, longest: null, best: null }];
				return top ? [{ ...top, ...ME }] : [];
			}
		};
	}

	return { KEEP, ME, book };
})();

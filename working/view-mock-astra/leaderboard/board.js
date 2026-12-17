// The leaderboard's rules: who ranks where, and who is near whom. Pure: the caller hands in the sources, and nothing here
// reads a game, the page or the storage.
//
// A row is { id, name, kind, feet, homers, longest, best, date?, by? }. `kind` is "computer", "you", or later "friend";
// `homers`, `longest` and `best` (the longest streak) are null when not known; `by` is the line under the name.
// A source is { name, rows() }, where rows() gives what the source holds now.
globalThis.Leaderboard = (() => {
	"use strict";

	// A finished round's numbers, and the ones that rank it, in order.
	const SCORES = ["feet", "homers", "longest", "best"], RANKED_BY = ["feet", "homers", "longest"];
	// Below 0 when `a` ranks ahead of `b`. A number that is not known counts as 0.
	function compare(a, b) {
		for (const score of RANKED_BY) {
			const ahead = (b[score] ?? 0) - (a[score] ?? 0);
			if (ahead) return ahead;
		}
		return 0;
	}

	// A new array, best first, each row with its `place`. Equal rows share a place, the next one skips (1, 2, 2, 4), and they
	// keep the order they came in.
	function rank(rows) {
		const sorted = [...rows].sort(compare);
		return sorted.map((row) => ({ ...row, place: 1 + sorted.findIndex((other) => compare(other, row) === 0) }));
	}

	// Every sound row of every source. A source that throws, or a row with no name or no finite feet, is left out with a
	// warning, so one bad source never takes the board down.
	function collect(sources) {
		return sources.flatMap((source) => {
			let rows;
			try {
				rows = [...source.rows()];
			} catch (error) {
				console.warn(`The leaderboard goes on without ${source.name} (${error.message})`);
				return [];
			}
			return rows.filter((row) => {
				const sound = Boolean(row?.name) && Number.isFinite(row.feet);
				if (!sound) console.warn(`The leaderboard dropped a row of ${source.name} with no name or no feet: ${JSON.stringify(row)}`);
				return sound;
			});
		});
	}

	// The `n` neighboring rows with `id` in the middle, shifted at the top and the bottom so there are always `n` (or all).
	function around(ranked, id, n = 3) {
		const at = ranked.findIndex((row) => row.id === id);
		if (at < 0) throw new Error(`no row ${id} on the board`);
		const from = Math.max(0, Math.min(at - Math.floor(n / 2), ranked.length - n));
		return ranked.slice(from, from + n);
	}

	// 1st, 2nd, 3rd, 4th, 11th, 21st.
	function ordinal(n) {
		const teen = n % 100 > 10 && n % 100 < 14;
		return `${n}${(!teen && { 1: "st", 2: "nd", 3: "rd" }[n % 10]) || "th"}`;
	}

	return { SCORES, rank, collect, around, ordinal };
})();

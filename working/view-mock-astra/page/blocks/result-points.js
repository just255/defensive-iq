// What a result is worth in the full game, and the score of a day. PLACEHOLDERS, to tune by play. Practice has its own rule
// (`SITUATIONS` in main/work-the-count.js). Pure.
globalThis.ResultPoints = (() => {
	"use strict";

	// A share of the Result part, before the runs: a walk, and a single, a double, a triple and a homer.
	const WORTH = { walk: 0.6, hits: [0.7, 0.85, 0.95, 1] };
	// What each run adds by how close the score was before the pitch, either way: [as far as, share].
	const PER_RUN = [[2, 0.5], [4, 0.25], [Infinity, 0.1]];
	// Two or more outs on the play leave this much of the runs' share.
	const MANY_OUTS = 0.5;

	// `share` with the runs in: `runs` on the board from this pitch, `gap` the score's difference before it, `outs` made on it.
	function withRuns(share, { runs, gap, outs }) {
		const each = PER_RUN.find(([most]) => Math.abs(gap) <= most)[1];
		return Math.min(1, share + runs * each * (outs > 1 ? MANY_OUTS : 1));
	}

	const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
	// The day's score: the mean of his at-bats' own means, rounded once. `atBats`: each one's pitch scores.
	const day = (atBats) => Math.round(mean(atBats.map(mean)));

	return { WORTH, withRuns, day };
})();

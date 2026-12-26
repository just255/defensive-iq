// What a result is worth in the full game, and the score of a day. PLACEHOLDERS, to tune by play. Practice has its own rule
// (`SITUATIONS` in main/work-the-count.js). Pure. Uses game-rules.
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

	// ---- Clutch points, beside the day's score and never in it ----
	// The first innings of the middle and of the late part of a game, and the lead, either way, that is still close.
	const LATER = [4, 7], CLOSE = 2;
	// What his runs did to the game, `was` and `is` being the home lead before and after them: the first that fits counts.
	// [fits, points early, in the middle, late].
	const CLUTCH = [
		[({ is, over }) => over && is > 0, 20, 20, 20],   // the game is won on it
		[({ was, is }) => was <= 0 && is > 0, 8, 12, 16],   // his team takes the lead
		[({ was, is }) => was < 0 && is === 0, 6, 9, 12],   // it is tied
		[({ was, is }) => is >= -CLOSE && was <= CLOSE, 4, 6, 8],   // it is close
	];
	const lead = ({ runs }) => runs[GameRules.HOME] - runs[GameRules.AWAY];
	// The clutch points of one at-bat of his, an entry of GameScript's log. Its inning is the one it began in.
	function clutch({ before, after, runs }) {
		if (!runs) return 0;
		const game = { was: lead(before), is: lead(after), over: after.over }, [, ...points] = CLUTCH.find(([fits]) => fits(game)) ?? [];
		return points[LATER.filter((from) => before.inning >= from).length] ?? 0;
	}
	// A day's: `atBats` are his entries of the log.
	const dayClutch = (atBats) => atBats.reduce((sum, entry) => sum + clutch(entry), 0);

	return { WORTH, withRuns, day, clutch, dayClutch };
})();

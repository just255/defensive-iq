// What the speed test makes of the times of its frames: the screen's beat, what each part comes to, where its longest gap came from, and the text he
// copies. Pure sums: the page hands in the times and the steps of its frames, in ms, and what it counted.
globalThis.FrameTimes = (() => {
	"use strict";

	// A gap counts only when it began this long after its part did: what was just made or turned to is still being readied.
	const SETTLE_MS = 300;
	const PER = 100;

	const gapsOf = (times) => times.slice(1).map((time, i) => ({ from: times[i], ms: time - times[i], i }));
	const counted = (times) => gapsOf(times).filter(({ from }) => from - times[0] >= SETTLE_MS);

	const sorted = (gaps) => gaps.map(({ ms }) => ms).sort((a, b) => a - b);
	// Of gaps in order, the one that this share of them comes before.
	const rank = (gaps, share) => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * share))];
	const MIDDLE = 1 / 2;

	// The time from one beat of the screen to the next: the middle one of the gaps between `times`, taken while nothing was drawn.
	function beatOf(times) {
		const gaps = sorted(gapsOf(times));
		if (!gaps.length) {
			throw new Error("The screen's beat needs at least two times");
		}
		return rank(gaps, MIDDLE);
	}

	// How evenly the pictures of a part came, ms: the middle gap, the shortest of the slowest one in a hundred, and the longest. Null when no gap counted.
	function spread(times) {
		const gaps = sorted(counted(times));
		return gaps.length ? { middle: rank(gaps, MIDDLE), slowest: rank(gaps, 1 - 1 / PER), longest: gaps.at(-1) } : null;
	}

	// One part, from the times of its frames; the first is its start. `missed`: the beats with no new picture, n - 1 in a gap of n beats.
	// Null when it was over before a gap counted.
	function measure(times, beat) {
		const gaps = counted(times).map(({ ms }) => ms);
		if (!gaps.length) {
			return null;
		}
		const missed = gaps.reduce((sum, ms) => sum + Math.max(0, Math.round(ms / beat) - 1), 0);
		return { pictures: gaps.length, mean: gaps.reduce((sum, ms) => sum + ms, 0) / gaps.length, longest: Math.max(...gaps), missed,
			missedShare: PER * missed / (gaps.length + missed) };
	}

	// The longest gap of a part: how far into it it began, ms, how much of it was the page's own work, and the step that took most of that. `steps` are
	// those of each frame, { name: ms }: a frame's work is done in the gap that begins with it. Null when no gap counted.
	function longestGap(times, steps) {
		const gaps = counted(times);
		if (!gaps.length) {
			return null;
		}
		const { from, ms, i } = gaps.reduce((longest, gap) => gap.ms > longest.ms ? gap : longest), did = Object.entries(steps[i]);
		const [step, stepMs] = did.reduce((most, one) => one[1] > most[1] ? one : most, ["none", 0]), own = did.reduce((sum, [, took]) => sum + took, 0);
		return { began: from - times[0], ms, own, outside: Math.max(0, ms - own), step, stepMs };
	}

	const NAME_WIDTH = 14, HEADS = ["mean", "longest", "missed", "triangles", "calls"];
	const GAP_HEADS = ["began", "own ms", "outside", "most in"], STEP_WIDTH = 14;
	const line = (name, cells, heads = HEADS) => name.padEnd(NAME_WIDTH) + cells.map((cell, i) => String(cell).padStart(heads[i].length + 1)).join("");
	const tenths = (value) => value.toFixed(1);

	// `heads`: lines about the phone and the test. `rounds`: [{ name, parks: [{ name, parts }] }], a part { name, times, steps, triangles, calls }, or
	// { name, none } with the reason why it was not run.
	function text({ heads, beat, rounds }) {
		const row = ({ name, none, times, triangles, calls }) => {
			if (none) {
				return `${` ${name}`.padEnd(NAME_WIDTH)} ${none}`;
			}
			const part = measure(times, beat);
			return line(` ${name}`, part ? [tenths(part.mean), tenths(part.longest), tenths(part.missedShare), triangles, calls] : ["-", "-", "-", triangles, calls]);
		};
		// Where the longest gap came from, under the numbers of its round. The last cell stands on its left side: a word and its ms.
		const gapLine = (name, cells, last) => `${line(name, cells, GAP_HEADS)}  ${last.padEnd(STEP_WIDTH)}`.trimEnd();
		const gapRow = ({ name, times, steps }) => {
			const gap = longestGap(times, steps);
			return gap ? gapLine(` ${name}`, [Math.round(gap.began), tenths(gap.own), tenths(gap.outside)], `${gap.step} ${tenths(gap.stepMs)}`) : gapLine(` ${name}`, ["-", "-", "-"], "-");
		};
		const gapsIn = (parks) => ["", gapLine("Longest gap", GAP_HEADS.slice(0, 3), GAP_HEADS[3]),
			...parks.flatMap((park) => [park.name, ...park.parts.filter(({ none }) => !none).map(gapRow)])];
		return [...heads, `Screen beat ${tenths(beat)} ms, ${Math.round(1000 / beat)} a second`,
			"Mean and longest: ms from picture to picture.", `Missed: beats with no new picture, in ${PER}.`,
			"Longest gap: began, ms into its part. Own ms:", "our own work in it; most in: the step with most", "of that. Outside: the rest, the wait for the", "screen's beat too.",
			...rounds.flatMap(({ name, parks }) => ["", line(name, HEADS), ...parks.flatMap((park) => [park.name, ...park.parts.map(row)]), ...gapsIn(parks)])].join("\n");
	}

	return { beatOf, spread, measure, longestGap, text };
})();

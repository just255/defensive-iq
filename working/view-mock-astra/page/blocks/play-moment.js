// A timeline of PlayTimeline read at a moment, `t` ms from its start: the board, the tags, a man's place and the ball's. Pure: it decides
// nothing and keeps nothing, so the same moment always reads the same. Uses tl-play, play-timeline.
globalThis.PlayMoment = (() => {
	"use strict";

	const { EMPTY, EMPTY_BASES, OUTS_PER_HALF } = TL.Regulation, along = PlayTimeline.toward;
	const FLY_EASE = 1.25, HOPS = 3, HOP_M = 1.1;   // how much a fly slows on its way, and how often and how high a ground ball hops
	const samePlace = (a, b) => a.every((v, i) => v === b[i]);
	const until = ({ events }, t) => events.filter((event) => event.t <= t);

	// The board: { inning, half, runs, outs, bases }, as it stood before the play and as its events have changed it.
	function boardAt(play, t) {
		const { inning, half, runs, outs, bases } = play.entry.before, board = { inning, half, runs: [...runs], outs, bases: [...bases] };
		for (const { what, base, slot } of until(play, t)) {
			if (what === "leave") board.bases[base - 1] = EMPTY;
			if (what === "reach") board.bases[base - 1] = slot;
			if (what === "run") board.runs[half] += 1;
			if (what === "out") {
				board.outs += 1;
				if (board.outs === OUTS_PER_HALF) board.bases = [...EMPTY_BASES];
			}
		}
		return board;
	}

	// What is written on the picture, in order: [{ what: "out" or "run", text, p, t: since when }], every out and the last run's "+N", and
	// { what: "gone", text: "", p, t } for a homer's burst.
	function tagsAt(play, t) {
		const events = until(play, t), runs = events.filter(({ what }) => what === "run"), TEXTS = { out: "OUT", run: `+${runs.length}`, gone: "" };
		return events.filter((event) => event.what in TEXTS && (event.what !== "run" || event === runs.at(-1)))
			.map(({ what, p, t: since }) => ({ what, text: TEXTS[what], p, t: since }));
	}

	// Whether words and list may tell the result, and the runs that are home by now.
	function toldAt(play, t) {
		const events = until(play, t), count = (kind) => events.filter(({ what }) => what === kind).length;
		return { told: count("call") > 0, runs: count("run") };
	}

	// Where a man with `keys` is: { p, moving, toward: the place he goes to, or stands on }.
	function manAt(keys, t) {
		const i = keys.findIndex((key) => key.t > t), here = keys.at(i < 0 ? -1 : Math.max(0, i - 1));
		if (i <= 0) return { p: here.p, moving: false, toward: i < 0 ? here.p : keys[Math.min(1, keys.length - 1)].p };
		const next = keys[i];
		return { p: along(here.p, next.p, (t - here.t) / (next.t - here.t)), moving: !samePlace(here.p, next.p), toward: next.p };
	}

	// Where the ball of `flights` is: { p, h: meters up, kind: the flight's, done: it is at that flight's end }, or null before the pitch.
	function ballAt(flights, t) {
		const now = flights.findLast(({ t0 }) => t0 <= t);
		if (!now) return null;
		const { t0, t1, from, to, h0, h1, peak, kind } = now, u = Math.min(1, (t - t0) / (t1 - t0));
		const hop = kind === "ground" ? Math.abs(Math.sin(u * Math.PI * HOPS)) * HOP_M * (1 - u) : 0;
		return { p: along(from, to, kind === "fly" ? 1 - (1 - u) ** FLY_EASE : u), h: h0 + (h1 - h0) * u + 4 * peak * u * (1 - u) + hop, kind, done: u === 1 };
	}

	return { boardAt, tagsAt, toldAt, manAt, ballAt };
})();

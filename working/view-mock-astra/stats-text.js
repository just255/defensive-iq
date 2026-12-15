// The Count's stats (SHEET-11, plan-11 section 1): the panel's words and number formats, ported from the approved
// mock's "Formatting" code (working/stats-mock/stats-mock.html): percent, inches, timing ms early / late / on time,
// the dash for no value, signed amounts, and a pitch type's plural from the game's names (page.pitchTypes). US
// English. Classic script: it adds CountStats.text and reads `page` and CountStats.math only inside its functions.
globalThis.CountStats ??= {};

CountStats.text = (() => {
	"use strict";

	// Shown for a value that does not exist (a rate over an empty sample is null).
	const DASH = "–";
	// A miss smaller than this (in) reads as "0.0 in" with no side: it rounds to nothing at one decimal.
	const ZERO_IN = 0.05;

	const pct = (v) => `${Math.round(v * 100)}%`;
	const inches = (v) => `${v.toFixed(1)} in`;
	const orDash = (v, format) => (v === null ? DASH : format(v));

	// A timing's size in whole ms, its side ("early" below 0, else "late"), and its word: "on time" by the page's own
	// rule (CountStats.math.onTime), else its side.
	const msSize = (ms) => Math.round(Math.abs(ms));
	const msSide = (ms) => (ms < 0 ? "early" : "late");
	const msWay = (ms, page) => (CountStats.math.onTime(ms, page) ? "on time" : msSide(ms));
	const msText = (ms, page) => `${msSize(ms)} ms ${msWay(ms, page)}`;

	// An average miss along one axis: its size and which way ("1.6 in outside"), "0.0 in" when it rounds to nothing,
	// the dash for none.
	function signedIn(v, positive, negative) {
		if (v === null) {
			return DASH;
		}
		return Math.abs(v) < ZERO_IN ? inches(0) : `${inches(Math.abs(v))} ${v > 0 ? positive : negative}`;
	}

	// A lean's amount with its sign: whole ms ("+15 ms", "-24 ms") and inches to one decimal ("+1.7 in").
	function plusMs(ms) {
		const m = Math.round(ms);
		return `${m > 0 ? "+" : ""}${m} ms`;
	}
	function plusIn(v) {
		return `${v > 0 ? "+" : "-"}${inches(Math.abs(v))}`;
	}

	// The plural of a pitch type, from its game name in page.pitchTypes ("four-seam" -> "fastballs"). Throws for a
	// kind the page lacks.
	function plural(kind, page) {
		const type = page.pitchTypes.find((t) => t.kind === kind);
		if (type === undefined) {
			throw new Error(`CountStats.text.plural: kind ${JSON.stringify(kind)} is not a kind of page.pitchTypes`);
		}
		return type.name.toLowerCase() + "s";
	}

	return { DASH, pct, inches, orDash, msSize, msSide, msWay, msText, signedIn, plusMs, plusIn, plural };
})();

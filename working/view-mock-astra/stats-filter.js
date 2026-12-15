// The Count's stats (SHEET-11, plan-11 section 3 items 3-4): selects the records the panel shows, by pitch type,
// level and span (today in the device's local calendar day, or all time). Classic script: it adds
// CountStats.filter and touches nothing else.
globalThis.CountStats ??= {};

CountStats.filter = (() => {
	"use strict";

	// Whether ms-since-epoch times `a` and `b` fall on the same local calendar day.
	function sameLocalDay(a, b) {
		const da = new Date(a);
		const db = new Date(b);
		return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth() && da.getDate() === db.getDate();
	}

	// The records of `records` (order kept) whose type is `kind` ("all", or a `kind` of page.pitchTypes), whose level
	// is `level` ("all", or a key of page.levels), and, for `span` "today", whose `t` falls on `now`'s local calendar
	// day (`now` in ms since epoch; span "all" keeps every day). Throws on any other kind, level or span, and on a
	// `now` that is not a time when span is "today".
	function select(records, { kind, level, span, now }, page) {
		if (kind !== "all" && !page.pitchTypes.some((type) => type.kind === kind)) {
			throw new Error(`filter.select: kind ${JSON.stringify(kind)} is not "all" or a kind of page.pitchTypes`);
		}
		if (level !== "all" && !Object.hasOwn(page.levels, level)) {
			throw new Error(`filter.select: level ${JSON.stringify(level)} is not "all" or a key of page.levels`);
		}
		if (span !== "today" && span !== "all") {
			throw new Error(`filter.select: span ${JSON.stringify(span)} is not "today" or "all"`);
		}
		if (span === "today" && !Number.isFinite(now)) {
			throw new Error(`filter.select: now ${JSON.stringify(now)} is not a time in ms`);
		}
		return records.filter((r) => (kind === "all" || r.kind === kind) && (level === "all" || r.level === level)
			&& (span === "all" || sameLocalDay(r.t, now)));
	}

	return { select };
})();

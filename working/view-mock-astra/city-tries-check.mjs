// node city-tries-check.mjs [folder]: a phone that could not hold the city twice running is not asked for it again until a new version (T16). It
// runs the page's own city-tries.js on a made-up phone: each new run of the file on the same phone is a new page, and one that is never told it is
// left was ended. Each rule is tried on wrong versions of the file too, and a row passes only when the real file holds and every wrong version is
// caught. folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { checker, runWith } from "./tl-blocks.mjs";
import { codeOf, rowsOf } from "./wrong-versions.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname, { check, passed, failures } = checker(), holds = rowsOf(check);
const FILE = "page/main/city-tries.js", KEY = "count-city-tries", VERSION = 7;
// One unfinished making of this version, as the phone keeps it.
const ONE = '{"version":7,"count":1}';

// A phone: what it keeps, how often it was written to, and what its pages warned of. `isFull`: it throws at every write.
function phone({ kept = null, isFull = false } = {}) {
	const texts = new Map(kept === null ? [] : [[KEY, kept]]), seen = { writes: 0, warnings: [] };
	const write = (change) => {
		if (isFull) throw new Error("the phone is full");
		seen.writes++;
		change();
	};
	seen.store = { getItem: (key) => texts.get(key) ?? null, setItem: (key, text) => write(() => texts.set(key, text)), removeItem: (key) => write(() => texts.delete(key)) };
	seen.kept = () => seen.store.getItem(KEY);
	return seen;
}
// A page that opens on that phone.
function page(on, edits, version = VERSION) {
	const heard = {}, addEventListener = (name, run) => { heard[name] = run; }, document = { hidden: false, addEventListener };
	const tries = runWith(`${codeOf(FOLDER, [FILE], edits)}\nreturn cityTries;`, {
		JSON, Number, Error, VERSION: version, document, addEventListener, deviceStore: on.store, console: { warn: (text) => { on.warnings.push(text); } },
	});
	const see = (isHidden) => { document.hidden = isHidden; heard.visibilitychange?.(); };
	return { tries, hide: () => see(true), show: () => see(false), leave: () => heard.pagehide?.() };
}
const change = (old, next) => [[FILE, old, next]];
const NO_PAGEHIDE = change("  addEventListener('pagehide', () => note(true));\n", "");

await holds("T16 two pages in a row that end while a city is being made: the third may not begin it, nor the fourth; with another version it may",
	{ first: true, second: true, third: false, fourth: false, "with another version": true }, (edits) => {
		const on = phone(), may = (version) => {
			const { tries } = page(on, edits, version);
			const is = tries.mayBegin;
			if (is) tries.begin();
			return is;
		};
		return { first: may(), second: may(), third: may(), fourth: may(), "with another version": may(VERSION + 1) };
	}, {
		"the version is not compared": change("return version === VERSION ? count : NONE;", "return count;"),
		"count: before in place of before + 1": change("count: before + 1", "count: before"),
	});

await holds("T16 a making is noted while it runs; pagehide and its end take the note away, and with nothing under way neither writes",
	{ "while it is made": ONE, "after pagehide": null, "after its end": null, "writes with nothing under way": 0 }, (edits) => {
		const [left, ended, idle] = [phone(), phone(), phone()], seen = {};
		const one = page(left, edits), other = page(ended, edits), third = page(idle, edits);
		one.tries.begin();
		seen["while it is made"] = left.kept();
		one.leave();
		other.tries.begin();
		other.tries.end();
		third.leave();
		third.tries.end();
		return Object.assign(seen, { "after pagehide": left.kept(), "after its end": ended.kept(), "writes with nothing under way": idle.writes });
	}, {
		"pagehide is not heard": NO_PAGEHIDE,
		"end is left out": change("      if (!isUnderWay) return;\n      isUnderWay = false;\n", "      return;\n"),
	});

await holds("T16 a hidden page: ended there it does not count; seen again and ended then it does; with nothing under way it writes nothing",
	{ "ended hidden, the third": true, "seen again, the third": false, "begun hidden": null, "begun hidden, then seen": ONE, "writes with nothing under way": 0 }, (edits) => {
		const thirdAfter = (does) => {
			const on = phone();
			for (let i = 0; i < 2; i++) {
				const one = page(on, edits);
				one.tries.begin();
				does(one);
			}
			return page(on, edits).tries.mayBegin;
		};
		const late = phone(), idle = phone(), one = page(late, edits), other = page(idle, edits);
		one.hide();
		one.tries.begin();
		const begunHidden = late.kept();
		one.show();
		other.hide();
		other.show();
		return {
			"ended hidden, the third": thirdAfter((it) => it.hide()), "seen again, the third": thirdAfter((it) => { it.hide(); it.show(); }),
			"begun hidden": begunHidden, "begun hidden, then seen": late.kept(), "writes with nothing under way": idle.writes,
		};
	}, {
		"visibilitychange is not heard": change("  document.addEventListener('visibilitychange', () => note(document.hidden));\n", ""),
		"not written again when seen again": change("() => note(document.hidden));", "() => { if (document.hidden) note(true); });"),
		"begun as if seen": change("      note(document.hidden);\n", "      note(false);\n"),
	});

await holds("T16 a making that ended breaks the row: the next one of the same page counts as the first", { "noted then": ONE, "the next page may": true }, (edits) => {
	const on = phone({ kept: ONE }), one = page(on, edits);
	one.tries.begin();
	one.tries.end();
	one.tries.begin();
	return { "noted then": on.kept(), "the next page may": page(on, edits).tries.mayBegin };
}, { "the row goes on": change("      before = NONE;\n", "") });

const UNREADABLE = ["no JSON", "null", "{}", '{"version":7}', '{"version":7,"count":"2"}'];
await holds("T16 a text that cannot be read, or is no version and count: a making may begin, with one warning",
	Object.fromEntries(UNREADABLE.map((text) => [text, "may, 1 warning"])), (edits) => Object.fromEntries(UNREADABLE.map((text) => {
		const on = phone({ kept: text }), { tries } = page(on, edits);
		return [text, `${tries.mayBegin ? "may" : "may not"}, ${on.warnings.length} warning`];
	})), {
		"the form is not asked": change("      if (!Number.isInteger(version) || !Number.isInteger(count)) throw new Error('not a version and a count');\n", ""),
	});

await holds("T16 a phone that throws at every write: a making may begin, and one warning is all", { may: true, warnings: 1 }, (edits) => {
	const on = phone({ isFull: true }), one = page(on, edits), { mayBegin } = one.tries;
	one.tries.begin();
	one.hide();
	one.show();
	one.tries.end();
	one.tries.begin();
	one.leave();
	return { may: mayBegin, warnings: on.warnings.length };
}, { "a warning at every write": change("      if (!hasWarned) console.warn", "      console.warn") });

console.log(`CITY-TRIES: ${failures.length ? `FAIL ${failures.length} of ${passed() + failures.length}: ${failures.join("; ")}` : `PASS ${passed()}`}`);
process.exitCode = failures.length ? 1 : 0;

// node news-check.mjs [folder]: who sees the splash after an update, the notes of every version, how What's New folds them, and the splash's
// digits. It runs the page's own files with stand-ins for the browser. Each rule is tried on wrong versions of those files too, and a row passes
// only when the real files hold and every wrong version is caught. folder: the copy to check, the one this file is in when left out.
// Exit 0 on PASS, 1 on any [FAIL].
import { join } from "node:path";
import { PAGE, pageModules, pagePieces } from "./build-page.mjs";
import { filesIn } from "./player/sources-hash.mjs";
import { readText } from "./read-text.mjs";
import { anything, checker, loadPage, pageDecl, runWith } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname, builtPage = join(FOLDER, PAGE);
const { check, row, failures } = checker();
const MAIN = "page/main/", SEEN = `${MAIN}seen-version.js`, OPENING = `${MAIN}open-page.js`, SPLASH = `${MAIN}splash.js`, NEWS = `${MAIN}whats-new.js`;
const DIGITS = `${MAIN}block-digits.js`, RELEASE_LIST = `${MAIN}releases.js`, VERSION_FILE = `${MAIN}version.js`;
const parts = new Map(pagePieces(FOLDER).filter(({ file }) => file.endsWith(".js")).map(({ file, text }) => [file, text]));

// The text of `files`, joined as in the page. An edit [file, old text, new text] makes a wrong version: the old text must be there once.
function code(files, edits = []) {
	return files.map((file) => edits.filter(([where]) => where === file).reduce((text, [, from, to]) => {
		if (text.split(from).length !== 2) throw new Error(`${file} has ${JSON.stringify(from)} ${text.split(from).length - 1} times, want once`);
		return text.replace(from, () => to);
	}, parts.get(file) ?? readText(join(FOLDER, file)))).join("\n");
}
// One row: `wrongs(edits)` says what is wrong, "" for nothing. Each of `versions`, { name: edits }, must be caught.
function holds(name, wrongs, versions) {
	row(name, () => {
		const real = wrongs([]), missed = Object.keys(versions).filter((version) => !wrongs(versions[version]));
		const told = `wrong versions caught: ${Object.keys(versions).length - missed.length} of ${Object.keys(versions).length} (${Object.keys(versions).join("; ")})`;
		return [!real && !missed.length, [real, missed.length && `NOT CAUGHT: ${missed.join("; ")}`, told].filter(Boolean).join(" | ")];
	});
}
const differences = (wanted, seen) => Object.keys(wanted).filter((name) => wanted[name] !== seen[name]).map((name) => `${name}: ${seen[name]}, not ${wanted[name]}`).join("; ");
const builtIns = { Array, Date, Intl, JSON, Math, Number, Object, String, URLSearchParams };

// ---- Who sees the splash ----
const BUILD = 66, PLAYED = { "count-derby": "{}" };
// What a device keeps, in `texts`. `blocked`: "access" throws where localStorage is named, "write" only where it is written.
function device(texts, blocked) {
	const store = { getItem: (key) => texts[key] ?? null, setItem(key, value) { if (blocked === "write") throw new Error("no room"); texts[key] = String(value); } };
	return { get localStorage() { if (blocked === "access") throw new Error("blocked"); return store; } };
}
const { Staff, SwingPlan } = loadPage(["tl-physics", "tl-play", "tl-pitching", "staff", "swing-plan"], builtPage);
const SwingDaily = { today: () => "2027-01-01" };
// Opens the page once on a device that keeps `texts`. Work the Count's Practice saves the last pitcher through newGame().
// Gives whether the splash is up, the warnings, and `play()`, his press on Play.
function openPage({ texts, address = "", state = null, blocked, build = BUILD, edits }) {
	const elements = {}, warnings = [], query = new URLSearchParams(address), history = { state, go() {} };
	const element = () => { const inside = {}; return { hidden: true, dataset: {}, addEventListener() {}, focus() {}, getBoundingClientRect: () => anything, querySelector: (selector) => inside[selector] ??= element() }; };
	const kept = device(texts, blocked), given = {
		...builtIns, query, history, VERSION: build, mode: query.get("mode") ?? "live", menu: pageDecl(builtPage, "menu", { history, query }), $: (id) => elements[id] ??= element(),
		console: { warn: (words) => { warnings.push(words); } },
		fullGame: { on: false }, game: { counted: false, tally: {} }, order: {}, Staff, SwingPlan, SwingDaily,
	};
	Object.defineProperty(given, "localStorage", { enumerable: true, get: () => kept.localStorage });
	runWith(code([VERSION_FILE, RELEASE_LIST, `${MAIN}device-store.js`, `${MAIN}new-game.js`, SPLASH, SEEN, OPENING], edits).replace(/^const VERSION = \d+;$/m, ""), given);
	return { splash: !elements.splash.hidden, warnings, play: () => elements.splash.querySelector("[data-do=play]").onclick() };
}
const { SEEN_KEY, SAVED_KEYS, LAST_PITCHER_KEY } = runWith(`${code([`${MAIN}new-game.js`, SEEN])}\nreturn { SEEN_KEY, SAVED_KEYS, LAST_PITCHER_KEY };`, builtIns);
const seenIn = (texts) => texts[SEEN_KEY] ?? "none", withSeen = (texts, build) => ({ ...texts, [SEEN_KEY]: String(build) });
const DUE = "build <= (seen ?? NONE_SEEN)", STORE_NEW = "if (seen === null) keepSeen(store, build);", TRY = "return keepSeen(store, seen ?? NONE_SEEN);";

holds("C1 the splash shows on a newer build than the last one seen, and after v65, which kept none", (edits) => {
	const at = (texts) => openPage({ texts, edits }).splash;
	return differences({ "none seen": true, "65 seen": true, "66 seen": false, "67 seen": false },
		{ "none seen": at({ ...PLAYED }), "65 seen": at(withSeen(PLAYED, 65)), "66 seen": at(withSeen(PLAYED, 66)), "67 seen": at(withSeen(PLAYED, 67)) });
}, {
	"none seen counts as a new player": [[SEEN, DUE, "build <= (seen ?? build)"]],
	"another build in place of a newer one": [[SEEN, DUE, "build === (seen ?? NONE_SEEN)"]],
});
holds("C2 a new player gets no splash, nor at his next opening after a save", (edits) => {
	const texts = {}, first = openPage({ texts, edits }).splash;
	texts["count-lineup"] = "{}";
	return differences({ first: false, next: false }, { first, next: openPage({ texts, edits }).splash });
}, { "his build is not stored": [[SEEN, STORE_NEW, ""]] });
// The list without `key`: a name nobody uses stands in its place.
const without = (key) => [[SEEN, key === LAST_PITCHER_KEY ? "', LAST_PITCHER_KEY, '" : `'${key}'`, key === LAST_PITCHER_KEY ? "', '" : "'nobody'"]];
holds("C3 each key of saved game data alone counts as having played", (edits) => {
	return differences(Object.fromEntries(SAVED_KEYS.map((key) => [key, true])), Object.fromEntries(SAVED_KEYS.map((key) => [key, openPage({ texts: { [key]: "x" }, edits }).splash])));
}, Object.fromEntries(SAVED_KEYS.map((key) => [`without ${key}`, without(key)])));
holds("C4 opened straight into a mode there is no splash and nothing is stored; ?v= alone is the main menu", (edits) => {
	const linked = { ...PLAYED }, stepped = { ...PLAYED }, link = openPage({ texts: linked, address: "?mode=derby", edits }).splash;
	const step = openPage({ texts: stepped, state: { mode: "live" }, edits }).splash;
	return differences({ "?mode=derby": false, "stored by it": "none", "a step with a mode": false, "stored by the step": "none", "the menu after it": true, "?v=66": true },
		{ "?mode=derby": link, "stored by it": seenIn(linked), "a step with a mode": step, "stored by the step": seenIn(stepped),
			"the menu after it": openPage({ texts: linked, edits }).splash, "?v=66": openPage({ texts: { ...PLAYED }, address: "?v=66", edits }).splash });
}, {
	"stored anyway": [[SEEN, "if (!onMenu ||", "if (!onMenu) keepSeen(store, build);\n  if (!onMenu ||"]],
	"shown in a mode": [[SEEN, "if (!onMenu ||", "if ("]],
});
holds("C5 it comes back after a reload until he presses Play", (edits) => {
	const texts = { ...PLAYED }, first = openPage({ texts, edits }).splash, reloaded = openPage({ texts, edits });
	reloaded.play();
	return differences({ first: true, reloaded: true, "after Play": false }, { first, reloaded: reloaded.splash, "after Play": openPage({ texts, edits }).splash });
}, {
	"stored when it is shown": [[SEEN, TRY, "return keepSeen(store, build);"]],
	"Play stores nothing": [[SPLASH, "markSeen(deviceStore, VERSION);", ""]],
});
holds("T26 a seen value that is no number counts as none seen: the splash shows", (edits) => {
	return differences({ splash: true }, { splash: openPage({ texts: withSeen(PLAYED, "abc"), edits }).splash });
}, { "it counts as this build": [[SEEN, "  return NONE_SEEN;", "  return VERSION;"]] });
holds("T27 a splash that is shown leaves the build seen before as it was", (edits) => {
	const texts = withSeen(PLAYED, 65), { splash } = openPage({ texts, edits });
	return differences({ splash: true, stored: "65" }, { splash, stored: seenIn(texts) });
}, { "the write tried first stores 0": [[SEEN, TRY, "return keepSeen(store, NONE_SEEN);"]] });
holds("T28 an older build seen and no saved game data: no splash, and nothing is stored", (edits) => {
	const texts = withSeen({}, 65), { splash } = openPage({ texts, edits });
	return differences({ splash: false, stored: "65" }, { splash, stored: seenIn(texts) });
}, { "stored as for a new player": [[SEEN, STORE_NEW, "if (seen !== build) keepSeen(store, build);"]] });
holds("T29 Play in an older tab leaves the newer build that another tab has stored since", (edits) => {
	const texts = withSeen(PLAYED, 65), { splash, play } = openPage({ texts, edits });
	texts[SEEN_KEY] = "67";
	play();
	return differences({ splash: true, stored: "67" }, { splash, stored: seenIn(texts) });
}, { "stored without comparing": [[SPLASH, "markSeen(deviceStore, VERSION);", "keepSeen(deviceStore, VERSION);"]] });
// A phone that cannot save, `blocked` as in device(): no splash, one warning.
const cannotSave = (blocked) => (edits) => {
	const { splash, warnings } = openPage({ texts: { ...PLAYED }, blocked, edits });
	return differences({ splash: false, warnings: 1 }, { splash, warnings: warnings.length });
};
holds("C5 storage that cannot be reached: no splash, one warning", cannotSave("access"),
	{ "an empty device counts as an update": [[SEEN, "if (!played) {", "if (false) {"]] });
holds("T15 storage that reads but cannot write: no splash, one warning", cannotSave("write"), {
	"no write is tried": [[SEEN, TRY, "return true;"]],
	"the failure is silent": [[SEEN, "    console.warn(`The version seen was not saved, so What’s New does not open by itself (${error.message})`);\n", ""]],
});
const ASKED = "const played=playedHere(), splashDue=!speedDue && showsSplash({store:deviceStore,build:VERSION,played,onMenu:menu.open});\n";
holds("T14 a new player who opens a mode's address, saves there and then opens the menu gets no splash", (edits) => {
	const texts = {}, link = openPage({ texts, address: "?mode=slow", edits }).splash;
	const saved = SwingPlan.practice(SwingDaily.today()).some(man => man.id === texts[LAST_PITCHER_KEY]);
	return differences({ link: false, "the game saved": true, menu: false }, { link, "the game saved": saved, menu: openPage({ texts, edits }).splash });
}, { "asked after the game started": [[OPENING, ASKED, ""], [OPENING, "selectCamera(preset);", `${ASKED}selectCamera(preset);`]] });

// ---- Every key the page keeps ----
const ASIDE = "count-parks-aside-<number>";
// The keys that `files`, { path: text }, read or write in the device's storage. Throws on one that cannot be told.
function keysUsed(files) {
	const keys = new Set(), all = Object.values(files).join("\n"), untold = [];
	const add = (found, where) => { if (found.length) for (const key of found) keys.add(key); else untold.push(where); };
	const literals = (text, pattern) => [...text.matchAll(pattern)].map(([, key]) => key);
	for (const [file, text] of Object.entries(files)) {
		for (const [call, , name] of text.matchAll(/([\w$]+)\.(?:get|set|remove)Item\(([^),]*)/g)) {
			const literal = name.match(/^(['"])(.+)\1$/)?.[2];
			if (literal) add([literal], file);
			// What the shelf of parks cannot read it lays aside under numbered keys. Never on a phone without count-parks: the text comes from there.
			else if (file.startsWith("park/") && (name.startsWith("`${ASIDE_KEY}${") || name === "place" && text.includes("place=`${ASIDE_KEY}${"))) add(text.includes("ASIDE_KEY=`${PARKS_KEY}-aside-`") ? [ASIDE] : [], `${file}: ${call})`);
			else if (file === `${MAIN}kept-choice.js` && name === "key") add(literals(all, /\bkeptChoice\(\{ key: '([^']+)'/g), file);
			// A book's key is the default of its own parameter; its callers must leave it at that.
			else if (name === "key" && !/\.book\([^()]*,/.test(all)) add(literals(text, /\b(?:key|ownKey) = "([^"]+)"/g), `${file}: ${call})`);
			else add(literals(text.includes(`${name} =`) || text.includes(`${name}=`) ? text : all, new RegExp(`\\b${name.replaceAll("$", "\\$")}\\s*=\\s*['"]([^'"]+)['"]`, "g")), `${file}: ${call})`);
		}
		for (const [call] of text.matchAll(/\bkeptChoice\((?!\{ key: '|\{ key, name)[^,]*/g)) untold.push(`${file}: ${call}`);
		// Storage that is reached another way than by these calls would go unseen.
		for (const [call] of text.matchAll(/\b(?:localStorage\s*(?:\[|\.(?!getItem\()\w+)|sessionStorage|indexedDB)/g)) untold.push(`${file}: ${call}`);
	}
	if (untold.length) throw new Error(`which key? ${untold.join("; ")}`);
	return keys;
}
// The list's own reader is left out: each key must be told by the file that owns it.
// The screen where a player is made is built into a module of its own, for a page of its own: its files are looked at as they are written.
const SCREEN = "player/src/screen/", screenFiles = filesIn(join(FOLDER, SCREEN)).filter(({ file }) => file.endsWith(".mjs")).map(({ file, text }) => [`${SCREEN}${file}`, text]);
// The key of the players' save has its text in the file that reads it: in the built module its name is another one.
const SAVE_FORM = "player/src/save.mjs";
const pageFiles = { ...Object.fromEntries(parts), ...Object.fromEntries(pageModules(FOLDER).map((file) => [file, readText(join(FOLDER, file))])), ...Object.fromEntries(screenFiles),
	[SAVE_FORM]: readText(join(FOLDER, SAVE_FORM)),
	[SEEN]: parts.get(SEEN).replace(/^const hasPlayed = .*$/m, "") };
// Not in the list: the derby's own rows are written only when a saved round exists, the build seen is what the list is asked for, and whether the
// phone could hold the city says nothing of whether somebody has played.
const EXCEPTIONS = ["count-derby-own-rows", "count-city-tries", SEEN_KEY, ASIDE];
row("T16 every key the page reads or writes is in the list of saved game data, or a stated exception", () => {
	const wrongs = (list, files) => {
		let used;
		try { used = keysUsed(files); } catch (error) { return error.message; }
		const missing = [...used].filter((key) => !list.includes(key) && !EXCEPTIONS.includes(key)), unused = [...list, ...EXCEPTIONS].filter((key) => !used.has(key));
		return [missing.length && `not in the list: ${missing.join(", ")}`, unused.length && `nobody uses ${unused.join(", ")}`].filter(Boolean).join("; ");
	};
	const base = wrongs(SAVED_KEYS, pageFiles), withFile = (text) => wrongs(SAVED_KEYS, { ...pageFiles, "page/new.js": text });
	const screenMain = `${SCREEN}main.mjs`, inScreen = (text) => wrongs(SAVED_KEYS, { ...pageFiles, [screenMain]: pageFiles[screenMain].concat(text) });   // throws when the screen is not looked at
	const cases = { ...Object.fromEntries(SAVED_KEYS.map((key) => [`list without ${key}`, wrongs(SAVED_KEYS.filter((other) => other !== key), pageFiles)])),
		"a new key": withFile("deviceStore.setItem('count-new', 1);"), "a new choice": withFile("const c = keptChoice({ key: 'count.new', name: 'New' });"),
		"a key that cannot be told": withFile("deviceStore.setItem(place(), 1);"), "a direct write": withFile("localStorage.count = 1;"),
		"a new key in the player's screen": inScreen("localStorage.setItem('count-new', 1);") };
	const missed = Object.keys(cases).filter((name) => !cases[name]);
	return [!base && !missed.length, [base, missed.length && `NOT CAUGHT: ${missed.join("; ")}`, `${SAVED_KEYS.length} keys and ${EXCEPTIONS.length} exceptions; wrong versions caught: ${Object.keys(cases).length - missed.length} of ${Object.keys(cases).length}`].filter(Boolean).join(" | ")];
});

// ---- The versions and their notes ----
const versionsOf = (edits) => runWith(`${code([VERSION_FILE, RELEASE_LIST], edits)}\nreturn { versionName, RELEASES, splashWords };`, builtIns);
holds("C7 build 66 reads 0.66.0", (edits) => {
	const { versionName } = versionsOf(edits);
	return differences({ 9: "0.9.0", 66: "0.66.0", 126: "0.126.0" }, { 9: versionName(9), 66: versionName(66), 126: versionName(126) });
}, { "the bare number": [[VERSION_FILE, "`0.${build}.0`", "String(build)"]] });
const { RELEASES } = versionsOf([]), NEWEST_TITLE = `title: '${RELEASES[0].title}',`;
const FIRST_NOTES = 49, KINDS = ["New", "Changed", "Fixed"], SPLASH_LINES = 5;
holds("C7 the notes have every version since 0.49.0 once, falling, each with a date, a title and lines", (edits) => {
	const { RELEASES, splashWords } = versionsOf(edits), wrong = [], [newest] = RELEASES, { length: said } = splashWords(newest);
	RELEASES.forEach(({ build, date, title, lines }, i) => {
		if (build !== newest.build - i) wrong.push(`entry ${i + 1} is ${build}, not ${newest.build - i}`);
		if (!/^\d{4}-\d\d-\d\d$/.test(date) || Number.isNaN(Date.parse(date)) || (i && date > RELEASES[i - 1].date)) wrong.push(`${build} has the date ${date}`);
		if (!title || !lines?.length || lines.some(([kind, words]) => !KINDS.includes(kind) || !words)) wrong.push(`${build} lacks a title or a line`);
	});
	if (RELEASES.at(-1).build !== FIRST_NOTES) wrong.push(`the last is ${RELEASES.at(-1).build}`);
	if (!said || said > SPLASH_LINES) wrong.push(`the newest has ${said} lines for the splash`);
	return wrong.join("; ");
}, {
	"a version twice": [[RELEASE_LIST, "{ build: 64,", "{ build: 65,"]],
	"a version left out": [[RELEASE_LIST, "  { build: 64,", "  // { build: 64,"]],
	"the newest without words for the splash": [[RELEASE_LIST, NEWEST_TITLE, `${NEWEST_TITLE} splash: [],`]],
	"six lines for the splash": [[RELEASE_LIST, NEWEST_TITLE, `${NEWEST_TITLE} splash: ['x', 'x', 'x', 'x', 'x', 'x'],`]],
});
const notesBehind = (releases, version) => releases[0].build === version ? "" : `the notes start at ${releases[0].build}, the page is ${version}`;
check("C7 notes one version behind the page are caught", notesBehind(RELEASES, RELEASES[0].build) === "" && notesBehind(RELEASES.slice(1), RELEASES[0].build) !== "", notesBehind(RELEASES.slice(1), RELEASES[0].build));
{
	const behind = notesBehind(RELEASES, pageDecl(builtPage, "VERSION"));
	check("C7 the notes' newest version is this page's", !behind, behind && `${behind}. Write its notes in ${RELEASE_LIST}, or stamp`);
}

// ---- What's New folds the older versions ----
// What the page's own What's New writes for `count` versions up to `newest`: the version of each open row and row, and each fold as "a to b, dates".
function folded(count, newest, edits) {
	const list = { innerHTML: "", focus() {}, toggleAttribute() {}, addEventListener() {} }, page = { querySelector: (selector) => selector === ".releases" ? list : anything, addEventListener() {}, showModal() {} };
	// One version a day, up to the 31st of January 2027 for build 126.
	const day = (build) => new Date(Date.UTC(2027, 0, build - 95)).toISOString().slice(0, 10);
	const releases = Array.from({ length: count }, (_, i) => ({ build: newest - i, date: day(newest - i), title: "x", lines: [["New", "x"]] }));
	const { whatsNew } = runWith(`${code([VERSION_FILE, NEWS], edits)}\nreturn { whatsNew };`, { ...builtIns, $: () => page, document: { querySelectorAll: () => [] }, history: {} });
	whatsNew.show(releases);
	const top = list.innerHTML.split('<details class="ten">')[0], builds = [...top.matchAll(/data-build="(\d+)" (open)?/g)];
	const folds = [...list.innerHTML.matchAll(/<details class="ten"><summary><b>([^<]*)<\/b><time>([^<]*)<\/time>/g)].map(([, name, days]) => `${name}, ${days.replace(/[\u2009\u202f]/g, " ")}`);
	return { open: builds.filter(([, , open]) => open).map(([, build]) => build).join(), rows: builds.slice(1).map(([, build]) => build).join(" "), folds: folds.join("; "), last: list.innerHTML.match(/<p class="earlier">([^<]*)/)[1] };
}
holds("C12 18 and 78 versions: the newest open, eight rows, then tens with their dates", (edits) => {
	const few = folded(18, 66, edits), many = folded(78, 126, edits), NONE = "Updates before these have no notes.";
	const tens = [["0.110.0", "0.117.0"], ["0.100.0", "0.109.0"], ["0.90.0", "0.99.0"], ["0.80.0", "0.89.0"], ["0.70.0", "0.79.0"], ["0.60.0", "0.69.0"], ["0.49.0", "0.59.0"]];
	const names = many.folds.split("; ").map((fold) => fold.split(",")[0]).join("; ");
	return [differences({ open: "66", rows: "65 64 63 62 61 60 59 58", folds: "Older updates, Nov 15 – 23, 2026", last: NONE }, few),
		differences({ open: "126", rows: "125 124 123 122 121 120 119 118", last: NONE }, many), differences({ tens: tens.map((ten) => ten.join(" to ")).join("; ") }, { tens: names })].filter(Boolean).join("; ");
}, {
	"a count in place of the dates": [[NEWS, "<time>${releaseDays(releases)}</time>", "<time>${releases.length} versions</time>"]],
	"the only fold by its versions": [[NEWS, "alone ? 'Older updates' : ", ""]],
	"seven rows": [[NEWS, "NEWS_ROWS = 8", "NEWS_ROWS = 7"]],
	"a short ten of its own": [[NEWS, "NEWS_FEW = 3", "NEWS_FEW = 1"]],
});

// ---- The splash's digits ----
holds("T17 every digit and the point are drawn, and a sign with no outline is left out with a warning", (edits) => {
	const drawn = [], warnings = [], text = "0123456789.";
	const draw = (words) => runWith(`${code([DIGITS], edits)}\neachBlockDigit(g, words, 0, 0, 32, path => drawn.push(path.outline));`,
		{ ...builtIns, words, drawn, g: anything, console: { warn: (said) => { warnings.push(said); } }, Path2D: class { constructor(outline) { this.outline = outline; } } });
	draw(text);
	const known = drawn.length, own = new Set(drawn).size, quiet = warnings.length;
	draw("6x6");
	return differences({ drawn: text.length, "with an outline of their own": text.length, "warnings for them": 0, "drawn of 6x6": 2, "warnings for 6x6": 1 },
		{ drawn: known, "with an outline of their own": own, "warnings for them": quiet, "drawn of 6x6": drawn.length - known, "warnings for 6x6": warnings.length - quiet });
}, {
	"no 7": [[DIGITS, "  7: [", "  // 7: ["]],
	"no point": [[DIGITS, "  '.': [", "  // '.': ["]],
	"an unknown sign is silent": [[DIGITS, "    if (!known) console.warn(`\"${sign}\" of \"${text}\" has no block digit`);\n", ""]],
});
process.exitCode = failures.length ? 1 : 0;

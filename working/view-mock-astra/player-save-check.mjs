// node player-save-check.mjs [folder]: what is saved of the player. The rules of his name and number, what a change makes of each kind of save, and
// what happens when the device refuses. It runs the page's own files (FILES) with the players' module and a stand-in for the storage; my-player-check.mjs
// has the screen that uses them. A row passes only when the real files hold and every wrong version of them is caught. folder: the copy to check,
// the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readText } from "./read-text.mjs";
import { checker, runWith } from "./tl-blocks.mjs";
import { codeOf, rowsOf } from "./wrong-versions.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname;
const { check, failures } = checker(), holds = rowsOf(check);
const NAME = "player/src/player-name.mjs", CHANGE = "page/main/save-change.js", HOLDER = "page/main/saved-player.js", SAVER = "page/main/look-saver.js";
const FILES = [NAME, CHANGE, HOLDER, SAVER];
// The players' module needs three.js: run npm ci in player/ once.
const { BATS, CHOICES, DEFAULT_LOOK, PRESETS, SAVED_NUMBER, SAVE_KEY, SAVE_VERSION, SLIDERS, fromText, readSave, toText, withPreset, withSize } = await import(pathToFileURL(join(FOLDER, "player/player.mjs")).href);
const OLD_KEY = "count-players-old", WORN = toText(DEFAULT_LOOK);
const [TO_SLIM, TO_STOCKY] = PRESETS.filter(({ value }) => value !== DEFAULT_LOOK.preset).map(({ value }) => ({ preset: value }));   // changes of a look
const [SLIM, STOCKY] = [TO_SLIM, TO_STOCKY].map((choices) => toText({ ...DEFAULT_LOOK, ...choices, sizes: {} }));

// The files as one script, `edits` made in them. The name rules are a file of the players' module: what it imports is given here, and its exports are plain names.
const scriptOf = (edits) => codeOf(FOLDER, FILES, edits).replace(/^import .*$/gm, "").replace(/^export /gm, "");

// The page's files on a device that keeps `kept`. `refuses(way, key)` says whether it refuses to "name" the storage, to "read" or to "write".
function open(edits, kept = {}, refuses = () => false) {
	const warned = [], no = (way, key) => { if (refuses(way, key)) throw new Error("refused"); };
	const store = { getItem(key) { no("read", key); return kept[key] ?? null; }, setItem(key, text) { no("write", key); kept[key] = text; } };
	// The saver is asked through write() here: its clock and the page's leaving have rows in my-player-check.mjs.
	const listening = { addEventListener() {}, removeEventListener() {} };
	const page = runWith(`${scriptOf(edits)}\nreturn { cutName, digitsOf, nameOf, numberOf, changedSave, savedPlayers, saveWhileOpen };`, {
		undefined, Array, Error, Intl, JSON, Number, Object, String, Uint32Array, crypto, BATS, CHOICES, DEFAULT_LOOK, SAVED_NUMBER, SAVE_KEY, SAVE_VERSION, SLIDERS, fromText, readSave, toText, withPreset, withSize,
		console: { warn: (words) => warned.push(words) }, get localStorage() { no("name"); return store; },
		...listening, document: listening, setInterval: () => 1, clearInterval() {},
	});
	return { ...page, kept, warned, get save() { return kept[SAVE_KEY] === undefined ? undefined : JSON.parse(kept[SAVE_KEY]); } };
}
const shown = ({ name, number, look, from }) => `${name} ${number} ${toText(look) === WORN ? "default" : toText(look) === SLIM ? "slim" : toText(look) === STOCKY ? "stocky" : "another look"} ${from}`;
// A save of two men, the second one active, with fields of a later version in it.
const OTHER = { id: "a", name: "First", number: 12, bats: "R", look: STOCKY, hat: "x" }, ACTIVE = { id: "b", name: "Second", number: 7, bats: "R", look: SLIM, since: 5 };
const saveOf = (changes, whole) => JSON.stringify({ version: 1, active: "b", players: [OTHER, { ...ACTIVE, ...changes }], theme: "dark", ...whole });

// ---- Name and number ----
const NAMES = { "Al": "Al", "  Al  ": "Al", "abcdefghijkl": "abcdefghijkl", "abcdefghijklm": "abcdefghijkl", "abcdefghijk lm": "abcdefghijk", "e\u0301bcdefghijklm": "e\u0301bcdefghijkl", "👨‍👩‍👧bcdefghijklm": "👨‍👩‍👧bcdefghijkl", "": undefined, "   ": undefined };
await holds("B1, T2 a name: 12 characters as they are seen, no spaces around it, and nothing for an empty one", NAMES, (edits) => { const { nameOf } = open(edits); return Object.fromEntries(Object.keys(NAMES).map((typed) => [typed, nameOf(typed)])); }, {
	"limit 11": [[NAME, "NAME_LIMIT = 12", "NAME_LIMIT = 11"]], "limit 13": [[NAME, "NAME_LIMIT = 12", "NAME_LIMIT = 13"]],
	"code points counted": [[NAME, "if (Intl.Segmenter)", "if (false)"]], "an empty name counts": [[NAME, ".trim() || undefined", ".trim()"]], "a space at the cut": [[NAME, "cutName(typed.trim()).trim()", "cutName(typed.trim())"]],
});
const NUMBERS = { "07": 7, "0": 0, "00": 0, "7": 7, "99": 99, "123": 12, "a5": 5, "": null, "x": null };
await holds("B1, T3 a number: two digits, 07 is 7, 0 is a number, and none is none", Object.fromEntries(Object.entries(NUMBERS).map(([typed, number]) => [`"${typed}"`, number])),
	(edits) => { const { numberOf } = open(edits); return Object.fromEntries(Object.keys(NUMBERS).map((typed) => [`"${typed}"`, numberOf(typed)])); }, {
		"0 is none": [[NAME, "digits ? Number(digits) : null", "Number(digits) || null"]], "every digit is taken": [[NAME, "if (!SAVED_NUMBER.test(digits + digit)) break;", ""]], "none is 1": [[NAME, ": null;", ": 1;"]],
	});
// What the name box leaves in its fields while he types: cut like a name and a number, and not trimmed.
const FIELDS = {
	name: { abcdefghijkl: "abcdefghijkl", abcdefghijklm: "abcdefghijkl", "e\u0301bcdefghijklm": "e\u0301bcdefghijkl", "Al ": "Al ", "": "" },
	number: { "": "", 0: "0", "07": "07", 99: "99", 123: "12", a5: "5", x: "" },
};
const FIELD_RULES = { name: "cutName", number: "digitsOf" };
await holds("B1 the fields of the name box: 12 characters as they are seen, spaces and all, and as many digits as a jersey number takes",
	Object.fromEntries(Object.entries(FIELDS).flatMap(([field, cases]) => Object.entries(cases).map(([typed, held]) => [`${field} "${typed}"`, held]))), (edits) => {
		const page = open(edits);
		return Object.fromEntries(Object.entries(FIELDS).flatMap(([field, cases]) => Object.keys(cases).map((typed) => [`${field} "${typed}"`, page[FIELD_RULES[field]](typed)])));
	}, {
		"trimmed while he types": [[NAME, "charactersOf(text).slice", "charactersOf(text.trim()).slice"]],
		"code units are counted": [[NAME, "charactersOf(text).slice(0, NAME_LIMIT).join('')", "text.slice(0, NAME_LIMIT)"]],
		"every digit is taken": [[NAME, "if (!SAVED_NUMBER.test(digits + digit)) break;", ""]],
		"letters stay": [[NAME, "typed.replace(/\\D/g, '')", "typed"]],
	});
await holds("B1 an empty name does not take the place of one that waits, and a later name does", { waiting: "Ace", written: "Ace", "a later one": "Bo", "none waiting": "Second" }, (edits) => {
	// The name in the save, after changes of the name while writing is refused and then one that can be written.
	const written = (...names) => {
		let full = true;
		const one = open(edits, { [SAVE_KEY]: saveOf({}) }, (way) => full && way === "write");
		for (const name of names) one.savedPlayers.change({ name });
		const waiting = one.savedPlayers.now().name;
		full = false;
		one.savedPlayers.change({});
		return { waiting, written: one.save.players[1].name };
	};
	return { ...written("Ace", "  "), "a later one": written("Ace", "Bo").written, "none waiting": written("  ").written };
}, {
	"the empty one wins": [[CHANGE, "  if (earlier?.name !== undefined && 'name' in later && !nameOf(later.name)) both.name = earlier.name;\n", ""]],
	"the waiting one always wins": [[CHANGE, " && !nameOf(later.name)) both.name", ") both.name"]],
});

// ---- A save that can be used ----
await holds("T4, U12 the first change makes a new player, Rookie, number 1, right-handed, and he is read back as he was saved",
	{ before: "undefined undefined default no save", "a look": "Rookie 1 slim save", "a name": "Ace 1 default save", stored: `1 1 R ${WORN}`, active: true, old: undefined, warned: 0 }, (edits) => {
		const one = open(edits), two = open(edits), before = shown(one.savedPlayers.now());
		one.savedPlayers.change({ look: TO_SLIM });
		two.savedPlayers.change({ name: "Ace" });
		const { version, active, players: [him] } = two.save;
		return { before, "a look": shown(one.savedPlayers.now()), "a name": shown(two.savedPlayers.now()), stored: `${version} ${him.number} ${him.bats} ${him.look}`, active: active === him.id, old: two.kept[OLD_KEY], warned: one.warned.length + two.warned.length };
	}, {
		"no look": [[CHANGE, "bats: BATS, look: toText(DEFAULT_LOOK) }", "bats: BATS }"]], "another hand": [[CHANGE, "NEW_NUMBER, bats: BATS", "NEW_NUMBER, bats: 'L'"]],
		"another name": [[CHANGE, "NEW_NAME = 'Rookie'", "NEW_NAME = 'You'"]], "not active": [[CHANGE, "active: after.id, ", "active: null, "]],
	});
await holds("T5, U2 a change leaves the other players, the fields not known here and all he did not change as they are",
	{ look: saveOf({ look: STOCKY }), name: saveOf({ name: "Ace" }), number: saveOf({ number: null }), "an empty name": saveOf({}), nothing: saveOf({}), "an odd look": saveOf({ name: "Ace", look: `${SLIM}\nTail: Long` }) }, (edits) => {
		const after = (change, changes) => { const one = open(edits, { [SAVE_KEY]: saveOf(changes) }); one.savedPlayers.change(change); return OLD_KEY in one.kept ? "kept as old" : one.kept[SAVE_KEY]; };
		return { look: after({ look: TO_STOCKY }), name: after({ name: " Ace " }), number: after({ number: "" }), "an empty name": after({ name: " " }), nothing: after({}), "an odd look": after({ name: "Ace" }, { look: `${SLIM}\nTail: Long` }) };
	}, {
		"a list of one": [[CHANGE, "active ? players.map(one => one === active ? after : one) : [...players, after]", "[after]"]],
		"his other fields go": [[CHANGE, "const after = { ...before, ...Object", "const { id, name, number, bats, look } = before, after = { id, name, number, bats, look, ...Object"]],
		"the save's other fields go": [[CHANGE, "...(save ?? { version: SAVE_VERSION })", "version: SAVE_VERSION"]],
		"the look is written anew": [[CHANGE, "const after = { ...before, ...Object", "const after = { ...before, look: toText(fromText(before.look).player), ...Object"]],
	});
await holds("a 07 in a save is read as 7, and no number stays none", { "07": "7", 0: "0", null: undefined, "null after a name": null }, (edits) => {
	const read = (number) => open(edits, { [SAVE_KEY]: saveOf({ number }) }).savedPlayers.now().number, one = open(edits, { [SAVE_KEY]: saveOf({ number: null }) });
	one.savedPlayers.change({ name: "Ace" });
	return { "07": read("07"), 0: read(0), null: read(null), "null after a name": one.save.players[1].number };
}, { "the zero stays": [[HOLDER, "String(Number(player.number))", "player.number"]] });
await holds("U1 an id is made once and stays, is not one in the list, and no man of the lineup has one like it", { stays: true, form: true, "drawn again": "player-00000002", lineup: false }, (edits) => {
	const one = open(edits), draws = [1, 2];
	one.savedPlayers.change({ look: TO_SLIM });
	const { active } = one.save;
	one.savedPlayers.change({ look: TO_STOCKY });
	const page = runWith(`${scriptOf(edits)}\nreturn { newPlayerId };`, { SAVED_NUMBER, String, Uint32Array, crypto: { getRandomValues: () => [draws.shift()] } });
	return { stays: one.save.active === active && one.save.players.length === 1, form: /^player-[0-9a-f]{8}$/.test(active), "drawn again": page.newPlayerId(["player-00000001"]), lineup: /\bid: "player-/.test(readText(join(FOLDER, "page/blocks/lineup.js"))) };
}, {
	"made again at each change": [[CHANGE, "const after = { ...before,", "const after = { ...before, id: newId([]),"]],
	"drawn once": [[HOLDER, "while (ids.includes(id))", "while (false)"]],
});
await holds("a change with an unknown field or choice, or a look not read whole, is an error, and nothing is written", { field: "A saved player has no nmae to change", choice: "A look has no tail to change", look: "The look is not saved, not understood in it: Shoulders (shoulderGirth): 9.00, was 1.00", save: saveOf({}), problem: "" }, (edits) => {
	const { savedPlayers, kept } = open(edits, { [SAVE_KEY]: saveOf({}) }), tried = (change) => { try { savedPlayers.change(change); return "went"; } catch ({ message }) { return message; } };
	return { field: tried({ nmae: "Ace" }), choice: tried({ look: { tail: "long" } }), look: tried({ look: { shoulderGirth: 9 } }), save: kept[SAVE_KEY], problem: savedPlayers.problem };
}, {
	"a field passes": [[CHANGE, "if (unknown.length)", "if (false)"]], "a choice passes": [[CHANGE, "if (strange.length)", "if (false)"]], "a look passes": [[CHANGE, "!player || unread.length", "!player"]],
	"taken for a refusal": [[HOLDER, "      changedSave(null, all, newPlayerId);   // a", "      // a"]],
});

// ---- A save that cannot be used ----
const LOST = { damaged: "{", "another version": saveOf({}, { version: 2 }), "no list": '{"version":1,"active":"b"}' };
await holds("T6 a save that cannot be used: untouched without a change; at the first one a new save, and the old text is kept", Object.fromEntries(Object.keys(LOST).flatMap((what) => [[`${what}, untouched`, true], [what, "Rookie 1 slim save"], [`${what}, kept`, true], [`${what}, men`, 1]])), (edits) => {
	const got = {};
	for (const [what, text] of Object.entries(LOST)) {
		const one = open(edits, { [SAVE_KEY]: text });
		one.savedPlayers.now();
		one.savedPlayers.change({});
		got[`${what}, untouched`] = one.kept[SAVE_KEY] === text && !(OLD_KEY in one.kept);
		one.savedPlayers.change({ look: TO_SLIM });
		Object.assign(got, { [what]: shown(one.savedPlayers.now()), [`${what}, kept`]: one.kept[OLD_KEY] === text, [`${what}, men`]: one.save.players.length });
	}
	return got;
}, {
	"the old text is dropped": [[CHANGE, "old: save ? null : text", "old: null"]], "written without a change": [[HOLDER, "      if (!Object.keys(all).length) return;\n", "      if (!Object.keys(all).length) all.name = 'Ace';\n"]],
	"a later version is used": [[CHANGE, "save?.version === SAVE_VERSION && ", "save && "]],
});
const MENDED = {
	"no men": [saveOf({}, { players: [] }), "Rookie 1 stocky save", 1], "the active one is missing": [saveOf({}, { active: "c" }), "Rookie 1 stocky save", 3],
	"bats left": [saveOf({ bats: "L" }), "Second 7 stocky save", 2], "no look": [saveOf({ look: null }), "Second 7 stocky save", 2],
	"no look, name or number": [saveOf({ look: null, name: 5, number: 700 }), "Rookie 1 stocky save", 2], "no look, no number": [saveOf({ look: null, number: null }), "Second undefined stocky save", 2],
};
await holds("T6 a list whose active player is missing or cannot be used: he is added or mended, his valid name and number and all the others stay",
	Object.fromEntries(Object.entries(MENDED).flatMap(([what, [, him, men]]) => [[what, him], [`${what}, men`, men], [`${what}, the rest`, true]]).concat([["a name alone, bats left", "Ace 7 slim save"], ["a name alone, no look", "Ace 7 default save"]])), (edits) => {
		const got = {};
		for (const [what, [text]] of Object.entries(MENDED)) {
			const one = open(edits, { [SAVE_KEY]: text });
			one.savedPlayers.change({ look: TO_STOCKY });
			const { players, theme, active } = one.save, him = players.find(({ id }) => id === active);
			const others = JSON.parse(text).players.filter(({ id }) => id !== active);
			Object.assign(got, { [what]: shown(one.savedPlayers.now()), [`${what}, men`]: players.length,
				[`${what}, the rest`]: theme === "dark" && !(OLD_KEY in one.kept) && JSON.stringify(players.filter((one) => one !== him)) === JSON.stringify(others) && (active !== "b" || him.since === 5) });
		}
		for (const [what, changes] of [["bats left", { bats: "L" }], ["no look", { look: null }]]) {
			const one = open(edits, { [SAVE_KEY]: saveOf(changes) });
			one.savedPlayers.change({ name: "Ace" });
			got[`a name alone, ${what}`] = shown(one.savedPlayers.now());
		}
		return got;
	}, {
		"mended as a new player": [[CHANGE, "const mended = { ...player, bats: BATS, name: isName(name) ? name : fresh.name, number: isNumber(number) ? number : fresh.number };", "const mended = fresh;"]],
		"not mended": [[CHANGE, "  if (isRead(player)) return player;\n", "  return player;\n"]],
		"no number is mended": [[CHANGE, "number === null || ", ""]],
		"his look goes too": [[CHANGE, "return isRead(mended) ? mended : ", "return "]],
		"the list is replaced": [[CHANGE, ": [...players, after]", ": [after]"]],
	});

// ---- The device refuses ----
const NOTE = "This browser will not save your player.";
await holds("U3, U4, U10 refused: he is kept in memory and it is said; the next change that can be written writes them all, and the old text is never lost",
	{ "nothing named": `Ace 1 slim memory | ${NOTE} | {} | then Ace 1 slim save | `, "nothing written": `Ace 1 slim memory | ${NOTE} | {"count-players":"{"} | then Ace 1 slim save | {`,
		"the old text refused": `Ace 1 slim memory | ${NOTE} | {"count-players":"{"} | then Ace 1 slim save | {`, "the save refused": `Ace 1 slim memory | ${NOTE} | {"count-players":"{","count-players-old":"{"} | then Ace 1 slim save | {`,
		warned: true, "tried again without a change": "Rookie 1 slim save", "problem gone": "" }, (edits) => {
		const got = {}, WAYS = { "nothing named": [{}, (way) => way === "name"], "nothing written": [{ [SAVE_KEY]: "{" }, (way) => way === "write"],
			"the old text refused": [{ [SAVE_KEY]: "{" }, (way, key) => way === "write" && key === OLD_KEY], "the save refused": [{ [SAVE_KEY]: "{" }, (way, key) => way === "write" && key === SAVE_KEY] };
		got.warned = true;
		for (const [what, [kept, refuses]] of Object.entries(WAYS)) {
			let on = true;
			const one = open(edits, kept, (...asked) => on && refuses(...asked)), { savedPlayers } = one;
			savedPlayers.change({ look: TO_SLIM });
			savedPlayers.change({ name: "Ace" });
			got.warned &&= one.warned.some((words) => /not saved.*refused/.test(words));
			const first = `${shown(savedPlayers.now())} | ${savedPlayers.problem} | ${JSON.stringify(kept)}`;
			on = false;
			savedPlayers.change({ number: "1" });
			got[what] = `${first} | then ${shown(savedPlayers.now())} | ${kept[OLD_KEY] ?? ""}`;
		}
		let on = true;
		const { savedPlayers } = open(edits, {}, () => on);
		savedPlayers.change({ look: TO_SLIM });
		on = false;
		savedPlayers.change({});
		return { ...got, "tried again without a change": shown(savedPlayers.now()), "problem gone": savedPlayers.problem };
	}, {
		"the refusal is silent": [[HOLDER, "        problem = NOT_SAVED;\n", ""]],
		"only the last change": [[HOLDER, "const all = mergedChange(waiting, change);", "const all = change;"]],
		"the save before the old text": [[HOLDER, "        if (made.old !== null) store.setItem(OLD_KEY, made.old);\n        if (made.text !== text) store.setItem(SAVE_KEY, made.text);\n", "        if (made.text !== text) store.setItem(SAVE_KEY, made.text);\n        if (made.old !== null) store.setItem(OLD_KEY, made.old);\n"]],
		"the old text forgotten": [[HOLDER, "if (made.old !== null) store", "if (made.old !== null && !waiting) store"]],
		"not kept in memory": [[HOLDER, "        waiting = all;\n", ""]],
	});

// ---- Two tabs on one storage ----
// A tab with the player's screen open on `one`, a page of open(): the screen's man starts as the holder has him. tap() changes him as `change` says, and
// the page saves it; done() is what Done does with the save.
function screenOn(one) {
	let man = one.savedPlayers.now().look;
	const saver = one.saveWhileOpen(() => toText(man));
	return {
		get man() { return man; },
		tap(change) { man = change(man); saver.write(); },
		done() { saver.write(); one.savedPlayers.change({}); },
	};
}
const wear = (choices) => (man) => ({ ...man, ...choices }), size = (value) => (man) => withSize(man, "shoulderGirth", value);
const body = (value) => (man) => withPreset(man, value);
// Two tabs on a device that keeps `text`, the first with its screen open. While `full.on` the first one's writes are refused.
function twoTabs(edits, text = saveOf({ look: WORN })) {
	const kept = { [SAVE_KEY]: text }, full = { on: false }, one = open(edits, kept, (way) => full.on && way === "write"), two = open(edits, kept);
	return { kept, full, one, two, first: screenOn(one) };
}
// The text of the active player's look in `one`'s storage, and of it the hair, skin, belt, jersey and shoulders.
const lookSaved = (one) => one.save.players.find(({ id }) => id === one.save.active).look;
const partsOf = (look) => `${look.hair} ${look.skin} ${look.belt} ${look.jersey} ${look.sizes.shoulderGirth ?? "own"}`;
const parts = (one) => partsOf(fromText(lookSaved(one)).player);
const madeOf = (choices) => toText({ ...DEFAULT_LOOK, sizes: {}, ...choices });
const TABS_HAIR = { hair: "hair_swept", skin: "brown", sizes: { shoulderGirth: 1.25 } };
// Every choice goes as soon as one differs.
const WHOLE_LOOK = [[SAVER, "value !== last[name]", "Object.entries(now).some(([name, value]) => value !== last[name])"]];
// What is refused waits as the whole look there was then.
const WAITS_WHOLE = [[HOLDER, "waiting = all;", "waiting = all.look ? { ...all, look: choicesOf(readSave({ getItem: () => changedSave(saved(), all, newPlayerId).text }, warn).look) } : all;"]];

await holds("S4a two tabs: what the first one's open screen changes goes onto the look the storage has then, and nothing else of the look does",
	{ "after the other tab": "hair_swept brown navy cream 1.25", "Done with no change": "hair_swept brown navy cream 1.25", "only the belt": "hair_swept brown red cream 1.25", "the whole look": true }, (edits) => {
		const { two, first } = twoTabs(edits), second = screenOn(two);
		second.tap(wear({ hair: "hair_swept", skin: "brown" }));
		second.tap(size(1.25));
		second.done();
		const got = { "after the other tab": parts(two) };
		first.done();
		got["Done with no change"] = parts(two);
		first.tap(wear({ belt: "red" }));
		return { ...got, "only the belt": parts(two), "the whole look": lookSaved(two) === madeOf({ ...TABS_HAIR, belt: "red" }) };
	}, { "the whole look is sent": WHOLE_LOOK });
await holds("S4b refused choices wait as choices, a later one winning, and go onto what another tab saved meanwhile",
	{ "while refused": "hair_short tan navy cream own", "the first tab shows": "hair_swept tan gold royal own", "then Done": "hair_swept tan gold royal own", "the whole look": true, "problem gone": "" }, (edits) => {
		const { two, one, full, first } = twoTabs(edits);
		full.on = true;
		first.tap(wear({ belt: "red" }));
		first.tap(wear({ jersey: "royal" }));
		first.tap(wear({ belt: "gold" }));
		const got = { "while refused": parts(two) };
		full.on = false;
		screenOn(two).tap(wear({ hair: "hair_swept" }));
		got["the first tab shows"] = partsOf(one.savedPlayers.now().look);
		one.savedPlayers.change({});
		return { ...got, "then Done": parts(two), "the whole look": lookSaved(two) === madeOf({ hair: "hair_swept", jersey: "royal", belt: "gold" }), "problem gone": one.savedPlayers.problem };
	}, {
		"a waiting whole look": WAITS_WHOLE,
		"a later change takes the place of the waiting ones": [[CHANGE, "look: { ...earlier?.look, ...later.look }", "look: later.look ?? earlier.look"]],
		"the earlier value wins": [[CHANGE, "look: { ...earlier?.look, ...later.look }", "look: { ...later.look, ...earlier?.look }"]],
	});
await holds("S4c the other tab saved another belt: the waiting belt wins, and every other choice is the other tab's",
	{ saved: "hair_swept brown red cream 1.25", "the whole look": true }, (edits) => {
		const { two, one, full, first } = twoTabs(edits), second = screenOn(two);
		full.on = true;
		first.tap(wear({ belt: "red" }));
		full.on = false;
		second.tap(wear({ hair: "hair_swept", skin: "brown", belt: "black" }));
		second.tap(size(1.25));
		one.savedPlayers.change({});
		return { saved: parts(two), "the whole look": lookSaved(two) === madeOf({ ...TABS_HAIR, belt: "red" }) };
	}, { "a waiting whole look": WAITS_WHOLE, "the whole look is sent": WHOLE_LOOK });
await holds("S4f no save while the screen is open: a change saves every choice he sees, and the page is told after each save and not otherwise",
	{ "all he sees": true, "told without a change": 0, "told after two saves": 2 }, (edits) => {
		const one = open(edits, { [SAVE_KEY]: saveOf({}) });
		let man = one.savedPlayers.now().look, told = 0;
		const saver = one.saveWhileOpen(() => toText(man), () => told++);
		saver.write();
		const before = told;
		man = wear({ hair: "hair_swept" })(man);
		saver.write();
		delete one.kept[SAVE_KEY];
		man = wear({ belt: "red" })(man);
		saver.write();
		return { "all he sees": lookSaved(one) === toText(man), "told without a change": before, "told after two saves": told };
	}, {
		"only what he changed is sent": [[SAVER, "savedPlayers.now().from === 'no save' ? now : ", ""]],
		"never told": [[SAVER, "    saved();\n", ""]],
		"told when nothing changed": [[SAVER, "if (!changed.length) return;", "if (!changed.length) return saved();"]],
	});

// A save as 0.73 reads it, with a zero in front of the number, choices left out and one not known here.
const OLDER = '{"version":1,"active":"p","players":[{"id":"p","name":"Test","number":"07","bats":"R","look":"THE COUNT, MY PLAYER\\nPreset: Athlete\\nJersey: Navy | Tail: Long"}]}';
await holds("S4d an older save: the screen opens and is done with no change, and the text is the same byte for byte; a change then keeps what the reader gave him",
	{ "opens with": "hair_short tan navy navy own", "the same": true, "then the belt": true }, (edits) => {
		const { two, first, kept } = twoTabs(edits, OLDER);
		const got = { "opens with": partsOf(first.man) };
		first.done();
		got["the same"] = kept[SAVE_KEY] === OLDER && !(OLD_KEY in kept);
		first.tap(wear({ belt: "red" }));
		return { ...got, "then the belt": lookSaved(two) === madeOf({ jersey: "navy", belt: "red" }) };
	}, {
		"every choice counts as changed at first": [[SAVER, "let last = choicesNow();", "let last = {};"]],
		"laid on the look as it is written, not as it is read": [[CHANGE, "lookWith(asRead(player).look, choices)", "lookWith(fromText(player.look).player, choices)"]],
	});
const OTHER_BODY = "muscular";   // no body type has shoulders of 1.25 of its own
await holds("S4e a body type chosen in one tab and a size changed in another: each keeps its own, whichever is first",
	{ "size then body": true, "body then size": true, "one tab, size then body": true }, (edits) => {
		const sized = twoTabs(edits), bodied = twoTabs(edits), alone = twoTabs(edits), wanted = madeOf({ preset: OTHER_BODY, sizes: { shoulderGirth: 1.25 } });
		screenOn(sized.two).tap(size(1.25));
		sized.first.tap(body(OTHER_BODY));
		const later = screenOn(bodied.two);
		bodied.first.tap(body(OTHER_BODY));
		later.tap(size(1.25));
		alone.first.tap(size(1.25));
		alone.first.tap(body(OTHER_BODY));
		return { "size then body": lookSaved(sized.two) === wanted, "body then size": lookSaved(bodied.two) === wanted, "one tab, size then body": lookSaved(alone.two) === madeOf({ preset: OTHER_BODY }) };
	}, {
		"the whole look is sent": WHOLE_LOOK,
		"a body type takes the sizes away": [[CHANGE, "const all = { ...own, ...choices };", "const all = { ...(choices.preset ? choicesOf(withPreset(look, choices.preset)) : own), ...choices };"]],
		"a size given up stays": [[SAVER, "value !== last[name]);", "value !== last[name] && value !== null);"]],
	});
process.exitCode = failures.length ? 1 : 0;

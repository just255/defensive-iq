// node park-game-check.mjs [folder]: when the picked park comes on, what a pitch does that waits for it, and what a lost pick or a park that will
// not load leaves behind; what the crowd is told, what the cameras do, and which park the view from above takes. It plays the page's own files with stand-ins for the browser and for what is drawn. Each rule is tried on wrong versions
// of those files too, and a row passes only when the real files hold and every wrong version is caught. And the city round a park: when it comes,
// what waits for it, how its programs are built ahead, and the picture from above with it.
// folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import assert from "node:assert/strict";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { readText } from "./read-text.mjs";
import { boxMove, openPage, playDay, putInPlay, strikeOut, toHisCard } from "./stand-in-page.mjs";
import { anything, checker, loadPage, runWith, withThree } from "./tl-blocks.mjs";
import { withPage } from "./wrong-versions.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname, { check, failures } = checker();
withThree(FOLDER);
const { makeShelf, PARKS, placeOf } = await import(pathToFileURL(join(FOLDER, "park", "parks.mjs")).href), three = await import("three");
const CHOICE = "park-choice.js", SCENE = "park-scene.js", LOOP = "pitch-loop.js", ROW = "park-setting.js", COVER = "park-loading.js", CLOCK = "play-clock.js", PLAYS = "plays-from-above.js", SPLASH = "splash.js";
const PANELS = "panels.js", ADVANCE = "advance.js";
// The two ways the page asks for the park's file: the first time, and every time after that.
const LOADS = ["import('./park/park.mjs')", "import(`./park/park.mjs?v=${VERSION}&try=${tries}`)"], MOST_LOAD_S = 10;
const CROWD = "park-crowd.js", CAMERAS = "park-cameras.js", LOOK = "look-around.js", FOLLOW = "follow-camera.js", VIEW = "play-view.js";
const CITY = "park-city.js", PICTURE = "city-picture.js", SPEED = "speed-test.js", AHEAD = "build-ahead.js", UNPACKED = "unpacked-block.js";
// The two ways the page asks for the city's kit, as LOADS for the park's file.
const KITS = ["import('./park/city.mjs')", "import(`./park/city.mjs?v=${VERSION}${again()}`)"];
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const PICK_KEY = "count-park", LIST_KEY = "count-parks";
const LOST = "The park you picked can’t be found. Big park is on.";
// The two lines of a park that could not be had: with none on, and with the one that stays.
const NONE = (name) => `${name} could not be loaded.`, STAYS = (name) => `That park could not be loaded. ${name} is on.`;
const UNKEPT = "That pick can’t be kept. It stays until the page closes.", ASKS = "";   // ASKS: the row shows no park, and asks for one
// What `offered()` says while he can ask for a pitch and has not had one yet.
const OFFERED = "READY and the card";

// A wrong version that is none: the text it changes is not in the file.
class NoSuchText extends Error {}

function edited(file, edits) {
	let text = readText(join(FOLDER, "page/main", file));
	for (const [where, old, next] of edits) if (where === file) {
		if (text.split(old).length !== 2) throw new NoSuchText(`${file} must have ${JSON.stringify(old)} once`);
		text = text.replace(old, () => next);
	}
	return text;
}
// The shelf warns of the list that cannot be read, which is a case here; its words are park-save-check.mjs's.
console.warn = () => {};
// The queue of promises runs dry.
const settled = () => new Promise((done) => { setImmediate(done); });

// The page with what the phone keeps in `texts`. `pitches`: for each pitch thrown, the id of the park that was on. The loading of park.mjs ends when
// `arrive()` or `break()` says so, and `late(s)` lets that many seconds pass. `undrawable`: the ids of the parks that throw as they are drawn. `takings`: for each time the view from above took
// its park, what was on. `cityComes()`: tells whoever asked that a city has come to stand. READY and the result card are painted by the page's own
// updateUI, which is asked once as the page opens: `offered()` says which of the two he is given, and `advance()` is the button's own press.
function open({ texts = {}, edits = [], undrawable = [], isFull = false, atMenu = false, coming = () => null } = {}) {
	const elements = {}, events = {}, warnings = [], pitches = [], timers = new Map(), loads = [], shown = [], takings = [], cityListeners = [];
	const game = { phase: "ready", kinds: [], frame: 0, tally: { runs: 0 }, result: {} }, action = { disabled: false };
	let entered = 0, isCard = false;
	const settings = { open: false, leave() {}, enter() { entered++; } }, document = { hidden: false, querySelector: () => ({ textContent: "" }) }, stepOut = { open: false, paint() {} }, scene = new Set();
	const element = () => ({ hidden: false, style: {}, textContent: "", value: "", options: [], handlers: {}, scrollIntoView() {}, focus() {}, replaceChildren(...all) { this.options = all; }, prepend(one) { this.options = [one, ...this.options.filter((other) => other !== one)]; one.remove = () => { this.options = this.options.filter((other) => other !== one); }; }, addEventListener(name, handler) { this.handlers[name] = handler; } });
	const sheet = { getContext: () => anything, addEventListener() {}, getBoundingClientRect: () => ({ width: 390, height: 460 }) };
	// The cover and what stands over it, each with its line of words.
	const covering = (line) => ({ ...element(), hidden: true, line, querySelector: () => line, toggleAttribute(name, is) { this[name] = is; } });
	Object.assign(elements, { "park-cover": covering({ textContent: "" }), "park-failed": covering({ textContent: "" }) });
	elements["plays-from-above"] = { ...element(), hidden: true, querySelector: () => sheet };
	const makePark = () => {
		const object = { id: null };
		return { object, show(park) { object.id = null; if (undrawable.includes(park.id)) throw new Error("no room for it"); object.id = park.id; shown.push(park); }, dispose() {} };
	};
	const menu = { open: atMenu };
	let clock = 0, timerId = 0, framesAsked = 0;
	const page = runWith(`${[CHOICE, SCENE, CLOCK, COVER, VIEW, LOOP, "open-builder.js", ROW, PANELS, ADVANCE].map((file) => edited(file, [...edits, ...LOADS.map((text) => [SCENE, text, "loadPark(tries)"])])).join("\n")}
		return { parkChoice, parkScene, parkLoading, playClock, playView, startPitch, nextAtBat, pitchWaiting, syncPitchPause, paintParkRow, updateUI, advance };`, {
		undefined, JSON, Math, Object, Promise, Set, makeShelf, PARKS, STARTING: "big", game, settings, document, stepOut, speedTest: { running: false }, buildAhead: { coming }, mode: "live", menu, fullGame: { on: false }, order: { done: false }, RELEASE: 1,
		ui: new Proxy({ action }, { get: (all, name) => all[name] ?? anything }), paintResultCard: (review, hint) => { isCard = review || hint; },
		deviceStore: { getItem: (key) => texts[key] ?? null, setItem(key, text) { if (isFull) throw new Error("the phone is full"); texts[key] = String(text); } },
		console: { warn: (text) => { warnings.push(text); } }, $: (id) => elements[id] ??= element(), Option: function (name, value) { Object.assign(this, { name, value, remove() {} }); },
		addEventListener: (name, handler) => { events[name] = handler; }, drawNow() {},
		setTimeout(run, ms) { timers.set(++timerId, { run, at: clock + ms }); return timerId; }, clearTimeout: (id) => timers.delete(id), performance: { now: () => 0 },
		loadPark: (tries) => new Promise((accept, reject) => { loads.push({ accept, reject, tries }); }),
		scene: { add: (one) => scene.add(one), remove: (one) => scene.delete(one) }, ground: {}, farGround: {}, skinPicture() {}, tile: {}, turfTile: {},
		// A park that is half drawn cannot be taken.
		parkFromAbove: { take() { if ([...scene].some(({ id }) => id === null)) throw new Error("half a park is in the scene"); takings.push(on()); }, drop() {}, paintOn() {} },
		parkCity: { settle() {}, onArrival(listener) { cityListeners.push(listener); }, reach: null },
		makePitch: () => { pitches.push(on()); return { type: {} }; }, cancelAnimationFrame() {}, requestAnimationFrame: () => ++framesAsked, render() {},
	});
	// What is in the scene: the park's id, both when something was left on, "none" with nothing there.
	const on = () => [...scene].map(({ id }) => id ?? "half a park").join(" and ") || "none";
	page.updateUI();
	const covers = () => ({ cover: elements["park-cover"], box: elements["park-failed"] });
	return { ...page, game, settings, document, stepOut, texts, warnings, pitches, takings, on, elements, loads, events, shown,
		async arrive() { loads.shift().accept({ makePark }); await settled(); },
		async break() { loads.shift().reject(new Error("offline")); await settled(); },
		async late(s) {
			for (const end = clock + 1000 * s; ;) {
				const [id, next] = [...timers].sort(([, a], [, b]) => a.at - b.at)[0] ?? [];
				if (!next || next.at > end) { clock = end; break; }
				clock = next.at;
				timers.delete(id);
				next.run();
				await settled();
			}
		},
		framesAsked: () => framesAsked,
		cityComes() { for (const listener of cityListeners) listener(); },
		// What lies over the field: the cover's words, the line of a park that could not be had, or nothing.
		over() { const { cover, box } = covers(); return [!cover.hidden && !cover["data-failed"] && cover.line.textContent, !box.hidden && box.line.textContent].filter(Boolean).join(" and "); },
		// What he can press on the bare cover of a park that could not be had; "not stuck" anywhere else.
		buttons() { const { cover, box } = covers(); return !cover.hidden && cover["data-failed"] && !box.hidden && box["data-stuck"] ? ["park-again", "park-other"].filter((id) => !elements[id].hidden).join(" ") : "not stuck"; },
		press(id) { elements[id].onclick(); },
		offered: () => [!action.disabled && "READY", isCard && "the card"].filter(Boolean).join(" and "),
		// All three at once: what lies over the field, what he is given of a pitch, and what he can press on a bare cover.
		state() { return [this.over(), this.offered(), this.buttons()].join(" | "); },
		// How often Settings was opened.
		get entered() { return entered; },
		// The pitch is over, and the at-bat goes on.
		again() { Object.assign(game, { phase: "review", result: { terminal: false } }); },
		// As a phone's own list: choosing what stands there already is no change, and the page hears nothing.
		pick(id) {
			const list = elements["pick-park"];
			if (list.value === id) return;
			list.value = id;
			list.onchange();
		},
		says() { page.paintParkRow(); const { hidden, textContent } = elements["park-says"]; return hidden ? "" : textContent; },
		shows: () => elements["pick-park"].value };
}
// An own park made from Small, kept on a phone of its own: { texts, shelf, park }.
function ownPark() {
	const texts = {}, shelf = makeShelf({ getItem: (key) => texts[key] ?? null, setItem(key, text) { texts[key] = text; } }, () => {}), park = shelf.fresh(PARKS[0]);
	shelf.keep(park);
	return { texts, shelf, park };
}
const differences = (wanted, seen) => Object.keys(wanted).filter((name) => wanted[name] !== seen[name]).map((name) => `${name}: ${JSON.stringify(seen[name])}, not ${JSON.stringify(wanted[name])}`).join("; ");
async function holds(name, wrongs, versions) {
	const said = async (edits) => { try { return await wrongs(edits); } catch (error) { if (error instanceof NoSuchText) throw error; return String(error?.stack ?? error).split("\n").slice(0, 3).join(" "); } };
	const real = await said([]), missed = [], none = [];
	for (const [version, edits] of Object.entries(versions)) {
		try { if (!await said(edits)) missed.push(version); } catch (error) { none.push(`${version}: ${error.message}`); }
	}
	const count = Object.keys(versions).length;
	check(name, !real && !missed.length && !none.length, [real, missed.length && `NOT CAUGHT: ${missed.join("; ")}`, none.length && `NOT TRIED: ${none.join("; ")}`, `wrong versions caught: ${count - missed.length - none.length} of ${count} (${Object.keys(versions).join("; ")})`].filter(Boolean).join(" | "));
}

await holds("U10 a new park waits for the pitch on its way, and is on before the next one", async (edits) => {
	const page = open({ edits }), seen = {};
	page.pick("small"); await page.arrive();
	seen["between pitches"] = page.on();
	for (const phase of ["windup", "flight", "play"]) {
		page.game.phase = phase;
		page.pick("big"); page.parkScene.settle();
		seen[phase] = page.on();
	}
	page.game.phase = "review";
	page.startPitch();
	seen["the next pitch"] = page.pitches.join();
	page.pick("classic");
	page.nextAtBat();
	seen["the next at-bat"] = page.on();
	return differences({ "between pitches": "small", windup: "small", flight: "small", play: "small", "the next pitch": "big", "the next at-bat": "classic" }, seen);
}, {
	"the phase is not asked": [[SCENE, "!makePark || pitchUnderway() || ", "!makePark || "]],
	"not put on before a pitch": [[LOOP, "  game.toCome=null;\n  parkScene.settle();\n", "  game.toCome=null;\n"]],
	"not put on at an at-bat": [[LOOP, "  parkScene.settle();\n  parkCity.settle();\n  parkCrowd.quiet();\n  updateUI();\n", "  parkCrowd.quiet();\n  updateUI();\n"]],
	"a park is made for each change, and the old one stays": [[SCENE, "if (!made) scene.add(", "scene.add("]],
});

await holds("U11 T1 a lost pick, a list that cannot be read, and a park that cannot be loaded or drawn: Big for a pick that is gone, none for one that cannot be had, the line, and nothing saved is changed", async (edits) => {
	const list = '{"form":1,"next":9,"parks":[]}', seen = {}, wanted = {};
	const look = (name, page, on, line, row, texts) => {
		Object.assign(wanted, { [`${name}: on`]: on, [`${name}: says`]: line, [`${name}: the row`]: row, [`${name}: saved`]: JSON.stringify(texts) });
		Object.assign(seen, { [`${name}: on`]: page.on(), [`${name}: says`]: page.says(), [`${name}: the row`]: page.shows(), [`${name}: saved`]: JSON.stringify(page.texts) });
	};
	const fresh = open({ edits });
	await fresh.arrive();
	look("nothing saved", fresh, "big", "", "big", {});
	for (const [name, text] of [["gone", list], ["unreadable", "{"]]) {
		const texts = { [PICK_KEY]: "own.8", [LIST_KEY]: text }, page = open({ edits, texts: { ...texts } });
		await page.arrive();
		look(name, page, "big", LOST, ASKS, texts);
	}
	const texts = { [PICK_KEY]: "small" }, away = open({ edits, texts: { ...texts } });
	await away.break();
	look("not loaded", away, "none", NONE("Small park"), ASKS, texts);
	away.startPitch();
	Object.assign(wanted, { "a pitch meanwhile": "", "picked again": "small", "the pitch then": "small", "its line": "" });
	seen["a pitch meanwhile"] = away.pitches.join();
	away.pick("small"); await away.arrive();
	Object.assign(seen, { "picked again": away.on(), "the pitch then": away.pitches.join(), "its line": away.says() });
	const undrawn = open({ edits, texts: { ...texts }, undrawable: ["small"] });
	await undrawn.arrive();
	look("not drawn", undrawn, "none", NONE("Small park"), ASKS, texts);
	return differences(wanted, seen);
}, {
	"a lost pick is written over with Big": [[CHOICE, "  return {\n    get id()", "  if (!byId(picked)) shelf.pick('big');\n  return {\n    get id()"]],
	"a pick is never lost": [[CHOICE, "return !byId(picked);", "return false;"]],
	"a failed load is written over with Big": [[SCENE, "    failed = ++failures;\n", "    failed = ++failures;\n    parkChoice.choose('big');\n"]],
	"no line": [[ROW, "  says.hidden = !says.textContent;", "  says.hidden = true;"]],
	"half a park is left": [[SCENE, "      takeOff();\n      if (before)", "      if (before)"]],
});

await holds("a pick that is lost or not loaded is cleared by choosing a park, the one it would show too, once, and the line goes with it", async (edits) => {
	const seen = {}, wanted = {};
	for (const [name, id, then, came] of [["lost", "own.8", "big", (page) => page.arrive()], ["not loaded", "small", "small", (page) => page.break()]]) {
		const page = open({ edits, texts: { [PICK_KEY]: id } });
		await came(page);
		const before = page.says();
		page.pick(then);
		Object.assign(wanted, { [`${name}: a line`]: true, [`${name}: then`]: "", [`${name}: the row`]: then, [`${name}: saved`]: then, [`${name}: in the list`]: true });
		Object.assign(seen, { [`${name}: a line`]: before !== "", [`${name}: then`]: page.elements["park-says"].textContent, [`${name}: the row`]: page.shows(), [`${name}: saved`]: page.texts[PICK_KEY],
			[`${name}: in the list`]: page.elements["pick-park"].options.every(({ value }) => value !== ASKS) });
	}
	return differences(wanted, seen);
}, {
	"the row shows the park it would anyway": [[ROW, "isOff ? noPick.value : parkChoice.id", "isOff ? parkChoice.find(parkChoice.id).id : parkChoice.id"]],
	"the row goes on asking": [[ROW, "  else noPick.remove();\n", ""]],
});

await holds("a pick the phone cannot keep is on until the page closes, and Settings says so", async (edits) => {
	const page = open({ edits, isFull: true });
	page.pick("small"); await page.arrive();
	const seen = { on: page.on(), says: page.says(), "the row": page.shows() }, kept = open({ edits });
	kept.pick("small"); await kept.arrive();
	return differences({ on: "small", says: UNKEPT, "the row": "small", "kept: says": "" }, { ...seen, "kept: says": kept.says() });
}, {
	"only the console is told": [[ROW, "parkChoice.isKept ? '' :", "true ? '' :"]],
	"it is said of every pick": [[ROW, "parkChoice.isKept ? '' :", "false ? '' :"]],
});

const waits = async (edits, during = () => {}, after = () => {}) => {
	const page = open({ edits, texts: { [PICK_KEY]: "small" } });
	page.startPitch();
	const before = page.pitches.length;
	await during(page);
	if (page.loads.length) await page.arrive();
	const held = page.pitches.join();
	await after(page);
	return { before, held, thrown: page.pitches.join(), warnings: page.warnings.length };
};
await holds("U15 a pitch waits for its park: two taps give one, Settings, a hidden page and Step out hold it, a new at-bat cancels it; after 10 s the park is given up and the pitch still waits, and is thrown once when the park comes", async (edits) => {
	const open_ = (what) => (page) => { page[what].open = true; page.syncPitchPause(); }, close = (what) => (page) => { page[what].open = false; page.syncPitchPause(); };
	const early = [], seen = {
		"one tap": await waits(edits), "two taps": await waits(edits, (page) => page.startPitch()),
		"Settings": await waits(edits, open_("settings"), close("settings")),
		"a hidden page": await waits(edits, (page) => { page.document.hidden = true; page.syncPitchPause(); }, (page) => { page.document.hidden = false; page.syncPitchPause(); }),
		"a new at-bat": await waits(edits, (page) => page.nextAtBat(), (page) => page.syncPitchPause()),
		"Step out": await waits(edits, open_("stepOut"), (page) => { close("stepOut")(page); page.startPitch(); }),
		"too long": await waits(edits, async (page) => { await page.late(MOST_LOAD_S - .1); early.push(page.warnings.length); await page.late(.2); early.push(page.pitches.length); }, (page) => { page.again(); page.startPitch(); }),
	};
	[seen["given up before the 10 s"], seen["thrown as it is given up"]] = early;
	const now = open({ edits });
	now.startPitch();
	seen["nothing saved"] = { thrown: now.pitches.join() };
	await now.arrive();
	seen["and then"] = { thrown: now.pitches.join() };
	const busy = open({ edits, texts: { [PICK_KEY]: "small" } });
	busy.startPitch();
	seen["his taps meanwhile, and the pitch before"] = `${busy.pitchWaiting()} ${!!busy.pitchWaiting(false)}`;
	const one = { before: 0, held: "small", thrown: "small", warnings: 0 }, later = { ...one, held: "" };
	const wanted = { "one tap": one, "two taps": one, Settings: later, "a hidden page": later, "a new at-bat": { ...later, thrown: "" }, "Step out": later,
		"too long": { ...one, thrown: "small,small", warnings: 1 }, "given up before the 10 s": 0, "thrown as it is given up": 0, "nothing saved": { thrown: "" }, "and then": { thrown: "big" }, "his taps meanwhile, and the pitch before": "true false" };
	const texts = (all) => Object.fromEntries(Object.entries(all).map(([name, value]) => [name, JSON.stringify(value)]));
	return differences(texts(wanted), texts(seen));
}, {
	"the wait ends in a plain startPitch()": [[LOOP, "    return beginPitch();\n  }\n", "    return startPitch();\n  }\n"]],
	"each tap waits": [[LOOP, "function startPitch() {\n  if(pitchWaiting()) return;", "function startPitch() {\n  if(pitchWaiting(false)) return;"], [LOOP, "    syncPitchPause();\n  });", "    beginPitch();\n  });"]],
	"a new at-bat leaves it": [[LOOP, ",toCome:null}", "}"]],
	"Step out leaves it": [[LOOP, "    if(stepOut.open) game.toCome=null;\n", ""]],
	"no limit": [[SCENE, "MOST_LOAD_MS = 10_000", "MOST_LOAD_MS = 1e9"]],
	"the old 3 s": [[SCENE, "MOST_LOAD_MS = 10_000", "MOST_LOAD_MS = 3000"]],
	"nobody waits": [[LOOP, "if(!wait) return beginPitch();", "return beginPitch();"], [LOOP, "  if(!parkScene.shown) return startPitch();\n", ""]],
});

const LOADING = "Loading Small park";
await holds("C8 T4 a park's file that does not answer: the cover, no READY, no card and no pitch; failed 10 s after the pick, and Try again asks under a new number; a slow file comes by itself; of the tries the older's error changes nothing and the first file to come is used", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; }, texts = { [PICK_KEY]: "small" };
	const loading = `${LOADING} |  | not stuck`, failed = `${NONE("Small park")} |  | park-again`;
	const page = open({ edits, texts: { ...texts } });
	look("as the page opens", page.state(), loading);
	page.advance();
	look("a press under the cover", `${page.pitches} ${!!page.game.toCome}`, " false");
	page.playClock.hold("park"); page.playClock.start(() => false);
	await page.late(9.9);
	look("after 9.9 s", page.state(), loading);
	const asked = page.framesAsked();
	await page.late(.2);
	look("after 10.1 s", page.state(), failed);
	look("the plays from above stand still under it", page.framesAsked() - asked, 0);
	look("kept", JSON.stringify(page.texts), JSON.stringify(texts));
	await page.late(20);
	page.advance();
	look("20 s later", `${page.state()} ${page.loads.length} ${page.pitches}`, `${failed} 1 `);
	page.press("park-again");
	look("Try again", page.state(), loading);
	await page.late(9.9);
	look("that try, after 9.9 s", page.state(), loading);
	await page.late(.2);
	look("that try, after 10.1 s", page.state(), failed);
	page.press("park-again");
	look("its tries", page.loads.map(({ tries }) => tries).join(), "1,2,3");
	await page.break();
	look("the first one fails late", page.state(), loading);
	await page.arrive();
	look("the second one comes", `${page.on()} | ${page.state()} | ${page.pitches}`, `small |  | ${OFFERED} | not stuck | `);
	look("the plays from above go on with the park", page.framesAsked() - asked, 1);
	page.advance();
	await page.arrive();
	look("his press, and then the third comes", `${page.pitches} ${page.on()} ${page.shown.length}`, "small small 1");

	const slow = open({ edits, texts: { ...texts } });
	await slow.late(10.1);
	await slow.arrive();
	look("a slow file, after the failure", `${slow.on()} | ${slow.state()} | ${slow.pitches}`, `small |  | ${OFFERED} | not stuck | `);

	const same = open({ edits, texts: { ...texts } });
	await same.late(6); same.says(); await same.late(4.1);
	look("Settings opened after 6 s", same.over(), NONE("Small park"));
	const other = open({ edits, texts: { ...texts } });
	await other.late(6); other.pick("classic"); await other.late(6);
	look("another pick after 6 s", `${other.over()} ${other.loads.length}`, "Loading Classic park 1");
	await other.late(4.1);
	look("its own 10 s", other.over(), NONE("Classic park"));
	return differences(wanted, seen);
}, {
	"nothing covers it": [[COVER, "cover.hidden = !name;", "cover.hidden = true;"]],
	"Try again does nothing": [[COVER, "again.onclick = () => parkScene.retry();", "again.onclick = () => {};"]],
	"retry returns while a try is open": [[SCENE, "    if (shown) return;\n    failed = 0;\n    startLimit();", "    if (shown || tries) return;\n    failed = 0;\n    startLimit();"]],
	"a late file is dropped": [[SCENE, "      if (shown) return;\n", "      if (shown || failed) return;\n"]],
	"the older try's error is heard": [[SCENE, "if (asked === mine && !shown) giveUp(error);", "if (!shown) giveUp(error);"]],
	"one time for all picks": [[SCENE, "    clearTimeout(limit);\n    limit = setTimeout(", "    if (!limit) limit = setTimeout("]],
	"Settings gives it more time": [[SCENE, "    if (isSame) return;\n", ""]],
	"the plays are not let go": [[COVER, "    if (!waits) playClock.release('park');\n", ""]],
	"waits left out of the button": [[PANELS, "underway || look || leaving || waits;", "underway || look || leaving;"]],
	"the card stays": [[PANELS, "showResult && !waits, showGuide && !waits", "showResult, showGuide"]],
	"updateUI is not called": [[COVER, "      updateUI();\n", "      paint();\n"]],
	"the space bar asks for a pitch": [[ADVANCE, "pitchWaiting() || parkScene.loading", "pitchWaiting()"]],
});

await holds("T6 an own park that throws with none standing: Try again and Pick another park on the bare cover, the pick stays and it is not drawn again by itself; another pick plays; with the file missing Try again alone, and one that succeeds is not failed 10 s later", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; };
	const { texts, park } = ownPark();
	const page = open({ edits, texts: { ...texts, [PICK_KEY]: park.id }, undrawable: [park.id] });
	await page.arrive();
	const stuck = `${NONE(park.name)} |  | park-again park-other`;
	look("it throws", `${page.on()} | ${page.state()}`, `none | ${stuck}`);
	page.parkScene.settle(); page.advance();
	look("the next look", `${page.state()} ${page.warnings.length} ${page.pitches} ${page.texts[PICK_KEY]}`, `${stuck} 1  ${park.id}`);
	page.press("park-other");
	look("Pick another park", page.entered, 1);
	page.pick("small");
	look("Small picked", `${page.on()} | ${page.state()} | ${page.texts[PICK_KEY]}`, `small |  | ${OFFERED} | not stuck | small`);
	page.advance();
	look("its pitch", page.pitches.join(), "small");

	const away = open({ edits, texts: { [PICK_KEY]: "small" } });
	await away.break();
	look("the file missing", away.buttons(), "park-again");
	away.press("park-again");
	await away.arrive();
	await away.late(11);
	look("11 s after Try again", `${away.on()} | ${away.state()} ${away.warnings.length}`, `small |  | ${OFFERED} | not stuck 1`);
	return differences(wanted, seen);
}, {
	"the failure is not cleared by another pick": [[SCENE, "    if (isSame) return;\n    failed = 0;\n", "    if (isSame) return;\n"]],
	"it is drawn again at every look": [[SCENE, "if (held || failed || !makePark", "if (held || !makePark"]],
	"no other park is offered": [[COVER, "other.hidden = !isStuck || !parkScene.hasFile;", "other.hidden = true;"]],
	"another park is offered without the file": [[COVER, "other.hidden = !isStuck || !parkScene.hasFile;", "other.hidden = !isStuck;"]],
	"Pick another park does nothing": [[COVER, "other.onclick = () => showParkRow();", "other.onclick = () => {};"]],
	"the timer is left running": [[SCENE, "    clearTimeout(limit);\n    asked = 0;\n", "    asked = 0;\n"]],
});

await holds("C8 T7 an own park that throws while Big stands: Big stays, the line, the pick put back, a second throw says it again; the line stays 6 s and in a game until the next pitch; thrown by want alone, another pick stays; with the park from before throwing too none stands and the pitch asked for waits", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; };
	const { texts, park } = ownPark(), own = (more = {}) => open({ edits, texts: { ...texts }, undrawable: [park.id], ...more });
	const page = own(), line = STAYS("Big park");
	await page.arrive();
	page.pick(park.id);
	look("it throws", `${page.on()} | ${page.over()} | ${page.offered()} | ${page.texts[PICK_KEY]} ${page.shows()}`, `big | ${line} | ${OFFERED} | big big`);
	await page.late(20);
	look("20 s later, no pitch", page.over(), line);
	page.advance();
	look("the next pitch", `${page.pitches} ${page.over()}`, "big ");
	page.again(); page.pick(park.id);
	look("a second throw", page.over(), line);
	page.advance();
	look("a pitch at once", page.over(), line);
	await page.late(5.8);
	look("5.8 s after it", page.over(), line);
	await page.late(.3);
	look("6.1 s after it", page.over(), "");

	const menu = own({ atMenu: true });
	await menu.arrive();
	menu.pick(park.id); await menu.late(5.9);
	look("at the menu, after 5.9 s", menu.over(), line);
	await menu.late(.2);
	look("at the menu, after 6.1 s", menu.over(), "");

	const test = own({ texts: { ...texts, [PICK_KEY]: "small" } });
	await test.arrive();
	test.parkScene.want("classic"); test.parkScene.want(park.id);
	look("thrown by want alone", `${test.on()} ${test.texts[PICK_KEY]}`, "classic small");

	const undrawable = [park.id], both = own({ undrawable });
	await both.arrive();
	both.advance(); both.pick(park.id);
	undrawable.push("big");
	both.again(); both.advance();
	look("both throw", `${both.on()} | ${both.buttons()} | ${both.pitches.length} ${!!both.game.toCome}`, "none | park-again park-other | 1 true");
	both.pick("small");
	await settled();
	look("Small picked then", `${both.on()} ${both.over()} ${both.pitches}`, "small  big,small");
	return differences(wanted, seen);
}, {
	"the pick is not put back": [[SCENE, "    if (parkChoice.id === thrown.id) parkChoice.choose(park.id);\n", ""]],
	"the pick is saved for any want": [[SCENE, "if (parkChoice.id === thrown.id) parkChoice.choose(park.id);", "parkChoice.choose(park.id);"]],
	"told once": [[COVER, "if (told !== parkScene.failed) begin();", "if (!told) begin();"]],
	"the line goes with the pitch": [[COVER, "(isPitched || menu.open) && !hasTime", "isPitched || menu.open && !hasTime"]],
	"the line goes after 6 s": [[COVER, "(isPitched || menu.open) && !hasTime", "!hasTime"]],
	"the line stays at the menu": [[COVER, "isPitched || menu.open", "isPitched"]],
	"the line goes from the menu at once": [[COVER, "(isPitched || menu.open) && !hasTime", "menu.open || isPitched && !hasTime"]],
	"the pitch is thrown with no park": [[LOOP, "  if(!parkScene.shown) return startPitch();\n", ""]],
});
await holds("C8 the plays from above stand still while a park loads, from the start and in the middle of a play, and no press moves them", (edits) => {
	const faults = [], same = (what, seen, want) => { if (seen !== want) faults.push(`${what}: ${JSON.stringify(seen)}, not ${JSON.stringify(want)}`); };
	const use = (folder) => {
		const room = openPage(folder), scene = room.look("parkScene"), kind = () => room.find("body").dataset.playStep, log = () => room.look("fullGame").state.log.length;
		const letGo = () => { scene.loading = null; room.look("playClock").release("park"); };
		scene.loading = "Small park";
		playDay(room, 1);
		// The buttons under the picture that are disabled.
		const off = () => [...room.find("full-game").innerHTML.matchAll(/data-do="(\w+)"[^>]* disabled/g)].map(([, what]) => what).join();
		room.pass(9000); room.look("playsFromAbove").press();
		room.look("playsFromAbove").skip();
		same("at the start", `${kind()} ${log()} ${room.framesAsked} ${off()}`, "opening 0 0 list,skip,step");
		letGo();
		for (let i = 0; i < 200 && !(kind() === "play" && room.view.moment.t > 500); i++) room.pass(50);
		const at = room.view.moment.t, was = log();
		same("the first play is on, so there is none to list yet", `${kind()} ${off()}`, "play list");
		scene.loading = "Small park";
		room.pass(9000); room.look("playsFromAbove").press(); room.pass(9000);
		same("in the middle of it", `${room.view.moment.t} ${log()} ${room.framesAsked}`, `${at} ${was} 0`);
		letGo();
		room.pass(100);
		if (!(room.view.moment.t > at && room.view.moment.t <= at + 100)) faults.push(`let go, it goes from ${at} to ${room.view.moment.t}`);
	};
	if (!edits.length) use(FOLDER);
	for (const [file, old, wrong] of edits) withPage(FOLDER, `page/main/${file}`, old, wrong, use);
	return faults.join("; ");
}, {
	"they go on": [[PLAYS, "    if (parkScene.loading) {\n", "    if (false) {\n"]],
	"a press ends the play": [[PLAYS, "if (!step || parkScene.loading) return;", "if (!step) return;"]],
	"skip goes on to his at-bat": [[PLAYS, "if (!hands || step?.kind === 'up' || parkScene.loading) return;", "if (!hands || step?.kind === 'up') return;"]],
	"its buttons are not held": [[PLAYS, "!opened || !!parkScene.loading", "false"]],
});
await holds("C9 T17 the splash has no park, cover or pitch: a pitch asked for waits, and the waiters hear of the file; Play brings the park, or its cover with 10 s from then, or after a failure a new try", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; }, start = () => { const page = open({ edits, texts: { [PICK_KEY]: "small" } }); page.parkScene.hold(true); return page; };
	const there = start();
	let told = 0;
	there.parkScene.onWait(() => { told++; });
	look("while it loads", `${there.on()} ${there.over()}`, "none ");
	await there.arrive();
	look("when it is there", `${there.on()} ${there.over()} | file ${there.parkScene.hasFile}, told ${told > 0}`, "none  | file true, told true");
	there.advance();
	look("a pitch meanwhile", `${there.pitches} ${!!there.game.toCome}`, " true");
	there.parkScene.hold(false);
	await settled();
	look("Play", `${there.on()} ${there.over()} | ${there.pitches}`, "small  | small");
	const slow = start();
	await slow.late(9); slow.parkScene.hold(false);
	look("Play before it is there", `${slow.over()} | ${slow.offered()}`, `${LOADING} | `);
	await slow.late(9.9);
	look("9.9 s after that", slow.over(), LOADING);
	await slow.late(.2);
	look("10.1 s after that", slow.over(), NONE("Small park"));
	const away = start();
	await away.break(); away.parkScene.hold(false);
	look("Play after it failed", `${away.over()} ${away.loads[0]?.tries}`, `${LOADING} 2`);
	const calls = [], screen = { hidden: true, querySelector: () => ({ dataset: {}, focus() {}, getBoundingClientRect: () => ({}) }), addEventListener() {} }, note = (what) => calls.push(`${what}${screen.hidden ? "" : ", open"}`);
	const play = {}, page = runWith(`${edited(SPLASH, edits)}\n\t\treturn { splash };`, {
		undefined, $: () => ({ ...screen, get hidden() { return screen.hidden; }, set hidden(is) { screen.hidden = is; }, querySelector: (what) => what === "[data-do=play]" ? Object.assign(play, { dataset: {}, focus() {} }) : { getBoundingClientRect: () => ({}) } }),
		RELEASES: [{ build: 1, title: "" }], versionName: String, splashWords: () => [], parkScene: { hold: (on) => note(`hold ${on}`) }, splashBoard: { show() {}, hide() {}, frame() {} },
		renderer: { render: () => note("drawn") }, performance: { now: () => 0 }, menuCamera: () => note("menu"),
	});
	page.splash.show(); play.onclick();
	look("the splash itself", calls.join("; "), "hold true; drawn, open; hold false; menu");
	return differences(wanted, seen);
}, {
	"the park comes on behind it": [[SCENE, "if (held || failed", "if (failed"]],
	"a cover over it": [[SCENE, "shown || held ? null : wanted.name", "shown ? null : wanted.name"]],
	"the file's arrival is not told while held": [[SCENE, "      settle();\n      tellWait();\n    }, error", "      settle();\n      if (!held) tellWait();\n    }, error"]],
	"no new try": [[SCENE, "    if (!on && !makePark) {", "    if (false) {"]],
	"the first try's 10 s go on": [[SCENE, "    if (!on && !makePark) {", "    if (!on && !makePark && !asked) {"]],
	"the splash holds nothing": [[SPLASH, "    parkScene.hold(true);\n", ""]],
	"let go while the splash is still open": [[SPLASH, "    setOpen(false);\n    // The park he picked comes on in front of him, or its cover does.\n    parkScene.hold(false);\n", "    parkScene.hold(false);\n    setOpen(false);\n"]],
});

// A whole pitch in the picked park, played by the page's own loop a frame at a time: thrown at 0 s, let go at 1 s, met `CONTACT_S` later, and a
// play of `PLAY_S`. `cutAt`: a new at-bat begins that long after contact. Gives what the crowd was told, `at` its own moment.
const CONTACT_S = .4, PLAY_S = 3, FRAME_S = 1 / 60;
function crowdIn(edits, { hit = true, isStill = false, cutAt = Infinity } = {}) {
	const crowd = { time: 0, cheer: 0, still: 0 }, game = { phase: "ready", kinds: [], frame: 0 }, seen = [];
	let now = 0, writes = 0;
	const page = runWith(`${[CROWD, LOOP].map((file) => edited(file, edits)).join("\n")}\n\t\treturn { parkCrowd, startPitch, animatePitch, nextAtBat };`, {
		undefined, Math, Object, Infinity, game, mode: "live", slow: false, settings: { open: false }, stepOut: { open: false }, speedTest: { running: false }, document: { hidden: false }, fullGame: { on: false }, order: { done: false },
		RELEASE: 1, STANCE_EASE_S: 0, LATE_TAP_MS: 100, clamp, menuMotion: { matches: isStill, addEventListener() {} }, performance: { now: () => now }, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
		parkScene: { on: { crowd(values) { writes++; Object.assign(crowd, values); } }, onChange(listener) { listener(); }, coming: () => null, settle() {}, shown: {} }, buildAhead: { coming: () => null },
		pitchStretch: () => 1, makePitch: () => ({ type: {}, flightMs: 450, caughtMs: 450 }), sinceRelease: (pitch, at) => at - pitch.releaseAt, finishPitch() { game.phase = "review"; },
	});
	page.startPitch();
	writes = 0;
	const before = { ...crowd };
	for (let frame = 1; game.phase !== "review"; frame++) {
		if (frame > 1000) throw new Error("the pitch did not end");
		now = 1000 * FRAME_S * frame;
		page.animatePitch(now);
		if (game.phase === "flight") Object.assign(game, { play: { t_contact: CONTACT_S, t_end: CONTACT_S + PLAY_S, hit }, swing: { contact: { state: {} } } });
		const at = game.phase === "windup" || game.phase === "flight" ? -1 : now / 1000 - game.pitch.releaseAt / 1000 - CONTACT_S;
		if (at < 0) seen.push({ at, writes, ...crowd });
		else {
			if (at >= cutAt) { page.nextAtBat(); seen.push({ at, ...crowd }); break; }
			seen.push({ at, ...crowd });
		}
	}
	return { before, crowd, pitch: seen.filter(({ at }) => at < 0), play: seen.filter(({ at }) => at >= 0), parkCrowd: page.parkCrowd };
}
await holds("U6 the crowd: nothing of it is told anything up to contact, a hit is cheered from 0 at contact to 0 at the end of the play, an out is not, and nobody cheers with reduced motion", async (edits) => {
	const near = (a, b, most = .06) => Math.abs(a - b) <= most, faults = [], say = (isTrue, what) => { if (!isTrue) faults.push(what); };
	for (const [name, how] of Object.entries({ "a hit": {}, "an out": { hit: false }, "a hit, reduced motion": { isStill: true } })) {
		const { before, crowd, pitch, play } = crowdIn(edits, how), isLoud = name === "a hit", at = (s) => play.reduce((best, one) => Math.abs(one.at - s) < Math.abs(best.at - s) ? one : best).cheer;
		say(pitch.length > 80 && pitch.every(({ writes }) => writes === 0), `${name}: told ${pitch.at(-1)?.writes} times before contact`);
		say(near(at(0), 0) && crowd.cheer === 0, `${name}: the cheer is ${at(0)} at contact and ${crowd.cheer} at the end`);
		for (const [s, wanted] of [[.2, .5], [.4, 1], [1.5, 1], [2.8, .5]]) say(near(at(s), isLoud ? wanted : 0), `${name}: the cheer is ${at(s)} after ${s} s`);
		say(near(crowd.time - before.time, PLAY_S), `${name}: its time ran ${crowd.time - before.time} s in a play of ${PLAY_S} s`);
		say(crowd.still === (how.isStill ? 1 : 0), `${name}: still is ${crowd.still}`);
	}
	const cut = crowdIn(edits, { cutAt: 1 });
	say(cut.play.at(-2).cheer === 1 && cut.crowd.cheer === 0, `a new at-bat in the play: the cheer goes from ${cut.play.at(-2).cheer} to ${cut.crowd.cheer}`);
	const goOn = cut.parkCrowd.cheerFor(2), alone = [0, 1, 2].map((s) => { goOn(s); return cut.crowd.cheer; }).join();
	say(alone === "0,1,0", `cheerFor(2) gives ${alone} at 0, 1 and 2 s`);
	return faults.join("; ");
}, {
	"not brought back": [[CROWD, "Math.min(t, seconds - t)", "t"]],
	"an out is cheered": [[CROWD, "play.t_contact, play.hit)", "play.t_contact, true)"]],
	"its time runs during the pitch": [[LOOP, "  pitch.frameAt=now;\n", "  pitch.frameAt=now;\n  parkCrowd.cheerFor(9)(now/1000);\n"]],
	"a cheer cut short goes on": [[CROWD, "      cheer = 0;\n", ""]],
	"reduced motion is not asked": [[CROWD, "isCheer && !menuMotion.matches", "isCheer"]],
});

// Look around and the follow, by the page's own files, `boxTop` m the highest point of the picked park, null while none stands.
const { TL } = loadPage(["tl-physics", "tl-play"], join(FOLDER, "index.html")), { COUNT_PARK } = TL.PlayCount, CENTER_M = COUNT_PARK.radius_at(0), RAD = Math.PI / 180;
function camerasIn(edits, ...boxTops) {
	const listeners = [], handlers = {}, eye = { far: 0, polar: 0 }, parkScene = { on: null, onChange(listener) { listeners.push(listener); } };
	const orbit = { target: { set() {} }, addEventListener(name, handler) { handlers[name] = handler; }, update() {}, getDistance: () => eye.far, getPolarAngle: () => eye.polar };
	const known = {
		MathUtils: { smoothstep(x, from, to) { const k = clamp((x - from) / (to - from)); return k * k * (3 - 2 * k); } },
		Box3: function () { return { setFromObject: ({ top }) => ({ max: { y: top } }) }; },
		Vector3: function () { return { setFromSphericalCoords: (far, polar) => ({ far, polar }) }; },
	};
	const page = runWith(`${[CAMERAS, LOOK, FOLLOW].map((file) => edited(file, edits)).join("\n")}\n\t\treturn { lookAround, followWant };`, {
		undefined, Math, Object, Infinity, PI: Math.PI, cos: Math.cos, sin: Math.sin, clamp, mix: (a, b, share) => a + (b - a) * share, TL, COUNT_PARK, wall: CENTER_M, menu: { open: false }, parkScene,
		THREE: new Proxy(known, { get: (_, key) => known[key] ?? anything }), OrbitControls: function () { return orbit; },
		camera: { position: { copy: () => ({ add: (at) => Object.assign(eye, at) }) } },
	});
	for (const top of boxTops) {
		parkScene.on = top === null ? null : { object: { top } };
		for (const listener of listeners) listener();
	}
	page.lookAround();
	return {
		start: eye.polar / RAD,
		// How low he may go at `far` m, in degrees from straight up, as the orbit has it after a move.
		lowest(far) { Object.assign(eye, { far, polar: 0 }); handlers.change(); return orbit.maxPolarAngle / RAD; },
		// How high the follow goes, `past` m past the fence in center.
		followHigh: (past) => page.followWant(new TL.Vec3(0, 0, -(CENTER_M + past + 21 * Math.cos(22.5 * RAD))), new TL.Vec3(0, 0, -1)).y,
	};
}
await holds("U7 the cameras: with no park they have the bare field's numbers, also after a park; in a park Look around is above its top from 53 m on and never lower farther out, and the follow rises over the fence", async (edits) => {
	const faults = [], same = (what, seen, wanted, most = .01) => { if (!(Math.abs(seen - wanted) <= most)) faults.push(`${what}: ${seen}, not ${wanted}`); };
	const PAST = [-30, -12, -6, 0, 8, 20];
	for (const [name, tops] of Object.entries({ "no park": [], "no park after the Big park": [28.4, null] })) {
		const seen = camerasIn(edits, ...tops);
		same(`${name}, the start`, seen.start, 70);
		for (const far of [12, 40, 53, 97.5, 152]) same(`${name}, the lowest at ${far} m`, seen.lowest(far), 84);
		for (const past of PAST) same(`${name}, the follow ${past} m past the fence`, seen.followHigh(past), 8.04);
	}
	// The boxes measured in the game: 28.4 m and 20.4 m. 2 m over them, 53 m off, is 55 and 65 degrees from straight up.
	for (const [name, box, angle] of [["Classic and Big", 28.4, 55], ["Small", 20.4, 65]]) {
		const seen = camerasIn(edits, box);
		same(`${name}, the start`, seen.start, 50);
		for (const far of [12, 40]) same(`${name}, the lowest at ${far} m`, seen.lowest(far), 84);
		for (const far of [53, 60, 97.5, 152]) {
			const lowest = seen.lowest(far), high = far * Math.cos(lowest * RAD);
			if (high < box + 1.99) faults.push(`${name}: ${high.toFixed(1)} m up at ${far} m, under its top`);
			if (lowest > angle + .1) faults.push(`${name}: ${lowest.toFixed(1)} degrees at ${far} m, lower than the ${angle} at 53 m`);
		}
		for (const [i, wanted] of [8.04, 8.04, 11.04, 14.04, 14.04, 14.04].entries()) same(`${name}, the follow ${PAST[i]} m past the fence`, seen.followHigh(PAST[i]), wanted);
	}
	return faults.join("; ");
}, {
	"the limit is left out": [[CAMERAS, "smoothstep(distance, INSIDE_M, OVER_M)", "0"]],
	"the limit opens again farther out": [[CAMERAS, "clamp(top / OVER_M)", "clamp(top / Math.max(distance, OVER_M))"]],
	"the limit is not asked again when he zooms": [[LOOK, "  limitLook();\n  if(", "  if("]],
	"the park's top stays once it is gone": [[CAMERAS, "top = on && new", "if (on) top = new"]],
	"the follow does not rise": [[FOLLOW, "    want.y += parkCameras.followRise(flat.length() - fence);\n", ""]],
});

await holds("T12 the browser brings the page back: the pick and the parks are read again, a changed own park is drawn anew, one as it was is not, and a deleted one gives Big and the line", async (edits) => {
	const { texts, shelf, park } = ownPark();
	texts[PICK_KEY] = park.id;
	const page = open({ edits, texts }), back = (persisted = true) => { page.events.pageshow({ persisted }); return page.shown.map(({ id, colors }) => `${id} ${colors.seats}`).join(", "); };
	await page.arrive();
	const seen = { "as it was": back() };
	shelf.keep({ ...park, colors: { ...park.colors, seats: "lake" } });
	seen.changed = back();
	shelf.remove(park.id);
	back();
	seen.deleted = `${page.on()} | ${page.says()} | ${texts[PICK_KEY]}`;
	texts[PICK_KEY] = "classic";
	back(false);
	seen["not out of the cache"] = page.on();
	back();
	seen["another pick"] = page.on();
	const first = `${park.id} ${park.colors.seats}`;
	return differences({ "as it was": first, changed: `${first}, ${park.id} lake`, deleted: `big | ${LOST} | ${park.id}`, "not out of the cache": "big", "another pick": "classic" }, seen);
}, {
	"the pick is not read again": [[SCENE, "    parkChoice.reread();\n", ""]],
	"nothing happens on coming back": [[SCENE, "    want(parkChoice.id);\n  });", "  });"]],
	"the same id counts as the same park": [[SCENE, "JSON.stringify(wanted) === JSON.stringify(shown)", "wanted?.id === shown?.id"]],
	"every look draws it": [[SCENE, "JSON.stringify(wanted) === JSON.stringify(shown)", "!wanted && !shown"]],
});

await holds("the view from above takes the park once for each change while it is open, the one that is on by then, and never while it is closed; a park that throws as it is drawn leaves the one before whole", async (edits) => {
	const page = open({ edits, undrawable: ["classic"] }), seen = {};
	await page.arrive();
	const taken = async (work) => { const before = page.takings.length; await work(); return page.takings.slice(before); };
	seen["it opens"] = (await taken(() => page.playView.open())).join();
	seen["another park"] = (await taken(() => page.pick("small"))).join();
	seen["back to the first"] = (await taken(() => page.pick("big"))).join();
	// Told once it failed, with the one before back.
	seen["one that throws"] = [...new Set(await taken(() => page.pick("classic")))].join();
	Object.assign(seen, { "on after that": page.on(), "its line": page.says(), "not taken": page.warnings.filter((line) => line.includes("was not taken")).join() });
	page.playView.close();
	seen["closed"] = (await taken(() => page.pick("small"))).join();
	seen["on behind it"] = page.on();
	return differences({ "it opens": "big", "another park": "small", "back to the first": "big", "one that throws": "big", "on after that": "big", "its line": STAYS("Big park"), "not taken": "", closed: "", "on behind it": "small" }, seen);
}, {
	"the view is not told": [[VIEW, "  parkScene.onChange(retake);\n", ""]],
	"a closed view takes it too": [[VIEW, "if (screen.hidden || !width) return;", "if (!width) return;"]],
	"it is told before the park from before is back": [[SCENE, "      takeOff();\n      if (before) putBack(before, park);\n      return giveUp(error);\n", "      giveUp(error);\n      takeOff();\n      if (before) putBack(before, park);\n      return;\n"]],
});

// ---- The scoreboard: the park's own drawing and main/park-board.js, in the page as stand-in-page.mjs plays it ----
// The park's canvases draw nothing here: what stands on a board is kept on its texture.
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => anything, addEventListener() {} }) };
const { makePark: makeRealPark } = await import(pathToFileURL(join(FOLDER, "park", "park.mjs")).href), BOARD = "park-board.js";
const classic = PARKS.find(({ id }) => id === "classic");
// The one mesh a park's scoreboards make, its face: the only one whose texture says what stands on it. Null in a park without a board.
function faceIn(object) {
	let face = null;
	object.traverse((one) => { if (one.material?.map?.userData.says) face = one; });
	return face;
}
// The page at `search` with a park on, or the one `page` as it is. `says`: what stands on the board. `take`: how often it was painted, by its texture's
// version (a new texture is at 1 before anything is painted), and how often the picture was drawn for it.
function withBoard(edits, page, park = classic) {
	const scene = page.look("parkScene"), listeners = [];
	let map = null, version = 1, draws = 0;
	Object.assign(scene, { on: null, onChange(listener) { listeners.push(listener); } });
	page.look("globalThis").drawNow = () => { draws++; };
	Object.assign(page.look("parkBoard"), page.look(`${edited(BOARD, edits)}\nparkBoard`));
	const put = (next) => {
		scene.on ??= makeRealPark();
		scene.on.show(next);
		map ??= faceIn(scene.on.object).material.map;
		for (const listener of listeners) listener();
	};
	put(park);
	return { page, put, says: () => JSON.parse(JSON.stringify(map.userData.says)),
		take() { const was = { paints: map.version - version, draws }; version = map.version; draws = 0; return was; } };
}
// What the board of `classic` says with `words` on it; with none, PLAY BALL and dark lamps.
const NO_SCORE = { rows: [["Play", ""], ["Ball", ""]], half: null, now: null, isFinal: false, bases: null, count: null, first: 1, line: null };
const saying = (words) => ({ name: classic.name, ...NO_SCORE, ...words });
// Swing Away before a pitch of it.
const SWING_AWAY = { rows: [["Runs", "0"], ["Hits", "0"]], count: { balls: 0, strikes: 0, outs: 0 }, bases: [] };
// What the board must say in a full game: the score, the innings, the hits and the errors from the log alone, a hit and an error by the words of the
// play; the count and the half that is on as the game has them. At "Final" neither.
const HALVES = ["Top", "Bottom"], TEAMS = ["Lanterns", "Herons"], INNINGS = 9;
const HIT_WORDS = /^(Single|Double(?! play)|Triple|Home run|\d-run HR|Grand slam)/, ERROR_WORDS = /on an error/;
const runsIn = (entries) => entries.reduce((sum, { runs }) => sum + runs, 0);
function wantedBoard(page, isFinal = false) {
	const { log, game } = page.look("fullGame").state, { balls, strikes, outs, result } = page.game;
	// After the pitch that ends an at-bat of his, the screen keeps that at-bat's inning until he goes on.
	const { inning, half } = !isFinal && page.find("full-game").hidden && result?.terminal ? log.at(-1).before : game;
	const first = Math.max(INNINGS, inning) - INNINGS + 1;
	const line = TEAMS.map((_, side) => {
		const bats = log.filter(({ before }) => before.half === side), fields = log.filter(({ before }) => before.half !== side);
		const innings = Array.from({ length: INNINGS }, (_, i) => {
			const batted = bats.filter(({ before }) => before.inning === first + i);
			if (batted.length) return runsIn(batted);
			return !game.over && first + i === inning && side === half ? 0 : null;
		});
		return { innings, runs: runsIn(bats), hits: bats.filter(({ words }) => HIT_WORDS.test(words)).length, errors: fields.filter(({ words }) => ERROR_WORDS.test(words)).length };
	});
	return saying({ rows: TEAMS.map((team, side) => [team, String(line[side].runs)]), now: isFinal ? null : inning, half: isFinal ? null : HALVES[half], isFinal,
		count: isFinal ? null : { balls, strikes, outs }, first, line });
}
// What of `wanted` the board does not say, or "".
const unlike = (what, seen, wanted) => isDeepStrictEqual(seen, wanted) ? "" : `${what}: ${Object.keys(wanted).filter((key) => !isDeepStrictEqual(seen[key], wanted[key])).map((key) => `${key} ${JSON.stringify(seen[key])}, not ${JSON.stringify(wanted[key])}`).join(", ")}`;
const overTheCount = (page) => { const html = page.find("game-score").innerHTML; return [...html.matchAll(/<strong[^>]*>(\d+)</g)].map(([, n]) => n).join(" "); };
const runsOn = (board) => board.says().rows.map(([, n]) => n).join(" ");
await holds("C11 the speed test hears no mark of a frame after a drawing that throws", async (edits) => {
	let now = 0, drawn = 0;
	const page = runWith(`${["frame-steps.js", SPEED].map((file) => edited(file, [...edits, [SPEED, "return { run,", "return { frames, run,"]])).join("\n")}\n\t\treturn { frameSteps, speedTest };`, {
		undefined, Error, Promise, Object, Math, document: { querySelector: () => anything, addEventListener() {} }, addEventListener() {}, requestAnimationFrame: (call) => { queueMicrotask(() => call(now += 16)); }, performance: { now: () => now },
	});
	const told = await page.speedTest.frames(1, () => { if (++drawn === 3) throw new Error("no room for it"); }).then(() => "it went on", ({ message }) => message);
	page.frameSteps.mark("park");
	return differences({ drawn: 3, told: "no room for it", heard: "null" }, { drawn, told, heard: JSON.stringify(page.frameSteps.end()) });
}, { "the frame is not ended": [[SPEED,"try { draw?.((now - from) / 1000, (now - times.at(-1)) / 1000); } finally { steps.push(frameSteps.end()); }", "draw?.((now - from) / 1000, (now - times.at(-1)) / 1000); steps.push(frameSteps.end());"]] });

// A day with hits and errors in its script.
const BOARD_DAY = 4;
await holds("C6 the park's board: Swing Away's runs, hits, count and bases; PLAY BALL in the derby and Practice; in a full game the score, the count and the line score at the start, at every end of the plays from above, after an at-bat, after a refresh and at the end; nothing painted under those plays but for a park just put on; no old score in the menu", async (edits) => {
	const faults = [], same = (what, seen, wanted) => { const fault = unlike(what, seen, wanted); if (fault) faults.push(fault); };
	for (const [name, search] of Object.entries({ "the derby": "?mode=derby", Practice: "?mode=slow" })) same(name, withBoard(edits, openPage(FOLDER, search)).says(), saying());
	same("the menu on a fresh start", withBoard(edits, openPage(FOLDER)).says(), saying(SWING_AWAY));
	// A single in Swing Away, and then a ball: a hit and no run.
	const live = openPage(FOLDER, "?mode=live"), swings = withBoard(edits, live);
	same("Swing Away", swings.says(), saying(SWING_AWAY));
	live.pitch();
	putInPlay(live, { hit: true, bases: 1, scoring: "single", outs: 0, scored: [], bases_after: [0, -1, -1] });
	live.pitch();
	live.game.pitch.inZone = false;
	live.finish();
	same("Swing Away, a single and a ball", swings.says(), saying({ rows: [["Runs", "0"], ["Hits", "1"]], count: { balls: 1, strikes: 0, outs: 0 }, bases: [1] }));
	// Left for the menu while the plays from above are on.
	const left = openPage(FOLDER), away = withBoard(edits, left);
	playDay(left, BOARD_DAY);
	left.pass(1000);
	if (!left.look("playsFromAbove.board")) faults.push("nothing was tried: no plays from above to leave");
	left.look("toMenu")();
	same("in the menu, left during the plays", away.says(), saying());
	let room = openPage(FOLDER), board = withBoard(edits, room);
	playDay(room, BOARD_DAY);
	same("at its start", board.says(), wantedBoard(room));
	const { AWAY, HOME } = room.look("GameRules"), seen = { plays: 0, during: 0, bats: 0 };
	if (AWAY !== 0 || HOME !== 1) faults.push("the sides are other numbers");
	// At-bat by at-bat until a run has counted and he has batted once, a tenth of a second at a time: nothing is painted under the plays.
	const isScored = () => room.look("fullGame").state.game.runs.some(Boolean);
	for (let turn = 0; turn < 9; turn++) {
		board.take();
		const box = room.find("full-game"), length = () => room.look("fullGame").state.log.length;
		for (let i = 0, at = length(); i < 6000 && room.find("body").dataset.playStep !== "up"; i++) {
			room.pass(100);
			const { paints, draws } = board.take();
			if (paints || draws) { faults.push(`under the plays from above: painted ${paints} times, drawn ${draws}`); break; }
			if (length() !== at) { at = length(); seen.plays++; }
			// A run is over the count before its play is in the game: a park put on then is told that score, and is not drawn.
			if (!seen.during && overTheCount(room) !== room.look("fullGame").state.game.runs.join(" ")) {
				seen.during++;
				board.put(classic);
				if (runsOn(board) !== overTheCount(room)) faults.push(`a park put on under the plays: the board has ${runsOn(board)}, over the count ${overTheCount(room)}`);
				if (board.take().draws) faults.push("a park put on under the plays is drawn");
			}
		}
		if (faults.length) return faults.slice(0, 3).join("; ");
		if (isScored() && seen.bats) break;
		toHisCard(room);
		boxMove(room, "step");
		if (!box.hidden) throw new Error("he is not at the plate");
		seen.bats++;
		same("the plays end, he bats", board.says(), wantedBoard(room));
		if (!board.take().draws) faults.push("the plays end: it is not drawn");
		strikeOut(room);
		same("his at-bat is over", board.says(), wantedBoard(room));
		// The page's main button, on to the plays.
		room.look("slowMode").step();
	}
	if (!seen.plays || !seen.during || !seen.bats) faults.push(`nothing was tried: ${JSON.stringify(seen)}`);
	// The page is loaded again between his at-bats, and then at the plate with a pitch behind him. There the score must be on the screen before any press.
	const again = (where) => {
		room = room.refresh();
		board = withBoard(edits, room);
		same(`${where}, after a refresh`, board.says(), wantedBoard(room));
	};
	again("between");
	toHisCard(room);
	boxMove(room, "step");
	strikeOut(room, 1);
	again("at bat");
	if (!room.find("full-game").hidden || !board.take().draws) faults.push("at bat, after a refresh: it is not drawn");
	for (let i = 0; i < 80 && room.look("fullGameScreen").name !== "final"; i++) {
		if (!room.find("full-game").hidden) { boxMove(room, "skip"); if (room.look("fullGame").up) { toHisCard(room); boxMove(room, "step"); } }
		else { const { game } = room; if (!game.result?.terminal) strikeOut(room, 3 - game.strikes); room.look("slowMode").step(); }
	}
	const wanted = wantedBoard(room, true);
	same("the final screen", board.says(), wanted);
	// The day has what the line is checked for.
	const tried = { hits: wanted.line[0].hits + wanted.line[1].hits, errors: wanted.line[0].errors + wanted.line[1].errors };
	if (!Object.values(tried).every(Boolean)) faults.push(`nothing was tried: ${JSON.stringify(tried)}`);
	room.look("toMenu")();
	same("in the menu after the end", board.says(), saying());
	return faults.slice(0, 4).join("; ");
}, {
	"the runs of the game, not of the screen": [[BOARD, "fullGameScreen.board,", "fullGame.state.game,"]],
	"a made-up score": [[BOARD, "if (mode !== 'live') return null;", "if (mode !== 'live') return { rows: [['Away', '2'], ['Home', '3']] };"]],
	"the last half at the end": [[BOARD, "ended ? 'Final' : ", ""]],
	"a count at the end": [[BOARD, "ended ? null : count", "count"]],
	"painted, not drawn": [[BOARD, "    if (!covered) drawNow();\n", ""]],
	"a new park is not told": [[BOARD, "  parkScene.onChange(() => paint(true));\n", ""]],
	"a new park waits under the plays too": [[BOARD, "covered && !isNew", "covered"]],
	"painted under the plays": [[BOARD, "covered && !isNew || ", ""]],
	"the wait without fullGame.on": [[BOARD, "fullGame.on && playsFromAbove.board;", "playsFromAbove.board;"]],
	"runs in place of hits": [[BOARD, "String(hits)", "String(runs)"]],
	"the count left out": [[BOARD, "{ balls: game.balls, strikes: game.strikes, outs: game.outs };", "null;"]],
});
await holds("C7 the board is painted anew only when it says something else, never from the windup to contact, once for all boards of a park, and never in a park without one", async (edits) => {
	const room = openPage(FOLDER, "?mode=slow"), board = withBoard(edits, room), { look, game } = room, update = () => look("updateUI")(), counts = {}, take = (name) => { counts[name] = board.take().paints; };
	// The corners of what stands on the park's boards, all of them.
	const corners = () => faceIn(look("parkScene").on.object)?.geometry.attributes.position.count ?? 0;
	take("a new park");
	for (let i = 0; i < 5; i++) update();
	take("nothing changed");
	look("fullGame").set(1);
	for (const phase of ["windup", "flight"]) { game.phase = phase; update(); take(phase); }
	game.phase = "play"; update(); update();
	take("after contact");
	const says = JSON.stringify(board.says()), one = corners();
	// Under the same name, so that a second board is all that is new.
	board.put({ ...classic, left: "board 1, seats 3" });
	take("a park with two");
	counts["its boards"] = corners() / one;
	board.put({ ...classic, name: "No board", right: "seats 4" });
	update();
	take("a park with none");
	counts["none there"] = corners();
	board.put(classic);
	counts["back to the first, its words"] = Number(JSON.stringify(board.says()) === says && says.includes('["Lanterns","0"]'));
	return differences({ "a new park": 1, "nothing changed": 0, windup: 0, flight: 0, "after contact": 1, "a park with two": 1, "its boards": 2, "a park with none": 0, "none there": 0, "back to the first, its words": 1 }, counts);
}, {
	"painted at every call": [[BOARD, "!parkScene.on?.board(textNow())", "(parkScene.on?.board({ rows: [], inning: '' }), !parkScene.on?.board(textNow()))"]],
	"painted during the pitch": [[BOARD, "['windup', 'flight'].includes(game.phase) || ", ""]],
});

// ---- The city round a park, and what waits for it ----
// The browser's frames, one at a time: `ask` is requestAnimationFrame, `now` performance.now, `next(ms)` the frame that comes `ms` later, and
// `spend(ms)` the time that some work takes within a frame.
function framePump() {
	let now = 0, asked = [];
	return { ask: (run) => { asked.push(run); }, now: () => now, spend(ms) { now += ms; },
		async next(ms = 16) {
			now += ms;
			const due = asked;
			asked = [];
			for (const run of due) run(now);
			await settled();
		} };
}
// What `work` has come to, as far as it has: `is` once it ended, `value` what it gave, or the words of what it threw.
function endOf(work) {
	const end = { is: false, value: undefined };
	work.then((value) => Object.assign(end, { is: true, value }), (error) => Object.assign(end, { is: true, value: `threw ${error.message}` }));
	return end;
}
const [BIG, SMALL] = ["big", "small"].map((id) => PARKS.find((park) => park.id === id));
// The city round the picked park, by the page's own park-city.js. `put(park)` puts a park on, as park-scene.js does. The shapes that were asked for
// before a frame come with it, or fail while `shapes.fail` says so. `log`: what was asked for, taken in, shown and painted. `drawn()`: the city that
// was made. `before(lens)`: what three does before it draws with that camera. `helper`: the page's own unpacked-block.js, with this in the place of
// the browser's Worker; without it the shapes come by `shapes`. "A pitch is under way" is pitch-loop.js's own. `hasFile`: the parks' file is there as
// it begins; `pick(park)` picks one with no park standing, and `fileComes()` brings the file, each telling the waiters as park-scene.js does.
// `mayBegin`: what city-tries.js answers; `makings`: what it was told.
function cityIn(edits, { helper = null, hasFile = true, mayBegin = true } = {}) {
	const makings = [], cityTries = { mayBegin, begin() { makings.push("begun"); }, end() { makings.push("ended"); } };
	const film = framePump(), log = [], warnings = [], grounds = [], rests = [], listeners = [], waiters = [], asks = [], shapes = { fail: false };
	const tellWait = () => { for (const listener of waiters) listener(); };
	const game = { phase: "ready", toCome: null }, nightSky = { visible: true }, camera = { far: 400, updateProjectionMatrix() {} };
	const canvas = new EventTarget(), loads = [], uploads = [], disposed = [], menu = { open: false }, follow = { on: false };
	let mesh, draws = 0, held = false;
	const scene = { add(part) { if (part.isMesh) mesh = part; } };
	class TextureLoader {
		load(url, done, _, fail) {
			const map = new three.Texture();
			map.addEventListener("dispose", () => disposed.push(map));
			loads.push({ url, map, done: () => done(map), fail });
			return map;
		}
	}
	const parkScene = { wanted: null, shown: null, failed: false, hasFile, on: { layGround(isWhole) { grounds.push(isWhole); } }, coming: () => null, onChange(listener) { listeners.push(listener); }, onWait(listener) { waiters.push(listener); },
		get loading() { return held || this.shown ? null : this.wanted?.name; } };
	const turn = async (mayNow) => { do await new Promise(film.ask); while (!mayNow()); };
	let city = null;
	const makeCity = () => {
		log.push("made");
		return city = { object: { visible: true }, painting: () => "its walls", samples: () => [{ name: "a sample", geometry: { dispose() {} } }], meshes: () => [{ name: "a house" }], show: () => { log.push("shown"); }, showRest(isShown) { rests.push(isShown); } };
	};
	const files = [LOOP, PICTURE, ...(helper ? [UNPACKED] : [])].map((file) => edited(file, edits));
	const page = runWith(`${[...files, edited(CITY, [...edits, ...KITS.map((text) => [CITY, text, text.replace("import(", "loadKit(")])])].join("\n")}\n\t\treturn { parkCity };`, {
		undefined, JSON, Error, Promise, game, nightSky, parkScene, cityTries, placeOf, VERSION: 7, tile: {}, menu, follow, drawNow() { draws++; },
		Math, THREE: { ...three, TextureLoader }, PLATE_DEPTH: .43, canvas, renderer: { initTexture(map) { uploads.push(map); }, getContext: () => ({ isContextLost: () => false }) },
		get preset() { return camera.preset ?? "A"; },
		camera, scene, console: { warn: (text) => { warnings.push(text); } }, Worker: helper, URL, document: { baseURI: "https://count.test/" },
		buildAhead: {
			turn,
			async inSlices(steps, mayNow) { await turn(mayNow); log.push(`painted ${steps}`); },
			async run(meshes, mayNow) { await turn(mayNow); log.push(`taken in: ${meshes.map(({ name }) => name)}`); },
		},
		loadKit: async (address) => { log.push(address); return { makeCity }; },
		unpackedBlock: (address) => { log.push(address); return new Promise((accept, reject) => { asks.push({ accept, reject }); }); },
	});
	const frames = async (count) => {
		for (let i = 0; i < count; i++) {
			for (const { accept, reject } of asks.splice(0)) if (shapes.fail) reject(new Error("offline")); else accept("the shapes");
			await settled();
			await film.next();
		}
	};
	return { ...page, game, nightSky, camera, log, warnings, shapes, frames, makings,
		menu, follow, loads, uploads, disposed, mesh, draws: () => draws,
		picture(lens = camera) { this.before(lens); return mesh.visible ? mesh.material.map : null; },
		context(event) { canvas.dispatchEvent(new Event("webglcontext" + event)); },
		hold(on) { held = on; if (!held && parkScene.hasFile) this.put(parkScene.wanted); tellWait(); },
		drawn: () => city,
		before: (lens) => scene.onBeforeRender(null, null, lens),
		put(park) { parkScene.wanted = parkScene.shown = park; for (const listener of listeners) listener(); },
		pick(park) { parkScene.wanted = park; tellWait(); },
		fileComes() { parkScene.hasFile = true; tellWait(); },
		asked: () => log.filter((line) => line.startsWith("./")).join(),
		ground: () => grounds.at(-1),
		rest: () => rests.at(-1),
		stands: () => !!city?.object.visible && !nightSky.visible && grounds.at(-1) === false };
}
await holds("P1 CP1 the picture waits for the standing city, including behind the splash. A changed choice cancels even a late answer for the same park", async (edits) => {
	const room = cityIn(edits);
	room.put(BIG);
	assert.equal(room.loads[0].url, "./park/city-big.webp?v=7");
	assert.equal(room.picture(), null);
	const first = room.loads[0], before = room.draws();
	first.done();
	await room.frames(1);
	assert(room.asked().includes("city-big.bin") && room.draws() > before);
	assert.equal(room.picture(), first.map);
	assert.equal(room.camera.far, 400);
	await room.frames(2);
	assert(room.drawn() && room.parkCity.isMaking);
	assert.equal(room.picture(), first.map);
	await room.frames(12);
	assert(room.stands() && !room.picture() && room.loads.length === 1);
	assert.deepEqual(room.disposed, [first.map]);

	const splash = cityIn(edits, { hasFile: false });
	splash.pick(BIG);
	assert.equal(splash.loads.length, 0);
	splash.hold(true);
	splash.loads[0].done();
	await splash.frames(1);
	assert.equal(splash.picture(), splash.loads[0].map);
	splash.fileComes();
	await splash.frames(12);
	assert(splash.log.includes("shown") && !splash.parkCity.isMaking && !splash.stands());
	assert.equal(splash.picture(), splash.loads[0].map);
	splash.hold(false);
	assert(splash.stands() && !splash.picture() && splash.disposed.length === 1);
	const slow = cityIn(edits, { hasFile: false });
	slow.pick(BIG);
	slow.hold(true);
	slow.loads[0].done();
	await slow.frames(1);
	slow.hold(false);
	assert(!slow.picture() && slow.disposed.length === 1);

	for (const mayBegin of [true, false]) {
		const missing = cityIn(edits, { mayBegin });
		missing.shapes.fail = true;
		missing.put(BIG);
		missing.loads[0].done();
		await missing.frames(12);
		missing.parkCity.settle();
		assert(missing.nightSky.visible && missing.parkCity.isMissing && !missing.parkCity.isMaking);
		assert.equal(missing.warnings.length, Number(mayBegin));
		assert.equal(missing.picture(), missing.loads[0].map);
		for (const park of [SMALL, ownPark().park, null]) {
			missing.put(park);
			assert(!missing.picture() && missing.loads.length === 1);
		}
		assert.equal(missing.disposed[0], missing.loads[0].map);
		missing.put(BIG);
		missing.loads[1].done();
		await missing.frames(1);
		assert.equal(missing.picture(), missing.loads[1].map);
	}
	for (const where of ["away", "back", "standing"]) for (const answer of ["done", "fail"]) {
		const late = cityIn(edits, { mayBegin: where === "standing" });
		late.put(BIG);
		if (where === "standing") {
			await late.frames(12);
			assert(late.stands());
		} else late.put(SMALL);
		if (where === "back") {
			late.put(BIG);
			late.loads[1].done();
			await late.frames(1);
		}
		const draws = late.draws(), current = late.loads[1]?.map ?? null;
		late.loads[0][answer]();
		await late.frames(2);
		assert.equal(late.picture(), current);
		assert.equal(late.uploads.length, Number(!!current));
		assert(late.draws() === draws && !late.warnings.length, `${where}: late ${answer}`);
	}
	return "";
}, {
	"an old failure warns after a return": [[PICTURE, "if (mine === choice) console.warn", "if (mine.id === choice?.id) console.warn"]],
});

await holds("P1 CP2 only the game camera sees the picture, including follow and the menu over Look Around", async (edits) => {
	const room = cityIn(edits, { mayBegin: false });
	room.put(BIG);
	const load = room.loads[0];
	load.done();
	await room.frames(1);
	assert.equal(room.picture(), load.map);
	assert.equal(room.picture({}), null);
	room.follow.on = true;
	assert.equal(room.picture(), load.map);
	room.follow.on = false;
	room.camera.preset = "L";
	assert.equal(room.picture(), null);
	room.menu.open = true;
	assert.equal(room.picture(), load.map);
	assert.equal(room.picture({}), null);
	assert(!room.disposed.length && room.uploads.length === 1 && room.loads.length === 1);
	return "";
}, {
	"the menu keeps Look Around's sky": [[CITY, "menu.open || preset !== 'L'", "preset !== 'L'"]],
});

await holds("P2 CP3 no upload during a pitch. A loaded picture returns after graphics loss. A failed picture waits for another choice", async (edits) => {
	const room = cityIn(edits, { mayBegin: false });
	room.put(BIG);
	const load = room.loads[0];
	room.game.phase = "flight";
	load.done();
	await room.frames(3);
	assert(!room.uploads.length && !room.picture());
	room.game.phase = "review";
	await room.frames(1);
	assert.equal(room.uploads[0], load.map);
	assert.equal(room.picture(), load.map);
	assert.equal(load.map.colorSpace, three.SRGBColorSpace);
	room.context("lost");
	assert(!room.picture());
	const before = room.draws();
	room.context("restored");
	await room.frames(2);
	assert(room.draws() > before && room.loads.length === 1 && !room.disposed.length);
	assert.equal(room.uploads[1], load.map);
	assert.equal(room.picture(), load.map);

	const failed = cityIn(edits, { mayBegin: false });
	failed.put(BIG);
	failed.loads[0].fail();
	for (let i = 0; i < 3; i++) failed.parkCity.settle();
	failed.context("lost");
	failed.context("restored");
	await failed.frames(3);
	assert(failed.nightSky.visible && !failed.picture() && !failed.uploads.length);
	assert(failed.warnings.length === 1 && failed.loads.length === 1);
	failed.put(SMALL);
	failed.put(BIG);
	failed.loads[1].done();
	await failed.frames(1);
	assert.equal(failed.picture(), failed.loads[1].map);
	assert.equal(failed.warnings.length, 1);
	return "";
}, {
	"a pitch cannot delay the upload": [[PICTURE, "!pitchUnderway() && ", ""]],
});

await holds("C12 a pitch pauses city loading during windup, flight, play or with a pitch to come. No requests, uploads, drawing or painting resume until the pitch ends. The night sky stays until the city stands", async (edits) => {
	const faults = [];
	for (const [name, pitch] of Object.entries({ "the windup": { phase: "windup" }, "the flight": { phase: "flight" }, "the play": { phase: "play" }, "a pitch to come": { toCome: {} } })) {
		// The pitch begins `at` frames after the park is on, one run for each, until the city is there before it.
		for (let at = 0; ; at++) {
			const room = cityIn(edits);
			room.put(BIG);
			await room.frames(at);
			if (room.stands()) break;
			if (at > 20) { faults.push(`${name}: no city after ${at} frames`); break; }
			Object.assign(room.game, pitch);
			const was = room.log.length;
			await room.frames(6);
			if (room.log.length > was || !room.nightSky.visible || room.drawn()?.object.visible) faults.push(`${name} after ${at} frames: then ${JSON.stringify(room.log.slice(was))}, night sky ${room.nightSky.visible}, city ${!!room.drawn()?.object.visible}`);
			Object.assign(room.game, { phase: "ready", toCome: null });
			await room.frames(12);
			if (!room.stands()) faults.push(`${name} after ${at} frames: no city after it`);
		}
	}
	return faults.slice(0, 3).join("; ");
}, {
	"the city is made whatever the pitch": [[CITY, "const mayBuild = () => !pitchUnderway() && !game.toCome;", "const mayBuild = () => true;"]],
	"a pitch to come is not asked": [[CITY, " && !game.toCome;", ";"]],
	"the sky disappears while the city loads": [[CITY, "nightSky.visible = !isOn;", "nightSky.visible = !park;"]],
});

await holds("C13 a failed city leaves the night sky and whole ground, warns once and waits through the next at-bats. Picking another park and returning retries at a new address and the city takes over the sky", async (edits) => {
	const room = cityIn(edits), seen = {};
	room.shapes.fail = true;
	room.put(BIG);
	await room.frames(12);
	Object.assign(seen, { warnings: room.warnings.length, "night sky": room.nightSky.visible, city: !!room.drawn()?.object.visible, "whole ground": room.ground(), missing: room.parkCity.isMissing, making: room.parkCity.isMaking });
	for (let i = 0; i < 3; i++) {
		room.parkCity.settle();
		await room.frames(4);
	}
	seen["asked, after three at-bats"] = room.asked();
	room.shapes.fail = false;
	room.put(SMALL);
	room.put(BIG);
	await room.frames(12);
	Object.assign(seen, { "asked, picked again": room.asked(), "the city then": room.stands(), "missing then": room.parkCity.isMissing });
	const first = "./park/city-big.bin?v=7,./park/city.mjs";
	return differences({ warnings: 1, "night sky": true, city: false, "whole ground": true, missing: true, making: false, "asked, after three at-bats": first,
		"asked, picked again": `${first},./park/city-big.bin?v=7&try=2,./park/city.mjs?v=7&try=2`, "the city then": true, "missing then": false }, seen);
}, {
	"the sky disappears after a failure": [[CITY, "nightSky.visible = !isOn;", "nightSky.visible = !isOn && key !== gaveUp;"]],
	"asks at every at-bat": [[CITY, "gaveUp = key;", "gaveUp = null;"]],
	"the same address again": [[CITY, "const again = () => tries ? `&try=${tries + 1}` : '';", "const again = () => '';"]],
	"says nothing lacks": [[CITY, "return !!inCity(parkScene.shown) && !isOn;", "return false;"]],
});

await holds("T16 a phone that skips the city makes no requests and keeps the night sky. Success and failure each start and end loading once, and only success hides the sky", async (edits) => {
	const seen = {}, wanted = {}, asked = "./park/city-big.bin?v=7,./park/city.mjs";
	for (const [name, mayBegin, fails, want] of [["may not begin", false, false, ["", true, ""]], ["it comes", true, false, [asked, false, "begun,ended"]], ["it fails", true, true, [asked, true, "begun,ended"]]]) {
		const room = cityIn(edits, { mayBegin });
		room.shapes.fail = fails;
		room.put(BIG);
		await room.frames(12);
		Object.assign(seen, { [`${name}: asked`]: room.asked(), [`${name}: night sky`]: room.nightSky.visible, [`${name}: city`]: !!room.drawn()?.object.visible, [`${name}: the making`]: room.makings.join() });
		Object.assign(wanted, { [`${name}: asked`]: want[0], [`${name}: night sky`]: want[1], [`${name}: city`]: !want[1], [`${name}: the making`]: want[2] });
	}
	return differences(wanted, seen);
}, {
	"the sky disappears when loading is disabled": [[CITY, "nightSky.visible = !isOn;", "nightSky.visible = !isOn && cityTries.mayBegin;"]],
	"the phone is not asked": [[CITY, "if (!cityTries.mayBegin) return;", ""]],
	"a city that comes does not end the making": [[CITY, "then(() => { isMaking = false; cityTries.end(); }", "then(() => { isMaking = false; }"]],
	"a city that fails does not end the making": [[CITY, "      cityTries.end();\n      tries++;", "      tries++;"]],
});

await holds("cityIn: with a park picked and none standing, the city's making begins once the parks' file is there, and not before", async (edits) => {
	const room = cityIn(edits, { hasFile: false }), seen = {};
	room.pick(BIG);
	await room.frames(12);
	seen["asked before the file"] = room.asked();
	room.fileComes();
	await room.frames(12);
	Object.assign(seen, { "asked with it": room.asked(), "the city stands": room.stands() });
	return differences({ "asked before the file": "", "asked with it": "./park/city-big.bin?v=7,./park/city.mjs", "the city stands": false }, seen);
}, {
	"begun before the file": [[CITY, "!parkScene.hasFile || ", ""]],
	"begun only once a park stands": [[CITY, "!parkScene.hasFile", "!parkScene.shown"]],
});

// The speed test's `putOn` and `measureAll`, by the page's own file, without the hitting code. `city`: what park-city.js says; `onWant(id)` sets it as
// that park is wanted. `told`: the words on the screen, `given`: what each text was made of.
// The list as Settings has it: the ready-made parks, and one of his own that the test leaves out.
const PARK_LIST = [{ id: "small", name: "Small park" }, { id: "classic", name: "Classic park" }, { id: "big", name: "Big park" }, { id: "own.1", name: "Your park" }], WAITING = "Waiting for the city around the park.";
function speedIn(edits, onWant = () => {}) {
	const film = framePump(), told = [], given = [], city = { isMaking: false, isMissing: false };
	const parkScene = { shown: null, on: null, failed: false, want(id) { this.shown = PARKS.find((park) => park.id === id) ?? null; this.on = this.shown && {}; onWant(id, city); } };
	const says = { set textContent(text) { told.push(text); } };
	const stubs = [[SPEED, "return { run,", "return { putOn, measureAll, run,"],
		[SPEED, "function followedHit() {\n", "function followedHit() {\n    return { carry: 100 };\n"],
		[SPEED, "async function runPart({ name, view, start }, seconds, hit) {\n", "async function runPart({ name, view, start }, seconds, hit) {\n    return { name };\n"]];
	const page = runWith(`${edited(SPEED, [...edits, ...stubs])}\n\t\treturn { speedTest };`, {
		undefined, Error, Promise, Object, Math, Set, Boolean, PARKS, placeOf, parkScene, parkCity: city, parkChoice: { list: PARK_LIST },
		$: () => ({ dataset: {}, querySelector: (what) => what === ".says" ? says : anything }), document: { querySelector: () => anything, addEventListener() {} }, addEventListener() {},
		requestAnimationFrame: film.ask, performance: { now: film.now }, FrameTimes: { beatOf: () => 16, text: (all) => { given.push(all); return "the text"; } },
		versionName: (version) => `v${version}`, VERSION: 7, innerWidth: 400, innerHeight: 800, devicePixelRatio: 2, canvas: { width: 800, height: 1600 }, menuMotion: { matches: false },
	});
	const frames = async (count, ms) => { for (let i = 0; i < count; i++) await film.next(ms); };
	return { ...page.speedTest, city, given, frames, waits:() => told.filter((text) => text === WAITING).length };
}
await holds("C14 the speed test waits: putOn ends only when no city is being made, also at a park that stands in none, and says whether one lacks or is still being made; after 120 s it goes on and does not wait for that making again; the text names each such park", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; };
	const soFar = (end) => end.is ? `ended, ${end.value}` : "waiting";
	for (const [name, id, isMissing, answer] of [["with its city", "big", false, null], ["without its city", "big", true, "missing"], ["a park with no place", "small", false, null]]) {
		const test = speedIn(edits, (_, city) => { city.isMissing = isMissing; });
		test.city.isMaking = true;
		const end = endOf(test.putOn(PARK_LIST.find((park) => park.id === id)));
		await test.frames(10, 16);
		look(`${name}, being made`, soFar(end), "waiting");
		test.city.isMaking = false;
		await test.frames(2, 16);
		look(`${name}, made`, soFar(end), `ended, ${answer}`);
		look(`${name}, told`, test.waits(), 1);
	}
	// A making that never ends, at a park with no place; then it ends between two parks, and the next park's `want` begins another.
	let isNew = false;
	const test = speedIn(edits, (_, city) => { if (isNew) city.isMaking = true; });
	test.city.isMaking = true;
	const [small, , big] = PARK_LIST, late = endOf(test.putOn(small));
	await test.frames(119, 1000);
	look("after 119 s", soFar(late), "waiting");
	await test.frames(2, 1000);
	look("after 121 s", soFar(late), "ended, making");
	const next = endOf(test.putOn(big));
	await test.frames(2, 16);
	look("the next park", soFar(next), "ended, making");
	test.city.isMaking = false;
	isNew = true;
	const other = endOf(test.putOn(small));
	await test.frames(10, 16);
	look("a new making", soFar(other), "waiting");
	test.city.isMaking = false;
	await test.frames(2, 16);
	look("the new one made", soFar(other), "ended, null");
	look("told in all", test.waits(), 2);

	const HEADS = ["The Count v7: speed test", "Screen 400 x 800, pixel ratio 2.00", "Park drawn at 800 x 1600 pixels", "Ball hit: 100 m", " seed ball-5, practice pitcher, pitch 36"];
	const names = (...all) => [all, all].map((round) => round.join(" | ")).join(" / ");
	const text = async (run, key) => {
		const end = endOf(run.measureAll());
		await run.frames(200, 1000);
		const { heads = [], rounds = [] } = run.given.at(-1) ?? {};
		look(`${key}, the end`, soFar(end), "ended, the text");
		return { heads: heads.join(" / "), names: rounds.map(({ parks }) => parks.map(({ name }) => name).join(" | ")).join(" / ") };
	};
	// Small, Classic and Big, and no fourth.
	const every = PARK_LIST.slice(0, -1).map(({ name }) => name);
	for (const [key, lacking, ofBig, lines] of [["all there", null, "Big park", []], ["one lacks", "big", "Big park, WITHOUT ITS CITY", ["No city around Big park: it did not come."]]]) {
		const run = speedIn(edits, (id, city) => { city.isMissing = id === lacking; }), got = await text(run, key);
		look(`${key}, the head`, got.heads, [...HEADS, ...lines].join(" / "));
		look(`${key}, the parks`, got.names, names(...every.slice(0, -1), ofBig));
	}
	const stuck = speedIn(edits);
	stuck.city.isMaking = true;
	const got = await text(stuck, "still being made");
	look("still being made, the head", got.heads, [...HEADS, ...every.map((name) => `A city was still being made at ${name}.`)].join(" / "));
	look("still being made, the parks", got.names, names(...every.map((name) => `${name}, A CITY STILL BEING MADE`)));
	look("still being made, told", stuck.waits(), 1);
	await text(stuck, "a second run");
	look("a second run waits again, told", stuck.waits(), 2);
	return differences(wanted, seen);
}, {
	"no waiting": [[SPEED, "while (isWaitedFor()) {", "while (false) {"]],
	"no limit": [[SPEED, "      isOverdue = performance.now() >= until;\n", ""]],
	"waits only at a park with a place": [[SPEED, "parkCity.isMaking && !isOverdue", "parkCity.isMaking && placeOf(id) && !isOverdue"]],
	"waits again after the limit": [[SPEED, "if (!parkCity.isMaking) isOverdue = false;", "isOverdue = false;"]],
	"a making begun by want is not waited for": [[SPEED, "    if (!parkCity.isMaking) isOverdue = false;\n    parkScene.want(id);\n", "    parkScene.want(id);\n    if (!parkCity.isMaking) isOverdue = false;\n"]],
	"a new run does not wait": [[SPEED, "    isOverdue = false;\n    for (const round", "    for (const round"]],
	"the heading left out": [[SPEED, "city ? `${park.name}, ${city.after}` : park.name", "park.name"]],
	"his own park is drawn too": [[SPEED, "parkChoice.list.filter(({ id }) => ready.includes(id))", "parkChoice.list"]],
	"'making' left unsaid at a park with no place": [[SPEED, "return parkCity.isMaking ? 'making'", "return parkCity.isMaking && placeOf(id) ? 'making'"]],
});

// `buildAhead`, the page's own, with a stand-in renderer. What was being built before a frame is built with it: it fails while `build.fail` says so,
// and never ends while `build.never` does. `log`: what was built, drawn and painted. `lose()`: the graphics memory goes.
function aheadIn(edits) {
	const film = framePump(), log = [], builds = [], properties = new Map(), losses = [], build = { fail: false, never: false };
	const propertiesOf = (key) => properties.get(key) ?? properties.set(key, {}).get(key);
	const gl = { getError() {}, getProgramParameter() {}, getParameter: () => null, bindBuffer() {}, readPixels() {} };
	const renderer = {
		getContext: () => gl, getViewport() {}, setViewport() {}, info: { render: { calls: 1 } }, properties: { get: propertiesOf },
		render({ name }) { log.push(`drawn ${name}`); }, initTexture() { log.push("a picture"); },
		compileAsync({ name, material }) {
			log.push(`built ${name}`);
			return new Promise((accept, reject) => {
				builds.push(() => {
					if (build.fail) return reject(new Error("no shader"));
					propertiesOf(material).currentProgram = { program: {}, diagnostics: material.userData.diagnostics };
					accept();
				});
			});
		},
	};
	const page = runWith(`${edited(AHEAD, edits)}\n\t\treturn { buildAhead };`, {
		undefined, Error, Promise, Object, Math, Uint8Array, AbortController, THREE: three, renderer, drawNow() {}, requestAnimationFrame: film.ask, performance: { now: film.now },
		canvas: { addEventListener: (_, listener) => { losses.push(listener); } },
	});
	const mesh = (name, diagnostics) => {
		const one = new three.Mesh(new three.BoxGeometry(), new three.MeshBasicMaterial({ name, userData: { diagnostics } }));
		return Object.assign(one, { name });
	};
	const frames = async (count) => {
		for (let i = 0; i < count; i++) {
			if (!build.never) for (const end of builds.splice(0)) end();
			await settled();
			await film.next();
		}
	};
	return { ...page, mesh, frames, log, build, spend: film.spend, lose() { for (const listener of losses) listener(); } };
}
await holds("C15 a program built ahead: nothing is painted, built or drawn while mayNow says no; coming() is null with nothing under way, else a promise that ends when the build ends or fails; a program that cannot run throws and a warning does not; lost graphics memory ends the run", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; };
	// Two steps of painting and two meshes, the first with a picture of its own; no is said `at` frames on, one run for each, until all is done before it.
	const faults = [];
	for (let at = 0; ; at++) {
		const room = aheadIn(edits), meshes = [room.mesh("wall"), room.mesh("roof")];
		meshes[0].material.uniforms = { map: { value: { isTexture: true, version: 1 } } };
		let left = 2, may = true;
		const mayNow = () => may, steps = { next() { room.log.push("a step"); room.spend(10); return { done: --left === 0 }; } };
		const end = endOf(room.buildAhead.inSlices(steps, mayNow).then(() => room.buildAhead.run(meshes, mayNow)));
		await room.frames(at);
		if (end.is) {
			look("all of it, in order", room.log.join(), "a step,a step,a picture,built wall,drawn wall,built roof,drawn roof");
			break;
		}
		if (at > 20) { faults.push(`not done after ${at} frames`); break; }
		may = false;
		const was = room.log.length;
		await room.frames(5);
		if (room.log.length > was) faults.push(`no after ${at} frames: then ${room.log.slice(was)}`);
		may = true;
		await room.frames(20);
		if (!end.is) faults.push(`no after ${at} frames: not done once it may`);
	}
	look("while it may not", faults.slice(0, 2).join("; "), "");
	for (const [name, fail, ran] of [["a build", false, "ended, undefined"], ["a build that fails", true, "ended, threw no shader"]]) {
		const room = aheadIn(edits), { buildAhead } = room;
		look(`${name}, before`, buildAhead.coming(), null);
		room.build.fail = fail;
		const run = endOf(buildAhead.run([room.mesh("wall")], () => true));
		await room.frames(1);
		const coming = buildAhead.coming(), end = coming && endOf(coming);
		await settled();
		look(`${name}, under way`, end && end.is, false);
		await room.frames(4);
		look(`${name}, its promise`, end && `${end.is} ${end.value}`, "true undefined");
		look(`${name}, after`, buildAhead.coming(), null);
		look(`${name}, the run`, run.is && `ended, ${run.value}`, ran);
	}
	for (const [name, diagnostics, ran] of [["cannot run", { runnable: false }, "threw the program of wall cannot be built"], ["a warning", { runnable: true }, undefined], ["no word", undefined, undefined]]) {
		const room = aheadIn(edits), run = endOf(room.buildAhead.run([room.mesh("wall", diagnostics)], () => true));
		await room.frames(6);
		look(name, `${run.is} ${run.value}`, `true ${ran}`);
	}
	const room = aheadIn(edits);
	room.build.never = true;
	const run = endOf(room.buildAhead.run([room.mesh("wall")], () => true));
	await room.frames(3);
	look("before the memory goes", run.is, false);
	// Asked for before it goes: a promise that fails and was never asked for would end the whole check.
	const coming = room.buildAhead.coming(), end = coming && endOf(coming);
	room.lose();
	await room.frames(1);
	look("the memory gone", `${run.is} ${run.value}`, "true threw the graphics memory was lost");
	look("the memory gone, its promise", end && `${end.is} ${end.value}`, "true undefined");
	return differences(wanted, seen);
}, {
	"mayNow is not asked": [[AHEAD, "do await new Promise(requestAnimationFrame); while (!mayNow());", "await new Promise(requestAnimationFrame);"]],
	"drawn after a build without asking": [[AHEAD, "        await turn(mayNow);\n        takeIn(queue);", "        takeIn(queue);"]],
	"no promise while a program is built": [[AHEAD, "coming: () => isInTheWay ? underway : null", "coming: () => null"]],
	"the promise fails with the build": [[AHEAD, "underway = work.then(ended, ended);", "underway = work.then(ended);"]],
	"a warning throws": [[AHEAD, "if (diagnostics?.runnable === false)", "if (diagnostics)"]],
	"a program that cannot run passes": [[AHEAD, "if (diagnostics?.runnable === false)", "if (false)"]],
	"lost memory is not heard": [[AHEAD, "await Promise.race([renderer.compileAsync(mesh, lens), lost]);", "await renderer.compileAsync(mesh, lens);"]],
});

await holds("WR1 leaving Big for a park without a city or for no park removes the city and restores the night sky, the whole ground and the camera's original reach", async (edits) => {
	const seen = {}, wanted = {};
	for (const [name, next] of [["to Small park", SMALL], ["to no park", null]]) {
		const room = cityIn(edits);
		room.put(BIG);
		await room.frames(12);
		const stood = room.stands();
		room.put(next);
		await room.frames(4);
		Object.assign(seen, { [`${name}: Big stood`]: stood, [`${name}: city`]: room.drawn().object.visible, [`${name}: night sky`]: room.nightSky.visible, [`${name}: whole ground`]: room.ground(), [`${name}: reach`]: room.camera.far });
		Object.assign(wanted, { [`${name}: Big stood`]: true, [`${name}: city`]: false, [`${name}: night sky`]: true, [`${name}: whole ground`]: true, [`${name}: reach`]: 400 });
	}
	return differences(wanted, seen);
}, {
	"the city stays round another park": [[CITY, "if (city) city.object.visible = isOn;", "if (city) city.object.visible = true;"]],
	"the sky stays hidden when the city leaves": [[CITY, "nightSky.visible = !isOn;", "nightSky.visible = false;"]],
});

await holds("WR2 both cameras show the city with its own sky and ground. Only the view from above shows what the seats hide at bat", async (edits) => {
	const room = cityIn(edits), seen = {}, wanted = {};
	room.put(BIG);
	await room.frames(12);
	for (const [name, lens, isRest] of [["from above", {}, true], ["the game's own", room.camera, false]]) {
		room.before(lens);
		Object.assign(seen, { [`${name}: city`]: room.drawn().object.visible, [`${name}: night sky`]: room.nightSky.visible, [`${name}: whole ground`]: room.ground(), [`${name}: the rest shown`]: room.rest() });
		Object.assign(wanted, { [`${name}: city`]: true, [`${name}: night sky`]: false, [`${name}: whole ground`]: false, [`${name}: the rest shown`]: isRest });
	}
	return differences(wanted, seen);
}, {
	"what the seats hide stays hidden from above": [[CITY, "lens !== camera || ", ""]],
	"both skies are visible": [[CITY, "nightSky.visible = !isOn;", "nightSky.visible = true;"]],
});

await holds("T8a the picture from above and the city: taken again at once when a city comes with no play on; during a play not then, but once, at the next moment that is not of it; nothing while the view is closed; the city says how far it is seen and tells of its coming once", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; };
	const page = open({ edits }), [x, y] = [{}, {}];
	// How often the park is taken while `work` runs; `drawn` draws a moment of each of `plays`, null for one with no play on.
	const taken = (work) => { const before = page.takings.length; work(); return page.takings.length - before; };
	const drawn = (...plays) => taken(() => { for (const play of plays) page.playView.draw({ play }); });
	const comes = () => taken(() => page.cityComes());
	look("it opens", taken(() => page.playView.open()), 1);
	look("no play on", drawn(null), 0);
	look("no play on: the city comes", comes(), 1);
	look("a play", drawn(x), 0);
	look("in it the city comes", comes(), 0);
	look("more of it", drawn(x, x), 0);
	look("then no play", drawn(null), 1);
	look("after that", drawn(null, y, y, null), 0);
	drawn(x);
	look("in a play that another follows, the city comes", comes(), 0);
	look("the other play's first moment", drawn(y), 1);
	look("after it", drawn(y, null), 0);
	page.playView.close();
	look("closed: the city comes", comes(), 0);

	const room = cityIn(edits);
	let told = 0;
	room.parkCity.onArrival(() => { told++; });
	room.put(BIG);
	await room.frames(1);
	look("reach before the city stands", room.parkCity.reach, null);
	await room.frames(12);
	look("reach with the city", room.parkCity.reach, 3000);
	// Two at-bats.
	room.parkCity.settle();
	room.parkCity.settle();
	look("told of one city", told, 1);
	room.put(SMALL);
	await room.frames(4);
	look("reach with Small put on", room.parkCity.reach, null);
	look("told after Small is put on", told, 1);
	return differences(wanted, seen);
}, {
	"a city that comes during a play is forgotten": [[VIEW, "isBehind = true;", ";"]],
	"taken at the next moment of the same play": [[VIEW, "if (isBehind && isOver) retake();", "if (isBehind) retake();"]],
	"no reach": [[CITY, "return isOn ? SEES.city : null;", "return null;"]],
	"the listener told at every change": [[CITY, "if (isOn && !wasOn) for", "for"]],
});

await holds("WR3 a pressed pitch waits for the program under way, and is thrown when that ends", async (edits) => {
	let end;
	const program = new Promise((done) => { end = done; });
	const page = open({ edits, coming: () => program }), seen = {};
	await page.arrive();
	page.startPitch();
	await settled();
	Object.assign(seen, { "thrown while it is built": page.pitches.length, "a pitch to come": Boolean(page.game.toCome) });
	end();
	await settled();
	seen["thrown when it ends"] = page.pitches.length;
	return differences({ "thrown while it is built": 0, "a pitch to come": true, "thrown when it ends": 1 }, seen);
}, { "the program is not asked": [[LOOP, "const wait=parkScene.coming() ?? buildAhead.coming();", "const wait=parkScene.coming();"]] });

await holds("WR4 a failed helper ends loading with one warning that explains why and leaves the night sky visible. A successful helper brings the city and hides the separate sky", async (edits) => {
	const seen = {}, wanted = {};
	const answers = [["an error it sends", (one) => one.onmessage({ data: { error: "404" } }), "404"], ["it does not start", (one) => one.onerror({ message: "no such file" }), "no such file"], ["the shapes", (one) => one.onmessage({ data: { buffer: "the shapes" } }), null]];
	for (const [name, answer, why] of answers) {
		const helpers = [], room = cityIn(edits, { helper: class { constructor() { helpers.push(this); } postMessage() {} terminate() {} } });
		room.put(BIG);
		await room.frames(3);
		answer(helpers[0]);
		await room.frames(12);
		Object.assign(seen, { [`${name}: warnings`]: room.warnings.length, [`${name}: says why`]: room.warnings.join().includes(why ?? ""), [`${name}: still making`]: room.parkCity.isMaking, [`${name}: night sky`]: room.nightSky.visible, [`${name}: city`]: !!room.drawn()?.object.visible });
		Object.assign(wanted, { [`${name}: warnings`]: why ? 1 : 0, [`${name}: says why`]: true, [`${name}: still making`]: false, [`${name}: night sky`]: !!why, [`${name}: city`]: !why });
	}
	return differences(wanted, seen);
}, {
	"the error is dropped": [[UNPACKED, "      else fail(new Error(`its shapes did not come: ${error}`));\n", ""]],
	"a failed helper leaves the park without a sky": [[CITY, "nightSky.visible = !isOn;", "nightSky.visible = !park;"]],
});
process.exitCode = failures.length ? 1 : 0;

// node park-game-check.mjs [folder]: when the picked park comes on, what a pitch does that waits for it, and what a lost pick or a park that will
// not load leaves behind; what the crowd is told, what the cameras do, and which park the view from above takes. It plays the page's own files with stand-ins for the browser and for what is drawn. Each rule is tried on wrong versions
// of those files too, and a row passes only when the real files hold and every wrong version is caught.
// folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readText } from "./read-text.mjs";
import { boxMove, openPage, playDay, strikeOut, toHisCard } from "./stand-in-page.mjs";
import { anything, checker, loadPage, runWith, withThree } from "./tl-blocks.mjs";
import { withPage } from "./wrong-versions.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname, { check, failures } = checker();
withThree(FOLDER);
const { makeShelf, PARKS, TODAY } = await import(pathToFileURL(join(FOLDER, "park", "parks.mjs")).href);
const CHOICE = "park-choice.js", SCENE = "park-scene.js", LOOP = "pitch-loop.js", ROW = "park-setting.js", COVER = "park-loading.js", CLOCK = "play-clock.js", PLAYS = "plays-from-above.js", SPLASH = "splash.js";
// The two ways the page asks for the park's file: the first time, and every time after that.
const LOADS = ["import('./park/park.mjs')", "import(`./park/park.mjs?v=${VERSION}&try=${tries}`)"], MOST_LOAD_S = 10;
const CROWD = "park-crowd.js", CAMERAS = "park-cameras.js", LOOK = "look-around.js", FOLLOW = "follow-camera.js", VIEW = "play-view.js";
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const PICK_KEY = "count-park", LIST_KEY = "count-parks";
const LOST = "The park you picked can’t be found. Original park is on.", FAILED = "That park could not be loaded. Original park is on.";
const UNKEPT = "That pick can’t be kept. It stays until the page closes.", ASKS = "";   // ASKS: the row shows no park, and asks for one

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
// its park, what was on.
function open({ texts = {}, edits = [], undrawable = [], isFull = false, atMenu = false } = {}) {
	const elements = {}, events = {}, warnings = [], pitches = [], timers = new Map(), loads = [], shown = [], takings = [], game = { phase: "ready", kinds: [], frame: 0 };
	const settings = { open: false, leave() {} }, document = { hidden: false }, stepOut = { open: false }, scene = new Set();
	const element = () => ({ hidden: false, style: {}, textContent: "", value: "", options: [], handlers: {}, replaceChildren(...all) { this.options = all; }, prepend(one) { this.options = [one, ...this.options.filter((other) => other !== one)]; one.remove = () => { this.options = this.options.filter((other) => other !== one); }; }, addEventListener(name, handler) { this.handlers[name] = handler; } });
	const sheet = { getContext: () => anything, getBoundingClientRect: () => ({ width: 390, height: 460 }) };
	const words = { textContent: "" };
	Object.assign(elements, { "park-cover": { ...element(), hidden: true, words, querySelector: () => words }, "park-failed": { ...element(), hidden: true } });
	elements["plays-from-above"] = { ...element(), hidden: true, querySelector: () => sheet };
	const parts = Array.from({ length: 4 }, () => ({ visible: true }));
	const makePark = () => {
		const object = { id: null };
		return { object, show(park) { object.id = null; if (undrawable.includes(park.id)) throw new Error("no room for it"); object.id = park.id; shown.push(park); }, dispose() {} };
	};
	const room = {}, menu = { open: atMenu };
	let clock = 0, timerId = 0, framesAsked = 0;
	const page = runWith(`${[CHOICE, SCENE, CLOCK, COVER, VIEW, LOOP, "open-builder.js", ROW].map((file) => edited(file, [...edits, ...LOADS.map((text) => [SCENE, text, "loadPark(tries)"])])).join("\n")}
		return { parkChoice, parkScene, parkLoading, playClock, playView, startPitch, nextAtBat, pitchWaiting, syncPitchPause, paintParkRow };`, {
		undefined, JSON, Math, Object, Promise, Set, makeShelf, PARKS, TODAY, game, settings, document, stepOut, speedTest: { running: false }, mode: "live", menu, fullGame: { on: false }, order: { done: false }, RELEASE: 1,
		deviceStore: { getItem: (key) => texts[key] ?? null, setItem(key, text) { if (isFull) throw new Error("the phone is full"); texts[key] = String(text); } },
		console: { warn: (text) => { warnings.push(text); } }, $: (id) => elements[id] ??= element(), Option: function (name, value) { Object.assign(this, { name, value, remove() {} }); },
		addEventListener: (name, handler) => { events[name] = handler; }, updateUI() { room.page?.parkLoading.paint(); }, drawNow() {},
		setTimeout(run, ms) { timers.set(++timerId, { run, at: clock + ms }); return timerId; }, clearTimeout: (id) => timers.delete(id), performance: { now: () => 0 },
		loadPark: (tries) => new Promise((accept, reject) => { loads.push({ accept, reject, tries }); }),
		scene: { add: (one) => scene.add(one), remove: (one) => scene.delete(one) }, padding: parts[0], terraces: parts[1], lights: parts[2], home: parts[3], ground: {}, farGround: {}, skinPicture() {}, tile: {}, turfTile: {},
		// A park that is half drawn cannot be taken.
		parkFromAbove: { take() { if ([...scene].some(({ id }) => id === null)) throw new Error("half a park is in the scene"); takings.push(on()); }, drop() {} },
		makePitch: () => { pitches.push(on()); return { type: {} }; }, cancelAnimationFrame() {}, requestAnimationFrame: () => ++framesAsked, render() {},
	});
	// What is in the scene: the other park's id, "today", or both when something was left on.
	const on = () => [...[...scene].map(({ id }) => id), ...(parts.some(({ visible }) => visible) ? [TODAY] : [])].join(" and ");
	room.page = page;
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
		// What lies over the field: the cover's words, the line of a park that was given up, or nothing.
		over() { const { "park-cover": cover, "park-failed": line } = elements; return [!cover.hidden && cover.words.textContent, !line.hidden && line.textContent].filter(Boolean).join(" and "); },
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
	page.pick("today");
	page.nextAtBat();
	seen["the next at-bat"] = page.on();
	return differences({ "between pitches": "small", windup: "small", flight: "small", play: "small", "the next pitch": "big", "the next at-bat": "today" }, seen);
}, {
	"the phase is not asked": [[SCENE, "if (pitchUnderway() || JSON", "if (JSON"]],
	"not put on before a pitch": [[LOOP, "  game.toCome=null;\n  parkScene.settle();\n", "  game.toCome=null;\n"]],
	"not put on at an at-bat": [[LOOP, "  parkScene.settle();\n  parkCrowd.quiet();\n  updateUI();\n", "  parkCrowd.quiet();\n  updateUI();\n"]],
	"today's parts stay": [[SCENE, "part.visible = !park;", "part.visible = true;"]],
});

await holds("U11 a lost pick, a list that cannot be read, and a park that will not load or be drawn: today's park, the line, and nothing saved is changed", async (edits) => {
	const list = '{"form":1,"next":9,"parks":[]}', seen = {}, wanted = {};
	const look = (name, page, line, texts) => {
		Object.assign(wanted, { [`${name}: on`]: "today", [`${name}: says`]: line, [`${name}: the row`]: ASKS, [`${name}: saved`]: JSON.stringify(texts) });
		Object.assign(seen, { [`${name}: on`]: page.on(), [`${name}: says`]: page.says(), [`${name}: the row`]: page.shows(), [`${name}: saved`]: JSON.stringify(page.texts) });
	};
	for (const [name, text] of [["gone", list], ["unreadable", "{"]]) {
		const texts = { [PICK_KEY]: "own.8", [LIST_KEY]: text };
		look(name, open({ edits, texts: { ...texts } }), LOST, texts);
	}
	const texts = { [PICK_KEY]: "small" }, away = open({ edits, texts: { ...texts } });
	await away.break();
	look("not loaded", away, FAILED, texts);
	away.startPitch();
	away.game.phase = "review";
	Object.assign(wanted, { "pitches after that": "today", "picked again": "small", "its line": "" });
	seen["pitches after that"] = away.pitches.join();
	away.pick("small"); await away.arrive();
	Object.assign(seen, { "picked again": away.on(), "its line": away.says() });
	const undrawn = open({ edits, texts: { ...texts }, undrawable: ["small"] });
	await undrawn.arrive();
	look("not drawn", undrawn, FAILED, texts);
	return differences(wanted, seen);
}, {
	"a lost pick is written over with today": [[CHOICE, "  return {\n    get id()", "  if (picked !== TODAY && !find(picked)) shelf.pick(TODAY);\n  return {\n    get id()"]],
	"a failed load is written over with today": [[SCENE, "    failed = true;\n", "    failed = true;\n    parkChoice.choose(TODAY);\n"]],
	"no line": [[ROW, "  says.hidden = !says.textContent;", "  says.hidden = true;"]],
	"half a park is left": [[SCENE, "      put(null);\n", ""]],
});

await holds("a pick that is lost or not loaded is cleared by choosing Original park, once, and the line goes with it", async (edits) => {
	const seen = {}, wanted = {};
	for (const [name, id, break_] of [["lost", "own.8", () => {}], ["not loaded", "small", (page) => page.break()]]) {
		const page = open({ edits, texts: { [PICK_KEY]: id } });
		await break_(page);
		const before = page.says();
		page.pick(TODAY);
		Object.assign(wanted, { [`${name}: a line`]: true, [`${name}: then`]: "", [`${name}: the row`]: TODAY, [`${name}: saved`]: TODAY, [`${name}: in the list`]: true });
		Object.assign(seen, { [`${name}: a line`]: before !== "", [`${name}: then`]: page.elements["park-says"].textContent, [`${name}: the row`]: page.shows(), [`${name}: saved`]: page.texts[PICK_KEY],
			[`${name}: in the list`]: page.elements["pick-park"].options.every(({ value }) => value !== ASKS) });
	}
	return differences(wanted, seen);
}, {
	"the row shows Original park already": [[ROW, "isOff ? noPick.value : parkChoice.id", "isOff ? TODAY : parkChoice.id"]],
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
await holds("U15 a pitch waits for its park: two taps give one, Settings, a hidden page and Step out hold it, a new at-bat cancels it, and it waits 10 s at most, and a park that comes later is on before the next one", async (edits) => {
	const open_ = (what) => (page) => { page[what].open = true; page.syncPitchPause(); }, close = (what) => (page) => { page[what].open = false; page.syncPitchPause(); };
	const early = [], seen = {
		"one tap": await waits(edits), "two taps": await waits(edits, (page) => page.startPitch()),
		"Settings": await waits(edits, open_("settings"), close("settings")),
		"a hidden page": await waits(edits, (page) => { page.document.hidden = true; page.syncPitchPause(); }, (page) => { page.document.hidden = false; page.syncPitchPause(); }),
		"a new at-bat": await waits(edits, (page) => page.nextAtBat(), (page) => page.syncPitchPause()),
		"Step out": await waits(edits, open_("stepOut"), (page) => { close("stepOut")(page); page.startPitch(); }),
		"too long": await waits(edits, async (page) => { await page.late(MOST_LOAD_S - .1); early.push(page.pitches.length); await page.late(.2); }, (page) => { page.game.phase = "review"; page.startPitch(); }),
	};
	seen["thrown before the 10 s"] = early[0];
	const now = open({ edits });
	now.startPitch();
	seen["nothing to load"] = { thrown: now.pitches.join() };
	const busy = open({ edits, texts: { [PICK_KEY]: "small" } });
	busy.startPitch();
	seen["his taps meanwhile, and the pitch before"] = `${busy.pitchWaiting()} ${!!busy.pitchWaiting(false)}`;
	const one = { before: 0, held: "small", thrown: "small", warnings: 0 }, later = { ...one, held: "" };
	const wanted = { "one tap": one, "two taps": one, Settings: later, "a hidden page": later, "a new at-bat": { ...later, thrown: "" }, "Step out": later,
		"too long": { before: 0, held: "today", thrown: "today,small", warnings: 1 }, "thrown before the 10 s": 0, "nothing to load": { thrown: "today" }, "his taps meanwhile, and the pitch before": "true false" };
	const texts = (all) => Object.fromEntries(Object.entries(all).map(([name, value]) => [name, JSON.stringify(value)]));
	return differences(texts(wanted), texts(seen));
}, {
	"the wait ends in a plain startPitch()": [[LOOP, "    return beginPitch();\n  }\n", "    return startPitch();\n  }\n"]],
	"each tap waits": [[LOOP, "function startPitch() {\n  if(pitchWaiting()) return;", "function startPitch() {\n  if(pitchWaiting(false)) return;"], [LOOP, "    syncPitchPause();\n  });", "    beginPitch();\n  });"]],
	"a new at-bat leaves it": [[LOOP, ",toCome:null}", "}"]],
	"Step out leaves it": [[LOOP, "    if(stepOut.open) game.toCome=null;\n", ""]],
	"no limit": [[SCENE, "MOST_LOAD_MS = 10_000", "MOST_LOAD_MS = 1e9"]],
	"the old 3 s": [[SCENE, "MOST_LOAD_MS = 10_000", "MOST_LOAD_MS = 3000"]],
	"nobody waits": [[LOOP, "if(!park) return beginPitch();", "return beginPitch();"]],
});

const LOADING = "Loading Small park";
await holds("C8 the cover while a park loads and the line when it is given up: 10 s for each pick and a new try after one that never answered, no cover over a pitch on its way, the line until the next pitch and 6 s at least, and a late park still comes", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; }, texts = { [PICK_KEY]: "small" };
	const page = open({ edits, texts: { ...texts } });
	look("as the page opens", page.over(), LOADING);
	page.playClock.hold("park"); page.playClock.start(() => false);
	await page.late(9.9);
	look("after 9.9 s", page.over(), LOADING);
	const asked = page.framesAsked();
	await page.late(.2);
	look("after 10.1 s", page.over(), FAILED);
	look("the plays from above go on", page.framesAsked() - asked, 1);
	look("kept", JSON.stringify(page.texts), JSON.stringify(texts));
	await page.late(20);
	look("20 s later, no pitch", page.over(), FAILED);
	page.startPitch();
	look("the next pitch", `${page.pitches} ${page.over()}`, `${TODAY} `);
	page.game.phase = "review";
	page.says(); page.pick("small");
	look("picked again", page.over(), LOADING);
	await page.late(9.9);
	look("picked again, after 9.9 s", page.over(), LOADING);
	await page.late(.2);
	look("picked again, after 10.1 s", page.over(), FAILED);
	look("its tries", page.loads.map(({ tries }) => tries).join(), "1,2");
	page.startPitch();
	look("a pitch at once", page.over(), FAILED);
	await page.late(5.8);
	look("5.8 s after it", page.over(), FAILED);
	await page.late(.3);
	look("6.1 s after it", page.over(), "");
	await page.arrive();
	look("late, during the pitch", page.on(), TODAY);
	page.game.phase = "review"; page.startPitch();
	look("late, the pitch after", `${page.pitches.at(-1)} ${page.over()}`, "small ");

	const same = open({ edits });
	same.pick("small"); await same.late(6); same.says(); await same.late(4.1);
	look("Settings opened after 6 s", same.over(), FAILED);
	await same.arrive();
	look("late, between pitches", `${same.on()} ${same.over()}`, "small ");
	const other = open({ edits });
	other.pick("small"); await other.late(6); other.pick("big"); await other.late(6);
	look("another pick after 6 s", `${other.over()} ${other.loads.length}`, "Loading Big park 1");
	other.pick(TODAY); other.startPitch();
	look("then today's", `${other.pitches} ${other.over()}`, `${TODAY} `);

	const menu = open({ edits, atMenu: true });
	menu.pick("small"); await menu.late(15.9);
	look("at the menu, 5.9 s after it was given up", menu.over(), FAILED);
	await menu.late(.2);
	look("at the menu, 6.1 s after it", menu.over(), "");

	const flight = open({ edits });
	flight.startPitch(); flight.game.phase = "flight"; flight.pick("small"); flight.parkLoading.paint();
	look("picked during a pitch", flight.over(), "");
	flight.game.phase = "review"; flight.parkLoading.paint();
	look("when it ends", flight.over(), LOADING);
	await flight.arrive();
	look("when it is there", `${flight.on()} ${flight.over()}`, "small ");
	return differences(wanted, seen);
}, {
	"nothing covers it": [[COVER, "cover.hidden = !name;", "cover.hidden = true;"]],
	"over a pitch on its way": [[SCENE, " && !pitchUnderway() ? wanted.name", " ? wanted.name"]],
	"one time for all picks": [[SCENE, "    clearTimeout(limit);\n    limit = setTimeout(", "    if (!limit) limit = setTimeout("]],
	"Settings gives it more time": [[SCENE, "    if (isSame) return;\n", ""]],
	"no new try": [[SCENE, "    asked = 0;\n    failed = true;", "    failed = true;"]],
	"a late one is dropped": [[SCENE, "    failed = true;\n", "    failed = true;\n    wanted = null;\n"]],
	"the line goes with the pitch": [[COVER, "(isPitched || menu.open) && !hasTime", "isPitched || menu.open && !hasTime"]],
	"the line goes after 6 s": [[COVER, "(isPitched || menu.open) && !hasTime", "!hasTime"]],
	"the line stays at the menu": [[COVER, "isPitched || menu.open", "isPitched"]],
	"the line goes from the menu at once": [[COVER, "(isPitched || menu.open) && !hasTime", "menu.open || isPitched && !hasTime"]],
	"the plays are not let go": [[COVER, "    if (!parkScene.loading) playClock.release('park');\n", ""]],
});
await holds("C8 the plays from above stand still while a park loads, from the start and in the middle of a play, and no press moves them", (edits) => {
	const faults = [], same = (what, seen, want) => { if (seen !== want) faults.push(`${what}: ${JSON.stringify(seen)}, not ${JSON.stringify(want)}`); };
	const use = (folder) => {
		const room = openPage(folder), scene = room.look("parkScene"), kind = () => room.find("body").dataset.playStep, log = () => room.look("fullGame").state.log.length;
		const letGo = () => { scene.loading = null; room.look("playClock").release("park"); };
		scene.loading = "Small park";
		playDay(room, 1);
		room.pass(9000); room.look("playsFromAbove").press();
		same("at the start", `${kind()} ${log()} ${room.framesAsked}`, "opening 0 0");
		letGo();
		for (let i = 0; i < 200 && !(kind() === "play" && room.view.moment.t > 500); i++) room.pass(50);
		const at = room.view.moment.t, was = log();
		same("a play is on", kind(), "play");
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
});
await holds("C9 the splash has today's park with nothing over it, and Play brings the picked one, or its cover, or a new try", async (edits) => {
	const seen = {}, wanted = {}, look = (name, saw, want) => { seen[name] = saw; wanted[name] = want; }, start = () => { const page = open({ edits, texts: { [PICK_KEY]: "small" } }); page.parkScene.hold(true); return page; };
	const there = start();
	look("while it loads", `${there.on()} ${there.over()}`, `${TODAY} `);
	await there.arrive();
	look("when it is there", `${there.on()} ${there.over()}`, `${TODAY} `);
	there.parkScene.hold(false);
	look("Play", `${there.on()} ${there.over()}`, "small ");
	const slow = start();
	await slow.late(9); slow.parkScene.hold(false);
	look("Play before it is there", slow.over(), LOADING);
	await slow.late(9);
	look("9 s after that", slow.over(), LOADING);
	const away = start();
	await away.break(); away.parkScene.hold(false);
	look("Play after it failed", `${away.over()} ${away.loads[0]?.tries}`, `${LOADING} 2`);
	const told = [], screen = { hidden: true, querySelector: () => ({ dataset: {}, focus() {}, getBoundingClientRect: () => ({}) }), addEventListener() {} }, note = (what) => told.push(`${what}${screen.hidden ? "" : ", open"}`);
	const play = {}, page = runWith(`${edited(SPLASH, edits)}\n\t\treturn { splash };`, {
		undefined, $: () => ({ ...screen, get hidden() { return screen.hidden; }, set hidden(is) { screen.hidden = is; }, querySelector: (what) => what === "[data-do=play]" ? Object.assign(play, { dataset: {}, focus() {} }) : { getBoundingClientRect: () => ({}) } }),
		RELEASES: [{ build: 1, title: "" }], versionName: String, splashWords: () => [], parkScene: { hold: (on) => note(`hold ${on}`) }, splashBoard: { show() {}, hide() {}, frame() {} },
		renderer: { render: () => note("drawn") }, performance: { now: () => 0 }, menuCamera: () => note("menu"),
	});
	page.splash.show(); play.onclick();
	look("the splash itself", told.join("; "), "hold true; drawn, open; hold false; menu");
	return differences(wanted, seen);
}, {
	"the park comes on behind it": [[SCENE, "held || !makePark ? null : wanted", "!makePark ? null : wanted"]],
	"a cover over it": [[SCENE, "isLoading() && !held && ", "isLoading() && "]],
	"no new try": [[SCENE, "    if (!on && wanted && !makePark) {", "    if (false) {"]],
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
		parkScene: { on: { crowd(values) { writes++; Object.assign(crowd, values); } }, onChange(listener) { listener(); }, coming: () => null, settle() {} },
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

// Look around and the follow, by the page's own files, `boxTop` m the highest point of the picked park, null for today's.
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
await holds("U7 the cameras: today's park has today's numbers, also after another; in another park Look around is above its top from 53 m on and never lower farther out, and the follow rises over the fence", async (edits) => {
	const faults = [], same = (what, seen, wanted, most = .01) => { if (!(Math.abs(seen - wanted) <= most)) faults.push(`${what}: ${seen}, not ${wanted}`); };
	const PAST = [-30, -12, -6, 0, 8, 20];
	for (const [name, tops] of Object.entries({ "today's": [], "today's after the Big park": [28.4, null] })) {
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
	"today's park keeps the other's top": [[CAMERAS, "top = on && new", "if (on) top = new"]],
	"the follow does not rise": [[FOLLOW, "    want.y += parkCameras.followRise(flat.length() - fence);\n", ""]],
});

await holds("the browser brings the page back: the pick and the changed park are read again", async (edits) => {
	const page = open({ edits });
	page.texts[PICK_KEY] = "classic";
	page.events.pageshow({ persisted: false });
	const first = page.loads.length;
	page.events.pageshow({ persisted: true });
	if (page.loads.length) await page.arrive();
	return differences({ "at the opening": 0, back: "classic" }, { "at the opening": first, back: page.on() });
}, { "the pick is not read again": [[SCENE, "    parkChoice.reread();\n", ""]] });

await holds("the view from above takes the park once for each change while it is open, the one that is on by then, and never while it is closed; a park that throws as it is drawn leaves today's whole", async (edits) => {
	const page = open({ edits, undrawable: ["big"] }), seen = {};
	const taken = async (work) => { const before = page.takings.length; await work(); return page.takings.slice(before); };
	seen["it opens"] = (await taken(() => page.playView.open())).join();
	seen["a ready park"] = (await taken(async () => { page.pick("small"); await page.arrive(); })).join();
	seen["back to today's"] = (await taken(() => page.pick(TODAY))).join();
	// Told twice: that it failed, and that the pick is settled.
	seen["one that throws"] = [...new Set(await taken(() => page.pick("big")))].join();
	Object.assign(seen, { "on after that": page.on(), "its line": page.says(), "not taken": page.warnings.filter((line) => line.includes("was not taken")).join() });
	page.playView.close();
	seen["closed"] = (await taken(() => page.pick("classic"))).join();
	seen["on behind it"] = page.on();
	return differences({ "it opens": TODAY, "a ready park": "small", "back to today's": TODAY, "one that throws": TODAY, "on after that": TODAY, "its line": FAILED, "not taken": "", closed: "", "on behind it": "classic" }, seen);
}, {
	"the view is not told": [[VIEW, "  parkScene.onChange(retake);\n", ""]],
	"a closed view takes it too": [[VIEW, "if (screen.hidden || !width) return;", "if (!width) return;"]],
	"it is told before today's park is back": [[SCENE, "      put(null);\n      // It would throw again before every pitch.\n      wanted = null;\n      return giveUp(error);\n", "      giveUp(error);\n      put(null);\n"]],
});

await holds("a park changed under the same id is drawn anew, and one that is as it was is not", async (edits) => {
	const texts = {}, shelf = makeShelf({ getItem: (key) => texts[key] ?? null, setItem(key, text) { texts[key] = text; } }, () => {}), park = shelf.fresh(PARKS[0]);
	shelf.keep(park);
	texts[PICK_KEY] = park.id;
	const page = open({ edits, texts }), back = () => { page.events.pageshow({ persisted: true }); return page.shown.map(({ id, colors }) => `${id} ${colors.seats}`).join(", "); };
	await page.arrive();
	const same = back();
	shelf.keep({ ...park, colors: { ...park.colors, seats: "lake" } });
	const first = `${park.id} ${park.colors.seats}`;
	return differences({ "as it was": first, changed: `${first}, ${park.id} lake` }, { "as it was": same, changed: back() });
}, {
	"the same id counts as the same park": [[SCENE, "JSON.stringify(next) === JSON.stringify(shown)", "wanted?.id === shown?.id"]],
	"every look draws it": [[SCENE, "JSON.stringify(next) === JSON.stringify(shown)", "!wanted && !shown"]],
});

// ---- The scoreboard: the park's own drawing and main/park-board.js, in the page as stand-in-page.mjs plays it ----
// Every canvas keeps the words of each of its paintings; the board's is known by its size.
const BOARD_SIZE = "512x304", paintings = [];
globalThis.document = { createElement() {
	const canvas = { width: 0, height: 0 }, size = () => `${canvas.width}x${canvas.height}`;
	let words = null;
	const pen = { fillRect(x, y, w, h) { if (size() === BOARD_SIZE && w === canvas.width && h === canvas.height) paintings.push(words = []); }, fillText: (text) => words?.push(text) };
	canvas.getContext = () => new Proxy(pen, { get: (target, key) => target[key] ?? anything, set: () => true });
	return canvas;
} };
const { makePark: makeRealPark } = await import(pathToFileURL(join(FOLDER, "park", "park.mjs")).href), BOARD = "park-board.js";
const classic = PARKS.find(({ id }) => id === "classic"), NAME = "CLASSIC PARK";
// The page at `search` with a park on, or the one `page` as it is. `says`: the words on the board; `count`: how often it was painted, and how often the picture was drawn for it.
function withBoard(edits, page, park = classic) {
	const scene = page.look("parkScene"), listeners = [], count = { paints: paintings.length, draws: 0 };
	Object.assign(scene, { on: null, onChange(listener) { listeners.push(listener); } });
	page.look("globalThis").drawNow = () => { count.draws++; };
	Object.assign(page.look("parkBoard"), page.look(`${edited(BOARD, edits)}\nparkBoard`));
	const put = (next) => {
		scene.on ??= makeRealPark();
		scene.on.show(next);
		for (const listener of listeners) listener();
	};
	put(park);
	return { page, put, says: () => paintings.at(-1).join(" "), take() { const was = { paints: paintings.length - count.paints, draws: count.draws }; Object.assign(count, { paints: paintings.length, draws: 0 }); return was; } };
}
// What the board must say in a full game, from the log alone: every run that has counted, and the half that is on.
const HALVES = ["Top", "Bottom"], TEAMS = ["LANTERNS", "HERONS"], ordinal = (n) => `${n}${["st", "nd", "rd"][n - 1] ?? "th"}`;
function wantedBoard(page) {
	const { log, game } = page.look("fullGame").state, runs = [0, 0];
	for (const { before, runs: scored } of log) runs[before.half] += scored;
	return `${NAME} ${TEAMS.map((team, side) => `${team} ${runs[side]}`).join(" ")} ${HALVES[game.half]} of the ${ordinal(game.inning)}`;
}
const overTheCount = (page) => { const html = page.find("game-score").innerHTML; return [...html.matchAll(/<strong[^>]*>(\d+)</g)].map(([, n]) => n).join(" "); };
const runsOn = (board) => [...board.says().matchAll(/(?:LANTERNS|HERONS) (\d+)/g)].map(([, n]) => n).join(" ");
await holds("C11 the speed test hears no mark of a frame after a drawing that throws", async (edits) => {
	let now = 0, drawn = 0;
	const SPEED = "speed-test.js", page = runWith(`${["frame-steps.js", SPEED].map((file) => edited(file, [...edits, [SPEED, "return { run,", "return { frames, run,"]])).join("\n")}\n\t\treturn { frameSteps, speedTest };`, {
		undefined, Error, Promise, Object, Math, document: { querySelector: () => anything, addEventListener() {} }, addEventListener() {}, requestAnimationFrame: (call) => { queueMicrotask(() => call(now += 16)); }, performance: { now: () => now },
	});
	const told = await page.speedTest.frames(1, () => { if (++drawn === 3) throw new Error("no room for it"); }).then(() => "it went on", ({ message }) => message);
	page.frameSteps.mark("park");
	return differences({ drawn: 3, told: "no room for it", heard: "null" }, { drawn, told, heard: JSON.stringify(page.frameSteps.end()) });
}, { "the frame is not ended": [["speed-test.js", "try { draw?.((now - from) / 1000, (now - times.at(-1)) / 1000); } finally { steps.push(frameSteps.end()); }", "draw?.((now - from) / 1000, (now - times.at(-1)) / 1000); steps.push(frameSteps.end());"]] });

await holds("C6 the park's board: its name alone in the menu, Exhibition, the derby and Practice; in a full game the score over the count, at 0 to 0, in and after every play, right after a refresh and at the end", async (edits) => {
	const faults = [], same = (what, seen, wanted) => { if (seen !== wanted) faults.push(`${what}: ${JSON.stringify(seen)}, not ${JSON.stringify(wanted)}`); };
	for (const [name, search] of Object.entries({ "the menu": "", Exhibition: "?mode=live", "the derby": "?mode=derby", Practice: "?mode=slow" })) {
		const board = withBoard(edits, openPage(FOLDER, search));
		same(name, board.says(), NAME);
	}
	let room = openPage(FOLDER), board = withBoard(edits, room);
	playDay(room, 1);
	same("at its start", board.says(), `${NAME} LANTERNS 0 HERONS 0 Top of the 1st`);
	const { AWAY, HOME } = room.look("GameRules"), seen = { plays: 0, runs: 0, during: 0 };
	if (AWAY !== 0 || HOME !== 1) faults.push("the sides are other numbers");
	// To his first at-bat after a run, a tenth of a second at a time: the board is never ahead of the score over the count, nor behind it.
	const isScored = () => room.look("fullGame").state.game.runs.some(Boolean);
	for (let turn = 0; turn < 9 && !isScored(); turn++) {
		board.take();
		const box = room.find("full-game"), length = () => room.look("fullGame").state.log.length;
		for (let i = 0, at = length(); i < 6000 && room.find("body").dataset.playStep !== "up"; i++) {
			room.pass(100);
			if (runsOn(board) !== overTheCount(room)) { faults.push(`a play from above: the board has ${runsOn(board)}, over the count ${overTheCount(room)}`); break; }
			if (runsOn(board) !== room.look("fullGame").state.game.runs.join(" ")) seen.during++;
			if (length() !== at) { at = length(); seen.plays++; same(`after play ${at}`, board.says(), wantedBoard(room)); }
		}
		if (faults.length) return faults.slice(0, 3).join("; ");
		const drawn = board.take().draws;
		if (drawn) faults.push(`drawn ${drawn} times under the plays from above`);
		if (isScored()) break;
		toHisCard(room);
		boxMove(room, "step");
		if (!box.hidden) throw new Error("he is not at the plate");
		strikeOut(room);
		same("his at-bat is over", board.says(), wantedBoard(room).replace(/(Top|Bottom).*/, `Bottom of the ${ordinal(room.look("fullGame").state.log.at(-1).before.inning)}`));
		room.look("fullGameScreen").step();
		boxMove(room, "step", () => {});
	}
	if (!seen.plays || !seen.during) faults.push(`nothing was tried: ${JSON.stringify(seen)}`);
	// The page is loaded again between his at-bats, and then at the plate with a pitch behind him. There the score must be on the screen before any press.
	const again = (where) => {
		const before = board.says();
		room = room.refresh();
		board = withBoard(edits, room);
		same(`${where}, after a refresh`, board.says(), before);
	};
	again("between");
	toHisCard(room);
	boxMove(room, "step");
	strikeOut(room, 1);
	again("at bat");
	if (!room.find("full-game").hidden || !board.take().draws) faults.push("at bat, after a refresh: it is not drawn");
	for (let i = 0; i < 40 && room.look("fullGameScreen").name !== "final"; i++) {
		if (!room.find("full-game").hidden) { boxMove(room, "skip"); if (room.look("fullGame").up) { toHisCard(room); boxMove(room, "step"); } }
		else { const { game } = room; if (!game.result?.terminal) strikeOut(room, 3 - game.strikes); room.look("slowMode").step(); }
	}
	same("the final screen", board.says(), wantedBoard(room).replace(/(Top|Bottom).*/, "Final"));
	return faults.slice(0, 4).join("; ");
}, {
	"the runs of the game, not of the screen": [[BOARD, "fullGameScreen.board;", "fullGame.state.game;"]],
	"a made-up score": [[BOARD, "if (!fullGame.on) return null;", "if (!fullGame.on) return { rows: [['Away', '2'], ['Home', '3']], inning: '' };"]],
	"the last half at the end": [[BOARD, "fullGameScreen.name === 'final' ? 'Final' : ", ""]],
	"painted, not drawn": [[BOARD, "    if (!playsFromAbove.board) drawNow();\n", ""]],
	"a new park is not told": [[BOARD, "  parkScene.onChange(paint);\n", ""]],
});
await holds("C7 the board is painted anew only when it says something else, never from the windup to contact, once for all boards of a park, and never in a park without one", async (edits) => {
	const room = openPage(FOLDER, "?mode=slow"), board = withBoard(edits, room), { look, game } = room, update = () => look("updateUI")(), counts = {}, take = (name) => { counts[name] = board.take().paints; };
	take("a new park");
	for (let i = 0; i < 5; i++) update();
	take("nothing changed");
	look("fullGame").set(1);
	for (const phase of ["windup", "flight"]) { game.phase = phase; update(); take(phase); }
	game.phase = "play"; update(); update();
	take("after contact");
	const says = board.says(), signs = () => { let corners = 0; look("parkScene").on.object.traverse(({ material, geometry }) => { if (material?.map?.image?.width === 512) corners += geometry.attributes.position.count; }); return corners / 6; };
	board.put({ ...classic, name: "Two boards", left: "board 1, seats 3" });
	take("a park with two");
	counts["its boards"] = signs();
	board.put({ ...classic, name: "No board", right: "seats 4" });
	update();
	take("a park with none");
	counts["none there"] = signs();
	board.put(classic);
	counts["back to the first, its words"] = Number(board.says() === says && says.includes("LANTERNS 0"));
	return differences({ "a new park": 1, "nothing changed": 0, windup: 0, flight: 0, "after contact": 1, "a park with two": 1, "its boards": 2, "a park with none": 0, "none there": 0, "back to the first, its words": 1 }, counts);
}, {
	"painted at every call": [[BOARD, "!parkScene.on?.board(textNow())", "(parkScene.on?.board({ rows: [], inning: '' }), !parkScene.on?.board(textNow()))"]],
	"painted during the pitch": [[BOARD, "['windup', 'flight'].includes(game.phase) || ", ""]],
});
process.exitCode = failures.length ? 1 : 0;

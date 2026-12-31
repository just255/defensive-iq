// node my-player-check.mjs [folder]: My player in the menu: the plate, the frame its screen opens in, the steps it takes in the tab's history, each way
// an opening can fail or be given up, what Done does, what the page gives the screen, the menu under it, the Level row of Settings, and how his changes
// are saved meanwhile. It runs the page's own files (FILES) with stand-ins for the browser, its clock and history included, and for the frame's page. A
// row passes only when the real files hold and every wrong version of them is caught. folder: the copy to check, the one this file is in when left out.
// Exit 0 on PASS, 1 on any [FAIL].
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { VERSION_FILE, withVersion } from "./build-page.mjs";
import { readText } from "./read-text.mjs";
import { openPage } from "./stand-in-page.mjs";
import { anything, checker, runWith } from "./tl-blocks.mjs";
import { codeOf, rowsOf, withPage } from "./wrong-versions.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname;
const { check, failures } = checker();
const MENU = "page/main/menu.js", FIGURES = "page/main/player-figures.js", SCREEN = "page/main/player-screen.js", SAVED = "page/main/saved-player.js", SAVER = "page/main/look-saver.js",
	HOST = "page/main/player-host.js", UPDATE = "page/main/update-button.js", BOARD = "page/main/day-board.js", CARDS = "page/main/player-cards.js", SETTINGS = "page/main/settings.js",
	OPEN_PAGE = "page/main/open-page.js", PORTRAIT = "page/main/day-portrait.js", PLATE = "page/main/player-plate.js";
// Each list is in the page's own order.
const SAVE_FILES = ["page/main/save-change.js", SAVED, FIGURES];
// Swing Away also gets a chance to handle popstate. Its result is closed in these rooms.
const MENU_FILES = [MENU, SAVER, HOST, SCREEN, "page/main/swing-screen.js"];
const FILES = [...SAVE_FILES, ...MENU_FILES];
const CONTROLS = [...SAVE_FILES, UPDATE, BOARD, CARDS, ...MENU_FILES, SETTINGS];   // every control that takes a step
const RELOADS = [...FILES, OPEN_PAGE];
// The players' module needs three.js: run npm ci in player/ once.
const { BATS, CHOICES, DEFAULT_LOOK, PRESETS, SAVED_NUMBER, SAVE_KEY, SAVE_VERSION, SLIDERS, fromText, nameOf, numberOf, readSave, toText, withSize } = await import(pathToFileURL(join(FOLDER, "player/player.mjs")).href);
const { version } = withVersion(join(FOLDER, VERSION_FILE));
const TO_OTHER = { preset: PRESETS.find(({ value }) => value !== DEFAULT_LOOK.preset).value };   // a change of a look
const WORN = toText(DEFAULT_LOOK), OTHER = toText({ ...DEFAULT_LOOK, ...TO_OTHER, sizes: {} });
const LIMIT_MS = 20_000, OPENING = "Opening your player", FAILED = "Could not open your player. Check the connection and tap again.";
const NOTE = "This browser will not save your player.";

const holds = rowsOf(check), code = (files, edits) => codeOf(FOLDER, files, edits);
const settle = () => new Promise((done) => setImmediate(done));

function attributes() {
	const values = new Map();
	return { setAttribute: (key, value) => values.set(key, value), removeAttribute: (key) => values.delete(key), getAttribute: (key) => values.get(key),
		hasAttribute: (key) => values.has(key), toggleAttribute: (key, on) => on ? values.set(key, "") : values.delete(key) };
}

// The page at its menu, with the man dressed as at its opening, on a device that keeps `kept`. `blocked`: "access" throws where localStorage is
// named, "write" only where it is written; `room.refuse` refuses to write from then on. `steps` and `at`: the tab's history as the page finds it. Its
// back() and go() answer later, at `room.deliver()`, as a browser's do. Every element is made when it is asked for.
function openRoom(edits, { kept = {}, blocked, steps = [null], at = steps.length - 1, search = "", files = FILES, splashDue = false } = {}) {
	const elements = {}, frames = [], attached = new Set(), timers = new Map(), errors = [], warnings = [], made = [], cards = [], log = [], visited = [];
	const heard = new Set(), queued = [], tab = { steps: structuredClone(steps), at, left: false };
	let now = 0, pictures = 0, focused = null, timed = 0, asks = 0, splashes = 0, refusing = blocked === "write";
	const store = { getItem: (key) => kept[key] ?? null, setItem(key, text) { if (refusing) throw new Error("no room"); log.push("write"); kept[key] = text; } };
	const listening = { addEventListener(type, call, options) { heard.add({ type, call, once: !!options?.once }); }, removeEventListener(type, call) { for (const one of heard) if (one.type === type && one.call === call) heard.delete(one); } };
	const fire = (type, event = {}) => {
		for (const one of [...heard]) {
			if (one.type !== type || !heard.has(one)) continue;
			if (one.once) heard.delete(one);
			one.call({ type, ...event });
		}
	};
	const history = { get state() { return tab.steps[tab.at]; },
		pushState(state) { tab.steps.splice(tab.at + 1, Infinity, structuredClone(state)); tab.at += 1; },
		replaceState(state) { tab.steps[tab.at] = structuredClone(state); },
		back() { queued.push(-1); }, go(by) { queued.push(by); }, forward() { queued.push(1); } };
	const after = (call, ms, every) => { timers.set(++timed, { call, at: now + ms, every }); return timed; }, stopped = (id) => { timers.delete(id); };
	const element = (id) => {
		const inside = {}, handlers = {}, around = {};
		return { id, dataset: {}, textContent: "", innerHTML: "", value: "", inert: false, hidden: false, open: false, disabled: false,
			style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
			get parentElement() { return around.parent ??= element(); },
			querySelector: (selector) => inside[selector] ??= element(selector), querySelectorAll: () => [],
			addEventListener(type, call) { (handlers[type] ??= []).push(call); },
			fire(type, event = {}) { for (const call of handlers[type] ?? []) call({ type, target: this, preventDefault() {}, ...event }); },
			append() {}, focus() { focused = id; }, blur() {}, remove() {}, contains: () => false, ...attributes(),
			getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }),
			showModal() { this.open = true; }, close() { this.open = false; } };
	};
	const $ = (id) => elements[id] ??= element(id), figure = () => ({ group: { traverse() {} }, remove() {}, finishPaint() {} });
	$("swing-end").hidden = true;
	const signs = { group: Object.assign(element("days-sign"), { dataset: { group: "days" } }), back: element("back-sign"), mode: Object.assign(element("season-sign"), { dataset: { mode: "season" } }) };
	const lists = { ".menu [data-group]": [signs.group], ".menu [data-back]": [signs.back], ".menu [data-mode]": [signs.mode], ".menu .modes": [$("main-modes"), $("days-modes")] };
	// A full game with day 1 not finished; `fails` makes a day not start.
	const fullGame = { fails: false, on: false, day: undefined, problem: "", unfinished: { day: 1, game: { inning: 1, runs: [0, 0] }, log: [] }, finished: {},
		set: () => !fullGame.fails, pitcher: () => ({ name: "", type: "" }), goesOn: () => true, drop: () => true };
	const address = new URL(`https://count.example/${search}`);
	const given = {
		undefined, Array, Date, Error, Intl, JSON, Math, Number, Object, Promise, Set, String, Uint32Array, URL, URLSearchParams, crypto, BATS, CHOICES, DEFAULT_LOOK, SAVED_NUMBER, SAVE_KEY, SAVE_VERSION, SLIDERS, fromText, nameOf, numberOf, readSave, toText, withSize,
		get localStorage() { if (blocked === "access") throw new Error("blocked"); return store; }, deviceStore: { getItem: () => null, setItem() {} },
		...listening, PI: Math.PI, sin: Math.sin, VERSION: version, $, query: address.searchParams, history, wall: 100, mode: "season", fullGame,
		location: { href: address.href, protocol: "https:", replace: (to) => visited.push(String(to)) }, RELEASES: [{ build: 1, date: "2026-01-01", title: "First", lines: [["New", "Words"]] }],
		splash: { open: false, show() { splashes += 1; } }, showsSplash: () => splashDue, settings: { open: false, onHistory: () => false }, whatsNew: { onHistory: () => false }, playerCards: { open: false },
		dayBoard: { follow() {}, dressed: (name, number) => cards.push(`${name} ${number ?? "-"}`) }, playerPlate: { ask() { asks += 1; } },
		stepOut: { open: false, onHistory: () => false, show() {} }, derbyMode: { board: { open: false } },
		performance: { now: () => now }, matchMedia: () => ({ matches: true, addEventListener() {} }),
		console: { error: (...words) => errors.push(words), warn: (words) => warnings.push(words) }, renderer: new Proxy({ render() { pictures += 1; } }, { get: (target, name) => target[name] ?? (() => {}) }),
		setTimeout: (call, ms) => after(call, ms), clearTimeout: stopped, setInterval: (call, ms) => after(call, ms, ms), clearInterval: stopped,
		document: { ...listening, body: Object.assign(element("body"), { append: (frame) => attached.add(frame) }),
			querySelector: (selector) => selector === "dialog[open]" ? Object.values(elements).find(({ open }) => open) ?? null : $(selector),
			querySelectorAll: (selector) => lists[selector] ?? [],
			createElement() { const frame = { ...element("frame"), remove() { log.push("close"); attached.delete(frame); } }; frames.push(frame); return frame; } },
		game: { phase: "ready", pitch: null }, runners: [{ add() {} }], hitter: { drawn: null, wear(next) { this.drawn = next; } }, atPlate: (look) => look, onBases: (look) => look,
		makeSwingFigure({ look }) { if (made.fails) throw new Error("no figure"); made.push(toText(look)); log.push("dress"); return figure(); }, makeRunnerFigure: figure,
	};
	const page = runWith(`${code(files, edits)}\nreturn { menu, menuCamera, coverMenu, showMenu, dressPlayer, savedPlayers, wearSaved, playerScreen, playerCards, dressed: () => dressed };`, given);
	if (!files.includes(OPEN_PAGE)) page.dressPlayer();
	made.length = cards.length = log.length = 0;
	// The steps the tab has been asked to go to, each with its popstate.
	const deliver = async () => {
		while (queued.length) {
			const to = tab.at + queued.shift();
			if (to < 0 || to >= tab.steps.length) { tab.left = true; continue; }
			tab.at = to;
			fire("popstate", { state: tab.steps[to] });
			await settle();
		}
	};
	return { ...page, $, signs, frames, attached, errors, warnings, made, cards, log, visited, tab, history, fullGame, deliver,
		fire,
		set refuse(on) { refusing = on; },
		// The phone's Back, and Forward.
		async back() { history.back(); await deliver(); },
		async forward() { history.forward(); await deliver(); },
		// The popstate of the step he is on, once more.
		async pop() { fire("popstate", { state: history.state }); await settle(); },
		// The tab's steps up to the one he is on.
		get steps() { return JSON.stringify(tab.steps.slice(0, tab.at + 1)); },
		get queued() { return queued.length; }, get asks() { return asks; }, get splashes() { return splashes; },
		get pictures() { return pictures; }, get focused() { return focused; }, get words() { return $("my-player-words").textContent; },
		get group() { return ["main", "days"].filter((name) => !$(`${name}-modes`).hidden).join(); },
		async tap() { $("my-player").onclick(); await settle(); },
		// The last frame made has loaded `contentWindow`.
		async load(contentWindow) { const frame = frames.at(-1); Object.defineProperty(frame, "contentWindow", { configurable: true, get: contentWindow }); frame.onload(); await settle(); },
		async pass(ms) {
			now += ms;
			for (const [id, one] of [...timers]) if (one.at <= now) { if (one.every) one.at = now + one.every; else timers.delete(id); one.call(); }
			await settle();
		} };
}
// A screen in the frame. It gives `look`, first the one it was started with, or throws when it `fails`. `opens` is what its start() gives. `boxes` are
// the boxes it was told to show, `notes` the "will not save" words it was given.
function screenOf({ opens = () => Promise.resolve() } = {}) {
	const screen = { starts: 0, left: 0, boxes: [], notes: [], playerScreen: { text() { if (screen.fails) throw new Error("no text"); return screen.look; },
		start(host) { screen.starts += 1; Object.assign(screen, { host, look: host.look }); return opens(); }, leave() { screen.left += 1; },
		showBox(box) { screen.boxes.push(box); }, notSaved(words) { screen.notes.push(words); } } };
	screen.window = () => ({ playerScreen: screen.playerScreen });
	return screen;
}
const saveOf = (changes) => JSON.stringify({ version: 1, active: "a", players: [{ id: "a", name: "Test", number: 7, bats: "R", look: OTHER, ...changes }] });
// A room with the screen open in it.
const opened = async (edits, options) => {
	const room = openRoom(edits, options), screen = screenOf();
	await room.tap();
	await room.load(screen.window);
	return { room, screen };
};
// Done on the screen: the page does the rest in the popstate.
const done = async (room, screen) => { screen.host.back(); await room.deliver(); };
const isShown = ({ menu, $, frames, attached, focused }) => menu.covered && $("menu").inert && attached.has(frames.at(-1)) && "ready" in frames.at(-1).dataset && focused === "frame";
const isUsable = ({ menu, $ }) => !menu.covered && !$("menu").inert;

// ---- H1: the step of the screen ----
await holds("H1 the tap pushes one step; Done, tapped twice too, and Back write, dress and close, in that order, and land on the page he came from",
	Object.fromEntries(["Done", "Back"].map((how) => [how, JSON.stringify({ before: '[null,{"group":"days"},{"group":"days","player":true}]', asked: 1, order: "write,dress,close", steps: '[null,{"group":"days"}]',
		left: false, group: "days", focus: "my-player", asks: 1, frames: 0, usable: true })])), async (edits) => {
		const got = {};
		for (const how of ["Done", "Back"]) {
			const room = openRoom(edits, { kept: { [SAVE_KEY]: saveOf({}) } }), screen = screenOf();
			room.signs.group.onclick();
			await room.tap();
			await room.load(screen.window);
			const before = room.steps, asks = room.asks;
			screen.look = WORN;
			room.log.length = 0;
			if (how === "Done") { screen.host.back(); screen.host.back(); } else room.history.back();
			const asked = room.queued;
			await room.deliver();
			got[how] = JSON.stringify({ before, asked, order: room.log.join(), steps: room.steps, left: room.tab.left, group: room.group, focus: room.focused, asks: room.asks - asks, frames: room.attached.size, usable: isUsable(room) });
		}
		return got;
	}, {
		"Done closes before it writes": [[SCREEN, "    const opening = current;\n    let note", "    const opening = current;\n    opening.frame.remove();\n    let note"]],
		"it lands on the first page": [[SCREEN, "      showGroup(state?.group);\n      playerPlate.ask();", "      showGroup();\n      playerPlate.ask();"]],
		"two steps back for two taps on Done": [[SCREEN, "    if (stepping) return;\n    stepping = true;", "    stepping = true;"]],
		"no step at the tap": [[SCREEN, "    history.pushState({ ...history.state, player: true }, '');\n", ""]],
		"the menu page is forgotten": [[SCREEN, "{ ...history.state, player: true }", "{ player: true }"]],
	});

// ---- H2: the steps of the boxes ----
await holds("H2 a box takes one step, a second box takes its place; Back closes the box only, the next Back the screen",
	{ opened: '[null,{"player":true},{"player":true,"box":"more"}]', "after Back": '[null,{"player":true}]', told: "[null]", shown: true, "after two": "[null]", frames: 0 }, async (edits) => {
		const { room, screen } = await opened(edits);
		screen.host.step("name");
		screen.host.step("more");
		const got = { opened: room.steps };
		await room.back();
		Object.assign(got, { "after Back": room.steps, told: JSON.stringify(screen.boxes), shown: isShown(room) });
		await room.back();
		return { ...got, "after two": room.steps, frames: room.attached.size };
	}, {
		"two steps for two boxes": [[SCREEN, "history.state?.box ? 'replaceState' : 'pushState'", "'pushState'"]],
		"Back closes the screen": [[SCREEN, "current.screen.showBox(null);", "finish();"]],
		"the box is not told": [[SCREEN, "current.screen.showBox(null);", ""]],
		"a box without a step": [[SCREEN, "    history[history.state?.box ? 'replaceState' : 'pushState']({ ...history.state, box }, '');\n", ""]],
	});

// ---- H3: given up while it loads ----
const dayButton = (data) => ({ target: { closest: () => ({ dataset: data }) } });
// What each control does while the screen loads, and the steps the tab then has.
const GIVEN_UP = {
	"Back": { act: (room) => room.history.back(), steps: "[null]" },
	"the gear": { act: (room) => room.$("open-settings").onclick(), steps: '[null,{"settings":true}]' },
	"a mode sign": { act: (room) => room.signs.mode.onclick(), steps: '[null,{"mode":"season"}]' },
	"a day that does not start": { act: (room) => { room.fullGame.fails = true; room.signs.mode.onclick(); }, steps: "[null]", early: true },   // the frame loads before the step back has come
	"a group sign": { act: (room) => room.signs.group.onclick(), steps: '[null,{"group":"days"}]', group: "days" },
	"the group's Back sign": { first: (room) => room.signs.group.onclick(), act: (room) => room.signs.back.onclick(), steps: "[null]" },
	"the Stats card": { first: (room) => room.signs.group.onclick(), act: (room) => room.playerCards.openDay({ board: room.$("day-detail"), face: {}, total: {}, day: 1, line: {} }), steps: '[null,{"group":"days"},{"group":"days","card":true}]', group: "days" },
	"the question about an unfinished day": { first: (room) => room.signs.group.onclick(), act: (room) => { room.$("day-tabs").fire("click", dayButton({ day: "2" })); room.$("day-detail").fire("click", dayButton({ do: "play" })); },
		steps: '[null,{"group":"days"},{"group":"days","asking":2}]', group: "days" },
	// It takes the opening's step back, as it does a group's, and then opens the new version.
	"Update": { act: (room) => room.$("update").onclick({ detail: 0 }), steps: "[null]", visited: 1 },
};
const givenUp = (control) => JSON.stringify({ steps: control.steps, started: 0, frames: 0, words: "", usable: true, group: control.group ?? "main", errors: 0, left: false, visited: control.visited ?? 0 });
await holds("H3 while it loads, Back, the gear, a sign, the card, the question and Update drop the opening: nothing opens later, no step is left over",
	Object.fromEntries(Object.entries(GIVEN_UP).map(([name, control]) => [name, givenUp(control)])), async (edits) => {
		const got = {};
		for (const [name, { first, act, early }] of Object.entries(GIVEN_UP)) {
			const room = openRoom(edits, { files: CONTROLS }), screen = screenOf();
			first?.(room);
			await room.tap();
			act(room);
			if (early) await room.load(screen.window);
			await room.deliver();
			if (!early) await room.load(screen.window);
			await room.pass(LIMIT_MS);
			got[name] = JSON.stringify({ steps: room.steps, started: screen.starts, frames: room.attached.size, words: room.words, usable: isUsable(room), group: room.group, errors: room.errors.length, left: room.tab.left, visited: room.visited.length });
		}
		return got;
	}, {
		"the load goes on after a menu button": [[MENU, "  playerScreen.cancel();\n  if (!playerScreen.stepping)", "  if (!playerScreen.stepping)"]],
		"the load goes on after Back": [[SCREEN, "    if (current) {\n      cancel();\n", "    if (current) {\n"]],
		"a step is left over": [[MENU, "  replace ||= playerScreen.loading;\n", ""]],
		"the step carries the screen": [[MENU, "const { player, box, ...kept } = state;", "const kept = state;"]],
		"the Back sign takes one step": [[MENU, "  playerScreen.back(2);\n", "  history.back();\n"]],
		"the card pushes its own step": [[CARDS, "if (shown.board) menuStep({ ...history.state, card: true });", "if (shown.board) history.pushState({ ...history.state, card: true }, '');"]],
		"the question pushes its own step": [[BOARD, "menuStep({ ...history.state, asking: day });", "history.pushState({ ...history.state, asking: day }, '');"]],
		"the gear pushes its own step": [[SETTINGS, "menuStep({ ...history.state, settings: true });", "history.pushState({ ...history.state, settings: true }, '');"]],
		"Update leaves the step": [[UPDATE, " && !history.state?.player) return open();", ") return open();"]],
		"a day that does not start leaves it opening": [[MENU, "  playerScreen.cancel();\n  if (asking && opening)", "  if (asking && opening)"]],
	});
await holds("H3 a sign while a step back of the screen is under way pushes nothing; the game takes its step when that one has come", { asked: 1, steps: '[null,{"mode":"season"}]', frames: 0 }, async (edits) => {
	const room = openRoom(edits);
	await room.tap();
	await room.load(() => ({}));
	room.signs.mode.onclick();
	const asked = room.queued;
	await room.deliver();
	return { asked, steps: room.steps, frames: room.attached.size };
}, {
	"the game takes no step": [[SCREEN, "    if (own && !menu.open) keepGame();\n", ""]],
	"the sign pushes all the same": [[MENU, "if (!playerScreen.stepping) history[", "history["]],
});

// ---- H4 and N2: the screen cannot load ----
const HANGS = () => new Promise(() => {});
const FAILURES = {
	"no playerScreen": (room) => room.load(() => ({})),
	"asking for it throws": (room) => room.load(() => { throw new Error("another origin"); }),
	"start() rejects": (room, screen) => room.load(screen.window),
	"it never loads": (room) => room.pass(LIMIT_MS),
	"start() never answers": async (room, screen) => { await room.load(screen.window); await room.pass(LIMIT_MS); },
};
const OPENS_OF = { "start() rejects": () => Promise.reject(new Error("no picture")), "start() never answers": HANGS };
const CLOSED = "    opening.frame.remove();\n", TO_WORDS = "words.textContent = 'Could", DROP = "    current = null;\n    opening.drop();";
for (const [how, fail] of Object.entries(FAILURES)) {
	const screened = how in OPENS_OF;
	await holds(`H4 N2 the screen cannot open, ${how}: the menu says so and works, its step is taken back, and the next tap opens it`,
		{ before: OPENING, words: FAILED, usable: true, frames: 0, errors: 1, left: screened ? 1 : 0, steps: "[null]", "plate asked": 0, "words of the next tap": OPENING, "then it is open": true, "and the words": "" }, async (edits) => {
			const room = openRoom(edits), screen = screenOf({ opens: OPENS_OF[how] }), got = {};
			await room.tap();
			got.before = room.words;
			await fail(room, screen);
			await room.deliver();
			Object.assign(got, { words: room.words, usable: isUsable(room), frames: room.attached.size, errors: room.errors.length, left: screen.left, steps: room.steps, "plate asked": room.asks });
			await room.tap();
			got["words of the next tap"] = room.words;
			if (room.frames.length === 2) await room.load(screenOf().window);
			return { ...got, "then it is open": isShown(room), "and the words": room.words };
		}, {
			"the words stay away": [[SCREEN, TO_WORDS, "if (false) words.textContent = 'Could"]],
			"the frame stays": [[SCREEN, CLOSED, ""]],
			"the next tap does nothing": [[SCREEN, DROP, "    opening.drop();"]],
			"the step stays": [[SCREEN, "      back();\n    } finally", "    } finally"]],
			"its step back redraws the menu": [[SCREEN, "    return own;\n", "    return false;\n"]],
			...how.includes("never") && { "no limit": [[SCREEN, "OPEN_LIMIT_MS = 20_000", "OPEN_LIMIT_MS = 21_000"]] },
			...screened && { "the screen is not left": [[SCREEN, "opening.screen?.leave();", ""]] },
		});
}
await holds("what a dropped opening still answers is not heard", { "started late": 0, dressed: 0, "left once": 1, usable: true, words: FAILED, asked: 0, steps: "[null]" }, async (edits) => {
	const late = openRoom(edits), unseen = screenOf(), room = openRoom(edits), screen = screenOf({ opens: HANGS });
	await late.tap();
	await late.pass(LIMIT_MS);
	await late.load(unseen.window);
	await room.tap();
	await room.load(screen.window);
	await room.pass(LIMIT_MS);
	await room.deliver();
	screen.look = OTHER;
	screen.host.back();
	screen.host.step("name");
	return { "started late": unseen.starts, dressed: room.made.length, "left once": screen.left, usable: isUsable(room), words: room.words, asked: room.queued, steps: room.steps };
}, {
	"a late page is started": [[SCREEN, "    if (opening !== current) return;\n    const screen", "    const screen"]],
	"a late Done counts": [[SCREEN, "const heard = run => asked => { if (opening === current) run(asked); };", "const heard = run => asked => { run(asked); };"]],
});

// ---- The tap ----
await holds("no frame and no address before the tap; then one frame, with this page's version in its address, however often he taps",
	{ before: 0, named: false, frames: 1, attached: 1, src: `player/screen.html?v=${version}`, title: "My player", look: WORN, "hidden while it opens": true, "then open": true, words: "", steps: '[null,{"player":true}]' }, async (edits) => {
		const room = openRoom(edits), screen = screenOf(), before = room.frames.length;
		await room.tap();
		await room.tap();
		const frame = room.frames.at(-1), hidden = !("ready" in frame.dataset) && isUsable(room);
		await room.load(screen.window);
		return { before, named: readText(join(FOLDER, "page/page.html")).includes("screen.html"), frames: room.frames.length, attached: room.attached.size, src: frame.src, title: frame.title, look: screen.host?.look,
			"hidden while it opens": hidden, "then open": isShown(room), words: room.words, steps: room.steps };
	}, {
		"a frame for each tap": [[SCREEN, "    if (current || waiting) return;\n", "    if (waiting) return;\n"]],
		"no version": [[SCREEN, "?v=${VERSION}", ""]],
		"a frame before the tap": [[SCREEN, "  let current = null;\n", "  let current = null;\n  document.createElement('iframe');\n"]],
		"shown at once": [[SCREEN, "    current = opening;\n", "    current = opening;\n    frame.dataset.ready = '';\n"]],
		"the words stay": [[SCREEN, "      words.textContent = '';\n      coverMenu(true);", "      coverMenu(true);"]],
	});

// ---- H5: the page loaded again ----
const AT_SCREEN = [null, { player: true }], AT_BOX = [null, { player: true }, { player: true, box: "name" }];
const reload = async (edits, steps, options) => {
	const room = openRoom(edits, { files: RELOADS, steps, ...options }), screen = screenOf();
	await room.deliver();
	if (room.attached.size) await room.load(screen.window);
	return { room, screen, seen: JSON.stringify({ steps: room.steps, frames: room.frames.length, shown: !!screen.starts && isShown(room), warned: room.warnings.length, splashes: room.splashes, left: room.tab.left }) };
};
const RELOADED = (frames, steps, warned = 0, splashes = 0) => JSON.stringify({ steps, frames, shown: !!frames, warned, splashes, left: false });
await holds("H5 a reload with the screen open opens it again with no box, from a box by one step back; with the splash due it stays closed and the steps are taken back",
	{ screen: RELOADED(1, '[null,{"player":true}]'), box: RELOADED(1, '[null,{"player":true}]', 1), "a mode in the address": true,
		"splash over the screen": RELOADED(0, "[null]", 0, 1), "splash over a box": RELOADED(0, "[null]", 0, 1) }, async (edits) => ({
		screen: (await reload(edits, AT_SCREEN)).seen,
		box: (await reload(edits, AT_BOX)).seen,
		"a mode in the address": (await reload(edits, AT_SCREEN, { search: "?mode=season" })).room.menu.open,
		"splash over the screen": (await reload(edits, AT_SCREEN, { splashDue: true })).seen,
		"splash over a box": (await reload(edits, AT_BOX, { splashDue: true })).seen,
	}), {
		"not opened again": [[OPEN_PAGE, "  if(history.state?.player) playerScreen.onHistory(history.state);\n", ""]],
		"the box's step opens a box with no content": [[SCREEN, "else if (state.box) refuse(state.box);", ""]],
		"the box is not counted": [[OPEN_PAGE, "['settings','news','player','box']", "['settings','news','player']"]],
		"the screen's step is not counted": [[OPEN_PAGE, "['settings','news','player','box']", "['settings','news','box']"]],
		"the menu forgets the screen": [[MENU, " || !!history.state?.player", ""]],
	});

// ---- H6: a tap while a step back is under way ----
// The logo, from a game: its step back has not come when the plate is tapped. `then` is what happens before it does.
const afterLogo = async (edits, then) => {
	const room = openRoom(edits, { steps: [null, { mode: "season" }] });
	room.$("to-menu").onclick();
	await room.tap();
	await room.tap();
	const before = `${room.frames.length} ${room.steps}`;
	then?.(room);
	await room.deliver();
	return { room, seen: JSON.stringify({ before, frames: room.frames.length, attached: room.attached.size, steps: room.steps }) };
};
const WAITED = (frames, steps) => JSON.stringify({ before: '0 [null,{"mode":"season"}]', frames, attached: frames, steps });
await holds("H6 a tap while the logo's step is under way, or one of the screen's own, opens after it, once; not at all if a game or another screen opened meanwhile",
	{ opens: WAITED(1, '[null,{"player":true}]'), "a game": WAITED(0, '[null,{"mode":"season"}]'), "another screen": WAITED(0, "[null]"), "after a failure": '1 then 2 1 [null,{"player":true}]' }, async (edits) => {
		const got = {
			opens: (await afterLogo(edits)).seen,
			"a game": (await afterLogo(edits, (room) => room.signs.mode.onclick())).seen,
			"another screen": (await afterLogo(edits, (room) => { room.$("whats-new").open = true; })).seen,
		};
		const room = openRoom(edits);
		await room.tap();
		await room.load(() => ({}));
		await room.tap();
		const waits = room.frames.length;
		await room.deliver();
		return { ...got, "after a failure": `${waits} then ${room.frames.length} ${room.attached.size} ${room.steps}` };
	}, {
		"it does not wait for the logo": [[SCREEN, "if (returning || stepping) return openAfterStep();", "if (stepping) return openAfterStep();"]],
		"it does not wait for its own step": [[SCREEN, "if (returning || stepping) return openAfterStep();", "if (returning) return openAfterStep();"]],
		"it opens over the game": [[SCREEN, "if (menu.open && !document.querySelector('dialog[open]')) open();", "if (!document.querySelector('dialog[open]')) open();"]],
		"it opens over another screen": [[SCREEN, "if (menu.open && !document.querySelector('dialog[open]')) open();", "if (menu.open) open();"]],
		"the tap is lost": [[SCREEN, "    waiting = true;\n", ""]],
	});

// ---- H7: Forward, and the screen's step while it loads ----
await holds("H7 Forward opens the screen again without a new step; its step while it loads changes nothing, and a box's step is one step back",
	{ forward: '2 1 [null,{"player":true}]', "while loading": '1 1 [null,{"player":true}]', "a box while loading": '1 1 [null,{"player":true}] 1' }, async (edits) => {
		const { room, screen } = await opened(edits);
		await done(room, screen);
		await room.forward();
		const got = { forward: `${room.frames.length} ${room.attached.size} ${room.steps}` }, loading = openRoom(edits);
		await loading.tap();
		await loading.pop();
		got["while loading"] = `${loading.frames.length} ${loading.attached.size} ${loading.steps}`;
		loading.history.pushState({ player: true, box: "name" });
		await loading.pop();
		await loading.deliver();
		got["a box while loading"] = `${loading.frames.length} ${loading.attached.size} ${loading.steps} ${loading.warnings.length}`;
		return got;
	}, {
		"a new step": [[SCREEN, "        load();", "        open();"]],
		"a second frame": [[SCREEN, "      else if (!current) {", "      else {"]],
		"Forward opens nothing": [[SCREEN, "        load();\n", ""]],
		"a box's step stays": [[SCREEN, "else if (state.box) refuse(state.box);", ""]],
	});

// ---- H8: a box that is not open ----
await holds("H8 Forward to a step naming a box that is not open: one step back and a warning, and no box",
	{ steps: '[null,{"player":true}]', warned: 1, told: "[null,null]", shown: true }, async (edits) => {
		const { room, screen } = await opened(edits);
		screen.host.step("name");
		await room.back();
		await room.forward();
		return { steps: room.steps, warned: room.warnings.length, told: JSON.stringify(screen.boxes), shown: isShown(room) };
	}, {
		"an empty box": [[SCREEN, "} else if (state.box !== current.box) refuse(state.box);", "}"]],
		"the closed box is still taken for open": [[SCREEN, "          current.box = null;\n", ""]],
		"no warning": [[SCREEN, "    console.warn(`The player screen has no box", "    void (`The player screen has no box"]],
	});

// ---- Done ----
async function doneWith(edits, change) {
	const { room, screen } = await opened(edits), { pictures } = room;
	Object.assign(screen, change);
	await done(room, screen);
	return { dressed: room.made.join("\n\n"), left: screen.left, frames: room.attached.size, usable: isUsable(room), pictures: room.pictures - pictures, focus: room.focused, errors: room.errors.length, words: room.words };
}
const AFTER = { left: 1, frames: 0, usable: true, pictures: 1, focus: "my-player", errors: 0, words: "" };
const STAYS = { "still covered": [[SCREEN, "      coverMenu(false);\n", ""]], "no focus": [[SCREEN, "      button.focus();\n", ""]], "the frame stays": [[SCREEN, CLOSED, ""]], "not left": [[SCREEN, "opening.screen?.leave();", ""]] };
await holds("Done with a changed look: he is dressed in it once, and the menu is back", { ...AFTER, dressed: OTHER }, (edits) => doneWith(edits, { look: OTHER }),
	{ ...STAYS, "not dressed": [[SCREEN, "wearSaved();", ""]], "dressed twice": [[SCREEN, "wearSaved();", "wearSaved(); dressPlayer(dressed);"]] });
await holds("Done with the same look: nobody is dressed, and the menu is back", { ...AFTER, dressed: "" }, (edits) => doneWith(edits, {}),
	{ ...STAYS, "dressed all the same": [[FIGURES, "  if (toText(look) !== toText(dressed.look)) return", "  return"]] });
await holds("Done when the look cannot be had: he keeps what he wears, the menu is back and says it is not saved, and the console has the error", { ...AFTER, dressed: "", errors: 1, words: NOTE }, (edits) => doneWith(edits, { fails: true }),
	{ ...STAYS, "the error is swallowed": [[SCREEN, "      console.error('The player keeps what he wore', error);\n", ""]], "nothing is said of the save": [[SCREEN, "note = NOT_SAVED; ", ""]] });

// ---- W1a: what the page gives the screen ----
await holds("W1a the screen gets his name and number as text, Rookie and 1 before his first save, and change() answers them as they stand",
	{ "no save": "Rookie/1", "blocked storage": "Rookie/1", "a bad save": "Rookie/1", "his save": "Test/7", "no number": "Test/", emptied: "Test/", "an empty name": "Test/", "a new name": "Ace/",
		"first change": "Rookie/", "refused write": "Ace/1", "opened again": "Ace/1" }, async (edits) => {
		const told = ({ name, number }) => `${name}/${number}`;
		const named = async (options) => told((await opened(edits, options)).screen.host);
		const got = { "no save": await named(), "blocked storage": await named({ blocked: "access" }), "a bad save": await named({ kept: { [SAVE_KEY]: "{" } }),
			"his save": await named({ kept: { [SAVE_KEY]: saveOf({}) } }), "no number": await named({ kept: { [SAVE_KEY]: saveOf({ number: null }) } }) };
		const his = (await opened(edits, { kept: { [SAVE_KEY]: saveOf({}) } })).screen.host;
		got.emptied = told(his.change({ number: "" }));
		got["an empty name"] = told(his.change({ name: "" }));
		got["a new name"] = told(his.change({ name: "Ace" }));
		got["first change"] = told((await opened(edits)).screen.host.change({ number: "" }));
		const { room, screen } = await opened(edits, { blocked: "write" });
		got["refused write"] = told(screen.host.change({ name: "Ace" }));
		await done(room, screen);
		const second = screenOf();
		await room.tap();
		await room.load(second.window);
		got["opened again"] = told(second.host);
		return got;
	}, {
		"a new player has no name": [[HOST, "if (!hasPlayer(player))", "if (false)"]],
		"an empty number becomes 1": [[HOST, "number: player.number ?? ''", "number: player.number || String(NEW_NUMBER)"]],
		"change() answers what was typed": [[HOST, "    return named();\n  }\n  return", "    return typed;\n  }\n  return"]],
		"what waits counts as new": [[SAVED, " || from === 'memory'", ""]],
	});

// ---- W2a: the "will not save" words on the screen ----
await holds("W2a a save that is refused while the screen is open says so there, the next good one takes the words away, and a refusal is said at the next opening",
	{ "at opening": '[""]', "a look refused": NOTE, "then saved": "", "a name refused": NOTE, "at the next opening": NOTE, "in the menu": NOTE }, async (edits) => {
		const { room, screen } = await opened(edits, { kept: { [SAVE_KEY]: saveOf({ look: WORN }) } }), got = { "at opening": JSON.stringify(screen.notes) };
		const change = async (look, refused) => {
			room.refuse = refused;
			screen.look = look;
			await room.pass(1000);
			return screen.notes.at(-1);
		};
		got["a look refused"] = await change(OTHER, true);
		got["then saved"] = await change(WORN, false);
		room.refuse = true;
		screen.host.change({ name: "Ace" });
		got["a name refused"] = screen.notes.at(-1);
		await done(room, screen);
		got["in the menu"] = room.words;
		const second = screenOf();
		await room.tap();
		await room.load(second.window);
		got["at the next opening"] = second.notes[0];
		return got;
	}, {
		"words only after Done": [[SCREEN, "saveWhileOpen(opening.screen.text, opening.tell)", "saveWhileOpen(opening.screen.text)"]],
		"the saver does not tell": [[SAVER, "    saved();\n", ""]],
		"a name change says nothing": [[HOST, "    tell();\n    return named();", "    return named();"]],
		"nothing is said at opening": [[SCREEN, "      opening.tell();   //", "      //"]],
	});

// ---- U2: the menu while it is covered ----
await holds("U2 a covered menu draws nothing, and uncovering draws one picture", { covered: 0, inert: true, uncovered: 1, "inert after": false, "and it draws again": 2 }, (edits) => {
	const room = openRoom(edits), { menuCamera, coverMenu, $ } = room, before = room.pictures, drawn = () => room.pictures - before, got = {};
	coverMenu(true);
	menuCamera(100);
	Object.assign(got, { covered: drawn(), inert: $("menu").inert });
	coverMenu(false);
	Object.assign(got, { uncovered: drawn(), "inert after": $("menu").inert });
	menuCamera(200);
	return { ...got, "and it draws again": drawn() };
}, {
	"it draws under the screen": [[MENU, "  if (menu.covered) return;\n", ""]],
	"no picture on uncovering": [[MENU, "  if (!covered) menuCamera(performance.now());\n", ""]],
	"it takes presses": [[MENU, "  $('menu').inert = covered;\n", ""]],
});

// ---- P1: the plate ----
await holds("P1 the plate names him at once and again when his screen closes, even after a refused write",
	{ new: "Create player//Create player/plus", saved: "A<B/No. 24/My player: A<B, No. 24", name: "Test//My player: Test", number: "My Player/No. 7/My player: My Player, No. 7",
		neither: "My Player//My player: My Player", first: "Rookie/No. 1/My player: Rookie, No. 1", changed: "Test/No. 88/My player: Test, No. 88" }, async (edits) => {
		const files = [...FILES, PLATE];
		const words = (room) => {
			const plate = room.$("my-player");
			return [plate.querySelector(".nm").textContent, plate.querySelector(".no").textContent, plate.getAttribute("aria-label")].join("/") + (plate.hasAttribute("data-create") ? "/plus" : "");
		};
		const saved = (fields) => words(openRoom(edits, { files, kept: { [SAVE_KEY]: saveOf(fields) } }));
		const got = { new: words(openRoom(edits, { files })), saved: saved({ name: "A<B", number: 24 }), name: saved({ number: null }), number: saved({ name: "" }), neither: saved({ name: "", number: null }) };
		const { room, screen } = await opened(edits, { files });
		screen.look = OTHER;
		await done(room, screen);
		got.first = words(room);
		const refused = await opened(edits, { files, blocked: "write" });
		refused.screen.host.change({ name: "Test", number: "88" });
		await done(refused.room, refused.screen);
		got.changed = words(refused.room);
		return got;
	}, {
		"the plate is not asked": [[SCREEN, "      playerPlate.ask();\n      button.focus();", "      button.focus();"]],
	});
// The real picture of the day board and the real plate. A picture waits until the row lets it come, or makes it fail.
async function plateRun(edits, from = "save") {
	const drawn = [], warnings = [], errors = [], pictures = [], flips = [];
	let made = 0, lost = false;
	const canvas = { width: 176, height: 176, dataset: {}, getContext: () => ({
		setTransform: (...to) => flips.push(to.join()), clearRect: () => drawn.push("cleared"),
		drawImage(picture, ...at) { if (lost) throw new Error("the picture is lost"); drawn.push(`${picture.number} ${at.join()}`); } }) };
	const renderer = new Proxy({ readRenderTargetPixelsAsync: (target, x, y, width, height, pixels) => new Promise((come, fail) => pictures.push({ come: () => come(pixels), fail })) }, { get: (target, name) => target[name] ?? (() => null) });
	const button = { ...attributes(), querySelector: (selector) => selector === "canvas" ? canvas : {} };
	const page = runWith(`${code([SAVED, PORTRAIT, PLATE], edits)}\nreturn { dayPortrait, playerPlate };`, {
		Array, Error, Math, Promise, Uint8Array, Uint8ClampedArray, ImageData: class {}, renderer, menu: { open: true }, scene: { children: [], background: null },
		hitter: { body: { visible: true }, drawn: { painted: true, group: anything } }, whenIdle: () => Promise.resolve(), figureTextures: () => [],
		keptCanvas: (width, height) => ({ number: ++made, width, height, hidden: false, getContext: () => ({ putImageData() {} }), remove() {} }),
		readSave: () => ({ from }), $: () => button, console: { warn: (words) => warnings.push(words), error: (...words) => errors.push(words) },
	});
	const ask = async () => { page.playerPlate.ask(); await settle(); };
	const next = async () => { page.dayPortrait.reset(); await ask(); };
	const come = async () => { pictures.at(-1).come(); await settle(); };
	const look = () => `${"drawn" in canvas.dataset ? "face" : button.hasAttribute("data-create") ? "plus" : "blank"} ${drawn.length}`;
	return { drawn, warnings, errors, flips, pictures, ask, next, come, look,
		async card() { page.dayPortrait.prepare(); await settle(); },
		async fail() { pictures.at(-1).fail(new Error("the card is busy")); await settle(); },
		lose() { lost = true; } };
}
const FACE = "1 127,914,336,336,0,0,176,176";
await holds("P1 the plate keeps the blank until a picture is done, then the face; the old face stays until the new one is drawn, and a picture that fails leaves what stood",
	{ waiting: "blank 0", "one picture for two asks": 1, first: "face 1", crop: FACE, upright: "1,0,0,-1,0,176", "while the next comes": "face 1", second: "face 2", "a failed picture": "face 2 1", "a lost picture": "face 2 1",
		"a failed first picture": "blank 0", "no player": "plus 0", "after the day card": "plus 0" }, async (edits) => {
		const room = await plateRun(edits), got = {};
		await room.ask();
		await room.ask();
		got.waiting = room.look();
		got["one picture for two asks"] = room.pictures.length;
		await room.come();
		Object.assign(got, { first: room.look(), crop: room.drawn[0], upright: room.flips[0] });
		await room.next();
		got["while the next comes"] = room.look();
		await room.come();
		got.second = room.look();
		await room.next();
		await room.fail();
		got["a failed picture"] = `${room.look()} ${room.errors.length}`;
		room.lose();
		await room.next();
		await room.come();
		got["a lost picture"] = `${room.look()} ${room.warnings.length}`;
		const none = await plateRun(edits);
		await none.ask();
		await none.fail();
		got["a failed first picture"] = none.look();
		const nobody = await plateRun(edits, "no save");
		await nobody.ask();
		got["no player"] = nobody.look();
		await nobody.card();
		await nobody.come();
		got["after the day card"] = nobody.look();
		return got;
	}, {
		"the plate goes empty while the next comes": [[PLATE, "ask() { if (label()) dayPortrait.prepare(); }", "ask() { delete plate.dataset.drawn; dayPortrait.prepare(); }"]],
		"the blank goes before a picture": [[PLATE, "  label();\n", "  label();\n  plate.dataset.drawn = '';\n"]],
		"the old face is wiped first": [[PLATE, "      g.imageSmoothingQuality = 'high';\n", "      g.imageSmoothingQuality = 'high';\n      g.clearRect(0, 0, 176, 176);\n"]],
		"nothing tells the plate": [[PORTRAIT, "      for (const listener of listeners) listener(image);\n", ""]],
		"a picture for each ask": [[PLATE, "ask() { if (label()) dayPortrait.prepare(); }", "ask() { dayPortrait.reset(); dayPortrait.prepare(); }"]],
		"a picture that cannot be drawn breaks the card": [[PLATE, "console.warn(`The plate keeps what it had: ${error.message}`);", "throw error;"]],
		"the head is cut elsewhere": [[PLATE, "y: 30", "y: 40"]],
		"upside down": [[PLATE, "g.setTransform(1, 0, 0, -1, 0, plate.height);", "g.setTransform(1, 0, 0, 1, 0, 0);"]],
	});
await holds("P1 the menu asks for the face each time it shows, and the blank goes by the drawn face alone", { shows: 1, hides: 1, "the blank follows the canvas": true, "the blank goes when it is drawn": true }, (edits) => {
	const room = openRoom(edits), got = {};
	room.showMenu(true);
	got.shows = room.asks;
	room.showMenu(false);
	got.hides = room.asks;
	got["the blank follows the canvas"] = /<span class="face"><canvas [^>]*><\/canvas><img alt="" src="data:image\/webp;base64,<!-- part: page\/art\/blank-face.webp.b64 -->"/.test(code(["page/page.html"], edits));
	got["the blank goes when it is drawn"] = code(["page/styles/my-player.css"], edits).includes("#my-player canvas[data-drawn] + img { display: none; }");
	return got;
}, {
	"the menu does not ask": [[MENU, "  if (open) playerPlate.ask();\n", ""]],
	"the blank stays over the face": [["page/styles/my-player.css", "#my-player canvas[data-drawn] + img { display: none; }", ""]],
});

// ---- L1: the Level row of Settings ----
// The page as stand-in-page.mjs plays it, of this folder or of a copy with one edit.
const played = (edits, use) => edits.length ? withPage(FOLDER, edits[0][0], edits[0][1], edits[0][2], use) : use(FOLDER);
const CONTROLS_JS = "page/main/controls.js";
await holds("L1 a level chosen in Settings goes on at once, with a pitch in flight too, live and in the derby; closing Settings does not start the old pitch again",
	Object.fromEntries(["live", "derby"].map((mode) => [mode, JSON.stringify({ before: "flight true", changed: "ready null true", closed: "ready null 0", later: "ready null" })])), (edits) => played(edits, (folder) => {
		const got = {};
		for (const mode of ["live", "derby"]) {
			const room = openPage(folder, `?mode=${mode}&level=hs&seed=level`), { game, look } = room;
			room.pitch();
			const before = `${game.phase} ${!!game.pitch}`;
			room.press("open-settings");
			room.choose("level", "mlb");
			const changed = `${game.phase} ${game.pitch} ${look("L === LEVELS.mlb")}`;
			room.press("settings-done");
			const closed = `${game.phase} ${game.pitch} ${game.frame}`;
			// pass advances the clock. wait calls animatePitch directly, so only deliver a requested frame.
			let later;
			try {
				room.pass(3000);
				if (game.frame) room.wait(0);
				later = `${game.phase} ${game.pitch}`;
			} catch (error) { later = error.message; }
			got[mode] = JSON.stringify({ before, changed, closed, later });
		}
		return got;
	}), {
		"the change calls nothing": [[CONTROLS_JS, "selectLevel();", "return;"]],
		"a second level setter": [[CONTROLS_JS, "selectLevel();", "L=LEVELS[$('level').value];"]],
		"the old pitch goes on": [["page/main/pitch-loop.js", "  if(pitch!==game.pitch) return;\n", ""]],
	});
// The row's rules are read, not played: the full game's sheet hides `.level`.
await holds("L1 Level is the first row of Settings and nowhere else, and a full game hides it", { "first row": true, "once": 1, hidden: true, "no other display": 0 }, (edits) => {
	const markup = code(["page/page.html"], edits), rules = code(["page/styles/settings.css"], edits);
	return { "first row": /<h2 id="settings-title">Settings<\/h2>\s*<div class="settings-controls level">\s*<label for="level">/.test(markup), "once": markup.split('<select id="level">').length - 1,
		hidden: code(["page/styles/full-game.css"], edits).includes("[data-full-game] .level { display: none; }"), "no other display": (rules.match(/\.level[^{}]*\{[^}]*display/g) ?? []).length };
}, {
	"the row has no name to hide by": [["page/page.html", '<div class="settings-controls level">', '<div class="settings-controls">']],
	"a full game shows it": [["page/styles/full-game.css", "[data-full-game] .level { display: none; }", ""]],
	"a later rule shows it": [["page/styles/settings.css", ".settings-controls.level { grid-area: 1 / 2; margin-top: 0; }", ".settings-controls.level { grid-area: 1 / 2; display: flex; }"]],
});

// ---- N1 and U3: what of him changed ----
await holds("N1 a look dresses him once; a name or a number alone is told to the day's card once and dresses nobody; no change does neither",
	{ nothing: "0 figures; ", name: "0 figures; Ace 1", number: "0 figures; Rookie -", look: "1 figures; Rookie 1", again: "0 figures; " }, (edits) => {
		const after = (change) => {
			const { savedPlayers, wearSaved, made, cards } = openRoom(edits);
			if (change) savedPlayers.change(change);
			wearSaved();
			const told = `${made.length} figures; ${cards.join(", ")}`;
			made.length = cards.length = 0;
			wearSaved();
			return { told, again: `${made.length} figures; ${cards.join(", ")}` };
		};
		const name = after({ name: "Ace" });
		return { nothing: after().told, name: name.told, number: after({ number: "" }).told, look: after({ look: TO_OTHER }).told, again: name.again };
	}, {
		"told only when dressing": [[FIGURES, "  if (name !== dressed.name || number !== dressed.number) dayBoard.dressed(name, number);\n", ""]],
		"a name dresses him": [[FIGURES, "if (toText(look) !== toText(dressed.look))", "if (name !== dressed.name || toText(look) !== toText(dressed.look))"]],
		"told each time": [[FIGURES, "if (name !== dressed.name || number !== dressed.number) day", "day"]],
		"what he wears is not noted": [[FIGURES, "  dressed = { name, number, look, from };\n  document.body.dataset.playerFrom = from;\n}", "}"]],
	});
await holds("U3 a figure that cannot be made: he keeps what he wears, and the next time he is dressed", { first: "threw", worn: WORN, then: OTHER }, (edits) => {
	const { savedPlayers, wearSaved, dressed, made } = openRoom(edits), got = {};
	savedPlayers.change({ look: TO_OTHER });
	made.fails = true;
	try { wearSaved(); } catch { got.first = "threw"; }
	got.worn = toText(dressed().look);
	made.fails = false;
	wearSaved();
	return { ...got, then: made.join() };
}, { "noted before the figures are on": [[FIGURES, "  const { body, pose, batLine, duration, drawn: old } = hitter;\n", "  const { body, pose, batLine, duration, drawn: old } = hitter;\n  dressed = player;\n"]] });

// ---- S1 to S3: saving while the screen is open ----
const LEAVES = { "a while": (room) => room.pass(1000), pagehide: (room) => room.fire("pagehide"), hidden: (room) => room.fire("visibilitychange"), Done: done };
await holds("S1 he changes nothing: the save stays byte for byte, whatever is in it", { "an entry not known here": true, "bats left": true, "changed by another tab": true }, async (edits) => {
	const got = {};
	for (const [what, before, after] of [["an entry not known here", saveOf({ look: `${OTHER}\nTail: Long` })], ["bats left", saveOf({ bats: "L" })], ["changed by another tab", saveOf({}), saveOf({ name: "Other", look: WORN })]]) {
		const kept = { [SAVE_KEY]: before }, { room, screen } = await opened(edits, { kept });
		if (after) kept[SAVE_KEY] = after;
		for (const leave of Object.values(LEAVES)) await leave(room, screen);
		got[what] = JSON.stringify(kept) === JSON.stringify({ [SAVE_KEY]: after ?? before }) && !room.errors.length;
	}
	return got;
}, { "the look is sent at every question": [[SAVER, "    if (!changed.length) return;\n", ""]] });
await holds("S2 a change is saved after a while, when the page is left or hidden, and at Done; after that nothing is asked any more",
	{ "at the start": undefined, "a while": OTHER, pagehide: OTHER, hidden: OTHER, Done: OTHER, "after Done": OTHER }, async (edits) => {
		const got = {}, lookIn = (kept) => kept[SAVE_KEY] && JSON.parse(kept[SAVE_KEY]).players[0].look;
		for (const [when, leave] of Object.entries(LEAVES)) {
			const kept = {}, { room, screen } = await opened(edits, { kept });
			got["at the start"] = lookIn(kept);
			screen.look = OTHER;
			await leave(room, screen);
			got[when] = lookIn(kept);
			if (when !== "Done") continue;
			screen.look = WORN;
			await room.pass(1000);
			room.fire("pagehide");
			got["after Done"] = lookIn(kept);
		}
		return got;
	}, {
		"it does not ask by itself": [[SAVER, "setInterval(ask, ASK_EVERY_MS)", "0"]],
		"not when left": [[SAVER, "  addEventListener('pagehide', ask);\n", ""]],
		"not when hidden": [[SAVER, "  document.addEventListener('visibilitychange', ask);\n", ""]],
		"Done does not save": [[SCREEN, "try { opening.saver.write(); }", "try { }"]],
		"it asks on after Done": [[SCREEN, "    opening.saver?.stop();\n", ""]],
	});
await holds("a look that cannot be asked for is told once while he changes it, and Done still has the menu back", { errors: 1, "after Done": 2, usable: true }, async (edits) => {
	const { room, screen } = await opened(edits);
	screen.fails = true;
	for (let i = 0; i < 4; i++) await room.pass(1000);
	const errors = room.errors.length;
	await done(room, screen);
	return { errors, "after Done": room.errors.length, usable: isUsable(room) };
}, { "told every time": [[SAVER, "      stop();\n", ""]] });
const STORAGE = "openPlayers(() => localStorage,";
for (const [how, blocked] of [["blocks its storage", "access"], ["refuses to write", "write"]]) {
	await holds(`S3 a browser that ${how}: the page opens, he wears the new look after Done, and the menu says it is not saved`,
		{ loads: true, dressed: OTHER, words: NOTE, usable: true, frames: 0, from: "memory", "and again": NOTE }, async (edits) => {
			let one;
			try { one = await opened(edits, { blocked }); } catch (error) { return { loads: false, error }; }
			const { room, screen } = one;
			screen.look = OTHER;
			await done(room, screen);
			const got = { loads: true, dressed: room.made.join(), words: room.words, usable: isUsable(room), frames: room.attached.size, from: room.dressed().from }, second = screenOf();
			await room.tap();
			await room.load(second.window);
			await done(room, second);
			return { ...got, "and again": room.words };
		}, {
			...how.startsWith("blocks") && { "storage named at load": [[SAVED, STORAGE, "openPlayers((store => () => store)(localStorage),"]] },
			"a silent store": [[SAVED, STORAGE, "openPlayers(() => deviceStore,"]],
			"the note before the frame goes": [[SCREEN, "      close(opening);\n      words.textContent = note || savedPlayers.problem;\n", "      words.textContent = note || savedPlayers.problem;\n      close(opening);\n"]],
		});
}
process.exitCode = failures.length ? 1 : 0;

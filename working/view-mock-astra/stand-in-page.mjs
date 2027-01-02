// The page without its pictures, for a node check: `openPage(folder, search, storage)` plays the page's own parts that decide
// something, with stand-ins for the browser (its elements, storage, history and clock) and for what is drawn, and gives the
// player's hands. It plays the page of any folder given to it: that folder's index.html and its page/. The New judge's geometry
// is always the one beside this script (`./geom/`), whatever the folder.
import { createRequire } from "node:module";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import vm from "node:vm";
import { BallSeam } from "./page/blocks/ball-seam.js";
import { MARKUP, PAGE, pagePieces } from "./build-page.mjs";
import { makeGeometricBatting } from "./geom/batting.mjs";
import { readText } from "./read-text.mjs";
import { loadPage, pageDecl } from "./tl-blocks.mjs";

const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "shared-save", "derby", "leaderboard-board", "leaderboard-rounds", "leaderboard-rivals",
	"leaderboard-friends", "lineup", "game-rules", "game-endings", "game-days", "game-script", "motion", "play-hands", "play-timeline", "play-moment", "play-acts", "play-tell", "play-poses", "play-places", "play-follow", "play-names", "play-labels", "game-save", "swing-plan", "swing-at-bats", "swing-day", "swing-save", "result-points", "game-words", "hold", "ring-size", "frame-times"];
// The parts that decide something here. They run in the page's own order, joined into one script as in the page. What draws or
// moves the men is left out, and `standIns` answers for it. The review's tags are played for their words, with the marks they take a color from.
const PLAYED = new Set(["main/tuning", "main/version", "main/opening-choices", "main/device-store", "main/kept-choice", "main/hitting-choice", "main/aim-choice", "main/elements", "main/game-state",
	"main/helpers", "main/pitch-maker", "main/best-moment", "main/bat-turn", "main/plate-reach", "main/physics-adapter", "main/contact-words", "main/advance", "main/tap-time", "main/timing-words",
	"main/scoring", "main/play", "main/play-words", "main/finish-pitch", "main/homer-sign", "main/panels", "main/swing-marks", "main/review-tags", "main/hit-oval", "main/swing-aim", "main/taps", "main/pitch-clock",
	"main/new-game", "main/pitch-loop", "main/level", "main/swing-scales", "main/full-game", "main/play-men", "main/play-clock", "main/block-digits", "main/scorebug", "main/result-sign", "main/corner-cards", "main/play-runner", "main/play-trot", "main/game-so-far", "main/play-told", "main/play-cards", "main/play-corners", "main/plays-from-above", "main/full-game-screen", "main/day-board", "main/work-the-count", "main/lineup-at-the-plate", "main/batting-options",
	"main/fireworks", "main/tower-lamps", "main/people-shadows", "main/trot-men", "main/homer-trot",
	"main/hold-ring", "main/card-face", "main/player-cards", "derby/words", "derby/mode", "main/swing-daily", "main/swing-replay", "main/swing-screen", "main/menu", "main/settings", "main/hitting-setting", "main/aim-setting", "main/controls"].map((name) => `page/${name}.js`));

export class Point {
	constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
	distanceTo({ x, y, z }) { return Math.hypot(this.x - x, this.y - y, this.z - z); }
	copy({ x, y, z }) { return Object.assign(this, { x, y, z }); }
	set(x, y, z) { return Object.assign(this, { x, y, z }); }
	clone() { return new Point().copy(this); }
	lerp(p, t) { for (const k of ["x", "y", "z"]) this[k] += t * (p[k] - this[k]); return this; }
	add(p) { for (const k of ["x", "y", "z"]) this[k] += p[k]; return this; }
	divideScalar(n) { for (const k of ["x", "y", "z"]) this[k] /= n; return this; }
}

export class Box2 {
	setFromPoints(points) {
		const edge = fn => Object.fromEntries(["x", "y"].map(k => [k, fn(...points.map(p => p[k]))]));
		this.min = edge(Math.min);
		this.max = edge(Math.max);
		return this;
	}
	containsPoint(p) { return ["x", "y"].every(k => p[k] >= this.min[k] && p[k] <= this.max[k]); }
}

// As much of an element as those parts use. A select holds only a value of its options, as in a browser, and the buttons
// written into an element can be found and pressed.
class Element {
	#value = ""; #buttons = null; #html = ""; #inside = {}; #around = {};
	constructor(id = "", options = null) {
		Object.assign(this, { id, options, hidden: false, disabled: false, checked: false, open: false, textContent: "", dataset: {}, attributes: {},
			handlers: {}, children: [], style: { setProperty() {} } });
		this.#value = options?.[0] ?? "";
		const classes = new Set();
		this.classList = { contains: (name) => classes.has(name), add: (name) => classes.add(name),
			toggle: (name, on = !classes.has(name)) => { classes[on ? "add" : "delete"](name); } };
	}
	get value() { return this.#value; }
	set value(next) { this.#value = this.options && !this.options.includes(String(next)) ? "" : String(next); }
	get valueAsNumber() { return Number(this.#value); }
	get innerHTML() { return this.#html; }
	set innerHTML(html) { this.#html = html; this.#buttons = null; this.#inside = {}; }
	get parentElement() { return this.#around.parent ??= new Element(); }
	get nextElementSibling() { return this.#around.next ??= new Element(); }
	get previousSibling() { return this.#around.before ??= new Element(); }
	get lastElementChild() { return this.querySelector(":scope > :last-child"); }
	querySelector(selector) { return this.#inside[selector] ??= new Element(); }
	querySelectorAll(selector) {
		if (selector === "path" && this.id === "#scoreboard .bases") return this.paths ??= [new Element(), new Element(), new Element()];
		if (selector !== "button") return [];
		return this.#buttons ??= [...this.#html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(([, attributes, html]) => {
			const button = new Element();
			for (const [, name, text] of attributes.matchAll(/([\w-]+)="([^"]*)"/g)) {
				if (name.startsWith("data-")) button.dataset[name.slice("data-".length)] = text;
				else button.attributes[name] = text;
			}
			button.disabled = /\bdisabled\b/.test(attributes);
			button.textContent = html.replace(/<[^>]*>/g, " ").trim();
			return button;
		});
	}
	setAttribute(name, value) { this.attributes[name] = String(value); }
	getAttribute(name) { return this.attributes[name] ?? null; }
	removeAttribute(name) { delete this.attributes[name]; }
	toggleAttribute() {}
	addEventListener(name, handler) { (this.handlers[name] ??= []).push(handler); }
	fire(name, event = {}) { for (const handler of this.handlers[name] ?? []) handler({ type: name, target: this, preventDefault() {}, ...event }); }
	getBoundingClientRect() { return this.id === "play-board" ? { top: 628, width: 387, height: 96 } : { left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100 }; }
	getContext() { return {}; }
	matches() { return false; }
	closest() { return this; }
	contains() { return false; }
	append(...nodes) { this.children.push(...nodes); }
	before() {}
	after() {}
	cloneNode() { return new Element(this.id); }
	focus() {}
	blur() {}
	scrollIntoView() {}
	showModal() { this.open = true; }
	close() {
		if (!this.open) return;
		this.open = false;
		this.fire("close");
	}
	setPointerCapture() {}
	hasPointerCapture() { return false; }
	releasePointerCapture() {}
}

// The choices of the select `id` in this markup, as [value, name]; null when it has no such select.
function choicesOf(markup, id) {
	const select = markup.match(new RegExp(`<select id="${id}"[^>]*>([\\s\\S]*?)</select>`))?.[1];
	return select === undefined ? null : [...select.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].map(([, value, name]) => [value, name]);
}

// What the phone keeps, in `texts`. `broken` is the key whose reading and saving throw.
export const phone = (texts = {}, broken = null) => {
	const guard = (key) => { if (key === broken) throw new Error("the storage is broken"); };
	return { texts, getItem(key) { guard(key); return texts[key] ?? null; }, setItem(key, text) { guard(key); texts[key] = String(text); } };
};

const DEG = 180 / Math.PI;
const FRAME_MS = 20;   // of the clock of the plays from above

// ---- What the checks do with an open page, and ask of it: `room` is what openPage gives ----
// Presses the button of `panel` whose data has all of `data`, whatever else it has.
export function pressButton(panel, data) {
	const target = panel.querySelectorAll("button").find(({ dataset }) => Object.entries(data).every(([name, value]) => dataset[name] === value));
	if (!target) throw new Error(`no button ${JSON.stringify(data)} in ${panel.innerHTML.slice(0, 200)}`);
	panel.fire("click", { target });
}
// The step the plays from above are at: "opening", "his", "sides", "play", "up", "stuck", or undefined when they are not on.
export const playStep = ({ find }) => find("body").dataset.playStep;
// Does `go` until one scripted play has counted, his at-bat is open, the game is over or left, its story has run out, or `there`.
function untilCounted(room, go, there = () => false) {
	const box = room.find("full-game"), game = room.look("fullGame"), { length } = game.state.log;
	let tries = 0;
	do {
		if (tries++ > 2000) throw new Error(`the full game stands still: ${playStep(room)}, ${length} at-bats`);
		go();
	} while (game.on && game.state.log.length === length && !box.hidden && playStep(room) !== "stuck" && !there());
}
// The gold button between his at-bats takes no press at first. The clock's first frame is its 0.
const PRESS_HELD_MS = 400, heldPress = (room, each) => {
	room.pass(PRESS_HELD_MS + FRAME_MS);
	pressButton(room.find("full-game"), { do: "step" });
	each();
};
// A press of the full game's button `what`. "step", the gold one: a card and a play are one press each, so it is pressed until one scripted play has counted
// or his at-bat is open. The rest: one press. `each` is called after every press.
export function boxMove(room, what, each = () => {}) {
	if (what === "step") return untilCounted(room, () => heldPress(room, each));
	pressButton(room.find("full-game"), { do: what });
	each();
}
// The same by waiting, `each` every 100 ms. Never where he is up: nothing comes by itself there.
export const boxWait = (room, each = () => {}) => untilCounted(room, () => { room.pass(100); each(); });
// He is up: the cards before "You're up" pressed away.
export function toHisCard(room, each = () => {}) {
	if (playStep(room) !== "up") untilCounted(room, () => heldPress(room, each), () => playStep(room) === "up");
}
// The day board of the menu: day `day` picked, and its big button pressed. With another day unfinished that brings the question.
export function playDay({ find }, day) {
	pressButton(find("day-tabs"), { day: String(day) });
	pressButton(find("day-detail"), { do: "play" });
}
export const wordsIn = (html) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
// What the board shows now: { tabs: [day, word, label, look], picked: the pressed ones, title, pitcher, runs, stands, his, note, button }, the texts as they are read.
export function boardOf({ find }) {
	const html = find("day-detail").innerHTML, tabs = find("day-tabs").querySelectorAll("button"), part = (pattern) => wordsIn(html.match(pattern)?.[1] ?? "");
	return { tabs: tabs.map(({ dataset, attributes, textContent }) => [Number(dataset.day), wordsIn(textContent).replace(/^Day \d ?/, ""), attributes["aria-label"], dataset.look]),
		picked: tabs.filter(({ attributes }) => attributes["aria-pressed"] === "true").map(({ dataset }) => Number(dataset.day)),
		title: part(/<h3>(.*?)<\/h3>/), pitcher: part(/<\/h3>(.*?)<\/div>/s), runs: [...html.matchAll(/<strong>([^<]*)<\/strong><\/p>/g)].map(([, n]) => n).join("–"),
		stands: part(/<div class="stands">(.*?)<\/div>/), his: part(/<div class="his">(.*?)<\/div>/s), note: part(/<div class="play"><small>(.*?)<\/small>/),
		button: find("day-detail").querySelectorAll("button").map(({ textContent }) => textContent).join(" | ") };
}
// Every day as the board tells it once it is picked: "Day 1", "Day 2 Won 3–4", "Day 3 Inning 6 3–1 · Go on". The day that was on the board is on it again after.
export function daysOn(room) {
	const { tabs, picked: [was] } = boardOf(room), pick = (day) => pressButton(room.find("day-tabs"), { day: String(day) });
	const told = tabs.map(([day]) => {
		pick(day);
		const { title, stands, runs, button } = boardOf(room);
		if (stands === "Not played") return title;
		return `${title} ${stands.replace("Final ", "")} ${runs}${button === "Play again" ? "" : ` · ${button}`}`;
	});
	if (was) pick(was);
	return told;
}
// Whether Work the Count's panel waits for his picks and his swing.
export const picking = ({ find, look }) => find("deck").querySelector(".tip").textContent === look("slowMode.tip");
// Plays an at-bat of his in Work the Count from its first pitch: three strikes, all taken, or fewer. The last one's result still stands.
export function strikeOut(room, most = 3) {
	const deck = room.find("deck");
	for (let pitches = 0; pitches < most; pitches++) {
		if (pitches && !deck.innerHTML.includes("arsenal")) pressButton(deck, { do: "step" });
		pressButton(deck, { do: "step" });
		room.game.pitch.inZone = true;
		room.wait(1001);   // the stand-in lets go after 1 s
		for (let i = 0; i < 400 && !picking(room); i++) room.wait(16);
		pressButton(deck, { do: "take" });
		room.finish();
	}
}
// Ends Work the Count's pitch in the air on a ball he put in play, scored by the page's own code. `end` is what became of it: { outs, scored,
// bases_after } and, for a hit, { hit: true, bases, scoring }. Hit softly unless `exit_mph` says so.
export function putInPlay({ game, look }, { exit_mph = 80, ...end }) {
	const play = { ruling: "fair", scoring: "", hit: false, bases: 0, runs: end.scored.length, t_ball: 0, sample: () => ({ ball: new Point(0, 0, -50) }), ...end };
	Object.assign(game, { phase: "play", swing: { contact: { contact: true, kind: "in_play", exit_mph, launch_deg: 30 }, timingMs: 0, aimIn: 0, error: 0 }, play });
	look("finishPitch")();
}
// Where a hit ball comes down, as a bearing from where it was hit; NaN for a swing that did not touch it.
export function landingDeg(room, { contact }) {
	if (!contact.contact) return NaN;
	const { velocity, contact_at, spin } = contact.state;
	const { landing } = room.look("withBattedFlight")(contact, () => room.TL.Flight.predict(contact_at, velocity, undefined, spin));
	return Math.atan2(landing.x - contact_at.x, contact_at.z - landing.z) * DEG;
}

// Opens the page of `folder` at `search` with what `storage` keeps (null: the browser refuses it whole). `look(code)` reads
// anything the page declares, `warnings` is what it said, and the rest are the player's hands. `tab` is what a refresh keeps: the
// steps of the tab's history and which of them it is at, in place of `search`.
export function openPage(folder, search = "", storage = phone(), tab = null, date = "2027-01-01") {
	const index = join(folder, PAGE), page = loadPage(BLOCKS, index), { TL } = page, markup = readText(join(folder, MARKUP));
	const warnings = [], errors = [], drawn = [], elements = {}, events = {}, documentEvents = {}, frames = new Map(), nothing = () => {};
	const find = (id) => elements[id] ??= new Element(id, choicesOf(markup, id)?.map(([value]) => value) ?? null);
	for (const id of ["pitcher-card", "batter-card"]) find(id).children = [new Element(), new Element(), new Element()];
	find("swing-end").hidden = find("swing-notice").hidden = true;
	const steps = tab?.steps ?? [{ state: null, href: `https://count.example/${search}` }];
	let at = tab?.at ?? 0, now = 1000, touch = null, asked = 1, calm = false;
	const fire = (handlers, name, event) => [...handlers[name] ?? []].forEach((handler) => handler(event));
	const address = (url) => url === "" || url === undefined ? steps[at].href : String(new URL(url, steps[at].href));
	const history = { get state() { return steps[at].state; }, get length() { return steps.length; },
		pushState(state, _, url) { steps.splice(at + 1, Infinity, { state: structuredClone(state), href: address(url) }); at += 1; },
		replaceState(state, _, url) { steps[at] = { state: structuredClone(state), href: address(url) }; },
		back() { at -= 1; fire(events, "popstate", { state: steps[at].state }); },
		forward() { at += 1; fire(events, "popstate", { state: steps[at].state }); } };
	const point = (x, y, z) => new Point(x, y, z), anything = new Proxy({}, { get: (target, name) => target[name] ?? nothing });
	const noon = Date.parse(date + "T12:00:00");
	const standIns = {
		// Local noon on the phone. Dates constructed with arguments still use the usual calendar.
		Date: class extends Date {
			static now() { return noon; }
			constructor(...args) { super(...(args.length ? args : [noon])); }
		},
		innerWidth: 411, innerHeight: 741,
		console: { warn: (text) => warnings.push(text), error: (text) => errors.push(text), log: nothing }, URL, URLSearchParams, history,
		location: { get href() { return steps[at].href; }, get search() { return new URL(steps[at].href).search; } },
		document: { getElementById: find, querySelector: (selector) => find(selector), querySelectorAll: () => [], body: find("body"), hidden: false,
			addEventListener(name, handler) { (documentEvents[name] ??= []).push(handler); } },
		addEventListener(name, handler, { once = false } = {}) {
			const list = events[name] ??= [], listener = once ? (event) => { list.splice(list.indexOf(listener), 1); handler(event); } : handler;
			list.push(listener);
		},
		matchMedia: (query) => ({ get matches() { return calm && query.includes("reduced-motion"); }, addEventListener: nothing }), performance: { now: () => now, timeOrigin: 0 },
		// The plays from above run on frames of their own, which room.pass runs. A pitch's never come: room.wait drives it.
		requestAnimationFrame(call) {
			if (call.name !== "playFrame") return 1;
			frames.set(++asked, call);
			return asked;
		},
		cancelAnimationFrame: (id) => frames.delete(id), setTimeout: () => 0, clearTimeout: nothing,
		makeGeometricBatting,
		// The shared kit of the pictures' own parts.
		PI: Math.PI, sin: Math.sin, cos: Math.cos, abs: Math.abs, mix: (a, b, f) => a + (b - a) * f, v: point,
		scene: new THREE.Scene(),
		THREE: { ...THREE, Box2, Raycaster: class { setFromCamera() {} ray = { origin: point(0, 0, 1), direction: point(0, 0, -1), at: () => point(touch.x, touch.y, 0) }; } },
		// Where his hand is as he lets go: Tin League's own release point.
		CONTACT_POSE_MS: pageDecl(index, "CONTACT_POSE_MS"), RELEASE: 1, delivery: { move: nothing, pose: nothing, duration: 2,
			inHand() { const { x, y, z } = TL.Field.release_point(TL.Field.RIGHT); return page.look("fromTL")({ x, y, z }); } },
		baseball: { position: point(), rotation: { set: nothing }, visible: true }, pitcherTurn: 0, batterEase: null,
		stanceReturnAt: () => Infinity, STANCE_EASE_S: 0,
		// What is drawn: the debug view's words and the rings under them are kept.
		ctx: new Proxy({ fillText: (text) => drawn.push(text) }, { get: (target, name) => target[name] ?? nothing, set: () => true }),
		screen: () => ({ x: 0, y: 0 }), screenRadius: () => 1, ahead: () => true, trail: () => drawn.push("ring"),
		camera: anything, zone: {}, frame: {}, controls: [], follow: {}, ballFace: { toDataURL: () => "" },
		stepOut: { open: false, asked: false, show: nothing, paint: nothing, onHistory: () => false }, updates: { open: false, paint: nothing }, splash: { open: false },
		whatsNew: { onHistory: () => false }, derbyFire: anything,
		ResizeObserver: class {
			constructor(redraw) { this.redraw = redraw; }
			observe(element) { this.element = element; element.onResize = this.redraw; }
			disconnect() { delete this.element.onResize; }
		},
		// The player's screen is never open here, and the menu's plate draws nothing: my-player-check.mjs plays both.
		playerScreen: { onHistory: () => false, cancel: nothing, loading: false, stepping: false }, playerPlate: { ask: nothing },
		// The picture of the plays from above: the moment it was given last, and whether it is open.
		// `ready` is the real one, with the real blocks behind it: a play that cannot be drawn throws here as it does in the game.
		playView: { moment: null, isOpen: false, open(names, measure) { measure?.(741); this.isOpen = true; this.names = names; drawing?.view.open(names); }, close() { this.isOpen = false; }, retake: nothing, draw(moment) { this.moment = moment; }, viewOf: () => null,
			ready(play) { (drawing ??= drawingParts(room, { names: this.names })).view.ready(play); } },
		parkFromAbove: anything,
		// A park that stands, always; park-game-check.mjs plays the real parts.
		parkScene: { coming: () => null, settle: nothing, shown: {} }, parkCity: { settle: nothing, onArrival: nothing, reach: null }, buildAhead: { coming: () => null }, parkBoard: { paint: nothing }, parkLoading: { paint: nothing }, parkCrowd: { tick: nothing, quiet: nothing }, speedTest: { running: false },
		LeaderboardScreen: { make: () => ({ open: false, place: () => "" }) },
	};
	for (const name of ["poseBatter", "easeBatterFrom", "placeFielders", "placeRunners", "beginFollow", "tickFollow", "endFollow", "showPlay", "render",
		"drawOverlay", "shape", "ellipse", "paintResultCard", "cameraSettings", "selectCamera", "finishPaint", "resize", "paintParkRow", "drawNow"]) standIns[name] = nothing;
	Object.assign(page, standIns);
	Object.defineProperty(page, "localStorage", { get() { if (!storage) throw new Error("refused"); return storage; } });
	const parts = pagePieces(folder).filter(({ file }) => PLAYED.has(file));
	vm.runInContext(`"use strict";\n${parts.map(({ text }) => text).join("\n")}\nglobalThis.look = (code) => eval(code);`, page, { filename: "the page's parts" });
	const { look } = page, game = look("game"), canvas = find("field");
	let drawing = null;   // the page's own drawing parts, made when a play is first made ready
	const press = (name, spot, time) => { touch = spot; now = time; canvas.fire(name, { isPrimary: true, button: 0, buttons: 1, pointerId: 1, clientX: 0, clientY: 0, timeStamp: time }); };
	const room = { TL, look, game, find, warnings, errors, drawn, storage, folder, page,
		get params() { return Object.fromEntries(new URL(steps[at].href).searchParams); },
		// The page loaded again in the same tab, as the browser's refresh does.
		refresh(nextDate = date) { return openPage(folder, "", storage, { steps, at }, nextDate); },
		choose(id, value) { find(id).value = value; find(id).onchange(); },
		press(id) { find(id).onclick(); },
		// Presses the pill menu's button for this swing, this hit, or both.
		pick(wanted) {
			const button = find("approach-grid").querySelectorAll("button").find(({ dataset }) => isDeepStrictEqual({ ...dataset }, wanted));
			if (!button) throw new Error(`the pill has no button for ${JSON.stringify(wanted)}`);
			find("approach-grid").fire("click", { target: button });
		},
		// Throws the next pitch, made into `like` (a kind, a place, a speed), up to the moment he lets go of it.
		pitch(like = {}) {
			look("startPitch")();
			const { kind, ...rest } = like;
			Object.assign(game.pitch, rest, kind && { type: look("PITCH_TYPES").find((type) => type.kind === kind) });
			room.wait(1001);   // RELEASE is 1 s
			return game.pitch;
		},
		wait(ms) { now += ms; look("animatePitch")(now); },
		// Lets the plays from above run on for `ms`, a frame every `frameMs`. How many frames wait to run is `framesAsked`: never more than one.
		pass(ms, frameMs = FRAME_MS) {
			for (const end = now + ms; now < end;) {
				now += frameMs;
				const due = [...frames.values()];
				frames.clear();
				for (const call of due) call(now);
			}
		},
		get framesAsked() { return frames.size; },
		view: standIns.playView,
		// A click on nothing that takes one, a key, or another event of the document.
		onDocument(name, event = {}) { fire(documentEvents, name, { type: name, target: new Element(), preventDefault: nothing, stopPropagation: nothing, ...event }); },
		// The page goes out of sight, or comes back.
		hide(hidden) {
			standIns.document.hidden = hidden;
			room.onDocument("visibilitychange");
		},
		// The phone asks for less motion, or no longer does.
		set calm(on) { calm = on; },
		// The finger comes up, wherever it is on the page. "pointercancel": the browser takes the press over, for a scroll.
		release(type = "pointerup") { fire(events, type, { type }); },
		// Lets the pitch in the air, and what came of it, run to its end.
		finish() { for (let i = 0; i < 400 && game.phase !== "review"; i++) room.wait(100); return game.result; },
		// Makes a change that waits for a moment between pitches, with the pitch held in the air.
		between(change) {
			const { phase } = game, set = (next) => { game.phase = next; look("updateUI")(); };
			set("ready");
			change();
			set(phase);
		},
		// The same pitch again, not swung at yet.
		again() { Object.assign(game, { swing: null, play: null, phase: "flight" }); },
		// A tap at `spot`, `ms` after he let go of the ball.
		tap(spot, ms) { press("pointerdown", spot, game.pitch.releaseAt + ms); press("pointerup", spot, game.pitch.releaseAt + ms); return game.swing; },
		// A press let go `ms` after he let go of the ball, held `heldMs`.
		hold(ms, heldMs) { const end = game.pitch.releaseAt + ms; press("pointerdown", { x: 0, y: 0 }, end - heldMs); press("pointerup", { x: 0, y: 0 }, end); return game.swing; },
	};
	const state = history.state;
	if (!state?.counted || state.mode !== "live" || look("SwingDaily").resume(state.date, state.length).saved?.status === "underway") {
		look("newGame")();
		look("nextAtBat")(true);
	}
	// As page/main/open-page.js does: a step with Settings open opens the sheet.
	if (history.state?.settings) look("settings").onHistory(history.state);
	return room;
}

// ---- The parts that draw the plays from above ----
const THREE = createRequire(import.meta.url)("./player/node_modules/three/build/three.cjs");

// A 2D canvas that draws nothing and keeps what is wrong with what it is told: a number that is none, a radius below 0. `calls`: { count, bad }.
export function standInCanvas(width, height) {
	const calls = { count: 0, bad: [] }, RADII = { ellipse: [2, 3], arc: [2], createRadialGradient: [2, 5] };
	const check = (name, args) => {
		calls.count += 1;
		const numbers = args.flat(3).filter((a) => typeof a === "number");
		if (numbers.some((a) => !Number.isFinite(a)) || args.some((a) => typeof a === "string" && /NaN|undefined/.test(a)) || RADII[name]?.some((i) => args[i] < 0)) calls.bad.push(`${name}(${args.join()})`);
	};
	const gradient = { addColorStop: (...args) => check("addColorStop", args) };
	const context = new Proxy({}, {
		get: (kept, name) => name in kept ? kept[name] : (...args) => {
			check(name, args);
			if (name === "measureText") return { width: args[0].length * 6.5 };
			if (name.startsWith("create")) return gradient;
		},
		set(kept, name, value) { check(name, [value]); return true; },
	});
	const Path = class { moveTo(...args) { check("moveTo", args); } lineTo(...args) { check("lineTo", args); } closePath() { check("closePath", []); } };
	const sheet = { width, height, box: { width, height }, getContext: () => context, getBoundingClientRect: () => ({ ...sheet.box }), addEventListener() {} };
	return { sheet, context, Path, calls };
}

// The page's own play-view, play-marks, play-figure, play-men and park-from-above in the page of `room`, drawing on a canvas of stand-ins for a box of
// `width` by `height`, opened. The camera is the real one; with no `park`, nothing is taken from a scene and painting the park is kept in `painted`.
// `given`: what else the parts see in place of the page's, any name of theirs. Gives { view, marks, figure, park, canvas, painted, resize(width, height) }.
export function drawingParts(room, { width = 385, height = 395, park, names, given = {} } = {}) {
	const { page, folder } = room, parts = Object.fromEntries(pagePieces(folder).map(({ file, text }) => [file, text])), canvas = standInCanvas(width, height), painted = [];
	const elements = { "plays-from-above": { hidden: true, querySelector: () => canvas.sheet } };
	const part = (name) => {
		const text = parts[`page/main/${name}.js`];
		if (!text) throw new Error(`the page has no part main/${name}`);
		return text;
	};
	const real = `const realPark = (() => {\n${part("park-from-above")}\nreturn parkFromAbove; })();`;
	const depth = room.look("PLATE_DEPTH"), things = {
		BallSeam,
		$: (id) => elements[id], THREE, Path2D: canvas.Path, devicePixelRatio: 2, ResizeObserver: class { observe() {} disconnect() {} },
		// The page's own, but with a point the real camera can project.
		fromTL: ({ x, y, z }) => new THREE.Vector3(x, y, z + depth),
		document: { documentElement: {}, createElement: () => standInCanvas(0, 0).sheet }, getComputedStyle: () => ({ getPropertyValue: (name) => ({ "--amber": "#ffc56e", "--mint": "#9edcb7" })[name] }),
		canvas: { addEventListener() {} }, parkScene: { onChange() {} }, parkCity: room.look("parkCity"), fullGame: room.look("fullGame"), dayBoard: room.look("dayBoard"), console: { warn: (line) => room.warnings.push(line) },
		park: park ?? ((its) => ({ toImage: its.toImage, take() {}, drop() {}, paintOn: (g, crop, w, h) => painted.push({ ...crop, width: w, height: h }) })),
		...given,
	};
	const text = `(given) => { const { ${Object.keys(things).join(", ")} } = given;
		${real}
		const parkPart = park(realPark);
		return ((parkFromAbove) => {
		${["drawing", "play-men", "play-figure", "play-marks", "play-view"].map(part).join("\n")}
		return { view: playView, marks: playMarks, figure: playFigure, park: parkFromAbove, el: $ }; })(parkPart); }`;
	const made = vm.runInContext(text, page)(things);
	made.view.open(names);
	return { ...made, canvas, painted, elements, resize(w, h) { canvas.sheet.box = { width: w, height: h }; made.view.open(); } };
}

// ---- What the rows of more than one check share ----
export const HITTING_KEY = "count.hitting", CONTROLS_KEY = "count.batting-controls", AIM_KEY = "count.aim";   // where the phone keeps each choice
export const HAND_MS = 50, IN = .0254;   // HAND_MS: the bat's way to the ball
export const TL_IN = 1 / 39.37007874;   // an inch as Tin League rounds it, for a wanted value compared to the last digit
export const SWINGS = ["contact", "normal", "power"], HITS = ["fly", "line", "ground"];
const KINDS = ["four-seam", "changeup", "curveball"];
// How long a press loads each swing.
export const HELD_MS = { contact: 80, normal: 300, power: 700 };
export const inSettings = (room, change) => { room.press("open-settings"); change(); room.press("settings-done"); };
export const label = (room) => room.find("approach-label").textContent;
const click = (room, wanted) => pressButton(room.find("deck"), wanted);
// [ok, detail] of a row whose `seen` is to be exactly `want`.
export const same = (seen, want) => { const ok = isDeepStrictEqual(seen, want); return [ok, ok ? "" : `${JSON.stringify(seen)}, want ${JSON.stringify(want)}`]; };
// The settings sheet's row for the select `id`, in the markup of `folder`: what it is called, and its choices as [value, name].
export function sheetRow(folder, id) {
	const markup = readText(join(folder, MARKUP));
	return { called: markup.match(new RegExp(`<label for="${id}">([^<]*)</label>`))?.[1] ?? null, choices: choicesOf(markup, id) };
}
// The best moment of a swing at `pitch`, ms from the crossing, sooner below 0. Worked out here, never read from the page, so a wrong one there is seen. Tin League
// turns the ball 13.4 degrees over half a plate, 8.5 in, and 45 over 50 ms. In the page's own order of multiplying: some rows compare to the last digit.
const PLATE_HALF = 8.5 * TL_IN;
export const bestMsOf = ({ crossing: { x } }) => Math.max(-PLATE_HALF, Math.min(PLATE_HALF, x)) / PLATE_HALF * 13.4 / (45 * (.001 / .05));
// When to press at `pitch`, ms after he let go of the ball, for a swing `ms` off its best moment.
export const pressAt = (pitch, ms = 0) => (pitch.flightMs + bestMsOf(pitch) + ms - HAND_MS) * pitch.stretch;
// The spot `dx`, `dy` in off where this pitch crosses.
export const spotOff = ({ crossing: { x, y } }, { dx, dy }) => ({ x: x + dx * IN, y: y + dy * IN });
// From here on the page's own aim has all of its miss whatever the timing, as it had before 2026-12-24.
export const missWhole = (room) => room.look("() => { missForTiming = () => 1; }")();
// A tap at the pitch in the air, `ms` off its time and `dx`, `dy` in off the ball.
export const tapOff = (room, { ms, ...off }) => room.tap(spotOff(room.game.pitch, off), pressAt(room.game.pitch, ms));
// Every swing and hit he can pick, on each of `pitches`, one of each kind unless told others, in Swing Away under `hitting`, with Aim at
// `aim`, Where I tap unless told other; `each(room, pitch, swing, hit)`.
export function everyPick(folder, hitting, controls, each, { aim = "tap", pitches = KINDS.map((kind) => ({ kind, x: .2, y: -.1 })) } = {}) {
	const room = openPage(folder, "?mode=live&seed=picks", phone({ [AIM_KEY]: aim, [HITTING_KEY]: hitting, [CONTROLS_KEY]: controls }));
	for (const like of pitches) {
		room.look("nextAtBat")(true);
		const pitch = room.pitch(like);
		for (const swing of SWINGS) for (const hit of HITS) {
			room.again();
			// A New tap offers both whoever aims it, so they are picked there.
			room.between(() => {
				room.choose("hitting", "new"); room.choose("batting-controls", "tap");
				room.pick({ swing, hit });
				room.choose("batting-controls", controls); room.choose("hitting", hitting);
			});
			each(room, pitch, swing, hit);
		}
	}
}
// This man at the plate of `room` from the next at-bat on. `room.batter` keeps his ratings as typed, for swing-by-hand.mjs: read back from the page, a rating the
// page got wrong would be wanted too. Only what is no rating, the hand he bats with, is the page's.
export function seat(room, batter) {
	room.batter = { ...room.look("BATTER"), ...batter };
	room.look("order").pinned = { ...batter };
	room.look("nextAtBat")(true);
}
// Who bats in the derby's rows: the man the page sends, and a second one with no rating of his (contact 35, timing 50, power 99). Timing 50 alone cannot tell a share
// that follows the rating from one that is fixed. `who` goes into the row's name.
export const DERBY_MEN = [{ who: "" }, { who: ", a second man", batter: { contact: 84, timing: 72, power: 34, speed: 50, aggressive: 50 } }];
// The derby's own swing and hit, which nobody picks, on eight of its pitches under `hitting`: fewer than the ten outs that end a round. In the end each is let
// go by, so no homer counts and no streak lights the ball, which would then leave harder than it was hit. `batter` bats, or the man the page sends.
export function everyToss(folder, hitting, controls, each, { aim = "tap", batter } = {}) {
	const room = openPage(folder, "?mode=derby&seed=picks", phone({ [AIM_KEY]: aim, [HITTING_KEY]: hitting, [CONTROLS_KEY]: controls }));
	if (batter) seat(room, batter);
	for (let i = 0; i < 8; i++) { each(room, room.pitch(), "power", "fly"); room.again(); room.finish(); }
}
// From here on a New swing's contact is what the bat was asked, in place of a contact; with the aim where every contact has it, which the page shows.
export const askOnly = (room) => { room.look("geometricBatting").contact = (asked) => ({ ...asked, geometry: { aim: asked.aim } }); };
// What the judge is given from here on, a swing each: [pitch, point, tapMs, scales, options, aim].
export const watchJudge = (room) => room.look("(seen) => { const judge = judgeSwing; judgeSwing = (...asked) => { seen.push(asked); return judge(...asked); }; return seen; }")([]);
// A 94 mph fastball for `countSwing`, thrown as if it were `speedRatio` of the arm's best. He swings for the middle of the arm's speeds, so this sets how far off he is.
export function fastball(room, speedRatio) {
	const { ratio, ...looks } = room.look("Staff.KINDS")["four-seam"];
	return { speed: 94, type: { kind: "four-seam", ...looks, speedRatio } };
}
// A Work the Count swing at the next pitch, changed into `like`: this timing, this swing, the bat `up` steps over the ball,
// the cells at `spots` marked, and the kind in the air picked when `named`. `ends`: "take" lets the pitch go by with the same picks.
export function countSwing(room, { timing, swing, up = 0, spots = [], named = false, ends = "swing" }, like) {
	const deck = room.find("deck");
	room.look("nextAtBat")();
	click(room, { do: "step" });
	Object.assign(room.game.pitch, like);
	room.wait(1001);
	for (const spot of spots) room.tap(spot, 1);
	if (named) click(room, { pick: "type", value: room.game.pitch.type.kind });
	click(room, { pick: "timing", value: timing });
	click(room, { pick: "swing", value: swing });
	for (let i = 0; i < Math.abs(up); i++) deck.fire("keydown", { key: up > 0 ? "ArrowUp" : "ArrowDown", target: { matches: () => true } });
	for (let i = 0; i < 200 && !picking(room); i++) room.wait(16);
	click(room, { do: ends });
	return room.game;
}
// What each kind of pill menu offers, in its order.
const OFFERS = { swing: SWINGS.map((swing) => ({ swing })), hit: HITS.map((hit) => ({ hit })), both: HITS.flatMap((hit) => SWINGS.map((swing) => ({ hit, swing }))) };
// [ok, detail]: the approach pill reads `words` and its menu offers `offer`, a name in OFFERS, with a Normal swing and a Line drive picked. No `offer`: it is
// locked. No `words`: it is not there.
export function pillShows(room, words, offer) {
	const hidden = room.find("approach-picker").hidden;
	if (!words) return same(hidden, true);
	const buttons = room.find("approach-grid").querySelectorAll("button"), locked = room.find("approach-pill").disabled;
	const seen = { hidden, locked, words: label(room), spoken: room.find("approach-pill").getAttribute("aria-label") };
	const want = { hidden: false, locked: !offer, words, spoken: `Approach: ${words}` };
	if (!offer) return same(seen, want);
	const picked = { swing: { swing: "normal" }, hit: { hit: "line" }, both: { swing: "normal", hit: "line" } }[offer];
	return same({ ...seen, offers: buttons.map(({ dataset }) => ({ ...dataset })), oneRow: room.find("approach-grid").classList.contains("hit-only"),
		pressed: buttons.filter((button) => button.getAttribute("aria-pressed") === "true").map(({ dataset }) => ({ ...dataset })) },
	{ ...want, offers: OFFERS[offer], oneRow: offer !== "both", pressed: [picked] });
}

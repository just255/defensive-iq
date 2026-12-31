// The splash after an update, What's New, and a waiting version, in the page itself. Run with node shoot.mjs news. Its rows, by their names in the
// job's case table and test plan:
//   C6   after Play the park and the camera are those of an opening without a splash
//   C8   Back, Done and Escape go from What's New to where it was opened; after a reload it opens again
//   C9   a waiting version starts from the main menu and after a derby round, and nowhere else
//   C10  the derby's next pitch waits while the message is open, and a touch on it presses nothing under it
//   C11  the message covers no button needed for the next pitch, in three modes at four sizes
//   C13  Back after an update does not find the old version
//   S6   several versions skipped: the splash has the newest one only, What's New has them all
//   T14, T18, T19, T20, T22   the opening's order, the drawing, the focus, the menu and Settings, when the site is asked
//   T24  What's New and Settings close by Done, Escape and Back. After a reload one Escape closes both and the cog still works.
//   T25  between pitches the bar that updates is absent in all three modes (in C9)
//   T30  two quick taps on the update button, and one right after the logo, update once (in C13)
//   BAR  menu and header pictures at three sizes, with --only=BAR --out=<folder>
// `--only=C8,T18` runs some of them. A row that fails says what it saw; the others still run. shoot.mjs marks this build as seen for every other
// spec, so that no splash lies over their pages.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { PAGE } from "./build-page.mjs";
import { option } from "./results-spec.mjs";
import { pageDecl } from "./tl-blocks.mjs";

export const SEEN_KEY = pageDecl(join(import.meta.dirname, PAGE), "SEEN_KEY");
const BUILD = JSON.parse(readFileSync(new URL("version.json", import.meta.url), "utf8")).version, NEXT = BUILD + 1;
const PHONE = [390, 844], SIZES = [[412, 807], PHONE, [844, 340], [1280, 900]];
const PLAYED = { "count-ring-size": "1" }, SEEN = { ...PLAYED, [SEEN_KEY]: String(BUILD) };
const IN_SETTINGS = "#settings-sheet [data-news]";
const NEWS = "#whats-new", DONE = `${NEWS} .action`, PLAY = "#splash [data-do=play]";
const DERBY_WAIT_MS = 1500;   // from a result to the next pitch, as derby/mode.js has it

// ---- Page side ----
// Where the tab is and what is open there. It also answers on the plain file the tab was at before the game.
// `seenKey` is where the page keeps the build seen.
function look(seenKey) {
	const by = (id) => document.getElementById(id), says = by("update-says"), button = by("update");
	const shown = (part) => !!part && part.getClientRects().length > 0 && getComputedStyle(part).visibility === "visible";
	if (document.body?.dataset.loaded !== "true") return { at: by("splash") || document.readyState !== "complete" ? "on the way" : "the page before the game" };
	return {
		at: "the game", v: new URLSearchParams(location.search).get("v"), same: window.sameOpening === true,
		menu: document.body.hasAttribute("data-menu"), group: history.state?.group, mode: document.body.dataset.game, phase: window.proof?.game.phase,
		splash: !by("splash").hidden, news: by("whats-new").open, settings: by("settings-sheet").open,
		button: shown(button) ? button.textContent : null, bar: shown(by("update-bar")), says: says.hidden ? null : says.querySelector("span").textContent,
		seen: localStorage.getItem(seenKey),
	};
}
// The visible boxes, and what would take a tap just inside the top and bottom of each 44px target.
function barAt(game, update, name, number) {
	const find = (selector) => document.querySelector(selector), box = (selector) => find(selector).getBoundingClientRect();
	const buttons = [game ? "#to-menu" : "#my-player", ...(update ? ["#update"] : []), "#open-settings"];
	const places = buttons.map((selector) => {
		const { left, top, right, width, height } = box(selector), x = left + width / 2, y = top + height / 2;
		const hit = (dy) => document.elementFromPoint(x, y + dy)?.closest("button") === find(selector);
		return { selector, left, right, y, height, taps: selector === "#to-menu" || width >= 44 && hit(-21.5) && hit(21.5) };
	});
	const top = game ? "header" : "#menu-top", logo = game ? null : box(".menu .title").top;
	const fits = places.every(({ selector, left, right, height, taps, y }, i) => find(top).contains(find(selector)) && taps && left >= 0 && right <= innerWidth &&
		(!i || left > places[i - 1].right) && (game || y + 22 < logo) && (selector === "#to-menu" || height === (selector === "#update" ? 32 : 44)));
	const gear = box("#open-settings svg"), button = find("#update");
	const tools = gear.width === 33 && gear.height === 33 && !!button.getClientRects().length === update && (!update || button.textContent === "Update" && getComputedStyle(button).whiteSpace === "nowrap");
	if (game) return { fits, tools, places };
	const face = box("#my-player .face"), text = find("#my-player .nm"), clipped = text.scrollWidth > text.clientWidth;
	const words = text.textContent === (name || "Create player") && find("#my-player .no").textContent === (number ? "No. " + number : "") &&
		(!clipped || getComputedStyle(text).textOverflow === "ellipsis") && (innerWidth !== 360 || name !== "W".repeat(12) || clipped);
	const image = find("#my-player img"), plus = getComputedStyle(find("#my-player .face"), "::after").content !== "none";
	const picture = face.width === 40 && face.height === 40 && plus === !name && (name ? !image.getClientRects().length : image.naturalWidth === 176 && box("#my-player img").width === 40);
	return { fits, tools, words, picture, places, clipped, logo };
}
// Everything the park draws, one line a mesh, and the camera it is drawn with.
function parkNow() {
	const { scene, camera, renderer } = proof, meshes = [], short = (list) => [...list].map((x) => +x.toFixed(5)).join();
	scene.updateMatrixWorld(true);
	scene.traverseVisible((one) => { if (one.isMesh || one.isSprite || one.isPoints || one.isLine) meshes.push(`${one.type} ${one.geometry.attributes.position.count} ${one.count ?? ""} ${short(one.matrixWorld.elements)}`); });
	renderer.render(scene, camera);
	return { meshes: meshes.sort(), camera: { shifted: !!camera.view?.enabled, lens: short(camera.projectionMatrix.elements), place: short(camera.matrixWorld.elements) },
		drawn: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles } };
}
// Presses `selector` and counts the meshes it takes out of the scene at once. The splash's board is taken out by Play; what the press only hides
// stays in the scene, and the park comes later.
function pressTakingDown(selector) {
	const { scene } = proof, drawn = [];
	scene.traverseVisible((one) => { if (one.isMesh) drawn.push(one); });
	document.querySelector(selector).click();
	return drawn.filter((one) => { while (one.parent) one = one.parent; return one !== scene; }).length;
}
// The message, and every button it lies on. The two pills over an upright field are not needed for the next pitch: the approved picture has it over them.
function underMessage() {
	const says = document.getElementById("update-says"), r = says.getBoundingClientRect(), upright = innerWidth / innerHeight < 5 / 4;
	const buttons = [...document.querySelectorAll("header button, header select, main button, main select")].filter((e) => !says.contains(e) && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width);
	const meets = (e) => { const q = e.getBoundingClientRect(); return q.left < r.right - .5 && r.left < q.right - .5 && q.top < r.bottom - .5 && r.top < q.bottom - .5; };
	const next = buttons.filter((e) => e.matches("#action, [data-do=step]"));
	return { open: !says.hidden && r.width > 0, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, next: next.map((e) => e.textContent.trim()),
		over: buttons.filter(meets).filter((e) => !(upright && e.matches(".field-pill"))).map((e) => e.textContent.trim().slice(0, 24) || e.id) };
}
// How much of the picture is the scoreboard's lit numbers and frame.
async function litShare(png) {
	const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), sheet = new OffscreenCanvas(picture.width, picture.height), g = sheet.getContext("2d");
	g.drawImage(picture, 0, 0);
	const { data } = g.getImageData(0, 0, picture.width, picture.height);
	let lit = 0;
	for (let i = 0; i < data.length; i += 4) if (data[i] > 200 && data[i + 1] > 140 && data[i + 2] < 185 && data[i] - data[i + 2] > 60) lit++;
	return +(lit / (data.length / 4)).toFixed(4);
}
// Runs in the page before its own code: notes what it asks the site for, what it warns of and how often it means to ask. `status` answers for
// the site, and `hidden` opens the page in a tab nobody sees until showPage().
function watchAsking({ status, hidden }) {
	const asked = window.asked = [], warned = window.warned = [], every = window.every = [], { fetch, setInterval } = window, { warn } = console;
	window.fetch = (url, how) => {
		asked.push(`${String(url).split("?")[0].split("/").at(-1)} ${how?.cache}`);
		return status && String(url).startsWith("version.json") ? Promise.resolve(new Response("", { status })) : fetch(url, how);
	};
	window.setInterval = (run, ms, ...rest) => { every.push(ms); return setInterval(run, ms, ...rest); };
	console.warn = (...words) => { warned.push(words.join(" ")); warn(...words); };
	if (!hidden) return;
	let away = true;
	Object.defineProperty(document, "hidden", { configurable: true, get: () => away });
	window.showPage = () => { away = false; document.dispatchEvent(new Event("visibilitychange")); };
}
// The page's own code for a waiting version, watching from an address of `protocol`: what it asks for.
function watchFrom(source, protocol) {
	const asked = [], place = { protocol, href: location.href };
	new Function("location", "fetch", "setInterval", "$", "VERSION", "VERSION_CHECK_MS", "versionName", "menu", "mode", "game", "derbyMode", "returning", `${source}\nupdates.watch();`)(
		place, (url) => { asked.push(url.split("?")[0]); return new Promise(() => {}); }, () => asked.push("again later"), (id) => document.getElementById(id), 1, 1, String, { open: true }, "live", { phase: "ready" }, {}, false);
	return asked;
}

// ---- The spec ----
export async function newsSpec({ testPage, baseUrl, pageFile, go, refresh, evaluate, call, untilCity, changeSize, shot, derbyPitch, setSite }) {
	const only = option("only")?.split(","), failed = [];
	const run = (code, ...args) => evaluate(`(${code})(${args.map((arg) => JSON.stringify(arg)).join()})`);
	const see = () => run(look, SEEN_KEY);
	const row = (id, name, ok, saw) => {
		console.log(`NEWS ${ok ? "PASS" : "FAIL"} ${id} ${name} | ${JSON.stringify(saw)}`);
		if (!ok) failed.push(`${id} ${name}`);
	};
	// What look() sees once `test` holds, or after `most` ms. While the tab goes to another page there is nothing to look at.
	async function settled(test, most = 6000) {
		let saw = null;
		for (const from = Date.now(); Date.now() - from < most; await sleep(60)) {
			try { saw = await see(); } catch { continue; }
			if (test(saw)) return saw;
		}
		return saw;
	}
	const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
	const touch = async ({ x, y }) => {
		await call("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
		await call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
		await sleep(120);
	};
	const middleOf = (selector) => evaluate(`(r=>({x:r.left+r.width/2,y:r.top+r.height/2}))(document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect())`);
	const touchOn = async (selector) => touch(await middleOf(selector));
	const press = async (key, keyCode) => { for (const type of ["rawKeyDown", "keyUp"]) await call("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: keyCode }); };
	const back = () => evaluate("history.back()").catch(() => {});   // the page may go before it answers

	// A new opening on a device that keeps only `kept`, with one plain file behind it in the tab. `site` is the newest version there is.
	async function open(kept, { query = `?v=${BUILD}`, site = BUILD } = {}) {
		setSite(site);
		await call("Page.navigate", { url: `${baseUrl}/site/version.json` });
		await settled(({ at }) => at === "the page before the game");
		await evaluate(`localStorage.clear();for(const [key,value] of Object.entries(${JSON.stringify(kept)}))localStorage.setItem(key,value)`);
		await go(testPage + query, { park: null });
		await evaluate("window.sameOpening=true");
		if (site !== BUILD) await settled(({ button }) => button !== null);
	}
	// An opening with no splash over it has its park coming: it is waited for, with its city. None stands while the splash is open.
	const parkStood = () => untilCity(() => evaluate("!!proof.parkScene.shown && !proof.parkCity.isMissing"), "The park did not come on, with its city");
	const count = "#main-modes [data-group=count]";
	async function play(mode) {
		await parkStood();   // a pitch asked for before the park stands is not the one a player would get
		if (mode === "slow") await click(count);
		if (mode === "live") await click("#main-modes [data-group=swing]");
		await click(`.menu .modes:not([hidden]) [data-mode=${mode}]`);
		if (mode === "derby") await click("#hitter-sheet [data-do=start]");
		await evaluate("kit.stop();proof.derbyMode.cancel()");
		// The derby's own first pitch is thrown at once; the round is between pitches after it.
		if (mode === "derby") await pitch({ dx: 0, dy: 0, ms: 0 });
	}
	const pitch = (tap) => evaluate(`(${derbyPitch})(${JSON.stringify(tap)})`);
	const finishRound = () => evaluate(`(()=>{const pitch=${derbyPitch};for(let i=0;i<20&&!proof.derbyMode.finished;i++)pitch({dx:0,dy:0,ms:-90});return proof.derbyMode.finished})()`);
	const stillMotion = (on) => call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: on ? "reduce" : "no-preference" }] });

	const CASES = {
		async BAR() {
			const folder = option("out");
			if (!folder) throw Error("BAR needs --out=<folder>");
			const { BATS, DEFAULT_LOOK, SAVE_KEY, SAVE_VERSION, toText } = await import("./player/player.mjs");
			const capture = (key) => shot(key, join(folder, key + ".png"));
			await stillMotion(true);
			for (const [state, name, number] of [["new", "", null], ["made", "Test", 24], ["long", "Championship", 88], ["wide", "W".repeat(12), 88], ["game", "", null]]) {
				const game = state === "game", update = state !== "made", kept = { ...SEEN };
				if (name) kept[SAVE_KEY] = JSON.stringify({ version: SAVE_VERSION, active: "a", players: [{ id: "a", name, number, bats: BATS, look: toText(DEFAULT_LOOK) }] });
				await open(kept, { site: update ? NEXT : BUILD });
				if (game) await play("slow");
				else await parkStood();
				if (name) await untilCity(() => evaluate("!!document.querySelector('#my-player canvas[data-drawn]')"), "No face for " + state);
				for (const [width, height] of [[411, 741], [741, 411], [360, 640]]) {
					await changeSize(width, height);
					const key = `bar-${state}-${width}x${height}`;
					await capture(key);
					const saw = await run(barAt, game, update, name, number);
					row("BAR", key, saw.fits && saw.tools && (game || saw.words && saw.picture), saw);
				}
				if (state === "wide") for (const id of ["my-player", "update", "open-settings"]) {
					await press("Tab", 9);
					const focus = await evaluate("((e)=>[e.id,e.matches(':focus-visible'),getComputedStyle(e).outlineStyle,parseFloat(getComputedStyle(e).outlineWidth)])(document.activeElement)");
					row("BAR", "Tab shows focus on " + id, focus[0] === id && focus[1] && focus[2] !== "none" && focus[3] > 0, focus);
					await capture("bar-focus-" + id);
				}
			}
			await stillMotion(false);
		},
		async C6() {
			await stillMotion(true);   // else the menu's camera drifts
			await open(SEEN);
			await parkStood();
			const plain = await run(parkNow);
			await open(PLAYED);
			const during = await run(parkNow);
			const board = await evaluate(`(${pressTakingDown})(${JSON.stringify(PLAY)})`);
			await parkStood();
			const after = await run(parkNow), extra = after.meshes.filter((one) => !plain.meshes.includes(one));
			row("C6", "the splash puts its scoreboard up, and the camera turns to it", board > 0 && during.camera.shifted, { board, shifted: during.camera.shifted });
			row("C6", "after Play the park has the meshes of an opening without it", JSON.stringify(after.meshes) === JSON.stringify(plain.meshes) && JSON.stringify(after.drawn) === JSON.stringify(plain.drawn),
				{ plain: [plain.meshes.length, plain.drawn], after: [after.meshes.length, after.drawn], extra: extra.slice(0, 2) });
			row("C6", "after Play the camera is the menu's", JSON.stringify(after.camera) === JSON.stringify(plain.camera), { plain: plain.camera, after: after.camera });
			await stillMotion(false);
		},
		async C8() {
			await open(PLAYED);
			await touchOn("#splash [data-news]");
			let there = await settled(({ news }) => news);
			await back();
			let now = await settled(({ news }) => !news);
			row("C8", "Back goes from What's New to the splash", there.news && now.splash === true && !now.news && now.same, [there, now]);
			if (!now.same) return;   // the tab has left the game: there is nothing to press
			for (const [way, leave] of [["Done", () => touchOn(DONE)], ["Escape", () => press("Escape", 27)]]) {
				await click("#splash [data-news]");
				await leave();
				now = await settled(({ news }) => !news);
				const step = await evaluate("!!history.state?.news").catch(() => "gone");
				row("C8", `${way} returns to the splash and takes the step out of the history`, now.splash && !now.news && now.same && step === false, [now, step]);
			}
			await click(PLAY);
			await click("#open-settings");
			await click(IN_SETTINGS);
			there = await settled(({ news }) => news);
			await back();
			now = await settled(({ news }) => !news);
			row("C8", "Back goes from What's New to Settings", there.news && now.settings === true && !now.news && now.same, [there, now]);
			await back();
			now = await settled(({ settings }) => !settings);
			row("C8", "and from Settings to the main menu", now.menu === true && now.settings === false && now.same, now);
			await open(SEEN);
			await click("#open-settings");
			await click(IN_SETTINGS);
			await refresh();
			now = await settled(({ news }) => news, 1500);
			row("C8", "a reload opens What's New over Settings again", now.news === true && now.settings && !now.splash, now);
			await evaluate(`localStorage.removeItem(${JSON.stringify(SEEN_KEY)})`);
			await refresh();
			now = await settled(({ news, splash }) => !news && splash, 1500);
			const step = await evaluate("!!(history.state?.news || history.state?.settings)");
			row("C8", "a splash that is due comes first", now.splash === true && !now.news && !step, [now, step]);
		},
		async C9() {
			await open(SEEN, { site: NEXT });
			const before = await see();
			await touchOn("#update");
			let now = await settled(({ same, v }) => !same && v === String(NEXT));
			row("C9", "on the main menu one tap updates", before.button === "Update" && now.v === String(NEXT) && !now.same && now.menu, [before, now]);
			for (const mode of ["derby", "live", "slow"]) {
				if (mode === "derby" && process.argv.includes("--skip-derby")) continue;
				const words = mode === "derby" ? "Finish your round first. The Update button appears after your last out." : "Finish your game first. Then tap the logo and Update.";
				await open(SEEN, { site: NEXT });
				await play(mode);
				const between = await see(), place = await middleOf("#update");
				await touchOn("#update");
				await sleep(700);   // long enough for a step back and a new address
				now = await settled(({ says }) => says !== null, 1500);
				row("C9", `in ${mode} a tap keeps the page and says where the update starts`, between.button === "Update" && now.same && now.mode === mode && !now.menu && now.v === String(BUILD) && now.says === words, [between.button, now]);
				const arrow = await evaluate(`(()=>{
					const says = document.getElementById("update-says"), tip = getComputedStyle(says, "::before");
					return tip.display === "none" ? null : says.getBoundingClientRect().right - parseFloat(tip.right) - parseFloat(tip.width) / 2;
				})()`);
				row("C9", `in ${mode} the message points at Update`, arrow !== null && Math.abs(arrow - place.x) < 12, [arrow, place]);
				row("T25", `in ${mode} the bar that updates is absent between pitches, with the message open too`, between.bar === false && now.bar === false, [between, now]);
				if (!now.same) continue;
				await evaluate("proof.startPitch();kit.stop()");
				const during = await see(), kept = await middleOf("#update");
				row("C9", `in ${mode} the button is out of sight during a pitch, its place kept, and the message closes`, during.phase === "windup" && during.button === null && during.says === null && during.bar === false && kept.x === place.x && kept.y === place.y, [during, place, kept]);
			}
			await open(SEEN, { site: NEXT });
			await play("live");
			await click("#update");
			const opened = await see();
			await click("#to-menu");
			const picker = await settled(({ menu, group, says }) => menu && group === "swing" && says === null, 1500);
			await click("#swing-practice [data-back]");
			now = await settled(({ menu, button }) => menu && button === "Update", 1500);
			row("C9", "the logo closes the message and Back from the picker brings back the update button", opened.says !== null && picker.group === "swing" && picker.says === null && now.menu && now.button === "Update", [opened.says, picker, now]);
		},
		async C10() {
			await open(SEEN, { site: NEXT });
			await play("derby");
			// One more pitch, and this time the page's own clock goes on to the next.
			await evaluate(`(()=>{const {derbyMode}=proof,{cancel}=derbyMode;derbyMode.cancel=()=>{};try{(${derbyPitch})(null)}finally{derbyMode.cancel=cancel}
				window.lastPitch=proof.game.pitch;window.pressed=[];for(const type of ['pointerdown','click'])addEventListener(type,({target})=>pressed.push(type+' '+(target.closest('[id]')?.id)),true);
				document.getElementById('update').click()})()`);
			const newPitch = () => evaluate("proof.game.pitch!==lastPitch");
			await sleep(2.5 * DERBY_WAIT_MS);
			const waited = await see(), thrown = await newPitch();
			row("C10", "no pitch comes while the message is open, and it stays", waited.says !== null && waited.phase === "review" && !thrown, [waited, { thrown }]);
			const at = await middleOf("#camera-pill"), under = await evaluate(`document.elementsFromPoint(${at.x},${at.y}).map(e=>e.closest('[id]')?.id)`), view = await evaluate("document.getElementById('camera-pill').getAttribute('aria-expanded')");
			await evaluate("pressed.length=0");
			await touch(at);
			const pressed = await evaluate("pressed"), after = await see(), viewAfter = await evaluate("document.getElementById('camera-pill').getAttribute('aria-expanded')");
			row("C10", "a touch on it closes it and presses nothing under it", under.includes("camera-pill") && after.says === null && pressed.length > 0 && pressed.every((one) => one.endsWith(" update-says")) && view === viewAfter && !await newPitch(), { under: [...new Set(under)], pressed, after });
			let came = false;
			for (const from = Date.now(); !came && Date.now() - from < 3 * DERBY_WAIT_MS; await sleep(60)) came = await newPitch();
			row("C10", "then the next pitch comes by itself", came, came);
		},
		async C11() {
			for (const mode of ["derby", "live", "slow"]) {
				await changeSize(...PHONE);
				await open(SEEN, { site: NEXT });
				await play(mode);
				for (const state of mode === "derby" ? ["after a pitch"] : ["before a pitch", "after a pitch"]) {
					if (state === "after a pitch" && mode !== "derby") await evaluate("kit.sim(true)");
					await click("#update");
					for (const [width, height] of SIZES) {
						await changeSize(width, height, 1);
						await sleep(250);
						const saw = await run(underMessage);
						row("C11", `${mode} ${state} at ${width}x${height}: the message covers no button`, saw.open && saw.inside && saw.next.length > 0 && !saw.over.length, saw);
					}
					await click("#update");
				}
			}
			await changeSize(...PHONE);
		},
		async C13() {
			await open(SEEN, { site: NEXT });
			await play("derby");
			const over = await finishRound(), before = await settled(({ bar }) => bar, 1500);
			await touchOn("#update-bar button");
			let now = await settled(({ same, v }) => !same && v === String(NEXT));
			row("C9", "after the last out the bar updates, and the button is gone", over && before.bar && before.button === null && !now.same && now.v === String(NEXT), [over, before, now]);
			await sleep(400);
			await back();
			now = await settled(({ at }) => at === "the page before the game", 3000);
			row("C13", "Back after an update from a mode does not find the old version", now.at === "the page before the game", now);
			await open(SEEN, { site: NEXT });
			await click(count);
			await touchOn("#update");
			const updated = await settled(({ same, v, at }) => at === "the game" && !same && v === String(NEXT));
			await back();
			now = await settled(({ at }) => at === "the page before the game", 3000);
			row("C13", "nor after one from the menu's second page", updated.v === String(NEXT) && now.at === "the page before the game", [updated, now]);
			for (const [name, way, tap] of [["two quick taps on the menu's second page", () => click(count), "document.getElementById('update').click();document.getElementById('update').click()"],
				["the logo and Update at once", () => play("slow"), "document.getElementById('to-menu').click();document.getElementById('update').click()"]]) {
				await open(SEEN, { site: NEXT });
				await way();
				await evaluate(tap).catch(() => {});   // the page may go before it answers
				await sleep(700);
				now = await settled(({ same, v, at }) => at === "the game" && !same && v === String(NEXT));
				row("T30", `${name}: one update`, now?.v === String(NEXT) && now.menu, now);
			}
		},
		async T24() {
			// Read the dialogs and the step together. Its number changes once the tab has more steps than Chrome keeps (50).
			const here = () => evaluate(`({ ...(${look})(${JSON.stringify(SEEN_KEY)}), step: navigation.currentEntry.key, dim: document.body.hasAttribute('data-settings') })`);
			const ESCAPE = () => press("Escape", 27);
			const quick = () => Promise.all([ESCAPE(), ESCAPE()]);
			for (const [name, opener, done] of [["news", IN_SETTINGS, DONE], ["settings", "#open-settings", "#settings-done"]]) {
				const leaves = { Done: () => touchOn(done), Escape: ESCAPE, Back: back };
				const reloadEscape = async () => { await refresh(); const before = await settled((saw) => saw[name], 1500); await ESCAPE(); return before; };
				const ways = { ...leaves, "two quick Escapes": quick, "a reload and an Escape": reloadEscape };
				for (const [way, close] of Object.entries(ways)) {
					await open(SEEN);
					// Real taps: one Escape closes every dialog that a page opened without one.
					const both = name === "news" && close === reloadEscape, menuStep = (await here()).step, wrong = [];
					const openSettings = async () => {
						await touchOn("#open-settings");
						const now = await here();
						if (!now.settings || now.news || !now.step || now.step === menuStep) throw Error(`Settings did not open on its own step: ${JSON.stringify(now)}`);
						return now.step;
					};
					let start = name === "news" ? await openSettings() : menuStep;
					// Closed, and the tab at the step it was opened from.
					const closed = async (act) => {
						let saw = null;
						for (const from = Date.now(); Date.now() - from < 1500; await sleep(60)) {
							saw = await here().catch(() => null);
							if (saw?.[name] !== false || !saw.step) continue;
							if (saw.settings === (name === "news" && !both) && saw.step === start) return "";
							// The second Escape may reach Settings too. The next opening then starts from a fresh step.
							if (name === "news" && act === quick && saw.settings === false && saw.menu && !saw.splash && !saw.dim && saw.step === menuStep) {
								start = await openSettings();
								return "";
							}
						}
						return JSON.stringify(saw);
					};
					if (both) {
						start = menuStep;
						await touchOn(opener);
						const before = await close(), left = await closed(), now = await here();
						await touchOn("#open-settings");
						const next = await settled((saw) => saw.settings, 1500);
						row("T24", `news: after ${way} both dialogs are closed on the main menu, no data-settings, and the cog opens Settings`,
							before.news && before.settings && start && !left && now.menu && !now.splash && !now.dim && next.settings && !next.news, { before, left, now, next });
						continue;
					}
					for (const [leave, go] of Object.entries(leaves)) {
						for (const [what, act] of [[way, close], [`then ${leave}`, go]]) {
							await touchOn(opener);
							const opened = await settled((saw) => saw[name], 1500);
							if (!opened?.[name]) { wrong.push(`${what}: ${name} did not open`); break; }
							await act();
							const left = await closed(act);
							if (left) { wrong.push(`${way}, then ${leave}: ${what} left ${left}, expected step ${start}`); break; }
						}
						if (wrong.length) break;   // from here on it does not start clean
					}
					row("T24", `${name}: after ${way} the next opening closes with Done, Escape and Back, no step left behind`, !wrong.length, wrong);
				}
			}
		},
		async S6() {
			await open({ ...PLAYED, [SEEN_KEY]: String(BUILD - 3) });
			const saw = await evaluate(`({splash:!document.getElementById('splash').hidden,says:document.querySelector('#splash .kicker').textContent,title:document.querySelector('#splash h2').textContent,lines:document.querySelectorAll('#splash li').length})`);
			await click("#splash [data-news]");
			const list = await evaluate(`[...document.querySelectorAll('${NEWS} .release')].map(e=>({build:+e.dataset.build,open:e.open,title:e.querySelector('.name').textContent}))`), builds = list.map(({ build }) => build);
			row("S6", "three versions skipped: the splash has the newest only", saw.splash && saw.says === `Updated to 0.${builds[0]}.0` && saw.title === list[0].title && saw.lines > 0 && saw.lines <= 4, saw);
			row("S6", "What's New has the skipped ones too, the newest open", [BUILD, BUILD - 1, BUILD - 2].every((build) => builds.includes(build)) && list.every(({ open }, i) => open === (i === 0)), builds);
			await click(DONE);
			await settled(({ news }) => !news);
			await click(PLAY);
			await refresh();
			const now = await see();
			row("S6", "after Play this build is the one seen, and a reload has no splash", now.seen === String(BUILD) && now.splash === false, now);
		},
		async T14() {
			await open({}, { query: "?mode=slow" });
			const first = await see(), saved = await evaluate("Object.keys(localStorage).sort()");
			await go(`${testPage}?v=${BUILD}`, { park: null });
			const now = await see();
			row("T14", "a new player who opened a mode first has no splash on the menu", first.mode === "slow" && first.seen === String(BUILD) && saved.includes("count-last-pitcher") && now.menu && now.splash === false, [saved, now]);
		},
		async T18() {
			const LIT = .01;   // the numbers and the frame are 2 to 6 percent of it; a park without the scoreboard has next to none
			const boardAt = () => evaluate("(r=>({x:r.x,y:r.y,width:r.width,height:r.height,scale:1}))(document.querySelector('#splash .spot').getBoundingClientRect())");
			const boardShare = async () => {
				await sleep(500);
				const clip = await boardAt();
				return run(litShare, (await call("Page.captureScreenshot", { format: "png", clip })).data);
			};
			for (const still of [true, false]) {
				await stillMotion(still);
				await changeSize(...PHONE);
				await open(PLAYED);
				const first = await boardShare();
				await changeSize(PHONE[1], PHONE[0]);
				const turned = await boardShare();
				await changeSize(...PHONE);
				const turnedBack = await boardShare();
				await evaluate("window.lost=proof.renderer.getContext().getExtension('WEBGL_lose_context');lost.loseContext()");
				await sleep(300);
				await evaluate("lost.restoreContext()");
				const restored = await boardShare(), saw = { first, turned, turnedBack, restored };
				row("T18", `the scoreboard is drawn on show, after two turns of the phone and after a lost graphics context, ${still ? "with reduced motion" : "with the park moving"}`, Object.values(saw).every((share) => share > LIT), saw);
			}
			await stillMotion(false);
			await evaluate("proof.renderer.domElement.style.visibility='hidden'");
			const without = await boardShare();
			row("T18", "with the park's canvas away that place has no scoreboard", without < LIT, without);
		},
		async T19() {
			await call("Emulation.setFocusEmulationEnabled", { enabled: true });
			await open(PLAYED);
			const place = () => evaluate("(e=>e===document.body?'nothing':e.closest('#splash')?'splash: '+e.textContent.trim():'BEHIND: '+(e.id||e.textContent.trim()))(document.activeElement)");
			const first = await evaluate("document.activeElement.dataset.do"), stops = [];
			// Where a menu sign or a button of the header lies under the splash, a finger's width off the splash's own buttons: a tap near one presses it.
			const points = await evaluate(`[...document.querySelectorAll('.menu button, header button, #action')].map(e=>e.getBoundingClientRect()).filter(r=>r.width).flatMap(r=>[.1,.5,.9].map(part=>({x:r.x+r.width*part,y:r.y+r.height/2})))
				.filter(({x,y})=>x>0&&y>0&&x<innerWidth&&y<innerHeight&&![...document.querySelectorAll('#splash button')].map(e=>e.getBoundingClientRect()).some(r=>x>r.left-30&&x<r.right+30&&y>r.top-30&&y<r.bottom+30))`);
			await evaluate("window.pressed=[];addEventListener('click',({target})=>{if(!target.closest?.('#splash'))pressed.push(target.id||target.tagName)},true)");
			for (const point of points) await touch(point);
			const now = await see(), pressed = await evaluate("pressed");
			row("T19", "a tap where the menu's buttons lie reaches none of them", points.length > 1 && !pressed.length && now.splash && now.menu && !now.settings && !now.news && now.same, { taps: points.length, pressed, now });
			await evaluate(`document.querySelector(${JSON.stringify(PLAY)}).focus()`);
			for (let i = 0; i < 6; i++) { await press("Tab", 9); stops.push(await place()); }
			row("T19", "the focus starts on Play and Tab stays in the splash", first === "play" && stops.some((stop) => stop.startsWith("splash")) && !stops.some((stop) => stop.startsWith("BEHIND")), { first, stops });
			await press("Escape", 27);
			const escaped = await see();
			row("T19", "Escape leaves the splash open and nothing seen", escaped.splash === true && escaped.seen !== String(BUILD), escaped);
		},
		async T20() {
			const visible = (selector) => evaluate(`[...document.querySelectorAll('${selector}')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim())`);
			for (const [who, kept] of [["new", {}], ["returning", SEEN]]) {
				await open(kept);
				const corner = await visible("#menu-top [data-version], #menu-top [data-news]"), now = await see();
				row("T20", `the ${who} player's menu has no version or What's New`, now.menu && !now.splash && !corner.length, [now, corner]);
				await click("#open-settings");
				const sheet = await visible("#settings-sheet [data-version], #settings-sheet [data-news]");
				row("T20", "Settings shows the version and What's New", sheet.join("/") === `0.${BUILD}.0/What’s New`, sheet);
				await back();
				await settled(({ settings }) => !settings);
			}
			await play("slow");
			const header = await visible("header #version");
			row("T20", "a game still shows the version", header.join() === `0.${BUILD}.0`, header);
		},
		async T22() {
			const watched = async (how, act) => {
				const { identifier } = await call("Page.addScriptToEvaluateOnNewDocument", { source: `(${watchAsking})(${JSON.stringify(how)})` });
				try { return await act(); } finally { await call("Page.removeScriptToEvaluateOnNewDocument", { identifier }); }
			};
			const asking = () => evaluate("({asked,warned,every,button:!document.getElementById('update').hidden})"), VERSION_ASK = "version.json no-store";
			const checks = ({ asked }) => asked.filter((one) => one === VERSION_ASK).length;
			await watched({ hidden: true }, async () => {
				await open(SEEN);
				await sleep(400);
				const away = await asking();
				await evaluate("showPage()");
				await sleep(400);
				const seen = await asking();
				row("T22", "a hidden page does not ask, and asks when it is shown", checks(away) === 0 && checks(seen) === 1, [away, seen]);
			});
			await watched({ status: 500 }, async () => {
				await open(SEEN);
				await sleep(400);
				const saw = await asking(), about = saw.warned.filter((words) => words.includes("newest version"));
				const minutes = Number(readFileSync("page/main/version.js", "utf8").match(/VERSION_CHECK_MS = ([\d_]+)/)[1].replaceAll("_", ""));
				row("T22", "a failed check only warns, and the page asks again later", checks(saw) === 1 && about.length === 1 && !saw.button && saw.every.includes(minutes), saw);
			});
			await watched({}, async () => {
				await open(SEEN);
				await evaluate("history.pushState(null,'','/proof/slow.html')");
				await go(`${testPage}?v=${BUILD}&again=1`, { park: null });
				await sleep(400);
				const saw = await asking();
				row("T22", "the old Work the Count page behind it is saved again", saw.asked.includes("slow.html reload"), saw);
			});
			const [source] = readFileSync(pageFile, "utf8").replaceAll("\r\n", "\n").match(/^const updates = \(\(\) => \{[\s\S]*?^\}\)\(\);$/m) ?? [];
			const [file, site] = [await run(watchFrom, source, "file:"), await run(watchFrom, source, "https:")];
			row("T22", "a page opened from a file asks nobody", !file.length && site.includes("version.json") && site.includes("again later"), { file, site });
		},
	};
	const unknown = (only ?? []).filter((id) => !Object.hasOwn(CASES, id));
	if (unknown.length) throw Error(`--only=${unknown.join()}: the cases are ${Object.keys(CASES).join()}`);
	for (const [id, prove] of Object.entries(CASES)) {
		if (only ? !only.includes(id) : id === "BAR") continue;
		await changeSize(...PHONE);
		try { await prove(); } catch (error) {
			console.log(`NEWS BROKE ${id} | ${error.message}`);
			failed.push(`${id} broke`);
		}
	}
	setSite(undefined);
	if (failed.length) throw Error(`news failed: ${failed.join("; ")}`);
}

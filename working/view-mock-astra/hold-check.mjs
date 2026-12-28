// node hold-check.mjs [page]: holding to load a swing: what a press's length makes of it, what the page's own pointer
// functions do with a press, a slide and a letting go, what the ring draws, and the ring's kept size.
import vm from "node:vm";
import { readText } from "./read-text.mjs";
import { argPage, checker, loadPage, pageDecl } from "./tl-blocks.mjs";

const PAGE = argPage(), { TL, Hold, RingSize } = loadPage(["tl-physics", "tl-play", "hold", "ring-size"], PAGE);
const { check, passed, failures } = checker();
const row = (name, ok, seen) => check(name, ok, ok ? "" : JSON.stringify(seen));
const quiet = (make) => { const { warn } = console, said = []; console.warn = (text) => said.push(text); try { return [make(), said.length]; } finally { console.warn = warn; } };

// ---- The levels ----
for (const [ms, want] of [[0, "contact"], [149.9, "contact"], [150, "normal"], [499.9, "normal"], [500, "power"], [5000, "power"]]) {
	row(`${ms} ms is ${want}`, Hold.level(ms) === want, Hold.level(ms));
}
for (const [ms, want] of [[-5, 0], [0, 0], [125, .25], [300, .6], [500, 1], [5000, 1]]) {
	row(`${ms} ms fills ${want} of the ring`, Math.abs(Hold.fill(ms) - want) < 1e-12, Hold.fill(ms));
}
for (const [name, share] of [["contact", .75], ["normal", 1], ["power", 1.35]]) {
	row(`a ${name} swing counts ${share} of an aim miss`, Hold.SWINGS[name].share === share && Hold.SWINGS[name].type === name, Hold.SWINGS[name]);
}

// ---- The press, through the page's own functions ----
// The canvas is 100 px square and a pixel is a point: the touch area is x 20 to 80. The pitch leaves his hand at 1000 ms and
// takes 400, so swings count from 1000 up to 1440 (LATE_TAP_MS 90 less the bat's 50).
const text = readText(PAGE);
function source(name) {
	const found = text.match(new RegExp(`^(?:function ${name}\\([\\s\\S]*?^\\}|(?:const|let) ${name}\\s*=.*)$`, "m"));
	if (!found) {
		throw new Error(`${PAGE} has no top-level ${name}`);
	}
	return found[0];
}
function field({ mode = "live", phase = "windup", holding = mode === "live" } = {}) {
	const swings = [], pitch = { windupAt: 400, stretch: 1, flightMs: 400, bestMs: 10, crossing: { x: 50 } };
	const pointers = {}, events = {}, documentEvents = {};
	let captured = null;
	const scope = { Math, Infinity, TL, Hold, swings, mode, preset: "A", LATE_TAP_MS: 90, CONTACT_POSE_MS: 50, WAY_OFF_MS: 65, abs: Math.abs,
		game: { phase, pitch, swing: null }, settings: { open: false }, stepOut: { open: false }, speedTest: { running: false }, holdControls: () => holding, hittingChoice: { isNew: false },
		aimChoice: { isAutomatic: false },   // a tap is aimed where it lands; a hold never asks
		derbyMode: { exitShare: 1 },
		seed: "hold-check", seededRandom: () => () => .5, BATTER: {},
		autoAim: (crossing, batter, share) => ({ x: crossing.x, share }),
		battingOptions: { swing: mode === "derby" ? "power" : "normal", hit: { launch: 17, aimUpIn: 0, meetMs: 0 } },
		document: { hidden: false, addEventListener(name, fn) { documentEvents[name] = fn; } },
		addEventListener(name, fn) { events[name] = fn; }, syncPitchPause() {},
		canvas: { getBoundingClientRect: () => ({ left: 10, top: 20 }),
			addEventListener(name, fn) { pointers[name] = fn; },
			setPointerCapture(id) { captured = id; }, hasPointerCapture: (id) => captured === id, releasePointerCapture() { captured = null; } },
		platePoint: ({ clientX, clientY }) => ({ x: clientX - 10, y: clientY - 20 }), inTouchArea: ({ x }) => x >= 20 && x <= 80,
		pointerTime: ({ timeStamp }) => timeStamp, sinceRelease: (p, time) => time - p.releaseAt, drawOverlay() {},
		swingScales: { tap: .5, slide: .25 }, slowMode: { press() { swings.push("slow"); } },
		judgeSwing: (p, point, ms, scales, { type }) => ({ ...point, ms, tap: scales.tap, slide: scales.slide, type }),
		startSwing(p, swing) { scope.game.swing = swing; swings.push(swing); } };
	vm.createContext(scope);
	const wiring = text.match(/^ui\.action\.onclick=advance;\n([\s\S]*?)^\/\/ A long press/m)[1];
	vm.runInContext(["canvasPoint", "hold", "lastSwingAt", "canSwing", "timingOf", "AUTO_AIM", "missForTiming", "autoAimShare", "countedShare", "swingAim", "swingFrom", "handlePointer", "isHolding", "moveHold", "endHold", "cancelHold", "dropHold", "letGo", "pitchWaiting"].map(source).join("\n") + "\n" + wiring, scope);
	const event = (name, x, timeStamp, more) => pointers[name]?.({ isPrimary: true, button: 0, pointerId: 1, clientX: x + 10, clientY: 70, timeStamp, ...more });
	return { swings, game: scope.game, held: () => vm.runInContext("hold", scope),
		capture: () => captured, settings: scope.settings, blur: () => events.blur?.(),
		hide() { scope.document.hidden = true; documentEvents.visibilitychange?.(); },
		show() { scope.document.hidden = false; documentEvents.visibilitychange?.(); },
		release() { pitch.releaseAt = 1000; scope.game.phase = "flight"; return this; },
		down: (x, at, more) => event("pointerdown", x, at, more), move: (x, at, more) => event("pointermove", x, at, more),
		up: (x, at, more) => event("pointerup", x, at, more), cancel: (x, at) => event("pointercancel", x, at),
		lose(x, at) { captured = null; event("lostpointercapture", x, at); } };
}
const thrown = () => field().release();
// How much of a hold's miss counts here: the .5 a tap counts, and AUTO_AIM_REST (derby-rows.mjs) of the other half. Worked out by hand.
const HOLD_COUNTS = .575;
const LATE = 1425;   // 65 ms late: the bat is there at 1475 and the swing is best 10 ms after the ball, at 1410, and the page's aim has all of its miss
// How long a press is held, ms, the swing it is, and the share of the page's miss that swing has.
const LEVELS = [[80, "contact", .75], [300, "normal", 1], [600, "power", 1.35]];
for (const [held, type, share] of LEVELS) {
	const f = thrown();
	f.down(50, LATE - held);
	const before = f.swings.length;
	f.up(50, LATE);
	const [swing] = f.swings;
	row(`let go after ${held} ms: one ${type} swing, at the letting go`, before === 0 && f.swings.length === 1 && swing.type === type && swing.ms === 425 && swing.heldMs === held && Math.abs(swing.tap - HOLD_COUNTS) < 1e-12 && swing.share === share && swing.slide === .25, f.swings);
}
let f = field();
f.down(30, 700); f.release(); f.move(45, 1200);
const followed = { ...f.held() };
f.up(60, 1350);
row("pressed in the windup, slid, let go in the flight: the ring follows, and aim stays automatic", f.swings[0]?.x === 50 && f.swings[0].type === "power" && followed.x === 45 && followed.y === 50 && f.held().x === 60, [f.swings, followed]);
f = field();
f.down(50, 500); f.up(50, 900);
const early = f.swings.length;
f.release(); f.down(50, 1200); f.up(50, 1400);
row("let go in the windup is no swing, and he can press again", early === 0 && f.swings.length === 1, f.swings);
f = thrown(); f.down(50, 1100); f.up(50, 1440);
row("let go when it is past is no swing", f.swings.length === 0 && f.held().until === 1440, f.swings);
f = thrown(); f.down(50, 1100); f.up(50, 1439);
row("and 1 ms sooner it is one", f.swings.length === 1, f.swings);
f = thrown(); f.down(50, 1100); f.up(90, 1350);
row("letting go off the zone still swings with auto-aim", f.swings.length === 1 && f.swings[0].x === 50, f.swings);
f = thrown(); f.down(50, 1100); f.cancel(50, 1300); f.up(50, 1350);
row("a press the phone takes away is no swing", f.swings.length === 0 && f.held().until === 1300, f.swings);
f = thrown(); f.down(90, 1100); f.up(50, 1350);
row("a press that starts off the zone loads a swing", f.swings.length === 1 && f.held().from === 1100, f.swings);
f = field({ phase: "review" }); f.down(50, 100); f.game.phase = "windup"; f.release(); f.up(50, 1350);
row("nor one from before the windup", f.swings.length === 0 && f.held() === null, f.swings);
f = thrown(); f.down(50, 1100); f.game.pitch = { ...f.game.pitch }; f.up(50, 1350);
row("nor one made for another pitch", f.swings.length === 0, f.swings);
f = thrown(); f.down(50, 1100, { isPrimary: false, pointerId: 2 }); const second = f.held(); f.down(50, 1150); f.up(50, 1300, { pointerId: 2 });
row("only the first finger counts", second === null && f.swings.length === 0 && f.held().until === null, f.swings);
f = thrown(); f.down(50, 1100, { pointerType: "touch" });
f.down(60, 1150, { pointerType: "mouse", pointerId: 2 }); f.up(60, 1300, { pointerId: 2 }); f.up(50, 1350);
row("a primary mouse press cannot replace an active touch", f.swings.length === 1 && f.swings[0].x === 50, f.swings);
f = thrown(); f.down(50, 399); f.up(50, 1350);
row("a queued press stamped before the windup does not count", f.held() === null && f.swings.length === 0, f.swings);
f = thrown(); f.down(50, 1100, { pointerType: "mouse" });
f.move(55, 1300, { pointerType: "mouse", button: 0, buttons: 2 }); f.up(70, 1350, { pointerType: "mouse", button: 2 });
row("letting go of the left button swings even if the right button is still down", f.swings.length === 1 && f.swings[0].x === 50 && f.swings[0].ms === 300 && f.held().x === 55, f.swings);
f = thrown(); f.down(50, 1100); f.lose(0, 1220); f.up(50, 1300);
const afterLoss = f.swings.length;
f.down(50, 1300); f.up(50, 1350);
row("losing pointer capture cancels the hold and frees the next press", afterLoss === 0 && f.swings.length === 1, f.swings);
for (const interrupted of ["blur", "hide"]) {
	f = thrown(); f.down(50, 1100); f[interrupted]();
	const cleared = f.capture() === null && f.held() === null;
	f.show(); f.up(50, 1300); f.down(50, 1300); f.up(50, 1350);
	row(`${interrupted} drops the captured hold without a swing`, cleared && f.swings.length === 1 && f.swings[0].ms === 350, f.swings);
}
f = thrown(); f.settings.open = true; f.down(50, 1100); f.up(50, 1350);
row("a new press cannot load or swing while settings are up", f.held() === null && f.swings.length === 0, f.swings);
f = thrown(); f.down(50, 1100); f.settings.open = true; f.up(50, 1350);
row("even a release delivered while settings are up cannot swing", f.swings.length === 0, f.swings);
f = field({ mode: "derby" }).release(); f.down(50, 1350);
const onPress = f.swings.length;
f.up(50, 1400);
row("the derby swings on the press, at full power and his own aim, and holds nothing", onPress === 1 && f.swings.length === 1 && f.swings[0].type === "power" && f.swings[0].tap === .5 && f.swings[0].ms === 350 && f.held() === null, f.swings);
for (const [held, type, share] of LEVELS) {
	f = field({ mode: "derby", holding: true }).release();
	f.down(50, LATE - held); f.up(50, LATE);
	row(`a derby hold of ${held} ms is a ${type} swing, as in Swing Away`, f.swings.length === 1
		&& f.swings[0].type === type && f.swings[0].heldMs === held && f.swings[0].share === share, f.swings);
}
f = field({ mode: "slow" }); f.down(50, 700); f.up(50, 900);
row("Work the Count takes the press itself", f.swings.join() === "slow" && f.held() === null, f.swings);

// ---- Waiting on the same pitch ----
function pitchClock(mode = "live") {
	let now = 1200, queued = 7, shifted = 0;
	const game = { phase: "flight", frame: queued, pitch: { windupAt: 400, releaseAt: 1000, frameAt: 1195 } };
	const settings = { open: true }, document = { hidden: false };
	const scope = vm.createContext({ mode, game, settings, document, stepOut: { open: false }, speedTest: { running: false },
		performance: { now: () => now }, slowMode: { shiftClock(ms) { shifted += ms; } },
		cancelAnimationFrame(id) { if (queued === id) queued = 0; },
		requestAnimationFrame(fn) { return queued = fn === scope.animatePitch ? 9 : -1; } });
	vm.runInContext(["pitchWaiting", "pitchPause", "syncPitchPause", "startPitch", "animatePitch"].map(source).join("\n"), scope);
	return { game, settings, document, queued: () => queued, shifted: () => shifted,
		sync(at) { now = at; scope.syncPitchPause(); },
		start: scope.startPitch, animate: scope.animatePitch };
}
{
	const c = pitchClock(), pitch = c.game.pitch;
	let blocked = true;
	try { c.start(); } catch { blocked = false; }
	row("settings block a new pitch at the start of the pitch loop", blocked && c.game.pitch === pitch && c.queued() === 7, c.game);
	try { c.animate(5000); } catch {}
	row("settings block even a delivered frame from advancing the pitch", pitch.frameAt === 1195 && c.game.phase === "flight", c.game);
}
{
	const c = pitchClock("slow"), pitch = c.game.pitch;
	c.sync(1200);
	row("settings park the scheduled frame of an in-flight pitch", c.queued() === 0 && c.game.pitch === pitch, c.game);
	c.document.hidden = true;
	c.settings.open = false;
	c.sync(1400);
	row("closing settings in the background leaves the frame parked", c.queued() === 0 && pitch.releaseAt === 1000, c.game);
	c.document.hidden = false;
	c.sync(3200);
	row("the same pitch resumes with both clocks shifted by the pause", c.queued() === 9 && c.game.pitch === pitch && pitch.windupAt === 2400 && pitch.releaseAt === 3000, c.game);
	row("Work the Count also gets its paused time back", c.shifted() === 2000, c.shifted());
}

// ---- What the ring draws ----
// The strokes of the frame `now` ms after a press that ended at `until`: each arc's share of the circle, color and strength, the
// lines, and the ball's gap.
function ring({ now, until = null, releaseAt, ball = null, size = 1, calm = false }) {
	const drawn = { arcs: [], lines: 0, gap: null, scale: 0 }, pitch = { releaseAt, flightMs: 400, stretch: 1, frameAt: now };
	let arc = null, clipped = false;
	const alphas = [];
	const ctx = { globalAlpha: 1, save() { alphas.push(ctx.globalAlpha); }, restore() { ctx.globalAlpha = alphas.pop(); }, beginPath() { arc = null; }, rect() {}, translate() {}, scale(x) { drawn.scale = x; },
		arc(x, y, r, from, to) { arc = { r, fill: (to - from) / (2 * Math.PI), middle: (from + to) / 2 }; }, ellipse(x, y, r) { drawn.gap = { x, y, r }; },
		clip(rule) { clipped = rule === "evenodd"; }, stroke() { drawn.arcs.push({ ...arc, color: ctx.strokeStyle, alpha: ctx.globalAlpha, clipped }); },
		createRadialGradient: () => ({ addColorStop() {} }) };
	const scope = { Math, PI: Math.PI, cos: Math.cos, sin: Math.sin, Infinity, ctx, Hold, LATE_TAP_MS: 90, CONTACT_POSE_MS: 50, BALL_R: 1, viewWidth: 100, viewHeight: 100,
		baseball: { visible: ball !== null, position: ball }, ahead: () => true, screen: (p) => p, screenRadius: () => ball.r,
		menuMotion: { matches: calm }, ringSize: { size }, shape() { drawn.lines += 1; }, hold: { pitch, from: 0, until, x: 50, y: 50 } };
	for (const name of ["RING", "RING_LOOKS"]) scope[name] = pageDecl(PAGE, name);
	vm.createContext(scope);
	vm.runInContext(["lastSwingAt", "ringArc", "ringGlow", "ringRays", "clearOfBall", "drawHoldRing", "drawPowerRing"].map(source).join("\n"), scope);
	scope.drawHoldRing({ pitch });
	return drawn;
}
const colors = (drawn) => drawn.arcs.map((a) => a.color);
for (const [name, ms, color, share] of [["contact", 125, "#a7c8f8", .25], ["normal", 300, "#ffc56e", .6], ["power", 800, "#e2572b", 1]]) {
	const seen = ring({ now: ms }), lit = seen.arcs.find((a) => a.color === color);
	row(`the ring at ${ms} ms: its ${name} color over ${share} of it, from the bottom`, !!lit && Math.abs(lit.fill - share) < 1e-9 && Math.abs(lit.middle - Math.PI / 2) < 1e-9 && (seen.lines > 0) === (name === "power") && colors(seen).includes("#fff3d8") === (name === "power"), seen);
}
let seen = ring({ now: 300, ball: { x: 50, y: 20, r: 9 } });
row("it leaves the ball clear, with a gap", seen.gap?.x === 50 && seen.gap.y === 20 && seen.gap.r > 9 && seen.arcs.every((a) => a.clipped), seen);
seen = ring({ until: 300, now: 375 });
const half = seen.arcs.find((a) => a.color === "#ffc56e");
row("75 ms after the letting go it shows what he had loaded, half faded", Math.abs(half?.fill - .6) < 1e-9 && Math.abs(half?.alpha - .5) < 1e-9, seen);
const strokes = (press) => ring(press).arcs.length;
row("150 ms after, it is gone", strokes({ until: 300, now: 449 }) > 0 && strokes({ until: 300, now: 450 }) === 0, "another time");
row("held through, it is gone 150 ms after the last swing that counts", strokes({ now: 1589, releaseAt: 1000 }) > 0 && strokes({ now: 1590, releaseAt: 1000 }) === 0, "another time");
row("with motion reduced it does not fade, it goes", strokes({ now: 300, calm: true }) > 0 && strokes({ until: 300, now: 310, calm: true }) === 0, "another time");
seen = ring({ now: 300, size: 1.3 });
row("it is drawn at the player's size", seen.scale === 1.3, seen.scale);

// ---- The ring's size ----
const shelf = (text = null) => ({ text, getItem() { return this.text; }, setItem(_, value) { this.text = value; } });
for (const [what, kept, want, warned] of [["nothing", null, 1, 0], ["the smallest", "0.75", .75, 0], ["the largest", "1.5", 1.5, 0], ["under the smallest", "0.74", 1, 1],
	["over the largest", "1.51", 1, 1], ["a word", "big", 1, 1], ["an empty text", "", 1, 1]]) {
	const [made, said] = quiet(() => RingSize.open(shelf(kept)));
	row(`the ring's size with ${what} kept is ${want}`, made.size === want && said === warned, [made.size, said]);
}
{
	const storage = shelf(), made = RingSize.open(storage);
	made.save(1.3);
	row("a saved size is used at once and after a refresh", made.size === 1.3 && RingSize.open(storage).size === 1.3, storage.text);
	const visit = RingSize.open(storage, "0.8");
	row("?ring= counts for the visit and is not kept", visit.size === .8 && RingSize.open(storage).size === 1.3, [visit.size, storage.text]);
	const [bad, said] = quiet(() => RingSize.open(storage, "9"));
	row("a bad ?ring= is refused out loud, and the kept size stands", bad.size === 1.3 && said === 1, [bad.size, said]);
	let threw = false;
	try { made.save(2); } catch { threw = true; }
	row("a size out of range cannot be saved", threw && made.size === 1.3 && storage.text === "1.3", storage.text);
	made.reset();
	row("reset saves 100 percent now and after a refresh", made.size === 1 && storage.text === "1" && RingSize.open(storage).size === 1, storage.text);
	const unkept = RingSize.open({ getItem: () => null, setItem() { throw new Error("full"); } }), [, told] = quiet(() => unkept.save(1.5));
	row("a size the phone cannot keep still counts until the page closes, and says so", unkept.size === 1.5 && told === 1, [unkept.size, told]);
}

console.log(`HOLD: ${failures.length ? `FAIL ${failures.length} of ${passed() + failures.length}: ${failures.join("; ")}` : `PASS ${passed()}`}`);
process.exitCode = failures.length ? 1 : 0;

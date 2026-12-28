// node rules-check.mjs [page]: the at-bat's rules and Work the Count's scoring, as they stand in the page's own code.
// Balls, strikes, outs, runners and the tally after every kind of pitch; then the points a pitch earns, and what its swings make of an aim miss.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { Box2, Point, IN as inch } from "./stand-in-page.mjs";
import { argPage, checker, loadPage, pageDecl } from "./tl-blocks.mjs";

const PAGE = argPage(), { TL, Staff, Hold } = loadPage(["tl-physics", "tl-play", "tl-pitching", "staff", "hold"], PAGE);
const { check, passed, failures } = checker();
const row = (name, ok, seen) => check(name, ok, ok ? "" : JSON.stringify(seen));
const decl = (name, scope) => pageDecl(PAGE, name, scope);

// ---- One at-bat, through the page's finishPitch ----
// `mode` picks whose tally it is. Each step is a pitch: {zone} taken, or {kind, contact, ruling, ...play} swung at.
const E = TL.Regulation.EMPTY_BASES;
function atBat(steps, { mode = "live", bases = E, outs = 0, slot = 4 } = {}) {
	const game = { balls: 0, strikes: 0, outs, bases, scored: [], result: null, phase: "flight",
		tally: { atBats: 0, hits: 0, homers: 0, runs: 0, walks: 0, strikeouts: 0, outs: 0 } };
	const scope = { TL, Staff, game, mode, batterSlot: () => slot, BALLS_FOR_WALK: TL.Count.BALLS_FOR_WALK,
		STRIKES_FOR_STRIKEOUT: TL.Count.STRIKES_FOR_OUT, contactLabel: () => "label", timingPhrase: () => "late",
		playText: (play) => play.scoring, plateTarget: () => new TL.Vec2(0, 2.5 * .3048), ZONE: {}, derbyMode: null,
		fullGame: { on: false }, memoryInForce: () => ({ add() {} }), creditAtBat() {}, placeRunners() {}, updateUI() {}, slowMode: { finish() {} } };
	scope.Staff = { ...Staff, regionOf: () => "in" };
	scope.isPastReach = ({ past }) => past;   // which places are is reach-check.mjs's
	for (const name of ["count", "inningOver", "runsText", "addOuts", "strikeResult", "takeResult", "ballInPlay", "foulBall", "playUndecided", "settlePitch"]) {
		scope[name] = decl(name, scope);
	}
	const finishPitch = decl("finishPitch", scope);
	for (const step of steps) {
		game.phase = "flight";
		game.pitch = { type: { kind: "four-seam" }, inZone: !!step.zone, crossing: { past: !!step.past } };
		game.swing = step.kind ? { timingMs: 0, contact: { kind: step.kind, contact: !!step.contact } } : null;
		game.play = step.ruling ? { hit: false, bases: 0, runs: 0, scored: [], outs: 0, bases_after: E, ...step } : null;
		finishPitch();
	}
	return game;
}
const ball = {}, strike = { zone: true }, whiff = { kind: "swinging_strike" }, tip = { kind: "swinging_strike", contact: true };
const back = { kind: "foul", contact: true }, foul = { kind: "in_play", contact: true, ruling: "foul" };
const put = (play) => ({ kind: "in_play", contact: true, ruling: "fair", ...play });
const count = (g) => `${g.balls}-${g.strikes}`;

let g = atBat([ball, strike, ball, whiff]);
row("balls and strikes count", count(g) === "2-2" && !g.result.terminal && g.result.text.startsWith("Swinging strike"), g);
g = atBat([strike, strike, strike]);
row("three strikes is a strikeout, an out and an at-bat", g.result.text === "Strikeout looking" && g.result.terminal && g.outs === 1 && g.tally.strikeouts === 1 && g.tally.atBats === 1, g);
g = atBat([whiff, strike, whiff]);
row("a swing through strike three says so", g.result.text.startsWith("Strikeout swinging") && g.result.terminal, g.result);
g = atBat([strike, strike, { ...whiff, past: true }]);
row("past his reach it says that", g.result.text === "Strikeout swinging — out of reach" && g.result.terminal, g.result);
g = atBat([strike, strike, back, foul, foul]);
row("fouls never make strike three", count(g) === "0-2" && !g.result.terminal && g.outs === 0, g);
g = atBat([foul]);
row("a foul is a strike before two", count(g) === "0-1", g);
g = atBat([strike, strike, tip]);
row("a foul tip with two strikes is a strikeout", g.result.strikeout && g.outs === 1, g);
g = atBat([ball, ball, ball, ball]);
row("four balls is a walk: first base, no at-bat", g.result.walk && g.bases.join() === [4, ...E.slice(1)].join() && g.tally.walks === 1 && g.tally.atBats === 0, g);
g = atBat([ball, ball, ball, ball], { bases: [0, 1, 2] });
row("a walk with the bases full scores the man from third", g.tally.runs === 1 && g.scored.join() === "2", g);
row("and leaves them full, the batter on first", g.bases[0] === 4 && g.bases.every((slot) => slot >= 0), g.bases);
g = atBat([put({ hit: true, bases: 2, scoring: "double", bases_after: [E[0], 4, E[2]], runs: 1, scored: [1] })], { bases: [E[0], 1, E[2]] });
row("a double: an at-bat, a hit, the run, and him on second", g.tally.atBats === 1 && g.tally.hits === 1 && g.tally.runs === 1 && g.bases[1] === 4 && g.result.terminal, g);
g = atBat([put({ hit: true, bases: 4, scoring: "home_run", runs: 4, scored: [0, 1, 2, 4] })], { bases: [0, 1, 2] });
row("a grand slam: one homer, four runs, nobody left on", g.tally.homers === 1 && g.tally.runs === 4 && g.bases.join() === E.join(), g);
g = atBat([put({ scoring: "sacrifice_fly", outs: 1, runs: 1, scored: [2] })], { bases: [E[0], E[1], 2] });
row("a sacrifice fly is an out and a run, not an at-bat", g.tally.atBats === 0 && g.tally.runs === 1 && g.outs === 1, g);
g = atBat([put({ scoring: "out", outs: 2, bases_after: [E[0], E[1], 2] })], { bases: [0, E[1], 2], outs: 1 });
row("a double play with one out ends the inning and clears the bases", g.outs === 3 && g.bases.join() === E.join(), g);
g = atBat([strike, strike, strike], { bases: [0, 1, 2], outs: 2 });
row("so does a strikeout with two out", g.outs === 3 && g.bases.join() === E.join(), g);
g = atBat([strike, strike, strike], { mode: "slow" });
row("Work the Count leaves Exhibition's tally alone", Object.values(g.tally).every((n) => n === 0) && g.outs === 1, g.tally);

// ---- What a pitch is worth in Work the Count ----
// `grade` and what it calls stand inside slowMode, two spaces in.
const text = readFileSync(PAGE, "utf8");
function inner(name) {
	const at = text.indexOf(`\n  function ${name}(`), end = text.indexOf("\n  }\n", at);
	if (at < 0 || end < 0) {
		throw new Error(`${name} is not in slowMode`);
	}
	return text.slice(at, end + 4);
}
const IN = decl("IN"), CELL_W = .14, CELL_H = .2, clamp = decl("clamp"), picksWords = decl("picksWords", { IN });

// Measure the built grid against independent thirds, a three-inch ring and six-inch tap edges.
function checkRectangles() {
	const PLATE_W = decl("PLATE_W", { IN, ZONE_WIDTH_IN: decl("ZONE_WIDTH_IN") });
	const ZONE = decl("ZONE", { PLATE_W });
	const start = text.indexOf("  const CELL_W ="), end = text.indexOf("  function pickedCells(", start);
	if (start < 0 || end < start) throw new Error("Missing slowMode grid");
	const cells = vm.runInNewContext(text.slice(start, end) + "\ncells", {
		PLATE_W, ZONE, IN, COUNT_PICKS: decl("COUNT_PICKS"), PLATE_REACH: decl("PLATE_REACH"),
		THREE: { Box2 }, v: (x, y, z) => new Point(x, y, z)
	});
	const axis = (from, to, depth) => {
		const step = (to - from) / 3, extra = Math.sign(step) * depth * inch;
		return [from - extra, from, from + step, to - step, to, to + extra];
	};
	const grid = depth => [axis(-ZONE.half_width, ZONE.half_width, depth), axis(ZONE.top, ZONE.bottom, depth)];
	const [xs, ys] = grid(3), [tx, ty] = grid(6);
	const columns = xs.length - 1, count = columns * (ys.length - 1);
	row("Work the Count grid size", cells.length === count, cells.length);
	for (let id = 0; id < count; id++) {
		const col = id % columns, r = Math.floor(id / columns), cell = cells[id];
		const left = xs[col], right = xs[col + 1], high = ys[r], low = ys[r + 1];
		const at = (p, x, y) => Math.abs(p.x - x) < 1e-10 && Math.abs(p.y - y) < 1e-10;
		const corners = [[left, high], [right, high], [right, low], [left, low]];
		row(`square ${id} outline, center and tap bounds`, cell?.outline.length === corners.length &&
			corners.every(([x, y], i) => at(cell.outline[i], x, y)) && at(cell.center, (left + right) / 2, (high + low) / 2) &&
			at(cell.bounds.min, tx[col], ty[r + 1]) && at(cell.bounds.max, tx[col + 1], ty[r]), cell);
	}
}
checkRectangles();

const fast = { name: "Four-seam", kind: "four-seam" }, curve = { name: "Curveball", kind: "curveball" };
function graded({ named = null, cell = null, swing = null, play = null, zone = true, result = { text: "x" }, at = [0, 1], situation = 0 }) {
	const game = { pitch: { type: fast, inZone: zone, crossing: { x: at[0], y: at[1] } }, swing, play, result };
	const aim = { x: cell?.[0] ?? 0, y: cell?.[1] ?? 1, distanceTo: (p) => Math.hypot(aim.x - p.x, aim.y - p.y) };
	const corner = (side) => ({ x: aim.x + side * CELL_W / 2, y: aim.y - side * CELL_H / 2 }), outline = [corner(-1), null, corner(1)];   // upper left and lower right
	const context = vm.createContext({ Math, game, cells: [null, { center: aim, outline, col: 0, row: 0 }], picksWords, COUNT_PICKS: decl("COUNT_PICKS"), CELL_W, CELL_H, IN, SCORE: decl("SCORE"), PARTIAL: .4,
		HARD_HIT_MPH: decl("HARD_HIT_MPH"), clamp, situation: () => decl("SITUATIONS")[situation], fullGame: { on: false },
		picks: { type: named, cells: new Set(cell ? [1] : []) } });
	const { rows, total } = vm.runInContext(`${inner("resultWorth")}\n${inner("resultShare")}\n${inner("pickedCells")}\n${inner("fromPicks")}\n${inner("locationRow")}\n${inner("grade")}\ngrade(game)`, context);
	return { total, points: rows.map(([, , points]) => points), words: rows.map(([, words]) => words) };
}
const hit = { error: 0, contact: { kind: "in_play", exit_mph: 100 } };
let s = graded({ named: fast, cell: [0, 1], swing: hit, play: { hit: true, bases: 1 } });
row("the right pitch, spot, swing and a hit is 100", s.total === 100, s);
s = graded({ swing: { error: 30, contact: { kind: "swinging_strike", exit_mph: 0 } }, zone: false });
row("no cell calls a ball outside: a miss at a ball earns only Location's 25 (bb-1701)", s.total === 25 && s.points[1] === 25 && s.words[1] === "Called it outside", s);
s = graded({});
row("no cell on a strike earns no Location and says it was a strike", s.points[1] === 0 && s.words[1] === "Called it outside, it was a strike", s);
s = graded({ named: curve, swing: { error: 40, contact: { kind: "swinging_strike", exit_mph: 0 } } });
row("the wrong pitch earns nothing and says how far off", s.points[0] === 0 && s.words[0].includes("curveball") && s.words[0].includes("40 ms late"), s);
s = graded({ zone: false });
row("taking a ball earns the decision and the result", s.points[2] === 30 && s.points[3] === 20, s);
s = graded({});
row("taking a strike earns neither", s.points[2] === 0 && s.points[3] === 0, s);
s = graded({ cell: [0, 1.4] });
row("a spot two cells off earns nothing", s.points[1] === 0, s);
const single = graded({ swing: hit, play: { hit: true, bases: 1 }, situation: 1 }).points[3], homer = graded({ swing: hit, play: { hit: true, bases: 4 }, situation: 1 }).points[3];
row("in a tie in the ninth a homer is worth more than a single", homer === 20 && single < homer, [single, homer]);

// Half the miss is beyond the sweet spot. At tap 1 that half counts at the swing's own share.
const countedShare = decl("countedShare", { hittingChoice: { isNew: true }, swingScales: { tap: 1 },
	swingReachOval: () => ({ rx: 2 }), sweetSpotOf: () => ({ rx: 1 }), distanceInOval: () => 2 });
const picked = (swing) => vm.runInNewContext(`${inner("pickedSwing")}\npickedSwing({ type: "fast", flightMs: 400, bestMs: 0 })`, { Math, Hold, SLOW: decl("SLOW", { TL }),
	pickedAim: decl("pickedAim", { countedShare }), TIMING_STRICTNESS: 2, CONTACT_POSE_MS: 50, mound: { arm: { types: ["fast"] } },
	picks: { type: "fast", timing: "middle", swing, ball: 0 }, flightOf: () => 400, pickGeometry: () => ({ point: null }),
	judgeSwing: (pitch, point, ms, scales, { type }) => ({ type, share: scales.tap }) });
for (const [swing, share] of [["contact", .75], ["normal", 1], ["power", 1.35]]) {
	const got = picked(swing);
	row(`Work the Count's ${swing} swing counts ${share} of the miss past the sweet spot`, got.type === swing && got.share === share / 2, got);
}

console.log(`RULES: ${failures.length ? `FAIL ${failures.length} of ${passed() + failures.length}: ${failures.join("; ")}` : `PASS ${passed()}`}`);
process.exitCode = failures.length ? 1 : 0;

// node reach-check.mjs [folder] [untouched folder] [rows] [--all]: how far off the plate a swing can reach (page/main/plate-reach.js), under both hittings: normal up to 2 in off the
// box (the plate's width by the zone's height, to its nearest point), weaker up to 6, never touched past it. The rows play the page's own parts in node (stand-in-page.mjs).
// folder: the copy to check, its own geom/ too; the one this file is in when left out. untouched folder: a copy from before the limit, for the rows that ask for "the result
// without the limit"; when left out, that is the checked page with the limit's numbers put out of reach, and the first line says so.
// rows: only those whose names start with one of these, as in C1,T20; every row when left out.
// C4 and C10 have so many cases that a normal run plays a fixed part of them, the same each time, under both hittings: `partOf`. --all plays every case.
// Distances are typed here and never asked of the page.
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { NEW_PICKS, aimUpM } from "./derby-rows.mjs";
import { derbyTaps } from "./leaderboard/rivals.mjs";
import { readText } from "./read-text.mjs";
import { AIM_KEY, CONTROLS_KEY, HITS, HITTING_KEY, IN, Point, SWINGS, countSwing, phone, pressAt, seat } from "./stand-in-page.mjs";
import { batContact, reaches, scalesOf } from "./swing-by-hand.mjs";
import { PAGE } from "./build-page.mjs";
import { checker, loadPage } from "./tl-blocks.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const EDGE_IN = 8.5, NORMAL_IN = 2, END_IN = 6;   // the plate's half; where the weak part starts and where nothing is touched any more, in off the box
export const HITTINGS = ["new", "standard"], SIDES = ["inside", "outside", "high", "low"];
const RATINGS = [1, 50, 99], TIMES = [0, -29, 29], KINDS = ["four-seam", "sinker", "slider", "changeup", "curveball"];
const PLACE_IN = .0001;   // how near its place a pitch has to cross
const SAME = { placeIn: .001, mph: .01, deg: .01 };   // how near the rule worked out by hand a swing has to come: the bat's place, the speed, the launch
const FASTBALL_MPH = 94, FIRST_NUMBER = 700, SEEDS = 20;
const PAIRED_DRAWS = 60, PAIRS_AT_LEAST = 10;   // C10: how many draws each swing is tried on, and how many two hitters both have to touch
const NO_LIMIT = { normalIn: 1e6, endIn: 2e6, insideStopIn: 1e6 };   // the numbers of PLATE_REACH when no ball is ever past them

// ---- The page and a pitch at a measured place ----
// The page of `folder`, opened by that folder's own stand-in, so a changed geom/ is played too.
export async function opener(folder, { limitOff = false } = {}) {
	const { openPage } = await import(pathToFileURL(join(folder, "stand-in-page.mjs")).href);
	return ({ hitting, aim = "auto", mode = "live", search = "", expected = mode === "slow" ? "new" : hitting, ...ratings }) => {
		const room = openPage(folder, `?mode=${mode}&level=mlb&seed=reach${search}`, phone({ [HITTING_KEY]: hitting, [AIM_KEY]: aim, [CONTROLS_KEY]: "tap" }));
		if (limitOff) Object.assign(room.look("PLATE_REACH"), NO_LIMIT);
		Object.assign(room, { isNew: expected === "new", isTap: aim === "tap", zone: room.look("ZONE") });
		if (room.look("hittingChoice").isNew !== room.isNew) throw new Error(`the page is not on ${expected}`);
		if (mode !== "derby") rate(room, ratings);
		return room;
	};
}
export const rate = (room, ratings) => seat(room, { power: 50, timing: 50, contact: 50, speed: 50, aggressive: 50, ...ratings });
// The ball's center on the plate plane, m, `off` in past one side; the other coordinate is the middle of the box. Inside is the right-handed batter's side, below 0.
export function spotAt({ bottom, top }, side, off) {
	const middle = (bottom + top) / 2, across = (EDGE_IN + off) * IN;
	return { inside: { x: -across, y: middle }, outside: { x: across, y: middle }, high: { x: 0, y: top + off * IN }, low: { x: 0, y: bottom - off * IN } }[side];
}
// How far a point is off the box, in: to its nearest point.
const offOf = ({ bottom, top }, { x, y }) => Math.hypot(x - Math.min(EDGE_IN * IN, Math.max(-EDGE_IN * IN, x)), y - Math.min(top, Math.max(bottom, y))) / IN;
// A pitch whose center crosses at `spot`, with this swing and hit picked where the hitting offers them.
export function throwAt(room, spot, { kind = "four-seam", swing = "normal", hit = "line" } = {}) {
	const { bottom, top, half_width } = room.zone;
	room.again();
	room.look("nextAtBat")(true);
	room.game.outs = 0;
	const { ratio, ...looks } = room.look("Staff.KINDS")[kind], type = { kind, ...looks, speedRatio: ratio };
	// A pitch far from the middle lands up to .03 in from where it is asked: it is asked again, that much to the other side.
	let ask = spot, pitch, wrongIn = Infinity;
	for (let i = 0; i < 4 && wrongIn > PLACE_IN; i++) {
		if (pitch) room.again();
		pitch = room.pitch({ type, x: ask.x / half_width, y: 1 - 2 * (ask.y - bottom) / (top - bottom), speed: FASTBALL_MPH * ratio });
		const { x, y } = pitch.crossing;
		wrongIn = Math.hypot(x - spot.x, y - spot.y) / IN;
		ask = { x: ask.x + spot.x - x, y: ask.y + spot.y - y };
	}
	if (!(wrongIn <= PLACE_IN)) throw new Error(`the pitch crossed ${wrongIn} in from its place`);
	pick(room, swing, hit);
	return pitch;
}
// A Standard tap that he aims has no hit to pick.
const pick = (room, swing, hit) => room.between(() => room.pick(room.isTap && !room.isNew ? { swing } : { swing, hit }));
// The swing `ms` off the best moment of `pitch`: tapped `off` ({dx, dy}, in) the ball, or aimed by the page with the draw of pitch `number`.
export function swingAt(room, pitch, ms, { number = FIRST_NUMBER, dx = 0, dy = 0 } = {}) {
	room.again();
	pitch.number = number;
	const { bottom, top } = room.zone, { x, y } = pitch.crossing;
	const made = room.tap(room.isTap ? { x: x + dx * IN, y: y + dy * IN } : { x: 0, y: (bottom + top) / 2 }, pressAt(pitch, ms));
	if (!made) throw new Error(`no swing ${dx}, ${dy} in off a ball at ${(x / IN).toFixed(1)}, ${y.toFixed(2)} m`);
	return made;
}
export const many = (room, pitch, ms, count = SEEDS) => Array.from({ length: count }, (_, i) => swingAt(room, pitch, ms, { number: FIRST_NUMBER + i }));
export const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;   // NaN of none
export const speedOf = (swings) => mean(swings.filter(({ contact }) => contact.contact).map(({ contact }) => contact.exit_mph));
// How much harder the swings `more` are hit than `less`, mph on average, over the draws both touch: the same swings but for what is compared. Where a poor rating or a bad timing
// touches few, the average of those alone is of the lucky draws, and is not to be held against another's average of all. `pairs` is how many there are.
export function harderBy(more, less) {
	const both = more.map(({ contact }, i) => [contact, less[i].contact]).filter((pair) => pair.every(({ contact }) => contact));
	return { pairs: both.length, mph: mean(both.map(([a, b]) => a.exit_mph - b.exit_mph)) };
}
const touched = (swings) => swings.filter(({ contact }) => contact.contact).length;
// Everything a swing came to, as text: numbers to the last digit.
const whole = ({ point, tapMs, timingMs, bestMs, aimIn, contact, reach, effectiveAim }) => JSON.stringify({ point, tapMs, timingMs, bestMs, aimIn, contact, reach, effectiveAim });

// ---- What a normal run plays of the two long rows ----
const PART = {
	// C4: at each rating five of the 25 places, one in each column and each row of the grid, other ones at the next rating; there every third swing, so each timing, and other taps at the next rating.
	place: (i, r) => (i % 5 + 2 * Math.floor(i / 5) + r) % 5 === 0, swing: (i, r) => (i + r) % 3 === 0,
	// C10: one distance on each side, at every rating and timing.
	distance: (side, off) => off === { inside: 4, outside: 5 }[side],
};
const partOf = (isAll) => isAll ? { place: () => true, swing: () => true, distance: () => true } : PART;

// ---- Rows ----
const tell = (count, wrong) => [count > 0 && !wrong.length, `${count} read, ${wrong.length} wrong${wrong.slice(0, 4).map((text) => `; ${text}`).join("")}`];
// How the bat's line runs seen from the mound, rad, and how far over the ball's center it passes as they touch, in, at right angles to it.
const along = ({ knob, tip }) => { const [x, y, z] = ["x", "y", "z"].map((name) => tip[name] - knob[name]), length = Math.hypot(x, y, z); return { x: x / length, y: y / length, z: z / length }; };
const seenLean = (geometry) => { const { x, y, z } = along(geometry); return Math.atan(x * y / (x * x + z * z)); };
function lineOverBall(room, { geometry, state }) {
	const { knob } = geometry, a = along(geometry), { x, y, z } = state.contact_at, ball = { x, y, z: room.TL.Field.FRONT_Z - z };
	const part = (ball.x - knob.x) * a.x + (ball.y - knob.y) * a.y + (ball.z - knob.z) * a.z;
	return -(ball.y - knob.y - a.y * part) / Math.sqrt(1 - a.y * a.y) / IN;
}
// New's normal swing `ms` off a ball at `spot`, aimed by the page, and the contact it should be: the same bat sent to where the rule, worked out by hand (stopsAt), stops it.
function besideRule(room, spot, ms, hit = "line") {
	const pitch = throwAt(room, spot, { hit }), made = swingAt(room, pitch, ms), { point, tapMs } = made, swing = "normal", { meetMs } = NEW_PICKS[hit];
	const scales = scalesOf(room, "new", { pitch, swing, point, pageAimed: true });
	const want = batContact(room, { pitch, point, aim: new Point(point.x, point.y + aimUpM(hit), point.z), elapsedMs: tapMs, swing, meetMs,
		scales, reached: reaches(room, pitch, point, scales.tap) });
	return { made, want };
}
const apartIn = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / IN;
const told = ({ contact, exit_mph, launch_deg }) => contact ? `${exit_mph.toFixed(1)} mph ${launch_deg.toFixed(1)} deg` : "miss";
// What is wrong with the contact `got` beside `want`, or nothing: the bat's place, touched or not, and for a touch its speed and launch.
function unlike(got, want) {
	const { placeIn, mph, deg } = SAME, moved = apartIn(got.geometry.aim, want.geometry.aim);
	const same = moved <= placeIn && got.contact === want.contact && (!got.contact || (Math.abs(got.exit_mph - want.exit_mph) <= mph && Math.abs(got.launch_deg - want.launch_deg) <= deg));
	return same ? "" : `${told(got)}, by the rule ${told(want)}, the bat ${moved.toFixed(2)} in from its place`;
}
// The rings a debug view draws, each as { color, points }: the page's own drawing with `trail` kept.
function ringsOf(room, state) {
	const rings = [], keep = room.look("(next) => { const was = trail; trail = next; return was; }"), was = keep((points, color) => rings.push({ points, color }));
	room.look("ovalSwitch").checked = true;
	try { room.look("drawHitOval")(state); } finally { keep(was); }
	return rings;
}
// The ovals those rings are of, in their order, as the swing was judged, each with where it ends: New's on the tap, Standard's on the aim he was given and, in review, where the
// timing slid it, with the aim's own before them. Before a swing both wait in the middle of the zone.
function ovalsOf(room, { phase, swing }) {
	const { HitOval, Launch } = room.TL, { bottom, top } = room.zone, waiting = { x: 0, y: (bottom + top) / 2 };
	if (room.isNew) {
		const at = swing?.point ?? waiting, reach = swing?.reach ?? room.look("swingReachOval")(at);
		return [{ at, ...reach, color: COLORS.yellow, end: END_IN }, { at, ...room.look("sweetSpotOf")(reach), color: COLORS.green, end: NORMAL_IN }];
	}
	const read = swing?.contact.oval, { rx, ry, tilt, core_rx, core_ry } = read?.shape ?? HitOval.tilted(HitOval.of_hitter(HitOval.hitter_of(room.look("BATTER"))), Launch.VBA_LEAGUE);
	const at = !read ? waiting : phase === "review" ? read.centre : read.aimed, barrel = { rx, ry, tilt, color: COLORS.yellow, end: NORMAL_IN };
	return [...(read && phase === "review" ? [{ at: read.aimed, ...barrel }] : []), { at, rx: rx * HitOval.TAPER_X, ry, tilt, color: COLORS.orange, end: END_IN }, { at, ...barrel },
		{ at, rx: core_rx, ry: core_ry, tilt, color: COLORS.green, end: NORMAL_IN }];
}
const holds = (points, { x, y }) => points.reduce((inside, a, i) => { const b = points[(i + 1) % points.length]; return (a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x ? !inside : inside; }, false);
const COLORS = { green: "#7dffb2", yellow: "#ffe27a", orange: "#ff9d7a" };
// Which color ends where: on New yellow is the outer part, on Standard it is the barrel.
const endOf = (isNew, color) => color === COLORS.green || (!isNew && color === COLORS.yellow) ? NORMAL_IN : END_IN;

function limitRows(row, open) {
	const never = (hitting, places, count) => {
		const room = open({ hitting }), wrong = [];
		for (const [name, spot] of places(room.zone)) { const hits = touched(many(room, throwAt(room, spot), 0, count)); if (hits) wrong.push(`${name} touched ${hits} of ${count}`); }
		return wrong;
	};
	for (const hitting of HITTINGS) row(`C1 ${hitting}: 5.9 in off inside is touched, and 6.1 off never, on any side`, () => {
		const room = open({ hitting }), near = touched(many(room, throwAt(room, spotAt(room.zone, "inside", 5.9)), 0));
		const wrong = never(hitting, (zone) => SIDES.map((side) => [side, spotAt(zone, side, 6.1)]), SEEDS);
		return [near === SEEDS && !wrong.length, `5.9 touched ${near} of ${SEEDS}; 6.1: ${wrong.join(", ") || "none"}`];
	});
	for (const hitting of HITTINGS) row(`C2 ${hitting}: 6.1 in off is never touched, on any side, at any rating, timing, aim, swing, hit and pitch`, () => {
		const wrong = [];
		let count = 0;
		for (const aim of ["auto", "tap"]) for (const contact of RATINGS) {
			const room = open({ hitting, aim, contact }), hits = room.isTap && !room.isNew ? ["line"] : HITS;
			for (const side of SIDES) for (const kind of KINDS) for (const swing of SWINGS) for (const hit of hits) {
				const pitch = throwAt(room, spotAt(room.zone, side, 6.1), { kind, swing, hit });
				for (const ms of TIMES) { count += 1; if (swingAt(room, pitch, ms, { number: FIRST_NUMBER + count }).contact.contact) wrong.push(`${side}, ${aim}, contact ${contact}, ${kind}, ${swing}, ${hit}, ${ms} ms`); }
			}
		}
		return tell(count, wrong);
	});
	for (const hitting of HITTINGS) row(`C3 ${hitting}: off a corner, 4.2 and 4.2 in may be touched, 4.3 and 4.3 never`, () => {
		const corner = (off) => ({ bottom, top }) => ["inside", "outside"].flatMap((side) => ["high", "low"].map((height) => [`${height} ${side}`, { x: spotAt({ bottom, top }, side, off).x, y: spotAt({ bottom, top }, height, off).y }]));
		const near = never(hitting, corner(4.2), SEEDS), far = never(hitting, corner(4.3), SEEDS);
		return [near.length > 0 && !far.length, `4.2: ${near.join(", ") || "none"}; 4.3: ${far.join(", ") || "none"}`];
	});
	row("C14 new, the reach setting at 14 in and contact 99: 6.1 in off is still a miss, his tap on the ball or the page's aim", () => {
		const wrong = [];
		for (const aim of ["auto", "tap"]) {
			const room = open({ hitting: "new", aim, contact: 99, search: "&reach=14" });
			for (const side of SIDES) { const made = swingAt(room, throwAt(room, spotAt(room.zone, side, 6.1)), 0); if (made.contact.contact) wrong.push(`${aim}, ${side}`); if (made.reach.rx / IN < 20) throw new Error("the setting is not in force"); }
		}
		return tell(8, wrong);
	});
}

function sameRows(row, open, before, part) {
	const TAPS = [{}, { dx: 3 }, { dx: -3 }, { dy: 2.5 }, { dy: -2.5 }, { dx: 5, dy: 1 }];
	// The two pages' swings at the same pitches; `differ` gives what is wrong between two, or nothing.
	const beside = (options, throws, swings, differ) => {
		const [now, then] = [open, before].map((page) => page(options)), wrong = [];
		let count = 0, hits = 0;
		for (const { spot, name, ...picks } of throws(now.zone)) {
			const pitches = [now, then].map((room) => throwAt(room, spot, picks));
			for (const { ms, ...more } of swings) {
				const [a, b] = [now, then].map((room, i) => swingAt(room, pitches[i], ms, more)), said = differ(a, b);
				count += 1; hits += b.contact.contact;
				if (said) wrong.push(`${name}, ${ms} ms ${JSON.stringify(more)}: ${said}`);
			}
		}
		return { count, hits, wrong };
	};
	const sum = (parts) => ({ count: parts.reduce((all, { count }) => all + count, 0), hits: parts.reduce((all, { hits }) => all + hits, 0), wrong: parts.flatMap(({ wrong }) => wrong) });
	const toldOf = ({ count, hits, wrong }) => { const [ok, words] = tell(count, wrong); return [ok && hits > count / 10, `${words}; ${hits} touched without the limit`]; };
	const exact = (a, b) => whole(a) === whole(b) ? "" : `${a.contact.kind} ${a.contact.exit_mph}, without the limit ${b.contact.kind} ${b.contact.exit_mph}`;
	for (const hitting of HITTINGS) row(`C4 ${hitting}: a ball in the box gives the whole result it gave without the limit, to the last digit, with taps on and off the ball`, () => {
		// A hair inside the edges: a pitch lands up to PLACE_IN from its place.
		const places = ({ bottom, top }) => [-8.499, -4, 0, 4, 8.499].flatMap((x) => [bottom + .0001, .6, .765, .93, top - .0001].map((y) => ({ x: x * IN, y })));
		const throws = (r) => (zone) => places(zone).flatMap((spot, i) => !part.place(i, r) ? [] : [{ spot, name: `${(spot.x / IN).toFixed(1)} in, ${spot.y.toFixed(2)} m`, swing: SWINGS[i % 3], hit: HITS[(i + (i / 3 | 0)) % 3], kind: KINDS[i % 5] }]);
		const taps = (r) => TIMES.flatMap((ms) => TAPS.map((off) => ({ ms, ...off }))).filter((_, i) => part.swing(i, r)), own = (r) => [1, 2].flatMap((number) => TIMES.map((ms) => ({ ms, number }))).filter((_, i) => part.swing(i + (i / 3 | 0), r));
		return toldOf(sum(RATINGS.flatMap((contact, r) => [beside({ hitting, aim: "tap", contact }, throws(r), taps(r), exact), beside({ hitting, contact }, throws(r), own(r), exact)])));
	});
	for (const hitting of HITTINGS) row(`C5 ${hitting}: up to 2 in off the same still holds${hitting === "new" ? " outside, high and low" : " on every side"}: equal at 1.99, within .01 mph at 2`, () => {
		const sides = hitting === "new" ? ["outside", "high", "low"] : SIDES, swings = TIMES.flatMap((ms) => [1, 2, 3].map((number) => ({ ms, number })));
		const at = (off) => (zone) => sides.map((side) => ({ spot: spotAt(zone, side, off), name: `${side} at ${off}` }));
		// Two misses have no speed to compare: they are the same miss when their kind is.
		const close = (a, b) => a.contact.kind === b.contact.kind && a.contact.contact === b.contact.contact && (!a.contact.contact || Math.abs(a.contact.exit_mph - b.contact.exit_mph) <= .01) ? "" : exact(a, b);
		return toldOf(sum(RATINGS.flatMap((contact) => [beside({ hitting, contact }, at(1.99), swings, exact), beside({ hitting, contact }, at(2), swings, close)])));
	});
	row("C7 new: a tap 3 in past a ball 1 in off outside gives the result it gave without the limit", () => toldOf(sum(RATINGS.map((contact) =>
		beside({ hitting: "new", aim: "tap", contact }, (zone) => [{ spot: spotAt(zone, "outside", 1), name: "1 outside" }], TIMES.map((ms) => ({ ms, dx: 3 })), exact)))));
	row("C8 standard, 4 in off at the sides: the launch as without the limit, and it comes down where his timing sends it", () => {
		const swings = Array.from({ length: SEEDS }, (_, i) => ({ ms: 0, number: FIRST_NUMBER + i }));
		return toldOf(beside({ hitting: "standard" }, (zone) => ["inside", "outside"].map((side) => ({ spot: spotAt(zone, side, 4), name: side })), swings, (a, b) =>
			a.contact.kind === b.contact.kind && a.contact.launch_deg === b.contact.launch_deg && (a.contact.kind !== "in_play" || Math.abs(a.contact.turn.offDeg) < 1.5) ? ""
				: `${a.contact.launch_deg} deg, ${a.contact.turn?.offDeg} off; without the limit ${b.contact.launch_deg}`));
	});
	row("C8 standard, 3 in low and 29 ms late: where the bat's neck is weaker than the limit, the speed is the one without it, and nowhere is it more", () => {
		let neck = 0;
		const read = beside({ hitting: "standard" }, (zone) => [{ spot: spotAt(zone, "low", 3), name: "3 low" }], Array.from({ length: SEEDS }, (_, i) => ({ ms: 29, number: FIRST_NUMBER + i })), (a, b) => {
			const weaker = b.contact.contact && b.contact.oval.taper >= 1 / 4;   // the limit's own weakness at 3 in off
			neck += weaker;
			return weaker ? exact(a, b) : a.contact.exit_mph > b.contact.exit_mph ? exact(a, b) : "";
		}), [ok, words] = toldOf(read);
		return [ok && neck >= 5, `${words}, ${neck} on the weaker neck`];
	});
	row("C9 standard, high and low: no ball is touched that was not without the limit, and none is hit harder", () => toldOf(sum(RATINGS.map((contact) =>
		beside({ hitting: "standard", contact }, (zone) => ["high", "low"].flatMap((side) => Array.from({ length: 13 }, (_, i) => ({ spot: spotAt(zone, side, i / 2), name: `${side} at ${i / 2}` }))),
			TIMES.flatMap((ms) => Array.from({ length: 5 }, (_, i) => ({ ms, number: FIRST_NUMBER + i }))), (a, b) => a.contact.contact && !b.contact.contact || a.contact.exit_mph > b.contact.exit_mph ? exact(a, b) : "")))));
	row("C15 the derby: none of its pitches leaves the box, and two rounds of each computer player come out the same, swing by swing", () => {
		const people = JSON.parse(readText(join(HERE, "leaderboard/people.json"))), wrong = [];
		let pitches = 0, farthest = 0;
		for (const [i, { name, power }] of people.entries()) {
			const [now, then] = [open, before].map((page) => {
				const room = page({ hitting: "standard", aim: "tap", mode: "derby", search: `&seed=rivals-${i}` }), taps = derbyTaps(1.6, 16, 1001 + i), out = [];
				rate(room, { power });
				for (let round = 0; round < 2; round++) {
					room.look("newGame")(); room.look("nextAtBat")(true);
					for (let n = 0; n < 400 && !room.look("derbyMode").over; n++) {
						const pitch = room.pitch(), { dx, dy, ms } = taps(), { x, y } = pitch.crossing;
						const made = room.tap({ x: x + dx * IN, y: y + dy * IN }, pressAt(pitch, ms));
						farthest = Math.max(farthest, offOf(room.zone, pitch.crossing));
						out.push(made ? whole(made) : "no swing");
						room.finish();
					}
					out.push(JSON.stringify(room.look("derbyMode").round));
				}
				return out;
			});
			pitches += now.length;
			if (now.join("\n") !== then.join("\n")) wrong.push(`player ${i + 1}, ${name.length} letters`);
		}
		const [ok, words] = tell(pitches, wrong);
		return [ok && farthest === 0 && pitches > 11 * 2 * 10, `${words}; farthest off the box ${farthest.toFixed(2)} in`];
	});
}

function speedRows(row, open, before, part) {
	const WANTED = { new: { inside: 86, outside: 84 }, standard: { inside: 82, outside: 82 } };   // mph at 4 in off, contact 50, on time
	for (const [id, hitting] of [["C6", "new"], ["C8", "standard"]]) row(`${id} ${hitting}: 4 in off is hit within 3 mph of ${WANTED[hitting].inside} inside and ${WANTED[hitting].outside} outside`, () => {
		const room = open({ hitting }), seen = Object.keys(WANTED[hitting]).map((side) => [side, speedOf(many(room, throwAt(room, spotAt(room.zone, side, 4)), 0))]);
		return [seen.every(([side, mph]) => Math.abs(mph - WANTED[hitting][side]) <= 3), seen.map(([side, mph]) => `${side} ${mph.toFixed(1)}`).join(", ")];
	});
	row("C6 new, 4 in off at the sides: the bat's line passes the ball within .6 in of where it did without the limit, for every hit", () => {
		const [now, then] = [open, before].map((page) => page({ hitting: "new" })), seen = [];
		for (const side of ["inside", "outside"]) for (const hit of HITS) {
			const [a, b] = [now, then].map((room) => { const { contact } = swingAt(room, throwAt(room, spotAt(room.zone, side, 4), { hit }), 0); return contact.contact ? lineOverBall(room, contact) : NaN; });
			seen.push([`${side} ${hit}`, a - b]);
		}
		// A page with no stop moves nothing: that is not this row's to catch, the speeds above are.
		return [seen.every(([, moved]) => Math.abs(moved) <= .6), seen.map(([name, moved]) => `${name} ${moved.toFixed(2)}`).join(", ")];
	});
	row("T26 new, off each corner, 4 and 4 in and 2.5 and 5: the bat is where the rule stops it both ways, and the ball is hit as hard as from there", () => {
		const room = open({ hitting: "new" }), wrong = [], read = [], touches = [];
		for (const side of ["inside", "outside"]) for (const height of ["high", "low"]) for (const [across, up] of [[4, 4], [2.5, 5]]) for (const ms of TIMES) {
			const { made, want } = besideRule(room, { x: spotAt(room.zone, side, across).x, y: spotAt(room.zone, height, up).y }, ms), said = unlike(made.contact, want), name = `${height} ${side} ${across} and ${up}`;
			touches.push(want.contact);
			if (ms === 0) read.push(`${name} ${told(made.contact)}`);
			if (said) wrong.push(`${name}, ${ms} ms: ${said}`);
		}
		const [ok, words] = tell(touches.length, wrong);
		return [ok && touches.includes(true) && touches.includes(false), `${words}; ${read.join(", ")}`];
	});
	row("T28 new, 5 in off inside: the bat stops along its own lean as the swing is turned, so the ball leaves as the rule has it", () => {
		const room = open({ hitting: "new" }), wrong = [], read = [], turns = [];
		for (const hit of ["line", "ground"]) for (const ms of [0, 15]) {
			const { made, want } = besideRule(room, spotAt(room.zone, "inside", 5), ms, hit), said = unlike(made.contact, want);
			turns.push(Math.abs(made.contact.turn?.deg ?? 0));
			read.push(`${hit} ${ms} ms ${told(made.contact)}`);
			if (said) wrong.push(`${hit}, ${ms} ms: ${said}`);
		}
		const [ok, words] = tell(turns.length, wrong);
		return [ok && Math.min(...turns) > 3, `${words}; ${read.join(", ")}; turned ${Math.min(...turns).toFixed(1)} deg or more`];
	});
	for (const hitting of HITTINGS) row(`C10 ${hitting}, the sides, 0 to 6 in off: on the draws both touch a better contact rating is at most 2 mph under a lower one, and past 2 off a swing 29 ms off at most 2 over one on time`, () => {
		const wrong = [], table = {}, cells = ["inside", "outside"].flatMap((side) => Array.from({ length: 2 * END_IN + 1 }, (_, i) => [side, i / 2])).filter((cell) => part.distance(...cell));
		let count = 0, fewest = Infinity;
		const most = [-Infinity, -Infinity];
		for (const contact of RATINGS) {
			const room = open({ hitting, contact });
			for (const [side, off] of cells) {
				const pitch = throwAt(room, spotAt(room.zone, side, off));
				for (const ms of TIMES) { table[[contact, side, off, ms]] = many(room, pitch, ms, PAIRED_DRAWS); count += 1; }
			}
		}
		const over = (more, less, kind, name) => {
			const { pairs, mph } = harderBy(table[more], table[less]);
			most[kind] = Math.max(most[kind], mph);
			fewest = Math.min(fewest, pairs);
			if (!(mph <= 2) || pairs < PAIRS_AT_LEAST) wrong.push(`${name} by ${mph.toFixed(2)} on ${pairs} draws`);
		};
		for (const [side, off] of cells) {
			for (const ms of TIMES) for (const [low, high] of [[1, 50], [1, 99], [50, 99]]) over([low, side, off, ms], [high, side, off, ms], 0, `${low} over ${high}, ${side} ${off}, ${ms} ms`);
			if (off > NORMAL_IN) for (const contact of RATINGS) for (const ms of [-29, 29]) over([contact, side, off, ms], [contact, side, off, 0], 1, `${ms} ms over on time, ${contact}, ${side} ${off}`);
		}
		const [ok, words] = tell(count, wrong);
		return [ok, `${words}; most ${most.map((mph) => mph.toFixed(2)).join(" and ")}, on ${fewest} draws or more`];
	});
	row("C16 with either choice kept and no picks, Swing Away on New and Work the Count give the same contact, 0, 4 and 6.1 in off, and at 6.1 neither touches", () => {
		const wrong = [], read = [];
		for (const hitting of HITTINGS) for (const off of [0, 4, 6.1]) for (const side of ["inside", "outside"]) {
			// New uses the ordinary swing only with no square marked. Aim both modes at that same point.
			const [count, live] = ["slow", "live"].map((mode) => open({ hitting: mode === "slow" ? hitting : "new", aim: "tap", mode, search: "&reach=14" })), sign = side === "inside" ? -1 : 1;
			live.between(() => live.pick({ swing: "normal", hit: "line" }));
			live.look("HIT_TYPES").line.aimUpIn = 0;
			const { pitch, swing } = countSwing(count, { timing: "middle", swing: "normal" }, { x: sign * (EDGE_IN + off) / EDGE_IN, y: 0 });
			live.look("nextAtBat")(true);
			const { type, speed, haste, x, y } = pitch, thrown = live.pitch({ type, speed, haste, x, y }), tapped = live.tap(swing.point, pressAt(thrown, swing.timingMs));
			const seen = [swing, tapped].map(({ contact }) => [contact.contact, contact.exit_mph, contact.launch_deg]);
			read.push(`${hitting} ${side} ${off}: ${seen[0][0] ? seen[0][1].toFixed(1) : "miss"}`);
			if (seen[0].some((value, i) => Math.abs(value - seen[1][i]) > .001) || (off > END_IN && seen.some(([hit]) => hit))) wrong.push(`${hitting} ${side} ${off}: ${JSON.stringify(seen)}`);
		}
		return [!wrong.length, wrong.length ? wrong.join("; ") : read.join(", ")];
	});
	// The strip beside the plate is drawn 3 in deep, so the middle of its middle square is 10 in out. Contact 50 reaches from there to that square's own corner, 7.292 in outside and
	// 7.244 inside, where the oval leans -.537 and -.587 rad: the sweet spots are 18 / 7.292 = 2.468 and 18 / 7.244 = 2.485. On the box's edge the ball is 1.5 from the aim, in the
	// spot, and nothing counts. 4 off it is 2.5 from the aim, 3.079 and 3.167 in the oval: 2.5 x (1 - 2.468 / 3.079) / 3 = .165 and 2.5 x (1 - 2.485 / 3.167) / 3 = .179 count. The bat stops 2
	// past the box outside and at the plate's edge inside, 2 and 4 short of the ball: 2.165 and 4.179. [the square, how far off, how far the bat is from the ball across the plate], in.
	row("C16 with the square beside the plate marked, the bat goes as far as by hand, 0 and 4 in off, and at 6.1 it does not touch", () => {
		const wrong = [], read = [], room = open({ mode: "slow" });
		for (const [side, off, want] of [[1, 0, 0], [1, 4, -2.165], [-1, 0, 0], [-1, 4, 4.179], [1, 6.1], [-1, 6.1]]) {
			const spot = { x: side * 10 * IN, y: .765 }, { pitch: { crossing }, swing } = countSwing(room, { timing: "middle", swing: "normal", spots: [spot], named: true }, { x: side * (EDGE_IN + off) / EDGE_IN, y: 0 });
			const at = `${side < 0 ? "inside" : "outside"} ${off}`, sent = (swing.effectiveAim.x - crossing.x) / IN, touches = off < END_IN;
			read.push(`${at}: ${touches ? sent.toFixed(3) : "miss"}`);
			if (swing.contact.contact !== touches || (touches && Math.abs(sent - want) > .003)) wrong.push(`${at}: ${swing.contact.kind}, the bat ${sent.toFixed(3)}, by hand ${want ?? "no touch"}`);
		}
		return [!wrong.length, wrong.length ? wrong.join("; ") : read.join(", ")];
	});
}

function shownRows(row, open, before) {
	for (const hitting of HITTINGS) row(`C11 ${hitting}: nothing of a ring is drawn past 6 in off, and nothing of the green${hitting === "new" ? "" : " or the barrel's"} past 2, before and after a swing`, () => {
		const wrong = [];
		let count = 0;
		const read = (room, state, name) => { for (const { points, color } of ringsOf(room, state)) { count += 1; const far = Math.max(...points.map((point) => offOf(room.zone, point))), end = endOf(room.isNew, color); if (far > end + .001) wrong.push(`${name}: ${color} to ${far.toFixed(2)}, ends at ${end}`); } };
		for (const [contact, search] of [[1, ""], [99, ""], ...(hitting === "new" ? [[99, "&reach=14"]] : [])]) {
			const room = open({ hitting, contact, search });
			read(room, { phase: "ready", swing: null }, `before, contact ${contact}${search}`);
			for (const side of SIDES) for (const off of [1, 4, 7]) { const swing = swingAt(room, throwAt(room, spotAt(room.zone, side, off)), 0); for (const phase of ["flight", "review"]) read(room, { phase, swing }, `${side} ${off}, contact ${contact}${search}, ${phase}`); }
		}
		return tell(count, wrong);
	});
	for (const hitting of HITTINGS) row(`C12 ${hitting}: after a tap on the ball a ball 1 in off is in the drawn green part, one at 4 in the outer part, one at 7 outside`, () => {
		const wrong = [], outer = hitting === "new" ? COLORS.yellow : COLORS.orange;
		let count = 0;
		for (const contact of RATINGS) {
			const room = open({ hitting, aim: "tap", contact });
			for (const side of ["inside", "outside"]) for (const [off, want] of [[1, "normal"], [4, "outer"], [7, "outside"]]) {
				const pitch = throwAt(room, spotAt(room.zone, side, off)), rings = ringsOf(room, { phase: "review", swing: swingAt(room, pitch, 0) });
				const isIn = (color) => holds(rings.findLast((ring) => ring.color === color).points, pitch.crossing);   // cut to nothing, a ring has no points
				const seen = isIn(COLORS.green) || (hitting === "standard" && isIn(COLORS.yellow)) ? "normal" : isIn(outer) ? "outer" : "outside";
				count += 1;
				if (seen !== want) wrong.push(`${side} ${off}, contact ${contact}: ${seen}`);
			}
		}
		return tell(count, wrong);
	});
	row("T29 new, contact 68, a tap on the ball: 5 in off at the sides no green is drawn, where the cut would leave a leaf of it; 3 in off it still is", () => {
		const room = open({ hitting: "new", aim: "tap", contact: 68 }), seen = [];
		for (const side of ["inside", "outside"]) for (const [off, want] of [[5, false], [3, true]]) for (const phase of ["flight", "review"]) {
			const swing = swingAt(room, throwAt(room, spotAt(room.zone, side, off)), 0);
			const drawn = ringsOf(room, { phase, swing }).some(({ color, points }) => color === COLORS.green && points.length > 0);
			seen.push({ name: `${side} ${off}, ${phase}: ${drawn ? "green" : "no green"}`, ok: drawn === want });
		}
		return tell(seen.length, seen.filter(({ ok }) => !ok).map(({ name }) => name));
	});
	for (const hitting of HITTINGS) row(`T25 ${hitting}: each ring drawn is its oval as it was judged, less what is past its end: every place in 1 in steps is in the ring when it is in both, and no line of the ring leaves the oval`, () => {
		const wrong = [], EDGE = .02;   // in: a place this near an edge is on neither side of it
		let count = 0, cut = 0;
		const read = (room, state, name) => {
			const ovals = ovalsOf(room, state), rings = ringsOf(room, state);
			if (rings.length !== ovals.length) wrong.push(`${name}: ${rings.length} rings, want ${ovals.length}`);
			for (const [i, { at, rx, ry, tilt, color, end }] of ovals.entries()) {
				if (rings[i]?.color !== color) { wrong.push(`${name}: ring ${i + 1} is ${rings[i]?.color}, want ${color}`); continue; }
				const shareOf = ({ x, y }) => { const dx = x - at.x, dy = y - at.y; return Math.hypot((dx * Math.cos(tilt) + dy * Math.sin(tilt)) / rx, (dy * Math.cos(tilt) - dx * Math.sin(tilt)) / ry); };
				// A line that runs along the end past the oval and back holds no place, so the places below cannot see it.
				const farthest = Math.max(0, ...rings[i].points.map(shareOf));
				if (farthest > 1.001) wrong.push(`${name}: ${color} is drawn at ${farthest.toFixed(2)} of its oval`);
				for (let across = -30; across <= 30; across++) for (let up = -5; up <= 55; up++) {
					const spot = { x: across * IN, y: up * IN }, off = offOf(room.zone, spot), share = shareOf(spot);
					if (Math.abs(share - 1) < EDGE || Math.abs(off - end) < EDGE) continue;
					count += 1; cut += share < 1 && off > end;
					const want = share < 1 && off < end;
					if (holds(rings[i].points, spot) !== want) wrong.push(`${name}: ${color} at ${across}, ${up} in is ${want ? "left out" : "drawn"}`);
				}
			}
		};
		for (const [contact, search] of [[1, ""], [99, ""], ...(hitting === "new" ? [[99, "&reach=14"]] : [])]) {
			const room = open({ hitting, contact, search }), { zone } = room;
			read(room, { phase: "ready", swing: null }, `before, contact ${contact}${search}`);
			const places = [...SIDES.flatMap((side) => [1, 4, 7].map((off) => [`${side} ${off}`, spotAt(zone, side, off)])), ["a corner", { x: spotAt(zone, "outside", 3).x, y: spotAt(zone, "high", 3).y }]];
			for (const [name, spot] of places) { const swing = swingAt(room, throwAt(room, spot), 29); for (const phase of ["flight", "review"]) read(room, { phase, swing }, `${name}, contact ${contact}${search}, ${phase}`); }
		}
		const [ok, words] = tell(count, wrong);
		return [ok && cut > 100, `${words}; ${cut} of an oval cut off`];
	});
	row("T27 new, 4 and 7 in off on each side, on time and 29 ms off: the aim the page shows is the one the bat was judged at, where the rule stops it, on a miss too", () => {
		const room = open({ hitting: "new" }), wrong = [], touches = [];
		for (const side of SIDES) for (const off of [4, 7]) for (const ms of TIMES) {
			const { made: { contact, effectiveAim }, want } = besideRule(room, spotAt(room.zone, side, off), ms);
			const judged = apartIn(effectiveAim, contact.geometry.aim), ruled = apartIn(effectiveAim, want.geometry.aim);
			touches.push(contact.contact);
			if (judged || ruled > SAME.placeIn) wrong.push(`${side} ${off}, ${ms} ms: shown ${judged.toFixed(2)} in from the judged aim, ${ruled.toFixed(2)} from the rule's`);
		}
		const [ok, words] = tell(touches.length, wrong), hits = touches.filter(Boolean).length;
		return [ok && hits > 0 && hits < touches.length, `${words}; ${hits} touched, ${touches.length - hits} missed`];
	});
	for (const hitting of HITTINGS) row(`C13 ${hitting}: a miss past 6 in off says "out of reach" and nothing of the timing, also as strike three; 5 off and late keeps today's words`, () => {
		const wrong = [];
		for (const strikes of [0, 2]) for (const [off, ms] of [[6.5, 60], [6.5, 0], [5, 60]]) {
			const [now, then] = [open, before].map((page) => {
				const room = page({ hitting }), pitch = throwAt(room, spotAt(room.zone, "outside", off));
				room.game.strikes = strikes;
				swingAt(room, pitch, ms);
				return room.finish().text;
			});
			const want = off > END_IN ? `${strikes ? "Strikeout swinging" : "Swinging strike"} — out of reach` : then;
			if (now !== want) wrong.push(`${off} off, ${ms} ms, ${strikes} strikes: "${now}", want "${want}"`);
		}
		return tell(6, wrong);
	});
}

function unitRows(row, open, before, { saved }) {
	row("T17 how far off the box a place is: 0 in it, 4 past one side, 5.66 at 4 and 4, the same for both batters' sides", () => {
		const room = open({ hitting: "new" }), { bottom, top } = room.zone, offBox = room.look("offBoxIn"), x = (EDGE_IN + 4) * IN;
		const seen = [[0, .8], [-8.5 * IN, top], [x, .8], [-x, .8], [0, top + 4 * IN], [0, bottom - 4 * IN], [x, top + 4 * IN], [-x, bottom - 4 * IN]].map(([across, y]) => offBox({ x: across, y }).toFixed(2)).join();
		return [seen === "0.00,0.00,4.00,4.00,4.00,4.00,5.66,5.66", seen];
	});
	row("T18 how much of the weak part a ball has: 0 up to 2 in off, half at 4, all of it at 6", () => {
		const room = open({ hitting: "new" }), seen = [0, 1, 2, 3, 4, 6, 9].map((off) => room.look("reachWeakness")(spotAt(room.zone, "outside", off)).toFixed(3)).join();
		return [seen === "0.000,0.000,0.000,0.250,0.500,1.000,1.000", seen];
	});
	row("T19 how far past New's stop a ball is: the plate's edge on the batter's side, 2 in past the box on the others, and mirrored for a left-handed batter", () => {
		const room = open({ hitting: "new" }), past = room.look("pastStop");
		const seen = (bats) => SIDES.flatMap((side) => [1, 2, 4].map((off) => { const { x, y } = past(spotAt(room.zone, side, off), bats); return `${(x / IN).toFixed(2)}/${(y / IN).toFixed(2)}`.replaceAll("-0.00", "0.00"); })).join(" ");
		const heights = "0.00/0.00 0.00/0.00 0.00/2.00 0.00/0.00 0.00/0.00 0.00/-2.00";
		const want = { R: `-1.00/0.00 -2.00/0.00 -4.00/0.00 0.00/0.00 0.00/0.00 2.00/0.00 ${heights}`, L: `0.00/0.00 0.00/0.00 -2.00/0.00 1.00/0.00 2.00/0.00 4.00/0.00 ${heights}` };
		return [Object.keys(want).every((bats) => seen(bats) === want[bats]), Object.keys(want).map((bats) => `${bats}: ${seen(bats)}`).join("; ")];
	});
	row("T19 new, a line drive on time 4 in off, the page's aim on the ball, is hit 75 mph high and 87 low, within 3: the stop goes by the ball, not by the aim", () => {
		const room = open({ hitting: "new" });
		room.look("() => { autoAim = ({ x, y, z }) => v(x, y, z); }")();   // the page's aim on the ball
		const [high, low] = ["high", "low"].map((side) => speedOf([swingAt(room, throwAt(room, spotAt(room.zone, side, 4)), 0)]));
		return [Math.abs(high - 75) <= 3 && Math.abs(low - 87) <= 3, `high ${high.toFixed(1)}, low ${low.toFixed(1)}`];
	});
	row("T20 the lean of the planned swing is the lean of the swing the bat makes, with and without a turn", () => {
		const room = open({ hitting: "new" }), bat = room.look("geometricBatting"), batter = room.look("BATTER"), wrong = [], leans = new Set();
		// The planned bat runs the same from the box's edge on, so a place in the box is read too: two places a side, three turns, 24 leans.
		for (const side of SIDES) for (const off of [-4, 0, 5]) for (const turnDeg of [0, -14, 9]) for (const ms of [0, 29]) {
			const pitch = throwAt(room, spotAt(room.zone, side, off)), aim = room.look("v")(pitch.crossing.x, pitch.crossing.y, 0);
			const { geometry } = bat.contact({ pitch, aim, zone: room.zone, tapMs: pitch.meetMs - 50 + ms, contactPoseMs: 50, batter, type: "normal", allowContact: false, turnDeg });
			const made = seenLean(geometry), planned = bat.seenLeanAt({ aim, zone: room.zone, turnDeg });
			leans.add(planned.toFixed(4));
			if (!(Math.abs(made - planned) < 1e-9)) wrong.push(`${side} ${off}, turned ${turnDeg}: ${planned}, the swing's ${made}`);
		}
		const [ok, words] = tell(72, wrong);
		return [ok && leans.size >= 24, `${words}; ${leans.size} leans`];
	});
	row("T21 Tin League's judge asked without the limit's two inputs gives the whole result it gave before", () => {
		const [now, then] = [open, before].map((page) => page({ hitting: "standard" })), wrong = [];
		let count = 0;
		for (const side of SIDES) for (const off of [0, 1, 3, 5, 8]) for (const aimOff of [0, 3]) for (const late of [0, -.02, .03, .07]) {
			const [a, b] = [now, then].map((room) => {
				const { TL } = room, pitch = throwAt(room, spotAt(room.zone, side, off)), { x, y } = pitch.crossing;
				return JSON.stringify(TL.Contact.resolve(pitch.path, { type: TL.Swing.NORMAL, click_t: TL.Contact.at_plate(pitch.path).t + late - TL.Swing.swing_time(TL.Swing.NORMAL), aim: new TL.Vec2(x + aimOff * IN, y), zone: room.zone, tap_scale: 1 / 3, slide_scale: 1 / 2 }, room.look("BATTER")));
			});
			count += 1;
			if (a !== b) wrong.push(`${side} ${off}, ${late} s`);
		}
		return tell(count, wrong);
	});
	row("T22 standard, 6.5 in off and 60 ms late: neither the judge nor the saved record calls it a miss of the timing, though without the limit both did", () => {
		const [now, then] = [open, before].map((page) => {
			const room = page({ hitting: "standard", aim: "tap" }), pitch = throwAt(room, spotAt(room.zone, "outside", 6.5)), swing = swingAt(room, pitch, 60), { balls, strikes } = room.game;
			const kept = saved.of({ at: 1, level: "mlb", pitch, swing, play: null, balls, strikes, text: room.finish().text });
			return [swing.contact.contact, swing.contact.timing_miss, kept.swing.contact, kept.swing.timingMiss, saved.problemOf(kept)].join();
		});
		return [now === "false,false,false,false," && then === "false,true,false,true,", `touched, a miss of the timing, both as saved: ${now} without the limit ${then}`];
	});
}

async function main(args) {
	const isAll = args.includes("--all"), [folder = HERE, untouched, only] = args.filter((arg) => arg !== "--all");
	const started = Date.now(), { check, passed, failures } = checker(), at = resolve(folder);
	const open = await opener(at), before = untouched ? await opener(resolve(untouched)) : await opener(at, { limitOff: true });
	console.log(untouched ? "Beside an untouched copy." : "Beside the same page with the limit's numbers out of reach.");
	console.log(isAll ? "Every case." : "C4 and C10: the fixed part of a normal run; --all plays every case.");
	const extra = { ...partOf(isAll), saved: loadPage(["tl-physics"], join(at, PAGE), ["stats-record.js"]).CountStats.record };
	// A row that throws fails as an ERROR, apart from one with a wrong value: only a wrong value shows that a broken version was caught.
	const ids = only?.split(","), row = (name, body) => {
		if (ids && !ids.includes(name.split(" ")[0])) return;
		const from = Date.now(), took = () => ` (${((Date.now() - from) / 1000).toFixed(1)} s)`;
		try { const [ok, detail] = body(); check(name, ok, detail + took()); } catch (e) { check(name, false, `ERROR ${String(e.stack).split("\n").slice(0, 3).join(" ")}`); }
	};
	for (const rows of [limitRows, sameRows, speedRows, shownRows, unitRows]) rows(row, open, before, extra);
	console.log(`${passed()} passed, ${failures.length} failed, ${((Date.now() - started) / 1000).toFixed(0)} s`);
	process.exitCode = failures.length ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));

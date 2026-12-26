// node swing-check.mjs [folder]: where the New hitting's swings send the ball, and when its bat meets it: on time goes up the middle, early
// is pulled, late goes the other way (bb-1950). On time is a pitch's best moment, sooner inside and later outside (bb-2011): N1 to N7 hold it, under Standard too.
// The rows play the page's own parts in node (stand-in-page.mjs). Which hitting is in force,
// and what each hands its judge pick by pick, is hitting-check.mjs's job. Degrees are for a right-handed batter: minus is pull, plus the opposite field.
// folder: the copy to check, the one this file is in when left out; the bat's geometry is always the one beside this file.
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { HOMER_TAPS, NEW_PICKS } from "./derby-rows.mjs";
import { carryFor } from "./geom/swing-carry.mjs";
import { SWEET_SPOT_FROM_KNOB_M, createSwing, withCarry } from "./geom/swing-geom.mjs";
import { readText } from "./read-text.mjs";
import { openPage, Point, bestMsOf, pressAt } from "./stand-in-page.mjs";
import { checker } from "./tl-blocks.mjs";

const KINDS = ["four-seam", "sinker", "slider", "changeup", "curveball"], HITS = Object.keys(NEW_PICKS), CONTROLS = ["tap", "hold"];
const UP_THE_MIDDLE_DEG = 10, OFF_MS = 20;
const LANDS_WITHIN_DEG = 3;   // of where the rule sends it: .9 degrees a ms, 13.4 a plate half: as far as two hitters may be apart (turn-check.mjs, T1)
const FASTBALL_MPH = 94, HELD_MS = 300, IN = .0254, DEG = 180 / Math.PI;   // HELD_MS: a Normal swing on a hold
const AVERAGE = { contact: 50, timing: 50, power: 50, speed: 50, aggressive: 50 };
// The shaft leads the line from the hub through the sweet spot by 1 degree (D1's SHAFT_LAG, -1), and the sweet spot moves square to that line.
const SHAFT_TO_PATH_DEG = 90 - 1, SHAFT_OFF_DEG = .01;
const TURNED_DEG = 7;   // how far S15 turns a swing
// How steeply the bat climbs as it meets a waist-high pitch at each x, m. Worked out by hand from D1's 10.5 degrees, Morishita's 14.458 degrees
// a meter of depth and the 37.4 degree bat plane. With his measured 8.9 in the slope the two sides move by .0066, so the limit is under that.
const CLIMB_DEG = [[-.15, 12.8705], [0, 9.9913], [.15, 7.0636]], CLIMB_OFF_DEG = .001;
// The share of a miss in time that New counts at timing rating 50, and the misses it is measured at, ms.
const COUNTED = .41, MISSED_MS = [-30, 30];
// Where a pitch crosses, in from the middle, minus is inside; and how far off time the best moment is there, ms: 13.4 degrees a plate half, 8.5 in, at .9 a ms, the same past
// the plate's edge.
const PLACES = [-7, 0, 7], BEST_MS = [[-12, -14.89], [-8.5, -14.89], [-7, -12.26], [0, 0], [7, 12.26], [8.5, 14.89], [12, 14.89]], BEST_OFF_MS = .01;
// Where a swing on time lands at each of PLACES, degrees: 13.4 a plate half is 11.04 at 7 in.
const LANDS = [-11.04, 0, 11.04];
// Where S4 plays: Swing Away at MLB, then a level and a mode whose clocks run differently, each with the hits he can swing for there that have a shift.
const SHIFTED = [["", {}, ["ground"]], [", at the Youth level's slower pitch", { level: "youth" }, ["ground"]]];
// Off the ball, in: past the 6 in that New's reach is at contact rating 50 for a tap he aims. Of an aim of the page's .433 counts there, so its edge is 13.8 in off along the bat, and straight across, which the bat leans from, 11.1.
const FAR_IN = 8, PAGE_NEAR_IN = 10, PAGE_FAR_IN = 13;

// A page with New hitting, unless told other, in `mode`, this man at the plate, and the controls chosen. A hold's own aim scatter is taken away, so every swing is
// aimed where the row says: a hold `aimedOff` in outside the ball.
function openNew(folder, { hitting = "new", mode = "live", level = "mlb", seed = "swing", controls = "tap", man = AVERAGE, aimedOff = 0 } = {}) {
	const room = openPage(folder, `?mode=${mode}&level=${level}&seed=${seed}&contact=${hitting}&aim=tap`), { look } = room;
	look("order").pinned = man;
	look("nextAtBat")(true);
	room.between(() => room.choose("batting-controls", controls));
	look("(still) => { autoAim = still; }")(({ x, y, z }) => new Point(x + aimedOff * IN, y, z));
	return room;
}
const pickHit = (room, controls, hit) => room.between(() => room.pick(controls === "hold" ? { hit } : { hit, swing: "normal" }));
// The next pitch, of this kind, waist high and `across` in from the middle.
function pitchAcross(room, kind, across) {
	room.look("nextAtBat")(true);
	const { ratio, ...looks } = room.look("Staff.KINDS")[kind];
	return room.pitch({ type: { kind, ...looks, speedRatio: ratio }, x: across / 8.5, y: 0, speed: FASTBALL_MPH * ratio });
}
const middlePitch = (room, kind) => pitchAcross(room, kind, 0);
// One press at `pitch`, `ms` off its best moment and `off` ({ dx, dy }, in) the ball: the swing it made, or null.
function press(room, controls, pitch, ms = 0, { dx = 0, dy = 0 } = {}) {
	room.again();
	const at = pressAt(pitch, ms), { x, y } = pitch.crossing;
	return controls === "hold" ? room.hold(at, HELD_MS) : room.tap(new Point(x + dx * IN, y + dy * IN), at);
}
// The same, where it has to make one.
function swing(room, controls, pitch, ms, off) {
	const made = press(room, controls, pitch, ms, off);
	if (!made) throw new Error(`the page made no swing of a ${controls} ${ms} ms off`);
	return made;
}
// Where a hit ball comes down, as a bearing from where it was hit; NaN for a swing that did not touch it.
function landingDeg(room, { contact }) {
	if (!contact.contact) return NaN;
	const { velocity, contact_at, spin } = contact.state;
	const { landing } = room.look("withBattedFlight")(contact, () => room.TL.Flight.predict(contact_at, velocity, undefined, spin));
	return Math.atan2(landing.x - contact_at.x, contact_at.z - landing.z) * DEG;
}
// Asks, after a press, whether the bat was allowed to touch the ball, as the collision was told; "no swing" when the press made none.
function watchCutoff(room) {
	const judge = room.look("geometricBatting"), { contact } = judge;
	let allowed = "no swing";
	judge.contact = (asked) => { allowed = asked.allowContact; return contact(asked); };
	return () => { const seen = allowed; allowed = "no swing"; return seen; };
}
// The middle one of an odd number of numbers.
const median = (list) => [...list].sort((a, b) => a - b)[(list.length - 1) / 2];
const degrees = (list) => list.map((deg) => deg.toFixed(1)).join(" ");
const plannedMs = ({ contact }) => contact.geometry.plannedTime * 1000;

function checkAll(folder) {
	const { row, failures, passed } = checker();

	for (const controls of CONTROLS) row(`S2 New, a ${controls} on time and on a middle pitch: every hit he picks lands within ${UP_THE_MIDDLE_DEG} degrees of the middle`, () => {
		const room = openNew(folder, { controls });
		const seen = HITS.map((hit) => [hit, KINDS.map((kind) => { const pitch = middlePitch(room, kind); pickHit(room, controls, hit); return landingDeg(room, swing(room, controls, pitch)); })]);
		return [seen.every(([, landed]) => landed.every((deg) => Math.abs(deg) <= UP_THE_MIDDLE_DEG)), seen.map(([hit, landed]) => `${hit} ${degrees(landed)}`).join("; ")];
	});
	row(`S3 New, a line drive on a middle pitch: ${OFF_MS} ms early lands at -18 degrees, on time at 0 and ${OFF_MS} ms late at 18, within ${LANDS_WITHIN_DEG}`, () => {
		const room = openNew(folder), at = (ms) => KINDS.map((kind) => { const pitch = middlePitch(room, kind); pickHit(room, "tap", "line"); return landingDeg(room, swing(room, "tap", pitch, ms)); });
		const [early, onTime, late] = [-OFF_MS, 0, OFF_MS].map(at);
		return [[[early, -18], [onTime, 0], [late, 18]].every(([seen, want]) => seen.every((deg) => Math.abs(deg - want) <= LANDS_WITHIN_DEG)),
			`early ${degrees(early)}; on time ${degrees(onTime)}; late ${degrees(late)}`];
	});
	for (const [where, at, hits] of SHIFTED) row(`S4 the pick moves the planned swing by its own ms, whatever his timing rating forgives, and not the timing he is shown${where}`, () => {
		const wrong = [];
		let count = 0;
		for (const controls of CONTROLS) for (const timing of [20, 99]) {
			const room = openNew(folder, { ...at, controls, man: { ...AVERAGE, timing } }), derby = at.mode === "derby", types = room.look("HIT_TYPES");
			const pitch = derby ? room.pitch() : middlePitch(room, "four-seam");
			for (const hit of hits) for (const ms of [-15, 0, 15]) {
				if (!derby) pickHit(room, controls, hit);   // the derby picks for him
				const { meetMs } = types[hit], moved = swing(room, controls, pitch, ms);
				types[hit].meetMs = 0;
				const still = swing(room, controls, pitch, ms), by = plannedMs(moved) - plannedMs(still);
				types[hit].meetMs = meetMs;
				count += 1;
				if (Math.abs(by - NEW_PICKS[hit].meetMs) > .001 || Math.abs(moved.timingMs - ms) > .001 || moved.timingMs !== still.timingMs || moved.tapMs !== still.tapMs) wrong.push(`${controls}, timing ${timing}, ${hit}, ${ms} ms: moved ${by.toFixed(3)} ms, shown ${moved.timingMs.toFixed(3)} and ${still.timingMs.toFixed(3)}`);
			}
		}
		return [count === 12 * hits.length && !wrong.length, `${count} swings, ${wrong.length} wrong${wrong.length ? `; ${wrong[0]}` : ""}`];
	});
	row("S5 the cutoff (90 ms on a middle pitch) reads his own timing, at timing rating 99, whose edge in time comes later: a fly 89 ms early and a ground ball 89 ms late may still touch, a ground ball 91 ms early may not, and a fly 91 ms late is no swing", () => {
		const seen = CONTROLS.map((controls) => {
			const room = openNew(folder, { controls, man: { ...AVERAGE, timing: 99 } }), pitch = middlePitch(room, "four-seam"), allowed = watchCutoff(room);
			return [["fly", -89], ["ground", -91], ["ground", 89], ["fly", 91]].map(([hit, ms]) => { pickHit(room, controls, hit); press(room, controls, pitch, ms); return allowed(); }).join(", ");
		});
		return [seen.every((all) => all === "true, false, true, no swing"), `tap: ${seen[0]}; hold: ${seen[1]}`];
	});
	row(`S5b New's reach (6 in at contact rating 50) asks what counts of the miss, on time: a tap he aims ${FAR_IN} in off may not touch; a hold, .433 of whose miss counts, may ${FAR_IN} and ${PAGE_NEAR_IN} in off and may not ${PAGE_FAR_IN} in off; each has a reach`, () => {
		const seen = [["tap", FAR_IN], ["hold", FAR_IN], ["hold", PAGE_NEAR_IN], ["hold", PAGE_FAR_IN]].map(([controls, offIn]) => {
			const room = openNew(folder, { controls, aimedOff: offIn }), pitch = middlePitch(room, "four-seam"), allowed = watchCutoff(room);
			pickHit(room, controls, "line");
			const { reach, aimIn } = swing(room, controls, pitch, 0, { dx: offIn });
			return `${controls} ${aimIn.toFixed(0)} in, ${reach ? "a reach" : "no reach"}, ${allowed()}`;
		});
		return [seen.join("; ") === "tap 8 in, a reach, false; hold 8 in, a reach, true; hold 10 in, a reach, true; hold 13 in, a reach, false", seen.join("; ")];
	});
	row(`S11b a miss in time at timing rating 50 counts ${COUNTED} of itself, early and late`, () => {
		const room = openNew(folder), pitch = middlePitch(room, "four-seam");
		pickHit(room, "tap", "line");   // the hit with no shift of its own
		const planned = (ms) => plannedMs(swing(room, "tap", pitch, ms)), onTime = planned(0), seen = MISSED_MS.map((ms) => (planned(ms) - onTime) / ms);
		return [seen.every((share) => Math.abs(share - COUNTED) < 1e-6), `early ${seen[0].toFixed(6)}, late ${seen[1].toFixed(6)}`];
	});
	for (const controls of CONTROLS) row(`S9 the derby under New, a ${controls} on time: lands within ${UP_THE_MIDDLE_DEG} degrees of the middle`, () => {
		const room = openNew(folder, { mode: "derby", controls });
		const landed = KINDS.map(() => { const deg = landingDeg(room, swing(room, controls, room.pitch())); room.finish(); return deg; });
		return [landed.every((deg) => Math.abs(deg) <= UP_THE_MIDDLE_DEG), degrees(landed)];
	});
	row("S9b the derby under New, on the ball: the bat is sent as far off it as the fly ball asks", () => {
		const seen = CONTROLS.map((controls) => {
			const room = openNew(folder, { mode: "derby", controls }), pitch = room.pitch(), { aim } = swing(room, controls, pitch).contact.geometry;
			return [(aim.x - pitch.crossing.x) / IN, (aim.y - pitch.crossing.y) / IN];
		});
		return [seen.every(([across, up]) => Math.abs(across) < 1e-6 && Math.abs(up - NEW_PICKS.fly.aimUpIn) < 1e-6), `tap, then hold, in: ${seen.map((off) => off.map((inches) => inches.toFixed(3)).join(" across, ")).join(" up; ")} up`];
	});
	row("S10 the derby's homer tap is a homer on 8 pitches of 8 under New", () => {
		const room = openNew(folder, { mode: "derby", seed: "shots", man: null }), { ms, ...off } = HOMER_TAPS.new;
		const seen = Array.from({ length: 8 }, () => { swing(room, "tap", room.pitch(), ms, off); const { ruling, scoring } = room.game.play ?? {}; room.finish(); return scoring === "home_run" ? "homer" : ruling ?? "miss"; });
		return [seen.every((what) => what === "homer"), seen.join(", ")];
	});
	for (const [where, at] of [["", {}], [", in the derby", { mode: "derby" }]]) row(`S14 the fly ball on time is hit within 1.5 mph of the hardest of ${OFF_MS / 2} ms early, on time and ${OFF_MS / 2} ms late${where}`, () => {
		const room = openNew(folder, at), derby = at.mode === "derby";
		const seen = KINDS.map((kind) => {
			const pitch = derby ? room.pitch() : middlePitch(room, kind);
			if (!derby) pickHit(room, "tap", "fly");
			const exits = [-OFF_MS / 2, 0, OFF_MS / 2].map((ms) => swing(room, "tap", pitch, ms).contact.exit_mph);
			if (derby) { room.again(); room.finish(); }
			return exits;
		});
		return [seen.every((exits) => exits[1] >= Math.max(...exits) - 1.5), seen.map(degrees).join("; ")];
	});
	row(`S15 a swing turned ${TURNED_DEG} degrees turns whole, inside, middle and outside: its path and its shaft each go ${TURNED_DEG} farther to the pull side, as steeply up, through the same spot`, () => {
		// Bearings, below 0 to the pull side: of the way the sweet spot goes and of the shaft, knob to tip.
		const seen = CLIMB_DEG.map(([x]) => {
			const [plain, turned] = [0, TURNED_DEG].map((turnDeg) => {
				const { knob, tip, sweetSpot, sweetSpotVelocity: way, attackAngleDeg } = createSwing({ x, height: .765, zoneBottom: .46, zoneTop: 1.07, turnDeg }).contact;
				return { path: Math.atan2(way.x, way.z) * DEG, shaft: Math.atan2(tip.x - knob.x, tip.z - knob.z) * DEG, attackAngleDeg, sweetSpot };
			});
			const { x: across, y: up, z: out } = plain.sweetSpot;
			return { path: turned.path - plain.path, shaft: turned.shaft - plain.shaft, climb: turned.attackAngleDeg - plain.attackAngleDeg,
				moved: Math.hypot(turned.sweetSpot.x - across, turned.sweetSpot.y - up, turned.sweetSpot.z - out) };
		});
		return [seen.every(({ path, shaft, climb, moved }) => Math.abs(path + TURNED_DEG) < SHAFT_OFF_DEG && Math.abs(shaft + TURNED_DEG) < SHAFT_OFF_DEG && Math.abs(climb) < CLIMB_OFF_DEG && moved < 1e-6),
			seen.map(({ path, shaft, climb, moved }) => `path ${path.toFixed(3)}, shaft ${shaft.toFixed(3)}, climb ${climb.toFixed(4)}, ${moved.toFixed(6)} m`).join("; ")];
	});
	// The bat alone, on waist-high pitches inside, down the middle and outside, m.
	const contactAt = (x) => createSwing({ x, height: .765, zoneBottom: .46, zoneTop: 1.07 }).contact;
	row(`S1b the shaft is ${SHAFT_TO_PATH_DEG} degrees from the bat's path as it meets the ball, inside, middle and outside: no pitch turns it further`, () => {
		const seen = CLIMB_DEG.map(([x]) => {
			const { knob, tip, sweetSpotVelocity: way } = contactAt(x), shaft = { x: tip.x - knob.x, y: tip.y - knob.y, z: tip.z - knob.z };
			const length = (to) => Math.hypot(to.x, to.y, to.z);
			return Math.acos((shaft.x * way.x + shaft.y * way.y + shaft.z * way.z) / length(shaft) / length(way)) * DEG;
		});
		return [seen.every((deg) => Math.abs(deg - SHAFT_TO_PATH_DEG) < SHAFT_OFF_DEG), seen.map((deg) => deg.toFixed(3)).join(" ")];
	});
	row(`S1c the bat climbs ${CLIMB_DEG.map(([, deg]) => deg).join(", ")} degrees as it meets an inside, a middle and an outside pitch`, () => {
		const seen = CLIMB_DEG.map(([x]) => contactAt(x).attackAngleDeg);
		return [seen.every((deg, i) => Math.abs(deg - CLIMB_DEG[i][1]) < CLIMB_OFF_DEG), seen.map((deg) => deg.toFixed(4)).join(" ")];
	});
	row(`N1 the best moment: ${BEST_MS.map(([across, ms]) => `${ms} ms at ${across} in`).join(", ")}`, () => {
		const { look } = openNew(folder), seen = BEST_MS.map(([across]) => look("bestMomentMs")({ x: across * IN }));
		return [seen.every((ms, i) => Math.abs(ms - BEST_MS[i][1]) <= BEST_OFF_MS), seen.map((ms) => ms.toFixed(3)).join(" ")];
	});
	row(`N2 Standard, timing rating 50: a tap at the crossing leaves within 4 degrees of the same side at ${PLACES.join(", ")} in`, () => {
		const room = openNew(folder, { hitting: "standard" });
		const seen = PLACES.map((across) => { const pitch = pitchAcross(room, "four-seam", across); return swing(room, "tap", pitch, -bestMsOf(pitch)).contact.spray_deg; });
		return [Math.max(...seen) - Math.min(...seen) <= 4, degrees(seen)];
	});
	// The page's own hold gives Standard its fly ball; a tap there picks no hit.
	for (const [hitting, controls, hits] of [["new", "tap", HITS], ["standard", "hold", ["fly"]]]) for (const hit of hits) {
		row(`N3 ${hitting}, ${hit}, on time: the median lands within ${LANDS_WITHIN_DEG} of ${LANDS.join(", ")} degrees at ${PLACES.join(", ")} in`, () => {
			const room = openNew(folder, { hitting, controls });
			const seen = PLACES.map((across) => median(KINDS.map((kind) => { const pitch = pitchAcross(room, kind, across); pickHit(room, controls, hit); return landingDeg(room, swing(room, controls, pitch)); })));
			return [seen.every((deg, i) => Math.abs(deg - LANDS[i]) <= LANDS_WITHIN_DEG), degrees(seen)];
		});
	}
	for (const rating of [50, 99]) row(`N4 New, rated ${rating}: ${OFF_MS} ms early leaves within 3 mph and 3 degrees of launch of on time, and meets the ball within half an inch of the sweet spot, at ${PLACES.join(", ")} in`, () => {
		const room = openNew(folder, { man: { ...AVERAGE, contact: rating, timing: rating, power: rating } });
		const seen = PLACES.map((across) => {
			const pitch = pitchAcross(room, "four-seam", across);
			pickHit(room, "tap", "line");
			const [early, onTime] = [-OFF_MS, 0].map((ms) => swing(room, "tap", pitch, ms).contact);
			return [early.exit_mph - onTime.exit_mph, early.launch_deg - onTime.launch_deg, (early.along_m - SWEET_SPOT_FROM_KNOB_M) / IN];
		});
		return [seen.every(([mph, deg, inches]) => Math.abs(mph) <= 3 && Math.abs(deg) <= 3 && Math.abs(inches) <= .5), `mph, degrees, in: ${seen.map((off) => off.map((n) => n.toFixed(2)).join(" ")).join("; ")}`];
	});
	row("N5 New's edge in time on a middle pitch, early and late: rated 50, 53 ms off may touch and 54 may not; rated 20, 34.9 may; rated 99, 89 may", () => {
		const seen = [[50, 53, true], [50, 54, false], [20, 34.9, true], [99, 89, true]].flatMap(([timing, ms, may]) => {
			const room = openNew(folder, { man: { ...AVERAGE, timing } }), pitch = middlePitch(room, "four-seam"), allowed = watchCutoff(room);
			return [-ms, ms].map((off) => { press(room, "tap", pitch, off); const saw = allowed(); return { ok: saw === may, words: `${timing} at ${off} ms: ${saw}` }; });
		});
		return [seen.every(({ ok }) => ok), seen.map(({ words }) => words).join(", ")];
	});
	for (const hitting of ["standard", "new"]) for (const mode of ["live", "derby"]) row(`N7 ${hitting}, ${mode}: the contact is where the pitch is at the contact's own time, within 1.5 in, up to 60 ms off${hitting === "standard" && mode === "derby" ? ", at the speed it was thrown" : ""}`, () => {
		// Rated 99, so a swing 60 ms off still touches the ball.
		const room = openNew(folder, { hitting, mode, man: { contact: 99, timing: 99, power: 99, speed: 50, aggressive: 50 } }), { Field } = room.TL, far = [];
		for (const across of mode === "derby" ? [0] : PLACES) {
			const pitch = mode === "derby" ? room.pitch() : pitchAcross(room, "four-seam", across);
			for (const ms of [-60, -OFF_MS, 0, OFF_MS, 60]) {
				const { contact } = swing(room, "tap", pitch, ms), { path, haste, flightMs } = pitch;
				// Read off the path, which no mitt stops. Standard judges a derby pitch, seen faster than it is thrown, at the speed it was thrown.
				const sinceCrossing = (contact.t_contact - flightMs / 1000) * (hitting === "standard" ? 1 : haste);
				far.push(contact.contact ? contact.state.contact_at.sub(path.position_at(path.time_at_z(Field.FRONT_Z) + sinceCrossing)).length() / IN : NaN);
			}
		}
		return [far.every((inches) => inches <= 1.5), `in: ${far.map((inches) => inches.toFixed(2)).join(" ")}`];
	});
	// A straight 90 mph ball at a swing planned for .4 s, and the swing the hands carry to it.
	const planAt = (across, offMs) => createSwing({ x: across * IN, height: .765, zoneBottom: .46, zoneTop: 1.07, contactTime: .4 + offMs / 1000 });
	row(`N11 the carry: a ball met up to 40 ms early or late, at ${PLACES.join(", ")} in, is touched at the sweet spot, as far over the bat as he meant`, () => {
		const wrong = [], TOUCH_M = .067, away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
		let count = 0;
		for (const across of PLACES) for (const offMs of [-40, -20, 0, 20, 40]) {
			const aim = { x: across * IN, y: .765 }, plain = planAt(across, offMs), depth = planAt(across, 0).contact.sweetSpot.z + TOUCH_M, ballAt = (time) => ({ ...aim, z: depth - 40 * (time - .4) });
			const carried = withCarry(carryFor(plain, { ballAt, crossing: aim, aim, touchM: TOUCH_M }), () => planAt(across, offMs));
			// The first moment the ball is TOUCH_M from the bat's line, stepping a hundredth of a ms, and where along the bat that is.
			let along = NaN, over = NaN;
			for (let offset = -.05; offset < .05 && Number.isNaN(along); offset += 1e-5) {
				const pose = carried.geometryAtOffset(offset), { knob, tip, sweetSpot } = pose, ball = ballAt(pose.time), length = away(tip, knob);
				const way = { x: (tip.x - knob.x) / length, y: (tip.y - knob.y) / length, z: (tip.z - knob.z) / length };
				const at = (ball.x - knob.x) * way.x + (ball.y - knob.y) * way.y + (ball.z - knob.z) * way.z;
				if (away(ball, { x: knob.x + at * way.x, y: knob.y + at * way.y, z: knob.z + at * way.z }) <= TOUCH_M) { along = at; over = ball.y - sweetSpot.y; }
			}
			count += 1;
			const off = [along - SWEET_SPOT_FROM_KNOB_M, over - (aim.y - plain.contact.sweetSpot.y)].map((m) => m / IN);
			if (!off.every((inches) => Math.abs(inches) <= .1)) wrong.push(`${across} in, ${offMs} ms: ${off.map((inches) => inches.toFixed(2)).join(" along, ")} in up`);
		}
		return [count === 15 && !wrong.length, `${count} swings, ${wrong.length} wrong${wrong.length ? `; ${wrong[0]}` : ""}`];
	});
	row("N11 a carry is put back after an error: the next swing is made without one", () => {
		const { x, y } = planAt(0, 0).contact.sweetSpot;
		let moved = null, threw = false;
		try { withCarry({ x: .1, y: .2 }, () => { moved = planAt(0, 0).contact.sweetSpot; throw new Error("stopped"); }); } catch { threw = true; }
		const after = planAt(0, 0).contact.sweetSpot;
		return [threw && Math.abs(moved.x - x - .1) < 1e-12 && Math.abs(moved.y - y - .2) < 1e-12 && after.x === x && after.y === y, `carried ${(moved.x - x).toFixed(3)} and ${(moved.y - y).toFixed(3)} m, then ${after.x - x} and ${after.y - y}`];
	});
	row("S13 the extra turn on inside pitches is gone from the bat and the page", () => {
		const GONE = ["INSIDE_SHAFT", "ADVANCE"].join("_");   // in two pieces, as hitting-check.mjs's T8 does
		const files = ["geom", "page"].flatMap((part) => readdirSync(join(folder, part), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)));
		const found = files.filter((file) => readText(file).includes(GONE));
		return [files.length > 100 && !found.length, `${files.length} files read, found in ${found.length}`];
	});
	console.log(failures.length ? `SWING: FAIL ${failures.length}` : `SWING: PASS ${passed()}`);
	return failures.length === 0;
}

process.exitCode = checkAll(process.argv[2] ?? import.meta.dirname) ? 0 : 1;

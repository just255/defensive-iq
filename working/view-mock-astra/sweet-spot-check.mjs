// node sweet-spot-check.mjs [folder] [before]: how much of a miss counts under New hitting, of a tap he aims (bb-2001): none inside the
// sweet spot, past it only the distance beyond its edge, and outside the reach he misses, alike in Swing Away, the derby and Work the Count. An aim of the page's
// counts by how far it is off the ball at every distance, inside the spot too (bb-2169): G1 to G5, K7, K10 and K11. His reach is asked with the miss that counts: all of it for
// a tap he aims, the page's share of it for an aim of the page's, which so touches from farther off (K7, K10).
// The rows play the page's own parts in node (stand-in-page.mjs). folder: the copy to check, the one this file is in when left out. before: a copy
// of the page from before the sweet spot; K5 plays it beside `folder`, and is not run without it. Exit 0 on PASS, 1 on any [FAIL].
import { RING_COLORS, SWEET_SHARE as SWEET, aimUpM, newTapCounts } from "./derby-rows.mjs";
import { AIM_KEY, CONTROLS_KEY, HELD_MS, HITS, HITTING_KEY, IN, SWINGS, askOnly, countSwing, everyPick, everyToss, missWhole, openPage, phone, pressAt, spotOff, tapOff, watchJudge } from "./stand-in-page.mjs";
import { LEVEL_SHARE } from "./swing-by-hand.mjs";
import { checker } from "./tl-blocks.mjs";

// By contact rating, worked out by hand: how far the reach goes along its long side, in (6 at 50, half as much again at 99, on one straight line), and
// the share of a miss that a tap counts (a third at 50, its square at 99, a third to the power .4 at 20). The sweet spot is half the reach.
const AT_50 = 6, RATED = [[20, 4.163265, .644394], [50, AT_50, 1 / 3], [99, 9, 1 / 9]], ASPECT = .58;
const EIGHT = Array.from({ length: 8 }, (_, i) => i * Math.PI / 4);
const JUST = .001, SAME = 1e-3, NEAR_IN = 1e-5;   // of the reach; deg and mph (the touch is found to 1e-8 s); in

// A page with New hitting and taps he aims, this man at the plate. `asked`: more of the address. `kept`: what else the phone keeps.
function openNew(folder, contact, mode = "live", asked = "", kept = {}) {
	const room = openPage(folder, `?mode=${mode}&seed=sweet${asked}`, phone({ [HITTING_KEY]: "new", [AIM_KEY]: "tap", ...kept }));
	room.look("order").pinned = { contact, timing: 50, power: 50, speed: 50, aggressive: 50 };
	room.look("nextAtBat")(true);
	return room;
}
// The spot `part` of the reach `reachIn` off this ball in direction `angle` of the oval's own frame, which leans by `tilt`; in off the ball.
function spotAt(reachIn, tilt, angle, part) {
	const x = reachIn * part * Math.cos(angle), y = reachIn * part * ASPECT * Math.sin(angle);
	return { dx: x * Math.cos(tilt) - y * Math.sin(tilt), dy: x * Math.sin(tilt) + y * Math.cos(tilt) };
}
// How much of the reach `reachIn` a spot `dx`, `dy` in off the ball is out: spotAt's `part`.
const partAt = (reachIn, tilt, { dx, dy }) => Math.hypot(dx * Math.cos(tilt) + dy * Math.sin(tilt), (dy * Math.cos(tilt) - dx * Math.sin(tilt)) / ASPECT) / reachIn;
// The lean of the reach at the pitch in the air, asked of the page and not of a swing, which has no reach when the test is skipped.
const leanNow = (room) => room.look("swingReachOval(game.pitch.crossing)").tilt;
const tap = (room, off, ms = 0) => { room.again(); return tapOff(room, { ms, ...off }); };
// How much of a miss of the page's own aim counts, by contact rating: what a Standard tap counts there and .15 of the rest. By hand.
const PAGE_COUNTS = { 20: .697735, 50: 13 / 30, 99: 11 / 45 };
// The presses the page aims, each as what the phone keeps for it, and one of them at the pitch in the air, `ms` off its time.
const PAGE_AIMS = [["a tap", { [AIM_KEY]: "auto" }], ["a hold", { [CONTROLS_KEY]: "hold" }]];
const pressed = (room, who, swing, ms) => { room.again(); return who === "a hold" ? room.hold(pressAt(room.game.pitch, ms), HELD_MS[swing]) : tapOff(room, { dx: -9, dy: 4, ms }); };
// From here on the page aims `dx`, `dy` in off the ball, at any timing.
const pageAims = (room, { dx, dy }) => room.look("(x, y) => { autoAim = (crossing) => v(crossing.x + x, crossing.y + y, crossing.z); }")(dx * IN, dy * IN);
// How far from the ball the bat was sent, in, without the picked hit's own move.
function sentOff(room, { contact: { geometry: { aim } } }, upM) {
	const { x, y } = room.game.pitch.crossing;
	return { dx: (aim.x - x) / IN, dy: (aim.y - upM - y) / IN };
}
const apart = (a, b) => Math.hypot(a.dx - b.dx, a.dy - b.dy), size = ({ dx, dy }) => Math.hypot(dx, dy);
// What is wrong with where a tap `part` of the reach out sends the bat, or "": in the spot it is to stay on the ball, and past it to move by the distance
// beyond the spot's edge times `whole`.
function sentWrong(room, { reachIn, tilt, angle, part, whole, upM }) {
	const off = spotAt(reachIn, tilt, angle, part), edge = spotAt(reachIn, tilt, angle, Math.min(part, SWEET));
	const want = { dx: (off.dx - edge.dx) * whole, dy: (off.dy - edge.dy) * whole }, got = sentOff(room, tap(room, off), upM);
	return apart(got, want) > NEAR_IN ? `${part} of the reach at ${Math.round(angle * 180 / Math.PI)} deg: sent ${size(got).toFixed(4)} in off, want ${size(want).toFixed(4)}` : "";
}
const flight = ({ contact: { launch_deg, spray_deg, exit_mph } }) => [launch_deg, spray_deg, exit_mph];
// Which of `wrong` came first, for a row's detail.
const tell = (count, wrong) => `${count} swings, ${wrong.length} wrong${wrong.length ? `; ${wrong[0]}` : ""}`;

function sweetSpotRows(row, folder) {
	for (const [contact, reachIn, counts] of RATED) {
		// Every swing and hit in Swing Away at one pitch: `each(room, swing, upM, tilt)`.
		const everySwing = (each) => {
			const room = openNew(folder, contact);
			room.pitch({ kind: "four-seam", x: .2, y: -.1 });
			for (const swing of SWINGS) for (const hit of HITS) {
				room.between(() => room.pick({ swing, hit }));
				each(room, swing, aimUpM(hit), leanNow(room));
			}
		};
		row(`K1 contact ${contact}: in the sweet spot and just inside its edge, in eight directions, launch, side and speed are the perfect tap's, on time and 10 ms off`, () => {
			const wrong = [];
			let count = 0;
			everySwing((room, swing, upM, tilt) => {
				for (const ms of [0, -10, 10]) {
					const perfect = tap(room, { dx: 0, dy: 0 }, ms), want = flight(perfect);
					if (!perfect.contact.contact) wrong.push(`${swing}, ${ms} ms: the perfect tap missed`);
					for (const angle of EIGHT) for (const part of [SWEET / 2, SWEET - JUST]) {
						const got = flight(tap(room, spotAt(reachIn, tilt, angle, part), ms));
						count += 1;
						if (!got.every((value, i) => Math.abs(value - want[i]) < SAME)) wrong.push(`${swing}, ${ms} ms, ${part} of the reach at ${Math.round(angle * 180 / Math.PI)} deg: ${got.map((n) => n?.toFixed(3))}, want ${want.map((n) => n?.toFixed(3))}`);
					}
				}
			});
			return [count === 9 * 3 * 8 * 2 && !wrong.length, tell(count, wrong)];
		});
		row(`K2 contact ${contact}: past the edge the bat moves by the distance beyond it times his share and the swing's, from nothing at the edge to the rim, with no jump`, () => {
			const wrong = [];
			let count = 0;
			everySwing((room, swing, upM, tilt) => {
				for (const angle of EIGHT) for (const part of [SWEET + JUST, .55, .7, .85, 1 - JUST]) {
					const said = sentWrong(room, { reachIn, tilt, angle, part, whole: counts * LEVEL_SHARE[swing], upM });
					count += 1;
					if (said) wrong.push(`${swing}, ${said}`);
				}
			});
			return [count === 9 * 8 * 5 && !wrong.length, tell(count, wrong)];
		});
		for (const mode of ["live", "derby"]) row(`K3 contact ${contact}, ${mode}: just outside the reach he misses, and just inside he may touch the ball, in eight directions`, () => {
			const room = openNew(folder, contact, mode), judge = room.look("geometricBatting"), { contact: resolve } = judge, wrong = [];
			let allowed;
			judge.contact = (asked) => { allowed = asked.allowContact; return resolve(asked); };
			room.pitch();
			const tilt = leanNow(room);
			for (const angle of EIGHT) for (const [part, may] of [[1 - JUST, true], [1 + JUST, false]]) {
				const { contact: made } = tap(room, spotAt(reachIn, tilt, angle, part));
				if (allowed !== may || (!may && made.contact)) wrong.push(`${part} of the reach at ${Math.round(angle * 180 / Math.PI)} deg: ${allowed ? "may touch" : "may not"}, ${made.kind}`);
			}
			return [!wrong.length, tell(16, wrong)];
		});
	}
	for (const [who, kept] of PAGE_AIMS) for (const mode of ["live", "derby"]) row(`K10 ${mode}, ${who} the page aims: the same share of its whole distance counts in the sweet spot and past it, so none is the perfect aim's swing, and it is a miss once what counts of it is past the reach, not before, in eight directions`, () => {
		const wrong = [], swing = mode === "derby" ? "power" : "normal", hit = mode === "derby" ? "fly" : "line";
		let count = 0;
		for (const [contact, reachIn] of RATED) {
			const room = openNew(folder, contact, mode, "", kept), counts = PAGE_COUNTS[contact];
			if (mode === "live") room.between(() => room.pick(who === "a hold" ? { hit } : { swing, hit }));
			room.pitch();
			const tilt = leanNow(room), aimed = (off) => { pageAims(room, off); return pressed(room, who, swing, 0); }, perfect = flight(aimed({ dx: 0, dy: 0 }));
			for (const angle of EIGHT) for (const part of [SWEET / 2, SWEET - JUST, SWEET + JUST, .75, 1 + JUST, (1 - JUST) / counts, (1 + JUST) / counts, 1.5 / counts]) {
				const off = spotAt(reachIn, tilt, angle, part), made = aimed(off), at = `contact ${contact}, ${part.toFixed(3)} of the reach at ${Math.round(angle * 180 / Math.PI)} deg`;
				count += 1;
				if (part * counts > 1) { if (made.contact.contact || made.effectiveAim) wrong.push(`${at}: ${made.contact.kind}`); continue; }
				if (!made.effectiveAim) { wrong.push(`${at}: out of reach`); continue; }
				const want = { dx: off.dx * counts, dy: off.dy * counts }, got = sentOff(room, made, aimUpM(hit));
				if (apart(got, want) > NEAR_IN) wrong.push(`${at}: sent ${size(got).toFixed(4)} in off, want ${size(want).toFixed(4)}`);
				if (made.contact.contact && flight(made).every((value, i) => Math.abs(value - perfect[i]) < SAME)) wrong.push(`${at}: the perfect aim's swing`);
			}
		}
		return [count === 3 * 8 * 8 && !wrong.length, tell(count, wrong)];
	});
	row("K9 with the reach at 3 and 12 in by ?reach=, and at 2 and 10 in by the slider, the sweet spot is half of that reach: in it the bat is not moved, past it only by the distance beyond", () => {
		const wrong = [], slide = (room, at50) => { const slider = room.find("reach"); slider.value = at50; slider.oninput(); };
		let count = 0;
		for (const [how, at50] of [["?reach=", 3], ["?reach=", 12], ["slider", 2], ["slider", 10]]) for (const [contact, reachIn, counts] of RATED) {
			const room = openNew(folder, contact, "live", how === "?reach=" ? `&reach=${at50}` : "");
			if (how === "slider") slide(room, at50);
			room.between(() => room.pick({ swing: "normal", hit: "line" }));
			room.pitch({ x: 0, y: 0 });   // down the middle: from there the longest reach, 18 in, is still inside the touch area
			const tilt = leanNow(room);
			for (const angle of EIGHT) for (const part of [SWEET / 2, SWEET - JUST, SWEET + JUST, .75, 1 - JUST]) {
				const said = sentWrong(room, { reachIn: reachIn * at50 / AT_50, tilt, angle, part, whole: counts * LEVEL_SHARE.normal, upM: aimUpM("line") });
				count += 1;
				if (said) wrong.push(`${how} ${at50}, contact ${contact}, ${said}`);
			}
		}
		return [count === 4 * 3 * 8 * 5 && !wrong.length, tell(count, wrong)];
	});
	row("K3 Work the Count: a pitch just outside the reach of the marked spot is missed, and one just inside may be touched", () => {
		const room = openNew(folder, 50, "slow"), judge = room.look("geometricBatting"), { contact: resolve } = judge;
		let allowed;
		judge.contact = (asked) => { allowed = asked.allowContact; return resolve(asked); };
		// Straight outside, on the tilted oval's own way out there: half zones off the middle, 8.5 in each.
		const seen = [4, 5.5].map((inches) => { countSwing(room, { timing: "middle", swing: "normal" }, { x: inches / 8.5, y: 0 }); return allowed; });
		return [seen[0] === true && seen[1] === false, `4 in outside ${seen[0]}, 5.5 in outside ${seen[1]}`];
	});
}

// The same tap, timing and swing in two modes.
function modeRows(row, folder) {
	const OFFS = [0, 1.5, 3, 4];   // how far outside the tap the ball is, in: on it, in the sweet spot, and past it twice
	const seenOf = (swing) => swing.contact.contact ? flight(swing) : [NaN];
	const alike = (one, two) => {
		const launches = new Set(one.map(([launch]) => launch.toFixed(3))).size;
		const same = one.every((seen, i) => seen.every((value, k) => Math.abs(value - two[i][k]) < SAME));
		return [launches >= 3 && same, [one, two].map((list) => list.map(([launch, , mph]) => `${launch.toFixed(2)} deg ${mph?.toFixed(2)} mph`).join(", ")).join("; beside ")];
	};
	const likeOf = ({ type, speed, haste, x, y }) => ({ type, speed, haste, x, y });
	for (const swing of SWINGS) row(`K4 ${swing}: a tap in Swing Away is the swing of the same spot, moment and swing in Work the Count`, () => {
		const count = openNew(folder, 50, "slow"), live = openNew(folder, 50);
		live.between(() => live.pick({ swing, hit: "line" }));
		// A step up on the ball there is the hit's move here.
		live.look("HIT_TYPES").line.aimUpIn = count.look("SLOW.ballReach * TL.HitOval.of_hitter(TL.HitOval.hitter_of(BATTER)).ry") * .25 / IN;
		const seen = OFFS.map((inches) => {
			const { pitch, swing: picked } = countSwing(count, { timing: "middle", swing, up: 1 }, { x: inches / 8.5, y: 0 });
			live.look("nextAtBat")(true);   // a new inning: the fourth ball could be caught with three out
			const beside = live.pitch(likeOf(pitch)), tapped = live.tap(picked.point, pressAt(beside, picked.timingMs));
			const both = [seenOf(picked), seenOf(tapped)];
			live.finish();
			return both;
		});
		return alike(seen.map(([picked]) => picked), seen.map(([, tapped]) => tapped));
	});
	row("K4 the derby: a tap is the swing of the same tap, moment and pitch in Swing Away", () => {
		const derby = openNew(folder, 50, "derby"), live = openNew(folder, 50);
		live.between(() => live.pick({ swing: "power", hit: "fly" }));
		live.pitch(likeOf(derby.pitch()));
		return alike(...[derby, live].map((room) => OFFS.map((dx) => seenOf(tap(room, { dx, dy: 0 })))));
	});
	for (const [who, kept] of PAGE_AIMS) row(`K7 ${who} the page aims and his own tap at that same spot and moment: the page's counts its share anywhere, his nothing in the sweet spot and less than the page's past it; both have the same reach, his asked with all of the miss and the page's with what counts of it, and past it each misses, at every rating and swing`, () => {
		const wrong = [], where = { spot: 0, past: 0, onlyThePages: 0, out: 0 };
		let count = 0;
		const part = (made, { tap: share }) => ({ share, reach: made.reach, sent: made.effectiveAim });
		// The spot of a touch lies on the plate plane and the page's where the ball crosses, 1e-12 m apart.
		const alike = (seen) => JSON.stringify(seen, (name, value) => typeof value === "number" ? Number(value.toFixed(9)) : value);
		for (const [contact, reachIn] of RATED) for (const swing of SWINGS) {
			const page = openNew(folder, contact, "live", "", kept), his = openNew(folder, contact);
			page.between(() => page.pick(who === "a hold" ? { hit: "line" } : { swing, hit: "line" }));
			his.between(() => his.pick({ swing, hit: "line" }));
			his.look("Hold").SWINGS[swing].share = 1;
			const seen = [page, his].map((room) => { const { number } = room.pitch({ kind: "four-seam", x: .2, y: -.1, speed: 94 }), judged = watchJudge(room); return { number, judged }; });
			for (let n = 1; n <= 20; n++) for (const ms of [-30, 12, 45]) {
				page.game.pitch.number = n;
				const auto = pressed(page, who, swing, ms), first = part(auto, seen[0].judged.at(-1)[3]);
				his.again();
				const tapped = his.tap(auto.point, pressAt(his.game.pitch, ms)), second = part(tapped, seen[1].judged.at(-1)[3]);
				count += 1;
				const { crossing } = page.game.pitch, out = partAt(reachIn, auto.reach.tilt, { dx: (auto.point.x - crossing.x) / IN, dy: (auto.point.y - crossing.y) / IN });
				const reached = { page: out * PAGE_COUNTS[contact] <= 1, his: out <= 1 };
				where[!reached.page ? "out" : !reached.his ? "onlyThePages" : second.share ? "past" : "spot"] += 1;
				const shares = Math.abs(first.share - PAGE_COUNTS[contact]) < 1e-6 && (!reached.his || first.share > second.share), moved = alike(first.sent) !== alike(second.sent);
				const asRuled = [[auto, reached.page], [tapped, reached.his]].every(([made, reaches]) => !!made.effectiveAim === reaches && (reaches || !made.contact.contact));
				if (!auto.reach || Math.abs(auto.reach.rx / IN - reachIn) > 1e-3 || alike(first.reach) !== alike(second.reach) || !shares || !asRuled || (reached.page && !moved)) wrong.push(`contact ${contact}, ${swing}, ${ms} ms, ${out.toFixed(3)} of the reach out: ${!!auto.effectiveAim} and ${!!tapped.effectiveAim}, share ${first.share.toFixed(4)} and ${second.share.toFixed(4)}, ${auto.reach ? "a" : "no"} reach`);
			}
		}
		return [count === 540 && Object.values(where).every((some) => some > 9) && !wrong.length, `${tell(count, wrong)}; ${JSON.stringify(where)}`];
	});
}

// A swing's type counts once, whoever aims: in what counts past the spot of a tap he aims, and in the size of the page's own miss.
function typeRows(row, folder) {
	const AIMS = [["a tap he aims", {}, (swing, counts) => LEVEL_SHARE[swing] * counts / 3], ...PAGE_AIMS.map(([who, kept]) => [`${who} the page aims`, kept])];
	for (const [who, kept, wanted = (swing, counts, contact) => PAGE_COUNTS[contact]] of AIMS) row(`K11 ${who}: three quarters of the way out it counts ${who === "a tap he aims" ? "his rating's share of the part past the sweet spot, times .75, 1 and 1.35 for a Contact, Normal and Power swing" : "the page's share of all of it, the same for a Contact, Normal and Power swing"}`, () => {
		const wrong = [];
		let count = 0;
		for (const [contact, reachIn, counts] of RATED) for (const [mode, swing] of [...SWINGS.map((swing) => ["live", swing]), ["derby", "power"]]) {
			const room = openNew(folder, contact, mode, "", kept), hold = who.startsWith("a hold"), judged = watchJudge(room);
			if (mode === "live") room.between(() => room.pick(hold ? { hit: "line" } : { swing, hit: "line" }));
			room.pitch({ kind: "four-seam", x: 0, y: 0 });
			// Three quarters of the way out a third of the miss is past the spot.
			const off = spotAt(reachIn, leanNow(room), 0, .75), want = wanted(swing, counts, contact);
			if (who === "a tap he aims") tap(room, off); else { pageAims(room, off); pressed(room, hold ? "a hold" : "a tap", swing, 0); }
			const [, , , { tap: got }, { type }] = judged.at(-1);
			count += 1;
			if (type !== swing || !(Math.abs(got - want) < 1e-6)) wrong.push(`${mode}, contact ${contact}, ${swing}: a ${type} swing counts ${got.toFixed(4)}, want ${want.toFixed(4)}`);
		}
		return [count === 12 && !wrong.length, tell(count, wrong)];
	});
	for (const [who, kept] of PAGE_AIMS) row(`K12 ${who} the page aims, 20 ms off: a Contact swing's miss is .75 of a Normal one's and a Power swing's 1.35 of it, in the same direction`, () => {
		const wrong = [];
		for (let n = 1; n <= 20; n++) {
			const [contact, normal, power] = SWINGS.map((swing) => {
				const room = openNew(folder, 35, "live", "", kept);
				room.between(() => room.pick(who === "a hold" ? { hit: "line" } : { swing, hit: "line" }));
				room.pitch({ kind: "four-seam", x: 0, y: 0 }).number = n;
				const { point } = pressed(room, who, swing, 20), { crossing } = room.game.pitch;
				return { dx: (point.x - crossing.x) / IN, dy: (point.y - crossing.y) / IN };
			});
			const times = (share) => ({ dx: normal.dx * share, dy: normal.dy * share });
			if (!(size(normal) > 0) || apart(contact, times(.75)) > NEAR_IN || apart(power, times(1.35)) > NEAR_IN) wrong.push(`pitch ${n}: ${[contact, normal, power].map((miss) => size(miss).toFixed(3)).join(", ")} in`);
		}
		return [!wrong.length, tell(20, wrong)];
	});
}

// The page's own aim groups like a gun (bb-2169): his contact rating says how tight, a miss in time opens it, and on time a small group stays. Twenty draws each: every size is one share of the same draws.
function groupRows(row, folder) {
	const DRAWS = 20, MEN = [20, 50, 80, 99], OFF_MS = [-40, -20, -10, 0, 10, 20, 40];
	const middle = (list) => list.toSorted((a, b) => a - b)[Math.floor(list.length / 2)];
	// The middle distance, in, the bat is sent off the ball, by a man of this rating this far off his time, in this mode. Only the aim is asked, so no swing is played out.
	const group = (room, who, swing, hit, ms) => middle(Array.from({ length: DRAWS }, (_, n) => { room.game.pitch.number = n + 1; return size(sentOff(room, pressed(room, who, swing, ms), aimUpM(hit))); }));
	const groups = {};
	const groupsOf = (who, kept, mode) => groups[`${who} ${mode}`] ??= MEN.map((contact) => {
		const room = openNew(folder, contact, mode, "", kept), derby = mode === "derby", hit = derby ? "fly" : "line", swing = derby ? "power" : "normal";
		if (!derby) room.between(() => room.pick(who === "a hold" ? { hit } : { swing, hit }));
		room.pitch({ kind: "four-seam", x: 0, y: 0 });
		// Past his reach a miss does not count by his rating: every draw is taken as within it here, and the bat's place is all that is asked.
		room.look("() => { distanceInOval = () => 0; }")();
		askOnly(room);
		return OFF_MS.map((ms) => group(room, who, swing, hit, ms));
	});
	const said = (all) => all.map((list, i) => `${MEN[i]}: ${list.map((inches) => inches.toFixed(2)).join(" ")}`).join("; ");
	for (const [who, kept] of PAGE_AIMS) for (const mode of ["live", "derby"]) {
		row(`G1 ${mode}, ${who} the page aims: at each timing the group of a better contact rating is at least a fifth tighter, 20, 50, 80, 99`, () => {
			const all = groupsOf(who, kept, mode);
			return [all.every((list, i) => !i || list.every((inches, t) => inches > 0 && inches <= .8 * all[i - 1][t])), said(all)];
		});
		row(`G2 ${mode}, ${who} the page aims: the group opens with each step off his time, 0, 10, 20, 40 ms, and as much early as late`, () => {
			const all = groupsOf(who, kept, mode);
			return [all.every((list) => [0, 1, 2].every((i) => list[i] > 1.1 * list[i + 1] && Math.abs(list[i] - list[6 - i]) < NEAR_IN)), said(all)];
		});
		row(`G3 ${mode}, ${who} the page aims: on time a group stays, a quarter of the one he has 65 ms off`, () => {
			const all = groupsOf(who, kept, mode);
			// 40 ms off it has .25 + .75 x 40 / 65 of it.
			return [all.every((list) => list[3] > .05 && Math.abs(list[3] / list[6] - .25 / (.25 + .75 * 40 / 65)) < 1e-6), said(all)];
		});
	}
	const spotRow = (name, isFree, make) => row(name, () => {
		const wrong = [];
		let count = 0;
		for (const mode of ["live", "derby"]) for (const contact of MEN) {
			const { room, at } = make(contact, mode), hit = mode === "derby" ? "fly" : "line";
			if (mode === "live") room.between(() => room.pick({ swing: "normal", hit }));
			room.pitch({ kind: "four-seam", x: 0, y: 0 });
			for (const ms of [-10, 0, 10]) {
				const perfect = flight(at(room, { dx: 0, dy: 0 }, ms)), off = { dx: 0, dy: .9 }, made = at(room, off, ms), sent = size(sentOff(room, made, aimUpM(hit))), moved = Math.abs(flight(made)[0] - perfect[0]);
				count += 1;
				if (!made.contact.contact || (isFree ? sent > NEAR_IN || moved > SAME : !(sent > .2 && moved > 1))) wrong.push(`${mode}, contact ${contact}, ${ms} ms: sent ${sent.toFixed(3)} in off, launch ${moved.toFixed(2)} deg from the perfect one's`);
			}
		}
		return [count === 24 && !wrong.length, tell(count, wrong)];
	});
	spotRow("G4 .9 in over the ball, in the sweet spot of every rating, an Automatic swing is not the perfect one: its launch is over a degree from it", false,
		(contact, mode) => ({ room: openNew(folder, contact, mode, "", { [AIM_KEY]: "auto" }), at: (room, off, ms) => { pageAims(room, off); return pressed(room, "a tap", "normal", ms); } }));
	spotRow("G5 at that same spot a tap he aims is still the perfect one", true, (contact, mode) => ({ room: openNew(folder, contact, mode), at: tap }));
}

// The test address, and the share the other checks hold a New tap to.
function shareRows(row, folder) {
	for (const hitting of ["standard", "new"]) row(`K8 ${hitting}, Work the Count: ?tap= takes the place of the contact rating's share`, () => {
		const shares = ["", "&tap=.5", "&tap=1"].map((asked) => {
			const room = openPage(folder, `?mode=slow&seed=sweet${asked}`, phone({ [HITTING_KEY]: hitting }));
			const judged = watchJudge(room);
			countSwing(room, { timing: "middle", swing: "power" }, { x: 4.5 / 8.5, y: 0 });
			return judged[0][3].tap;
		});
		const [rated, half, whole] = shares;
		return [whole > 0 && Math.abs(half / whole - .5) < 1e-9 && Math.abs(rated / whole - 1 / 3) < 1e-9, shares.join(", ")];
	});
	row("U1 newTapCounts: nothing in the spot, then his share and the swing's times the part of the miss past it", () => {
		const wrong = [];
		// At the spot's edge and halfway to it 0; at three quarters of the reach a third of the miss is past the spot, at the rim half of it.
		for (const [contact, reachIn, counts] of RATED) for (const swing of SWINGS) for (const [part, past] of [[SWEET / 2, 0], [SWEET - JUST, 0], [.75, 1 / 3], [1, 1 / 2]]) {
			const room = openNew(folder, contact), pitch = room.pitch(), want = counts * LEVEL_SHARE[swing] * past;
			for (const angle of EIGHT) {
				const got = newTapCounts(room, spotOff(pitch, spotAt(reachIn, leanNow(room), angle, part)), LEVEL_SHARE[swing]);
				if (!(Math.abs(got - want) < 1e-6)) wrong.push(`contact ${contact}, ${swing}, ${part} of the reach: ${got}, want ${want}`);
			}
		}
		return [!wrong.length, tell(RATED.length * SWINGS.length * 4 * EIGHT.length, wrong)];
	});
}

// The debug view of the swing's geometry: its rings and its words.
function debugRows(row, folder) {
	const view = (room) => {
		const rings = room.look("(seen) => { ovalRing = (at, rx, ry, tilt, color) => { seen.push({ x: at.x, y: at.y, rx, ry, tilt, color }); }; return seen; }")([]);
		const said = room.look("(seen) => { const write = drawSwingReadout; drawSwingReadout = (labels) => { seen.push(...labels); write(labels); }; return seen; }")([]);
		room.drawn.length = 0;
		room.look("drawHitOval")(room.game);
		const ours = (text) => /^(Contact oval|Sweet spot) /.test(text);
		return { rings, words: room.drawn.filter(ours), wordColors: said.filter(([, text]) => ours(text)).map(([color]) => color) };
	};
	row("K6 the debug view: before and after a tap the sweet spot is a ring in the reach's, half its size, on the same center and lean, green in the reach's yellow, and so are their words; around a swing the page aims they are the same, in flight and in the review", () => {
		const wrong = [], half = ({ rings: [reach, sweet, ...more], words, wordColors }, at, reachIn) => reach && sweet && !more.length
			&& Math.abs(reach.rx / IN - reachIn) < 1e-3 && Math.abs(sweet.rx - reach.rx * SWEET) < 1e-9 && Math.abs(sweet.ry - reach.ry * SWEET) < 1e-9 && sweet.tilt === reach.tilt
			&& [reach.color, sweet.color, ...wordColors].join() === [RING_COLORS.reach, RING_COLORS.sweet, RING_COLORS.reach, RING_COLORS.sweet].join()
			&& [reach, sweet].every(({ x, y }) => x === at.x && Math.abs(y - at.y) < 1e-9) && words.join() === `Contact oval ${reachIn.toFixed(1)} in,Sweet spot ${(reachIn * SWEET).toFixed(1)} in`;
		for (const [contact, reachIn] of RATED) {
			const room = openNew(folder, contact);
			room.find("show-oval").checked = true;
			const first = view(room);
			if (!half(first, { x: 0, y: .765 }, reachIn)) wrong.push(`contact ${contact}, waiting: ${JSON.stringify(first)}`);
			room.pitch({ x: .2, y: -.1 });
			const { point } = tap(room, { dx: 2, dy: 1 }), after = view(room);
			if (!half(after, point, reachIn)) wrong.push(`contact ${contact}, after a tap: ${JSON.stringify(after)}`);
		}
		for (const [who, kept] of PAGE_AIMS) for (const mode of ["live", "derby"]) for (const [contact, reachIn] of RATED) {
			const room = openNew(folder, contact, mode, "&oval=1", kept);
			room.pitch({ x: .2, y: -.1 });
			const { point, aimIn } = pressed(room, who, "normal", 30), flying = view(room);
			room.finish();
			const reviewed = view(room);
			if (!(aimIn > 0) || room.game.phase !== "review" || !half(flying, point, reachIn) || !half(reviewed, point, reachIn)) wrong.push(`${who} the page aims, ${mode}, contact ${contact}: ${JSON.stringify([flying, reviewed])}`);
		}
		return [!wrong.length, wrong[0] ?? ""];
	});
}

// What must not change: Standard hitting in every mode, beside the page from before. The page's own aim is put back to all of its miss at any timing,
// as it had then; what New counts of it K7, K10 and G1 to G5 hold.
function beforeRows(row, folder, before) {
	const OFFS = [[0, 0, 0], [1.5, 1, 10], [-2.5, -1.5, -12], [4, 0, 0], [0, 3, 20], [7, 8, 0], [1, 0, -60], [1, 1, 85]].map(([dx, dy, ms]) => ({ dx, dy, ms }));
	const asThen = (where, room) => { if (where === folder) missWhole(room); };
	const taps = (where, hitting, aim) => {
		const seen = [], each = (room) => asThen(where, room) ?? OFFS.forEach((off) => { room.again(); seen.push(tapOff(room, off)); });
		everyPick(where, hitting, "tap", each, { aim });
		everyToss(where, hitting, "tap", each, { aim });
		return seen;
	};
	const holds = (where, hitting) => {
		const seen = [], each = (room, pitch, swing) => asThen(where, room) ?? [0, -12, 60].forEach((ms) => { room.again(); seen.push(room.hold(pressAt(pitch, ms), HELD_MS[swing])); });
		everyPick(where, hitting, "hold", each);
		everyToss(where, hitting, "hold", each);
		return seen;
	};
	const counts = (where) => {
		const room = openPage(where, "?mode=slow&seed=slow", phone({ [HITTING_KEY]: "standard", [CONTROLS_KEY]: "tap" })), seen = [];
		for (const timing of ["early", "middle", "late"]) for (const swing of SWINGS) for (const up of [-2, 0, 2]) for (const x of [0, .4, 1.5]) seen.push(countSwing(room, { timing, swing, up }, { x, y: 0 }).swing);
		return seen;
	};
	const beside = (name, least, play) => row(`K5 ${name}: every swing is the one from before`, () => {
		// Two opened pages are two worlds, in which equal objects are of different kinds, so swings are compared as text.
		const [then, now] = [before, folder].map((where) => play(where).map((swing) => ({ text: JSON.stringify(swing), hit: !!swing?.contact.contact })));
		const differ = now.filter(({ text }, i) => text !== then[i].text).length, hits = now.filter(({ hit }) => hit).length;
		return [now.length >= least && now.length === then.length && hits > 0 && hits < now.length && !differ, `${now.length} swings, ${hits} touch the ball, ${differ} differ`];
	});
	beside("Standard, taps he aims, in Swing Away and the derby", 280, (where) => taps(where, "standard", "tap"));
	beside("Standard, Work the Count", 81, counts);
	beside("Standard, Automatic taps, in Swing Away and the derby", 280, (where) => taps(where, "standard", "auto"));
	beside("Standard, holds, in Swing Away and the derby", 105, (where) => holds(where, "standard"));
}

const [folder = import.meta.dirname, before] = process.argv.slice(2), { row, failures, passed } = checker();
sweetSpotRows(row, folder);
modeRows(row, folder);
typeRows(row, folder);
groupRows(row, folder);
shareRows(row, folder);
debugRows(row, folder);
if (before) beforeRows(row, folder, before);
else console.log("NOT RUN: K5, Standard hitting beside the page from before the sweet spot: no older copy was given. C8 to C10 in hitting-check.mjs hold the same rules.");
console.log(failures.length ? `SWEET SPOT: FAIL ${failures.length}` : `SWEET SPOT: PASS ${passed()}`);
process.exitCode = failures.length ? 1 : 0;

// node hitting-check.mjs [folder]: which hitting is in force, Standard or New: the setting, the address, what the phone keeps,
// the judge each swing gets, what the approach pill offers, and where Work the Count's timing buttons say the ball goes. The rows play the page's own parts in node, with no
// pictures (stand-in-page.mjs): real presses, the real pitch clock, the real settings sheet and its step in the tab's history.
// folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { pagePieces } from "./build-page.mjs";
import { HOMER_TAPS, LAUNCH, NEW_PICKS, aimUpM, judgedBy } from "./derby-rows.mjs";
import { readText } from "./read-text.mjs";
import { isWatched } from "./spec-table.mjs";
import { AIM_KEY, CONTROLS_KEY, DERBY_MEN, HAND_MS, HELD_MS, HITTING_KEY, IN, SWINGS, askOnly, countSwing, everyPick, everyToss, fastball, inSettings, label,
	bestMsOf, landingDeg, openPage, phone, pillShows, Point, pressAt, same, sheetRow, tapOff, watchJudge } from "./stand-in-page.mjs";
import { COUNT_SLIDE, LEVEL_SHARE, ZONE, autoAimAt, batContact, lateOf, newTapShare, ovalContact, reaches, scalesOf } from "./swing-by-hand.mjs";
import { checker } from "./tl-blocks.mjs";

// ---- The rows ----
const FIVE_KINDS = ["four-seam", "changeup", "curveball", "sinker", "slider"], TIMINGS = ["early", "middle", "late"], FASTBALL_MPH = 94;
// Off the best moment in time, ms, and off the ball in place, m: on it, near it, and too far from it to reach.
const TAPS = [[0, 0, 0], [0, .05, 0], [0, -.05, 0], [0, 0, .04], [0, 0, -.04], [0, .2, 0], [-60, 0, 0], [-45, 0, 0], [35, 0, 0], [60, 0, 0], [85, 0, 0], [-12, .03, -.03], [15, -.04, .02]];

// A change of the setting each way, and what shows of each hitting outside the sheet: whether the reach slider is hidden, and the
// debug switch's name.
const CHANGES = [["standard", "new"], ["new", "standard"]], SHOWN = { standard: [true, "Hit oval"], new: [false, "Swing geometry"] };

// A phone that keeps these `texts` and Aim at Where I tap: the rows here are about the hitting, and were written for taps he aims.
const aimingPhone = (texts, broken) => phone({ [AIM_KEY]: "tap", ...texts }, broken);
const setHitting = (room, value) => inSettings(room, () => room.choose("hitting", value));
const shownNow = (room) => [room.find("reach").parentElement.hidden, room.find("show-oval").previousSibling.textContent.trim()];
// Moves the ring's size slider, in the open sheet.
const moveRing = (room) => {
	const slider = room.find("power-ring-size");
	slider.value = 90;
	slider.oninput();
};
const inForce = (room) => ({ asked: room.look("hittingChoice").isNew ? "new" : "standard", shown: room.find("hitting").value, saved: room.storage?.texts[HITTING_KEY] ?? null });
// The debug view as it stands: whose words are on it.
function debugView(room) {
	room.drawn.length = 0;
	room.look("drawHitOval")(room.game);
	const words = room.drawn.join(" ");
	return /Sweet core/.test(words) ? "standard" : /Contact oval|Planned pose|First touch/.test(words) ? "new" : "nothing";
}

// Swings of a kind, each beside the contact it should be: how many there were, what came of them, and the first that differs. `share`, when given, has the
// share of his miss the judge got and the one it should get: with the ball far out of New's reach the contact alone cannot tell them apart.
function swingTally() {
	const kinds = {};
	let count = 0, wrong = 0, first = "";
	return {
		add(what, swing, point, elapsedMs, contact, share) {
			count += 1;
			const kind = swing?.contact.kind ?? "no swing", at = swing?.point;
			const moved = !at || Math.hypot(at.x - point.x, at.y - point.y) > 1e-12 || Math.abs(swing.tapMs - elapsedMs) > 1e-6;
			const otherShare = share && share.given !== share.want;
			kinds[kind] = (kinds[kind] ?? 0) + 1;
			if (!moved && !otherShare && isDeepStrictEqual(swing.contact, contact)) return;
			wrong += 1;
			const unlike = swing ? Object.keys(contact).filter((name) => !isDeepStrictEqual(swing.contact[name], contact[name])) : [];
			first ||= `${what}: ${judgedBy(swing ?? null)} judge, ${kind} ${swing?.contact.exit_mph} mph${moved ? ", at another spot or time" : ""}${otherShare ? `, the share of his miss ${share.given?.toFixed(4)}, want ${share.want.toFixed(4)}` : ""}, want ${contact.kind} ${contact.exit_mph} mph${unlike.length ? ` (not as wanted: ${unlike.join(", ")})` : ""}`;
		},
		// At least `least` swings, some hit fair and some missed, and none different.
		result(least) {
			const enough = count >= least && kinds.in_play > 0 && kinds.swinging_strike > 0;
			return [enough && !wrong, `${count} swings ${JSON.stringify(kinds)}, ${wrong} differ${first && `; ${first}`}${enough ? "" : "; too few to tell"}`];
		},
	};
}
// `every` is everyPick or tossesTo(batter), and `least` how many swings it has to make.
const tossesTo = (batter) => (folder, hitting, controls, each) => everyToss(folder, hitting, controls, each, { batter });
function everyTap(folder, hitting, wanted, every = everyPick, least = 200) {
	const tally = swingTally();
	every(folder, hitting, "tap", (room, pitch, swing, hit) => {
		for (const [ms, dx, dy] of TAPS) {
			room.again();
			const point = new Point(pitch.crossing.x + dx, pitch.crossing.y + dy, 0), elapsedMs = pressAt(pitch, ms) / pitch.stretch;
			const made = room.tap(point, pressAt(pitch, ms));
			tally.add(`${pitch.type.kind}, ${swing}, ${hit}, ${ms} ms, ${dx} ${dy} m`, made, point, elapsedMs,
				wanted(room, { pitch, point, elapsedMs: made?.tapMs ?? elapsedMs, scales: scalesOf(room, hitting, { pitch, swing, point }), swing, hit }));
		}
	});
	return tally.result(least);
}
function everyHold(folder, hitting, wanted, every = everyPick, least = 80) {
	const tally = swingTally();
	every(folder, hitting, "hold", (room, pitch, swing, hit) => {
		for (const [ms] of TAPS.filter(([, dx, dy]) => !dx && !dy)) {
			room.again();
			const elapsedMs = pressAt(pitch, ms) / pitch.stretch, made = room.hold(pressAt(pitch, ms), HELD_MS[swing]);
			// How far off time from the moment the page has, so the spot is the same to the last digit.
			const point = autoAimAt(room, swing, lateOf(pitch, made?.tapMs ?? elapsedMs));
			tally.add(`${pitch.type.kind}, ${swing}, ${hit}, ${ms} ms`, made, point, elapsedMs,
				wanted(room, { pitch, point, elapsedMs: made?.tapMs ?? elapsedMs, scales: scalesOf(room, hitting, { pitch, swing, point, pageAimed: true }), swing, hit, pageAimed: true }));
		}
	});
	return tally.result(least);
}
// Every timing, swing and spot on the ball with either choice kept. His aim is the middle of the zone.
// Every other pitch crosses there, and the rest about 13 in outside.
function everyCount(folder, hitting) {
	const room = openPage(folder, "?mode=slow&seed=slow", aimingPhone({ [HITTING_KEY]: hitting })), tally = swingTally(), judged = watchJudge(room);
	room.between(() => room.pick({ swing: "normal", hit: "ground" }));
	const middle = new Point(0, (ZONE.top + ZONE.bottom) / 2, 0);
	const height = room.TL.HitOval.of_hitter(room.TL.HitOval.hitter_of(room.look("BATTER"))).ry;
	for (const [timing, meantMs] of [["early", -30], ["middle", 0], ["late", 30]]) for (const swing of SWINGS) for (let up = -4; up <= 4; up++) {
		const { pitch, swing: made } = countSwing(room, { timing, swing, up }, { x: up % 2 ? 0 : 1.5, y: 0 }), elapsedMs = pitch.flightMs + bestMsOf(pitch) + (made?.error ?? 0) + meantMs - HAND_MS;
		const tap = newTapShare(room, pitch, middle, LEVEL_SHARE[swing]);
		tally.add(`${timing}, ${swing}, ${up / 4} on the ball`, made, middle, elapsedMs,
			batContact(room, { pitch, point: middle, elapsedMs, scales: { tap, slide: COUNT_SLIDE }, swing, meantMs,
				reached: reaches(room, pitch, middle), aim: new Point(middle.x, middle.y + up / 8 * height, 0) }), { given: judged.at(-1)?.[3].tap, want: tap });
	}
	return tally.result(81);
}
// Work the Count's timing buttons under `hitting`, each with the words on it and where it sends five kinds of pitch down the middle, guessed
// right and aimed at the ball: the bearing the ball lands at, deg, minus to left, or null for a miss. `rated`: a man of this one rating in
// everything, or, with none, the mode's own hitter.
function timingButtons(folder, hitting, rated) {
	const room = openPage(folder, "?mode=slow&level=mlb&seed=slow", phone({ [HITTING_KEY]: hitting })), { look } = room, { arm } = look("mound"), own = arm.types;
	if (rated !== undefined) look("order").pinned = { contact: rated, timing: rated, power: rated, speed: rated, aggressive: rated };
	return TIMINGS.map((timing) => {
		const landed = FIVE_KINDS.map((kind) => {
			const { ratio, ...looks } = look("Staff.KINDS")[kind], type = { kind, ...looks, speedRatio: ratio };
			arm.types = [...own.filter((one) => one.kind !== kind), type];   // the panel offers what the arm throws: this kind too, so he can name it
			const { swing } = countSwing(room, { timing, swing: "normal", named: true }, { x: 0, y: 0, speed: FASTBALL_MPH * ratio, type });
			if (Math.abs(swing.error) > .01) throw new Error(`${hitting}, ${timing}, ${kind}: ${swing.error} ms off a pitch he guessed`);
			if (!swing.contact.contact || swing.contact.kind === "swinging_strike") return null;
			return landingDeg(room, swing);
		});
		const words = room.find("deck").innerHTML.match(new RegExp(`data-pick="timing" data-value="${timing}"[^>]*>[^<]*<small>([^<]*)</small>`))?.[1] ?? "no words";
		return { hitting, timing, words, landed };
	});
}
// What a timing button says of a ball that goes `deg` from the middle, for a right-handed batter.
function directionWords(deg) {
	const [middle, gap] = [10, 15], off = Math.abs(deg);
	return off <= middle ? "center" : off <= gap ? `${deg < 0 ? "left" : "right"}-center` : deg < 0 ? "pull" : "other way";
}

// tl-physics.js last changed for the reach off the plate (bb-2137): Contact.resolve takes a least weakness and "out of reach". Without them it gives what it gave (reach-check.mjs T21).
const PROTECTED = { "geom/geom-flight.mjs": "96fda70a", "geom/geom-contact.mjs": "a65eb759", "page/blocks/tl-physics.js": "8e003205" };
// The path of every file under `folder`.
const filesIn = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
	.map((entry) => join(entry.parentPath, entry.name));

function checkAll(folder) {
	const { row, failures, passed } = checker();
	const open = (search, texts, broken) => openPage(folder, search, aimingPhone(texts, broken));

	row("D1 the row is called Hitting, and its choices Standard and New (testing)", () => same(sheetRow(folder, "hitting"), { called: "Hitting", choices: [["standard", "Standard"], ["new", "New (testing)"]] }));
	row("C1 nothing saved and no address value: Standard, and the select says so", () => {
		const room = open("?mode=live");
		return same([inForce(room), room.warnings], [{ asked: "standard", shown: "standard", saved: null }, []]);
	});
	row("C2 a saved New is in force after a load", () => same(inForce(open("?mode=live", { [HITTING_KEY]: "new" })), { asked: "new", shown: "new", saved: "new" }));
	row("C3 any other saved value is Standard", () => same(["junk", "", "New", "old"].map((saved) => inForce(open("?mode=live", { [HITTING_KEY]: saved })).asked), Array(4).fill("standard")));
	row("C4 the address wins for this load, and what is saved stays", () => same(
		[inForce(open("?mode=live&contact=new", { [HITTING_KEY]: "standard" })), inForce(open("?mode=live&contact=old", { [HITTING_KEY]: "new" })), inForce(open("?mode=live&contact=new"))],
		[{ asked: "new", shown: "new", saved: "standard" }, { asked: "standard", shown: "standard", saved: "new" }, { asked: "new", shown: "new", saved: null }]));
	row("C5 any other address value is ignored, with one warning", () => {
		const rooms = [open("?mode=live&contact=junk", { [HITTING_KEY]: "new" }), open("?mode=live&contact=junk")];
		return same(rooms.map((room) => [inForce(room).asked, room.warnings.length, room.warnings.every((text) => text.includes("contact=junk"))]), [["new", 1, true], ["standard", 1, true]]);
	});
	row("C6 a change under ?contact=old takes over at once, is saved, and the address drops it for good", () => {
		const room = open("?mode=live&contact=old&seed=x"), kept = { mode: "live", seed: "x" }, seen = [];
		inSettings(room, () => { room.choose("hitting", "new"); seen.push(inForce(room), room.params); });
		seen.push(inForce(room), room.params);
		const now = { asked: "new", shown: "new", saved: "new" };
		return same(seen, [now, kept, now, kept]);
	});
	row("C6b moving the ring leaves contact in the address, and changing Hitting leaves the ring", () => {
		const both = "?mode=live&contact=old&ring=1.2", ring = open(both), hitting = open(both);
		inSettings(ring, () => moveRing(ring));
		setHitting(hitting, "new");
		return same([ring.params, inForce(ring).asked, hitting.params, inForce(hitting).asked],
			[{ mode: "live", contact: "old" }, "standard", { mode: "live", ring: "1.2" }, "new"]);
	});
	row("C6c the ring and Hitting changed in one visit: both leave the address", () => {
		const room = open("?mode=live&contact=old&ring=1.2");
		inSettings(room, () => {
			moveRing(room);
			room.choose("hitting", "new");
		});
		return same(room.params, { mode: "live" });
	});
	row("C6d a refresh with Settings open: Done still clears contact", () => {
		const room = open("?mode=live&contact=old");
		room.press("open-settings");
		room.choose("hitting", "new");
		const again = room.refresh(), seen = [again.find("settings-sheet").open, inForce(again).asked];
		again.press("settings-done");
		return same([...seen, again.params], [true, "new", { mode: "live" }]);
	});
	row("C7 storage that fails: Standard, one warning for the read and one for each save, and the change still holds", () => {
		const room = open("?mode=live", {}, HITTING_KEY), seen = [inForce(room).asked, room.warnings.length];
		for (const value of ["new", "standard", "new"]) { setHitting(room, value); seen.push(inForce(room).asked, room.warnings.length); }
		return same(seen, ["standard", 1, "new", 2, "standard", 3, "new", 4]);
	});
	row("C7 a browser that refuses storage: Standard, one warning, and the change still holds", () => {
		const room = openPage(folder, "?mode=live", null), seen = [inForce(room).asked, room.warnings.length];
		setHitting(room, "new");
		return same([...seen, inForce(room).asked], ["standard", 1, "new"]);
	});

	const ovalHold = (room, { hit, ...asked }) => ovalContact(room, { ...asked, launchDeg: LAUNCH[hit] });
	// The New bat is sent the pick's own way off the aim, and a tap and a hold have one reach.
	const batSwing = (room, { hit, ...asked }) => {
		const { pitch, point, pageAimed, scales } = asked;
		return batContact(room, { ...asked, aim: new Point(point.x, point.y + aimUpM(hit), point.z), meetMs: NEW_PICKS[hit].meetMs, reached: reaches(room, pitch, point, pageAimed ? scales.tap : 1) });
	};
	row("C8 Standard, a tap: the hit oval's own result at the touch, whatever hit was picked", () => everyTap(folder, "standard", ovalContact));
	for (const { who, batter } of DERBY_MEN) row(`C8b Standard, a derby tap${who}: the hit oval's own result at the touch and at its time, with nothing of New's fly ball`, () => everyTap(folder, "standard", ovalContact, tossesTo(batter), 104));
	row("C9 Standard, a hold: the hit oval's own result at the auto-aim's point, with the picked hit's launch", () => everyHold(folder, "standard", ovalHold));
	for (const { who, batter } of DERBY_MEN) row(`C9a Standard, a derby hold${who}: the hit oval's own result at the auto-aim's point and at its time, with a fly ball's launch and nothing else of New's`, () => everyHold(folder, "standard", ovalHold, tossesTo(batter), 48));
	for (const [id, kept] of [["C9b", "standard"], ["C9c", "new"]]) row(`${id} Work the Count with ${kept} kept: New's bat path for every timing, swing and spot on the ball`, () => everyCount(folder, kept));
	row("C9d New, Work the Count: the cutoff (63 ms at the plate's edge) reads all of his timing, and the edge in time (53.1 ms) only what he did not mean", () => {
		const room = open("?mode=slow&seed=slow", { [HITTING_KEY]: "new" });
		askOnly(room);
		// These speeds were searched for; the timing beside each is checked. He means a late swing 30 ms late and an early one 30 early, and the edge in time stops
		// him 53.1 ms off that, 83.1 in all: before the cutoff on a middle pitch (swing-check.mjs's S5 holds it there). The last two are 30 and 34 off it, so only the cutoff can stop one.
		const edge = { x: 1, spots: [{ x: 8 * IN, y: .765 }] };
		const seen = [["late", 1.034], ["late", 1.043], ["early", .8], ["early", .791], ["late", .988, edge], ["late", .997, edge]].map(([timing, speedRatio, { x, spots } = { x: 0 }]) => {
			const { swing } = countSwing(room, { timing, swing: "normal", spots }, { x, y: 0, ...fastball(room, speedRatio) });
			return [Math.round(swing.timingMs), swing.contact.allowContact];
		});
		return same(seen, [[81, true], [85, false], [-82, true], [-86, false], [60, true], [64, false]]);
	});
	for (const hitting of ["standard", "new"]) row(`N8 ${hitting}, Work the Count: the right pitch with the middle timing is 0 ms off, inside, down the middle and outside`, () => {
		const room = open("?mode=slow&seed=slow", { [HITTING_KEY]: hitting });
		const seen = [-.8, 0, .8].map((x) => countSwing(room, { timing: "middle", swing: "normal", named: true }, { x, y: 0 }).swing.timingMs);
		return [seen.every((ms) => Math.abs(ms) < 1e-6), `${seen.map((ms) => ms.toFixed(3)).join(", ")} ms`];
	});
	row("G19 Work the Count's timing buttons say where the ball goes, under each hitting", () => {
		const buttons = ["standard", "new"].flatMap((hitting) => timingButtons(folder, hitting, 50)), wrong = [];
		const told = buttons.map(({ hitting, timing, words, landed }) => {
			const hit = landed.filter((deg) => deg !== null), mean = hit.reduce((sum, deg) => sum + deg, 0) / hit.length;
			const want = hit.length ? directionWords(mean) : "nothing: he never hits it";
			if (words !== want) wrong.push(`${hitting} ${timing} says "${words}", want "${want}"`);
			return `${hitting} ${timing} ${mean.toFixed(1)} "${words}"`;
		});
		return [told.length === 6 && !wrong.length, `${told.join(", ")}${wrong.length ? `; wrong: ${wrong.join("; ")}` : ""}`];
	});
	row("N9 New, Work the Count: .41 of the time he means moves the swing, 30 ms early and 30 late", () => {
		const room = open("?mode=slow&seed=slow", { [HITTING_KEY]: "new" });
		const seen = [["early", -30], ["middle", 0], ["late", 30]].flatMap(([timing, meantMs]) => [-.5, 0, .5].map((x) => {   // half way to the plate's edge: aimed at the middle, New still reaches it
			const { pitch, swing } = countSwing(room, { timing, swing: "normal", named: true }, { x, y: 0 }), moved = swing.contact.geometry.plannedTime * 1000 - pitch.meetMs;
			return { ok: Math.abs(moved - .41 * meantMs) < 1e-6, words: `${timing} ${moved.toFixed(3)}` };
		}));
		return [seen.every(({ ok }) => ok), `${seen.map(({ words }) => words).join(", ")} ms`];
	});
	row("C10 New, a tap: the bat's own path, aimed at the picked spot on the ball", () => everyTap(folder, "new", batSwing));
	row("C10 New, a hold: the bat's own path from the auto-aim, moved to the picked spot on the ball", () => everyHold(folder, "new", batSwing));
	for (const { who, batter } of DERBY_MEN) {
		row(`C10a New, a derby tap${who}: the bat's own path at the touch and at its time, sent to a fly ball's spot`, () => everyTap(folder, "new", batSwing, tossesTo(batter), 104));
		row(`C10a New, a derby hold${who}: the bat's own path from the auto-aim at its time, sent to a fly ball's spot`, () => everyHold(folder, "new", batSwing, tossesTo(batter), 48));
	}

	for (const controls of ["tap", "hold"]) row(`N10 ${controls}: he swings, changes Hitting, swings again, and changes back, all at one pitch: each swing is the hitting's in force`, () => {
		const room = open("?mode=live&seed=x", { [HITTING_KEY]: "standard", [CONTROLS_KEY]: controls }), pitch = room.pitch({ x: .5, y: -.2 }), ms = 12, isHold = controls === "hold", wrong = [];
		for (const hitting of ["standard", "new", "standard", "new"]) {
			room.again();
			room.between(() => room.choose("hitting", hitting));
			const spot = new Point(pitch.crossing.x + 1.5 * IN, pitch.crossing.y - IN, 0), made = isHold ? room.hold(pressAt(pitch, ms), HELD_MS.normal) : room.tap(spot, pressAt(pitch, ms));
			const elapsedMs = made?.tapMs ?? 0, point = isHold ? autoAimAt(room, "normal", lateOf(pitch, elapsedMs)) : spot;
			const asked = { pitch, point, elapsedMs, scales: scalesOf(room, hitting, { pitch, swing: "normal", point, pageAimed: isHold }), swing: "normal", hit: "line", pageAimed: isHold };
			const want = hitting === "new" ? batSwing(room, asked) : (isHold ? ovalHold : ovalContact)(room, asked);
			if (judgedBy(made ?? null) !== hitting || !isDeepStrictEqual(made.contact, want)) wrong.push(`${hitting}: ${judgedBy(made ?? null)} judge, ${made?.contact.exit_mph} mph, want ${want.exit_mph}`);
		}
		return [!wrong.length, wrong.join("; ")];
	});

	// A tap at the derby's toss that misses; HOMER_TAPS has one that each hitting sends over the wall.
	const MISSED = { dx: 0, dy: 0, ms: -80 };
	for (const [from, to] of CHANGES) {
		row(`C11 ${from} to ${to} between two pitches: the count goes on, the last swing keeps its drawing, the next is judged the new way`, () => {
			const room = open("?mode=live&seed=x&oval=1", { [HITTING_KEY]: from }), { game } = room;
			const swingEarly = () => { room.pitch({ x: 0, y: 0 }); tapOff(room, MISSED); };
			swingEarly(); room.finish();
			const before = [game.balls, game.strikes, judgedBy(game.swing ?? null), debugView(room)];
			setHitting(room, to);
			const after = [game.balls, game.strikes, judgedBy(game.swing ?? null), debugView(room)];
			swingEarly();
			const next = [game.strikes, judgedBy(game.swing ?? null)];
			room.finish();
			return same([before, after, next, debugView(room), game.strikes], [[0, 1, from, from], [0, 1, from, from], [1, to], to, 2]);
		});
		row(`C11b ${from} to ${to} in the middle of a derby round, the ball in the air: the round and the pitch go on, the next swing is judged the new way`, () => {
			const room = open("?mode=derby&seed=x", { [HITTING_KEY]: from }), { game } = room, round = () => ({ ...room.look("derbyMode").round });
			for (const tap of [MISSED, HOMER_TAPS[from], HOMER_TAPS[from]]) { room.pitch(); tapOff(room, tap); room.finish(); }
			const begun = round(), pitch = room.pitch();
			room.wait(100);
			setHitting(room, to);
			const kept = [game.pitch === pitch, game.phase, round()], judged = judgedBy(tapOff(room, HOMER_TAPS[to]) ?? null);
			return same([begun.outs > 0 && begun.feet > 0 && begun.streak > 0, kept, judged], [true, [true, "flight", begun], to]);
		});
		row(`C11c ${from} to ${to}: a Ground ball hold's aim follows the change`, () => {
			const room = open("?mode=live&seed=x", { [HITTING_KEY]: from, [CONTROLS_KEY]: "hold" });
			room.pick({ hit: "ground" });
			setHitting(room, to);
			const made = room.hold(pressAt(room.pitch({ x: 0, y: 0 })), HELD_MS.normal);
			const judge = judgedBy(made ?? null), upM = made?.aim.y - autoAimAt(room, "normal", 0).y, want = to === "new" ? aimUpM("ground") : 0;
			return [judge === to && Math.abs(upM - want) < 1e-12, `${judge} judge, ${upM} m over the auto-aim, want ${want}`];
		});
		row(`C11d ${from} to ${to} with a homer in the air: its feet stay as judged`, () => {
			const feet = (change) => {
				const room = open("?mode=derby&seed=x", { [HITTING_KEY]: from });
				room.pitch();
				tapOff(room, MISSED);
				room.finish();
				room.pitch();
				tapOff(room, HOMER_TAPS[from]);
				if (change) setHitting(room, to);
				room.finish();
				return room.look("derbyMode").round.feet;
			};
			const left = feet(false), changed = feet(true);
			return [left > 0 && changed === left, `${left} feet with no change, ${changed} with one`];
		});
	}

	const PILL = [["tap", "live", "standard", "Normal", "swing"], ["tap", "live", "new", "Normal · Line drive", "both"],
		["hold", "live", "standard", "Line drive", "hit"], ["hold", "live", "new", "Line drive", "hit"],
		["tap", "derby", "standard", "Power"], ["tap", "derby", "new", "Power · Fly ball"], ["hold", "derby", "standard", "Fly ball"], ["hold", "derby", "new", "Fly ball"],
		["tap", "slow", "standard"], ["tap", "slow", "new"], ["hold", "slow", "standard"], ["hold", "slow", "new"]];
	for (const [controls, mode, hitting, words, offer] of PILL) {
		row(`C12 the pill: ${controls}, ${mode}, ${hitting}: ${!words ? "not there" : `"${words}", ${offer ? `offers ${offer}` : "locked"}`}`, () => {
			// It opens the other way round, so the pill has to follow both changes.
			const room = open(`?mode=${mode}&seed=x`, { [HITTING_KEY]: hitting === "new" ? "standard" : "new", [CONTROLS_KEY]: controls === "hold" ? "tap" : "hold" });
			inSettings(room, () => { room.choose("hitting", hitting); room.choose("batting-controls", controls); });
			return pillShows(room, words, offer);
		});
	}
	row("C13 the swing and the hit he picked are kept through both settings", () => {
		const room = open("?mode=live&seed=x", { [HITTING_KEY]: "new" }), seen = [];
		room.pick({ swing: "power", hit: "ground" });
		for (const [id, value] of [["hitting", "standard"], ["batting-controls", "hold"], ["hitting", "new"], ["batting-controls", "tap"]]) {
			inSettings(room, () => room.choose(id, value));
			seen.push(label(room));
		}
		return same(seen, ["Power", "Ground ball", "Ground ball", "Power · Ground ball"]);
	});
	row("C13b a pick in a one-row menu keeps the other pick", () => {
		const room = open("?mode=live&seed=x", { [HITTING_KEY]: "new" }), seen = [];
		room.pick({ swing: "power", hit: "ground" });
		setHitting(room, "standard");
		room.pick({ swing: "contact" });
		setHitting(room, "new");
		seen.push(label(room));
		inSettings(room, () => room.choose("batting-controls", "hold"));
		room.pick({ hit: "fly" });
		inSettings(room, () => room.choose("batting-controls", "tap"));
		seen.push(label(room));
		return same(seen, ["Contact · Ground ball", "Contact · Fly ball"]);
	});
	row("C14 the reach slider and debug label follow the setting in Swing Away", () => {
		const room = open("?mode=live&seed=x"), all = [shownNow(room)];
		for (const value of ["new", "standard"]) { setHitting(room, value); all.push(shownNow(room)); }
		return same(all, [SHOWN.standard, SHOWN.new, SHOWN.standard]);
	});
	row("C14 Work the Count locks New even with ?contact=old and restores the editable setting on leaving", () => {
		const room = open("?mode=slow&contact=old", { [HITTING_KEY]: "standard" }), deck = room.find("deck"), panel = deck.querySelectorAll("button");
		const read = () => [inForce(room), room.find("hitting").disabled, room.find("hitting-note").textContent, ...shownNow(room)];
		const first = read();
		setHitting(room, "new");
		setHitting(room, "standard");
		const after = read(), samePanel = deck.querySelectorAll("button") === panel;
		room.look("toMenu")();
		const menu = read(), address = room.params.contact;
		setHitting(room, "new");
		const locked = [{ asked: "new", shown: "new", saved: "standard" }, true, "Work the Count always uses New", ...SHOWN.new];
		return same([first, after, samePanel, menu, address, inForce(room)], [locked, locked, true,
			[{ asked: "standard", shown: "standard", saved: "standard" }, false, "For Swing Away and Derby", ...SHOWN.standard], "old",
			{ asked: "new", shown: "new", saved: "new" }]);
	});
	for (const [from, to] of CHANGES) {
		row(`C14b loaded ${from}: the slider, the switch's name and the debug drawing before a swing, then after a change`, () => {
			const room = open("?mode=live&seed=x&oval=1", { [HITTING_KEY]: from });
			const seen = () => [...shownNow(room), debugView(room)], first = seen();
			setHitting(room, to);
			return same([first, seen()], [[...SHOWN[from], from], [...SHOWN[to], to]]);
		});
	}

	row("T8 the name of the old constant is nowhere in the page or the tests", () => {
		const OLD = ["old", "Contact"].join("");   // in two pieces, or this line would be found
		const files = [...filesIn(join(folder, "page")), ...readdirSync(folder).filter((name) => name.endsWith(".mjs")).map((name) => join(folder, name))];
		const found = files.filter((file) => readText(file).includes(OLD));
		return [files.length > 100 && !found.length, `${files.length} files read${found.length ? `, found in ${found.join(", ")}` : ""}`];
	});
	row("T11 deviceStore is declared once, in its own file, before the choice, which comes before the judge", () => {
		const pieces = pagePieces(folder), at = (name) => pieces.findIndex(({ file }) => file === `page/main/${name}.js`);
		const homes = pieces.filter(({ text }) => /^\s*(?:const|let|var) deviceStore\b/m.test(text)).map(({ file }) => file);
		const order = [at("device-store"), at("hitting-choice"), at("physics-adapter")];
		return [isDeepStrictEqual(homes, ["page/main/device-store.js"]) && order[0] >= 0 && order[0] < order[1] && order[1] < order[2], `declared in ${homes.join(", ")}; places ${order.join(", ")}`];
	});
	row("T14 the stand-in page is declared in its own file, not here, and a change to it calls for no browser spec", () => {
		// Both of the files beside this one, whatever folder is checked.
		const copied = [...readText(import.meta.filename).matchAll(/^\s*(?:export )?(?:const|let|var|class|function) (openPage|phone|Point|Element|BLOCKS|PLAYED)\b/gm)].map(([, name]) => name);
		return same({ copied, watched: isWatched("stand-in-page.mjs") }, { copied: [], watched: false });
	});
	row("T12 the physics of both hittings is untouched", () => {
		// Of the text with LF line ends, so that a checkout with others reads the same.
		const seen = Object.fromEntries(Object.keys(PROTECTED).map((file) => [file, createHash("sha256").update(readText(join(folder, file))).digest("hex").slice(0, 8)]));
		return same(seen, PROTECTED);
	});
	console.log(failures.length ? `HITTING: FAIL ${failures.length}` : `HITTING: PASS ${passed()}`);
	return failures.length === 0;
}

process.exitCode = checkAll(process.argv[2] ?? import.meta.dirname) ? 0 : 1;

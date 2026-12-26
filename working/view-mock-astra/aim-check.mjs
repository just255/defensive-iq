// node aim-check.mjs [folder] [before]: who aims a tap, the page (Automatic) or he himself (Where I tap): the setting and what the phone keeps, the
// aim and the share of its miss each swing is judged by, and every word that says who aimed. The rows play the page's own parts in node,
// with no pictures (stand-in-page.mjs). Which hitting is in force is hitting-check.mjs's job, and where New sends the ball swing-check.mjs's.
// folder: the copy to check, the one this file is in when left out. before: a copy of the page from before the setting, with its hashes.txt;
// A8, A9 and A18 play it beside `folder`, and without it those comparisons are not run. A tap he aims under New has had a sweet spot since then, so A8 and
// A18 compare Standard only. Exit 0 on PASS, 1 on any [FAIL].
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MARKUP } from "./build-page.mjs";
import { AUTO_AIM_REST, HOMER_TAPS, LAUNCH, NEW_PICKS, aimUpM, autoAimCounts, tapCounts } from "./derby-rows.mjs";
import { readText } from "./read-text.mjs";
import { AIM_KEY, CONTROLS_KEY, DERBY_MEN, HELD_MS, HITS, HITTING_KEY, IN, SWINGS, askOnly, countSwing, everyPick, everyToss, fastball, inSettings, label, missWhole, openPage, phone, pillShows,
	pressAt, same, seat, sheetRow, spotOff, tapOff, watchJudge } from "./stand-in-page.mjs";
import { LEVEL_SHARE, ZONE, autoAimAt, batterOf, newTapShare, pageMissIn, reachIn, reachOf, reaches, scalesOf, sentTo, stopsAt } from "./swing-by-hand.mjs";
import { checker } from "./tl-blocks.mjs";

const HITTINGS = ["standard", "new"], AIMS = ["auto", "tap"], CHANGES = [["auto", "tap"], ["tap", "auto"]], CONTROLS = ["tap", "hold"];
const MODES = ["live", "derby"];   // the modes he swings in; Work the Count has rows of its own
const PRESSES = [["hold", "auto"], ["hold", "tap"], ["tap", "auto"], ["tap", "tap"]];   // controls and Aim: the last alone is aimed by him
const EVERY_WAY = MODES.flatMap((mode) => HITTINGS.flatMap((hitting) => CONTROLS.flatMap((controls) => AIMS.map((aim) => ({ mode, hitting, controls, aim })))));
const RATINGS = [20, 50, 80, 99], NEAR = 1e-12;
// The edges of the touch area on the plate plane, in: half a plate (17 in) around the drawn zone.
const EDGE = { x: 17, bottom: ZONE.bottom / IN - 8.5, top: ZONE.top / IN + 8.5 };
const FAR = { dx: -9, dy: 4, ms: 0 }, NEARBY = { dx: 1.5, dy: -1, ms: 0 };   // on time: far from a pitch down the middle, and within New's reach
const PAST_SPOT = { dx: 6, dy: 0, ms: 0 };   // to the side of the ball, past New's sweet spot at each of RATINGS
const OFF_TIME = 40, WHOLE_MISS = 65;   // ms off: where the page's aim has a part of its miss, and where it has all of it
const WIDE = { dx: -14, dy: 0, ms: 0 }, LATE = { dx: 0, dy: 0, ms: 85 };   // swings that miss: far off the ball, and far off its time
// The middles of cells of the zone, m, three across it and three up.
const cell = (across, up) => ({ x: across * 2 * ZONE.half_width / 3, y: (ZONE.bottom + ZONE.top) / 2 + up * (ZONE.top - ZONE.bottom) / 3 });
// What he marks, and where the pitch goes, in half zones off the middle: on it, near it, and far outside.
const MARKED = [[[cell(0, 0)], 0], [[cell(-1, 0), cell(0, 0)], 0], [[cell(0, 1), cell(-1, 1)], 1.5]];
// Taps off the ball in place and time, and holds off it in time.
const AIMED_TAPS = [[0, 2, 0], [0, -2, 0], [1.5, 0, 0], [-1.5, 1, 10], [7, 8, 0], [1, -1.5, -12], [1, 0, -60], [1, 1, 85]].map(([dx, dy, ms]) => ({ dx, dy, ms }));
const HOLDS_MS = [0, -12, 60];
const FIVE_PITCHES = [{ kind: "four-seam", x: .2, y: -.1 }, { kind: "changeup", x: -.5, y: .4 }, { kind: "curveball", x: .6, y: .5 }, { kind: "four-seam", x: 0, y: 0 }, { kind: "changeup", x: -.3, y: -.6 }];
const FIVE_MS = [0, -12, 15, 85, 0];   // 85: some New swings have to miss, and its hands carry the bat to the ball until its edge in time

// ---- The player's hands, and what they leave ----
const setAim = (room, value) => inSettings(room, () => room.choose("aim", value));
const setControls = (room, value) => room.between(() => room.choose("batting-controls", value));
const holdOff = (room, swing, ms = 0) => room.hold(pressAt(room.game.pitch, ms), HELD_MS[swing]);
// A swing of this kind at the pitch in the air: a tap off the ball, or a hold.
const swingBy = (room, controls, swing = "normal", off = NEARBY) => { room.again(); return controls === "hold" ? holdOff(room, swing, off.ms) : tapOff(room, off); };
// Picks this hit with a Normal swing under Automatic, where a tap offers both, and leaves him on `controls`.
const pickHit = (room, controls, hit) => { setControls(room, "tap"); room.between(() => room.pick({ swing: "normal", hit })); setControls(room, controls); };
const aimInForce = (room) => ({ automatic: room.look("aimChoice").isAutomatic, shown: room.find("aim").value, saved: room.storage?.texts[AIM_KEY] ?? null });
const AUTOMATIC = { automatic: true, shown: "auto" }, WHERE_HE_TAPS = { automatic: false, shown: "tap" };
// This man at the plate from the next at-bat on, with everything but his contact average.
const putAtPlate = (room, contact) => seat(room, { contact, timing: 50, power: 50, speed: 50, aggressive: 50 });
// From here on the page's own aim is `dx`, `dy` in off where the ball crosses.
const pageAimsOff = (room, { dx, dy }) => room.look("(x, y) => { autoAim = (crossing) => v(crossing.x + x, crossing.y + y, crossing.z); }")(dx * IN, dy * IN);
const aimAtTheBall = (room) => pageAimsOff(room, { dx: 0, dy: 0 });
// ---- What a swing is judged with ----
// Each thing by its name and as text, so that what the page asked and what it had to ask are compared name by name. `bat` is what is left of his miss:
// where the judge at the bottom has the bat go, in off the ball, and when. The ratings are those of the man that judge is given.
const fixed = (value, digits) => value === undefined ? "none" : (Math.round(value * 10 ** digits) / 10 ** digits + 0).toFixed(digits);   // + 0: no "-0.000"
const judgedWith = ({ choice, type, endType, launchDeg, endLaunch, meetMs, reach, tap, slide, across, up, lateMs, mayTouch, weak, out, batter }) => ({ swing: choice, type, "type at the bottom": endType,
	launch: `${fixed(launchDeg, 1)} deg`, "launch at the bottom": `${fixed(endLaunch, 1)} deg`, "time shift": `${meetMs} ms`, "reach to draw": reach ? "yes" : "no", "share of his miss": fixed(tap, 4),
	"share of his timing": fixed(slide, 4), "bat across": `${fixed(across, 3)} in`, "bat up": `${fixed(up, 3)} in`, "bat late": `${fixed(lateMs, 3)} ms`, "may touch": String(mayTouch), "at least as weak as": fixed(weak, 4), "out of reach": String(out),
	"contact rating": fixed(batter.contact, 1), "timing rating": fixed(batter.timing, 1), "power rating": fixed(batter.power, 1) });
// The swing `press` makes, and what it was judged with: what the page's judge was given, and what that asked of Tin League's oval or of the New bat.
function asJudged(room, press) {
	const { TL, look } = room, { crossing, flightMs, path } = room.game.pitch, judge = look("judgeSwing"), bat = look("geometricBatting"), { contact } = bat, { resolve } = TL.Contact;
	const setJudge = look("(next) => { judgeSwing = next; }"), off = (at, ball) => (at - ball) / IN;
	let given, end;
	setJudge((...all) => { given = all; return judge(...all); });
	TL.Contact.resolve = (...all) => {
		const [, { type, click_t, aim, tap_scale, slide_scale, meant_s, launch_deg, least_taper: weak, out_of_reach: out }, batter] = all;
		end ??= { batter: { ...batter }, endType: type, endLaunch: launch_deg, weak, out, across: off(aim.x, crossing.x) * tap_scale, up: off(aim.y, crossing.y) * tap_scale,
			lateMs: (click_t + TL.Swing.swing_time(type) - path.time_at_z(TL.Field.FRONT_Z) - meant_s) * 1000 * slide_scale };
		return resolve(...all);
	};
	bat.contact = (asked) => {
		end ??= { batter: { ...asked.batter }, endType: asked.type, across: off(asked.aim.x, crossing.x), up: off(asked.aim.y, crossing.y), lateMs: asked.tapMs + asked.contactPoseMs - flightMs, mayTouch: asked.allowContact };
		return contact(asked);
	};
	try {
		const made = press();
		if (!made) return { made };
		const [, , , { tap, slide }, { type, launchDeg, meetMs }] = given;
		return { made, seen: judgedWith({ choice: made.choice, type, launchDeg, meetMs, reach: made.reach, tap, slide, ...end }) };
	} finally {
		setJudge(judge);
		TL.Contact.resolve = resolve;
		bat.contact = contact;
	}
}
// What a swing `ms` off its time has to be judged with, worked out by hand: at `touch`, or at the page's aim when there is none.
function mustBeJudged(room, hitting, { swing, hit, ms, touch }) {
	const { pitch } = room.game, pageAimed = !touch, isNew = hitting === "new", point = touch ?? autoAimAt(room, hitting, swing, ms), scales = scalesOf(room, hitting, { pitch, swing, point, pageAimed }), { meetMs } = NEW_PICKS[hit];
	const launchDeg = pageAimed ? LAUNCH[hit] : undefined, aim = { x: point.x, y: point.y + (isNew ? aimUpM(hit) : 0) };
	const { lateMs, mayTouch, ...sent } = sentTo(hitting, { pitch, point, aim, elapsedMs: pressAt(pitch, ms) / pitch.stretch, scales, meetMs, reached: reaches(room, pitch, point) }), { x, y } = isNew ? stopsAt(room, pitch, sent, swing) : sent;
	return judgedWith({ choice: swing, type: swing, endType: swing, launchDeg, endLaunch: isNew ? undefined : launchDeg, meetMs, reach: isNew, ...scales,
		across: (x - pitch.crossing.x) / IN, up: (y - pitch.crossing.y) / IN, lateMs, mayTouch, ...(!isNew && reachOf(pitch)), batter: batterOf(room) });
}
// What `seen` has other than `want`, each by its name.
const unlike = (seen, want) => seen ? Object.keys(want).filter((name) => seen[name] !== want[name]).map((name) => `${name} ${seen[name]}, want ${want[name]}`) : ["no swing"];

const near = (a, b) => Math.abs(a - b) < NEAR, samePlace = (a, b) => near(a.x, b.x) && near(a.y, b.y) && near(a.z ?? 0, b.z ?? 0);
const inchesOff = (room, point) => Math.hypot(point.x - room.game.pitch.crossing.x, point.y - room.game.pitch.crossing.y) / IN;
// The words on a swing's tag in the review, and the spoken ones after the pitch's own.
const tagNow = (room) => [room.find("tap-tag").lastElementChild.textContent, room.find("review-description").textContent.replace(/^.*? mph\. ?/, "")];
const tagWords = (who, inches) => [`${who} ${inches.toFixed(1)} in`, `${who} ${inches.toFixed(1)} inches.`];

// [ok, detail] of a row of many readings, each a sentence: the detail names those that are not as wanted, the first three of them.
function eachSame(seen, want) {
	const wrong = Array.from({ length: Math.max(seen.length, want.length) }, (_, i) => [seen[i] ?? "nothing", want[i] ?? "nothing"]).filter(([got, wanted]) => got !== wanted);
	return [want.length > 0 && !wrong.length, `${want.length} readings, ${wrong.length} wrong${wrong.slice(0, 3).map(([got, wanted]) => `; ${got}, want ${wanted}`).join("")}`];
}

// ---- Swings beside each other ----
// Two opened pages are two worlds, in which equal objects are of different kinds, so swings are compared as text.
const note = (what, swing, part) => ({ what, kind: swing?.contact.kind ?? "no swing", text: swing ? JSON.stringify(part(swing)) : "no swing" });
// [ok, detail]: every run made the same swings, at least `least` of them, some hit fair and some missed.
function sameSwings(least, [first, ...others]) {
	const kinds = {};
	for (const { kind } of first) kinds[kind] = (kinds[kind] ?? 0) + 1;
	const enough = first.length >= least && kinds.in_play > 0 && kinds.swinging_strike > 0 && others.length > 0 && others.every((run) => run.length === first.length);
	const wrong = others.flatMap((run) => run.filter(({ text }, i) => text !== first[i]?.text));
	return [enough && !wrong.length, `${first.length} swings ${JSON.stringify(kinds)}, ${others.length} beside them, ${wrong.length} differ${wrong.length ? `; ${wrong[0].what}: ${wrong[0].kind}` : ""}${enough ? "" : "; too few to tell"}`];
}
function allTaps(folder, hitting, aim, part) {
	const seen = [];
	everyPick(folder, hitting, "tap", (room, pitch, swing, hit) => {
		for (const off of AIMED_TAPS) { room.again(); seen.push(note(`${pitch.type.kind}, ${swing}, ${hit}, ${JSON.stringify(off)}`, tapOff(room, off), part)); }
	}, { aim });
	return seen;
}
// `change`, when given, alters the page before each pitch is swung at.
function allHolds(folder, hitting, aim, part, change = () => {}) {
	const seen = [];
	everyPick(folder, hitting, "hold", (room, pitch, swing, hit) => {
		change(room);
		for (const ms of HOLDS_MS) { room.again(); seen.push(note(`${pitch.type.kind}, ${swing}, ${hit}, ${ms} ms`, holdOff(room, swing, ms), part)); }
	}, { aim });
	return seen;
}
// Work the Count: every timing and swing, with each of MARKED.
function allCounts(folder, hitting, aim, each = () => {}) {
	const room = openPage(folder, "?mode=slow&seed=slow", phone({ [HITTING_KEY]: hitting, [AIM_KEY]: aim })), seen = [];
	for (const timing of ["early", "middle", "late"]) for (const swing of SWINGS) for (const [spots, x] of MARKED) {
		const { swing: made } = countSwing(room, { timing, swing, spots }, { x, y: 0 });
		each(made, spots);
		seen.push(note(`${timing}, ${swing}, ${spots.length} marked, pitch at ${x}`, made, (whole) => whole));
	}
	return seen;
}

// ---- The rows ----
// The setting itself: what is in force, kept, shown and offered.
function settingRows(row, folder) {
	const open = (search, texts, broken) => openPage(folder, search, phone(texts, broken));
	// The page opened this way, and the same page opened the other way round in all three settings and then changed to it.
	const openAs = ({ mode, hitting, controls, aim }) => open(`?mode=${mode}&seed=x`, { [HITTING_KEY]: hitting, [CONTROLS_KEY]: controls, [AIM_KEY]: aim });
	const other = (list, value) => list.find((name) => name !== value);
	const openOther = ({ mode, hitting, controls, aim }) => openAs({ mode, hitting: other(HITTINGS, hitting), controls: other(CONTROLS, controls), aim: other(AIMS, aim) });
	const changeTo = (room, { hitting, controls, aim }) => inSettings(room, () => { room.choose("hitting", hitting); room.choose("batting-controls", controls); room.choose("aim", aim); });

	row("A1 nothing saved, or junk: Automatic, and the row, right under Controls, says so", () => {
		const rooms = [open("?mode=live"), open("?mode=live", { [AIM_KEY]: "junk" })];
		const rows = [...readText(join(folder, MARKUP)).matchAll(/<label for="([^"]*)">/g)].map(([, id]) => id);
		return same([`right under Controls: ${rows[rows.indexOf("batting-controls") + 1]}`, sheetRow(folder, "aim"), ...rooms.map((room) => [aimInForce(room), room.warnings])],
			["right under Controls: aim", { called: "Aim", choices: [["auto", "Automatic"], ["tap", "Where I tap"]] }, [{ ...AUTOMATIC, saved: null }, []], [{ ...AUTOMATIC, saved: "junk" }, []]]);
	});
	row("A2 Where I tap, chosen, is in force after the next load", () => {
		const room = open("?mode=live");
		setAim(room, "tap");
		return same(aimInForce(openPage(folder, "?mode=live", room.storage)), { ...WHERE_HE_TAPS, saved: "tap" });
	});
	row("A3 the address decides this load and is not kept; any other value, an empty one too, is ignored, with one warning", () => {
		const rooms = [["tap", "auto"], ["auto", "tap"], ["junk", "tap"], ["", "tap"]].map(([asked, saved]) => open(`?mode=live&seed=x&aim=${asked}`, { [AIM_KEY]: saved }));
		return same(rooms.map((room) => [aimInForce(room), room.warnings]), [[{ ...WHERE_HE_TAPS, saved: "auto" }, []], [{ ...AUTOMATIC, saved: "tap" }, []],
			...["junk", ""].map((asked) => [{ ...WHERE_HE_TAPS, saved: "tap" }, [`?aim=${asked} is not auto or tap; using tap`]])]);
	});
	row("A4 a change under ?aim=tap&contact=new clears aim from the address and leaves contact, and holds after a refresh", () => {
		const room = open("?mode=live&aim=tap&contact=new");
		setAim(room, "auto");
		const again = room.refresh();
		return same([room.params, aimInForce(again), again.look("hittingChoice").isNew], [{ mode: "live", contact: "new" }, { ...AUTOMATIC, saved: "auto" }, true]);
	});
	row("A5 storage that throws: Automatic, one warning for the read and one for the save, and the change holds for this load", () => {
		const room = open("?mode=live&seed=x", {}, AIM_KEY), seen = [aimInForce(room).automatic, [...room.warnings]];
		setAim(room, "tap");
		room.pitch({ x: 0, y: 0 });
		return same([...seen, aimInForce(room).automatic, tapOff(room, FAR).pageAimed, room.warnings.slice(1)],
			[true, ["Aim could not be read (the storage is broken)"], false, false, ["Aim was not saved (the storage is broken)"]]);
	});
	for (const way of EVERY_WAY) {
		const { mode, hitting, controls, aim } = way;
		const both = controls === "tap" && (aim === "auto" || hitting === "new"), offer = mode === "derby" ? undefined : controls === "hold" ? "hit" : both ? "both" : "swing";
		const words = mode === "derby" ? (controls === "hold" ? "Fly ball" : both ? "Power · Fly ball" : "Power") : { hit: "Line drive", both: "Normal · Line drive", swing: "Normal" }[offer];
		row(`A12 the pill: ${controls}, ${aim}, ${hitting}, ${mode}: "${words}", ${offer ? `offers ${offer}` : "locked"}`, () => {
			const room = openOther(way);   // so the pill has to follow each change
			changeTo(room, way);
			return pillShows(room, words, offer);
		});
	}
	row("A13 Power and Ground ball, picked under Standard, are kept through a change of Aim there and back", () => {
		const room = open("?mode=live&seed=x"), seen = [];
		room.pick({ swing: "power", hit: "ground" });
		for (const aim of ["tap", "auto"]) { setAim(room, aim); seen.push(label(room)); }
		return same(seen, ["Power", "Power · Ground ball"]);
	});
	const spoken = (room) => room.find("field").getAttribute("aria-label").replace("Night game from behind the plate. ", "");
	// The result card is drawn, so openPage leaves it out. Here the page's own is put back, for the hint he sees on it.
	const withCard = (room) => {
		room.look(`paintResultCard = (() => { ${readText(join(folder, "page/main/result-card.js"))}\nreturn paintResultCard; })()`);
		room.look("updateUI")();
		return room;
	};
	const HINTS = { auto: ["Tap to swing", "Tap as the ball arrives. Aim is automatic."], tap: ["Tap to aim and swing", "Tap once after release to place the bat."],
		hold: ["Hold to load, let go to swing", "Release as the ball arrives. Aim is automatic."] };
	for (const way of EVERY_WAY) {
		const { mode, hitting, controls, aim } = way, [hint, more] = HINTS[controls === "hold" ? "hold" : aim];
		row(`A15 the hint and the spoken label, after a load and after a change: ${controls}, ${aim}, ${hitting}, ${mode}: "${hint}"`, () => {
			const loaded = withCard(openAs(way)), changed = withCard(openOther(way));
			changeTo(changed, way);
			const says = (when, card, label) => [`after a ${when} the card says "${card}"`, `after a ${when} the spoken label is "${label}"`];
			return eachSame([["load", loaded], ["change", changed]].flatMap(([when, room]) => says(when, room.find("result").textContent, spoken(room))),
				["load", "change"].flatMap((when) => says(when, hint, `${hint}. ${more}`)));
		});
	}
	row("A15 the spoken label in Work the Count asks for the spot, whatever the settings", () => {
		const says = EVERY_WAY.filter(({ mode }) => mode === "live").map((way) => spoken(openAs({ ...way, mode: "slow" })));
		return same([...new Set(says)], ["Tap or drag the strike zone to mark where the pitch is going."]);
	});
	row("N12 the guide panel shows on Look around in Swing Away and the derby, and never in Work the Count", () => {
		const seen = [...MODES, "slow"].map((mode) => {
			const room = open(`?mode=${mode}&seed=x`), asked = room.look("(seen) => { paintResultCard = (review, hint, look) => seen.push({ hint, look }); return seen; }")([]);
			room.look("() => { preset = 'L'; updateUI(); }")();
			return `${mode}: ${asked.map(({ hint, look }) => `${look ? "Look around" : "no look"}, ${hint ? "a panel" : "no panel"}`).join("; ")}`;
		});
		return eachSame(seen, ["live: Look around, a panel", "derby: Look around, a panel", "slow: Look around, no panel"]);
	});
	for (const hitting of HITTINGS) for (const aim of AIMS) row(`A17 ${hitting}, ${aim}: the row is there on Tap, gone on Hold and in Work the Count, greyed from the windup to the end of the play, and his choice is kept`, () => {
		const saved = { [AIM_KEY]: aim, [HITTING_KEY]: hitting }, seen = [];
		const look = (room, where) => {
			const { parentElement, disabled, value } = room.find("aim");
			seen.push(`${where}: the row is ${parentElement.hidden ? "hidden" : disabled ? "greyed" : "shown"}${value === aim ? "" : `, but ${value}`}`);
		};
		for (const mode of MODES) {
			const room = open(`?mode=${mode}&seed=x`, saved), phase = (more = "") => look(room, `${mode}, ${room.game.phase}${more}`);
			aimAtTheBall(room);
			phase();
			for (const controls of ["hold", "tap"]) { inSettings(room, () => room.choose("batting-controls", controls)); look(room, `${mode}, Controls changed to ${controls}`); }
			room.look("startPitch")(); phase();
			room.wait(1001); phase();
			// A change of another setting paints the row again, with the ball in the air.
			for (const name of [other(HITTINGS, hitting), hitting]) { inSettings(room, () => room.choose("hitting", name)); phase(" after a change of Hitting"); }
			tapOff(room, { dx: 0, dy: 0, ms: 0 });
			for (let i = 0; i < 200 && room.game.phase === "flight"; i++) room.wait(10);
			phase();
			room.finish(); phase();
			// As a sign of the menu does it.
			for (const next of ["slow", mode]) { room.look("setMode")(next); room.look("newGame")(); room.look("nextAtBat")(true); look(room, `${mode}, then the menu to ${next}`); }
			look(open(`?mode=${mode}&seed=x`, { ...saved, [CONTROLS_KEY]: "hold" }), `${mode}, loaded on Hold`);
		}
		look(open("?mode=slow&seed=x", saved), "loaded in Work the Count");
		const want = MODES.flatMap((mode) => [["ready", "shown"], ["Controls changed to hold", "hidden"], ["Controls changed to tap", "shown"], ["windup", "greyed"], ["flight", "greyed"],
			["flight after a change of Hitting", "greyed"], ["flight after a change of Hitting", "greyed"], ["play", "greyed"], ["review", "shown"],
			["then the menu to slow", "hidden"], [`then the menu to ${mode}`, "shown"], ["loaded on Hold", "hidden"]].map(([where, how]) => `${mode}, ${where}: the row is ${how}`));
		return eachSame(seen, [...want, "loaded in Work the Count: the row is hidden"]);
	});
	row("T11 the result card's first words, before the page paints, are \"Tap to swing\"", () => same(readText(join(folder, MARKUP)).match(/id="result"[^>]*>([^<]*)</)?.[1], "Tap to swing"));
}

// A choice kept on the phone, by itself, on a made-up choice. `trial` is the address's value.
function keptChoiceRows(row, folder) {
	const KEY = "count.trial", BROKEN = () => { throw new Error("broken"); };
	const kept = ({ saved, trial, address = true, broken = {}, choose }) => {
		const texts = saved === undefined ? {} : { [KEY]: saved }, room = openPage(folder, `?mode=live${trial === undefined ? "" : `&trial=${trial}`}`, phone(texts));
		Object.assign(room.storage, broken);
		const choice = room.look("keptChoice")({ key: KEY, name: "Trial", values: ["a", "b", "c"], ...(address && { address: { name: "trial", values: { bee: "b", sea: "c" } } }) });
		if (choose) choice.choose(choose);
		return [choice.value, texts[KEY] ?? null, ...room.warnings];
	};
	row("T6 a kept choice: a listed value is in force, an unknown one is the first; the address decides without being kept; what fails is said, and the choice goes on", () => same([
		kept({}), kept({ saved: "b" }), kept({ saved: "junk" }), kept({ saved: "junk", address: false }), kept({ saved: "b", choose: "c" }),
		kept({ saved: "c", trial: "bee" }), kept({ saved: "c", trial: "b" }), kept({ trial: "toString" }), kept({ saved: "c", trial: "" }), kept({ saved: "c", trial: "bee", address: false }),
		kept({ saved: "b", broken: { getItem: BROKEN } }), kept({ saved: "b", trial: "sea", broken: { getItem: BROKEN } }), kept({ saved: "b", choose: "c", broken: { setItem: BROKEN } }),
	], [
		["a", null], ["b", "b"], ["a", "junk"], ["a", "junk"], ["c", "c"],
		["b", "c"], ["c", "c", "?trial=b is not bee or sea; using c"], ["a", null, "?trial=toString is not bee or sea; using a"], ["c", "c", "?trial= is not bee or sea; using c"], ["c", "c"],
		["a", "b", "Trial could not be read (broken)"], ["c", "b", "Trial could not be read (broken)"], ["c", "b", "Trial was not saved (broken)"],
	]));
	row("A19 storage that fails under Hitting and under Controls is said in each one's own words, at the read and at the save, and storage that works keeps each choice", () => {
		const seen = [[HITTING_KEY, "hitting", "new"], [CONTROLS_KEY, "batting-controls", "hold"]].flatMap(([key, id, choice]) => {
			const [broken, sound] = [key, null].map((fails) => openPage(folder, "?mode=live&seed=x", phone({}, fails)));
			for (const room of [broken, sound]) inSettings(room, () => room.choose(id, choice));
			return [...broken.warnings, `${openPage(folder, "?mode=live&seed=x", sound.storage).find(id).value} after the next load`];
		});
		return eachSame(seen, ["Hitting could not be read (the storage is broken)", "Hitting was not saved (the storage is broken)", "new after the next load",
			"Controls could not be read (the storage is broken)", "Controls were not saved (the storage is broken)", "hold after the next load"]);
	});
}

// The aim of a swing, and how much of its miss counts.
function aimRows(row, folder) {
	const open = (search, texts) => openPage(folder, search, phone(texts));

	for (const hitting of HITTINGS) row(`A6 ${hitting}, Automatic: nine spots across the touch area, one pitch and one moment, give one contact and one aim, for every swing and hit`, () => {
		const runs = Array.from({ length: 9 }, () => []), MS = { contact: 0, normal: 10, power: 85 };   // 85: some swings have to miss
		let outside = 0;
		everyPick(folder, hitting, "tap", (room, pitch, swing, hit) => runs.forEach((run, i) => {
			room.again();
			const spot = { x: (i % 3 - 1) * (EDGE.x - .5) * IN, y: [EDGE.bottom + .5, 30, EDGE.top - .5][Math.floor(i / 3)] * IN };
			if (!room.look("inTouchArea")(spot)) outside += 1;
			run.push(note(`${swing}, ${hit}, spot ${i + 1}`, room.tap(spot, pressAt(pitch, MS[swing])), ({ contact, point, aim, aimIn }) => ({ contact, point, aim, aimIn })));
		}), { aim: "auto", pitches: FIVE_PITCHES.slice(0, 1) });
		const [ok, detail] = sameSwings(9, runs);
		return [ok && !outside, `${detail}${outside ? `; ${outside} spots outside the touch area` : ""}`];
	});
	// A tap and then a hold as long as a `swing`'s at the same moment, alike in all but the hold's length. `wrong` gets what is wrong with either by
	// itself: both can go wrong alike, so each is also held to what it has to be judged with.
	const tapThenHold = (room, hitting, { swing, hit, ms }, { taps, holds, wrong }, what) => {
		const part = ({ heldMs, ...rest }) => rest;
		const by = (name, runs, press, lengthRight) => {
			room.again();
			const { made, seen } = asJudged(room, press), off = unlike(seen, mustBeJudged(room, hitting, { swing, hit, ms }));
			runs.push(note(what, made, part));
			if (off.length) wrong.push(`${what}: the ${name}'s ${off.join("; ")}`);
			if (!lengthRight(made?.heldMs)) wrong.push(`${what}: the ${name}'s length is ${made?.heldMs}`);
		};
		by("tap", taps, () => tapOff(room, { ...FAR, ms }), (length) => length === undefined);
		setControls(room, "hold");
		by("hold", holds, () => holdOff(room, swing, ms), (length) => length > 0);
		setControls(room, "tap");
	};
	const alike = (least, { taps, holds, wrong }) => {
		const [ok, detail] = sameSwings(least, [holds, taps]);
		return [ok && !wrong.length, `${detail}; ${wrong.length} wrong by themselves${wrong.length ? `; ${wrong[0]}` : ""}`];
	};
	for (const hitting of HITTINGS) row(`A7 ${hitting}, Automatic: a tap far from the ball is the hold of the same swing let go at that moment, for every swing and hit on ${FIVE_PITCHES.length} pitches`, () => {
		const runs = { taps: [], holds: [], wrong: [] };
		everyPick(folder, hitting, "tap", (room, pitch, swing, hit) => {
			const ms = FIVE_MS[Math.floor(runs.taps.length / (SWINGS.length * HITS.length))];
			tapThenHold(room, hitting, { swing, hit, ms }, runs, `${pitch.type.kind}, ${swing}, ${hit}, ${ms} ms`);
		}, { aim: "auto", pitches: FIVE_PITCHES });
		return alike(45, runs);
	});
	for (const { who, batter } of DERBY_MEN) for (const hitting of HITTINGS) row(`T3 ${hitting}, the derby, Automatic${who}: a tap is Power and Fly ball, and a Power hold let go at that moment, each judged with the type, the shares, the miss and the ratings it must be`, () => {
		const runs = { taps: [], holds: [], wrong: [] };
		const OFF_MS = batter ? [0, 60, -95] : [0, 60];   // the second man still hits at 60 ms, and some swings have to miss: 95 is past the cutoff
		let at = 0;
		everyToss(folder, hitting, "tap", (room, pitch, swing, hit) => {
			const ms = OFF_MS[at++ % OFF_MS.length];
			tapThenHold(room, hitting, { swing, hit, ms }, runs, `pitch ${at}, ${ms} ms`);
		}, { aim: "auto", batter });
		return alike(8, runs);
	});
	for (const { mode, who, batter } of [{ mode: "live", who: "" }, ...DERBY_MEN.map((man) => ({ mode: "derby", ...man }))]) for (const hitting of HITTINGS) row(`T3 ${mode}, ${hitting}, a tap he aims${who}: judged with his own spot, his own share of its miss and of his timing, the picked swing's type and no launch, on and off the ball`, () => {
		const wrong = [], ended = new Set();
		let count = 0;
		const each = (room, pitch, swing, hit) => {
			for (const { ms, ...off } of AIMED_TAPS) {
				room.again();
				const { made, seen } = asJudged(room, () => tapOff(room, { ms, ...off })), differs = unlike(seen, mustBeJudged(room, hitting, { swing, hit, ms, touch: spotOff(pitch, off) }));
				count += 1;
				ended.add(made?.contact.kind);
				if (differs.length) wrong.push(`${pitch.type.kind}, ${swing}, ${hit}, ${off.dx} ${off.dy} in, ${ms} ms: the ${differs.join("; ")}`);
			}
		};
		if (mode === "derby") everyToss(folder, hitting, "tap", each, { aim: "tap", batter });
		else everyPick(folder, hitting, "tap", each, { aim: "tap", pitches: FIVE_PITCHES.slice(0, 2) });
		return [count >= 64 && ended.has("in_play") && ended.has("swinging_strike") && !wrong.length, `${count} swings, ${wrong.length} wrong${wrong.slice(0, 2).map((text) => `; ${text}`).join("")}`];
	});
	// The page's miss at each contact rating, for each swing a press can make here, over many pitch numbers. It is held to the draw worked out by hand, one by
	// one, and, so that this does not rest on the draw, its spread to the size typed in swing-by-hand.mjs. A fair draw of 1000 misses is about 2 in 100 off
	// that size; these are always the same draws, and 5 in 100 is allowed.
	for (const mode of MODES) for (const hitting of HITTINGS) row(`A25 ${mode}, ${hitting}: ${WHOLE_MISS} ms off, the page's own miss is (4.5 - 2 x contact rating) in times the swing's share, on a hold under each Aim and on an Automatic tap`, () => {
		const DRAWS = 500, wrong = [], sizes = [];
		for (const contact of [20, 50, 99]) for (const [controls, aim] of PRESSES.slice(0, 3)) {
			const room = open(`?mode=${mode}&seed=x`, { [HITTING_KEY]: hitting, [AIM_KEY]: aim, [CONTROLS_KEY]: controls });
			putAtPlate(room, contact);
			// Only the aim is asked here, so no judge plays the swing out.
			room.TL.Contact.resolve = () => ({ kind: "swinging_strike", state: {} });
			room.look("geometricBatting").contact = ({ aim }) => ({ ...room.TL.Contact.resolve(), geometry: { aim } });
			room.pitch({ x: 0, y: 0 });
			for (const swing of mode === "derby" ? ["power"] : SWINGS) {
				const misses = [], who = `${controls}, ${aim}, contact ${contact}, ${swing}`;
				if (mode === "live" && controls === "tap") room.between(() => room.pick({ swing, hit: "line" }));
				let far = "";
				for (let n = 1; n <= DRAWS; n++) {
					room.game.pitch.number = n;
					room.again();
					const { point } = controls === "hold" ? holdOff(room, swing, WHOLE_MISS) : tapOff(room, { ...FAR, ms: WHOLE_MISS }), { crossing } = room.game.pitch, want = autoAimAt(room, hitting, swing, WHOLE_MISS);
					misses.push((point.x - crossing.x) / IN, (point.y - crossing.y) / IN);
					if (!samePlace(point, want)) far ||= `; pitch ${n} is aimed ${inchesOff(room, point).toFixed(2)} in off the ball, want ${inchesOff(room, want).toFixed(2)}`;
				}
				const spread = Math.sqrt(misses.reduce((sum, miss) => sum + miss * miss, 0) / misses.length), size = pageMissIn(contact, swing);
				sizes.push(`${spread.toFixed(2)} of ${size.toFixed(2)}`);
				if (far || Math.abs(spread / size - 1) > .05) wrong.push(`${who}: a miss of ${spread.toFixed(2)} in, want ${size.toFixed(2)}${far}`);
			}
		}
		return [sizes.length === (mode === "derby" ? 9 : 27) && !wrong.length, wrong.length ? `${wrong.length} of ${sizes.length} wrong; ${wrong.slice(0, 2).join("; ")}` : `in: ${[...new Set(sizes)].join(", ")}`];
	});
	// The part of its whole miss the page's aim has goes by his timing and the hitting: how far off time he is, ms, and the part it has there. Typed.
	const BY_TIMING = { standard: [[0, .25], [32.5, .625], [-32.5, .625], [65, 1], [-65, 1], [80, 1], [-80, 1]], new: [[0, 0], [32.5, .5], [-32.5, .5], [65, 1], [-65, 1], [80, 1], [-80, 1]] };
	const BY_TIMING_SAID = { standard: "has .25 of its miss on time, .625 of it 32.5 ms off", new: "is on the ball on time, has half its miss 32.5 ms off" };
	const swingsIn = (mode) => mode === "derby" ? ["power"] : SWINGS;
	// A page he plays by this press, a man of this contact rating at the plate, and the pitch numbered 7 in the air.
	const playedBy = ([controls, aim], mode, hitting, contact) => {
		const room = open(`?mode=${mode}&seed=x`, { [HITTING_KEY]: hitting, [AIM_KEY]: aim, [CONTROLS_KEY]: controls });
		putAtPlate(room, contact);
		room.pitch({ x: 0, y: 0 }).number = 7;
		return room;
	};
	const pickSwing = (room, [controls], mode, swing) => { if (mode === "live" && controls === "tap") room.between(() => room.pick({ swing, hit: "line" })); };
	const offBall = (room, press, swing, ms) => {
		const { point } = swingBy(room, press[0], swing, { ...FAR, ms }), { crossing } = room.game.pitch;
		return { x: (point.x - crossing.x) / IN, y: (point.y - crossing.y) / IN };
	};
	for (const mode of MODES) for (const hitting of HITTINGS) row(`A27 ${mode}, ${hitting}: the page's aim ${BY_TIMING_SAID[hitting]}, and all of it from 65 ms on, early and late, on an Automatic tap and a hold`, () => {
		const wrong = [];
		let count = 0;
		for (const press of PRESSES.slice(0, 3)) for (const contact of [35, 84]) {
			const room = playedBy(press, mode, hitting, contact), { crossing } = room.game.pitch;
			for (const swing of swingsIn(mode)) {
				pickSwing(room, press, mode, swing);
				const whole = autoAimAt(room, hitting, swing, WHOLE_MISS);
				for (const [ms, share] of BY_TIMING[hitting]) {
					const { x, y } = offBall(room, press, swing, ms), want = { x: share * (whole.x - crossing.x) / IN, y: share * (whole.y - crossing.y) / IN };
					count += 1;
					if (Math.hypot(x - want.x, y - want.y) > 1e-9) wrong.push(`${press}, contact ${contact}, ${swing}, ${ms} ms: ${Math.hypot(x, y).toFixed(3)} in off, want ${Math.hypot(want.x, want.y).toFixed(3)}`);
				}
			}
		}
		return [count === 3 * 2 * swingsIn(mode).length * BY_TIMING[hitting].length && !wrong.length, `${count} swings, ${wrong.length} wrong${wrong.length ? `; ${wrong[0]}` : ""}`];
	});
	row("A28 one pitch number and one moment give a Power swing one miss on each hitting, whatever the mode and the press; Standard's lies the way New's does, their sizes as .25 + .75 t to t, t being the part of 65 ms he is off", () => {
		const OFF_MS = [-20, 20, 50], [onStandard, onNew] = HITTINGS.map((hitting) => MODES.flatMap((mode) => PRESSES.slice(0, 3).map((press) => {
			const room = playedBy(press, mode, hitting, 35);
			pickSwing(room, press, mode, "power");
			return OFF_MS.map((ms) => offBall(room, press, "power", ms));
		})));
		const said = (misses) => misses.map(({ x, y }) => `${x.toFixed(6)} ${y.toFixed(6)}`).join(", ");
		// Six presses of one miss a moment, the same 20 ms early and late, and another 50 ms late.
		const oneMiss = (runs) => runs.length === 6 && new Set(runs.map(said)).size === 1 && new Set(said(runs[0]).split(", ")).size === 2;
		const apart = OFF_MS.map((ms, i) => {
			const t = Math.abs(ms) / WHOLE_MISS, times = (.25 + .75 * t) / t, { x, y } = onNew[0][i];
			return Math.hypot(onStandard[0][i].x - times * x, onStandard[0][i].y - times * y);
		});
		return [oneMiss(onStandard) && oneMiss(onNew) && apart.every((far) => far < 1e-9),
			`standard ${[...new Set(onStandard.map(said))].join("; ")}; new ${[...new Set(onNew.map(said))].join("; ")}; Standard's off New's in that size, in: ${apart.map((far) => far.toFixed(3)).join(" ")}`];
	});
	row("A31 Standard, Automatic, on time, Fly ball, the same pitches and draws: a contact 84 hitter's launch lies nearer to the 28 degrees asked than a contact 35 hitter's, by the middle distance, and neither swings through one", () => {
		const DRAWS = 24, NEARER_DEG = 1;   // draws a pitch; and how much nearer, so that a last digit cannot pass for it
		const [low, high] = [35, 84].map((contact) => {
			const room = open("?mode=live&seed=x"), pitches = [], off = [];
			let missed = 0;
			putAtPlate(room, contact);
			for (const like of FIVE_PITCHES) {
				room.look("nextAtBat")(true);
				const pitch = room.pitch(like);
				pickHit(room, "tap", "fly");
				for (let i = 0; i < DRAWS; i++) {
					pitch.number = off.length + 1;
					const { contact: { kind, launch_deg } } = swingBy(room, "tap", "normal", FAR);
					if (kind === "swinging_strike") missed += 1;
					off.push(Math.abs(launch_deg - LAUNCH.fly));
				}
				pitches.push([pitch.crossing.x, pitch.crossing.y, pitch.flightMs]);
			}
			off.sort((a, b) => a - b);
			return { pitches: JSON.stringify(pitches), swings: off.length, middle: (off[off.length / 2 - 1] + off[off.length / 2]) / 2, missed };
		});
		return [low.swings >= 100 && high.swings === low.swings && high.pitches === low.pitches && !low.missed && !high.missed && low.middle - high.middle > NEARER_DEG,
			`${low.swings} swings each on ${low.pitches === high.pitches ? "the same" : "other"} pitches; contact 35: ${low.middle.toFixed(2)} deg off, ${low.missed} missed; contact 84: ${high.middle.toFixed(2)} deg off, ${high.missed} missed`];
	});
	for (const mode of MODES) row(`A29 ${mode}: at the same timing the page misses by 1.3532 times as much for a contact rating of 35 as for one of 84`, () => {
		// 4.5 - 2 x 35/99 is 3.7929 in, and 4.5 - 2 x 84/99 is 2.8030.
		const seen = PRESSES.slice(0, 3).flatMap((press) => HITTINGS.flatMap((hitting) => {
			const rooms = [35, 84].map((contact) => playedBy(press, mode, hitting, contact));
			for (const room of rooms) pickSwing(room, press, mode, "power");
			return [-50, -9, 9, 50, 80].map((ms) => { const [low, high] = rooms.map((room) => { const { x, y } = offBall(room, press, "power", ms); return Math.hypot(x, y); }); return low / high; });
		}));
		return [seen.length === 30 && seen.every((ratio) => Math.abs(ratio - 1.3532) < 1e-4), `${Math.min(...seen).toFixed(4)} to ${Math.max(...seen).toFixed(4)}`];
	});
	for (const mode of MODES) for (const hitting of HITTINGS) row(`A30 ${mode}, ${hitting}, Where I tap: the aim is the touch to the last digit, and the page's rule for its own miss changes nothing of any swing`, () => {
		const every = (change) => {
			const seen = [], room = playedBy(PRESSES[3], mode, hitting, 35);
			change(room);
			for (const swing of swingsIn(mode)) {
				if (mode === "live") room.between(() => room.pick(hitting === "new" ? { swing, hit: "line" } : { swing }));
				for (const off of AIMED_TAPS) {
					room.again();
					const made = tapOff(room, off), { x, y } = spotOff(room.game.pitch, off);
					if (made?.point.x !== x || made.point.y !== y) moved.push(JSON.stringify(off));
					seen.push(note(`${swing}, ${JSON.stringify(off)}`, made, (whole) => whole));
				}
			}
			return seen;
		}, moved = [];
		const [ok, detail] = sameSwings(8, [every(() => {}), every(missWhole)]);
		return [ok && !moved.length, `${detail}; ${moved.length} not aimed at the touch`];
	});
	for (const aim of AIMS) row(`A10 ${aim}: a tap just inside each edge of the touch area swings, one just outside does not, and one too late does not`, () => {
		const room = open("?mode=live&seed=x", { [AIM_KEY]: aim }), pitch = room.pitch({ x: 0, y: 0 });
		const swings = (x, y, ms = 0) => { room.again(); return !!room.tap({ x: x * IN, y: y * IN }, pressAt(pitch, ms)); };
		const edges = (by) => [swings(EDGE.x + by, 30), swings(-EDGE.x - by, 30), swings(0, EDGE.top + by), swings(0, EDGE.bottom - by)];
		// 90 ms after the ball is Tin League's last contact.
		return same([edges(-.1), edges(.1), swings(0, 30, 89), swings(0, 30, 91)], [Array(4).fill(true), Array(4).fill(false), true, false]);
	});
	row("A14 Standard, Automatic, on the ball and on time: each hit he picks leaves at its own launch, on a tap and on a hold", () => {
		const room = open("?mode=live&seed=x");
		aimAtTheBall(room);
		room.pitch({ x: 0, y: 0 });
		const seen = CONTROLS.flatMap((controls) => HITS.map((hit) => {
			pickHit(room, controls, hit);
			room.again();
			const { contact } = controls === "hold" ? holdOff(room, "normal") : tapOff(room, FAR);
			return [controls, hit, contact.launch_deg];
		}));
		return [seen.every(([, hit, launch]) => Math.abs(launch - LAUNCH[hit]) < 1e-6), seen.map(([controls, hit, launch]) => `${controls} ${hit} ${launch.toFixed(3)}`).join(", ")];
	});
	row("A22 New, Automatic, no miss of the page's: the bat is sent the pick's whole way off the ball at any contact rating, and the aim shown is on the ball", () => {
		const wrong = [], seen = [];
		for (const contact of [20, 99]) for (const controls of CONTROLS) {
			const room = open("?mode=live&seed=x", { [HITTING_KEY]: "new" });
			putAtPlate(room, contact);
			aimAtTheBall(room);
			const { crossing } = room.pitch({ x: 0, y: 0 });
			for (const hit of HITS) {
				pickHit(room, controls, hit);
				const { contact: { geometry }, point, aimIn } = swingBy(room, controls), upIn = (geometry.aim.y - crossing.y) / IN;
				seen.push(upIn.toFixed(3));
				if (!near(geometry.aim.x, crossing.x) || Math.abs(upIn - NEW_PICKS[hit].aimUpIn) > 1e-9 || !samePlace(point, crossing) || aimIn !== 0) wrong.push(`${controls}, contact ${contact}, ${hit}: ${upIn.toFixed(3)} in up, ${aimIn.toFixed(3)} in shown`);
			}
		}
		return [seen.length === 12 && !wrong.length, `in up: ${seen.join(" ")}${wrong.length ? `; ${wrong[0]}` : ""}`];
	});
	for (const hitting of HITTINGS) row(`T4 ${hitting}: a swing's point is the touch or the page's aim, and its aim that point with ${hitting === "new" ? "the pick's whole move" : "no move"}, before any forgiveness`, () => {
		const wrong = [];
		let count = 0;
		for (const [controls, aim] of [["tap", "auto"], ["tap", "tap"], ["hold", "auto"], ["hold", "tap"]]) everyPick(folder, hitting, controls, (room, pitch, swing, hit) => {
			const made = swingBy(room, controls, swing, { ...NEARBY, ms: OFF_TIME }), pageAimed = controls === "hold" || aim === "auto";
			const point = pageAimed ? autoAimAt(room, hitting, swing, OFF_TIME) : spotOff(pitch, NEARBY), up = hitting === "new" ? aimUpM(hit) : 0;
			count += 1;
			if (made.pageAimed !== pageAimed || !samePlace(made.point, point) || !samePlace(made.aim, { ...point, y: point.y + up }) || Math.abs(made.aimIn - inchesOff(room, point)) > 1e-9)
				wrong.push(`${controls}, ${aim}, ${swing}, ${hit}: aim ${((made.aim.y - point.y) / IN).toFixed(3)} in over the point, want ${(up / IN).toFixed(3)}`);
		}, { aim, pitches: FIVE_PITCHES.slice(0, 1) });
		return [count === 36 && !wrong.length, `${count} swings, ${wrong.length} wrong${wrong.length ? `; ${wrong[0]}` : ""}`];
	});
	for (const aim of AIMS) row(`T5 ${aim}: the picked hit's own time shift reaches the judge on a tap`, () => {
		const seen = new Set();
		everyPick(folder, "new", "tap", (room, pitch, swing, hit) => {
			const judged = watchJudge(room);
			swingBy(room, "tap");
			seen.add(`${hit} ${judged[0][4].meetMs}`);
		}, { aim, pitches: FIVE_PITCHES.slice(0, 1) });
		return same([...seen].sort(), HITS.map((hit) => `${hit} ${NEW_PICKS[hit].meetMs}`).sort());
	});

	row("T1 the share of its miss an aim of the page's counts under Standard, at a tap's own 1, .64, .33 and .11, and all of it when the number is 1", () => {
		const room = open("?mode=live"), share = room.look("autoAimShare"), at = () => [1, .64, .33, .11].map((tap) => Number(share(tap).toFixed(9)));
		const seen = [at()];
		room.look("AUTO_AIM").restCounts = 1;
		return same([...seen, at()], [[1, .694, .4305, .2435], [1, 1, 1, 1]]);   // worked out by hand: .64 + .15 x .36, and so on
	});
	// The share of the miss the judge is given on a real press.
	const sharePressed = (room, controls, aim, off) => {
		room.between(() => room.choose("aim", aim));
		setControls(room, controls);
		const judged = watchJudge(room);
		swingBy(room, controls, "normal", off);
		return judged[0][3].tap;
	};
	const shares = (list) => list.map((share) => share.toFixed(4)).join(" ");
	row("T2 the share an on-time press hands the judge, in both modes: under Standard the page's on a hold under each Aim and on an Automatic tap, his own on a tap he aims; under New nothing, for every one is in the sweet spot", () => {
		const seen = MODES.flatMap((mode) => HITTINGS.map((hitting) => {
			const room = open(`?mode=${mode}&seed=x`, { [HITTING_KEY]: hitting });
			putAtPlate(room, 50);
			room.pitch({ x: 0, y: 0 });
			return `${mode} ${hitting} ${shares(PRESSES.map(([controls, aim]) => sharePressed(room, controls, aim)))}`;
		}));
		// A contact rating of 50 counts a third of a tap's miss: 1/3 + .15 x 2/3 is .4333. New has one oval for the page's aim and his: on time the page's
		// is on the ball, and his is near it.
		const WANT = { standard: "0.4333 0.4333 0.4333 0.3333", new: "0.0000 0.0000 0.0000 0.0000" };
		return eachSame(seen, MODES.flatMap((mode) => HITTINGS.map((hitting) => `${mode} ${hitting} ${WANT[hitting]}`)));
	});
	for (const mode of MODES) for (const hitting of HITTINGS) row(`A21 ${mode}, ${hitting}: at contact ratings ${RATINGS.join(", ")} ${hitting === "new" ? "past the sweet spot the page's aim counts what a Normal tap he aims at the same spot does, in the derby too, where his own tap is a Power one" : `the page's aim counts ${AUTO_AIM_REST} of what a tap is forgiven and the tap's own share, always more than a tap he aims`}`, () => {
		const seen = RATINGS.map((contact) => {
			const room = open(`?mode=${mode}&seed=x`, { [HITTING_KEY]: hitting });
			putAtPlate(room, contact);
			room.pitch({ x: 0, y: 0 });
			// Every aim is off the sweet spot, where New counts a part of its miss: of his, for the swing it is too, Normal here and Power in the derby.
			pageAimsOff(room, PAST_SPOT);
			const got = PRESSES.map(([controls, aim]) => sharePressed(room, controls, aim, PAST_SPOT)), { pitch } = room.game;
			const newShare = (typeShare) => newTapShare(room, pitch, spotOff(pitch, PAST_SPOT), typeShare);
			const [his, page] = hitting === "new" ? [newShare(LEVEL_SHARE[mode === "derby" ? "power" : "normal"]), newShare(1)] : [tapCounts(room), autoAimCounts(room)];
			return { got, want: [page, page, page, his] };
		});
		return [seen.every(({ got, want }) => got.every((share, i) => near(share, want[i])) && (hitting === "new" ? got[3] > 0 : got[2] > got[3])) && new Set(seen.map(({ want }) => want[3])).size === RATINGS.length,
			seen.map(({ got, want }, i) => `${RATINGS[i]}: ${shares(got)}, want ${shares(want)}`).join("; ")];
	});
	row("T8 ?tap= moves both shares, and at 1 they are equal", () => {
		const seen = ["", "&tap=.5", "&tap=1"].map((asked) => {
			const room = open(`?mode=live&seed=x${asked}`);
			putAtPlate(room, 80);
			room.pitch({ x: 0, y: 0 });
			return PRESSES.map(([controls, aim]) => Number(sharePressed(room, controls, aim).toFixed(9)));
		});
		return [seen[0][3] < .5 && same(seen.slice(1), [[.575, .575, .575, .5], [1, 1, 1, 1]])[0], seen.map((list) => shares(list)).join("; ")];
	});
	// The reach is an oval around his spot, 6 in along the bat at contact rating 50 and 9 in at 99, .58 of that across it, and on a pitch down the middle the
	// bat leans 32.2 degrees, its barrel down. Work the Count's spot stays in the middle and the pitch moves: the lean is then up to 5 degrees off that, less
	// than these spots leave room for. A pitch's own `y` grows downward, and it crosses within .02 in of where it is sent.
	const REACH_ASPECT = .58, LEAN = -32.2 * Math.PI / 180;
	const REACH_SPOTS = [["along the bat", LEAN, 1, .95, 1.05], ["across the bat", LEAN + Math.PI / 2, REACH_ASPECT, .92, 1.08], ["straight outside", 0, 1, 2 / 3, 4 / 3]];
	for (const mode of [...MODES, "slow"]) row(`R2 New, ${mode}, a spot he aims, on time: just inside his reach may touch the ball, just outside may not, along the bat and across it, each way, at contact 50 and 99`, () => {
		const seen = [], want = [];
		for (const contact of [50, 99]) {
			const room = open(`?mode=${mode}&seed=x`, { [HITTING_KEY]: "new", [AIM_KEY]: "tap" });
			putAtPlate(room, contact);
			askOnly(room);
			if (mode !== "slow") room.pitch({ x: 0, y: 0 });
			for (const [way, angle, size, inside, outside] of REACH_SPOTS) for (const side of [1, -1]) for (const [part, may] of [[inside, true], [outside, false]]) {
				const far = side * part * size * reachIn(contact), off = { dx: far * Math.cos(angle), dy: far * Math.sin(angle) };
				room.again();
				// At .9 of the arm's best he is about on time.
				const made = mode !== "slow" ? tapOff(room, { ...off, ms: 0 }) : countSwing(room, { timing: "middle", swing: "normal" },
					{ x: -off.dx * IN / ZONE.half_width, y: off.dy * IN * 2 / (ZONE.top - ZONE.bottom), ...fastball(room, .9) }).swing;
				const who = `contact ${contact}, ${far.toFixed(2)} in ${way}`;
				seen.push(`${who}: ${Math.abs(made.aimIn - Math.abs(far)) < .03 ? "there" : `${made.aimIn.toFixed(2)} in off`}, ${Math.abs(made.timingMs) < 30 ? "in time" : `${made.timingMs} ms off`}, may touch ${made.contact.allowContact}`);
				want.push(`${who}: there, in time, may touch ${may}`);
			}
		}
		return eachSame(seen, want);
	});
	for (const mode of MODES) row(`A26 New, ${mode}, a tap he aims on the ball: the cutoff is 90 ms on a pitch down the middle and 63 at the plate's edge, early and late, at timing rating 99, whose edge in time comes later`, () => {
		const room = open(`?mode=${mode}&seed=x`, { [HITTING_KEY]: "new", [AIM_KEY]: "tap" }), seen = [], want = [];
		seat(room, { contact: 50, timing: 99, power: 50, speed: 50, aggressive: 50 });
		askOnly(room);
		// No tap swings 91 ms late (A10), so past the middle's cutoff there is only early.
		for (const [x, list] of [[0, [[-85, true], [-95, false], [85, true]]], [1, [[-58, true], [-68, false], [58, true], [68, false]]]]) {
			room.pitch({ x, y: 0 });
			for (const [ms, may] of list) {
				room.again();
				seen.push(`pitch at ${x}, ${ms} ms: may touch ${tapOff(room, { dx: 0, dy: 0, ms })?.contact.allowContact}`);
				want.push(`pitch at ${x}, ${ms} ms: may touch ${may}`);
			}
			room.again();
			room.finish();
		}
		return eachSame(seen, want);
	});
}

// The review, and Work the Count.
function reviewRows(row, folder) {
	for (const [from, to] of CHANGES) row(`A11 ${from} to ${to} in the review of a swing: that swing keeps its result, mark and words, and the next tap follows the change`, () => {
		const room = openPage(folder, "?mode=live&seed=x", phone({ [AIM_KEY]: from })), { game, look } = room;
		// The tag skips a swing it already shows, so it is cleared before it is painted again.
		const painted = () => { look("reviewTags").paint(null); look("updateUI")(); return JSON.stringify([game.swing, game.result, tagNow(room)]); };
		const swingFar = () => { room.pitch({ x: 0, y: 0 }); return tapOff(room, { ...FAR, ms: OFF_TIME }); };
		swingFar();
		const point = from === "auto" ? autoAimAt(room, "standard", "normal", OFF_TIME) : null, inches = point ? inchesOff(room, point) : Math.hypot(FAR.dx, FAR.dy);
		room.finish();
		const before = painted(), words = tagNow(room);
		setAim(room, to);
		const after = painted();
		look("nextAtBat")(true);
		const next = swingFar().pageAimed;
		return [after === before && next === (to === "auto") && same(words, tagWords(from === "auto" ? "Auto aim" : "Tap", inches))[0],
			`"${words.join('", "')}" before, "${tagNow(room).join('", "')}" at the end, ${after === before ? "the same" : "changed"} after the change; the next tap is aimed by ${next ? "the page" : "him"}`];
	});
	for (const mode of MODES) for (const hitting of HITTINGS) row(`A16 ${mode}, ${hitting}: the review of a hold and of an Automatic tap far from the ball has the page's aim, with nothing at the finger; that of a tap he aims has the finger's spot`, () => {
		const seen = PRESSES.map(([controls, aim]) => {
			const room = openPage(folder, `?mode=${mode}&seed=x`, phone({ [HITTING_KEY]: hitting, [AIM_KEY]: aim, [CONTROLS_KEY]: controls })), pageAims = controls === "hold" || aim === "auto";
			// Under New a Ground ball moves the bat off the aim, and the review still has the aim. The derby picks for him.
			if (mode === "live" && (pageAims || hitting === "new")) room.pick(controls === "hold" ? { hit: "ground" } : { swing: "normal", hit: "ground" });
			const finger = spotOff(room.pitch({ x: 0, y: 0 }), FAR), { point } = controls === "hold" ? holdOff(room, "normal", OFF_TIME) : tapOff(room, { ...FAR, ms: OFF_TIME });
			const want = pageAims ? autoAimAt(room, hitting, mode === "derby" && controls === "tap" ? "power" : "normal", OFF_TIME) : finger, words = tagWords(pageAims ? "Auto aim" : "Tap", inchesOff(room, want));
			room.finish();
			const told = (at, tag) => `dot ${inchesOff(room, at).toFixed(1)} in off, "${tag.join(" / ")}"`;
			return { ok: samePlace(point, want) && samePlace(point, finger) === !pageAims && same(tagNow(room), words)[0], seen: told(point, tagNow(room)), want: told(want, words) };
		});
		return [seen.every(({ ok }) => ok), seen.map(({ seen: got, want }) => `${got}, want ${want}`).join("; ")];
	});
	row("A23 a swing off the ball says so, whoever aimed it: \"off target\" under Standard, and New's and the derby's own words", () => {
		const seen = MODES.flatMap((mode) => HITTINGS.flatMap((hitting) => PRESSES.map(([controls, aim]) => {
			const room = openPage(folder, `?mode=${mode}&seed=x`, phone({ [HITTING_KEY]: hitting, [AIM_KEY]: aim, [CONTROLS_KEY]: controls }));
			putAtPlate(room, 20);   // much of his miss counts, on a tap and on a hold
			pageAimsOff(room, WIDE);
			room.pitch({ x: 0, y: 0 });
			if (controls === "hold") holdOff(room, "normal"); else tapOff(room, WIDE);
			return `${mode} ${hitting} ${controls} ${aim}: ${room.finish().text}`;
		})));
		const words = { live: { standard: "Swinging strike — off target", new: "Swinging strike" }, derby: { standard: "Swung through it", new: "Swung through it" } };
		return eachSame(seen, MODES.flatMap((mode) => HITTINGS.flatMap((hitting) => PRESSES.map(([controls, aim]) => `${mode} ${hitting} ${controls} ${aim}: ${words[mode][hitting]}`))));
	});
	// The derby's records and rounds never ask who aimed.
	for (const hitting of HITTINGS) for (const aim of AIMS) row(`A24 the derby, ${hitting}, ${aim}: a round played to its end counts once, in his records and among his rounds, and is there after the next load`, () => {
		const room = openPage(folder, "?mode=derby&seed=x", phone({ [HITTING_KEY]: hitting, [AIM_KEY]: aim })), said = [];
		pageAimsOff(room, HOMER_TAPS[hitting]);   // the page and he aim alike, so the round is the same story under each Aim
		const homers = () => said.map((text) => Number(text.match(/^Gone! (\d+) feet$/)?.[1])).filter(Boolean);
		// He swings for a homer until he has one, and after that far too late, until the tenth out.
		for (let i = 0; i < 30 && said.length - homers().length < 10; i++) {
			room.pitch();
			tapOff(room, homers().length ? LATE : HOMER_TAPS[hitting]);
			said.push(room.finish().text);
		}
		const [feet = 0] = homers(), round = { feet, homers: 1, longest: feet, best: 1 }, read = (key) => JSON.parse(room.storage.texts[key] ?? "null");
		const parts = ({ feet, homers, longest, best }) => ({ feet, homers, longest, best });
		const records = read("count-derby"), rounds = read("count-derby-rounds")?.rounds ?? [];
		const next = openPage(folder, "?mode=derby&seed=x", room.storage).look("derbyMode").strip("")[2];
		const [ok, detail] = same([records && { rounds: records.rounds, ...parts(records) }, rounds.map(parts), next], [{ rounds: 1, ...round }, [round], `${feet.toLocaleString("en-US")} feet`]);
		return [ok && feet > 0, `${said.length} swings, a homer of ${feet} feet${feet ? "" : ", so the round shows nothing"}${detail && `; records, rounds and the next load's record: ${detail}`}`];
	});
	for (const hitting of HITTINGS) row(`A18 ${hitting}, Work the Count: a swing goes at the middle of the marked cells and is the same under each Aim, with nothing on it of who aimed`, () => {
		const wrong = [], check = (made, spots) => {
			const middle = (axis) => spots.reduce((sum, spot) => sum + spot[axis], 0) / spots.length;
			if (!made || Math.abs(made.point.x - middle("x")) > 1e-9 || Math.abs(made.point.y - middle("y")) > 1e-9 || "pageAimed" in made || "aim" in made) wrong.push(JSON.stringify(made?.point));
		};
		const [ok, detail] = sameSwings(27, AIMS.map((aim) => allCounts(folder, hitting, aim, check)));
		return [ok && !wrong.length, `${detail}; ${wrong.length} off the marked cells${wrong.length ? `, first ${wrong[0]}` : ""}`];
	});
}

// The page beside the one from before the setting.
function beforeRows(row, folder, before) {
	const sha = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
	const kept = new Map([...readText(join(before, "hashes.txt")).matchAll(/^([0-9a-f]{64}) [ *](?:\.\/)?(.+)$/gm)].map(([, hash, file]) => [file, hash]));
	let trusted = true;
	const trustRow = (name, body) => row(name, () => {
		let ok = false;
		try {
			const [passed, detail] = body();
			ok = passed;
			return [passed, detail];
		} finally {
			trusted &&= ok;
		}
	});
	trustRow("T9 the bat's geometry beside this file is the older copy's, which every page here is judged by", () => {
		const here = readdirSync(join(import.meta.dirname, "geom")).map((name) => `geom/${name}`).sort(), then = [...kept.keys()].filter((file) => file.startsWith("geom/")).sort();
		const moved = here.filter((file) => sha(join(import.meta.dirname, file)) !== kept.get(file));
		return [then.length > 0 && !moved.length && here.length === then.length, `${here.length} files, ${then.length} in the older copy${moved.length ? `, changed: ${moved.join(", ")}` : ""}`];
	});
	trustRow("T12 the older copy opens and swings, and its files are the ones its hashes were made of", () => {
		const room = openPage(before, "?mode=live&seed=x"), changed = [...kept].filter(([file, hash]) => sha(join(before, file)) !== hash);
		room.pitch({ x: 0, y: 0 });
		const { contact } = tapOff(room, FAR);
		return [kept.size > 100 && !changed.length && !!contact, `${kept.size} files, ${changed.length} changed; a ${contact.kind}`];
	});
	// No comparison is made with a copy that failed either row above.
	const beside = (name, body) => row(name, () => trusted ? body() : [false, "not compared: T9 or T12 failed"]);

	const contactAndPoint = ({ contact, point, aimIn }) => ({ contact, point, aimIn });
	// Standard only here and in A18 below: New's taps and marked cells changed on purpose with the sweet spot, and K1 to K4 of sweet-spot-check.mjs hold them.
	beside("A8 standard, Where I tap: contact, point and distance of every swing and hit are those from before", () =>
		sameSwings(200, [before, folder].map((where) => allTaps(where, "standard", "tap", contactAndPoint))));
	// A hold's point was then what `aim` is now: the page's aim with the hit's move in it.
	const contactAndAim = ({ contact, point, aim = point }) => ({ contact, aim });
	// Under Standard it is that one again with the timing rule and AUTO_AIM taken out. New's holds have also been judged by the oval of his taps since
	// 2026-12-24, which that copy never did: C10 in hitting-check.mjs holds them.
	const asThen = (room) => { missWhole(room); room.look("AUTO_AIM").restCounts = 1; };
	for (const hitting of HITTINGS) beside(`A9 ${hitting}, a hold: the same under each Aim, and not the one from before${hitting === "standard" ? ", which it is again when the page has all of its miss at any timing and all of it counts" : ""}`, () => {
		const then = allHolds(before, hitting, "auto", contactAndAim), [auto, tap] = AIMS.map((aim) => allHolds(folder, hitting, aim, contactAndAim));
		const [alike, a] = sameSwings(80, [auto, tap]), [back, b] = hitting === "standard" ? sameSwings(80, [then, allHolds(folder, hitting, "auto", contactAndAim, asThen)]) : [true, "not compared"], moved = auto.filter(({ text }, i) => text !== then[i].text).length;
		return [alike && back && moved > 0, `each Aim: ${a}; ${moved} not as before; with all of the miss: ${b}`];
	});
	beside("A18 standard, Work the Count with cells marked: under each Aim every swing is the one from before", () =>
		sameSwings(27, [allCounts(before, "standard", "auto"), ...AIMS.map((aim) => allCounts(folder, "standard", aim))]));
}

function checkAll(folder, before) {
	const { row, failures, passed } = checker();
	settingRows(row, folder);
	keptChoiceRows(row, folder);
	aimRows(row, folder);
	reviewRows(row, folder);
	if (before) beforeRows(row, folder, before);
	else console.log("NOT RUN: A8, A9 and A18 beside the page from before the setting, with T9 and T12: no older copy was given. T3, A7 and A25 here, and C8 to C10a in hitting-check.mjs, hold every swing to values worked out in swing-by-hand.mjs, not to what the older page gave.");
	console.log(failures.length ? `AIM: FAIL ${failures.length}` : `AIM: PASS ${passed()}`);
	return failures.length === 0;
}

const [folder = import.meta.dirname, before] = process.argv.slice(2);
process.exitCode = checkAll(folder, before) ? 0 : 1;

// node play-motion-check.mjs [page]: what is seen of the full game's plays from above: what each man does (page/blocks/play-acts.js,
// play-tell.js, play-poses.js), where he stands on the picture (play-places.js), which part of the park is in view (play-follow.js) and whose
// name shows (play-labels.js). No browser: the projection is this file's own. The rows of C5 are run on one play of each kind for each side at
// bat, every 5 ms; the others on every scripted play of the seven days, or on every one that moves differently. Except for the comparison with 0.93, each row is also run on a wrong
// version of the code, which it must refuse; it says what it caught. Expected times and places are by hand. The first word of a row is its
// case's id.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { scriptedPlays } from "./full-game-walk.mjs";
import { argPage, checker, loadPage } from "./tl-blocks.mjs";
import { brokenBlock, codeOf } from "./wrong-versions.mjs";
import { atStake, ballBox, batsLeft, batSign, covered, cutOf, figure, gap, hadLately, hasIt, hitBalls, KNOWN, lookedFrom, meets, moving, NAMED, whoIs } from "./play-stake.mjs";

const PAGE = argPage(), { row, passed, failures } = checker();
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "leaderboard-rivals", "lineup", "game-rules", "game-endings", "game-days", "game-script", "motion",
	"play-hands", "play-timeline", "play-moment", "play-acts", "play-tell", "play-poses", "play-places", "play-follow", "play-names", "play-labels"];
const page = loadPage(BLOCKS, PAGE);
const { min, max, abs, hypot, atan2, PI } = Math, most = (list) => max(...list), sum = (list) => list.reduce((a, b) => a + b, 0), text = JSON.stringify;
const FT = 3.28084, MPH = 2236.94;

// The projection of the camera of the plays: EYE [0, 58, 62], LOOK [0, 0, -42], FOV 60, a picture of 3000 x 3000, the plate's depth.
const EYE = [0, 58, 62], LOOK = [0, 0, -42], FOV = 60, PICTURE = 3000, DEPTH = 17 * .0254;
const sub = (a, b) => a.map((v, i) => v - b[i]), unit = (a) => { const d = hypot(...a); return a.map((v) => v / d); };
const ahead = unit(sub(LOOK, EYE)), upward = [0, -ahead[2], ahead[1]], LENS = 1 / Math.tan(FOV * PI / 360);
const image = ([x, y], h = 0) => {
	const q = sub([x, h, DEPTH - y], EYE), z = q[1] * ahead[1] + q[2] * ahead[2], v = q[1] * upward[1] + q[2] * upward[2];
	return [(q[0] / z * LENS + 1) / 2 * PICTURE, (1 - v / z * LENS) / 2 * PICTURE];
};
// Picture boxes, CSS px: the two phones of F12 first (411 x 741 and 360 x 640), then 390 x 844 and 412 x 807, 844 x 340 and a desktop.
const PHONE = [385, 395], SMALL = [334, 300], SIZES = [PHONE, SMALL, [387, 460], [480, 300], [706, 500]];
const measure = (words, px) => words.length * px * .56;
const at = ([x, y], degrees) => [x * Math.sin(degrees * PI / 180), x * Math.cos(degrees * PI / 180) + y];

// ---- The plays ----
const EMPTY = -1, HIM = 8, AWAY = 0, HOME_SIDE = 1, DAYS = [1, 2, 3, 4, 5, 6, 7];
const { all: ALL } = scriptedPlays(page, DAYS), called =({ day, before, words, runs, side }) => `day ${day} ${side ? "bottom" : "top"} ${before.inning}, ${before.outs} out, ${text(before.bases)}: ${words}, ${runs} in`;
const men = (entry) => entry.before.bases.filter((slot) => slot !== EMPTY).length;
// One of each kind for each side at bat: the one with the most men on base, then the most runs.
const eachKind = [...ALL.reduce((kinds, entry) => {
	const key = `${entry.play.kind} ${entry.side}`, best = kinds.get(key);
	if (!best || men(entry) - men(best) > 0 || men(entry) === men(best) && entry.runs > best.runs) kinds.set(key, entry);
	return kinds;
}, new Map()).values()];
// With men on, both grounders can end at second or third. Keep a routine throw to first in the timing checks.
eachKind.push(ALL.find((entry) => entry.play.kind === "ground out" && entry.play.fielder === "SS" && !men(entry)));
const KINDS = 13;
// The timeline of `entry` as the blocks of `world` make it, once.
const made = new WeakMap();
function timeline(world, entry) {
	if (!made.has(world)) made.set(world, new Map());
	const own = made.get(world);
	if (!own.has(entry)) own.set(entry, world.PlayTimeline.make(entry, world.TL.PlayCount.COUNT_PARK));
	return own.get(entry);
}
const MOVES = moving(ALL, (entry) => timeline(page, entry));
const broken = ([what, id, edits]) => ({ what, world: brokenBlock(BLOCKS, PAGE, id, edits) });

// One row over `entries`. `look(world, entry, say, note)` says what is wrong with a play; `note(name, value)` keeps what was measured. The page's
// own blocks have nothing wrong; the wrong version `mutant`, [name, block id, edits], has, on the first play that shows it, `first` tried first.
// `known`: what may be wrong, a reason (the second word to `say`) with the number of plays it may be said of; no wrong version is caught by one.
function held(name, entries, look, mutant, { first = null, known = new Map() } = {}) {
	row(name, () => {
		const wrong = [], noted = new Map(), plays = new Map();
		const seen = (world, entry, say, note) => {
			try {
				look(world, entry, say, note);
			} catch (error) {
				say(`threw ${error.message}`);
			}
		};
		for (const entry of entries) seen(page, entry, (what, reason) => {
			wrong.push([`${called(entry)}: ${what}`, reason]);
			plays.set(reason, (plays.get(reason) ?? 0) + 1);
		}, (key, value) => {
			const [a, b] = noted.get(key) ?? [value, value];
			noted.set(key, [min(a, value), max(b, value)]);
		});
		const over = wrong.filter(([, reason]) => !(plays.get(reason) <= known.get(reason))).map(([what]) => what);
		const { what, world } = broken(mutant), caught = [];
		for (const entry of first ? [...entries].sort((a, b) => (b.play.kind === first) - (a.play.kind === first)) : entries) {
			seen(world, entry, (said, reason) => known.has(reason) || caught.push(said), () => {});
			if (caught.length) break;
		}
		const says = [...noted].map(([key, [a, b]]) => `${key} ${a === b ? +a.toFixed(3) : `${+a.toFixed(3)} to ${+b.toFixed(3)}`}`).join(", ");
		const excused = [...known.keys()].map((reason) => `${reason}: ${plays.get(reason) ?? 0} of ${known.get(reason)}`).join("; ");
		return [entries.length > 0 && !over.length && caught.length > 0, [`${entries.length} plays, ${over.length} wrong${over.length ? `: ${over.slice(0, 4).join("; ")}` : ""}`, says, excused && `KNOWN ${excused}`,
			caught.length ? `caught "${what}": ${caught[0]}` : `MISSED "${what}"`].filter(Boolean).join(" | ")];
	});
}

// ---- A play as a list of moments ----
const DT = 5, JOINTS = ["hip", "chest", "feet", "hands"], GLOVE = ["scoop", "reach", "up"];
// The men of `play` at `t` in a box of `size`, placed on the picture: { told, lens, view }.
function picture(world, entry, play, t, [width, height]) {
	const told = world.Tell.men({ play, t, batting: entry.side }), view = world.Follow.cropAt(play, t, image, width, height), lens = world.PlayPlaces.lensOf(view, image);
	world.PlayPlaces.put(told, lens);
	return { told, lens, view };
}
const samples = new WeakMap();
function sampled(world, entry) {
	if (!samples.has(world)) samples.set(world, new Map());
	const own = samples.get(world);
	if (own.has(entry)) return own.get(entry);
	const play = timeline(world, entry), all = [], C = play.contact;
	for (let t = 0; t <= play.dur; t += DT) {
		const { told, lens } = picture(world, entry, play, t, PHONE), now = {};
		for (const man of told.list) {
			const joints = world.PlayPoses.posed(man), meter = lens.meter(man.p), [i, j] = man.face, d = hypot(i, j) || 1, [s, c] = [i / d, j / d], m = world.PlayHands.sign(world.PlayHands.left(man));   // his own frame is mirrored when he is left-handed
			now[man.id] = { p: man.p, pose: man.pose, u: man.u, ball: man.ball, face: atan2(i, j), steps: man.steps,
				joints: JOINTS.flatMap((n) => typeof joints[n][0] === "number" ? [joints[n]] : joints[n]),
				feet: joints.feet.map(([x, y]) => [man.p[0] + (m * x * c + y * s) * man.size / meter, man.p[1] + (-m * x * s + y * c) * man.size / meter]) };
		}
		all.push({ t: t - C, men: now });
	}
	const moment = (ms) => all[min(all.length - 1, max(0, Math.round((ms + C) / DT)))], ids = [...new Set(all.flatMap((one) => Object.keys(one.men)))];
	// Speed over a tenth of a second.
	const speed = (id, ms) => { const a = moment(ms - 50).men[id], b = moment(ms + 50).men[id]; return a && b ? gap(a.p, b.p) / max(1, moment(ms + 50).t - moment(ms - 50).t) * 1000 : 0; };
	const from = (id, test, start = -C) => all.find((m) => m.t >= start && m.men[id] && test(m.men[id], m.t))?.t ?? null;
	// When he first comes to within 2 m of a base and is nearest to it.
	const touches = (id, base) => {
		const near = all.filter((m) => m.t > 0 && m.men[id]).map((m) => [gap(m.men[id].p, world.PlayTimeline.BASES[base]), m.t]), first = near.findIndex(([d], i) => d < 2 && d <= (near[i + 1]?.[0] ?? Infinity));
		return first < 0 ? null : near[first][1];
	};
	const legs = play.ball.map((leg) => ({ ...leg, t0: leg.t0 - C, t1: leg.t1 - C }));
	const out = { world, entry, kind: entry.play.kind, play, all, at: moment, ids, speed, from, touches, legs, throws: legs.filter((leg) => leg.kind === "throw"), bats: `r${entry.slot}`,
		hit: legs.some((leg) => leg.t0 >= 0 && ["fly", "ground"].includes(leg.kind)) };
	own.set(entry, out);
	return out;
}
// A row of C5: `look(s, say, note)` on a sampled play.
const timed = (name, look, mutant, how) => held(name, eachKind, (world, entry, say, note) => look(sampled(world, entry), say, note), mutant, how);
const within = (say, note) => (what, value, low, high) => {
	if (value === null) return say(`${what} never`);
	note(what, value);
	if (value < low || value > high) say(`${what} ${value.toFixed(2)}, not ${low} to ${high}`);
};
const sec = (ms) => ms === null ? null : ms / 1000;

row("C5 one play of each kind for each side at bat", () => [new Set(eachKind.map((e) => e.play.kind)).size === KINDS && eachKind.length >= KINDS, `${eachKind.length} plays of ${KINDS} kinds, out of ${ALL.length}; ${MOVES.length} move differently`]);

// ---- 1: one clock ----
timed("C5 nobody runs faster than 30 ft/s", (s, say, note) => {
	const top = most(s.ids.map((id) => most(s.all.map(({ t }) => s.speed(id, t))) * FT));
	within(say, note)("fastest ft/s", top, 0, 30);
}, ["a runner of 10 m/s", "play-timeline", [["RUN = 8.7", "RUN = 10"]]]);
// Who runs as hard as he can: nobody is forced late or early by the script on these, and they are no trot or walk.
const HARD = ["ground out", "double play", "fielder's choice", "error", "single", "double", "triple", "pop out", "fly out", "sacrifice fly"];
timed("C5 runners' times, s: home to first", (s, say, note) => {
	const soonest = batsLeft(s.entry.side, s.entry.slot) ? 4 : 4.1;   // a left-handed batter starts about 1.4 m nearer first
	if (HARD.includes(s.kind)) within(say, note)("batter to first", sec(s.touches(s.bats, 1)), soonest, 4.75);
}, ["a runner of 7.5 m/s", "play-timeline", [["RUN = 8.7", "RUN = 7.5"]]]);
timed("C5 runners' times, s: from a base to the next and from second home, on a hit", (s, say, note) => {
	if (!["single", "double", "triple"].includes(s.kind)) return;
	for (const r of s.play.runners) {
		const id = `r${r.slot}`;
		if (r.from === 1) within(say, note)("first to second", sec(s.touches(id, 2)), 2.9, 3.6);
		if (r.from === 2) within(say, note)("second to home", sec(s.touches(id, 4)), 6, 7.3);
	}
}, ["a runner of 7 m/s", "play-timeline", [["RUN = 8.7", "RUN = 7"]]], { first: "single" });
timed("C5 the ball's times: a grounder in ms a foot, what is in the air in s", (s, say, note) => {
	const first = s.legs.find((leg) => leg.t0 >= 0 && ["fly", "ground"].includes(leg.kind)), check = within(say, note);
	if (!first) return;
	if (first.kind === "ground") return check("grounder ms/ft", (first.t1 - first.t0) / (gap(first.from, first.to) * FT), 11, 14);
	const hangs = { "fly out": [4.6, 5.2], "sacrifice fly": [4.6, 5.2], "pop out": [4.4, 5], single: [2.2, 2.4], double: [3.6, 4.2], triple: [3.6, 4.2], homer: [4.1, 4.5] }[s.kind];
	check(`${s.kind} in the air`, (first.t1 - first.t0) / 1000, ...hangs);
}, ["a fly that hangs 3 s", "play-timeline", [["fly: [4900, 27]", "fly: [3000, 27]"]]], { first: "fly out" });
timed("C5 throws, mph", (s, say, note) => {
	for (const leg of s.throws) within(say, note)("mph", gap(leg.from, leg.to) / (leg.t1 - leg.t0) * MPH, 60, 92);
}, ["a throw that floats", "play-timeline", [["ft * (8.2 + .0115 * ft)", "ft * (12 + .0115 * ft)"]]], { first: "ground out" });

// ---- 2: no man before his cause ----
const caught = (s) => s.legs.filter((leg) => leg.taker && leg.kind !== "carry" && leg.kind !== "pitch");
const got = (s, leg) => s.legs.findLast((one) => one.taker === leg.sender && one.kind !== "carry" && one.t1 <= leg.t0 + 1)?.t1 ?? null;
const begins = (s, leg) => { let t = leg.t0; while (t > -s.play.contact && s.at(t - DT).men[leg.sender].pose === "throw") t -= DT; return t; };
timed("C5 no throw begins before the ball is in his hand", (s, say, note) => {
	for (const leg of s.throws) within(say, note)("s after he has it", sec(begins(s, leg) - got(s, leg)), 0, 99);
}, ["a wind-up of 2 s", "play-acts", [["WIND = 330", "WIND = 2000"], ["max(got.t1 + 60, leg.t0 - WIND)", "leg.t0 - WIND"]]], { first: "double play" });
timed("C5 from glove to release, s", (s, say, note) => {
	for (const leg of s.throws) within(say, note)("held s", sec(leg.t0 - got(s, leg)), .6, 1.21);
}, ["a fielder who holds it 2 s", "play-timeline", [["PLAIN = 1200", "PLAIN = 2000"]]], { first: "ground out" });
timed("C5 the glove is out as the ball comes, and stays 0.1 s", (s, say) => {
	for (const leg of caught(s)) for (const d of [-DT, 0, 100]) {
		const m = s.at(leg.t1 + d).men[leg.taker];
		if (!GLOVE.includes(m.pose) || m.u < .9) return say(`${leg.taker}: ${m.pose} ${m.u.toFixed(2)} ${d} ms from the catch`);
	}
}, ["a glove put away at once", "play-acts", [["KEEPS = 240", "KEEPS = 0"]]]);
// The catcher's pitch: caught in the crouch, and in his glove from then on.
timed("C5 a pitch the batter does not hit is taken in the crouch, and stays in the glove", (s, say, note) => {
	const pitch = s.legs.find((leg) => leg.kind === "pitch" && leg.taker);
	if (!pitch) return;
	for (let t = pitch.t1; t <= s.play.dur - s.play.contact; t += 20) {
		const m = s.at(t).men.C;
		if (m.pose === "reach") return say(`reaching at ${sec(t)}`);
		if (t <= pitch.t1 + 60 && m.pose !== "crouch") return say(`${m.pose} as it comes`);
		if (t >= pitch.t1 + 10 && !m.ball) return say(`no ball at ${sec(t)}`);
	}
	note("catches", 1);
}, ["a pitch caught as a throw is", "play-acts", [[`&& kind !== "carry" && kind !== "pitch");`, `&& kind !== "carry");`]]], { first: "strikeout" });
timed("C5 the stretch begins after the release and is full at most 0.12 s early", (s, say, note) => {
	for (const leg of s.throws) {
		const start = s.from(leg.taker, (m) => m.pose === "reach", leg.t1 - 1000), full = s.from(leg.taker, (m) => m.pose === "reach" && m.u > .99, leg.t1 - 1000);
		if (start === null || start < leg.t0) say(`${leg.taker} stretches ${start === null ? "never" : sec(leg.t0 - start)} before the release`);
		else if (full === null || full < leg.t1 - 120) say(`${leg.taker} is full ${full === null ? "never" : sec(leg.t1 - full)} early`);
		else note("s early", sec(leg.t1 - full));
	}
}, ["a glove that goes out before a short throw leaves the hand", "play-acts", [["max(leg.t0, leg.t1 - GLOVE[takes(leg.kind)])", "leg.t1 - GLOVE[takes(leg.kind)]"]]], { first: "double play" });

// ---- 3: nobody stands and watches ----
const moved = (s, who) => sum(s.all.filter(({ t }) => t > 0).map(({ t, men: now }) => gap(now[who].p, s.at(t - DT).men[who].p)));
timed("C5 on a ball in play whoever takes it, throws it or covers a base goes to it, and at least 7 of the 9 move", (s, say, note) => {
	if (!s.hit) return;
	const gone = Object.keys(s.play.fielders).filter((who) => moved(s, who) >= 1.5);
	note("men who move", gone.length);
	if (gone.length < 7) say(`only ${gone} move`);
	for (const [who, base] of Object.entries(s.play.covers)) if (!(gap(s.all.at(-1).men[who].p, s.world.PlayTimeline.BASES[base]) < 4 || moved(s, who) >= 1.5)) say(`${who} covers ${base} from where he stood`);
}, ["outfielders who stand", "play-timeline", [["const send = (who, from, points, how = {}) => men[who].go(from, points.map((p) => inside(p, park, MAN_SHORT)), { top: FIELD, ...how }).at(-1);",
	`const send = (who, from, points, how = {}) => ["LF", "CF", "RF"].includes(who) ? from : men[who].go(from, points.map((p) => inside(p, park, MAN_SHORT)), { top: FIELD, ...how }).at(-1);`]]], { first: "ground out" });
timed("C5 the catcher is up 0.6 s after the hit", (s, say) => {
	if (s.hit && s.all.some((m) => m.t > 600 && m.men.C.pose === "crouch")) say("still down");
}, ["a catcher who stays down", "play-acts", [["contact + 130", "contact + 3000"]]]);
timed("C5 a runner on base has a lead at the hit, 9 to 24 ft", (s, say, note) => {
	for (const r of s.play.runners) if (r.from) within(say, note)("lead ft", gap(s.at(0).men[`r${r.slot}`].p, s.world.PlayTimeline.BASES[r.from]) * FT, 9, 24);
}, ["no lead", "play-timeline", [["[0, 11, 14, 9].map(feet)", "[0, 1, 1, 1].map(feet)"], ["SHUFFLES = feet(9)", "SHUFFLES = feet(1)"]]]);
timed("C5 the batter swings through before he runs, 0.25 s; on ball four he does not swing", (s, say, note) => {
	if (s.kind === "walk") {
		if (s.all.some((m) => m.men[s.bats]?.pose === "bat" && m.men[s.bats].u > 0)) say("he swings at ball four");
		return;
	}
	const off = s.from(s.bats, (m) => m.pose !== "bat");
	within(say, note)("s before he runs", sec(off), .25, 9);
	if (s.at(250).men[s.bats].u < .9) say("no swing");
}, ["a swing on ball four", "play-acts", [[`play.entry.play.kind === "walk" ? 0 : ease`, "ease"]]], { first: "walk" });

// ---- 4: through the bases ----
const TROTS = ["walk", "homer"];
timed("C5 over a base he does not stop at at 14 ft/s or more, and past first at least 7 ft",(s, say, note) => {
	const { BASES } = s.world.PlayTimeline;
	for (const r of s.play.runners) {
		const id = `r${r.slot}`, through = r.to === 1 && gap(r.keys.at(-1).p, BASES[1]) > 1;
		for (let base = r.from + 1; base <= r.to && r.there !== null; base++) {
			if (base === r.to && !through) continue;
			const t = s.touches(id, base % 4 || 4);
			// A walk and a homer end while the men still go: a base one has not come to by then is not asked for.
			if (t === null) { if (base < r.to && !TROTS.includes(s.kind)) say(`${id} never at ${base}`); continue; }
			within(say, note)("ft/s over it", s.speed(id, t) * FT, 14, 30);
			if (through && base === 1) within(say, note)("ft past first", most(s.all.filter((m) => m.t >= t && m.t < t + 2500 && m.men[id]).map((m) => gap(m.men[id].p, BASES[1]) * FT)), 7, 60);
		}
	}
}, ["a runner who stops on first", "play-timeline", [["THROUGH = feet(21)", "THROUGH = feet(2)"]]], { first: "ground out" });
timed("C5 the slide: begins 10 to 14 ft from the base and lasts 0.4 to 0.75 s", (s, say, note) => {
	for (const r of s.play.runners) if (r.slide !== null) {
		const id = `r${r.slot}`, start = s.from(id, (m) => m.pose === "slide"), base = s.world.PlayTimeline.BASES[r.to];
		within(say, note)("ft from the base", gap(s.at(start).men[id].p, base) * FT, 10, 14);
		within(say, note)("s to the base", sec(s.touches(id, r.to) - start), .4, .75);
	}
}, ["a slide from 30 ft", "play-timeline", [["SLIDE = feet(12)", "SLIDE = feet(30)"]]], { first: "fielder's choice" });
// Feet that move against the body are stepping.
timed("C5 nobody glides in a standing pose", (s, say) => {
	for (const id of s.ids) {
		let run = 0;
		for (const { t, men: now } of s.all) {
			const m = now[id], old = s.at(t - 50).men[id];
			const glides = m && old && s.speed(id, t) > 1.5 && !["run", "slide", "pitch"].includes(m.pose) && gap(m.joints[2], old.joints[2]) + gap(m.joints[3], old.joints[3]) < .01;
			run = glides ? run + DT : 0;
			if (run === 60) return say(`${id} ${m.pose} at ${sec(t)}`);
		}
	}
}, ["feet that do not step", "play-poses", [["if (!(stride > .005) || !way || STANDS.includes(pose)) return P;", "return P;"]]], { first: "ground out" });

// ---- 5: no jumps ----
const jumps = (name, limit, what, test, mutant, how) => timed(name, (s, say, note) => {
	let worst = 0, whose = "";
	for (const id of s.ids) for (let i = 1; i < s.all.length; i++) {
		const a = s.all[i - 1].men[id], b = s.all[i].men[id], v = a && b ? test(a, b) : 0;
		if (v > worst) worst = v, whose = `${id} at ${sec(s.all[i].t)}`;
	}
	note(what, worst);
	if (worst > limit) say(`${whose} ${worst.toFixed(3)}`);
}, mutant, how);
jumps("C5 no pose jumps: hips, chest, hands, feet, at most .07 of his size in 5 ms", .07, "of his size", (a, b) => most(a.joints.map((q, i) => gap(q, b.joints[i]))),
	["a pose taken at once", "play-acts", [["k = before ? ease((t - it.t0) / rise) : 1", "k = 1"]]]);
jumps("C5 nobody spins: at most 4 degrees in 5 ms", 4, "degrees", (a, b) => { const d = abs(a.face - b.face) % (2 * PI); return min(d, 2 * PI - d) * 180 / PI; },
	["a head that turns at once", "play-acts", [["angle += rate * TICK / 1000", "angle = to"]]]);
jumps("C5 nobody leaps on the field: at most .06 m in 5 ms", .06, "m", (a, b) => gap(a.p, b.p),
	["a runner of 13 m/s", "play-timeline", [["RUN = 8.7", "RUN = 13"]]]);
timed("C5 legs turn at most 5 steps a second", (s, say, note) => {
	for (const id of s.ids) {
		const runs = s.all.filter((m) => m.men[id]?.pose === "run" && s.at(m.t + 100).men[id]?.pose === "run" && s.speed(id, m.t) > 5);
		if (runs.length) within(say, note)("steps a second", most(runs.map((m) => (s.at(m.t + 100).men[id].steps - m.men[id].steps) * 10)), 0, 5);
	}
}, ["short steps", "play-acts", [["=> .5 + .175 * v", "=> .5 + .05 * v"]]]);
timed("C5 the foot on the ground slides less than half as fast as he runs", (s, say, note) => {
	for (const id of s.ids) {
		const list = [];
		for (const { t, men: now } of s.all) {
			const a = now[id], b = s.at(t + 20).men[id], v = s.speed(id, t);
			if (a?.pose === "run" && b?.pose === "run" && v > 4 && s.at(t + 20).t === t + 20) list.push(min(...a.feet.map((f, i) => gap(f, b.feet[i]))) / .02 / v);
		}
		if (list.length > 20) within(say, note)("share", sum(list) / list.length, 0, .5);
	}
}, ["feet that do not step", "play-poses", [["if (!(stride > .005) || !way || STANDS.includes(pose)) return P;", "return P;"]]]);

// ---- 6 and 7: the pitch, the view, the results ----
timed("C5 the pitcher's motion, s before he lets go and after", (s, say, note) => {
	const first = s.all[0].men.P.joints, release = s.play.pitch - s.play.contact;
	within(say, note)("before", sec(release - s.all.find((m) => most(m.men.P.joints.map((q, i) => gap(q, first[i]))) > .02).t), .75, 1.1);
	within(say, note)("after", sec((s.from("P", (m) => m.pose !== "pitch") ?? release) - release), .3, .8);
}, ["a delivery of 2 s", "play-acts", [["DELIVERY = 900", "DELIVERY = 2000"]]]);
// How fast the picture's middle goes over the screen, px/s.
const travel = (a, b, ms, [width, height]) => {
	const c = [a.x + width / 2 / a.k, a.y + height / 2 / a.k];
	return hypot((c[0] - b.x) * b.k - width / 2, (c[1] - b.y) * b.k - height / 2) * 1000 / ms;
};
timed("C5 the view: still before the hit, never faster than 300 px/s", (s, say, note) => {
	for (const size of [PHONE, SMALL]) {
		const view = (t) => s.world.Follow.cropAt(s.play, t, image, ...size), still = view(0);
		let fast = 0;
		for (let t = 0; t <= s.play.dur; t += 10) {
			const a = view(t);
			fast = max(fast, travel(a, view(t + 10), 10, size));
			if (t < s.play.contact && (a.x !== still.x || a.y !== still.y || a.k !== still.k)) return say(`it moves before the hit at ${t}`);
		}
		within(say, note)("px/s", fast, 0, 300);
	}
}, ["a view that is there at once", "play-follow", [["LEAST = 1000, OPENS = 900", "LEAST = 100, OPENS = 100"]]], { first: "single" });
const ON_THE_BASE = 1;   // m from the base that is on it
timed("C5 the results: an OUT as a man takes the ball or comes to the base with it, or on strikes with it in the catcher's glove; told when decided", (s, say, note) => {
	const C = s.play.contact;
	for (const { what, t, p } of s.play.events) {
		if (what !== "out") continue;
		note("outs", 1);
		if (s.kind === "strikeout") { if (!s.at(t - C + 10).men.C.ball) say("out with no ball in the catcher's glove"); }
		else if (!caught(s).some((leg) => abs(leg.t1 - (t - C)) < 1) && !Object.values(s.at(t - C).men).some((man) => man.ball && gap(man.p, p) < ON_THE_BASE)) say(`out at ${sec(t - C)}, no ball taken then and nobody on the base with it`);
	}
	const call = s.play.events.find(({ what }) => what === "call").t - C, decides = s.throws.length ? s.throws.at(-1).t1 : null;
	if (s.kind === "double play" && call < decides - 1) say("told before the second out");
}, ["told as the ball is hit", "play-timeline", [["event(call, \"call\");", "event(CONTACT, \"call\");"]]], { first: "double play" });

// ---- C2 and C26: every play draws; one start view ----
const STEP = 100;
const finite = (value) => typeof value === "number" ? Number.isFinite(value) || value === -Infinity : !value || typeof value !== "object" || Object.values(value).every(finite);
const labelsOf = (world, entry, play, [width, height], own = null) => world.PlayLabels.of(play, { toImage: image, width, height, measure, names: { day: entry.day, own } });
const standingOf = (world, entry) => world.PlayTimeline.standing({ bases: entry.before.bases, outs: entry.before.outs, half: entry.side, batter: entry.slot }, world.TL.PlayCount.COUNT_PARK);
held("C2 every play every 100 ms: acts, places, view, poses and labels without an error, every number finite, and it starts from the view of a moment with no play", ALL, (world, entry, say, note) => {
	const play = timeline(world, entry), labels = labelsOf(world, entry, play, PHONE), standing = standingOf(world, entry);
	for (let t = 0; t <= play.dur; t += STEP) {
		const { told, view } = picture(world, entry, play, t, PHONE);
		const got = [view, told.list.map((man) => [man.at, man.size, man.stride, man.face, man.u, world.PlayPoses.posed(man)]), play.runners.map((r) => labels.side(r.slot, t))];
		labels.holder(t);
		if (!finite(got)) return say(`not finite at ${t}`);
		if (!t && text(view) !== text(world.Follow.cropAt(standing, 0, image, ...PHONE))) say("another view than with no play");
	}
	note("moments", play.dur / STEP);
}, ["acts that throw on a homer", "play-acts", [["function of(play) {", `function of(play) {\n\t\tif (play.entry.play.kind === "homer") throw new Error("no acts for a homer");`]]], { first: "homer" });

const corner = (world, size) => world.Follow.cropAt(timeline(world, MOVES[0]), 0, image, ...size);
held("C26 one start view for every play and for every moment with no play", MOVES, (world, entry, say) => {
	for (const size of SIZES) {
		const one = corner(world, size);
		for (const [what, play] of [["the play", timeline(world, entry)], ["no play", standingOf(world, entry)]]) {
			const view = world.Follow.cropAt(play, 0, image, ...size);
			if (abs(view.x - one.x) > 1e-6 || abs(view.y - one.y) > 1e-6 || abs(view.k - one.k) > 1e-9) say(`${what} begins on another view at ${size}`);
		}
	}
}, ["a start view by the men on base", "play-follow", [["{ most: START, ...edge })", "{ most: START - .01 * play.runners.length, ...edge })"]]]);
const GLIDES = 600;   // ms from one step's view to the next
held("C26 from the view a step ended on to the start view there is no jump: it begins there, ends on the start view after 600 ms, and never goes faster than 2 widths a second", eachKind, (world, entry, say, note) => {
	const play = timeline(world, entry), from = world.Follow.cropAt(play, play.dur, image, ...PHONE), to = world.Follow.cropAt(play, 0, image, ...PHONE), glide = (t) => world.Follow.glide(from, to, t);
	const differs = (a, b) => abs(a.x - b.x) > 1e-6 || abs(a.y - b.y) > 1e-6 || abs(a.k - b.k) > 1e-9;
	if (differs(glide(0), from)) say("it does not begin where the last step ended");
	if (differs(glide(GLIDES), to)) say("it does not end on the start view");
	if (differs(world.Follow.glide(null, to, 0), to)) say("with no view before it is not the start view");
	const fast = most(Array.from({ length: GLIDES / 10 }, (_, i) => travel(glide(i * 10), glide(i * 10 + 10), 10, PHONE)));
	note("px/s", fast);
	if (fast > 2 * PHONE[0]) say(`${fast.toFixed(0)} px/s`);
}, ["a view that jumps after 600 ms", "play-follow", [["between(from, to, eased(since / GLIDE_MS))", "between(from, to, since < GLIDE_MS ? 0 : 1)"]]]);

// ---- C25: no view leaves the part of the park that is taken ----
// The fence's corners and middle, on the grass, and the plate: what the part must hold, whatever its box.
const FIELD = (world) => [[0, 0], ...[-45, 0, 45].map((degrees) => at([world.TL.PlayCount.COUNT_PARK.radius_at(degrees), 0], degrees))];
const holds = (outer, view, [width, height]) => view.x >= outer.x - 1e-6 && view.y >= outer.y - 1e-6 && view.x + width / view.k <= outer.x + width / outer.k + 1e-6 && view.y + height / view.k <= outer.y + height / outer.k + 1e-6;
const lastNews = (play) => play.events.filter(({ what }) => ["out", "run", "call"].includes(what)).at(-1).t;
const insideLimits = (world, entry, say, note) => {
	const play = timeline(world, entry);
	for (const size of SIZES) {
		const [width, height] = size, outer = world.Follow.limits(image, width, height);
		for (const p of FIELD(world)) {
			const [x, y] = image(p), sx = (x - outer.x) * outer.k, sy = (y - outer.y) * outer.k;
			if (sx < 0 || sx > width || sy < 0 || sy > height) return say(`the part at ${size} does not hold ${p.map((v) => v.toFixed(0))}`);
		}
		for (let t = 0; t <= play.dur; t += STEP) {
			const view = world.Follow.cropAt(play, t, image, width, height);
			if (!holds(outer, view, size)) return say(`out of the part at ${t}, ${size}`);
		}
		if (!holds(outer, world.Follow.stillAt(play, lastNews(play), image, width, height), size)) return say(`the still is out of the part at ${size}`);
		note("views", play.dur / STEP);
	}
};
held("C25 the part of the park holds the plate and the fence, and no view and no still leaves it, at five sizes", MOVES, insideLimits,
	["a view that is not held in", "play-follow", [["return inside(view, made.outer, width, height);", "return { ...view, k: view.k / 4 };"]]]);
held("C25 the part is round the whole field, not the infield", eachKind, insideLimits,
	["a part round the infield", "play-follow", [["[[BEHIND_PLATE], ...fence, ...arcs], toImage", "[[BEHIND_PLATE], [BASES[1]], [BASES[2]], [BASES[3]]], toImage"]]]);

// ---- F12 and C24: what matters is in the picture and clear of the foot of the picture ----
// Every reason of a play, each said once: `kind | size | who | what`.
const clear = (world, entry, say, note) => {
	const play = timeline(world, entry), gone = play.events.find(({ what }) => what === "gone"), first = lookedFrom(play);
	const said = new Set();
	for (const size of [PHONE, SMALL]) {
		const named = labelsOf(world, entry, play, size);
		for (let t = first; t <= play.dur; t += STEP / 2) {
			const { told, lens } = picture(world, entry, play, t, size), stake = atStake(world, play, t, told);
			const tell = (who, wrong) => {
				const reason = `${entry.play.kind} | ${size.join(" x ")} | ${who} | ${wrong}`;
				if (!said.has(reason)) say(`${reason} at ${t}`, reason);
				said.add(reason);
			};
			for (const man of told.list) {
				if (!stake.includes(man.id)) continue;
				const wrong = covered(figure(man, !man.runs && named.holder(t) === man.who), size);
				if (wrong) tell(whoIs(man, entry), wrong);
				else note("men seen", 1);
			}
			const ball = world.PlayMoment.ballAt(play.ball, t);
			if (!ball || ball.kind === "carry" || gone && t >= gone.t) continue;
			const wrong = covered(ballBox(lens.place(ball.p, ball.h)), size);
			if (wrong) tell("ball", wrong);
		}
	}
};
held("F12 from 0.4 s after the bat, with none hit from the release: the ball and the men at stake are in the picture and clear of the foot of the picture, at 385 x 395 and 334 x 300", MOVES, clear,
	["a view without its free foot", "play-follow", [["EDGE = { side: 44, top: 34, bottom: 112 }", "EDGE = { side: 44, top: 34, bottom: 34 }"]]], { known: KNOWN });
const seen = (box, [width, height]) => box.x >= 0 && box.y >= 0 && box.x + box.w <= width && box.y + box.h <= height;
held("C24 a homer: the batter is in view from the burst to first base", MOVES.filter((e) => e.play.kind === "homer"), (world, entry, say, note) => {
	const play = timeline(world, entry), gone = play.events.find(({ what }) => what === "gone").t, first = play.events.find(({ what }) => what === "call").t;
	for (const size of SIZES) for (let t = gone; t <= first; t += STEP / 2) {
		const bats = picture(world, entry, play, t, size).told.list.find((man) => man.runs && man.slot === entry.slot);
		if (!seen(figure(bats), size)) return say(`out of view at ${t}, ${size}`);
	}
	note("s from the burst to first", (first - gone) / 1000);
}, ["a view of the ball's way and the fielder, held to the end", "play-follow", [["under, ...on], { most: OPEN, foot })", "under], { most: OPEN, foot })"], ["shots.push({ from: gone.t + GOES_BACK,", "if (false) shots.push({ from: gone.t + GOES_BACK,"]]]);
held("C24 a homer: from the runs' moment to the play's end every man who runs, and is not yet home, is in view, at 385 x 395 and 334 x 300", MOVES.filter((e) => e.play.kind === "homer"), (world, entry, say, note) => {
	const play = timeline(world, entry), first = play.events.find(({ what }) => what === "call").t;
	for (const size of [PHONE, SMALL]) for (let t = first; t < play.dur + STEP / 2; t += STEP / 2) {
		const now = min(t, play.dur), { told } = picture(world, entry, play, now, size);
		for (const r of play.runners.filter((one) => now < one.there)) {
			const man = told.list.find((one) => one.id === `r${r.slot}`);
			if (!man || !seen(figure(man), size)) return say(`slot ${r.slot} out of view at ${now}, ${size}`);
		}
	}
	note("s from the runs to the end", (play.dur - first) / 1000);
}, ["a view of home plate and first base to the end", "play-follow", [["view: shots[0].view });", "view: box([[BEHIND_PLATE], [BASES[1]], ...on], { foot }) });"]]]);
held("C24 a triple: ball, thrower and taker are in view at each throw", MOVES.filter((e) => e.play.kind === "triple"), (world, entry, say, note) => {
	const play = timeline(world, entry);
	for (const size of SIZES) for (const leg of play.ball.filter((b) => b.kind === "throw")) for (let t = leg.t0; t <= leg.t1; t += STEP / 2) {
		const { told, lens } = picture(world, entry, play, t, size), ball = world.PlayMoment.ballAt(play.ball, t), { x, y } = lens.place(ball.p, ball.h);
		for (const id of [leg.sender, leg.taker]) if (!seen(figure(told.list.find((man) => man.id === id)), size)) return say(`${id} out of view at ${t}, ${size}`);
		if (!seen({ x, y, w: 0, h: 0 }, size)) return say(`the ball out of view at ${t}, ${size}`);
		note("looks", 1);
	}
}, ["a view that stays where the ball was picked up", "play-follow", [["throws.forEach((leg, i) => {", "throws.slice(0, 0).forEach((leg, i) => {"], ["const list = [...throws.map((leg) => [leg.to, 2]),", "const list = [...[],"]]]);

held("C25 a homer's ball never leaves the picture on its way out, at five sizes", MOVES.filter((e) => e.play.kind === "homer"), (world, entry, say, note) => {
	const play = timeline(world, entry), gone = play.events.find(({ what }) => what === "gone").t;
	for (const size of SIZES) for (let t = play.contact; t < gone; t += STEP / 2) {
		const [width, height] = size, view = world.Follow.cropAt(play, t, image, width, height), ball = world.PlayMoment.ballAt(play.ball, t), [x, y] = image(ball.p, ball.h);
		if (!seen({ x: (x - view.x) * view.k, y: (y - view.y) * view.k, w: 0, h: 0 }, size)) return say(`the ball is out of view at ${t}, ${size}`);
		note("looks", 1);
	}
}, ["a part without the homer's arc", "play-follow", [["[[BEHIND_PLATE], ...fence, ...arcs], toImage", "[[BEHIND_PLATE], ...fence], toImage"]]]);

// ---- C28: nobody is pushed aside at once ----
// Where his place on the picture differs from where the field gives it, px.
const offsets = (world, entry, play, t) => {
	const { told, lens } = picture(world, entry, play, t, PHONE);
	return new Map(told.list.map((man) => { const foot = lens.place(man.p); return [man.id, [man.at.x - foot.x, man.at.y - foot.y]]; }));
};
const PUSHED = 1.1;   // px in 5 ms: a man passing close by on a pop up gives 1.09, and .1 px is not to be seen
held(`C28 nobody is pushed aside more than ${PUSHED} px in 5 ms`, MOVES, (world, entry, say, note) => {
	const play = timeline(world, entry), COARSE = 20;
	let before = offsets(world, entry, play, 0), worst = 0;
	for (let t = COARSE; t <= play.dur; t += COARSE) {
		const now = offsets(world, entry, play, t);
		// Looked at every 5 ms only where 20 ms move somebody more than 5 ms may.
		if ([...now].some(([id, off]) => before.has(id) && gap(off, before.get(id)) > PUSHED)) {
			let last = before;
			for (let fine = t - COARSE + DT; fine <= t; fine += DT) {
				const next = offsets(world, entry, play, fine);
				for (const [id, off] of next) if (last.has(id)) {
					const push = gap(off, last.get(id));
					worst = max(worst, push);
					if (push > PUSHED) return say(`${id} ${push.toFixed(2)} px at ${fine}`);
				}
				last = next;
			}
		}
		before = now;
	}
	note("px in 5 ms where looked at", worst);
}, ["a push of its whole length at once", "play-places", [["if (d < least) { const k = (least - d) * a.free", "if (d < least) { const k = (least - d + 6) * a.free"]]]);

// ---- C18, C27: whose name shows ----
const spans = (play, read) => {
	const list = [{ from: 0, value: read(0) }];
	for (let t = 10; t <= play.dur; t += 10) if (read(t) !== list.at(-1).value) list.push({ from: t, value: read(t) });
	return list.map((one, i) => ({ ...one, to: list[i + 1]?.from ?? play.dur }));
};
const short = (list, play) => list.find(({ from, to }, i) => i > 0 && to - from < NAMED - 10 && play.dur > NAMED);
// Nobody's name shows while the ball is thrown or hit, which needs no time to be read. The name of who gets it late stays to the play's end,
// however little is left.
const someones = ({ value }) => value !== null;
const readFor = (play) => (one) => someones(one) && one.to < play.dur;
held("C18 a fielder is named only as he has the ball, or had it less than 0.5 s ago (the pitcher until the bat), each at least 0.5 s or to the play's end", ALL, (world, entry, say, note) => {
	const play = timeline(world, entry), labels = labelsOf(world, entry, play, PHONE), names = spans(play, (t) => labels.holder(t));
	for (let t = 0; t <= play.dur; t += 50) {
		const shown = labels.holder(t);
		// A name may stay while it has not had its time: it was the man's, then.
		if (shown !== null && !hadLately(play, t, shown)) return say(`${shown} is named at ${t}, who has not had it`);
		if (shown !== null && !labels.fielders[shown].text.startsWith(`${shown} `)) return say(`${labels.fielders[shown].text} at ${shown}`);
	}
	const brief = short(names.filter(readFor(play)), play);
	if (brief) say(`${brief.value} named for ${brief.to - brief.from} ms`);
	note("names in a play", names.filter(someones).length);
}, ["a name that goes ahead to who takes the throw", "play-labels", [["return live?.kind === \"pitch\" && t < live.t1 ? \"P\" : holder;", "if (!live || live.kind === \"pitch\" && t < live.t1) return \"P\";\n\t\t\treturn holder ?? (live.kind === \"throw\" ? live.taker : null);"]]], { first: "ground out" });
held("C18 every runner's and the batter's name starts with where he plays", ALL, (world, entry, say, note) => {
	const play = timeline(world, entry), labels = labelsOf(world, entry, play, PHONE);
	for (const { slot } of play.runners) {
		const where = world.GameDays.TEAMS[entry.side].men[slot].pos, { text } = labels.runners[slot];
		if (!where || !text.startsWith(`${where} `)) return say(`"${text}" for the man of slot ${slot}, who plays ${where}`);
	}
	note("men who run in a play", play.runners.length);
}, ["a last name alone", "play-labels", [["tagged(PlayNames.position(batting, slot), PlayNames.batter(batting, slot, own))", "fitted(PlayNames.batter(batting, slot, own))"]]]);
held("C27 no name and no side changes sooner than 0.5 s but for a name that runs to the play's end, and who has the ball keeps his name", ALL, (world, entry, say, note) => {
	const play = timeline(world, entry), labels = labelsOf(world, entry, play, PHONE);
	const reads = [["the ball's name", (t) => labels.holder(t), readFor(play)], ...play.runners.map((r) => [`slot ${r.slot}'s side`, (t) => labels.side(r.slot, t), () => true])];
	for (const [what, read, timed] of reads) {
		const list = spans(play, read), brief = short(list.filter(timed), play);
		if (brief) return say(`${what} ${brief.value} for ${brief.to - brief.from} ms from ${brief.from}`);
		note("changes in a play", list.length - 1);
	}
	// Once it is his for 0.5 s he is named, until it is not.
	for (let t = NAMED; t <= play.dur - NAMED; t += 50) {
		const whose = hasIt(play, t);
		if (whose !== null && [t - NAMED, t - NAMED / 2].every((when) => hasIt(play, when) === whose) && labels.holder(t) !== whose) return say(`${whose} has it at ${t}, ${labels.holder(t)} is named`);
	}
}, ["a name that moves at once", "play-labels", [["STAYS = 500", "STAYS = 40"]]], { first: "double play" });
held("C27 a man who gets the ball with less than 0.5 s left is named from then to the play's end", ALL, (world, entry, say, note) => {
	const play = timeline(world, entry), labels = labelsOf(world, entry, play, PHONE), { value: whose, from: got } = spans(play, (t) => hasIt(play, t)).at(-1);
	if (whose === null || play.dur - got >= NAMED) return;
	// From the next look of the page after he has it, which is one in 20 ms.
	for (let t = got + 20; t <= play.dur; t += 10) if (labels.holder(t) !== whose) return say(`${whose} has it from ${got}, ${labels.holder(t)} is named at ${t} of ${play.dur}`);
	note("ms he is named at the end", play.dur - got);
}, ["no name that starts with less than 0.5 s left", "play-labels", [["changes.push({ t, who });", "changes.push({ t, who: play.dur - t >= STAYS ? who : null });"]]]);

// ---- C19: his own player ----
// A play of the Herons' defense with the ball to short, where he stands, and one of theirs at bat with him on base.
const atShort = ALL.find((e) => e.side === AWAY && e.play.fielder === "SS" && e.play.kind === "ground out");
const onBase = ALL.find((e) => e.side === HOME_SIDE && e.before.bases.includes(HIM));
const LONG = "Alexandria Abcdefghijklmnopqrst";
const own = (world, say, note) => {
	for (const [saved, last] of [["Jo Vance", "Vance"], [LONG, "Abcdefghijklmnopqrst"], [null, "You"]]) {
		const [short_, base] = [atShort, onBase].map((entry) => labelsOf(world, { ...entry }, world.PlayTimeline.make(entry, world.TL.PlayCount.COUNT_PARK), PHONE, saved));
		// He plays short, and his label says so on base too.
		const whole = `SS ${last}`;
		for (const name of [short_.fielders.SS, base.runners[HIM]]) {
			if (saved === LONG ? !(cutOf(name.text, whole) && name.px === 10 && name.width <= 96 && measure(`${whole.slice(0, name.text.length)}.`, 10) > 96) : name.text !== whole || name.px !== 11) say(`"${name.text}" at ${name.px} px for "${whole}"`);
			else note("px wide", name.width);
		}
	}
};
held("C19 his own player at short and on base: with his saved name, with one of 20 letters cut with a period, and with none", [atShort], (world, entry, say, note) => own(world, say, note),
	["his saved name not used", "play-labels", [["PlayNames.batter(batting, slot, own)", "PlayNames.batter(batting, slot)"]]]);

// ---- C35: no runner's or batter's label on the man with the ball ----
// His ring's box, by hand.
const ringed = ({ at: { x, y }, size, flat }) => { const rx = size / 2 + 5, ry = rx * flat + 1; return { x: x - rx, y: y - 2 - ry, w: 2 * rx, h: 2 * ry }; };
const lies = (a, b) => max(0, min(a.x + a.w, b.x + b.w) - max(a.x, b.x)) * max(0, min(a.y + a.h, b.y + b.h) - max(a.y, b.y));
// Over all plays at PHONE and SMALL, the looked-at moments with a man who has the ball: in `on` of them such a label is on his figure or his
// ring, in `hidden` of them one lies over half of his figure or more.
function laidOn(world) {
	const found = { looks: 0, on: 0, hidden: 0, first: null };
	for (const entry of ALL) {
		const play = timeline(world, entry);
		for (const size of [PHONE, SMALL]) {
			const labels = labelsOf(world, entry, play, size);
			for (let t = 0; t <= play.dur; t += STEP) {
				const { told } = picture(world, entry, play, t, size), held = told.list.find((man) => man.ball);
				if (!held) continue;
				found.looks++;
				const boxes = told.list.filter((man) => man.runs && man.alpha > 0 && labels.side(man.slot, t))
					.map((man) => world.PlayLabels.inside(world.PlayLabels.beside(man, labels.runners[man.slot].width, labels.side(man.slot, t)), ...size));
				const body = figure(held);
				if (boxes.some((box) => meets(box, body) || meets(box, ringed(held)))) {
					found.on++;
					found.first ??= `${called(entry)} at ${t}, ${size.join(" x ")}`;
				}
				if (boxes.some((box) => lies(box, body) >= body.w * body.h / 2)) found.hidden++;
			}
		}
	}
	return found;
}
const ON_HIM = { on: 55, hidden: 0 };   // what the page still does, at most
row("C35 a runner's or the batter's label keeps off the man with the ball and his ring", () => {
	const now = laidOn(page), { what, world } = broken(["a man with the ball whom no name minds", "play-labels", [["if (!man.ball) return", "if (man.ball) return [];\n\t\tif (true) return"]]]), before = laidOn(world);
	const said = ({ on, hidden }) => `on him or his ring in ${on}, over half of him in ${hidden}`;
	const caught = before.on > ON_HIM.on && before.hidden > ON_HIM.hidden;
	return [now.looks > 0 && now.on <= ON_HIM.on && now.hidden <= ON_HIM.hidden && caught,
		`${now.looks} moments with a man with the ball, ${said(now)}${now.first ? `, first ${now.first}` : ""} | ${caught ? "caught" : "MISSED"} "${what}": ${said(before)} of ${before.looks}`];
});

// ---- C36 to C39: a runner's and the batter's label is there, and at its place ----
// Over all plays at PHONE every 100 ms, the moments with a runner or the batter whole in the picture: the share of them in which one of them has
// no label, and the longest one of them goes without, ms.
function unlabeled(world) {
	const found = { looks: 0, bare: 0, longest: 0 };
	for (const entry of ALL) {
		const play = timeline(world, entry), labels = labelsOf(world, entry, play, PHONE), since = new Map();
		for (let t = 0; t <= play.dur; t += STEP) {
			const runners = picture(world, entry, play, t, PHONE).told.list.filter((man) => man.runs && man.alpha > .5 && seen(figure(man), PHONE));
			let bare = false;
			for (const { slot } of play.runners) {
				if (!runners.some((man) => man.slot === slot) || labels.side(slot, t)) { since.delete(slot); continue; }
				bare = true;
				if (!since.has(slot)) since.set(slot, t);
				found.longest = max(found.longest, t - since.get(slot) + STEP);
			}
			if (runners.length) { found.looks++; if (bare) found.bare++; }
		}
	}
	return found;
}
const MISSING = { share: .02, longest: 1000 };   // under this share of the moments, and no longer than this at a stretch, ms
row("C36 a runner or the batter is without a label in under 2% of the moments, and never for over 1 s", () => {
	const fits = ({ looks, bare, longest }) => looks > 0 && bare < looks * MISSING.share && longest <= MISSING.longest;
	const said = ({ looks, bare, longest }) => `${bare} of ${looks} moments (${(100 * bare / looks).toFixed(2)}%), ${longest} ms at the longest`;
	const now = unlabeled(page), { what, world } = broken(["a label left, right or nowhere", "play-labels", [['"above", "below", "low left", "low right", "upper left", "upper right", ', ""]]]), before = unlabeled(world);
	return [fits(now) && !fits(before), `without one in ${said(now)} | ${fits(before) ? "MISSED" : "caught"} "${what}": ${said(before)}`];
});
// Room: the box on his side away from the plate, left of a right-handed batter and right of a left-handed one, is whole, clear of the foot, and on no other man nor the fielder's label.
function boxedName(world, entry, say, note) {
	const play = timeline(world, entry), labels = labelsOf(world, entry, play, PHONE);
	for (let t = 0; t <= play.dur; t += STEP / 2) {
		const { told } = picture(world, entry, play, t, PHONE), batter = told.list.find((man) => man.runs && man.pose === "bat");
		if (!batter) continue;
		const outer = batsLeft(entry.side, batter.slot) ? "right" : "left";
		const box = world.PlayLabels.beside(batter, labels.runners[batter.slot].width, outer), holder = labels.holder(t);
		const others = told.list.filter((man) => man !== batter && man.alpha > 0).flatMap((man) => [figure(man),
			...!man.runs && man.who === holder ? [world.PlayLabels.under(man, labels.fielders[holder].width)] : []]);
		if (covered(box, PHONE) || others.some((other) => meets(box, other))) continue;
		if (labels.side(batter.slot, t) !== outer) return say(`${labels.side(batter.slot, t)} at ${t}, with room on the ${outer}`);
		note("looks with room", 1);
	}
}
const BOXED = `side !== (PlayHands.left(man) ? "right" : "left")`;
held("C37 the batter in the box has his label on his side away from the plate where it has room", MOVES, boxedName,
	["the extra cost for the plate's side alone", "play-labels", [[BOXED, `side === (PlayHands.left(man) ? "left" : "right")`]]]);
held("L7 a left-handed batter's name in the box is right of him where it has room", MOVES.filter((entry) => batsLeft(entry.side, entry.slot)), boxedName,
	["left of every batter", "play-labels", [[BOXED, `side !== "left"`]]]);
held("C38 a man who is out never has his label below him, where his OUT tag stands", MOVES, (world, entry, say, note) => {
	const play = timeline(world, entry), labels = labelsOf(world, entry, play, PHONE);
	for (const { slot, out, outAt } of play.runners) if (out) for (let t = outAt; t <= play.dur; t += STEP / 2) {
		if (labels.side(slot, t) === "below") return say(`slot ${slot} below at ${t}, out at ${outAt}`);
		note("looks at a man who is out", 1);
	}
}, ["no thought of the OUT tag", "play-labels", [["side === \"below\" && b >= outFrom ? Infinity : ", ""]]]);
// A man of size 40 at (100, 200) and a text 50 px wide, a box of 59 x 14: its corner at each place, by hand.
const PLACED = { left: [24.2, 171], right: [116.8, 171], "low left": [24.2, 193], "low right": [116.8, 193], "upper left": [24.2, 144], "upper right": [116.8, 144],
	above: [70.5, 144], below: [70.5, 216.8] };
const misplaced = ({ PlayLabels }) => {
	const man = { at: { x: 100, y: 200 }, size: 40 };
	const wrong = Object.entries(PLACED).flatMap(([side, [x, y]]) => {
		const box = PlayLabels.beside(man, 50, side);
		return abs(box.x - x) < 1e-9 && abs(box.y - y) < 1e-9 && box.w === 59 && box.h === 14 ? [] : [`${side}: ${text(box)}`];
	});
	try {
		PlayLabels.beside(man, 50, "middle");
		wrong.push(`a place "middle" is drawn`);
	} catch (error) {
		if (!error.message.includes("middle")) wrong.push(error.message);
	}
	return wrong;
};
row("C39 each place of a label has a box of its own, and a place that is none throws", () => {
	const now = misplaced(page), { what, world } = broken(["above falling through to left", "play-labels", [["case \"above\":", "case \"over\":"], ["default: throw new Error(`No place \"${side}\" for a label`);", "case \"above\": return beside(man, textWidth, \"left\");\n\t\t\tdefault: throw new Error(`No place \"${side}\" for a label`);"]]]), before = misplaced(world);
	return [!now.length && before.length > 0, `${Object.keys(PLACED).length} places${now.length ? `, wrong: ${now.join("; ")}` : ""} | ${before.length ? "caught" : "MISSED"} "${what}": ${before.join("; ")}`];
});

// ---- C29: every pose is known ----
held("C29 every pose that Acts gives has joints of its own, and a ball that lies still is scooped up", MOVES, (world, entry, say, note) => {
	const play = timeline(world, entry), acts = world.Acts.of(play);
	for (const [id, track] of Object.entries(acts)) for (const { t0, pose } of track.poses) world.PlayPoses.posed(track.at(t0 + 10));
	for (const leg of play.ball) if (leg.kind === "rest") {
		const { pose } = acts[leg.taker].at(leg.t1);
		if (pose !== "scoop") say(`${pose} for a ball that lies`);
		note("balls that lie", 1);
	}
}, ["a ball that lies, reached for", "play-acts", [[`kind === "ground" || kind === "rest" ? "scoop"`, `kind === "ground" ? "scoop"`]]], { first: "triple" });

// ---- C40 to C42: at first the batter runs over the bag, and the bags lie on the ground ----
const batterOf = (entry, world = page) => timeline(world, entry).runners.find((one) => one.slot === entry.slot && !one.from);
// A ball on the ground that brings the batter to first: he runs over the bag, and somebody goes onto it for the ball.
const GROUNDERS = ["ground out", "double play", "fielder's choice", "error"];
const toFirst = MOVES.filter((entry) => GROUNDERS.includes(entry.play.kind) && batterOf(entry)?.to === 1);
const OVER_IT = .3, PAST_IT = .3, APART = .8;   // m from the bag's middle; m past it where the play ends, on the way from home; man sizes between two men, up and down as flat as the grass
const RUNS_ON = 3000;   // ms after the out in which he is followed, if the play lasts that long
// The batter and the man who is at first, at every step of `play` up to `until`.
function* atFirst(world, entry, play, until) {
	for (let t = play.contact; t <= min(until, play.dur); t += 2 * DT) {
		const { told, lens } = picture(world, entry, play, t, PHONE), batter = told.list.find((man) => man.id === `r${entry.slot}`);
		const first = told.list.find((man) => !man.runs && man.covers === 1) ?? told.list.find((man) => man.who === "1B");
		if (batter) yield { t, lens, batter, first };
	}
}
held("C40 a batter put out at first comes within 0.3 m of the bag's middle on the picture and runs on past it", toFirst.filter((entry) => batterOf(entry).out), (world, entry, say, note) => {
	const play = timeline(world, entry), [HOME_BAG, FIRST] = world.PlayTimeline.BASES;
	let near = Infinity, past = -Infinity;   // past: where he is at the last step
	for (const { lens, batter } of atFirst(world, entry, play, batterOf(entry).outAt + RUNS_ON)) {
		const bag = lens.place(FIRST), home = lens.place(HOME_BAG), way = [bag.x - home.x, bag.y - home.y], off = [batter.at.x - bag.x, batter.at.y - bag.y], meter = lens.meter(FIRST);
		near = min(near, hypot(...off) / meter);
		past = (off[0] * way[0] + off[1] * way[1]) / hypot(...way) / meter;
	}
	note("m from its middle at the nearest", near);
	note("m past it", past);
	if (near > OVER_IT) say(`${near.toFixed(2)} m from the bag`);
	if (past < PAST_IT) say(`only ${past.toFixed(2)} m past it`);
}, ["put out beside the bag", "play-places", [["[[1.2, 0], [0, 0],", "[[1.2, 0], [.55, .75],"]]]);
// He passes close in front of the man on the bag. Only at a run and within a stride or two of first may they come that close.
const RUNNING = 3, CROSSING = 3;   // m/s, m from first
held(`C41 except as he runs across first, the batter stays at least ${APART} of a man from the man at first`, toFirst, (world, entry, say, note) => {
	const play = timeline(world, entry), batter_ = batterOf(entry, world), [, FIRST] = world.PlayTimeline.BASES;
	let closest = Infinity;
	for (const { batter, first } of atFirst(world, entry, play, batter_.out ? batter_.outAt + RUNS_ON : play.dur)) {
		if (batter.speed > RUNNING && gap(batter.p, FIRST) < CROSSING) continue;
		closest = min(closest, hypot(batter.at.x - first.at.x, (batter.at.y - first.at.y) / first.flat) / ((batter.size + first.size) / 2));
	}
	note("man sizes apart at the closest", closest);
	if (!Number.isFinite(closest) || closest < APART) say(`${closest.toFixed(2)} man sizes apart`);
}, ["the batter stops a foot past first", "play-timeline", [["THROUGH = feet(21)", "THROUGH = feet(1)"]]], { first: "error" });
// The drawing is the page's own, on a canvas that only keeps the corners of what it fills.
// The folder of the page under test.
const FOLDER = typeof PAGE === "string" ? dirname(PAGE) : fileURLToPath(new URL(".", PAGE));
// The page's marks with `edits` made in their files, and such a canvas: { marks, g, fills }.
function onCanvas(edits) {
	const fills = [];
	let path = [];
	const g = { save: () => {}, restore: () => {}, beginPath: () => { path = []; }, moveTo: (x, y) => path.push([x, y]), lineTo: (x, y) => path.push([x, y]), closePath: () => {}, stroke: () => {},
		fill: () => fills.push(path), fillText: () => {}, measureText: (words) => ({ width: measure(words, 15) }) };
	const around = vm.createContext({ ...page, GameRules: { HOME: HOME_SIDE }, playMen: {}, playFigure: {}, document: { documentElement: {} }, getComputedStyle: () => ({ getPropertyValue: () => "" }) });
	const marks = vm.runInContext(`${codeOf(FOLDER, ["page/main/helpers.js", "page/main/drawing.js", "page/main/play-marks.js"], edits)}\nplayMarks;`, around);
	return { marks, g, fills };
}
function bagsDrawn(edits, lens) {
	const { marks, g, fills } = onCanvas(edits);
	marks.bags(g, lens, [EMPTY, EMPTY, EMPTY]);
	return fills;
}
row("C42 a drawn bag's corners are the ground points of its square, and a name pays for lying on just that", () => {
	// By hand: the true bag is 0.46 m, drawn 2.5 times as large, turned as the diamond is, so a corner is 0.8132 m from its middle up or down the field
	// or to a side; its top is 0.25 m up. Where a meter is 7.7 px, it is as wide as the fixed one was: 0.48 of a man of 26 px at 7.6 px a meter.
	const HALF = .8132, UP = .25, AT_MIDDLE = 7.7;
	const { lens } = picture(page, MOVES[0], timeline(page, MOVES[0]), 0, PHONE), bases = page.PlayTimeline.BASES.slice(1, 4);
	const on = ([x, y], dx, dy, h) => { const at = lens.place([x + dx * HALF, y + dy * HALF], h); return [at.x, at.y]; };
	const near = (a, b) => abs(a[0] - b[0]) < .01 && abs(a[1] - b[1]) < .01;
	// Each bag is two wider squares of shadow, its sides and its top.
	const wrongDrawing = (edits) => {
		const fills = bagsDrawn(edits, lens);
		if (fills.length !== 4 * bases.length) return [`${fills.length} shapes filled`];
		return bases.flatMap((p, i) => {
			const [sides, top] = fills.slice(4 * i + 2, 4 * i + 4), ground = [on(p, -1, 0, 0), on(p, 0, -1, 0), on(p, 1, 0, 0)], lid = [on(p, -1, 0, UP), on(p, 0, 1, UP), on(p, 1, 0, UP), on(p, 0, -1, UP)];
			return ground.every((corner) => sides.some((point) => near(point, corner))) && lid.every((corner, k) => top[k] && near(top[k], corner)) ? [] : [`base ${i + 1}`];
		});
	};
	const wrongBox = (world) => bases.flatMap((p, i) => {
		const points = [0, UP].flatMap((h) => [on(p, -1, 0, h), on(p, 0, 1, h), on(p, 1, 0, h), on(p, 0, -1, h)]), box = world.PlayLabels.bagBox(lens, p);
		const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
		return near([box.x, box.y], [min(...xs), min(...ys)]) && near([box.x + box.w, box.y + box.h], [max(...xs), max(...ys)]) ? [] : [`base ${i + 1}`];
	});
	const wide = 2 * HALF * AT_MIDDLE, was = .48 * 26 * (AT_MIDDLE / 7.6) ** .3, ownSide = abs(page.PlayLabels.BAG.side * Math.SQRT2 * AT_MIDDLE - wide) < .01;
	const fixed = ["a fixed diamond", "page/main/play-marks.js", "const square = (grow, h = 0) => bagCorners(p, grow).map((corner) => { const { x, y } = lens.place(corner, h); return [x, y]; });",
		"const square = (grow) => { const { x, y } = lens.place(p), r = lens.size(p) * .24 * grow; return [[x - r, y], [x, y - r * .64], [x + r, y], [x, y + r * .64]]; };"];
	const oldBox = broken(["the box of the fixed diamond", "play-labels", [["return { x, y, w: max(...xs) - x, h: max(...ys) - y };", "const at = lens.place(p), r = lens.size(p) * .24;\n\t\treturn { x: at.x - r, y: at.y - r * .64, w: 2 * r, h: 1.28 * r };"]]]);
	const drawing = wrongDrawing([]), box = wrongBox(page), drawnBefore = wrongDrawing([fixed.slice(1)]), boxBefore = wrongBox(oldBox.world);
	return [!drawing.length && !box.length && ownSide && abs(wide - was) < .1 && drawnBefore.length > 0 && boxBefore.length > 0,
		`3 bags, ${wide.toFixed(2)} px wide at ${AT_MIDDLE} px a meter (fixed one ${was.toFixed(2)})${drawing.length ? `, drawn wrong: ${drawing}` : ""}${box.length ? `, box wrong: ${box}` : ""} | ${drawnBefore.length ? "caught" : "MISSED"} "${fixed[0]}": ${drawnBefore} | ${boxBefore.length ? "caught" : "MISSED"} "${oldBox.what}": ${boxBefore}`];
});

// ---- C43, C44: the first baseman until he makes way, and the OUT sign at first ----
const MAN_ON_FIRST = MOVES.filter((entry) => entry.before.bases[0] !== EMPTY);
// Where the first baseman stands, from where the field has him, CSS px, and his size.
function firstBaseman(world, entry, play, t) {
	const { told, lens } = picture(world, entry, play, t, PHONE), man = told.list.find((one) => one.who === "1B" && !one.runs), foot = lens.place(man.p);
	return { off: [man.at.x - foot.x, man.at.y - foot.y], size: man.size, p: man.p };
}
// By hand, in shares of his size, at the start, on the bag: he stands behind it, .42 x .3 up. A man on first who will be safe leads by 11 ft, 3.353 m,
// which is ease(1 - 3.353 / 4) = .0701 of the way to the bag, and so moves him by that much of 1.3 x [-1.06, .1]; one who will be put out does not.
const HOLDS = { safe: [-.0966, -.1169], out: [0, -.126] }, STANDS = 600;   // ms: nobody has moved yet
held("C43 with a man on first, the first baseman stands until the contact as any runner leaves him, whatever becomes of the batter", MAN_ON_FIRST, (world, entry, say, note) => {
	const play = timeline(world, entry), [, FIRST] = world.PlayTimeline.BASES, on = play.runners.find((one) => one.from === 1);
	// The same play but for what becomes of the batter: to first, or past it.
	const otherwise = { ...play, runners: play.runners.map((one) => one.slot === entry.slot && !one.from ? { ...one, to: one.to === 1 ? 2 : 1 } : one) };
	for (let t = 0; t <= play.contact; t += 40) {
		const man = firstBaseman(world, entry, play, t), moved = gap(man.off, firstBaseman(world, entry, otherwise, t).off);
		if (moved > .01) return say(`${moved.toFixed(2)} px elsewhere at ${t} if the batter's play were another`);
		if (t > STANDS || gap(man.p, FIRST) > .1) continue;
		const off = gap(man.off, (on.out ? HOLDS.out : HOLDS.safe).map((share) => share * man.size));
		if (off > .01) return say(`${off.toFixed(2)} px from where he holds the runner at ${t}`);
		if (!t) note("px he stands from where the field has him, holding", hypot(...man.off));
	}
}, ["aside from the first frame", "play-places", [["ease((told.t - told.play.contact) / MAKES_WAY)", "1"]]]);
held("C43 with a man on first, the first baseman moves aside without a jump", MAN_ON_FIRST, (world, entry, say, note) => {
	const play = timeline(world, entry);
	let last = null, worst = 0;
	for (let t = play.contact - 100; t <= min(play.contact + 1000, play.dur); t += DT) {
		const { off } = firstBaseman(world, entry, play, t);
		if (last) worst = max(worst, gap(off, last));
		last = off;
	}
	note("px in 5 ms", worst);
	if (worst > PUSHED) say(`${worst.toFixed(2)} px in 5 ms`);
}, ["aside at once", "play-places", [["/ MAKES_WAY)", "/ 1)"]]]);
const FRAME = 16, SIGN_MOVES = 3;   // ms between two frames; px: the most a sign that goes with its man, in a view that glides, moves in one
row("C44 the OUT sign at first stands in its place from its first frame: it never jumps", () => {
	const [, FIRST] = page.PlayTimeline.BASES;
	const outs = MOVES.map((entry) => ({ entry, out: timeline(page, entry).events.find((one) => one.what === "out" && gap(one.p, FIRST) < 1) })).filter(({ out }) => out);
	// The largest move of the sign's foot between two frames, on every play, or up to the first play that moves it too far: { most, where, looks }.
	const moves = (edits, stops) => {
		const { marks, g, fills } = onCanvas(edits);
		let most = 0, where = "", looks = 0;
		for (const { entry, out } of outs) {
			const play = timeline(page, entry), names = labelsOf(page, entry, play, PHONE), alone = { ...play, events: [out] };
			let last = null;
			for (let t = Math.ceil(out.t); t <= play.dur; t += FRAME) {
				const { told, lens } = picture(page, entry, play, t, PHONE);
				fills.length = 0;
				marks.tags(g, { told, lens, play: alone, t, batting: entry.side, still: false, names }, ...PHONE);
				const xs = fills[0]?.map(([x]) => x), foot = fills.length ? [(min(...xs) + max(...xs)) / 2, max(...fills[0].map(([, y]) => y))] : null;
				if (foot) looks += 1;
				if (foot && last && gap(foot, last) > most) [most, where] = [gap(foot, last), `${called(entry)} at ${(t - out.t).toFixed(0)} ms`];
				last = foot;
			}
			if (stops && most > SIGN_MOVES) break;
		}
		return { most, where, looks };
	};
	const late = ["a sign placed by the name that shows", "page/main/play-marks.js", "Tell.ballWith(play, tag.t).holder", "names.holder(t)"];
	const now = moves([], false), before = moves([late.slice(1)], true);
	return [outs.length > 0 && now.looks > 0 && now.most <= SIGN_MOVES && before.most > SIGN_MOVES,
		`${outs.length} outs at first, ${now.looks} frames, ${now.most.toFixed(2)} px at most between two${now.most > SIGN_MOVES ? `: ${now.where}` : ""} | ${before.most > SIGN_MOVES ? "caught" : "MISSED"} "${late[0]}": ${before.most.toFixed(1)} px, ${before.where}`];
});

// ---- C45: where he stands when he strikes out ----
const handOf = (entry) => batsLeft(entry.side, entry.slot) ? "left" : "right", strikeouts = ALL.filter((entry) => entry.play.kind === "strikeout");
const hands = new Set(strikeouts.map(handOf)), BY_PLATE = 2;   // px
function fromPlate(world, entry, size) {
	const play = timeline(world, entry), { told, lens } = picture(world, entry, play, play.contact, size);
	const batter = told.list.find((man) => man.runs && !man.from), plate = lens.place(world.PlayTimeline.BASES[0]);
	return [batter.at.x - plate.x, batter.at.y - plate.y];
}
held(`C45 at contact the batter stands within ${BY_PLATE} px of the same spot by the plate on a strikeout and a same-handed ground out`, strikeouts, (world, entry, say, note) => {
	const hand = handOf(entry), ground = ALL.find((one) => one.play.kind === "ground out" && handOf(one) === hand);
	if (hands.size !== 2) return say("strikeouts by only one hand");
	if (!ground) return say(`no ${hand}-handed ground out`);
	const off = most(SIZES.map((size) => gap(fromPlate(world, entry, size), fromPlate(world, ground, size))));
	note(`${hand}-handed, most px off`, off);
	if (!(off <= BY_PLATE)) say(`${hand}-handed, ${off.toFixed(2)} px off`);
}, ["the plate taken for a run home", "play-places", [["BASES.indexOf(man.goal)", "BASES.findIndex((b, n) => n && gap(b, man.goal) < .1)"]]]);

row("Both hands start in the middle of the larger box and no step to first exceeds the same step in 0.93 by more than 2 px", () => {
	const seen = new Set(), distance = (a, b) => hypot(a.x - b.x, a.y - b.y);
	let extra = 0, off = 0, steps = 0;
	for (const entry of toFirst) {
		const play = timeline(page, entry), sign = batSign(entry.side, entry.slot);
		let last, before;
		for (let t = play.contact; t <= min(play.dur, batterOf(entry).there); t += FRAME) {
			const { told, lens } = picture(page, entry, play, t, PHONE), man = told.list.find(m => m.runs && !m.from);
			if (!last) {
				seen.add(handOf(entry));
				off = max(off, distance(man.at, lens.place([-sign * 1.7115, .324])));
			}
			// In 0.93 he eased from the true box to his path over the first 3 m. Compare in the same moving camera.
			const here = lens.place(man.p), box = lens.place([-sign * .978, .324]), u = max(0, 1 - gap(man.p, man.start) / 3), k = u * u * (3 - 2 * u);
			const old = { x: here.x + k * (box.x - here.x), y: here.y + k * (box.y - here.y) };
			if (last) {
				extra = max(extra, distance(man.at, last) - distance(old, before));
				steps++;
			}
			last = man.at;
			before = old;
		}
	}
	return [seen.size === 2 && steps > 0 && off < .001 && extra <= 2, `${[...seen]}: ${off.toFixed(3)} px off center, ${steps} steps, at most ${extra.toFixed(3)} px more`];
});

// ---- L4: which way a batter faces in the box ----
held("L4 a batter in the box faces the plate, in a play's first picture and between plays", ALL, (world, entry, say, note) => {
	const { bases, outs } = entry.before, toPlate = batSign(entry.side, entry.slot);   // toward first base's side is 1
	const still = world.PlayTimeline.standing({ bases, outs, half: entry.side, batter: entry.slot }, world.TL.PlayCount.COUNT_PARK);
	for (const [when, play] of [["as the play begins", timeline(world, entry)], ["between plays", still]]) {
		const { face } = world.Tell.men({ play, t: 0, batting: entry.side }).list.find((man) => man.runs && !man.from);
		if (gap(face, [toPlate, 0]) > 1e-6) say(`he faces ${face.map((v) => v.toFixed(2))} ${when}, not ${[toPlate, 0]}`);
		note("batters looked at", 1);
	}
}, ["every batter turned to first base's side", "play-acts", [["PlayHands.bats(play.entry.side, man.slot) ? -PI / 2 : PI / 2", "PI / 2"]]]);

// ---- L5: a left-handed man's picture ----
// The page's own small man with `edits` made in its files, his pieces handed out too, on canvases that keep what is stroked and filled.
const SHOWS = ["page/main/play-figure.js", "return { pose, man: figure,", "return { build, world, flat, pose, man: figure,"];
function smallMan(edits) {
	const pen = () => {
		let path = [];
		const kept = { stroked: [], filled: [], put: [] };
		const g = { save: () => {}, restore: () => {}, setTransform: () => {}, beginPath: () => { path = []; }, moveTo: (x, y) => path.push([[x, y]]), lineTo: (x, y) => path.at(-1).push([x, y]),
			stroke: () => kept.stroked.push(path), fill: () => kept.filled.push(path), drawImage: (sheet) => kept.put.push(sheet) };
		return { g, kept };
	};
	const canvas = () => { const { g, kept } = pen(); return { kept, getContext: () => g }; };
	const around = vm.createContext({ ...page, sin: Math.sin, cos: Math.cos, PI, performance, document: { documentElement: {}, createElement: canvas }, getComputedStyle: () => ({ getPropertyValue: () => "#ffc56e" }) });
	const made = vm.runInContext(`${codeOf(FOLDER, ["page/main/helpers.js", "page/main/drawing.js", "page/main/play-men.js", "page/main/play-figure.js"], [SHOWS, ...edits])}\nplayFigure;`, around);
	// The picture put down for `man`: { body: his faces, shadow: its faces }, each face its corners in shares of his size round his feet.
	const drawn = (man) => {
		const on = pen();
		made.man(on.g, man);
		const { stroked, filled } = on.kept.put[0].kept, open = (faces) => faces.map((face) => face.slice(0, -1));
		return { body: open(stroked[0]), shadow: open(filled.at(-1)) };
	};
	const letGo = (age, left) => { const on = pen(); made.dropped(on.g, { x: 0, y: 0 }, 1, age, left); return on.kept.stroked.flat(2); };
	return { ...made, drawn, letGo };
}
// Two men alike in all but the hand, the left-handed one first, and a pose of theirs.
const PAIRS = [
	["bat", .3, { team: AWAY, runs: true, who: "bat", slot: 0 }, { team: AWAY, runs: true, who: "bat", slot: 1 }],
	["run", 0, { team: AWAY, runs: true, who: "run", slot: 5 }, { team: AWAY, runs: true, who: "run", slot: 6 }],
	["pitch", .3, { team: HOME_SIDE, runs: false, who: "P" }, { team: HOME_SIDE, runs: false, who: "2B" }],
	["ready", 0, { team: AWAY, runs: false, who: "1B" }, { team: AWAY, runs: false, who: "SS" }],
	["throw", .6, { team: AWAY, runs: false, who: "1B" }, { team: AWAY, runs: false, who: "SS" }]];
const STILL = { out: false, carries: false, was: null, wasU: 0, k: 1, steps: 0, stride: 0, speed: 4, way: null, size: 40, at: { x: 0, y: 0 }, alpha: 1 };
const FACES = [[0, 1], [1, 0], [Math.sin(5 * PI / 24), Math.cos(5 * PI / 24)]];   // whole steps of the ways a man is kept turned
const UP = Math.sin(atan2(58, 62));   // the share of a length into the picture that is seen from as high up as the camera
const mark = ([x, y]) => `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`;
const facesOf = (faces, side) => faces.map((face) => face.map(([x, y]) => mark([side * x, y])).sort().join(" ")).sort();
const spanOf = (points) => mark([min(...points.map(([x]) => x)), min(...points.map(([, y]) => y))]) + " " + mark([max(...points.map(([x]) => x)), max(...points.map(([, y]) => y))]);
// What is wrong with the left-handers' pictures: { tried, wrong }.
function mirrored(edits) {
	const small = smallMan(edits), wrong = [];
	let tried = 0;
	const check = (what, ok) => { tried += 1; if (!ok) wrong.push(what); };
	for (const [pose, u, lefty, righty] of PAIRS) for (const face of FACES) {
		const [i, j] = face, L = { ...STILL, ...lefty, pose, u, face }, R = { ...STILL, ...righty, pose, u, face: [-i, j] }, as = `${pose} facing ${face.map((v) => v.toFixed(2))}`;
		const other = small.drawn(R);
		small.drawn({ ...R, face });   // one like him is kept turned the same way, so a picture kept without the hand would be given to the left-hander
		const own = small.drawn(L);
		check(`${as}: his body is not the right-hander's in a mirror`, text(facesOf(own.body, 1)) === text(facesOf(other.body, -1)));
		// His shadow by hand: every corner of his pieces mirrored in his own frame and turned, then thrown by the park's light, which is not mirrored.
		for (const [man, shadow, m] of [[L, own.shadow, -1], [{ ...R, face }, small.drawn({ ...R, face }).shadow, 1]]) {
			const thrown = small.build(man).flatMap(({ points }) => points).map(([x, y, z]) => [m * x * j + y * i + z * .72, -((-m * x * i + y * j) * UP + z * .1)]);
			const corners = shadow.flat(), known = new Set(thrown.map(mark));
			check(`${as}: the ${m < 0 ? "left" : "right"}-handed shadow is not the one his body throws`, corners.length > 0 && corners.every((corner) => known.has(mark(corner))) && spanOf(corners) === spanOf(thrown));
		}
		for (const what of ["throw", "take"]) {
			const mine = small.hand(L, what), his = small.hand(R, what);
			check(`${as}: the ball's "${what}" place is not in the other hand`, gap([mine.x, mine.y], [-his.x, his.y]) < 1e-6);
		}
	}
	for (const age of [0, 150, 300]) {
		const mine = small.letGo(age, true), his = small.letGo(age, false);
		check(`the bat let go ${age} ms ago does not lie on the other side`, mine.length > 0 && text(mine.map(mark)) === text(his.map(([x, y]) => mark([-x, y]))));
	}
	return { tried, wrong };
}
row("L5 a left-handed man is the mirror image of a right-handed one, throws the shadow of that body, has the ball in the other hand and lets his bat go to the other side", () => {
	const now = mirrored([]), caught = [
		["no hand in the key", "mask, tall, PlayHands.left(man)]", "mask, tall]"],
		["the mirror left out of the shadow", "fallen = turned.map(", "fallen = points.map(world({ ...man, runs: true, team: 1, slot: 0 })).map("],
		["the bat let go to the right-hander's side", "const m = PlayHands.sign(left),", "const m = 1,"]].map(([what, ...edit]) => [what, mirrored([["page/main/play-figure.js", ...edit]]).wrong]);
	return [now.tried > 0 && !now.wrong.length && caught.every(([, found]) => found.length),
		[`${now.tried} tried, ${now.wrong.length} wrong${now.wrong.length ? `: ${now.wrong.slice(0, 4).join("; ")}` : ""}`, ...caught.map(([what, found]) => found.length ? `caught "${what}": ${found.length} wrong, first ${found[0]}` : `MISSED "${what}"`)].join(" | ")];
});

// ---- L6: a left-handed man's steps ----
// Facing center field and going toward first base's side, half way through a step his first foot is a whole stride that way in the park.
const STRIDE = .1;
function sidewaysOf(world) {
	const wrong = [];
	for (const [what, pose, man, m] of [["a left-handed first baseman", "ready", { team: AWAY, runs: false, who: "1B" }, -1], ["the left-handed pitcher", "ready", { team: HOME_SIDE, runs: false, who: "P" }, -1],
		["a left-handed runner", "run", { team: AWAY, runs: true, who: "run", slot: 0 }, -1], ["a right-handed first baseman", "ready", { team: HOME_SIDE, runs: false, who: "1B" }, 1]]) {
		const going = { ...STILL, ...man, pose, u: 0, steps: .5, speed: 2, way: [1, 0], face: [0, 1] };
		const [to, from] = [STRIDE, 0].map((stride) => world.PlayPoses.posed({ ...going, stride }).feet[0]), moved = [m * (to[0] - from[0]), to[1] - from[1]];
		if (gap(moved, [STRIDE, 0]) > 1e-6) wrong.push(`${what}'s foot goes ${moved.map((v) => v.toFixed(2))}`);
	}
	return wrong;
}
row("L6 a left-handed man's sideways step goes the way he moves", () => {
	const now = sidewaysOf(page), { what, world } = broken(["x not turned for a left-hander", "play-poses", [[" * PlayHands.sign(PlayHands.left(man))", ""]]]), before = sidewaysOf(world);
	return [!now.length && before.length > 0, `4 men${now.length ? `, wrong: ${now.join("; ")}` : ""} | ${before.length ? "caught" : "MISSED"} "${what}": ${before.join("; ")}`];
});

// ---- C46: the foot on first ----
// The box includes empty corners. Cut them off along the two far edges of the top and the two near edges of the sides.
function offBag({ bagBox, bagCorners, BAG }, lens, base, [x, y]) {
	const box = bagBox(lens, base), corners = bagCorners(base), top = corners.map((p) => lens.place(p, BAG.high)), low = corners.map((p) => lens.place(p));
	const outside = (a, b) => ((x - a.x) * (b.y - a.y) - (y - a.y) * (b.x - a.x)) / hypot(b.x - a.x, b.y - a.y);
	return max(0, box.x - x, x - box.x - box.w, box.y - y, y - box.y - box.h, outside(top[0], top[1]), outside(top[1], top[2]),
		outside(top[2], low[2]), outside(low[2], low[3]), outside(low[3], low[0]), outside(low[0], top[0]));
}
const throwsToFirst = (world, entry) => timeline(world, entry).ball.filter((leg) => leg.kind === "throw" && gap(leg.to, world.PlayTimeline.BASES[1]) < .1);
const atTheBag = ALL.filter((entry) => batterOf(entry)?.to === 1 && throwsToFirst(page, entry).length);
const small = smallMan([]), HEEL = .06;   // shares of a man from the foot's center to the edge of the drawn heel, including its ink
held("C46 at the catch of a throw ending the batter's play at first, the taker's back foot touches the bag's top or sides", atTheBag, (world, entry, say, note) => {
	const play = timeline(world, entry), [, FIRST] = world.PlayTimeline.BASES;
	for (const { t1, taker } of throwsToFirst(world, entry)) {
		const { told, lens } = picture(world, entry, play, t1, PHONE), man = told.list.find((one) => one.id === taker);
		const back = world.PlayPoses.posed(man).feet[1], foot = small.flat(man, small.world(man)(back)), off = offBag(world.PlayLabels, lens, FIRST, foot);
		note("px the foot's center lies outside", off);
		if (!(off <= HEEL * man.size)) say(`${taker}'s back foot ${off.toFixed(2)} px from the bag`);
	}
}, ["the taker a step off first", "play-places", [["AT_FIRST = [-.36, 0]", "AT_FIRST = [-1.1, .05]"]]]);

console.log(failures.length ? `FAIL: ${failures.length} of ${passed() + failures.length} rows fail` : `PASS: ${passed()} rows`);
process.exitCode = failures.length ? 1 : 0;

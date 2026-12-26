// One play of the full game's script as a timeline: who runs where, where the ball is, and when each fact becomes true. Pure. Uses tl-play.
// It only builds; what a timeline says at a moment is PlayMoment's. Points are [x, y] in meters from the plate's back point: x toward first
// base's side, y toward center field. Times are ms from the play's start.
//
// A timeline: { dur, contact, pitch (when the bat meets the ball, when the pitch leaves the hand), wide: the ball leaves the infield, entry,
//   ball: [{ t0, t1, from, to, h0, h1 (meters up), peak, kind: "pitch", "ground", "fly", "throw" or "carry" }],
//   runners: [{ slot, from: his base, 0 for the batter, keys: [{ t, p }], end: when he leaves the picture, null when he stays, out, swings }],
//   fielders: { position: keys }, all but the catcher, who would stand on the batter,
//   events: [{ t, what }], in order, by `what`: "leave" { base }, "reach" { base, slot }, "out" { p }, "run" { slot, p }, "gone" { p }: a homer
//     comes down, "call": from here on words and list may tell the result }.
// The script has only a result and a fielder. How deep a ball goes, how high, and every time are guesses, told nowhere as facts.
globalThis.PlayTimeline = (() => {
	"use strict";

	const { EMPTY, OUTS_PER_HALF, HOME_PLATE } = TL.Regulation, { Defense, Field, PlayCount, Units, Vec3 } = TL;
	const flat = ({ x, z }) => [x, 0 - z];
	const at = (meters, degrees) => flat(Field.ground_point(degrees, meters));
	const BASES = Array.from({ length: HOME_PLATE + 1 }, (_, base) => flat(Field.base_pos(base)));   // 0 and 4 are home
	const [HOME, FIRST, SECOND] = BASES;
	const BOX = [-1, .7], OUTSIDE = [.75, .4], SHALLOW = [4, 20];   // the batter's place, where ball four crosses, and what a pop out drifts to
	// Where a ball comes down, [feet, degrees from center], by the kind of play and who fields it. The wall of the park has the last word.
	const FLY = { LF: [275, -21], CF: [330, 5], RF: [275, 21] };
	const LANDS = { "fly out": FLY, "sacrifice fly": FLY,
		single: { LF: [205, -22], CF: [215, 6], RF: [205, 23] }, double: { LF: [300, -36], CF: [330, 14], RF: [300, 36] },
		triple: { LF: [330, -34], CF: [350, 16], RF: [330, 36] }, homer: { LF: [400, -27], CF: [432, 5], RF: [400, 27] } };
	const TAKES = { single: 1, double: 2, triple: 3, homer: HOME_PLATE };   // bases
	// Meters: how far short of the wall a ball in play stops and a fielder does, and how far past it a homer comes down at least.
	const BALL_SHORT = 2, MAN_SHORT = 1, HOMER_PAST = 7;
	const PITCH = 380, CONTACT = 720, PER_BASE = 620, ON_GROUND = PER_BASE + 120, TROT = 440, WALK = 760, THROW = 420;   // ms, the paces by the base
	// ms from the last movement to the end, how much longer with a run, and how long a result stays to be read, a half's last out longer.
	const LAST = 420, RUN_MORE = 1000, READ = 900, READ_THIRD = 1200;

	// The point the share `u` of the way from `a` to `b`.
	const toward = (a, b, u) => a.map((from, i) => from + (b[i] - from) * u);
	const wallAt = ([x, y], park) => park.radius_at(Field.bearing_of(new Vec3(x, 0, -y)));
	// `p`, or the point on its bearing `gap` short of the wall when that is nearer.
	const inside = (p, park, gap) => toward(HOME, p, Math.min(1, (wallAt(p, park) - gap) / Math.hypot(...p)));

	// Where the fielders stand before the pitch, by position, with `bases` and `outs`.
	function spots(bases, outs, park) {
		const { C, ...rest } = Defense.place(PlayCount.situation(bases, outs));
		return Object.fromEntries(Object.entries(rest).map(([position, spot]) => [position, inside(flat(spot), park, MAN_SHORT)]));
	}

	// The play being built: its parts, and the hands that add to them. Every kind of play below is written with these.
	function stage(entry, park) {
		const { before, play, slot: batter } = entry, { kind, fielder } = play, stand = spots(before.bases, before.outs, park);
		const ends = before.outs + play.outs >= OUTS_PER_HALF, counted = play.scored.slice(0, entry.runs);
		const ball = [], runners = [], events = [], fielders = Object.fromEntries(Object.entries(stand).map(([who, p]) => [who, [{ t: 0, p }]]));
		let last = CONTACT;
		const event = (t, what, more = {}) => events.push({ t, what, ...more });
		const until = (t) => { last = Math.max(last, t); };
		const flight = (t0, t1, from, to, more = {}) => ball.push({ t0, t1, from, to, h0: 1, h1: 1.2, peak: 0, kind: "throw", ...more });
		const send = (who, ...keys) => fielders[who].push(...keys.map(([t, p]) => ({ t, p: inside(p, park, MAN_SHORT) })));
		const out = (t, p) => { event(t, "out", { p }); until(t); };
		// The man of slot `slot` goes from base `from` (0: he bats) to base `to`, and is safe. Gives when he is there. A run that does not count
		// is no event, and neither is a base reached as the half ends.
		function run(slot, from, to, t0, pace) {
			const keys = [{ t: t0, p: from ? BASES[from] : BOX }];
			for (let base = from + 1; base <= to; base++) keys.push({ t: t0 + pace * (base - from), p: BASES[base] });
			const { t: there } = keys.at(-1), home = to === HOME_PLATE;
			runners.push({ slot, from, keys, end: home ? there : null, out: false, swings: false });
			if (from && to !== from) event(t0, "leave", { base: from });
			if (home && counted.includes(slot)) event(there, "run", { slot, p: HOME });
			if (!home && to !== from && !ends) event(there, "reach", { base: to, slot });
			until(there);
			return there;
		}
		// He runs for the next base from `t0`, would be there at `there`, and is out at `t`, at `p`. He is gone at `end`.
		function retire(slot, from, { t0, there, t, end, p = BASES[from + 1] }) {
			runners.push({ slot, from, keys: [{ t: t0, p: from ? BASES[from] : BOX }, { t: there, p: BASES[from + 1] }], end, out: true, swings: false });
			if (from) event(t0, "leave", { base: from });
			out(t, p);
		}
		// The base the script leaves the man of `base` on, home when he scored. After the half's last out it leaves nobody on: he stays where he was.
		function goes(slot, base) {
			const to = play.scored.includes(slot) ? HOME_PLATE : play.bases.indexOf(slot) + 1 || (ends ? base : 0);
			if (!to) throw new Error(`${entry.words}: the man on base ${base} is lost`);
			return to;
		}
		// Every man on base goes where the script has him, but the one of slot `taken`, who is put out.
		function others(t0, pace, taken = EMPTY) {
			before.bases.forEach((slot, i) => {
				if (slot !== EMPTY && slot !== taken) run(slot, i + 1, goes(slot, i + 1), t0, pace);
			});
		}
		// The timeline, once everything is on it. `call`: when the result may be told.
		function finish(call, wide = false) {
			const made = events.filter(({ what }) => what === "out").length;
			if (made !== play.outs) throw new Error(`${entry.words}: ${made} out in the picture, ${play.outs} in the game`);
			event(call, "call");
			const told = Math.max(...events.filter(({ what }) => ["call", "out", "run"].includes(what)).map(({ t }) => t));
			const dur = Math.max(last + LAST + (entry.runs ? RUN_MORE : 0), told + (ends ? READ_THIRD : READ));
			return { dur, contact: CONTACT, pitch: PITCH, wide, ball, runners, fielders, events: events.sort((a, b) => a.t - b.t), entry };
		}
		flight(PITCH, CONTACT, stand.P, kind === "walk" ? OUTSIDE : HOME, { h0: 1.7, h1: .9, kind: "pitch" });
		return { entry, kind, fielder, before, batter, park, stand, runners, until, flight, send, event, out, run, retire, others, finish };
	}

	function strikeout({ batter, runners, until, out, others, finish }) {
		const call = CONTACT + 60;
		others(CONTACT, WALK);
		runners.push({ slot: batter, from: 0, keys: [{ t: 0, p: BOX }], end: null, out: true, swings: true });
		out(call, HOME);
		until(CONTACT + 180);
		return finish(call);
	}

	function walk({ batter, run, others, finish }) {
		const off = CONTACT + 160;
		others(off, WALK);
		run(batter, 0, 1, off, WALK);
		return finish(CONTACT + 60);
	}

	// A ball on the ground to an infielder: a ground out, a double play, a fielder's choice or an error.
	function grounder({ kind, fielder, before, batter, stand, flight, send, run, retire, others, finish }) {
		const from = toward(stand[fielder], HOME, .1), off = CONTACT + 60, got = CONTACT + 460, thrown = got + 170, atSecond = got + 420;
		const twice = kind === "double play", taken = twice || kind === "fielder's choice" ? before.bases[0] : EMPTY;
		flight(CONTACT, got, HOME, from, { kind: "ground", h0: .8, h1: .3 });
		send(fielder, [off, stand[fielder]], [got, from]);
		others(off, ON_GROUND, taken);
		if (taken !== EMPTY) {
			const cover = ["1B", "2B"].includes(fielder) ? "SS" : "2B";
			send(cover, [CONTACT + 80, stand[cover]], [atSecond - 60, SECOND]);
			flight(thrown - 40, atSecond, from, SECOND);
			retire(taken, 1, { t0: off, there: atSecond + 100, t: atSecond, end: atSecond + 90 });
		}
		if (kind === "error") {
			flight(got, got + 330, from, toward(from, stand.LF, .12), { kind: "ground", h0: .4, h1: .2 });
			return finish(run(batter, 0, 1, off, ON_GROUND));
		}
		if (kind === "fielder's choice") {
			run(batter, 0, 1, off, PER_BASE + 260);
			return finish(atSecond);
		}
		// The batter at first: the first baseman takes his own ground ball there, any other is thrown.
		const alone = fielder === "1B" && !twice, start = twice ? atSecond + 120 : thrown, caught = alone ? got + 330 : start + 380;
		if (alone) {
			send("1B", [caught, FIRST]);
			flight(got, caught, from, FIRST, { kind: "carry" });
		} else {
			send("1B", fielder === "1B" ? [thrown, from] : [off, stand["1B"]], [caught - 160, FIRST]);
			flight(start, caught, twice ? SECOND : from, FIRST);
		}
		retire(batter, 0, { t0: off, there: caught + 90, t: caught, end: caught + 420 });
		return finish(caught);
	}

	// The wish of LANDS for this play, as [meters, degrees]. A ball no fielder of that table goes for cannot be drawn.
	function wish({ entry, kind, fielder }) {
		const [feet, degrees] = LANDS[kind][fielder] ?? [];
		if (feet === undefined) throw new Error(`${entry.words}: no picture of a ${kind} to "${fielder}"`);
		return [feet / Units.M_TO_FT, degrees];
	}

	function caughtFly(play) {
		const { kind, fielder, batter, park, stand, flight, send, retire, others, finish } = play, pop = kind === "pop out";
		const to = inside(pop ? toward(stand[fielder], SHALLOW, .25) : at(...wish(play)), park, BALL_SHORT), down = CONTACT + (pop ? 1150 : 1300);
		flight(CONTACT, down, HOME, to, { kind: "fly", h1: 1.8, peak: pop ? 24 : 27 });
		send(fielder, [CONTACT + 150, stand[fielder]], [down - 120, to]);
		retire(batter, 0, { t0: CONTACT + 80, there: CONTACT + 1580, t: down, end: down + 200, p: to });
		others(down + 60, PER_BASE);
		return finish(down, !pop);
	}

	function hit(play) {
		const { kind, fielder, batter, park, stand, until, flight, send, run, others, finish } = play, took = TAKES[kind];
		const down = CONTACT + (took === 1 ? 640 : 860), off = CONTACT + 60, to = inside(at(...wish(play)), park, BALL_SHORT);
		const rolls = inside(toward(HOME, to, took === 1 ? 1.098 : 1.1925), park, BALL_SHORT), got = down + (took === 1 ? 380 : 520);
		const back = took === 3 ? 3 : 2, arrives = Math.max(got + THROW, CONTACT + PER_BASE * took + 180);
		flight(CONTACT, down, HOME, to, { kind: "fly", h1: .3, peak: took === 1 ? 7 : 17 });
		flight(down, got, to, rolls, { kind: "ground", h0: .3, h1: .3 });
		send(fielder, [CONTACT + 120, stand[fielder]], [got, rolls]);
		if (back === 2) {
			const cover = fielder === "RF" ? "SS" : "2B";
			send(cover, [CONTACT + 200, stand[cover]], [got, SECOND]);
		}
		flight(arrives - THROW, arrives, rolls, BASES[back], { peak: 3 });
		until(arrives - 120);
		others(off, PER_BASE);
		const there = run(batter, 0, took, off, PER_BASE);
		return finish(took === 1 ? down : there - 160, true);
	}

	function homer(play) {
		const { fielder, batter, park, stand, flight, send, event, run, others, finish } = play, [far, degrees] = wish(play);
		const to = at(Math.max(far, park.radius_at(degrees) + HOMER_PAST), degrees), down = CONTACT + 1050, off = CONTACT + 420;
		flight(CONTACT, down, HOME, to, { kind: "fly", h1: 7, peak: 34 });
		send(fielder, [CONTACT + 200, stand[fielder]], [down - 100, toward(stand[fielder], to, .62)]);
		event(down, "gone", { p: to });
		others(off, TROT);
		run(batter, 0, HOME_PLATE, off, TROT);
		return finish(down - 150, true);
	}

	const DRAWN = { strikeout, walk, "ground out": grounder, "double play": grounder, "fielder's choice": grounder, error: grounder,
		"pop out": caughtFly, "fly out": caughtFly, "sacrifice fly": caughtFly, single: hit, double: hit, triple: hit, homer };
	const NOBODY_FIELDS = ["strikeout", "walk"];

	// The timeline of `entry`, a scripted at-bat of GameScript's log, in `park`: anything with `radius_at(degrees)`, the wall in meters. Throws
	// on a play it cannot draw as the game has it.
	function make(entry, park) {
		const { kind, fielder } = entry.play;
		if (!Object.hasOwn(DRAWN, kind)) throw new Error(`${entry.words}: no picture of a "${kind}"`);
		if (!NOBODY_FIELDS.includes(kind) && (!fielder || fielder === "C")) throw new Error(`${entry.words}: no picture of a ball to "${fielder}"`);
		return DRAWN[kind](stage(entry, park));
	}

	return { make, spots, toward, BASES, BOX };
})();

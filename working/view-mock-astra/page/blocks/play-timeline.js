// One play of the full game's script as a timeline in real seconds: who runs where, where the ball is, and when each fact becomes true. Pure.
// Uses tl-play, motion and play-hands. It only builds; what a timeline says at a moment is PlayMoment's. Points are [x, y] in meters from the plate's back
// point: x toward first base's side, y toward center field. Times are ms from the play's start.
//
// A timeline: { dur, contact, pitch (when the bat meets the ball, when the pitch leaves the hand), sign: when the sign for its runs comes, or null
//   with no run, wide: the ball leaves the infield, entry,
//   ball: [{ t0, t1, from, to, h0, h1 (meters up), peak, kind: "pitch", "ground", "fly", "throw", "carry" or "rest" (it lies still),
//     sender, taker: positions or null }],
//   runners: [{ slot, from: his base, 0 for the batter, to: the base he runs for, keys: [{ t, p }], breaks: when he runs, null when he does not
//     (a batter who has not run stands at bat), there: when he touches base `to`, slide: when he goes down, or null, end: when he leaves the
//     picture, or null, out, outAt, swings }],
//   fielders: { position: keys }, all nine, covers: { position: the base he goes to, 1 to 4 },
//   events: [{ t, what }] as the game has them: "leave" { base }, "reach" { base, slot }, "out" { p }, "run" { slot, p }, "gone" { p }: a homer
//     is down past the wall, "call": from here on words and list may tell the result,
//   bent: [what was made slower than a man would be, so that the script's result stands] }.
// `standing` gives the same form for a moment with no play: everybody at his place, no ball and no events.
// A runner's last key is where he ends, not his base: he runs through it, or round it and back. Keys are close together: speed is in them.
// play.landing, when given, is [feet, degrees from center]. Otherwise depth, like height and timing, is estimated. The numbers are
// real ones: a run home to first of 4.3 s, a throw of about 80 miles an hour, a fly that hangs 4.9 s. On a walk and a homer the game's facts
// come at set moments, before every man is there.
globalThis.PlayTimeline = (() => {
	"use strict";

	const { EMPTY, OUTS_PER_HALF, HOME_PLATE } = TL.Regulation, { Defense, Field, PlayCount, Units, Vec3 } = TL, { along, unit, sub, gap, walker } = Motion;
	const flat = ({ x, z }) => [x, 0 - z], feet = (n) => n / Units.M_TO_FT;
	const at = (meters, degrees) => flat(Field.ground_point(degrees, meters));
	const BASES = Array.from({ length: HOME_PLATE + 1 }, (_, base) => flat(Field.base_pos(base)));   // 0 and 4 are home
	const [HOME, FIRST, SECOND, THIRD] = BASES, MIDDLE = [0, SECOND[1] / 2];
	const BOX = [-1, .7], CATCHER = [0, -1.2], AT_PLATE = [3.2, 2.8], SHALLOW = [4, 20];   // the batter's place, the catcher's before and after the hit, and what a pop out drifts to
	const OUTSIDE = [.75, .4];   // where ball four crosses, on first base's side of the plate
	// BOX and OUTSIDE are a right-handed batter's. `p`, a place by the plate for him, or the same on the other side of it for a left-handed one.
	const sided = ([x, y], left) => [left ? 0 - x : x, y];
	// In Big park the roof hides the ground just behind home from the picture. So a man who leaves the plate's own places goes out in front of the
	// plate, who backs up home stands in foul ground on first base's side, a scorer comes in a step inside the line, slows past home and turns, and a
	// batter who is out steps out of his box, by who bats, before he goes to his dugout.
	const HOME_IN = [[-3.5, 4.8], HOME], SHORT_OF_HOME = .92;   // the way onto the plate from third; how much of it a man goes who stops short
	const OUT_FRONT = [.4, 1.4], COMES_UP = [OUT_FRONT, AT_PLATE], BACKS_HOME = [11, 4.5], PAST_HOME = [[.35, -.35], [.65, .8], [1.2, 1.85], [2.8, 2.3]], STEPS_OUT = [[-2.2, 2.1], [.2, 1.8]];
	// Where a ball comes down, [feet, degrees from center], by the kind of play and who fields it. The wall of the park has the last word.
	const FLY = { LF: [275, -21], CF: [330, 5], RF: [275, 21] };
	const LANDS = { "fly out": FLY, "sacrifice fly": FLY,
		single: { LF: [205, -22], CF: [215, 6], RF: [205, 23] }, double: { LF: [300, -36], CF: [330, 14], RF: [300, 36] },
		triple: { LF: [330, -34], CF: [350, 16], RF: [330, 36] }, homer: { LF: [400, -27], CF: [432, 5], RF: [400, 27] } };
	const TAKES = { single: 1, double: 2, triple: 3 };   // bases
	// In the air: [ms, meters up at the most]. A single is a low line, the balls that fall for more go higher.
	const HANG = { fly: [4900, 27], pop: [4600, 24], single: [2300, 7], long: [3900, 17], homer: [4300, 34] };
	// Meters: how far short of the wall a ball in play comes down or stops, and a fielder; how near it rolls on a triple; and how far past it a homer
	// comes down at least.
	const BALL_SHORT = 2, MAN_SHORT = 1, ROLL_SHORT = 1.5, HOMER_PAST = 7;
	const PITCH = 1150, CONTACT = PITCH + 410;   // ms. The delivery takes the first 0.9 s of a pitch

	// ---- The ball ----
	const GROUND_MS = 12.6, CHARGES = .07;   // ms a foot, for a ball hit hard on the ground; how far toward the plate he comes for it, in shares of his way there
	const flightOf = (a, b) => { const ft = gap(a, b) * Units.M_TO_FT; return ft * (8.2 + .0115 * ft); };   // ms a throw takes: 0.68 s over 75 feet, 0.83 over 90, 1.14 over 119
	const ROLLS = 13.5, ROLL_ON = 1.2;   // m/s of a ball that has landed in the outfield, and how far it gets, in shares of where it landed
	// From glove to release, ms: with a man to double up, on a plain ground ball, the pivot at second, an outfielder, one with nobody to hurry for.
	const HURRIED = 800, PLAIN = 1200, PIVOT = 650, OUTFIELD = 1000, NO_HURRY = 900;
	const MARGIN = 120;   // ms: the least by which a man is out or safe in the picture
	// A triple. The fielder goes for a spot this share of the way from where it comes down back to where he stood, and turns this long after it is
	// past him. It rolls on at this many m/s. He has it this long after the hit, at the soonest and at the latest. The cut-off man stands this share
	// of the way to third and holds it at the least and at the most this long; nobody who fields or relays a ball holds it longer.
	const CUT_OFF = .25, TURNS_BACK = 250, ROLLS_SLOWING = 9, PICKS_UP = 7000, PICKS_UP_LAST = 8600, RELAY_AT = .55, RELAYS = 700, HOLDS_MOST = 1200;
	// From the turn he runs after it at this pace or better, m/s, but for the last braking and bending down (ms). Where the wall is too near him for
	// that, it comes off the wall and rolls on along it at this many m/s, this many meters at the least and at the most, never past this bearing.
	const RUNS_AFTER = 6, STOOPS = 600, ROLLS_ALONG = 6, ALONG_LEAST = 8, ALONG_MOST = 18, FAIR = 44;
	const STEP_IN = 2;   // meters an outfielder steps into the throw to the cut-off man
	const OUTFIELDERS = ["LF", "CF", "RF"], COMES_IN = .15, GIVES_WAY = 3;   // under a pop up: how much of their way to it outfielders come in, and the pitcher's few steps, m
	// A pitch the batter does not hit: where it ends and when, the catcher's on strikes, outside the plate on ball four.
	const MISSED = { strikeout: [CATCHER, CONTACT + 30], walk: [OUTSIDE, CONTACT] };
	// Then, ms from the plate: when it is told; how long the catcher pulls it in; when the batter turns away on strikes, and goes on ball four; and
	// on a walk when a base is left, when the next one is the man's, and when a man forced in has scored.
	const CALLED = 60, PULLS_IN = 120, TURNS_AWAY = 450, BALL_FOUR = 350, LEFT = 400, REACHED = 600, FORCED_IN = 1000;
	// A homer: how soon the outfielder turns back; when he is at the wall, if it is near enough; and how fast he still is as he gets there.
	const TURNS_UP = 150, AT_WALL = 3000, WALL_PACE = 3.5;

	// ---- The men ----   speeds in m/s
	const RUN = 8.7, FIELD = 8.2, JOG = 3.1, WALKS = 1.6;   // a runner's top speed (28.5 feet a second), a fielder's, and going off
	const JOGS_ON = 4, TROT = 6;   // to a base nobody can take from him, and round the bases on a homer
	const LEAD = [0, 11, 14, 9].map(feet), SHUFFLE = 2.8, SHUFFLES = feet(9);   // how far off each base a runner stands, and how he goes farther with the pitch
	const BAT_DOWN = 350, READ = 150, READ_ON_GROUND = 200;   // ms after the hit: the batter's first step, a runner's when he goes anyway, and when he sees it go down
	const FIRST_STEP = 250, OTHERS_STEP = 330, STAND_UP = 450, FOLLOW = 650;   // who fields it, who has another job, the catcher, the pitcher after his follow-through
	const SLIDE = feet(12), THROUGH = feet(21), WIDE = 2.4, TURN = feet(17), SHORT_TURN = feet(8);   // from where he slides, how far he runs past first, how wide he comes round a base, how far past it he looks
	const ASIDE = 2.6, DEEP = feet(40);   // how far from a base a man covers it when no throw comes there; how far behind it, in line with the throw, he backs it up
	const DUGOUT = [[-23, 11], [23, 11]];   // where a man who is out goes, by who bats: away or home
	const READING = 1000, READING_THIRD = 1300, SCORED = 1420;   // ms a result stays to be read, a half's last out does, a run does

	const toward = (a, b, u) => a.map((from, i) => from + (b[i] - from) * u);
	const bearingOf = ([x, y]) => Field.bearing_of(new Vec3(x, 0, -y)), wallAt = (p, park) => park.radius_at(bearingOf(p));
	const behind = (p, from, far = DEEP) => along(p, unit(sub(p, from)), far);   // in line with a throw from `from`, past `p`
	// `p`, or the point on its bearing `short` of the wall when that is nearer. Foul ground has no wall here.
	const inside = (p, park, short) => p[1] <= Math.abs(p[0]) ? p : toward(HOME, p, Math.min(1, (wallAt(p, park) - short) / Math.hypot(...p)));

	// Where the fielders stand before the pitch, by position, with `bases` and `outs`. The catcher is not among them.
	function spots(bases, outs, park) {
		const { C, ...rest } = Defense.place(PlayCount.situation(bases, outs));
		return Object.fromEntries(Object.entries(rest).map(([position, spot]) => [position, inside(flat(spot), park, MAN_SHORT)]));
	}

	// The men of a moment before anything happens, and the hand that puts a man on his base or in the batter's box. Every play starts from this, and
	// `standing` is this with nobody moving. `side`: the team at bat.
	function scene(bases, outs, park, side) {
		const stand = { ...spots(bases, outs, park), C: CATCHER }, men = Object.fromEntries(Object.entries(stand).map(([who, p]) => [who, walker(p)])), runners = [];
		// The man of slot `slot` on base `from`, 0 for the batter: with a lead.
		function man(slot, from) {
			const walk = walker(from ? along(BASES[from], unit(sub(BASES[from + 1], BASES[from])), LEAD[from]) : sided(BOX, PlayHands.bats(side, slot)));
			const it = { slot, from, to: from, keys: walk.keys, walk, breaks: null, there: null, slide: null, end: null, out: false, outAt: null, swings: false };
			runners.push(it);
			return it;
		}
		// The timeline: `more`, and the men as they are by now.
		const timeline = (more) => ({ contact: CONTACT, pitch: PITCH, ...more, runners: runners.map(({ walk, next, ...it }) => it),
			fielders: Object.fromEntries(Object.entries(men).map(([who, { keys }]) => [who, keys])) });
		return { stand, men, man, timeline };
	}

	// The play being built: its parts, and the hands that add to them. Every kind of play below is written with these.
	function stage(entry, park) {
		const { before, play, slot: batter, side } = entry, { kind, fielder } = play, { stand, men, man: placed, timeline } = scene(before.bases, before.outs, park, side);
		const ends = before.outs + play.outs >= OUTS_PER_HALF, counted = play.scored.slice(0, entry.runs);
		const ball = [], events = [], covers = {}, bent = [];
		let last = CONTACT;
		const event = (t, what, more = {}) => events.push({ t, what, ...more }), until = (t) => { last = Math.max(last, t); }, where = (who, t) => men[who].at(t).p;
		const flight = (t0, t1, from, to, more = {}) => ball.push({ t0, t1, from, to, h0: 1, h1: 1.2, peak: 0, kind: "throw", sender: null, taker: null, ...more });
		// `who` goes through `points` from `from` on, and is there at the time this gives.
		const send = (who, from, points, how = {}) => men[who].go(from, points.map((p) => inside(p, park, MAN_SHORT)), { top: FIELD, ...how }).at(-1);
		// `aside`: no throw comes there, so he stands next to the base, toward that point, out of a runner's way.
		const cover = (who, base, from = CONTACT + OTHERS_STEP, { through = [], aside = null, ...how } = {}) => { covers[who] = base; return send(who, from, [...through, aside ? along(BASES[base], unit(sub(aside, BASES[base])), ASIDE) : BASES[base]], how); };
		// He has the ball from `t0` to `t1`, wherever he goes with it.
		const carry = (who, t0, t1) => flight(t0, t1, where(who, t0), where(who, t1), { kind: "carry", h1: 1, sender: who, taker: who });
		// `who` has caught it at `got`: a step toward `to`, and he throws at `release` to `taker`, who is there. Gives when it arrives.
		function throwTo(who, got, release, to, taker, { step = 1.6, peak = 0 } = {}) {
			if (step) send(who, got + 120, [along(where(who, got + 120), unit(sub(to, where(who, got + 120))), step)], { by: release, last: .8 });
			carry(who, got, release);
			const from = where(who, release), there = release + flightOf(from, to);
			flight(release, there, from, to, { sender: who, taker, peak });
			return there;
		}
		const out = (man, t, p) => { man.out = true; man.outAt = t; event(t, "out", { p }); until(t); };

		// ---- Who bats ----
		// The man of the scene, who goes farther off his base as the pitch goes.
		function man(slot, from) {
			const it = placed(slot, from);
			if (from) it.walk.go(PITCH - 330, [along(it.keys[0].p, unit(sub(BASES[from + 1], BASES[from])), SHUFFLES)], { top: SHUFFLE, last: SHUFFLE });
			return it;
		}
		// He runs from `t` to base `to`, touching each on the way. `after`: "stop", "slide", "round" it and come back, run "through", or go "on" along a path given next.
		// Gives when he is there. `turn`: how far he looks past it. `by`: he is not there before that. `top`: his speed.
		function run(it, to, t, after, { turn = TURN, by = null, top = RUN } = {}) {
			it.breaks = t; it.to = to;
			for (let base = it.from + 1; base <= to; base++) {
				const a = BASES[base - 1], b = BASES[base], goes = base < to || after === "round" && base < HOME_PLATE, next = goes ? BASES[base + 1] : along(b, unit(sub(b, a)), 5);
				// He comes at a base he will turn at from outside, to leave it toward the next.
				const line = toward(a, b, .7), wide = goes ? [along(line, unit(sub(toward(a, b, .5), MIDDLE)), WIDE)] : [];
				t = it.walk.go(t, base === HOME_PLATE ? HOME_IN : [...wide, b], { top, last: base < to || after !== "stop" && after !== "slide" ? Infinity : after === "slide" ? 4.5 : 0, then: base === HOME_PLATE ? null : next, by: base === to ? by : null }).at(-1);
				if (base === it.from + 1) it.next = t;   // when he touches the first base he runs for
			}
			it.there = t;
			if (after === "slide") it.slide = it.keys.findLast(({ t: when, p }) => when < t && gap(p, BASES[to]) >= SLIDE).t;
			if (after === "through") {
				const [x, y] = unit(sub(BASES[to], BASES[to - 1]));
				// Past first he bears off into foul ground; past home he slows, and turns before the ground the picture cannot show.
				it.walk.go(t, to === 1 ? [along(BASES[to], unit([x + y * .16, y - x * .16]), THROUGH)] : PAST_HOME, { top });
			}
			if (after === "round") {
				const way = unit(sub(BASES[to + 1], BASES[to])), stops = it.walk.go(t, [along(BASES[to], way, turn)], { top: RUN }).at(-1);
				it.walk.go(stops + 120, [BASES[to]], { top: turn > SHORT_TURN ? JOG * 1.3 : RUN });
			}
			return t;
		}
		const jogsOff = (it, t, round = []) => it.walk.go(t, [...round, DUGOUT[side]], { top: JOG });   // `round`: past whom he goes first
		// The facts of a run that ends safe: the base he left, and the one he is on, or his run. One that does not count is no event, nor is a base
		// reached as the half ends. `left`, `at`: when the game has them, where that is not when he goes and arrives.
		function safe(it, { left = it.breaks, at = it.there } = {}) {
			const { from, to, there, slot } = it, home = to === HOME_PLATE;
			if (from && to !== from) event(left, "leave", { base: from });
			if (home && counted.includes(slot)) event(at, "run", { slot, p: HOME });
			if (home) it.end = there + 1300;
			if (!home && to !== from && !ends) event(at, "reach", { base: to, slot });
			until(at);
			return there;
		}
		// A runner who stays goes back to his base.
		const back = (it) => it.walk.go(CONTACT + READ_ON_GROUND + 250, [BASES[it.from]], { top: JOGS_ON });
		// After the half's last out the script leaves nobody on. The play itself decides how far he runs.
		function goes(slot, base) {
			const to = play.scored.includes(slot) ? HOME_PLATE : play.bases.indexOf(slot) + 1 || (ends ? base : 0);
			if (!to) throw new Error(`${entry.words}: the man on base ${base} is lost`);
			return to;
		}
		// The men on base, the nearest to home first, but the one of slot `taken`.
		const onBase = (taken = EMPTY) => before.bases.map((slot, i) => ({ slot, base: i + 1 })).filter(({ slot }) => slot !== EMPTY && slot !== taken).reverse().map(({ slot, base }) => ({ it: man(slot, base), to: goes(slot, base) }));

		// The timeline, once everything is on it. `call`: when the result may be told.
		function finish(call, wide = false) {
			const made = events.filter(({ what }) => what === "out").length;
			if (made !== play.outs) throw new Error(`${entry.words}: ${made} out in the picture, ${play.outs} in the game`);
			event(call, "call");
			const told = Math.max(...events.filter(({ what }) => ["call", "out", "run"].includes(what)).map(({ t }) => t));
			// The sign for the runs waits until the play is over: every run is in and every throw has arrived. On a walk and a homer nothing is thrown, and
			// a run is in when the game has it, before the man is home.
			const scored = events.filter(({ what }) => what === "run").map(({ t }) => t);
			const sign = scored.length ? Math.max(...scored, ...ball.filter(({ kind }) => kind === "throw").map(({ t1 }) => t1)) : null;
			const dur = Math.max(last + 300, told + (ends ? READING_THIRD : READING), ...(sign === null ? [] : [sign + SCORED]));
			return timeline({ dur, sign, wide, ball, covers, bent, entry, events: events.sort((a, b) => a.t - b.t) });
		}
		const [plate, over] = MISSED[kind] ?? [HOME, CONTACT];
		flight(PITCH, over, stand.P, sided(plate, PlayHands.bats(side, batter)), { h0: 1.7, h1: .9, kind: "pitch", sender: "P", taker: kind in MISSED ? "C" : null });
		return { entry, kind, fielder, before, batter, side, park, stand, ends, ball, until, flight, send, cover, carry, throwTo, where, event, out, man, run, safe, back, goes, jogsOff, onBase, bent, finish };
	}

	// Who takes the throw at second when `fielder` has the ball, and who of the two in the middle is free then.
	const atSecond = (fielder) => ["1B", "2B", "RF"].includes(fielder) ? "SS" : "2B", other = (who) => who === "SS" ? "2B" : "SS";

	// Try each force at full speed, before stretching anybody's time to fit the script. A short feed takes less time to set up
	// than the throw to first. Within a fraction of a stride, keep the ball and step on the bag.
	const CLOSE_CALL = 200;   // ms
	function easiestOut(play, hit, field, receivers) {
		const { before, batter, fielder } = play, choices = [];
		const pickup = field(stage(play.entry, play.park));
		for (const [from, slot] of [batter, ...before.bases].entries()) {
			if (slot === EMPTY) break;
			const base = from + 1, bag = BASES[base], who = receivers[base], trial = stage(play.entry, play.park);
			const runner = trial.run(trial.man(slot, from), base, CONTACT + (from ? 0 : BAT_DOWN), from ? "slide" : "through");
			const got = field(trial, bag), step = trial.cover(fielder, base, got, { last: 4.5 });
			choices.push({ base, who: fielder, margin: runner - step });
			const ready = trial.cover(who, base, CONTACT + FIRST_STEP), stride = Math.min(1.6, gap(hit, bag) / 2);
			if (!stride) continue;
			const flight = flightOf(along(hit, unit(sub(bag, hit)), stride), bag);
			const release = Math.max(pickup + (from ? HURRIED : PLAIN), ready - flight);
			choices.push({ base, who, margin: runner - release - flight, release, stride });
		}
		const best = choices.sort((a, b) => b.margin - a.margin)[0];
		return choices.find(({ who, margin }) => who === fielder && margin >= best.margin - CLOSE_CALL && (margin > 0 || best.margin <= 0)) ?? best;
	}

	// The script has cleared the bases. Run on contact, then ease off at the out. Near a bag there is only room to slow
	// down beyond it. At home use the same turn in front of the roof as a man who scores.
	function runsOn({ event, jogsOff, run }, it, outAt) {
		const base = it.from + 1, bag = BASES[base], way = unit(sub(bag, BASES[it.from])), home = base === HOME_PLATE;
		event(CONTACT, "leave", { base: it.from });
		const there = run(it, base, CONTACT, home ? "through" : "on");
		if (there > outAt && gap(it.walk.at(outAt).p, bag) > THROUGH) {
			it.there = null;
			jogsOff(it, outAt, [along(it.walk.at(outAt).p, way, 5)]);
		} else if (home) jogsOff(it, it.keys.at(-1).t);
		else jogsOff(it, there, [along(bag, way, THROUGH)]);
	}

	// A ball on the ground to an infielder: a ground out, a double play, a fielder's choice or an error.
	function grounder(play) {
		const { kind, fielder, before, batter, stand, ends, until, flight, send, cover, carry, throwTo, out, man, run, safe, back, jogsOff, onBase, bent, event, finish } = play;
		const twice = kind === "double play", force = twice || kind === "fielder's choice", holds = gap(stand["1B"], FIRST) < 1, off = toward(FIRST, SECOND, .15);
		const given = play.entry.play.landing, hit = given ? landing(play) : holds && fielder === "1B" ? off : toward(stand[fielder], HOME, CHARGES);
		const choose = ends && kind === "ground out", second = atSecond(fielder), free = other(second), nobody = before.bases.every((slot) => slot === EMPTY);
		const receivers = [null, fielder === "1B" ? "P" : "1B", second, fielder === "3B" ? free : "3B", "C"];
		// A man taking it himself fields it on the move toward the bag.
		function field(scene, then = null) {
			if (holds) scene.send("1B", PITCH - 150, [off], { top: 3.4 });
			const by = CONTACT + gap(HOME, hit) * Units.M_TO_FT * GROUND_MS;
			const arrives = scene.send(fielder, CONTACT + FIRST_STEP, [hit], { by, last: then ? FIELD : 1.2, then });
			if (given || choose) return Math.max(by, arrives);
			if (arrives > by + 1) throw new Error(`${play.entry.words}: ${fielder} is late`);
			return by;
		}
		const choice = choose ? easiestOut(play, hit, field, receivers) : null;
		const base = choice?.base ?? (force ? 2 : 1), bag = BASES[base], taken = base > 1 ? before.bases[base - 2] : EMPTY;
		const own = choice?.who === fielder, got = field(play, own ? bag : null);
		flight(CONTACT, got, HOME, hit, { kind: "ground", h0: .8, h1: .3, taker: kind === "error" ? null : fielder });

		// Their jobs: a base each, or behind one in line with the throw.
		const first = fielder === "1B" && !twice ? "1B" : receivers[1];
		if (choice && !own) cover(choice.who, base, CONTACT + FIRST_STEP);
		if (base !== 2 || !choice) cover(second, 2, CONTACT + FIRST_STEP, { aside: force ? null : MIDDLE });
		if (first !== fielder && choice?.who !== first) cover(first, 1, CONTACT + (first === "P" ? STAND_UP : OTHERS_STEP), { aside: choice ? SECOND : null });
		if (base !== 3) {
			if (fielder !== "3B") cover("3B", 3, CONTACT + OTHERS_STEP, { aside: MIDDLE });
			else cover(free, 3, CONTACT + OTHERS_STEP, { through: [along(hit, unit(hit), 9)], aside: MIDDLE });
		}
		if (fielder !== "P" && first !== "P" && choice?.who !== "P") send("P", CONTACT + FOLLOW, [[6.5, 13.8]], { top: 5 });   // off the mound toward first, clear of the throws and of the line
		if (nobody) send("C", CONTACT + STAND_UP, [OUT_FRONT, [4.5, 2.6], toward(HOME, FIRST, .62).map((v, i) => v + [1.8, -1.8][i])], { top: 7 });   // he trails the batter and is behind first
		else if (base !== HOME_PLATE) send("C", CONTACT + STAND_UP + 150, COMES_UP, { top: 3 });
		const last = twice ? SECOND : hit, left = hit[0] < 0;
		if (fielder !== "RF") send("RF", CONTACT + OTHERS_STEP, [behind(FIRST, last)]);
		if (fielder !== "CF") send("CF", CONTACT + OTHERS_STEP, [base === 2 && !own ? behind(SECOND, hit) : along(SECOND, [0, 1], DEEP)]);
		if (fielder !== "LF") send("LF", CONTACT + OTHERS_STEP, [left ? along(hit, unit(hit), feet(60)) : along(THIRD, [-.35, .94], DEEP)]);

		const others = onBase(taken);
		if (!ends) for (const { it, to } of others) if (to !== it.from) { run(it, to, CONTACT + READ_ON_GROUND, to === HOME_PLATE ? "through" : "stop"); safe(it); } else back(it);
		const done = (t) => {
			if (ends) for (const { it } of others) runsOn(play, it, t);
			return finish(t);
		};
		const bats = man(batter, 0);
		if (kind === "error") {
			const away = toward(hit, stand.LF, .12);
			flight(got, got + 700, hit, away, { kind: "ground", h0: .4, h1: .2, taker: fielder });
			send(fielder, got + 350, [away], { top: 5 });
			run(bats, 1, CONTACT + BAT_DOWN, "through");
			return finish(safe(bats));
		}
		let caught = got;
		if (choice) {
			if (own) {
				caught = cover(fielder, base, got, { last: 4.5 });
				if (caught > got) carry(fielder, got, caught);
			} else caught = throwTo(fielder, got, choice.release, bag, choice.who, { step: choice.stride });
			send(choice.who, caught + 250, [along(bag, unit(sub(MIDDLE, bag)), 3)], { top: JOG });
			carry(choice.who, caught, caught + READING_THIRD);
			if (base !== 1) {
				const runner = man(taken, base - 1);
				run(runner, base, CONTACT, "slide", { by: caught + MARGIN });
				event(CONTACT, "leave", { base: runner.from });
				out(runner, caught, bag);
				jogsOff(runner, runner.there + 1100);
				until(run(bats, 1, CONTACT + BAT_DOWN, "through"));
				return done(caught);
			}
		}
		if (force) {
			const relay = throwTo(fielder, got, got + HURRIED, SECOND, second), runner = man(taken, 1);
			run(runner, 2, ends && !twice ? CONTACT : CONTACT + READ_ON_GROUND, "slide", { by: relay + MARGIN });
			event(runner.breaks, "leave", { base: 1 });
			out(runner, relay, SECOND);
			jogsOff(runner, runner.there + 1100, [[SECOND[0] + 1.2, SECOND[1] - 3.3]]);   // not through the man who made the pivot
			caught = relay;
			if (!twice) {
				carry(second, relay, relay + 900); send(second, relay + 350, [along(SECOND, [-.5, -.87], 2)], { top: 3 });
				run(bats, 1, CONTACT + BAT_DOWN, "through", { by: relay + MARGIN });
				safe(bats); until(relay + 900);
				return done(relay);
			}
		}
		// At first: the first baseman takes his own ground ball there, any other is thrown. On the pivot he comes across the bag to the side of the mound, out of the slide.
		let there;
		if (choice) there = caught;
		else if (first === fielder) {
			there = send("1B", got + 200, [FIRST], { top: 6 });
			carry("1B", got, there);
		} else if (twice) {
			send(second, caught + 80, [along(SECOND, unit([-1, -.75]), 1.7)], { by: caught + PIVOT });
			there = throwTo(second, caught, caught + PIVOT, FIRST, first, { step: 0 });
		} else there = throwTo(fielder, got, got + PLAIN, FIRST, first);
		const touches = run(bats, 1, CONTACT + BAT_DOWN, "through", { by: there + MARGIN });
		if (touches < there + MARGIN - 1) throw new Error(`${play.entry.words}: the batter would be safe`);
		if (touches > CONTACT + 4400) bent.push(`batter to first in ${((touches - CONTACT) / 1000).toFixed(2)} s`);
		out(bats, there, FIRST);
		if (choice) until(touches);
		jogsOff(bats, bats.keys.at(-1).t + 250);
		if (!choice) {
			send(first, there + 450, [along(FIRST, unit(sub(MIDDLE, FIRST)), 3)], { top: 2.6 });
			carry(first, there, there + 1200);
		}
		return done(there);
	}

	// A wish of LANDS, [meters, degrees].
	const spot = ([far, degrees]) => [feet(far), degrees];
	// The ball of a homer that goes `far` m at `degrees` in `park`: over the wall, however far out that is.
	function overWall([far, degrees], park) {
		const [hang, peak] = HANG.homer, to = at(park ? Math.max(far, park.radius_at(degrees) + HOMER_PAST) : far, degrees);
		return { t0: CONTACT, t1: CONTACT + hang, from: HOME, to, h0: 1, h1: 7, peak, kind: "fly" };
	}
	// The balls of every homer a timeline can draw in `park`, for who has to keep them in view.
	const homerBalls = (park) => Object.values(LANDS.homer).map((wished) => overWall(spot(wished), park));

	// The wish of LANDS for this play, [meters, degrees]. A ball no fielder of that table goes for cannot be drawn.
	function wish({ entry, kind, fielder }) {
		if (entry.play.landing) return spot(entry.play.landing);
		const [far, degrees] = LANDS[kind][fielder] ?? [];
		if (far === undefined) throw new Error(`${entry.words}: no picture of a ${kind} to "${fielder}"`);
		return spot([far, degrees]);
	}
	// Where a ball that stays in the park comes down.
	function landing(play) {
		const point = at(...wish(play));
		return play.entry.play.landing ? point : inside(point, play.park, BALL_SHORT);
	}
	// The two other outfielders: the center fielder is behind any ball, the one of a corner behind him; the far corner comes in behind the bases.
	function outfieldersBackUp({ send, stand }, fielder, spot, aside) {
		for (const who of OUTFIELDERS) if (who !== fielder) {
			const own = Math.sign(stand[who][0] - spot[0]) || 1, near = who === "CF" || fielder === "CF";
			send(who, CONTACT + OTHERS_STEP, [near ? along(along(spot, unit(spot), 13), [own, 0], aside) : along(who === "LF" ? THIRD : FIRST, unit([who === "LF" ? -.3 : .3, 1]), DEEP)]);
		}
	}

	function caughtFly(play) {
		const { kind, fielder, before, batter, stand, ends, until, flight, send, cover, carry, throwTo, out, man, run, safe, jogsOff, onBase, finish } = play, pop = kind === "pop out";
		const given = play.entry.play.landing, to = pop && !given ? toward(stand[fielder], SHALLOW, .25) : landing(play), [hang, peak] = pop ? HANG.pop : HANG.fly;
		const arrives = send(fielder, CONTACT + FIRST_STEP + 50, [to]), down = given ? Math.max(CONTACT + hang, arrives) : CONTACT + hang, nobody = before.bases.every((slot) => slot === EMPTY);
		if (arrives > down) throw new Error(`${play.entry.words}: ${fielder} is late`);
		flight(CONTACT, down, HOME, to, { kind: "fly", h1: 1.8, peak, taker: fielder });

		const second = atSecond(fielder === "CF" ? "LF" : fielder), free = other(second), men = onBase(), scores = men.some(({ to: base }) => base === HOME_PLATE);
		if (fielder !== second) cover(second, 2, CONTACT + OTHERS_STEP, { top: 5.5, aside: MIDDLE });
		cover(fielder === "1B" ? free : "1B", 1, CONTACT + OTHERS_STEP, { top: 5.5, aside: MIDDLE });   // a corner man who has the ball has his base covered by the free man of the middle
		cover(fielder === "3B" ? free : "3B", 3, CONTACT + OTHERS_STEP + 60, { top: 5, aside: MIDDLE });
		const relay = toward(SECOND, to, .45);
		if (!pop) { if (free !== fielder) send(free, CONTACT + OTHERS_STEP, [relay], { top: 6.5 }); outfieldersBackUp(play, fielder, to, 12); }
	else for (const who of OUTFIELDERS.filter((who) => who !== fielder).sort((a, b) => gap(stand[a], to) - gap(stand[b], to)).slice(0, 2)) send(who, CONTACT + OTHERS_STEP, [toward(stand[who], to, COMES_IN)], { top: 5 });   // under a pop up the two nearest come in
		if (nobody) send("C", CONTACT + STAND_UP + 100, [OUT_FRONT, [4.5, 2.6], [8.5, 6]], { top: 3.4 });   // nobody to guard: he goes up the line behind the batter
		else send("C", CONTACT + STAND_UP + 150, COMES_UP, { top: 3 });
		if (scores && fielder !== "P") send("P", CONTACT + FOLLOW, [BACKS_HOME]);
	else if (pop && fielder !== "P") send("P", CONTACT + FOLLOW, [along(stand.P, unit(sub(to, stand.P)), GIVES_WAY)], { top: WALKS });   // a few steps after it, out of the way

		// Before it is caught a runner who will go stands on his base; the others come some way and go back.
		for (const { it, to: base } of men) {
			const from = BASES[it.from];
			if (ends) { it.walk.go(CONTACT + READ, [toward(from, BASES[it.from + 1], it.from + 1 === HOME_PLATE ? SHORT_OF_HOME : .95)], { top: RUN * .8 }); jogsOff(it, down + 250); continue; }
			it.walk.go(CONTACT + READ + 250, base > it.from ? [from] : [toward(from, BASES[it.from + 1], .35)], { top: 4 });
			if (base > it.from) { run(it, base, down + 90, base === HOME_PLATE ? "through" : "stop"); safe(it); } else it.walk.go(down + 100, [from], { top: 5.5 });
		}
		const bats = man(batter, 0), first = run(bats, 1, CONTACT + BAT_DOWN, "round", { turn: feet(34) });
		out(bats, down, to);
		if (first > down) throw new Error(`${play.entry.words}: caught before the batter is at first`);
		jogsOff(bats, down + 260);
		if (pop || given && free === fielder && !scores) { carry(fielder, down, down + 900); return finish(down, false); }
		// He throws it in: home when a man goes there, too late for him; else to the man who came out for it. With a man coming home, at the catch it is
		// only an out: the result is told as he is in.
		const homeAt = men.find(({ to: base }) => base === HOME_PLATE)?.it.there;
		const goal = scores ? HOME : relay, there = scores ? homeAt + MARGIN : 0;
		if (scores) play.cover("C", 4, down - 600, { top: 3, through: [OUT_FRONT] });
		const inHand = throwTo(fielder, down, Math.max(down + NO_HURRY, there - flightOf(to, goal)), goal, scores ? "C" : free, { step: 2, peak: scores ? 5 : 2.5 });
		until(inHand);
		return finish(homeAt ?? down, true);
	}

	// A single or a double rolls on to the man under it. Gives where he picks it up, and when.
	function picksUp({ fielder, park, send, flight }, lands, down) {
		const rolls = inside(toward(HOME, lands, ROLL_ON), park, BALL_SHORT), stops = down + gap(lands, rolls) / ROLLS * 1000;
		const got = Math.max(stops, send(fielder, CONTACT + FIRST_STEP + 50, [rolls], { by: stops, last: 3 }));
		flight(down, got, lands, rolls, { kind: "ground", h0: .3, h1: .3, taker: fielder });
		return { rolls, got };
	}
	// A triple gets past him: it bounces on to just short of the wall, slowing. He went for where he hoped to cut it off, and runs after it; where
	// that is no run, it rolls on along the wall, away from the side he comes from. It lies there until he has it, later when the throws would else be
	// at third before the runner, who is there at `there`. Gives where he picks it up, when, and where the cut-off man stands.
	function pastHim({ entry, fielder, park, stand, send, flight }, lands, down, there) {
		const turn = down + TURNS_BACK, cut = toward(lands, stand[fielder], CUT_OFF), bearing = bearingOf(lands);
		const short = (degrees) => at(park.radius_at(degrees) - ROLL_SHORT, degrees), wall = short(bearing), stops = down + gap(lands, wall) / ROLLS_SLOWING * 1000;
		const relayOf = (spot) => toward(spot, THIRD, RELAY_AT);
		const soonest = (spot) => Math.max(CONTACT + PICKS_UP, there + MARGIN - (OUTFIELD + flightOf(along(spot, unit(sub(relayOf(spot), spot)), STEP_IN), relayOf(spot)) + HOLDS_MOST + flightOf(relayOf(spot), THIRD)));

		const lies = (spot) => stops + gap(wall, spot) / ROLLS_ALONG * 1000, side = Math.sign(bearing - bearingOf(stand[fielder])) || 1;
		const near = (spot) => gap(cut, spot) < RUNS_AFTER * (Math.max(soonest(spot), lies(spot)) - STOOPS - turn) / 1000;   // no run for him
		let rolls = wall;
		for (let on = ALONG_LEAST; on <= ALONG_MOST && near(rolls); on++) {
			const degrees = bearing + side * on / Math.hypot(...wall) * 180 / Math.PI;
			const spot = short(Math.max(-FAIR, Math.min(FAIR, degrees)));
			if (gap(wall, spot) > ALONG_MOST) break;
			rolls = spot;
		}
		const still = lies(rolls), by = Math.max(soonest(rolls), still);
		// Nobody waits longer than this for the runner's sake; behind a wall farther out he has it when he gets there.
		if (soonest(rolls) > CONTACT + PICKS_UP_LAST) throw new Error(`${entry.words}: the runner is too late to be safe`);
		send(fielder, CONTACT + FIRST_STEP + 50, [cut], { by: turn });
		const got = Math.max(by, send(fielder, turn, [rolls], { by, last: 1 }));
		flight(down, stops, lands, wall, { kind: "ground", h0: .3, h1: .1 });
		if (still > stops) flight(stops, still, wall, rolls, { kind: "ground", h0: .1, h1: .1, taker: got > still ? null : fielder });
		if (got > still) flight(still, got, rolls, rolls, { kind: "rest", h0: .1, h1: .1, taker: fielder });
		return { rolls, got, relay: relayOf(rolls) };
	}
	// In to third by way of the cut-off man `free`, who holds it as long as the runner needs to be there first. Gives when the fielder lets go, when
	// the last throw does, and when it is at third.
	function relays({ entry, fielder, throwTo, where }, got, relay, free, there) {
		const lets = got + OUTFIELD, inRelay = throwTo(fielder, got, lets, relay, free, { step: STEP_IN, peak: 3 });
		const release = Math.min(inRelay + HOLDS_MOST, Math.max(inRelay + RELAYS, there + MARGIN - flightOf(where(free, inRelay), THIRD)));
		const inHand = throwTo(free, inRelay, release, THIRD, "3B", { step: 0, peak: 3 });
		if (inHand < there + MARGIN - 1) throw new Error(`${entry.words}: the runner would be out`);
		return { lets, release, inHand };
	}

	function hit(play) {
		const { kind, fielder, batter, until, flight, send, cover, carry, throwTo, where, man, run, safe, onBase, finish } = play, took = TAKES[kind], [hang, peak] = HANG[took === 1 ? "single" : "long"];
		const down = CONTACT + hang, lands = landing(play);
		flight(CONTACT, down, HOME, lands, { kind: "fly", h1: .3, peak });

		const men = onBase(), bats = man(batter, 0), back = took === 3 ? 3 : 2, second = atSecond(fielder), free = other(second), scores = men.filter(({ to }) => to === HOME_PLATE);
		for (const { it, to } of men) { run(it, to, CONTACT + READ, to === HOME_PLATE ? "through" : "round", { turn: to === back ? SHORT_TURN : TURN }); safe(it); }
		const there = run(bats, took, CONTACT + BAT_DOWN, took === back ? "stop" : "round");
		safe(bats);

		const { rolls, got, relay = null } = took === 3 ? pastHim(play, lands, down, there) : picksUp(play, lands, down);
		cover(second, 2, CONTACT + FIRST_STEP + 50, { aside: MIDDLE });
		cover("3B", 3, CONTACT + OTHERS_STEP, { aside: MIDDLE });
		// The other man of the middle goes out to cut off a triple's throw, else out on the line of the throw, a step beside it.
		const line = toward(rolls, BASES[back], .5), beside = unit([-(BASES[back][1] - rolls[1]), BASES[back][0] - rolls[0]]);
		send(free, CONTACT + OTHERS_STEP, [relay ?? along(line, beside, 1.8)]);

		// The throw goes ahead of the batter. It is late for a man who gets that far himself.
		const taker = back === 3 ? "3B" : second;
		let thrown;
		if (relay) thrown = relays(play, got, relay, free, there);
		else {
			const close = took === back ? there + MARGIN : 0, from = along(rolls, unit(sub(BASES[back], rolls)), 2.6);
			const release = Math.max(got + OUTFIELD, close - flightOf(from, BASES[back]));
			thrown = { lets: release, release, inHand: throwTo(fielder, got, release, BASES[back], taker, { step: 2.6, peak: 3 }) };
		}
		const { lets, release, inHand } = thrown;
		// The first baseman goes to the line home, and back to first once the ball is on its way in.
		if (scores.length && fielder !== "LF") { send("1B", CONTACT + OTHERS_STEP, [toward(HOME, rolls, .3)], { top: 6 }); cover("1B", 1, lets + 180, { top: 6, aside: HOME, through: [along(toward(HOME, FIRST, .68), unit(sub(MIDDLE, FIRST)), 2.5)] });   // from below, clear of the batter on his way back to it
		 } else cover("1B", 1, CONTACT + OTHERS_STEP, { aside: MIDDLE });
		send(taker, release - 100, [BASES[back]], { top: 4 });   // onto the base for the throw
		outfieldersBackUp(play, fielder, rolls, 13);
		send("C", CONTACT + STAND_UP + 150, COMES_UP, { top: 3 });
		send("P", CONTACT + FOLLOW, [scores.length ? BACKS_HOME : [-7, 15.5]], { top: scores.length ? 7 : 4 });   // behind home when a man comes in; else off toward third
		send(fielder, lets + 250, [along(where(fielder, lets + 250), unit(sub(relay ?? BASES[back], rolls)), 2)], { top: JOG });
		// He has it, looks at the runners, and walks in with it.
		const walksIn = inHand + 900, on = Math.max(inHand + 1400, scores.length ? Math.max(...scores.map(({ it }) => it.there)) + SCORED : 0);
		send(taker, walksIn, [along(BASES[back], unit(sub(MIDDLE, BASES[back])), 6)], { top: WALKS });
		carry(taker, inHand, walksIn); carry(taker, walksIn, on);
		until(inHand + 500);
		return finish(took === 1 ? down : there, true);
	}

	// Over the wall. The man under it runs back to the wall; the others take a few steps, then stand and watch, and nobody covers a base: no throw
	// comes. Everybody trots round, and the game has the runs the moment the batter is at first.
	function homer(play) {
		const { fielder, batter, park, stand, flight, send, event, man, run, safe, onBase, finish } = play;
		const ball = overWall(wish(play), play.entry.play.landing ? null : park), { to } = ball;
		flight(ball.t0, ball.t1, ball.from, to, ball);
		event(ball.t1, "gone", { p: to });
		send(fielder, CONTACT + TURNS_UP, [to], { by: CONTACT + AT_WALL, last: WALL_PACE });
		for (const who of [...OUTFIELDERS, "2B", "SS"]) if (who !== fielder) send(who, CONTACT + OTHERS_STEP, [toward(stand[who], to, .05)], { top: WALKS });
		// The corner men step back off the base paths, the pitcher off the mound, the catcher out in front of the plate.
		send("1B", CONTACT + OTHERS_STEP, [along(stand["1B"], unit([1, 1]), 3)], { top: WALKS });
		send("3B", CONTACT + OTHERS_STEP, [along(stand["3B"], unit([-1, 1]), 2)], { top: WALKS });
		send("P", CONTACT + FOLLOW, [along(stand.P, unit([-1, -.3]), 2.5)], { top: WALKS });
		send("C", CONTACT + STAND_UP, [OUT_FRONT, [.3, 3.2]], { top: WALKS });

		const men = onBase().map(({ it }) => it), bats = man(batter, 0);
		for (const it of men) run(it, HOME_PLATE, CONTACT + READ, "through", { top: TROT });
		run(bats, HOME_PLATE, CONTACT + BAT_DOWN, "through", { top: TROT });
		for (const it of [...men, bats]) safe(it, { left: bats.next, at: bats.next });
		return finish(bats.next, true);
	}

	// The catcher has a pitch the batter did not hit, and pulls it in.
	function pullsIn({ ball, flight }) {
		const [{ t1, to }] = ball;
		flight(t1, t1 + PULLS_IN, to, CATCHER, { kind: "carry", h0: .9, h1: 1, sender: "C", taker: "C" });
	}

	// Three strikes: the batter turns to his dugout.
	function strikeout(play) {
		const { batter, side, man, onBase, back, jogsOff, out, finish } = play;
		pullsIn(play);
		for (const { it } of onBase()) back(it);
		const bats = man(batter, 0);
		bats.breaks = CONTACT + TURNS_AWAY;
		jogsOff(bats, bats.breaks, [STEPS_OUT[side]]);
		out(bats, CONTACT + CALLED, HOME);
		return finish(CONTACT + CALLED);
	}

	// Four balls: the batter jogs to first and the men he forces jog on. The game has it all before anybody is there.
	function walk(play) {
		const { batter, man, onBase, goes, back, safe, until, finish } = play;
		pullsIn(play);
		for (const { it, to } of [...onBase(), { it: man(batter, 0), to: goes(batter, 0) }]) {
			if (to === it.from) { back(it); continue; }
			it.to = to; it.breaks = CONTACT + BALL_FOUR;
			it.there = it.walk.go(it.breaks, to === HOME_PLATE ? HOME_IN : [BASES[to]], { top: JOGS_ON }).at(-1);
			safe(it, { left: CONTACT + LEFT, at: CONTACT + (to === HOME_PLATE ? FORCED_IN : REACHED) });
		}
		until(CONTACT + FORCED_IN);
		return finish(CONTACT + CALLED);
	}

	// The moment before anything: every fielder at his spot, the catcher, the men on base with their leads, and the batter when there is one
	// (`batter` is his slot, or EMPTY). `half`: who bats.
	function standing({ bases, outs, half, batter }, park) {
		const { man, timeline } = scene(bases, outs, park, half);
		bases.forEach((slot, i) => { if (slot !== EMPTY) man(slot, i + 1); });
		if (batter !== EMPTY) man(batter, 0);
		return timeline({ dur: 0, sign: null, wide: false, ball: [], covers: {}, bent: [], entry: { side: half, before: { half, outs, bases }, play: {} }, events: [] });
	}

	const DRAWN = { strikeout, walk, "ground out": grounder, "double play": grounder, "fielder's choice": grounder, error: grounder, "pop out": caughtFly, "fly out": caughtFly, "sacrifice fly": caughtFly, single: hit, double: hit, triple: hit, homer };
	const NOBODY_FIELDS = ["strikeout", "walk"];

	// The timeline of `entry`, a scripted at-bat of GameScript's log, in `park`: anything with `radius_at(degrees)`, the wall in meters. Throws
	// on a play it cannot draw as the game has it.
	function make(entry, park) {
		const { kind, fielder } = entry.play;
		if (!Object.hasOwn(DRAWN, kind)) throw new Error(`${entry.words}: no picture of a "${kind}"`);
		if (!NOBODY_FIELDS.includes(kind) && (!fielder || fielder === "C")) throw new Error(`${entry.words}: no picture of a ball to "${fielder}"`);
		return DRAWN[kind](stage(entry, park));
	}

	return { make, standing, spots, homerBalls, toward, sided, BASES, BOX };
})();

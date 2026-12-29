// What each man does through a play and why: his poses one after another, the way he faces, and his steps. Read once from the play's timeline.
// Pure. A pose follows from its cause: a glove opens because a ball comes to him, a throw begins only while he has the ball. Uses motion,
// play-hands, play-timeline's form and play-moment.
//
// Acts.of(play): { position, or runner's slot as "r3": { poses: [{ t0, t1, pose, leg }], at(t): { pose, was, k, u, wasU, face, steps, speed,
//   way, stepLong, leg } } }. `was`, `k`: the pose before, and how much of the way to this one he has come; `u`: how far on the pose itself is,
//   0 to 1; `face`, `way`: where he looks and where he goes, [x, y]; `steps`: how many steps he has taken; `speed`: m/s; `stepLong`: m a step;
//   `leg`: the flight of the ball the pose is for, or null.
globalThis.Acts = (() => {
	"use strict";

	const { min, max, atan2, sin, cos, hypot, PI, floor, ceil } = Math, { gap } = Motion, HOME = [0, 0], MOUND = [0, 12];
	const TICK = 20, SMOOTH = 60, PACE = 12;   // ms between two looks at the play; around a moment, for a speed; and looks around it for a pace
	const DELIVERY = 900, FOLLOW = 520, LETS_GO = .6;   // ms of a pitch before and after the ball leaves the hand; and at what share of the pose that is
	const WIND = 330, AFTER = 420, THROWS = .46;   // the same for a throw
	const GLOVE = { scoop: 480, reach: 420, up: 620 }, KEEPS = 240;   // ms before the ball that a glove goes out, by how it comes; and how long it stays at the ball
	const SWING = [-90, 170], RUNS = .9, UP = 620;   // ms round the hit; m/s from which a man runs; ms a man who slid stays down
	const GLIDE = { ready: 220, stand: 260, run: 200, slide: 230, throw: 250, hold: 220, target: 260, scoop: 160, reach: 160, up: 200, crouch: 200, pitch: 200, bat: 200 };   // ms to come into a pose
	const RISES = 420;   // ms out of a crouch or off the ground
	const FLASH = 150;   // a pose shorter than this is none
	const TURNS = 75, FASTEST = 11;   // ms: how soon he has turned; radians a second at the most
	const stepLong = (v) => .5 + .175 * v;   // m: about 2 at a sprint, so 4.3 steps a second

	const clamp = (v) => min(1, max(0, v)), ease = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };
	const turned = (from, to) => { const d = (to - from) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
	const kept = new WeakMap();

	// The man's own movement at every tick: place, speed, way.
	function movement(keys, dur) {
		const n = ceil(dur / TICK) + 2, p = [];
		for (let i = 0, k = 0; i < n + 6; i++) {
			const t = (i - 3) * TICK;
			while (k + 1 < keys.length && keys[k + 1].t <= t) k++;
			const a = keys[k], b = keys[k + 1];
			p.push(!b || t <= a.t ? a.p : [0, 1].map((j) => a.p[j] + (b.p[j] - a.p[j]) * (t - a.t) / (b.t - a.t)));
		}
		return Array.from({ length: n }, (_, i) => { const a = p[i], b = p[i + 6], d = gap(a, b); return { p: p[i + 3], v: d / (2 * SMOOTH) * 1000, way: d > .004 ? [(b[0] - a[0]) / d, (b[1] - a[1]) / d] : null }; });
	}
	const takes = (kind) => kind === "ground" || kind === "rest" ? "scoop" : kind === "fly" ? "up" : "reach";

	// ---- Why he does it ----
	// A fielder's pose at `t`: the first cause that holds. A pitch is no catch of his own kind: the catcher takes it in his crouch.
	function fielding(who, play, legs) {
		const { pitch, contact } = play, thrown = legs.filter(({ kind, sender }) => kind === "throw" && sender === who);
		const caught = legs.filter(({ kind, taker }) => taker === who && kind !== "carry" && kind !== "pitch");
		// From when nobody waits bent for the ball: somebody takes it, or with no ball to field it is over the wall or told.
		const decided = legs.find(({ kind, taker }) => taker && kind !== "pitch")?.t1 ?? play.events.find(({ what }) => what === "gone" || what === "call")?.t ?? Infinity;
		for (const leg of thrown) {
			const got = caught.findLast(({ t1 }) => t1 <= leg.t0);
			if (!got) throw new Error(`${play.entry.words}: ${who} throws a ball he never caught`);
			leg.begins = max(got.t1 + 60, leg.t0 - WIND);
		}
		// When his glove goes out to a ball: a while before it, by how it comes, and to a short throw not before it leaves the hand.
		for (const leg of caught) leg.opens = leg.kind === "throw" ? max(leg.t0, leg.t1 - GLOVE[takes(leg.kind)]) : leg.t1 - GLOVE[takes(leg.kind)];
		return (t, { v }) => {
			if (who === "P" && t < pitch + FOLLOW) return { pose: "pitch" };
			const sent = thrown.find(({ begins, t0 }) => t >= begins && t < t0 + AFTER);
			if (sent) return { pose: "throw", leg: sent };
			const comes = caught.find(({ opens, t1 }) => t >= opens && t < t1 + KEEPS);
			if (comes) return { pose: takes(comes.kind), leg: comes };
			if (who === "C" && t < contact + 130) return { pose: "crouch" };
			const has = legs.find(({ kind, sender, t0, t1 }) => kind === "carry" && sender === who && t >= t0 && t <= t1 + 1) ?? (t > (legs.at(-1)?.t1 ?? Infinity) && legs.at(-1).taker === who);
			if (has) return { pose: v > 2 && !thrown.some(({ t0 }) => t0 > t) ? "run" : "hold" };   // the step into a throw is no run
			if (v > RUNS && t > contact) return { pose: "run" };
			// He is where a throw will come: upright, his glove up for it.
			const next = caught.find(({ kind, t1 }) => kind === "throw" && t1 > t && t > contact);
			if (next) return { pose: "target", leg: next };
			// Bent and ready until it is decided; upright then, and under a fly he waits for.
			return { pose: who === "C" || t > decided || t > contact + 900 && caught.some(({ kind, t1 }) => kind === "fly" && t1 > t) ? "stand" : "ready" };
		};
	}
	// A runner's. A batter who does not run, or not yet, is at bat.
	const running = (man, play) => (t, { v }) => {
		if (!man.from && (man.breaks === null || t < man.breaks)) return { pose: "bat" };
		if (man.slide !== null && t >= man.slide && t < man.there + UP) return { pose: "slide" };
		if (man.from && t < (man.breaks ?? play.contact)) return { pose: "ready" };
		return { pose: v > RUNS ? "run" : "stand" };
	};

	// ---- How far on a pose is ----
	function shareOf({ pose, leg, t0 }, t, play) {
		if (pose === "pitch") return t < play.pitch ? LETS_GO * clamp((t - play.pitch + DELIVERY) / DELIVERY) : LETS_GO + (1 - LETS_GO) * clamp((t - play.pitch) / FOLLOW);
		if (pose === "throw") return t < leg.t0 ? THROWS * clamp((t - leg.begins) / (leg.t0 - leg.begins)) : THROWS + (1 - THROWS) * clamp((t - leg.t0) / AFTER);
		if (pose in GLOVE) return ease((t - leg.opens) / ((leg.t1 - leg.opens) * .8));
		if (pose === "bat") return play.entry.play.kind === "walk" ? 0 : ease((t - play.contact - SWING[0]) / (SWING[1] - SWING[0]));
		return pose === "slide" ? ease((t - t0) / 420) : 0;
	}

	// ---- Where he looks ----
	function lookOf(who, man, play, legs, ballAt) {
		const to = (p, q) => { const d = gap(p, q); return d < .4 ? null : atan2(q[0] - p[0], q[1] - p[1]); }, safe = play.runners.filter(({ out }) => !out);
		// In the box a batter faces the plate: toward first base's side from a right-handed batter's, third base's from a left-handed one's.
		const inBox = man && (PlayHands.bats(play.entry.side, man.slot) ? -PI / 2 : PI / 2);
		return (t, { pose, leg }, { p, v, way }) => {
			const goes = way && atan2(way[0], way[1]);
			if (man) return pose === "bat" ? inBox : pose === "slide" ? null : pose === "ready" ? to(p, MOUND) : pose === "run" ? goes : v > .4 ? null : to(p, ballAt(t));
			if (pose === "pitch") return PI;
			if (who === "C" && t < play.contact) return 0;
			if (pose === "throw") return to(leg.from, leg.to);
			const next = legs.find(({ kind, sender, t0 }) => kind === "throw" && sender === who && t0 > t), has = legs.find(({ kind, sender, t0, t1 }) => kind === "carry" && sender === who && t >= t0 && t < t1);
			// With the ball: first a moment as he caught it, then toward whom he throws to; with nobody to throw to, at the runner nearest to him.
			if (has && next) return t > legs.findLast(({ taker, kind, t1 }) => taker === who && kind !== "carry" && t1 <= t).t1 + 90 ? to(p, next.to) : null;
			if (has) {
				const near = safe.filter(({ end }) => end === null || end > t).map(({ keys }) => PlayMoment.manAt(keys, t).p).sort((a, b) => gap(a, p) - gap(b, p)).find((q) => gap(q, p) > 1.5);
				return pose === "run" ? goes : to(p, near ?? MOUND);
			}
			if (pose === "run" && !(leg && t > leg.t1 - 300)) return goes;
			return to(p, ballAt(t)) ?? (leg ? to(p, leg.from) : null);
		};
	}

	function track(who, keys, man, play, legs, ballAt) {
		const moves = movement(keys, play.dur), cause = man ? running(man, play) : fielding(who, play, legs), poses = [];
		moves.forEach((move, i) => {
			const { pose, leg = null } = cause(i * TICK, move), last = poses.at(-1);
			if (last?.pose === pose && last.leg === leg) last.t1 = (i + 1) * TICK; else poses.push({ t0: i * TICK, t1: (i + 1) * TICK, pose, leg });
		});
		// No flashes between two poses: the one before goes on.
		for (let i = 1; i < poses.length - 1; i++) if (poses[i].t1 - poses[i].t0 < FLASH) { poses[i - 1].t1 = poses[i].t1; poses.splice(i, 1); if (poses[i - 1].pose === poses[i].pose && poses[i - 1].leg === poses[i].leg) { poses[i - 1].t1 = poses[i].t1; poses.splice(i, 1); } i--; }
		const poseAt = (t) => max(0, poses.findLastIndex(({ t0 }) => t0 <= t)), look = lookOf(who, man, play, legs, ballAt);
		// He turns toward what he looks at, the faster the farther, and steps by the ground he covers.
		const face = [], steps = [];
		let to = null, angle = null, taken = 0, rate = 0;
		moves.forEach((move, i) => {
			const t = i * TICK; to = look(t, poses[poseAt(t)], move) ?? to ?? 0;
			angle ??= to;
			const want = turned(angle, to) / TURNS * 1000, wish = max(-FASTEST, min(FASTEST, want)), most = FASTEST * TICK / 90;
			rate += max(-most, min(most, wish - rate)); angle += rate * TICK / 1000; face.push(angle);
			taken += move.v * TICK / 1000 / stepLong(move.v); steps.push(taken);
		});
		// His pace: the speed he has over a while, for what others do about him: a stop or a turn does not change it at once.
		const run = [0];
		for (const { v } of moves) run.push(run.at(-1) + v);
		const pace = moves.map((_, i) => { const from = max(0, i - PACE), to = min(moves.length, i + PACE + 1); return (run[to] - run[from]) / (to - from); });
		function at(t) {
			const i = min(moves.length - 1, max(0, t / TICK)), a = floor(i), b = min(moves.length - 1, a + 1), u = i - a, now = poseAt(t), it = poses[now], before = poses[now - 1], mix = (list) => list[a] + (list[b] - list[a]) * u, q = mix(face);
			// He has come into a pose before the next one begins, else what is left of the way would go by at once; and a glove is out by the time the
			// ball is there.
			const slow = before && it.pose !== "slide" && ["crouch", "slide"].includes(before.pose) ? RISES : GLIDE[it.pose], done = (it.pose in GLOVE ? it.leg.t1 : it.t1) - it.t0;
			const rise = min(slow, max(1, done)), k = before ? ease((t - it.t0) / rise) : 1;
			// His movement as one arrow between the two looks: a man who turns back comes to a stop on the way, and his feet do not leap across.
			const [from, to] = [a, b].map((i) => (moves[i].way ?? [0, 0]).map((c) => c * moves[i].v)), going = [0, 1].map((i) => from[i] + (to[i] - from[i]) * u), speed = hypot(...going);
			return { pose: it.pose, u: shareOf(it, t, play), was: k < 1 ? before.pose : null, wasU: k < 1 ? shareOf(before, it.t0, play) : 0, k, face: [sin(q), cos(q)], steps: mix(steps), speed, pace: mix(pace), way: speed > 0 ? going.map((c) => c / speed) : null, stepLong: stepLong(speed), leg: it.leg };
		}
		return { poses, at };
	}

	function of(play) {
		if (kept.has(play)) return kept.get(play);
		const legs = play.ball.map((leg) => ({ ...leg })), ballAt = (t) => PlayMoment.ballAt(play.ball, t)?.p ?? MOUND, all = {};
		for (const [who, keys] of Object.entries(play.fielders)) all[who] = track(who, keys, null, play, legs, ballAt);
		for (const man of play.runners) all[`r${man.slot}`] = track(null, man.keys, man, play, legs, ballAt);
		kept.set(play, all);
		return all;
	}

	return { of, ease };
})();

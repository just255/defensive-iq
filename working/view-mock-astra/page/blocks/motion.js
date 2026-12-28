// How a man gets from one place to the next: a smooth path, a start that takes its time, a top speed, slower in a turn, braking before he stops.
// Pure. Points are [x, y] in meters, times ms, speeds meters a second. It knows nothing of baseball.
globalThis.Motion = (() => {
	"use strict";

	const { min, max, hypot, abs, sqrt, round } = Math;
	const GETS_GOING = .7, BRAKE = 6.5, TURN = 19;   // s: how slowly he nears his top speed; m/s²: the most he brakes, and leans into a turn
	const STEP = .15, KEY_MS = 40, LEAST = .12;   // m between two points of a path; ms between two keys; m/s, so that nobody needs forever for his last centimeter
	const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], along = (p, way, d) => [p[0] + way[0] * d, p[1] + way[1] * d], gap = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
	const unit = (v) => { const d = hypot(...v); return d < 1e-9 ? null : [v[0] / d, v[1] / d]; };

	// The path through `knots`, begun the way `start` and ended the way `end` when they are given: points about STEP apart, and where on it each knot lies.
	function curve(knots, start, end) {
		const way = knots.map((p, i) => i === 0 ? start ?? unit(sub(knots[1], p)) : i === knots.length - 1 ? end ?? unit(sub(p, knots[i - 1])) : unit(sub(knots[i + 1], knots[i - 1])) ?? unit(sub(p, knots[i - 1])));
		const pts = [knots[0]], at = [0];
		for (let i = 0; i + 1 < knots.length; i++) {
			const [a, b] = [knots[i], knots[i + 1]], long = gap(a, b), n = max(2, round(long / STEP));
			for (let j = 1; j <= n; j++) {
				const u = j / n, v = 1 - u, h = [(1 + 2 * u) * v * v, u * v * v * long, u * u * (3 - 2 * u), -u * u * v * long];
				pts.push([0, 1].map((k) => a[k] * h[0] + way[i][k] * h[1] + b[k] * h[2] + way[i + 1][k] * h[3]));
			}
			at.push(pts.length - 1);
		}
		return { pts, at };
	}

	// The time at each point of a path for a man of top speed `top` who begins at `v0` and is at most `last` fast at its end.
	function timed(pts, { top, v0, last }) {
		const n = pts.length, long = pts.map((p, i) => i ? gap(p, pts[i - 1]) : 0), cap = pts.map((p, i) => {
			if (!i || i === n - 1) return top;
			const a = sub(p, pts[i - 1]), b = sub(pts[i + 1], p), bend = abs(a[0] * b[1] - a[1] * b[0]) / max(1e-9, hypot(...a) * hypot(...b)) / max(1e-6, (long[i] + long[i + 1]) / 2);
			return min(top, sqrt(TURN / max(1e-6, bend)));
		});
		cap[n - 1] = min(cap[n - 1], last);
		for (let i = n - 2; i >= 0; i--) cap[i] = min(cap[i], sqrt(cap[i + 1] ** 2 + 2 * BRAKE * long[i + 1]));
		const speed = [v0], ms = [0];
		for (let i = 1; i < n; i++) {
			const v = speed[i - 1], pull = max(0, (top - v) / GETS_GOING), next = max(LEAST, v > top ? sqrt(max(top * top, v * v - 2 * BRAKE * long[i])) : sqrt(v * v + 2 * pull * long[i]));
			speed.push(max(i === n - 1 ? 0 : LEAST, min(next, max(cap[i], sqrt(max(0, v * v - 2 * BRAKE * 1.6 * long[i]))))));
			ms.push(ms[i - 1] + 2000 * long[i] / max(LEAST, v + speed[i]));
		}
		return { speed, ms };
	}

	// A man who stands at `p` from `t` on. `go` sends him on; what he was to do after its `from` is forgotten, and he keeps his speed and way.
	function walker(p, t = 0) {
		const keys = [{ t, p }], legs = [];
		const at = (when) => {
			const i = keys.findIndex((key) => key.t > when);
			if (i <= 0) return { p: i ? keys.at(-1).p : keys[0].p, v: 0, way: null };
			const [a, b] = [keys[i - 1], keys[i]], u = (when - a.t) / (b.t - a.t), way = unit(sub(b.p, a.p));
			return { p: [0, 1].map((k) => a.p[k] + (b.p[k] - a.p[k]) * u), v: gap(a.p, b.p) / (b.t - a.t) * 1000, way };
		};
		// Off at `from` through `points`. `top`: his speed; `by`: when he wants to be there, at an easier speed if he can; `last`: how fast he still is at
		// the end; `then`: where he goes after it. Gives when he is at each point.
		function go(from, points, { top, by = null, last = 0, then = null }) {
			const here = legs.length && abs(legs.at(-1).end.t - from) < 1 ? legs.at(-1).end : at(from), moves = here.v > .3;
			while (keys.length > 1 && keys.at(-1).t >= from) keys.pop();
			if (keys.at(-1).t < from) keys.push({ t: from, p: here.p });
			points = points.filter((q, i) => gap(q, i ? points[i - 1] : here.p) > .05);
			if (!points.length) return [from];
			const { pts, at: spots } = curve([here.p, ...points], moves ? here.way : null, then && unit(sub(then, points.at(-1)))), v0 = moves ? here.v : 0;
			let run = timed(pts, { top, v0, last });
			if (by !== null && run.ms.at(-1) < by - from) {
				let [slow, fast] = [.4, top];
				for (let i = 0; i < 22; i++) { const mid = (slow + fast) / 2; run = timed(pts, { top: mid, v0, last }); if (run.ms.at(-1) > by - from) slow = mid; else fast = mid; }
			}
			const { ms, speed } = run, total = ms.at(-1);
			for (let when = KEY_MS, i = 1; when < total - KEY_MS / 2; when += KEY_MS) {
				while (ms[i] < when) i++;
				const u = (when - ms[i - 1]) / (ms[i] - ms[i - 1]);
				keys.push({ t: from + when, p: [0, 1].map((k) => pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * u) });
			}
			keys.push({ t: from + total, p: pts.at(-1) });
			legs.push({ end: { t: from + total, p: pts.at(-1), v: speed.at(-1), way: unit(sub(pts.at(-1), pts.at(-2))) } });
			return spots.slice(1).map((i) => from + ms[i]);
		}
		return { keys, at, go };
	}

	return { walker, along, unit, sub, gap };
})();

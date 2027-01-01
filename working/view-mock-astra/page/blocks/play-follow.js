// Which part of the park is in view at a moment of a play. One still view until the bat meets the ball, the same whatever is hit; then one view
// until the ball is fielded, with every runner who matters in it; then a closer one for the throws. Pure: the same moment gives the same view,
// and the projection is handed in: toImage(p, h) is where the field point p, h m up, lies on the whole picture, [x, y] in picture px.
// A view is a crop { x, y, k }: the picture px at the box's left top corner, and CSS px to a picture px. Uses tl-play, motion, play-timeline,
// play-moment, play-acts.
//
// Follow.limits(toImage, width, height, edge): the crop that shows the whole field in a box of `width` by `height` CSS px; no view leaves it.
// Follow.cropAt(play, t, toImage, width, height): the view at `t`.
// Follow.stillAt(play, t, toImage, width, height): one view of the whole of the ball's way and of the men as they are at `t`.
// Follow.glide(from, to, since): on the way from the view `from`, or none, to `to`, `since` ms after it set out. GLIDE_MS: how long that takes.
// Follow.room(behind, sideways, replay): space for the field and names above the joined frame.
globalThis.Follow = (() => {
	"use strict";

	const { BASES } = PlayTimeline, { gap } = Motion, { min, max, sin, cos, sign, PI } = Math, HOME = BASES[0];
	const BEHIND_PLATE = [0, -2.5];   // m: the ground behind the plate that a view of the plate holds
	const CLOSEST = .5, START = .35, OPEN = .3, WIDEST = .18, DEEP = 70;   // CSS px to a picture px; m from the plate from which a fly is followed for itself
	const EDGE = { side: 44, top: 34, bottom: 112 }, KEEP = 26;   // free room round what must be seen; the ball is never closer to an edge than KEEP
	const RAMP = .22, LEAST = 1000, OPENS = 900, STAYS = 700, WORDS = 14;   // share of a move spent getting going, and stopping; ms a move takes at least, the one that begins at the bat, and how long a man who reaches his base stays in view; px more under home plate when a run comes in, for the result's words
	const GOES_BACK = 100, GLIDE_MS = 600;   // ms after a homer is gone that the view goes back to the one every play opens with, where it is as the batter touches first; ms from one step's view to the next
	const FENCE_STEP = 9, CLEARS = 8, ARC = 24;   // degrees between two points of the fence; m: how high a homer's ball is as it goes over; looks along its arc
	const TAKER = 14;   // px more at the foot of a view of the throws (in a relay, of the last one), for the name under who takes it
	const kept = new WeakMap();

	function room(behind, sideways, replay) {
		const foot = behind + (sideways ? 56 : 105);
		// Sideways the two middle infielders stand just behind second, under the three-line sign.
		return { top: sideways ? 80 : 44, foot, most: .44, side: 30, man: 31, words: behind + 47,
			after: { top: replay ? 28 : 52, foot: foot + 8 }, replay };
	}

	// The crop that shows the points `list` ([field point, height]) with the free room round them.
	function around(list, toImage, width, height, { most = CLOSEST, least = WIDEST, high = false, foot = EDGE.bottom, top = EDGE.top, side = EDGE.side } = {}) {
		const q = list.map(([p, h = 0]) => toImage(p, h)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), [a, b, c, d] = [min(...xs), min(...ys), max(...xs), max(...ys)];
		const k = max(least, min(most, (width - 2 * side) / (c - a), (height - top - foot) / (d - b)));
		return { x: (a + c) / 2 - width / 2 / k, y: high ? b - top / k : (b + d) / 2 - (top + (height - top - foot) / 2) / k, k };
	}
	const steps = (a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

	// The fence of the park the timelines are made in, from one corner to the other, on the grass and as high as a homer goes over it, and the whole
	// arc of every homer, so that no box loses the ball at the top.
	function limits(toImage, width, height, edge) {
		const park = TL.PlayCount.COUNT_PARK, corner = TL.Field.FOUL_LINE_DEG;
		const fence = steps(-corner, corner, 2 * corner / FENCE_STEP).flatMap((degrees) => {
			const far = park.radius_at(degrees), a = degrees * PI / 180, p = [far * sin(a), far * cos(a)];
			return [[p], [p, CLEARS]];
		});
		const arcs = PlayTimeline.homerBalls(park).flatMap((ball) => steps(ball.t0, ball.t1, ARC).map(ballAt({ ball: [ball] })));
		return around([[BEHIND_PLATE], ...fence, ...arcs], toImage, width, height, { ...edge?.after, most: Infinity, least: 0 });
	}

	// `view` held inside `outer`, both for a box of `width` by `height`.
	function inside(view, outer, width, height) {
		const k = max(view.k, outer.k), hold = (at, from, size) => min(max(at, from), from + size / outer.k - size / k);
		return { x: hold(view.x, outer.x, width), y: hold(view.y, outer.y, height), k };
	}
	// `u` of the way from one view to another: the corner goes straight, and so does the part of the picture that is in view.
	const between = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, k: 1 / (1 / a.k + (1 / b.k - 1 / a.k) * u) });

	// From 0 to 1: gets going over RAMP, goes on evenly, stops over RAMP.
	function eased(u) {
		const x = min(1, max(0, u)), v = 1 / (1 - RAMP), part = (q) => v * q * q / 2 / RAMP;
		return x < RAMP ? part(x) : x > 1 - RAMP ? 1 - part(1 - x) : v * (x - RAMP / 2);
	}
	const glide = (from, to, since) => from ? between(from, to, eased(since / GLIDE_MS)) : to;

	// What a play's views are about: the flights of the hit, its throws, when it is over the wall, and when it is fielded.
	function factsOf(play) {
		const hit = play.ball.filter((b) => b.t0 >= play.contact && ["fly", "ground", "rest"].includes(b.kind));
		return { hit, throws: play.ball.filter((b) => b.kind === "throw"), gone: play.events.find(({ what }) => what === "gone"), fielded: hit.at(-1)?.t1 };
	}
	const manAt = (man, t) => [PlayMoment.manAt(man.keys, t).p], ballAt = (play) => (t) => { const b = PlayMoment.ballAt(play.ball, t); return [b.p, b.h]; };

	// The views of a play with the time each move to one begins and ends.
	function shotsOf(play, toImage, width, height, edge) {
		const box = (list, how) => around(list, toImage, width, height, { ...edge?.after, ...how }), ball = ballAt(play), { contact } = play;
		const shots = [{ from: 0, to: 0, view: box([[BEHIND_PLATE], [BASES[1]], [BASES[2], 3], [BASES[3]]], { most: START, ...edge }) }];
		// On tall screens keep the plate down by the catcher, leaving the outfield in view.
		if (edge) {
			const first = shots[0].view;
			first.y = min(first.y, toImage(HOME, 0)[1] - (height - edge.foot) / first.k);
		}
		const { hit, throws, gone, fielded } = factsOf(play);
		if (!hit.length) return shots;
		const home = play.runners.filter((r) => !r.out && r.to === 4), foot = (edge?.after.foot ?? EDGE.bottom) + (home.length ? WORDS : 0);
		if (gone) {
			// With the ball to the fence, then back to the whole infield every play opens with: no throw comes, and all who trot are seen to the end.
			const bats = play.runners.find((r) => !r.from), first = play.events.find(({ what }) => what === "call").t, on = steps(gone.t, first).map((t) => manAt(bats, t));
			const under = Object.values(play.fielders).map((keys) => [PlayMoment.manAt(keys, gone.t).p]).sort((a, b) => gap(a[0], gone.p) - gap(b[0], gone.p))[0];
			shots.push({ from: contact, to: contact + OPENS, view: box([...steps(contact + 140, gone.t, 12).map(ball), under, ...on], { most: OPEN, foot }) });
			shots.push({ from: gone.t + GOES_BACK, to: first, view: shots[0].view });   // the view so far holds his way already, so it may take its time
			return shots;
		}
		const caught = hit.length === 1 && hit[0].kind === "fly", end = hit.at(-1).to;
		if (caught && gap(end, HOME) > DEEP) {
			const [x, y] = end;
			// A fly climbs faster than the view may slide: it opens first, then goes close on who catches it, and follows his throw.
			shots.push({ from: contact, to: contact + LEAST, view: box(steps(contact + 140, fielded).map(ball), { most: OPEN, high: true }) });
			shots.push({ from: contact + (fielded - contact) * .4, to: fielded - STAYS, view: box([...steps(contact + (fielded - contact) * .6, fielded).map(ball), [[x - 12, y - 14]], [[x + 12, y - 14]]], { high: true }) });   // `high`: the ball's highest point near the top edge, no sky over it
			// The view of a throw is there by the middle of its flight: from then both men at its far end must be seen.
			for (const leg of throws) shots.push({ from: leg.t0 - 400, to: (leg.t0 + leg.t1) / 2, view: box([[leg.from, 2], [leg.to, 2], [[leg.to[0] - 9, leg.to[1]]], [[leg.to[0] + 9, leg.to[1]]], ...(gap(leg.to, HOME) < 1 ? [[BEHIND_PLATE]] : []), ...play.runners.filter((r) => !r.out && gap(BASES[r.to], leg.to) < 1).flatMap((r) => [manAt(r, leg.t0), manAt(r, min(play.dur, r.there + STAYS))])], { most: OPEN, foot: foot + TAKER }) });
			return shots;
		}
		// Until it is fielded: the ball's way, and all who run.
		const out = sign(end[0]), taker = gap(end, HOME) > 50 ? [[[end[0] + 5 * out, end[1] + 11], 3.5]] : [];   // who comes in for it, whole
		const running = steps(contact, fielded).flatMap((t) => play.runners.map((r) => manAt(r, t)));
		// A batter still on his way when the ball is fielded stays until he is at his base: with the throws, or with no throw from the first.
		const going = play.runners.filter((r) => !r.from && !r.out && r.there > fielded).flatMap((r) => [manAt(r, fielded), manAt(r, r.there)]);
		shots.push({ from: contact, to: contact + OPENS, view: box([...steps(contact, fielded, 12).map(ball), ...taker, ...running, [BASES[2], 3.5], ...(throws.length ? [] : going)], { foot }) });
		if (!throws.length) return shots;
		const runsTo = (base) => play.runners.filter((r) => gap(BASES[r.to], base) < 1);
		if (throws.length > 1 && play.entry.play.kind !== "double play") {
			// By way of a cut-off man: each throw with its two ends and the runner it is after, the last one with his base.
			const base = throws.at(-1).to, after = runsTo(base);
			throws.forEach((leg, i) => {
				const from = i ? throws[i - 1].t1 : fielded, last = i === throws.length - 1;
				const near = after.flatMap((r) => steps(from, last ? min(play.dur, r.there + STAYS) : leg.t1).map((t) => manAt(r, t)));
				shots.push({ from, to: max(from + LEAST, leg.t0), view: box([[leg.from, 2], [leg.to, 2], ...(last ? [[base, 2]] : []), ...near], { foot: foot + (last ? TAKER : 0) }) });
			});
			return shots;
		}
		// For the throws: the ends of each, who runs to one of them until he is there and a little past it, and the whole way of a run that comes in.
		const near = throws.flatMap((leg) => runsTo(leg.to).flatMap((r) => [manAt(r, leg.t0), manAt(r, min(play.dur, r.there + STAYS))]));
		const list = [...throws.map((leg) => [leg.to, 2]), ...going, ...(throws.length > 1 ? [] : [[throws[0].from, 2], ...taker]), ...near, ...home.flatMap((r) => [...steps(fielded, r.there).map((t) => manAt(r, t)), [BEHIND_PLATE]])];   // the first of two throws is short: the ball itself stays in, its thrower need not
		const goes = throws.length > 1 ? throws[0].t0 - 150 : fielded;   // with two throws it goes along with the first, not before it
		shots.push({ from: goes, to: max(goes + LEAST, throws[0].t1), view: box(list, { foot: foot + TAKER }) });
		return shots;
	}

	function cropAt(play, t, toImage, width, height, edge) {
		let made = kept.get(play);
		if (made?.width !== width || made.height !== height || made.edge !== edge) kept.set(play, made = { edge, width, height, outer: limits(toImage, width, height, edge), shots: shotsOf(play, toImage, width, height, edge) });
		let view = made.shots[0].view;
		for (const shot of made.shots.slice(1)) view = between(view, shot.view, eased((t - shot.from) / (shot.to - shot.from)));
		// The ball in play stays in the picture, whatever the views give.
		const { gone } = factsOf(play), ball = t >= play.contact && !(gone && t >= gone.t) && PlayMoment.ballAt(play.ball, t);
		// As the sign drops, keep the glove clear too, including between throws.
		const holder = edge && !gone && t >= play.contact && Tell.ballWith(play, t).holder;
		if (ball || holder) {
			const point = holder ? toImage(PlayMoment.manAt(play.fielders[holder], t).p, 0) : toImage(ball.p, ball.h);
			const call = edge?.replay ? play.events.at(-1)?.t : play.events.find(e => e.what === "call")?.t;
			const top = edge && t >= call ? (holder ? 104 : 80) : KEEP;
			const [x, y] = point, sx = (x - view.x) * view.k, sy = (y - view.y) * view.k, dx = sx - min(width - KEEP, max(KEEP, sx)), dy = sy - min(height - (edge?.words ?? KEEP + 40), max(top, sy));
			view = { x: view.x + dx / view.k, y: view.y + dy / view.k, k: view.k };
		}
		return inside(view, made.outer, width, height);
	}

	// With no ball hit it is the view every play starts with.
	function stillAt(play, t, toImage, width, height, edge) {
		const { hit, throws, gone } = factsOf(play);
		if (!hit.length) return cropAt(play, 0, toImage, width, height, edge);
		const there = play.runners.filter(({ end }) => end === null || t <= end).map((r) => manAt(r, t));
		const fields = [...new Set(play.ball.filter((b) => b.t0 >= play.contact).flatMap(({ sender, taker }) => [sender, taker]).filter(Boolean))].map((who) => [PlayMoment.manAt(play.fielders[who], t).p]);
		const way = steps(play.contact, gone ? gone.t : play.dur, 24).map(ballAt(play)), ends = throws.flatMap((leg) => [[leg.from], [leg.to]]);
		return inside(around([[HOME], [BEHIND_PLATE], ...way, ...ends, ...there, ...fields, ...(gone ? [[BASES[1]]] : [])], toImage, width, height, { ...edge?.after, top: edge ? 94 : EDGE.top, least: 0 }), limits(toImage, width, height, edge), width, height);
	}

	return { cropAt, stillAt, limits, glide, room, GLIDE_MS };
})();

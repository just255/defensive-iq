// Whose name shows on the picture of a play, when, and at which place by him it stands. Worked out once per play, box size and set of visible panels.
// Pure: the projection and the measure of a text are handed in. Uses motion's form of point, play-timeline, play-tell, play-places,
// play-follow, play-names, play-hands.
//
// PlayLabels.of(play, { toImage, width, height, measure(text, px): its width in CSS px, names: { day, own: his saved name or nothing } }):
//   { holder(t): the position of the one fielder who has a label, who has the ball, "P" before the bat, or null; side(slot, t): "left", "right",
//   "low left", "low right", "upper left", "upper right", "above", "below" or null, where the label of the runner or batter of that slot
//   stands; fielders: { position: fitted "SS Navarro" }; runners: { slot: fitted "LF Lindqvist" }; fitted(text): { text, px, width } }.
// PlayLabels.under(man, textWidth), PlayLabels.beside(man, textWidth, side): the box { x, y, w, h } of a man's label, CSS px: below his feet,
//   at `side`: left or right of his middle, "low" beside his feet, "upper" beside his head, above his head or below his feet; any other throws.
//   `man`: of Tell's list, after PlayPlaces.put. PlayLabels.inside(box, width, height): the box moved into the picture by what is missing.
// PlayLabels.ringOf(man): the ring round who has the ball, { x, y, rx, ry, line }.
// PlayLabels.BAG: a drawn bag's side and height, m. PlayLabels.bagCorners(p, grow): the four corners of the bag at the field point `p`, `grow`
//   times as wide, as field points: left, far, right, near, as seen from behind home. PlayLabels.bagBox(lens, p): the box it takes on the picture.
globalThis.PlayLabels = (() => {
	"use strict";

	const { BASES } = PlayTimeline, { max, min, floor } = Math;
	const SIZES = [11, 10], WIDEST = 96;   // px: a name's type, at most and at least; the longest a name is
	const STAYS = 500, TICK = 20;   // ms a name or its side stays at the least; between two looks at who has the ball
	const HOLD = 4, SAMPLES = 2;   // a runner's side can change at HOLD steps in STAYS, and stands that many of them; looks at the picture in a step
	const NAME_UNDER = .3;   // the share of its box a name may lie on another name at the most, so that both are read
	const BESIDE = .42, UP = .55;   // where a name stands beside a man: from his middle, and above his feet, in shares of his size
	const TALL = 1.05;   // how high a man is drawn above his feet, in shares of his size
	// Where a runner's name can stand, or nowhere: beside his middle, low beside his feet or up beside his head, above his head, below his feet.
	// Of two that cost the same, the first.
	const SIDES = ["left", "right", "above", "below", "low left", "low right", "upper left", "upper right", null];
	// What it costs to lie on something, a px² of it: a man, a bag, a name, or out of sight. In the same measure, what it costs to show no name,
	// to change sides, and for the batter in the box to show it anywhere but on his side away from the plate: left of a right-handed batter, right of
	// a left-handed one.
	const COSTS = { man: 1, base: 1, name: 12, hidden: 3, none: 8000, change: 150, boxed: 40 };

	// A bag as drawn: a square on the grass, turned with the infield. The true one is too small to be seen from up here, so it is drawn ENLARGED times
	// the true side and height: where a meter is 7.7 px, the middle of the plays, it is 12.5 px from corner to corner.
	const { ENLARGED } = PlayPlaces, BAG = { side: .46 * ENLARGED, high: .1 * ENLARGED };
	const bagCorners = ([x, y], grow = 1) => {
		const d = BAG.side * grow * Math.SQRT1_2;   // from the middle to a corner
		return [[x - d, y], [x, y + d], [x + d, y], [x, y - d]];
	};
	// The box a bag takes on the picture, which a name pays for lying on.
	function bagBox(lens, p) {
		const points = [0, BAG.high].flatMap((h) => bagCorners(p).map((corner) => lens.place(corner, h))), xs = points.map(({ x }) => x), ys = points.map(({ y }) => y);
		const x = min(...xs), y = min(...ys);
		return { x, y, w: max(...xs) - x, h: max(...ys) - y };
	}
	const kept = new WeakMap();

	function under(man, textWidth) {
		const { LABEL } = PlayPlaces, w = textWidth + 2 * LABEL.side;
		return { x: man.at.x - w / 2, y: man.at.y + man.size * LABEL.down, w, h: LABEL.high };
	}
	function beside(man, textWidth, side) {
		const { LABEL } = PlayPlaces, w = textWidth + 2 * LABEL.side, h = LABEL.high;
		const left = man.at.x - man.size * BESIDE - w, right = man.at.x + man.size * BESIDE;
		const level = man.at.y - man.size * UP - h / 2, feet = man.at.y - h / 2, over = man.at.y - man.size * TALL - h;
		switch (side) {
			case "left": return { x: left, y: level, w, h };
			case "right": return { x: right, y: level, w, h };
			case "low left": return { x: left, y: feet, w, h };
			case "low right": return { x: right, y: feet, w, h };
			case "upper left": return { x: left, y: over, w, h };
			case "upper right": return { x: right, y: over, w, h };
			case "above": return { x: man.at.x - w / 2, y: over, w, h };
			case "below": return under(man, textWidth);
			default: throw new Error(`No place "${side}" for a label`);
		}
	}
	// Where no side of a runner clears the cards, his name can still stand above one.
	function inside(box, width, height, corners = []) {
		const drawn = { ...box, x: max(0, min(width - box.w, box.x)), y: max(0, min(height - box.h, box.y)) };
		for (const corner of corners) {
			if (drawn.x < corner.x + corner.w && drawn.x + drawn.w > corner.x) drawn.y = min(drawn.y, corner.y - drawn.h);
		}
		return drawn;
	}
	// The ring round who has the ball: its middle, its half width and height, and how wide its line is.
	function ringOf({ at: { x, y }, size, flat }) {
		const rx = size / 2 + 5;
		return { x, y: y - 2, rx, ry: rx * flat + 1, line: 4.2 };
	}
	// A man as a label can lie on him, in parts. The man with the ball must be seen with his ring: no label lies on him or on it, `most` 0, the
	// share of its box that may.
	function body(man) {
		const { at: { x, y }, size } = man, top = y - size * TALL, foot = y + size * .05;
		const figure = (half) => ({ x: x - size * half, y: top, w: 2 * size * half, h: foot - top });
		if (!man.ball) return [{ box: figure(.3), cost: COSTS.man }];
		const ring = ringOf(man), aside = ring.rx + ring.line / 2, up = ring.ry + ring.line / 2;
		return [figure(.36), { x: x - aside, y: ring.y - up, w: 2 * aside, h: 2 * up }].map((box) => ({ box, cost: COSTS.name, most: 0 }));
	}
	// A name's box as another name can lie on it.
	const named = (box) => ({ box, cost: COSTS.name, most: NAME_UNDER });
	const shared = (a, b) => max(0, min(a.x + a.w, b.x + b.w) - max(a.x, b.x)) * max(0, min(a.y + a.h, b.y + b.h) - max(a.y, b.y));

	// A text at 11 px, at 10, or cut with a period.
	const fitter = (measure) => (text) => {
		for (const px of SIZES) {
			const width = measure(text, px);
			if (width <= WIDEST) return { text, px, width };
		}
		const px = SIZES.at(-1);
		let cut = text;
		while (cut.length > 1 && measure(`${cut}.`, px) > WIDEST) cut = cut.slice(0, -1).trimEnd();
		return { text: `${cut}.`, px, width: measure(`${cut}.`, px) };
	};

	// Who has a label for the ball, and from when: the pitcher until the bat or the catch, then who has it; nobody while it is thrown or hit. A
	// name stands STAYS at the least. One that starts with less than that left of the play stays to its end: the ring and the name go together.
	function holders(play) {
		const at = (t) => {
			const { live, holder } = Tell.ballWith(play, t);
			return live?.kind === "pitch" && t < live.t1 ? "P" : holder;
		};
		const changes = [{ t: 0, who: at(0) }];
		for (let t = TICK; t <= play.dur; t += TICK) {
			const who = at(t), last = changes.at(-1);
			if (who === last.who || last.who !== null && t - last.t < STAYS) continue;
			changes.push({ t, who });
		}
		return (t) => changes.findLast((change) => change.t <= t).who;
	}

	// What a name can lie on at `t`: { men: the runners by slot, solid: [{ id, box, cost, most }] }, `most` left out where any share may lie.
	function sceneAt(play, t, { toImage, width, height, room }, holder, fielders, corners) {
		const told = Tell.men({ play, t, batting: play.entry.side }), lens = PlayPlaces.lensOf(Follow.cropAt(play, t, toImage, width, height, room), toImage, room?.man);
		PlayPlaces.put(told, lens);
		const solid = [], men = {}, held = holder(t);
		for (const base of BASES.slice(0, 4)) solid.push({ box: bagBox(lens, base), cost: COSTS.base });
		for (const man of told.list) {
			if (man.alpha <= 0) continue;
			solid.push(...body(man).map((part) => ({ id: man.id, ...part })));
			if (man.runs) men[man.slot] = man;
			else if (man.who === held) solid.push(named(inside(under(man, fielders[held].width), width, height, corners)));
		}
		return { men, solid, corners };
	}

	// What it costs to have the box there: Infinity where, moved into the picture as it is drawn, it lies on more of something than may.
	function price(box, man, scene, width, height, words) {
		const drawn = inside(box, width, height, scene.corners);
		const seen = shared(box, { x: 0, y: 0, w: width, h: height - words });
		return scene.solid.reduce((sum, one) => {
			if (one.id === man.id) return sum;
			const lain = shared(drawn, one.box);
			return lain > box.w * box.h * (one.most ?? 1) ? Infinity : sum + lain * one.cost;
		}, (box.w * box.h - seen + (scene.corners.length ? max(0, box.y - drawn.y) * box.h : 0)) * COSTS.hidden);
	}

	// The place of one name in each step, by the least cost of the whole play; a place stands HOLD steps at the least. From the step `outFrom`
	// on the man is out, and his OUT tag, drawn over the names, stands below him: no name stands there.
	function sidesOf(slot, name, steps, outFrom, width, height, words) {
		// The cheapest way to each end: a place, held for so many steps, HOLD standing for HOLD or more.
		let ends = SIDES.map((side) => ({ side, held: 0, cost: 0, path: [] }));
		for (const [b, step] of steps.entries()) {
			const here = step.filter((scene) => scene.men[slot]);
			// What a step at each place costs, so that STAYS costs what one look at it does.
			const cost = SIDES.map((side) => side === "below" && b >= outFrom ? Infinity : !here.length ? 0 : here.reduce((sum, scene) => {
				const man = scene.men[slot];
				if (side === null) return sum + COSTS.none;
				return sum + price(beside(man, name.width, side), man, scene, width, height, words) + (man.pose === "bat" && side !== (PlayHands.left(man) ? "right" : "left") ? COSTS.boxed : 0);
			}, 0) / here.length / HOLD);
			const next = new Map();
			for (const end of ends) for (const [i, side] of SIDES.entries()) {
				const stays = side === end.side;
				if (!stays && end.held < HOLD) continue;
				const held = stays ? min(HOLD, end.held + 1) : 1, total = end.cost + cost[i] + (stays ? 0 : COSTS.change), key = `${i} ${held}`;
				if (!next.has(key) || total < next.get(key).cost) next.set(key, { side, held, cost: total, path: [...end.path, side] });
			}
			ends = [...next.values()];
		}
		// Nor does the last place stand for less, where the play is long enough.
		return ends.filter(({ held }) => held === min(HOLD, steps.length)).reduce((a, c) => c.cost < a.cost ? c : a).path;
	}

	function work(play, how, corners) {
		const { width, height, measure, names: { day, own, hitter, defense } } = how, batting = play.entry.side, fitted = fitter(measure);
		// A man's one label: where he plays and his name.
		const tagged = (position, name) => fitted(name ? `${position} ${name}` : position);
		const fielders = Object.fromEntries(Object.keys(play.fielders).map((position) => [position, tagged(position, defense ? defense(position) : PlayNames.fielder(1 - batting, position, day, own))]));
		const runners = Object.fromEntries(play.runners.map(({ slot }) => [slot, hitter ? tagged(...hitter(slot)) : tagged(PlayNames.position(batting, slot), PlayNames.batter(batting, slot, own))]));
		const holder = holders(play), long = STAYS / HOLD, count = max(1, floor(play.dur / long)), stepAt = (t) => min(count - 1, floor(t / long));
		// The last step takes what is left over.
		const steps = Array.from({ length: count }, (_, b) => {
			const from = b * long, span = (b === count - 1 ? play.dur : from + long) - from;
			return Array.from({ length: SAMPLES }, (_, i) => sceneAt(play, from + span * (i + .5) / SAMPLES, how, holder, fielders, corners));
		});
		const sides = {};
		for (const { slot, out, outAt } of play.runners) {
			sides[slot] = sidesOf(slot, runners[slot], steps, out ? stepAt(outAt) : count, width, height, how.room?.words ?? 66);
			// The names after this one keep off it.
			steps.forEach((step, b) => {
				const side = sides[slot][b];
				if (side) for (const scene of step) if (scene.men[slot]) scene.solid.push(named(inside(beside(scene.men[slot], runners[slot].width, side), width, height, corners)));
			});
		}
		return { holder, side: (slot, t) => sides[slot][stepAt(t)], fielders, runners, fitted, corners };
	}

	function of(play, how) {
		let made = kept.get(play);
		if (made?.width !== how.width || made.height !== how.height || made.room !== how.room) {
			const { room, width, height } = how;
			made = { room, width, height, corners: room?.corners?.(play.entry) ?? [], layouts: new Map() };
			kept.set(play, made);
		}
		// Side selection and the final move inside the picture use the very same panels.
		const { corners, layouts } = made;
		const visible = corners.reduce((mask, piece, i) => !piece.shown || piece.shown() ? mask | (1 << i) : mask, 0);
		if (!layouts.has(visible)) layouts.set(visible, work(play, how, corners.filter((_, i) => visible & (1 << i))));
		return layouts.get(visible);
	}

	return { of, under, beside, inside, ringOf, BAG, bagCorners, bagBox };
})();

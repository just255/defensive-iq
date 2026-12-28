// Whose name shows on the picture of a play, when, and on which side of him it stands. Worked out once for a play and a size of box, before it
// starts. Pure: the projection and the measure of a text are handed in. Uses motion's form of point, play-timeline, play-tell, play-places,
// play-follow, play-names.
//
// PlayLabels.of(play, { toImage, width, height, measure(text, px): its width in CSS px, names: { day, own: his saved name or nothing } }):
//   { holder(t): the position whose name shows, "P" before the bat, or null; side(slot, t): "left", "right" or null, where the name of the
//   runner or batter of that slot stands; fielders: { position: fitted "SS Navarro" }; runners: { slot: fitted "Navarro" };
//   fitted(text): { text, px, width } }.
// PlayLabels.under(man, textWidth), PlayLabels.beside(man, textWidth, side): the box { x, y, w, h } of a man's label, CSS px: below his feet,
//   beside him. `man`: of Tell's list, after PlayPlaces.put. PlayLabels.inside(box, width, height): the box moved into the picture by what is missing.
globalThis.PlayLabels = (() => {
	"use strict";

	const { BASES } = PlayTimeline, { max, min, floor } = Math;
	const SIZES = [11, 10], WIDEST = 96;   // px: a name's type, at most and at least; the longest a name is
	const STAYS = 500, TICK = 20, SAMPLES = 4;   // ms a name or its side stays at the least; between two looks at who has the ball; looks at the picture in STAYS
	const BESIDE = .42, UP = .55;   // where a name stands beside a man: from his middle, and above his feet, in shares of his size
	// What it costs to lie on something, a px² of it: a man, a bag, a position's label, a name, or out of sight. In the same measure, what it
	// costs to show no name, to change sides, and for the batter in the box to show it right of him.
	const COSTS = { man: 1, base: 1, position: 1.5, name: 12, hidden: 3, none: 260, change: 90, right: 40 };
	const WORDS_HIGH = 66;   // px: how high the words stand over the picture's foot (styles/plays-from-above.css)
	const BAG = { half: .24, high: .64 };   // a bag as drawn: half its width in shares of the size of a man there, half its height in shares of that
	const kept = new WeakMap();

	function under(man, textWidth) {
		const { LABEL } = PlayPlaces, w = textWidth + 2 * LABEL.side;
		return { x: man.at.x - w / 2, y: man.at.y + man.size * LABEL.down, w, h: LABEL.high };
	}
	function beside(man, textWidth, side) {
		const { LABEL } = PlayPlaces, w = textWidth + 2 * LABEL.side;
		return { x: side === "right" ? man.at.x + man.size * BESIDE : man.at.x - man.size * BESIDE - w, y: man.at.y - man.size * UP - LABEL.high / 2, w, h: LABEL.high };
	}
	const inside = (box, width, height) => ({ ...box, x: max(0, min(width - box.w, box.x)), y: max(0, min(height - box.h, box.y)) });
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

	// Who is named for the ball, and from when: the pitcher until the bat or the catch, who has it, and who takes a throw.
	function holders(play) {
		const at = (t) => {
			const { live, holder } = Tell.ballWith(play, t);
			if (!live || live.kind === "pitch" && t < live.t1) return "P";
			return holder ?? (live.kind === "throw" ? live.taker : null);
		};
		const changes = [{ t: 0, who: at(0) }];
		for (let t = TICK; t <= play.dur; t += TICK) {
			const who = at(t), last = changes.at(-1);
			if (who !== last.who && t - last.t >= STAYS && play.dur - t >= STAYS) changes.push({ t, who });
		}
		return (t) => changes.findLast((change) => change.t <= t).who;
	}

	// What a name can lie on at `t`: { men: the runners by slot, solid: [{ id, box, cost }] }.
	function sceneAt(play, t, { toImage, width, height, measure }, holder, fielders) {
		const told = Tell.men({ play, t, batting: play.entry.side }), lens = PlayPlaces.lensOf(Follow.cropAt(play, t, toImage, width, height), toImage);
		PlayPlaces.put(told, lens);
		const solid = [], men = {}, held = holder(t);
		for (const base of BASES.slice(0, 4)) {
			const { x, y } = lens.place(base), r = lens.size(base) * BAG.half;
			solid.push({ box: { x: x - r, y: y - r * BAG.high, w: 2 * r, h: 2 * BAG.high * r }, cost: COSTS.base });
		}
		for (const man of told.list) {
			if (man.alpha <= 0) continue;
			const { at: { x, y }, size } = man;
			solid.push({ id: man.id, box: { x: x - size * .3, y: y - size * 1.05, w: size * .6, h: size * 1.1 }, cost: COSTS.man });
			if (man.runs) men[man.slot] = man;
			else solid.push({ box: under(man, man.who === held ? fielders[man.who].width : measure(man.who, PlayPlaces.LABEL.font)), cost: man.who === held ? COSTS.name : COSTS.position });
		}
		return { men, solid };
	}

	// What it costs to have the box there.
	function price(box, man, scene, width, height) {
		const team = Follow.teamLabel(width, height);
		const seen = shared(box, { x: 0, y: 0, w: width, h: height - WORDS_HIGH }) - shared(box, { x: team.left, y: height - team.bottom - team.height, w: team.width, h: team.height });
		return scene.solid.reduce((sum, one) => one.id === man.id ? sum : sum + shared(box, one.box) * one.cost, (box.w * box.h - seen) * COSTS.hidden);
	}

	// The side of one name in each block, by the least cost of the whole play.
	function sidesOf(slot, name, blocks, width, height) {
		const SIDES = ["left", "right", null];
		let best = SIDES.map(() => ({ cost: 0, path: [] }));
		for (const [b, block] of blocks.entries()) {
			const here = block.filter((scene) => scene.men[slot]);
			const cost = SIDES.map((side) => !here.length ? 0 : here.reduce((sum, scene) => {
				const man = scene.men[slot];
				if (side === null) return sum + COSTS.none;
				return sum + price(beside(man, name.width, side), man, scene, width, height) + (side === "right" && man.pose === "bat" ? COSTS.right : 0);
			}, 0) / here.length);
			best = SIDES.map((side, i) => {
				const from = best.map((one, j) => ({ cost: one.cost + (b && i !== j ? COSTS.change : 0), path: one.path })).reduce((a, c) => c.cost < a.cost ? c : a);
				return { cost: from.cost + cost[i], path: [...from.path, side] };
			});
		}
		return best.reduce((a, c) => c.cost < a.cost ? c : a).path;
	}

	function work(play, how) {
		const { width, height, measure, names: { day, own } } = how, batting = play.entry.side, fitted = fitter(measure);
		const fielders = Object.fromEntries(Object.keys(play.fielders).map((position) => [position, fitted(`${position} ${PlayNames.fielder(1 - batting, position, day, own)}`)]));
		const runners = Object.fromEntries(play.runners.map(({ slot }) => [slot, fitted(PlayNames.batter(batting, slot, own))]));
		const holder = holders(play), count = max(1, floor(play.dur / STAYS));
		// The last block takes what is left over, so that no side shows for less than STAYS.
		const blocks = Array.from({ length: count }, (_, b) => {
			const from = b * STAYS, span = (b === count - 1 ? play.dur : from + STAYS) - from;
			return Array.from({ length: SAMPLES }, (_, i) => sceneAt(play, from + span * (i + .5) / SAMPLES, how, holder, fielders));
		});
		const sides = {};
		for (const { slot } of play.runners) {
			sides[slot] = sidesOf(slot, runners[slot], blocks, width, height);
			// The names after this one keep off it.
			blocks.forEach((block, b) => {
				const side = sides[slot][b];
				if (side) for (const scene of block) if (scene.men[slot]) scene.solid.push({ box: beside(scene.men[slot], runners[slot].width, side), cost: COSTS.name });
			});
		}
		return { holder, side: (slot, t) => sides[slot][min(count - 1, floor(t / STAYS))], fielders, runners, fitted };
	}

	function of(play, how) {
		let made = kept.get(play);
		if (made?.width !== how.width || made.height !== how.height) kept.set(play, made = { width: how.width, height: how.height, labels: work(play, how) });
		return made.labels;
	}

	return { of, under, beside, inside, BAG };
})();

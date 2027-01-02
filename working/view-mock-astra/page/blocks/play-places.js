// Where each small man of a moment stands on the picture: at the place the field gives him, moved only so far that nobody is on anybody and no
// label is hidden. Pure: the picture is handed in. Uses motion, play-hands, play-timeline, play-acts.
//
// PlayPlaces.lensOf(crop, toImage): { place(p, h): { x, y } in CSS px of the field point p, h m up; meter(p): CSS px a meter is there;
//   flat(p): how flat a circle on the grass looks there; size(p): a man's size there, CSS px }. `crop`: { x, y, k }.
// PlayPlaces.put(told, lens): gives each man of Tell's list `at` { x, y } (his feet), `size`, `flat`, `stride` and, a runner, `ring`.
// PlayPlaces.boxMiddle(left): the field point in the middle of the batter's box of a right-handed or a left-handed batter.
globalThis.PlayPlaces = (() => {
	"use strict";

	const { BASES } = PlayTimeline, { ease } = Acts, { gap } = Motion, { max, min, hypot, abs, PI } = Math;
	const EYE = [0, 58, 62];   // m: where the camera of the plays stands, [x, height, behind the plate]
	const SIZE = 26, AT = 7.6, SHRINK = .3;   // a man's size in px where a meter is AT px, and how much of the distance it follows
	const FLATTEST = .58;   // true would be .34 in center field
	// Shares of a man's size, x right and y down: who covers a bag that a runner comes to stands on one side of it.
	const WITH = [[0, .92], [-1.06, .1], [.58, .2], [1.06, .1]], ON = [[0, 0], [.08, .42], [-.58, .22], [-.08, .42]];
	const BEHIND = [0, -.42], A_LITTLE = .3;   // on a bag: just behind it, so the bag shows in front of him
	const COMING = [[1.2, 0], [0, 0], [.95, .6], [1.2, .3]];   // put out: beside the bag, clear of the throw's way and of the label under who put him out; at first he runs on over it
	const AT_FIRST = [-.36, 0];   // who comes onto first for the throw as the batter's play ends there: his back foot is on the bag and he reaches to the throw
	const MAKES_WAY = 600;   // ms from the contact in which he moves there, so that it is not at once; until then a runner's coming moves him as any other
	const LABEL = { down: .42, high: 14, side: 4.5 };   // how far under a fielder's feet his label starts, in shares of his size: just past a bag he stands behind; px
	const APART = 1.3;   // the first baseman stands this much farther from a runner on first than the others
	const COMES_ONTO = 1;   // m from a bag he does not cover at which it begins to be his
	const RING = .5, RING_IN_BOX = .3;   // a runner's gold ring, in shares of his size; in the box it leaves the plate free
	const ENLARGED = 2.5, BOX_SCALE = 1.75;   // bases and plate, then the boxes, as drawn from above
	const BOX_MIDDLE = [-.978 * BOX_SCALE, .324], PLATE = .216 * ENLARGED, RUBBER = [0, 18];   // m: the middle of a right-handed batter's box; half the plate; the game's pitcher lets go in front of the mound, he stands on it here
	const boxMiddle = (left) => PlayTimeline.sided(BOX_MIDDLE, left);

	function lensOf(crop, toImage, size = SIZE) {
		const place = (p, h = 0) => { const [x, y] = toImage(p, h); return { x: (x - crop.x) * crop.k, y: (y - crop.y) * crop.k }; };
		const meter = ([x, y]) => place([x + 1, y]).x - place([x, y]).x;
		return { place, meter, flat: ([x, y]) => max(FLATTEST, EYE[1] / hypot(EYE[1], EYE[2] + y, x)), size: (p) => size * (meter(p) / AT) ** SHRINK };
	}

	// Everybody's place: on his bag, in his box, and nobody on anybody.
	function put(told, lens) {
		const close = (p, q, far) => ease(1 - gap(p, q) / far), runners = told.list.filter((m) => m.runs), slow = (m) => 1 - ease(m.pace / 5);   // who runs by does not step aside
		const onFirst = (p) => gap(p, BASES[1]) < .1;
		const toFirst = runners.some((r) => !r.from && onFirst(r.goal));   // the batter's play ends on first, safe or out: the same all through it
		// Whether he comes onto the first base bag, from off it, once the ball is in play. Who only started on it, or covers it with no throw to come and
		// stands beside it, does not.
		const comesOntoFirst = (who) => told.play.fielders[who].some((key, i, keys) => key.t > told.play.contact && onFirst(key.p) && !onFirst(keys[i - 1].p));
		for (const man of told.list) {
			const { x, y } = lens.place(man.who === "P" ? man.p.map((v, i) => v + (RUBBER[i] - man.start[i]) * close(man.p, man.start, 4)) : man.p), at = { x, y }, w = man.size = lens.size(man.p);
			man.flat = lens.flat(man.p); man.at = at; man.free = man.runs || man.who === "C" ? 0 : slow(man);   // how much he gives way to others: not at all on his bag, nor at a run
			man.stride = min(.29, man.stepLong * lens.meter(man.p) / PI / w) * min(1, man.speed / .8);   // his feet stay where they step
			const push = ([a, b], k) => { at.x += a * w * k; at.y += b * w * k; };
			if (man.who === "C") push(WITH[0], close(man.p, man.start, 3));
			else if (!man.runs) {
				const i = BASES.findIndex((b, n) => n && n < 4 && gap(b, man.p) < 4.4);
				if (i > 0) {
					// How far the bag is his: all the way when he covers it or plays on it, else by how far he has come onto it, so that it is not his all at once.
					const his = man.covers === i || gap(BASES[i], man.start) < .1 ? 1 : close(man.p, BASES[i], COMES_ONTO);
					man.free *= ease((gap(BASES[i], man.p) - .5) / 1);
					push(BEHIND, his * A_LITTLE * close(man.p, BASES[i], 3));
					const near = his * close(man.p, BASES[i], 4.4);
					const aside = i === 1 && toFirst && comesOntoFirst(man.who) ? ease((told.t - told.play.contact) / MAKES_WAY) : 0;   // how far he has gone over to AT_FIRST
					push(AT_FIRST, near * aside);
					push(WITH[i], near * (1 - aside) * (i === 1 ? APART : 1) * max(0, ...runners.map((r) => r.safe ? close(r.p, BASES[i], 4) * slow(r) * r.alpha : 0)));
				}
			} else {
				const goal = BASES.indexOf(man.goal), coming = close(man.p, man.goal, 5);
				man.ring = RING;
				if (!man.from) {
					const left = PlayHands.left(man), way = PlayHands.sign(left), k = close(man.p, man.start, 3), box = lens.place(boxMiddle(left)), plate = lens.place(BASES[0]), here = lens.place(man.p);
					at.x += (way * min(way * box.x, way * plate.x - PLATE * lens.meter(BASES[0]) - 1.5) - here.x) * k; at.y += (box.y - here.y) * k;   // clear of the plate, on his side of it
					man.ring = RING + (RING_IN_BOX - RING) * k;
				}
				const shared = (b) => max(0, ...told.list.filter((m) => !m.runs && m.who !== "C").map((m) => close(m.p, b, 4)));
				BASES.slice(1, 4).forEach((b, i) => { if (man.safe) { push(BEHIND, A_LITTLE * close(man.p, b, 3)); push(ON[i + 1], close(man.p, b, 4) * shared(b) * slow(man)); } });
				if (goal > 0 && !man.safe) push(COMING[goal % 4], coming);
			}
		}
		// A man who plays behind first or third stands a step toward second, so that his label is not on the bag.
		for (const man of told.list) if (man.free) for (const [n, way] of [[1, -1], [3, 1]]) {
			const bag = lens.place(BASES[n]), low = abs(man.at.y + man.size * LABEL.down + LABEL.high / 2 - bag.y), aside = (man.at.x - bag.x) * way, FREE = 21;
			if (aside > -FREE && aside < FREE) man.at.x += man.free * way * (FREE - aside) * ease((24 - low) / 9) * ease((aside + FREE) / 8);
		}
		// A fielder whose label a runner would hide stands clear of him.
		for (const a of told.list) if (a.free) for (const r of runners) {
			const side = a.start[0] < r.start[0] ? -1 : 1, aside = (a.at.x - r.at.x) * side, top = a.at.y + a.size * LABEL.down, over = min(top + LABEL.high - r.at.y + r.size * 1.05, r.at.y + r.size * .35 - top), ROOM = 30;
			if (aside < ROOM) a.at.x += a.free * side * (ROOM - aside) * ease((aside + ROOM) / ROOM) * ease(over / 12) * slow(r) * r.alpha;   // to the side he came from, so he never changes over
		}
		// Who plays beside a bag that another man comes to cover makes room, so that his label is clear of the other's ring.
		for (const b of told.list) for (const bag of BASES.slice(1, 4)) if (!b.runs && b.covers !== null && gap(BASES[b.covers], bag) < .1) for (const a of told.list) if (a !== b && a.free) {
			const side = a.start[0] < bag[0] ? -1 : 1, aside = (a.at.x - lens.place(bag).x) * side, dy = abs(a.at.y - b.at.y), ROOM = 54;
			if (aside < ROOM) a.at.x += a.free * side * (ROOM - aside) * ease((aside + ROOM) / ROOM) * close(b.p, bag, 8) * ease((44 - dy) / 14);
		}
		// A runner who comes right through a man's place pushes him by nothing there, so that he is not thrown from one side to the other.
		for (let round = 0; round < 6; round++) for (const a of told.list) for (const b of told.list) {
			if (a === b || !a.free) continue;   // only a fielder who is not at a bag gives way
			const dx = a.at.x - b.at.x, dy = (a.at.y - b.at.y) / a.flat, d = hypot(dx, dy) || 1, least = (a.size + b.size) / 2 + (b.waits ? 9 : 3);
			if (d < least) { const k = (least - d) * a.free * (1 - .5 * b.free) * (b.runs ? slow(b) * ease(d / least) : 1) * b.alpha; a.at.x += dx / d * k; a.at.y += dy / d * k * a.flat; }
		}
	}

	return { lensOf, put, EYE, LABEL, boxMiddle, ENLARGED, BOX_SCALE };
})();

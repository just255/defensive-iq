// Every way one of his at-bats can end in the full game, with every legal place the runners can finish. The scripts are proven over all
// of them (full-game-walk.mjs), and the page logs an ending that is not one. His ball is played by the page's physics, so nothing here says
// which is likely. Pure. Uses tl-play.
globalThis.GameEndings = (() => {
	"use strict";

	const { EMPTY, EMPTY_BASES, OUTS_PER_HALF: OUTS } = TL.Regulation;
	const KINDS = ["out", "double play", "triple play", "walk", "single", "double", "triple", "homer", "error", "fielder's choice", "sacrifice"];

	// [{ kind, homer, outs: made, scored: [slots], bases }] for the man in slot `batter`, with `outs` out and `bases`.
	function every(outs, bases, batter) {
		const runners = [3, 2, 1].filter((base) => bases[base - 1] !== EMPTY).map((base) => ({ slot: bases[base - 1], from: base }));
		const all = [...runners, { slot: batter, from: 0 }], found = new Map();
		const add = (kind, made, scored, after) => {
			const end = { kind, homer: kind === "homer", outs: made, scored, bases: outs + made >= OUTS ? [...EMPTY_BASES] : after };
			found.set(JSON.stringify([kind, made, scored, end.bases]), end);
		};
		// Lead man first: nobody passes the man ahead, two men never share a base, nobody goes back. 0 is out, 4 is home.
		(function place(i, ahead, dest) {
			if (i < all.length) {
				for (let base = Math.max(all[i].from, 1); base <= 4; base++) {
					if (base === 4 ? ahead === 4 : base < ahead) {
						place(i + 1, base, [...dest, base]);
					}
				}
				return place(i + 1, ahead, [...dest, 0]);
			}
			const made = dest.filter((base) => base === 0).length, his = dest.at(-1), scored = all.filter((_, n) => dest[n] === 4).map((man) => man.slot);
			if (outs + made > OUTS) {
				return;
			}
			const after = [...EMPTY_BASES];
			all.forEach((man, n) => { if (dest[n] >= 1 && dest[n] <= 3) after[dest[n] - 1] = man.slot; });
			const third = outs + made === OUTS;
			// With the third out on a hit or on a runner, the men ahead may or may not have scored in time.
			const put = (kind) => { for (let n = third ? 0 : scored.length; n <= scored.length; n++) add(kind, made, scored.slice(0, n), after); };
			if (his === 0 && made === 1) {
				add("out", 1, third ? [] : scored, after);
				if (!third && runners[0]?.from === 3 && dest[0] === 4) {
					add("sacrifice", 1, scored, after);
				}
			}
			if (made === 2) {
				put("double play");
			}
			if (made === 3) {
				put("triple play");
			}
			if (his >= 1 && his < 4 && made === 0) {
				add("error", 0, scored, after);
			}
			// A forced third out counts no run; a tagged one keeps those already in.
			if (his >= 1 && his <= 2 && made === 1) {
				put("fielder's choice");
			}
			if (made <= 1) {
				for (const [kind, least] of [["single", 1], ["double", 2], ["triple", 3]]) {
					if (his === 0 || his >= least && his < 4) {
						put(kind);
					}
				}
			}
			if (made === 0 && dest.every((base) => base === 4)) {
				add("homer", 0, scored, after);
			}
		})(0, 4, []);
		const walk = TL.Bases.award_first(bases, batter);
		add("walk", 0, walk.scored, walk.bases);
		return [...found.values()];
	}

	// Whether `play` ({ outs, scored, bases }) is one of them: the same outs, the same men scored in any order, the same men on base.
	function covers(outs, bases, batter, play) {
		const key = (end) => JSON.stringify([end.outs, [...end.scored].sort((a, b) => a - b), end.bases]), wanted = key(play);
		return every(outs, bases, batter).some((end) => key(end) === wanted);
	}

	return { KINDS, every, covers };
})();

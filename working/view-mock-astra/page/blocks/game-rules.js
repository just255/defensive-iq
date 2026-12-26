// The rules of one scripted game (Work the Count's full game). Pure: no page, no clock, no random draw. Uses tl-play.
// A scripted result is a code and a fielder's number: "1B7" is a single to left, "GO6" a ground out to short. What it does
// depends on the outs and runners it meets, so it is legal in every branch, and its words say what happened, not the code:
// "DP6" with nobody on first is a plain ground out.
globalThis.GameRules = (() => {
	"use strict";

	const { EMPTY, EMPTY_BASES, OUTS_PER_HALF: OUTS } = TL.Regulation;
	const INNINGS = 9, ORDER = 9;
	// Running speeds, 0 to 99: a man slower than SLOW_BELOW stops at third on a single, one of FAST_FROM or more takes the extra base.
	const SLOW_BELOW = 40, FAST_FROM = 75;
	const CODES = ["K", "PO", "F", "GO", "RO", "DP", "FC", "BB", "1B", "2B", "3B", "HR", "E"];
	const PLACES = { 1: "the mound", 2: "the catcher", 3: "first", 4: "second", 5: "third", 6: "short", 7: "left", 8: "center", 9: "right" };
	const AWAY = 0, HOME = 1;   // the halves, and each team's place in `runs` and `up`

	function parse(token) {
		const code = CODES.find((c) => token === c || token.startsWith(c) && /^[1-9]$/.test(token.slice(c.length)));
		if (!code) {
			throw new Error(`unknown result "${token}"`);
		}
		return { code, place: PLACES[token.slice(code.length)] ?? "" };
	}

	// What the result `token` does with `outs` out and `bases` (slots) for the man in slot `batter`; `speedOf(slot)` is a runner's
	// speed, and a result that asks for one he does not have throws. Gives a play: { outs: made on it, scored: [slots], bases, homer, words }.
	function resolve(token, outs, bases, batter, speedOf) {
		const { code, place } = parse(token), [first, second, third] = bases, on = (slot) => slot !== EMPTY;
		const speed = (slot) => {
			const rated = speedOf(slot);
			if (!Number.isFinite(rated)) {
				throw new Error(`the man in slot ${slot} has no running speed`);
			}
			return rated;
		};
		const to = (word) => `${word}${place && ` to ${place}`}`;
		const scored = [], after = [...EMPTY_BASES];
		const put = (slot, base) => {
			if (!on(slot)) {
				return;
			}
			if (base > 3) {
				scored.push(slot);
			} else {
				after[base - 1] = slot;
			}
		};
		// The third out ends the half: nobody scores on a scripted out that makes it.
		const done = (made, words) => outs + made >= OUTS ? { outs: made, scored: [], bases: [...EMPTY_BASES], homer: false, words }
			: { outs: made, scored, bases: after, homer: code === "HR", words };
		const move = (from3, from2, from1) => { put(third, from3); put(second, from2); put(first, from1); };
		// Only a man with every base behind him full has to run.
		const forced = () => {
			const push2 = on(first) && on(second), push3 = push2 && on(third);
			move(push3 ? 4 : 3, push2 ? 3 : 2, 2);
		};
		const groundOut = () => { forced(); return done(1, to("Ground out")); };
		switch (code) {
			case "K": move(3, 2, 1); return done(1, "Strikeout");
			case "PO": move(3, 2, 1); return done(1, to("Pop out"));
			case "F": {
				const tags = on(third) && outs < OUTS - 1;
				move(tags ? 4 : 3, 2, 1);
				return done(1, to(tags ? "Sacrifice fly" : "Fly out"));
			}
			case "GO": return groundOut();
			case "RO": move(4, 3, 2); return done(1, to("Ground out"));
			case "DP":
				if (!on(first) || outs === OUTS - 1) {
					return groundOut();
				}
				put(third, 4); put(second, 3);
				return done(2, "Double play");
			case "FC":
				if (!on(first)) {
					return groundOut();
				}
				put(third, on(second) ? 4 : 3); put(second, 3); put(batter, 1);
				return done(1, to("Fielder's choice"));
			case "BB": forced(); put(batter, 1); return done(0, "Walk");
			case "E": move(4, 3, 2); put(batter, 1); return done(0, to("Safe on an error"));
			case "1B": {
				const stops = on(second) && speed(second) < SLOW_BELOW && outs < OUTS - 1;
				move(4, stops ? 3 : 4, !stops && on(first) && speed(first) >= FAST_FROM ? 3 : 2); put(batter, 1);
				return done(0, to("Single"));
			}
			case "2B": move(4, 4, on(first) && (speed(first) >= FAST_FROM || outs === OUTS - 1) ? 4 : 3); put(batter, 2); return done(0, to("Double"));
			case "3B": move(4, 4, 4); put(batter, 3); return done(0, to("Triple"));
			case "HR": move(4, 4, 4); put(batter, 4); return done(0, to("Home run"));
		}
	}

	const newGame = () => ({ inning: 1, half: AWAY, outs: 0, bases: [...EMPTY_BASES], runs: [0, 0], up: [0, 0], over: false });

	// One finished at-bat folded into the game: `play` is resolve's, or what his own at-bat came to on the field. Gives the game after
	// it and the `runs` that went on the board. A walk-off counts only the runs it needs, except on a homer.
	function fold(game, play) {
		const side = game.half, next = { ...game, runs: [...game.runs], up: [...game.up], bases: [...play.bases] };
		const late = game.inning >= INNINGS, last = side === HOME && late;
		let runs = play.scored.length;
		if (last && !play.homer) {
			runs = Math.min(runs, Math.max(0, game.runs[AWAY] - game.runs[HOME] + 1));
		}
		next.runs[side] += runs;
		next.outs += play.outs;
		next.up[side] = (game.up[side] + 1) % ORDER;
		if (last && next.runs[HOME] > next.runs[AWAY]) {
			next.over = true;
		} else if (next.outs >= OUTS) {
			Object.assign(next, { outs: 0, bases: [...EMPTY_BASES] });
			if (side === AWAY) {
				next.half = HOME;
				next.over = late && next.runs[HOME] > next.runs[AWAY];
			} else if (late && next.runs[AWAY] !== next.runs[HOME]) {
				next.over = true;
			} else {
				Object.assign(next, { half: AWAY, inning: game.inning + 1 });
			}
		}
		return { game: next, runs };
	}

	return { INNINGS, ORDER, AWAY, HOME, parse, resolve, newGame, fold };
})();

// Home Run Derby's rules and records (bb-1629, bb-1637). Pure: the page hands in the storage, and nothing here reads the
// game or the page.
globalThis.Derby = (() => {
	"use strict";

	// The owner's: ten outs; a ball that stays lit from five homers in a row (bb-1645; ten at first) until the streak ends.
	const OUTS = 10, FIRE_AT = 5;
	// How much faster a lit ball leaves the bat. The derby's alone: everywhere else the physics stands.
	const FIRE_EXIT = 1.06;
	const FEET_PER_M = 1 / 0.3048;

	// `changed`: a pitch was thrown to him with a rating other than his own. Such a round is no record and not on the leaderboard.
	const start = (streak = 0) => ({ outs: 0, feet: 0, homers: 0, longest: 0, streak, best: streak, streaks: [], changed: false });
	// The round as a pitch is thrown to a man whose ratings are `changed` or his own. Putting them back later does not undo it.
	const thrown = (round, changed) => ({ ...round, changed: round.changed || changed });
	const over = (round) => round.outs >= OUTS;
	const lit = (round) => !over(round) && round.streak >= FIRE_AT;
	// The round after a swing: a homer of `feet`, or, with none, an out. A pitch taken changes nothing, so it never comes here.
	function swing(round, feet) {
		if (over(round)) return round;
		if (feet > 0) {
			const streak = round.streak + 1;
			return { ...round, feet: round.feet + feet, homers: round.homers + 1, longest: Math.max(round.longest, feet), streak, best: Math.max(round.best, streak) };
		}
		return { ...round, outs: round.outs + 1, streak: 0, streaks: round.streak > 0 ? [...round.streaks, round.streak] : round.streaks };
	}
	// Does a swing for `feet` light the ball? Only the homer that brings the streak to FIRE_AT: one hit while it is lit does not.
	const lights = (round, feet) => !lit(round) && lit(swing(round, feet));
	// Does the next pitch smoke (bb-1664)? Only the one whose homer, of any distance, would light the ball.
	const smokes = (round) => lights(round, 1);

	// When a ball in play is first caught or on the ground, s on the pitch clock: the first 1/60 s where a fielder holds it
	// or it stops falling. A ball off the wall goes on to the ground. With neither, the play's own end.
	function firstTouch(play) {
		let falling = play.sample(play.t_contact).vel.y < 0;
		for (let t = play.t_contact + 1 / 60; t < play.t_end; t += 1 / 60) {
			const { vel, holder } = play.sample(t);
			if (holder || (falling && vel.y >= 0)) return t;
			falling = vel.y < 0;
		}
		return play.t_end;
	}

	// The best of each, over every finished round on this phone, and how often each length of streak has come up.
	const BEST = ["feet", "homers", "longest", "best"];
	// The records `now` with a finished `round` in them.
	function withRound(now, round) {
		const streaks = { ...now.streaks };
		for (const n of round.streaks) streaks[n] = (streaks[n] ?? 0) + 1;
		return { ...now, rounds: now.rounds + 1, streaks, ...Object.fromEntries(BEST.map((name) => [name, Math.max(now[name], round[name])])) };
	}
	// The records in `store` (anything Storage-shaped). Other tabs save there too: see SharedSave. A text that cannot be read is written over
	// by the next round. It has no version number, so a newer page's cannot be told from a damaged one.
	function book(store, key = "count-derby") {
		const records = SharedSave.open({
			load: () => store.getItem(key),
			store: (text) => store.setItem(key, text),
			parse(text) {
				const read = JSON.parse(text);
				return read && ["rounds", ...BEST].every((name) => Number.isFinite(read[name])) && read.streaks ? read : null;
			},
			format: JSON.stringify,
			start: { rounds: 0, feet: 0, homers: 0, longest: 0, best: 0, streaks: {} },
			leaves: () => false,
			unreadable: (error) => console.warn(`The derby's records could not be read (${error.message})`),
			unsaved: (error) => console.warn(`The derby's records were not saved (${error.message})`),
		});
		return {
			get records() { return records.value; },
			// Returns the names of the records this round broke.
			add(round) {
				const before = records.change((now) => withRound(now, round));
				return BEST.filter((name) => round[name] > before[name]);
			}
		};
	}

	return { OUTS, FIRE_AT, FIRE_EXIT, FEET_PER_M, start, thrown, over, lit, swing, lights, smokes, firstTouch, book };
})();

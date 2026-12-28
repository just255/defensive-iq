// What each man of a play does at a moment, read from the timeline and from Acts: where he is, his pose, who holds the ball and who takes it.
// Pure. Uses tl-play, motion, play-timeline, play-moment, play-acts.
globalThis.Tell = (() => {
	"use strict";

	const { BASES } = PlayTimeline, FADE = 250, ON_BASE = .4;   // ms a man takes to leave the picture; m from a bag that is on it

	// Who has the ball at `t`: { live: the flight that has begun last, or undefined; flying: it is on its way, or lies free; holder: the position
	// that has it, "P" before the pitch, null while nobody does }.
	function ballWith({ ball }, t) {
		const live = ball.findLast((leg) => leg.t0 <= t), flying = Boolean(live) && t < live.t1 && live.kind !== "carry";
		return { live, flying, holder: !live ? "P" : flying ? null : live.kind === "carry" ? live.sender : live.taker };
	}

	// Every man of the moment: { list: the fielders and then the runners still on the picture, legs: the ball's flights with their number, live,
	// flying, t, play }. `batting`: the side at bat.
	function men({ play, t, batting }) {
		const acts = Acts.of(play), legs = play.ball.map((leg, i) => ({ ...leg, i })), { live, flying, holder } = ballWith(play, t);
		const fielders = Object.entries(play.fielders).map(([who, keys]) => ({
			...acts[who].at(t), id: who, who, team: 1 - batting, runs: false, p: PlayMoment.manAt(keys, t).p, start: keys[0].p, covers: play.covers[who] ?? null,
			ball: who === holder, waits: flying && live.taker === who, alpha: 1, out: false }));
		const runners = play.runners.filter(({ end }) => end === null || t <= end + FADE).map(({ slot, from, to, keys, end, out, outAt }) => {
			const id = `r${slot}`, act = acts[id].at(t);
			return { ...act, id, who: act.pose === "bat" ? "bat" : "run", team: batting, runs: true, p: PlayMoment.manAt(keys, t).p,
				start: keys[0].p, from, slot, goal: BASES[to], path: keys, now: t, ball: false, waits: false, out: out && t >= outAt, outAge: out ? t - outAt : -Infinity, safe: !out,
				alpha: end !== null && t > end ? 1 - Acts.ease((t - end) / FADE) : 1 };
		});
		return { list: [...fielders, ...runners], legs, live, flying, t, play };
	}

	// The man `man` as he is at `t` to the ms, at the place he stands on the picture now.
	const poseOf = (told, man, t) => man && { ...man, ...Acts.of(told.play)[man.id].at(t), was: null, shown: null };

	return { men, poseOf, ballWith };
})();

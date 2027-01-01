// Swing Away's finished plate appearances, including walks and sacrifices. Only the row travels to the phone.
globalThis.SwingAtBats = (() => {
	"use strict";

	const { Ball, BallType, Defense, Field, Regulation, Units } = TL;
	const { EMPTY_BASES, HIT_BASES, OUTS_PER_HALF } = Regulation;
	const TIMING = [null, "way early", "early", "on time", "late", "way late"];
	const BASE = ["first", "second", "third", "home"];
	const HOW = ["", "caught", ...BASE.map((base) => "thrown out at " + base), ...BASE.map((base) => "out unassisted at " + base)];
	const FIELD = { left: "LF", center: "CF", right: "RF" };

	// Follow the same flight through a possible wall bounce to the first ground contact.
	function firstGround({ contact_at, velocity, spin }) {
		return Ball.fly(Ball.start(contact_at, velocity, spin), TL.Air.still(), (s) => s.grounded_once, TL.PlayCount.COUNT_PARK).at(-1).pos;
	}
	function record(before, settled, { play, scored, line, mph, timing, contact, fieldOfBearing, withBattedFlight }) {
		const { result, row, bases, outs, feet } = settled;
		const scoring = result.walk ? "walk" : result.strikeout ? "strikeout" : play.scoring;
		const saved = [before.inning, before.up, before.outs, [...before.bases], outs - before.outs, [...bases], [...scored],
			scoring, row.kind, mph, TIMING.indexOf(timing), line.h, line.ab, line.hr, line.rbi];
		if (result.walk || result.strikeout) return saved;
		const { fielder, out_how, runner_out, ball_type } = play;
		const fielded = !play.hit || ball_type === BallType.GROUND_BALL && fielder;
		const ball = fielded || scoring === "home_run" ? play.sample(play.t_ball).ball : withBattedFlight(contact, () => firstGround(contact.state));
		const bearing = Field.bearing_of(ball), distance = scoring === "home_run" ? feet : Field.ground_distance(ball) * Units.M_TO_FT;
		const force = runner_out === "second" && play.events.some((e) => e.kind === "out" && e.who === "r1" && e.force);
		return [...saved, fielder, HOW.indexOf(out_how), runner_out, +force, ball_type, fieldOfBearing(bearing),
			+distance.toFixed(2), +bearing.toFixed(2), +contact.exit_mph.toFixed(1)];
	}

	function unpack(row) {
		if (!Array.isArray(row)) return null;
		const [inning, slot, outs, bases, made, left, scored, scoring, kind, mph, when, h, ab, hr, rbi,
			fielder, how, runner_out, force, ball_type, field, feet, degrees, exitMph] = row;
		const pitched = scoring === "walk" || scoring === "strikeout";
		if (row.length !== (pitched ? 15 : 24) || !Number.isInteger(when) || !(when in TIMING)) return null;
		if (!pitched && (!Number.isInteger(how) || !(how in HOW) || runner_out !== "" && !BASE.includes(runner_out)
			|| typeof field !== "string" || !Object.hasOwn(FIELD, field))) return null;
		const hit = typeof scoring === "string" && Object.hasOwn(HIT_BASES, scoring), homer = scoring === "home_run";
		return { inning, slot, outs, bases, made, left, scored, scoring, pitch: { kind, mph }, timing: TIMING[when], stats: { h, ab, hr, rbi },
			fielder, out_how: HOW[how], runner_out, force, ball_type, field, feet, degrees, exitMph, hit, homer };
	}

	// A list must begin at the start and reach the checkpoint, including a possible third out just before an inning change.
	const same = (a, b) => a.every((v, i) => v === b[i]);
	function covers(game) {
		const { atBats, tally, runsByInning } = game;
		if (!Array.isArray(atBats) || !tally) return false;
		let outs = 0, bases = EMPTY_BASES, runs = 0, at = 0, walks = 0, hits = 0, homers = 0, strikeouts = 0;
		const cells = runsByInning.map(() => 0), slotAt = (i) => i % Lineup.PLAYERS.length;
		for (const [i, row] of atBats.entries()) {
			const bat = unpack(row), inning = Math.floor(outs / OUTS_PER_HALF) + 1;
			if (!bat || bat.inning !== inning || inning > game.length || bat.slot !== slotAt(i) || bat.outs !== outs % OUTS_PER_HALF || !same(bases, bat.bases)) return false;
			outs += bat.made;
			bases = bat.left;
			cells[inning - 1] += bat.scored.length;
			runs += bat.scored.length;
			if (bat.scoring === "walk") walks++;
			else if (bat.scoring !== "sacrifice_fly") at++;
			if (bat.hit) hits++;
			if (bat.homer) homers++;
			if (bat.scoring === "strikeout") strikeouts++;
		}
		return outs === tally.outs && outs === (game.inning - 1) * OUTS_PER_HALF + game.outs && runs === tally.runs && runs === game.runs && same(cells, runsByInning)
			&& at === tally.atBats && walks === tally.walks && hits === tally.hits && homers === tally.homers && strikeouts === tally.strikeouts
			&& (game.status !== "finished" || outs === game.length * OUTS_PER_HALF)
			&& (game.status !== "underway" || slotAt(atBats.length) === game.up && same(bases, game.bases));
	}

	const side = GameRules.HOME;
	function list(game) {
		if (!covers(game)) return [];
		const lines = Lineup.PLAYERS.map(Lineup.blank);
		let runs = 0;
		return game.atBats.map((row) => {
			const bat = unpack(row), { inning, slot, outs, bases, made, left, scored, scoring, hit, out_how } = bat;
			const board = (outs, bases) => ({ inning, half: side, outs, bases: [...bases], runs: [0, runs], today: { ...lines[slot] } });
			const before = board(outs, bases), walk = scoring === "walk", strikeout = scoring === "strikeout";
			const play = walk || strikeout ? null : { scoring, hit, bases: HIT_BASES[scoring], outs: made, out_how };
			const credit = Lineup.credit({ walk, strikeout, play, runs: scored.length });
			for (const stat of Lineup.STATS) lines[slot][stat] += credit[stat];
			for (const runner of scored) lines[runner].r++;
			runs += scored.length;
			return { ...bat, avg: Lineup.rates(bat.stats).avg, before, after: board(outs + made, left), runs: scored.length };
		});
	}

	function dots(game) {
		return list(game).filter((bat) => bat.feet !== undefined).map(({ feet, degrees, exitMph, homer, hit }) =>
			({ feet, degrees, exitMph, kind: homer ? "homer" : hit ? "hit" : "out" }));
	}

	// The ground-ball picture can retire only the man forced at second and/or the batter at first.
	function picture({ scoring, hit, homer, made, out_how, force, fielder, left, slot, ball_type, after }) {
		if (fielder === "C" || made > 2) return null;
		if (hit) return made ? null : homer ? "homer" : Regulation.hit_for_bases(HIT_BASES[scoring]);
		if (scoring === "walk" || scoring === "strikeout") return scoring;
		if (out_how === "caught") {
			if (made > 1) return null;
			if (scoring === "sacrifice_fly") return "sacrifice fly";
			return ball_type === BallType.POPUP || !Defense.is_outfielder(fielder) ? "pop out" : "fly out";
		}
		if (scoring === "fielders_choice") return force && made === 1 && (after.outs === OUTS_PER_HALF || left[0] === slot) ? "fielder's choice" : null;
		if (!["thrown out at first", "out unassisted at first"].includes(out_how)) return null;
		return made === 1 ? "ground out" : force ? "double play" : null;
	}
	// null asks the replay for its standing field. The original fielder stays on the card.
	function entry(bat) {
		const kind = picture(bat);
		if (!kind) return null;
		const { slot, before, runs, made, scored, left, feet, degrees, field, hit, homer, scoring } = bat;
		const fielder = hit && (homer || !Defense.is_outfielder(bat.fielder)) ? FIELD[field] : bat.fielder ?? "";
		const play = { kind, fielder, outs: made, scored, bases: left, homer };
		if (feet !== undefined) play.landing = [feet, degrees];
		return { side, slot, before, runs, play, words: scoring };
	}

	return { record, unpack, covers, list, dots, entry };
})();

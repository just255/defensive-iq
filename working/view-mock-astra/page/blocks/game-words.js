// The full game in words. Pure: a state or an entry of GameScript's log in, text or plain data out. Uses tl-play, game-rules, game-days, lineup.
globalThis.GameWords = (() => {
	"use strict";

	const { INNINGS, AWAY, HOME } = GameRules, { EMPTY, EMPTY_BASES } = TL.Regulation;
	const HALVES = ["Top", "Bottom"], BASES = ["first", "second", "third"];
	const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th"}`;
	const some = (n, thing) => `${n} ${thing}${n === 1 ? "" : "s"}`;
	const inning = ({ inning: n, half }) => `${HALVES[half]} of the ${ordinal(n)}`;
	const score = ({ runs }) => `${GameDays.TEAMS[AWAY].name} ${runs[AWAY]}, ${GameDays.TEAMS[HOME].name} ${runs[HOME]}`;
	const outs = ({ outs: n }) => n === 0 ? "nobody out" : `${n} out`;
	function runners({ bases }) {
		const on = TL.Bases.occupied(bases).map((base) => BASES[base - 1]);
		return on.length === 3 ? "bases full" : on.length ? `${on.length > 1 ? "runners" : "a runner"} on ${on.join(" and ")}` : "nobody on";
	}
	const moment = (game) => `${inning(game)}, ${outs(game)}, ${runners(game)}`;

	// The score with the higher number first.
	const highFirst = (runs) => `${Math.max(...runs)}–${Math.min(...runs)}`;
	// How the home side stands: one of `words`, and the score.
	function stands(runs, { down, tied, up }) {
		const lead = runs[HOME] - runs[AWAY];
		return `${lead < 0 ? down : lead > 0 ? up : tied} ${highFirst(runs)}`;
	}
	const standing = (runs) => stands(runs, { down: "Down", tied: "Tied", up: "Up" });
	// What a homer of his gives now.
	function stakes(game) {
		const scored = [...game.bases.toReversed().filter((slot) => slot !== EMPTY), GameDays.HIM];
		const { game: after } = GameRules.fold(game, { outs: 0, scored, bases: [...EMPTY_BASES], homer: true });
		return stands(after.runs, { down: "you’re down", tied: "you tie it", up: after.over ? "you win" : "you lead" });
	}
	const turn = (n) => `Your ${ordinal(n)} at-bat`;
	// Where an unfinished game left him: "Your 3rd at-bat is next", or in it once a pitch of it is over.
	const nextUp = ({ turn: over, trip }) => trip.scores.length ? `You are in your ${ordinal(over + 1)} at-bat` : `${turn(over + 1)} is next`;
	const PLACE = `You bat ${ordinal(GameDays.HIM + 1)} for the ${GameDays.TEAMS[HOME].name}`;

	// ---- One finished at-bat of the log ----
	const isHis = ({ side, slot }) => side === HOME && slot === GameDays.HIM;
	// Whether he came home on it, his run on the board. A walk-off leaves off the runs it does not need.
	const bringsHim = ({ side, play, runs }) => side === HOME && play.scored.slice(0, runs).includes(GameDays.HIM);
	function row({ side, slot, before, words, runs }) {
		return { inning: String(before.inning), half: before.half, name: GameDays.TEAMS[side].men[slot].name.split(" ").at(-1),
			words: runs ? `${words} · ${some(runs, "run")}` : words, scored: runs > 0 };
	}
	const result = ({ words }) => words.split(/,| — | \(/)[0];
	// What his at-bat, entry `i`, changed.
	function changed(log, i) {
		const entry = log[i], { before, after, runs } = entry, rest = log.slice(i + 1);
		const ends = rest.findIndex((one) => isHis(one) || one.before.inning !== before.inning || one.before.half !== before.half);
		const now = standing(after.runs);
		return { inning: ordinal(before.inning), result: result(entry), runs: runs ? `${some(runs, "run")} ${runs === 1 ? "scores" : "score"}` : "",
			then: rest.slice(0, ends < 0 ? rest.length : ends).some(bringsHim),
			before: standing(before.runs), after: now, change: runs ? now : "No change", better: runs > 0 };
	}

	// ---- A whole game ----
	// What starting day `day` costs him while day `unfinished` is not over.
	const erases = (day, unfinished) => `Starting day ${day} erases your day ${unfinished} game.`;
	function final({ runs, inning: innings }) {
		const won = runs[HOME] > runs[AWAY];
		return { title: `You ${won ? "win" : "lose"}, ${highFirst(runs)}`, won, innings };
	}
	// What his day score is made of, a pitch's points being SCORE in main/work-the-count.js, and what earns clutch points (ResultPoints).
	const MEASURES = "Day score: how well you read and played each pitch. Clutch: runs that tie it, take the lead or keep it close. More late in the game.";
	// Clutch points, an at-bat's or a day's. Nothing is said of none.
	const clutch = (points) => points > 0 ? `+${points} clutch` : "";
	// Each side's runs by inning, null for one it did not bat in.
	function lineScore(log, { inning: last }) {
		return GameDays.TEAMS.map(({ name }, side) => {
			const innings = Array(Math.max(INNINGS, last)).fill(null);
			let total = 0;
			for (const { before, runs } of log.filter((entry) => entry.side === side)) {
				innings[before.inning - 1] += runs;
				total += runs;
			}
			return { name, innings, runs: total };
		});
	}
	// His at-bats' lines added up: a line as Lineup's. Those lines leave his runs out (Lineup.credit), so `r` is counted from the whole log.
	function hisLine(log) {
		const sum = Lineup.blank();
		for (const { line } of log.filter(isHis)) {
			for (const stat of Lineup.STATS) sum[stat] += line[stat];
		}
		return { ...sum, r: log.filter(bringsHim).length };
	}
	// His hits in words, of a line as `hisLine` gives it. The extra-base hits, the best first, and how many kinds of them are told.
	const LONG_HITS = [["hr", "homer"], ["t", "triple"], ["d", "double"]], TOLD = 2;
	function hits(sum) {
		const long = LONG_HITS.filter(([stat]) => sum[stat]).slice(0, TOLD).map(([stat, name]) => sum[stat] === 1 ? name : some(sum[stat], name));
		return [`${sum.h} for ${sum.ab}`, ...long].join(", ");
	}
	// His whole day.
	function day(log) {
		const sum = hisLine(log);
		return { line: hits(sum),
			more: [sum.rbi && `${sum.rbi} driven in`, sum.r && some(sum.r, "run"), sum.bb && some(sum.bb, "walk")].filter(Boolean).join(" · ") };
	}

	return { inning, score, moment, standing, stakes, turn, nextUp, PLACE, isHis, row, result, changed, erases, final, MEASURES, clutch, lineScore, hisLine, hits, day };
})();

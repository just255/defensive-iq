// The full game in words. Pure: a state or an entry of GameScript's log in, text or plain data out. Uses tl-play, game-rules, game-days, lineup.
globalThis.GameWords = (() => {
	"use strict";

	const { INNINGS, AWAY, HOME } = GameRules, { EMPTY, EMPTY_BASES } = TL.Regulation;
	const HALVES = ["Top", "Bottom"], BASES = ["first", "second", "third"];
	const ordinal = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th"}`;
	const some = (n, thing) => `${n} ${thing}${n === 1 || thing === thing.toUpperCase() ? "" : "s"}`;
	const inning = ({ inning: n, half }) => `${HALVES[half]} of the ${ordinal(n)}`;
	const nameOf = (side) => GameDays.TEAMS[side].name;
	const score = ({ runs }) => `${nameOf(AWAY)} ${runs[AWAY]}, ${nameOf(HOME)} ${runs[HOME]}`;
	const outs = ({ outs: n }) => n === 0 ? "nobody out" : `${n} out`;
	function runners({ bases }) {
		const on = TL.Bases.occupied(bases).map((base) => BASES[base - 1]);
		return on.length === 3 ? "bases loaded" : on.length ? `${on.length > 1 ? "runners" : "a runner"} on ${on.join(" and ")}` : "nobody on";
	}
	const moment = (game) => `${inning(game)}, ${outs(game)}, ${runners(game)}`;

	// The score with the higher number first.
	const highFirst = (runs) => `${Math.max(...runs)}–${Math.min(...runs)}`;
	// How the home side stands: one of the words, and then with the score.
	function stand(runs, { down, tied, up }) {
		const lead = runs[HOME] - runs[AWAY];
		return lead < 0 ? down : lead > 0 ? up : tied;
	}
	const stands = (runs, words) => `${stand(runs, words)} ${highFirst(runs)}`;
	const standing = (runs) => stands(runs, { down: "Down", tied: "Tied", up: "Up" });
	const WITH_HR = "With a home run";
	function stakes(game) {
		const scored = [...game.bases.toReversed().filter((slot) => slot !== EMPTY), GameDays.HIM];
		const { game: after } = GameRules.fold(game, { outs: 0, scored, bases: [...EMPTY_BASES], homer: true });
		return stands(after.runs, { down: "you’re down", tied: "you tie it", up: after.over ? "you win" : "you lead" });
	}
	const turn = (n) => `Your ${ordinal(n)} at-bat`;
	// Where an unfinished game left him: "Your 3rd at-bat is next", or in it once a pitch of it is over.
	const nextUp = ({ turn: over, trip }) => trip.scores.length ? `You are in your ${ordinal(over + 1)} at-bat` : `${turn(over + 1)} is next`;
	const PLACE = `You bat ${ordinal(GameDays.HIM + 1)} for the ${nameOf(HOME)}`;

	// ---- One finished at-bat of the log ----
	const isHis = ({ side, slot }) => side === HOME && slot === GameDays.HIM;
	// Whether he came home on it, his run on the board. A walk-off leaves off the runs it does not need.
	const bringsHim = ({ side, play, runs }) => side === HOME && play.scored.slice(0, runs).includes(GameDays.HIM);
	// Earlier saves keep his result as text. Translate it only for display, keeping any field or play detail.
	const playWords = ({ words }) => words.replace(/^([23]-run) homer\b/, "$1 HR").replace(/^Pop out\b/, "Popout");
	function row(entry) {
		const { side, slot, before, runs } = entry, words = playWords(entry);
		return { inning: String(before.inning), half: before.half, name: GameDays.TEAMS[side].men[slot].name.split(" ").at(-1),
			words: runs ? `${words} · ${some(runs, "run")}` : words, scored: runs > 0 };
	}
	const result = (entry) => playWords(entry).split(/,| — | \(/)[0];
	// The base he stands on after his at-bat, in words, or "" when he is out or the half is over.
	function standsOn({ before, play }) {
		const base = play.bases.indexOf(GameDays.HIM);
		return base < 0 || before.outs + play.outs >= TL.Regulation.OUTS_PER_HALF ? "" : `You’re on ${BASES[base]}`;
	}
	// What his at-bat, entry `i`, changed. `on`: where he stands when no run came.
	function changed(log, i) {
		const entry = log[i], { before, after, runs } = entry, rest = log.slice(i + 1);
		const ends = rest.findIndex((one) => isHis(one) || one.before.inning !== before.inning || one.before.half !== before.half);
		const now = standing(after.runs);
		return { inning: ordinal(before.inning), result: result(entry), runs: runs ? `${some(runs, "run")} ${runs === 1 ? "scores" : "score"}` : "",
			then: rest.slice(0, ends < 0 ? rest.length : ends).some(bringsHim),
			before: standing(before.runs), after: now, change: runs ? now : "No change", on: runs ? "" : standsOn(entry), better: runs > 0 };
	}

	// ---- The plays from above ----
	// The sign for the runs of an at-bat: { small, large, score, good: his team's }. A new leader, or a tie, is the large line; else who scored is.
	function runSign(entry) {
		const { side, runs, before, after } = entry, leads = { down: `${nameOf(AWAY)} lead`, up: `${nameOf(HOME)} lead` };
		const was = stand(before.runs, { ...leads, tied: "Tied" }), now = stand(after.runs, { ...leads, tied: "Tied" });
		const scored = !bringsHim(entry) ? `${nameOf(side)} score ${runs}` : runs === 1 ? "You score" : `You and ${runs - 1} more score`;
		const [small, large] = after.over ? [scored, `${nameOf(side)} win`] : now === was ? [now, scored] : [scored, stand(after.runs, { ...leads, tied: "Tie game" })];
		return { small, large, score: highFirst(after.runs), good: side === HOME };
	}
	// Both teams' runs since his last at-bat, or so far when he has had none. His own at-bat's are not in it.
	function sinceHis(log) {
		const last = log.findLastIndex(isHis), runs = [0, 0];
		for (const { side, runs: more } of log.slice(last + 1)) runs[side] += more;
		const none = !runs[AWAY] && !runs[HOME];
		if (last < 0) return none ? "No runs so far" : `So far: ${score({ runs })}`;
		return none ? "No runs since your last at-bat" : `Since your last at-bat: ${[AWAY, HOME].map((side) => `${nameOf(side)} +${runs[side]}`).join(", ")}`;
	}
	// The card between two halves, or before the `first` one: { inning, why, large }.
	const sidesCard = (game, first) => ({ inning: inning(game), why: first ? "" : `${some(TL.Regulation.OUTS_PER_HALF, "out")} · Sides change`,
		large: game.half === HOME ? "Your team bats" : `${nameOf(game.half)} bat` });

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
	// A scripted play says what it came to in `kind`; his own has a batting line in place of that.
	const HIT_KINDS = ["single", "double", "triple", "homer"];
	const hitsOf = ({ play, line }) => line ? line.h : Number(HIT_KINDS.includes(play.kind));
	// Each side's runs by inning, its hits and its errors. An inning it did not bat in is null, but the half now on is 0 unless the game is over.
	function lineScore(log, { inning: last, half, over }) {
		return GameDays.TEAMS.map(({ name }, side) => {
			const innings = Array(Math.max(INNINGS, last)).fill(null);
			if (side === half && !over) innings[last - 1] = 0;
			let total = 0, hits = 0;
			for (const entry of log.filter((one) => one.side === side)) {
				innings[entry.before.inning - 1] += entry.runs;
				total += entry.runs;
				hits += hitsOf(entry);
			}
			// An error is the mistake of the side in the field, not of the one at bat.
			const errors = log.filter((entry) => entry.side !== side && entry.play.kind === "error").length;
			return { name, innings, runs: total, hits, errors };
		});
	}
	// Add the batting lines of at-bats or days without changing the records.
	function sumLines(rows) {
		const sum = Lineup.blank();
		for (const { line } of rows) {
			for (const stat of Lineup.STATS) sum[stat] += line[stat];
		}
		return sum;
	}
	// An at-bat leaves his runs out (Lineup.credit), so count them from the whole log.
	function hisLine(log) {
		return { ...sumLines(log.filter(isHis)), r: log.filter(bringsHim).length };
	}
	// The four numbers beside a batter. His own entries already have their batting lines.
	function today(log, side, slot) {
		const turns = log.filter((entry) => entry.side === side && entry.slot === slot);
		if (turns[0]?.line) {
			const { h, ab, hr, bb } = sumLines(turns);
			return { h, ab, hr, bb };
		}
		const day = { h: 0, ab: 0, hr: 0, bb: 0 };
		for (const entry of turns) {
			const { kind } = entry.play;
			if (kind === "walk") day.bb++;
			else if (kind !== "sacrifice fly") day.ab++;
			day.h += hitsOf(entry);
			if (kind === "homer") day.hr++;
		}
		return day;
	}
	const strikeouts = (log, side) => log.filter((entry) => entry.side === side && (entry.line ? entry.line.so : entry.play.kind === "strikeout")).length;
	// His hits in words, of a line as `hisLine` gives it. The extra-base hits, the best first, and how many kinds of them are told.
	const battingLine = ({ h, ab }) => `${h}-for-${ab}`;
	const LONG_HITS = [["hr", "HR"], ["t", "3B"], ["d", "2B"]], TOLD = 2;
	function hits(sum) {
		const long = LONG_HITS.filter(([stat]) => sum[stat]).slice(0, TOLD).map(([stat, name]) => sum[stat] === 1 ? name : some(sum[stat], name));
		return [battingLine(sum), ...long].join(", ");
	}
	// His whole day.
	function day(log) {
		const sum = hisLine(log);
		return { line: hits(sum),
			more: [sum.rbi && some(sum.rbi, "RBI"), sum.r && some(sum.r, "run"), sum.bb && some(sum.bb, "BB")].filter(Boolean).join(" · ") };
	}

	return { some, battingLine, playWords, inning, score, moment, standing, WITH_HR, stakes, turn, nextUp, PLACE, isHis, row, result, changed,
		runSign, sinceHis, sidesCard, erases, final, MEASURES, clutch, lineScore, sumLines, hisLine, today, strikeouts, hits, day };
})();

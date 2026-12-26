// Work the Count's full game on the phone: the one under way, and the days finished. Pure: the page hands in the storage, anything
// Storage-shaped. Uses tl-play, tl-pitching, staff, lineup, game-rules, game-days, game-script.
//
// One key holds one text: { version, days, game }.
// `game` is the game under way, or null: { day, number: the pitch number, memory: the pitcher's rows, played: at-bats in the log, his: his own
// of them, [{ play, words, scores, line }], trip: GameScript's }. The scripted at-bats are not in it: `replay` plays them again.
// `days` is { day: { day, version, first: "won" or "lost", latest, runs: [visitors, home], line: Lineup's, score: the day score, hitting, clutch: his clutch points } }.
// A day finished before there were clutch points has no `clutch`.
// What does not fit that shape is dropped and said, never guessed or repaired.
globalThis.GameSave = (() => {
	"use strict";

	const KEY = "count-full-game";
	// It changes whenever the scripts, the rules or the shape above change: an unfinished game of another version cannot go on.
	// A new field that a finished day can do without is no new version.
	const VERSION = 1;
	// `hittingChoice`'s two values (main/hitting-choice.js), which a block cannot read: game-save-check.mjs finishes a day under each.
	const HITTINGS = ["standard", "new"];
	// What the day board says, by what went wrong.
	const SAID = {
		game: "Your unfinished game could not be read. Pick a day to start again.",
		older: "Your unfinished game is from an older version. Pick a day to start again.",
		days: "Your finished days could not be read.",
		phone: "This phone is not saving your games. You can still play.",
		moved: "This game went on in another tab. Here it is as your phone has it now.",
	};

	// The pitcher's memory with `rows` in it. It keeps only its newest.
	function memoryOf(rows) {
		const memory = Staff.memory();
		rows.forEach((row) => memory.add(row));
		return memory;
	}

	// ---- The shape ----
	const { AWAY, HOME, ORDER } = GameRules, { EMPTY, EMPTY_BASES, OUTS_PER_HALF, LAST_BASE } = TL.Regulation;
	const { BALLS_FOR_WALK, STRIKES_FOR_OUT } = TL.Count, { COUNT_RUNS, HIT_RUNS, KINDS, SWING_PCT } = Staff;
	const whole = (from, to = Infinity) => (n) => Number.isInteger(n) && n >= from && n <= to;
	const oneOf = (values) => (value) => values.includes(value);
	const listOf = (fits, least = 0, most = Infinity) => (value) => Array.isArray(value) && value.length >= least && value.length <= most && value.every(fits);
	// An object with every field of `shape`, each passing that field's own test.
	const has = (shape) => (value) => value !== null && typeof value === "object" && Object.entries(shape).every(([field, fits]) => fits(value[field]));

	const isDay = oneOf(GameDays.DAYS.map(({ day }) => day)), isSlot = whole(0, ORDER - 1), isScore = whole(0, 100), isYesOrNo = oneOf([true, false]);
	const isKind = oneOf(Object.keys(KINDS)), isOutcome = oneOf(["won", "lost"]);
	// A pitch is worth what stands after it less the count before it (Staff.worthOf).
	const counts = Object.values(COUNT_RUNS), LEAST = Math.min(...HIT_RUNS) - Math.max(...counts), MOST = Math.max(...HIT_RUNS) - Math.min(...counts);
	const isRow = has({ kind: isKind, stage: oneOf(Object.keys(SWING_PCT)), region: oneOf(Object.keys(SWING_PCT.first)), swung: isYesOrNo,
		worth: (runs) => Number.isFinite(runs) && runs >= LEAST && runs <= MOST });
	const isPlay = has({ outs: whole(0, OUTS_PER_HALF), scored: listOf(isSlot, 0, LAST_BASE + 1),
		bases: listOf((slot) => slot === EMPTY || isSlot(slot), EMPTY_BASES.length, EMPTY_BASES.length), homer: isYesOrNo });
	const isAtBat = has({ play: isPlay, words: (text) => typeof text === "string" && text !== "", scores: listOf(isScore, 1), line: Lineup.isLine });
	const isTrip = has({ balls: whole(0, BALLS_FOR_WALK - 1), strikes: whole(0, STRIKES_FOR_OUT - 1), kinds: listOf(isKind), scores: listOf(isScore) });
	const fields = has({ day: isDay, number: whole(0), memory: listOf(isRow), played: whole(0), his: listOf(isAtBat), trip: isTrip });
	// The lists must agree too: a kind and a score for each pitch of the at-bat under way, and a row for each pitch of the game.
	function isGame(value) {
		if (!fields(value)) {
			return false;
		}
		const { memory, his, trip } = value, pitches = his.reduce((sum, { scores }) => sum + scores.length, trip.scores.length);
		return trip.kinds.length === trip.scores.length && trip.balls + trip.strikes <= trip.scores.length
			&& memory.length === memoryOf(Array(pitches).fill(memory[0])).seen.length;
	}
	const isResult = has({ day: isDay, version: whole(0), first: isOutcome, latest: isOutcome, runs: listOf(whole(0), 2, 2), line: Lineup.isLine, score: isScore,
		hitting: oneOf(HITTINGS) });
	const isClutch = whole(0);
	const isFinished = (value) => isResult(value) && value.runs[AWAY] !== value.runs[HOME] && value.latest === (value.runs[HOME] > value.runs[AWAY] ? "won" : "lost");

	// The state of GameScript that `game` was saved from. Throws when the script does not lead there.
	function replay({ day, played, his, trip }) {
		let state = GameScript.start(day), used = 0;
		while (state.log.length < played) {
			if (GameScript.waits(state) === "scripted") {
				state = GameScript.next(state);
			} else if (used < his.length) {
				const { play, words, ...more } = his[used++];
				state = GameScript.his(state, play, words, more);
			} else {
				throw new Error(`the save has ${his.length} at-bats of his, and its ${played} need more`);
			}
		}
		if (used < his.length) {
			throw new Error(`the save has ${his.length} at-bats of his, and its ${played} need ${used}`);
		}
		if (trip.scores.length && GameScript.waits(state) !== "his") {
			throw new Error("the save has an at-bat of his under way when he is not up");
		}
		return { ...state, trip };
	}

	// ---- The text ----
	// The days stand first, on a line of their own: a text cut off in the game still has them whole.
	const textOf = (days, game) => `{"version":${VERSION},"days":${JSON.stringify(days)},\n"game":${JSON.stringify(game)}}`;
	// What can be read of `text`: { version, days, game } as they stand in it, one that cannot be read left out, and `why`.
	function partsOf(text) {
		let why = "";
		for (const part of [text, text.split("\n")[0].replace(/,$/, "}")]) {
			try {
				return { ...JSON.parse(part), why };
			} catch (error) {
				why ||= error.message;
			}
		}
		return { why };
	}

	// The mark of a phone with no game under way, as `kept` gives it.
	const NO_GAME = "null";

	// What `storage` keeps: { game, days, problem: for the day board, or null, read(), keep(game), finish(result: a day of `days` without its
	// `version` and `first`), drop(): the game under way is given up, overtaken(), started() }.
	// Another tab writes to the same storage. So the phone is read again before every write, and nothing goes over a game this page has not seen:
	// `keep`, `finish` and `drop` are false when the kept game is another, and then nothing has changed.
	function open(storage) {
		// `unkept`: the days of this page that the phone has not taken yet. The phone's own stand for all others.
		let game = null, days = {}, unkept = {}, readable = true;
		// The mark of the game this page last saw in the storage. A write that failed was not seen there. Undefined before the first read.
		let seen;
		const troubles = new Set();
		let clutchLost = false;   // a day's clutch points that could not be read have been told of
		function trouble(what, why) {
			if (troubles.has(what)) {
				return;
			}
			troubles.add(what);
			console.warn(`The full game's save: ${SAID[what]} (${why})`);
		}

		// What the storage has now, in parts, or null when it has no text. `mark` is its game as it stands there, before any test of its version or
		// shape, and null when the text cannot be read. Throws when the storage does.
		function kept() {
			const text = storage.getItem(KEY);
			if (text === null) {
				return null;
			}
			const parts = partsOf(text);
			return { ...parts, mark: parts.why ? null : String(JSON.stringify(parts.game)) };
		}
		// Whether the kept game is another than the one last seen. With no text, or one that cannot be read, there is none to lose.
		const isOther = (now) => now !== null && now.mark !== null && now.mark !== seen;

		// The game of `now`: { game }, or { lost: what of SAID, why } when it cannot be read.
		function gameOf({ version, game: value, why }) {
			if (value === null) {
				return { game: null };
			}
			if (whole(0, VERSION - 1)(version)) {
				return { lost: "older", why: `version ${version}, not ${VERSION}` };
			}
			if (version !== VERSION || !isGame(value)) {
				return { lost: "game", why: why || `version ${version}, not the shape of a game` };
			}
			try {
				replay(value);
				return { game: value };
			} catch (error) {
				return { lost: "game", why: error.message };
			}
		}
		// The finished day `one` without its clutch points when they are none: they are an extra, so the day stays, and the board says nothing.
		function soundClutch(one) {
			const { clutch, ...rest } = one;
			if (clutch === undefined || isClutch(clutch)) {
				return one;
			}
			if (!clutchLost) {
				clutchLost = true;
				console.warn(`The full game's save: the clutch points of day ${one.day} could not be read (${JSON.stringify(clutch)}). The day stays without them.`);
			}
			return rest;
		}
		// The phone's finished days, and with them this page's that it has not taken yet. The first result of a day is the phone's when it has one.
		// A day's own version stays with it: a finished day of any version is kept.
		function takeDays({ days: value, why }) {
			const all = value !== null && typeof value === "object" && !Array.isArray(value) ? Object.entries(value) : null;
			const good = (all ?? []).filter(([day, one]) => isFinished(one) && String(one.day) === day);
			if (good.length !== all?.length) {
				trouble("days", why || `${good.length} of ${all?.length ?? "no"} days have the shape of one`);
			}
			// Days that were read before are not given up for a text that has none to read.
			if (!all) {
				return;
			}
			const phones = Object.fromEntries(good.map(([day, one]) => [day, soundClutch(one)]));
			days = { ...phones, ...Object.fromEntries(Object.entries(unkept).map(([day, one]) => [day, { ...one, first: phones[day]?.first ?? one.first }])) };
		}
		// Takes what the phone has now. True when another tab has changed the kept game since this page last saw it: that game is then in
		// force. One that cannot be read here stays unseen, so nothing is ever written over it.
		function read() {
			if (!readable) {
				return false;
			}
			const first = seen === undefined;
			let now;
			try {
				now = kept();
			} catch (error) {
				// Nothing is written after a first read that failed: it would go over days nobody has seen.
				if (first) {
					readable = false;
				}
				trouble("phone", error.message);
				return false;
			}
			if (!now) {
				seen ??= NO_GAME;
				return false;
			}
			const other = !first && isOther(now);
			if (first || other) {
				const { game: found = null, lost, why } = gameOf(now);
				game = found;
				if (first || !lost) {
					seen = now.mark;
				}
				if (first && lost) {
					trouble(lost, why);
				}
			}
			takeDays(now);
			return other;
		}
		function write() {
			const text = textOf(days, game);
			try {
				storage.setItem(KEY, text);
				// A phone that keeps nothing need not throw (main/device-store.js).
				if (storage.getItem(KEY) !== text) {
					throw new Error("it was not kept");
				}
				seen = JSON.stringify(game);
				unkept = {};
				troubles.delete("phone");
			} catch (error) {
				trouble("phone", error.message);
			}
		}
		const overtaken = () => trouble("moved", "the kept game is not the one this page last saw");
		// The one way anything is written: `change` is made on what the phone has now. False, with nothing changed, when its game is another.
		function update(change) {
			let now = null, reads = readable;
			if (reads) {
				try {
					now = kept();
				} catch (error) {
					reads = false;
					trouble("phone", error.message);
				}
			}
			if (isOther(now)) {
				overtaken();
				return false;
			}
			if (now) {
				takeDays(now);
			}
			change();
			if (reads) {
				write();
			}
			return true;
		}

		read();
		return {
			get game() { return game; },
			get days() { return days; },
			get problem() { return [...troubles].map((what) => SAID[what]).join(" ") || null; },
			read,
			keep: (next) => update(() => {
				// A copy, as a reload would read it: the lists handed in go on changing.
				game = JSON.parse(JSON.stringify(next));
			}),
			// The first result of a day stays.
			finish: (result) => update(() => {
				const one = { ...result, version: VERSION, first: days[result.day]?.first ?? result.latest };
				days = { ...days, [result.day]: one };
				unkept = { ...unkept, [result.day]: one };
			}),
			// He has picked a day, so what the board said of the old save is dealt with.
			drop: () => update(() => {
				game = null;
				for (const what of ["game", "older", "days"]) {
					troubles.delete(what);
				}
			}),
			// Says on the day board that another tab moved the game on, until a day has started.
			overtaken,
			started() {
				troubles.delete("moved");
			},
		};
	}

	return { KEY, VERSION, memoryOf, replay, open };
})();

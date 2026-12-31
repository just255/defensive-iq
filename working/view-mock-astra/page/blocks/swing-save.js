// Swing Away's book. A build or a new schedule never changes an attempt already on the phone.
globalThis.SwingSave = (() => {
	"use strict";

	const KEY = "count-swing-daily", OLD_KEY = "count-swing-daily-old", SCHEMA = 1;
	const NOTICE = "Your game couldn't be saved. Keep this page open and try again.";
	const HITTING = ["standard", "new"], AIM = ["auto", "tap"], SWING = ["contact", "normal", "power"], HIT = ["ground", "line", "fly"];
	const choice = (list, value) => {
		const index = list.indexOf(value);
		if (index < 0) throw new Error(`Unknown swing option ${value}`);
		return index;
	};
	// Schema 1 choices, from zero in the orders above: hitting + 2*aim + 4*pageAimed + 8*(swing + 3*hit).
	// Time since release and optional hold duration in ms to two decimals, plate coordinates in meters.
	const rounded = (n, scale) => Math.round(n * scale) / scale;
	function swing(pitch, { ms, point, aim, hitting, aimChoice, pageAimed, choice: type, hit, heldMs }) {
		const choices = choice(HITTING, hitting) + 2 * choice(AIM, aimChoice) + 4 * Number(pageAimed) + 8 * (choice(SWING, type) + SWING.length * choice(HIT, hit));
		const row = [pitch, rounded(ms, 100), ...[point.x, point.y, aim.x, aim.y].map((n) => rounded(n, 10000)), choices];
		if (heldMs !== undefined) row.push(rounded(heldMs, 100));
		return row;
	}

	const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
	const whole = (n, max = Infinity) => Number.isSafeInteger(n) && n >= 0 && n <= max;
	const text = (value) => typeof value === "string" && value.length > 0;
	const slot = (n) => whole(n, Lineup.PLAYERS.length - 1);
	const kind = (name) => text(name) && Object.hasOwn(Staff.KINDS, name);
	const tallyFields = Object.keys(SwingDay.blank());
	const { EMPTY_BASES, EMPTY, OUTS_PER_HALF } = TL.Regulation;
	const { STRIKES_FOR_OUT, BALLS_FOR_WALK } = TL.Count;
	const list = (items, fits) => Array.isArray(items) && items.every(fits);
	function memoryRow(row) {
		return object(row) && kind(row.kind) && text(row.stage) && Object.hasOwn(Staff.SWING_PCT, row.stage)
			&& text(row.region) && Object.hasOwn(Staff.SWING_PCT[row.stage], row.region) && typeof row.swung === "boolean" && Number.isFinite(row.worth);
	}
	function swingRow(row, index, rows) {
		return Array.isArray(row) && (row.length === 7 || row.length === 8 && row[7] >= 0) && row.every(Number.isFinite)
			&& whole(row[0]) && row[0] > (index ? rows[index - 1][0] : 0) && row[1] >= 0 && whole(row[6], 8 * SWING.length * HIT.length - 1);
	}
	const diamond = (bases) => list(bases, (runner) => runner === EMPTY || slot(runner)) && bases.length === EMPTY_BASES.length
		&& bases.every((runner, i) => runner === EMPTY || bases.indexOf(runner) === i);
	const speed = (mph) => Number.isFinite(mph) && mph > 0;
	const { GROUND_BALL, LINE_DRIVE, FLY_BALL, POPUP } = TL.BallType;
	function atBatRow(row) {
		const bat = SwingAtBats.unpack(row);
		if (!bat) return false;
		const { bases, left, scored, made, outs, pitch, timing, stats, scoring, hit, homer, fielder, out_how, force, ball_type, feet, degrees, exitMph } = bat;
		if (!diamond(bases) || !diamond(left) || !list(scored, slot) || !whole(outs, OUTS_PER_HALF - 1) || !whole(made, OUTS_PER_HALF - outs)
			|| !kind(pitch.kind) || !speed(pitch.mph) || !Object.values(stats).every((n) => whole(n)) || stats.hr > stats.h || stats.h > stats.ab) return false;
		const men = [...bases, bat.slot].filter((s) => s !== EMPTY), safe = [...left, ...scored].filter((s) => s !== EMPTY);
		if (safe.some((s, i) => !men.includes(s) || safe.indexOf(s) !== i)) return false;
		if (outs + made === OUTS_PER_HALF ? left.some((s) => s !== EMPTY) : safe.length + made !== men.length) return false;
		if (scoring === "walk") return timing === null && !made && left[0] === bat.slot;
		if (scoring === "strikeout") return made === 1 && !scored.length;
		return timing !== null && (hit || made && ["out", "fielders_choice", "sacrifice_fly"].includes(scoring))
			&& (fielder === "" ? homer || scoring === "ground_rule_double" : TL.Defense.POSITIONS.includes(fielder))
			&& (!out_how || made > 0) && whole(force, 1) && [GROUND_BALL, LINE_DRIVE, FLY_BALL, POPUP].includes(ball_type)
			&& Number.isFinite(feet) && feet >= 0 && Number.isFinite(degrees) && Math.abs(degrees) <= 180 && speed(exitMph);
	}
	function playable(g) {
		const { tally, pitchNumber, memory, kinds, swings, bases } = g;
		return whole(g.planVersion) && g.planVersion > 0 && Staff.PITCHERS.some((man) => man.id === g.pitcherId) && text(g.seed)
			&& whole(g.revision) && text(g.startVersion) && g.endVersion === null && HITTING.includes(g.hitting) && AIM.includes(g.aim)
			&& whole(g.inning, g.length) && g.inning > 0 && whole(g.outs, OUTS_PER_HALF - 1) && slot(g.up) && whole(pitchNumber)
			&& whole(g.balls, BALLS_FOR_WALK - 1) && whole(g.strikes, STRIKES_FOR_OUT - 1)
			&& diamond(bases)
			&& list(kinds, kind) && kinds.length >= g.balls + g.strikes && kinds.length <= pitchNumber
			&& object(tally) && tallyFields.every((field) => whole(tally[field])) && tally.outs === (g.inning - 1) * OUTS_PER_HALF + g.outs
			&& g.runs === tally.runs && g.hits === tally.hits && g.homers === tally.homers && g.homers <= g.hits && whole(g.longestFt)
			&& tally.hits <= tally.atBats && tally.strikeouts <= tally.outs && tally.atBats + tally.walks <= pitchNumber
			&& SwingDay.result(g).runs === g.runs && g.runsByInning.slice(g.inning).every((runs) => runs === 0)
			&& list(memory, memoryRow) && memory.length <= pitchNumber && GameSave.memoryOf(memory).seen.length === memory.length
			&& list(swings, swingRow) && (!swings.length || swings.at(-1)[0] <= pitchNumber);
	}
	function valid(g, date, length) {
		return object(g) && g.date === date && g.length === length && SwingPlan.LENGTHS.includes(length)
			&& list(g.runsByInning, (runs) => whole(runs)) && g.runsByInning.length === length
			&& (g.status === "finished" || g.status === "closed" || g.status === "underway" && playable(g));
	}
	function gamesOf(book) {
		if (book?.schema !== SCHEMA || !object(book.games)) throw new Error("Invalid Swing Away book");
		for (const [date, day] of Object.entries(book.games)) {
			SwingPlan.day(date);
			if (!object(day) || !Object.entries(day).every(([n, g]) => String(+n) === n && valid(g, date, +n))) throw new Error(`Invalid game on ${date}`);
			// A bad or partial replay costs only the replay, never the attempt or the rest of the book.
			for (const game of Object.values(day)) {
				if (game.atBats !== undefined && (!list(game.atBats, atBatRow) || !SwingAtBats.covers(game))) {
					console.warn(`Incomplete Swing Away at-bats on ${date} (${game.length} innings)`);
					delete game.atBats;
				}
			}
		}
		return book.games;
	}

	const idOf = ({ date, length }) => `${date}/${length}`;
	const format = (games) => JSON.stringify({ schema: SCHEMA, games });
	const at = (games, { date, length }) => games[date]?.[length];
	const put = (games, game) => ({ ...games, [game.date]: { ...games[game.date], [game.length]: game } });
	// Two tabs can reach the same revision independently while one phone write is waiting.
	const matches = (now, expected) => now === expected || !!now && !!expected && now.revision === expected.revision
		&& now.pitchNumber === expected.pitchNumber && JSON.stringify(now) === JSON.stringify(expected);

	// One outstanding write per attempt, always conditional on the phone's last durable revision.
	// A failed Start waits separately: no other write can spend that attempt.
	function open(device, notice) {
		let games = {}, released, problem = "", cached, savedGames;
		const waiting = new Map(), starts = new Map();
		function tell(words, error) {
			if (problem === words) return;
			problem = words;
			notice(words, error);
		}
		const failed = (error) => tell(NOTICE, typeof device.retryStorage === "function" ? device.accessError : error);
		function readText(storage, value) {
			if (cached === value) return savedGames;
			let book;
			try {
				book = JSON.parse(value);
				savedGames = gamesOf(book);
			} catch (error) {
				if (book?.schema > SCHEMA) throw error;
				storage.setItem(OLD_KEY, value);
				failed(error);
				savedGames = {};
			}
			cached = value;
			return savedGames;
		}
		function withWaiting(latest) {
			for (const { expected, game } of waiting.values()) {
				if (matches(at(latest, game), expected)) latest = put(latest, game);
				else waiting.delete(idOf(game));
			}
			return latest;
		}

		// Open each time so a read alone (picker or Resume) sees other tabs without writing.
		function connect() {
			let storage, saved = false, latest;
			const book = SharedSave.open({
				load() {
					storage = typeof device.retryStorage === "function" ? device.retryStorage() : device;
					return storage.getItem(KEY) ?? format({});
				},
				parse(value) {
					latest = readText(storage, value);
					return withWaiting(latest);
				},
				start: games, format, leaves: () => true, unreadable: failed, unsaved: failed,
				store(value) {
					if (book.value === latest) return;
					storage.setItem(KEY, value);
					saved = true;
					cached = value;
					savedGames = book.value;
					waiting.clear();
					tell("");
				},
			});
			return { book, saved: () => saved };
		}
		function read() {
			released = null;
			games = connect().book.value;
			return games;
		}
		function write(expected, game) {
			const { date, length } = game, id = idOf(game);
			if (!valid(game, date, length)) throw new Error("Invalid Swing Away checkpoint");
			const { book, saved } = connect();
			const before = book.change((latest) => matches(at(latest, game), expected) ? put(latest, game) : latest);
			const conflict = before === book.value;
			games = !expected && !saved() ? before : book.value;
			if (!expected) {
				if (conflict || saved()) starts.delete(id);
				else starts.set(id, game);
			} else if (!conflict && !saved()) {
				waiting.set(id, { expected: waiting.get(id)?.expected ?? expected, game });
			}
			return { saved: !conflict && saved(), conflict, game: at(games, game) };
		}

		// Only this page's still-live take may be replaced, even when it projected the last out.
		function checkpoint(expected, next, replace) {
			if (replace ? expected !== released : expected.status !== "underway") return { saved: false, conflict: true, game: at(read(), expected) };
			if (next.date !== expected.date || next.length !== expected.length || next.pitchNumber !== expected.pitchNumber + (replace ? 0 : 1))
				throw new Error("Wrong pitch for this checkpoint");
			const result = write(expected, { ...next, revision: expected.revision + 1 });
			released = replace || result.conflict ? null : result.game;
			return result;
		}
		return {
			read,
			start(game) {
				released = null;
				if (game.pitchNumber || game.revision || game.status !== "underway") throw new Error("Expected a new game");
				return write(undefined, starts.get(idOf(game)) ?? game);
			},
			release: (expected, take) => checkpoint(expected, take, false),
			replace: (take, next) => checkpoint(take, next, true),
			close(expected, version) {
				released = null;
				return write(expected, { ...SwingDay.close(expected, version), revision: expected.revision + 1 });
			},
		};
	}

	return { KEY, open, swing };
})();

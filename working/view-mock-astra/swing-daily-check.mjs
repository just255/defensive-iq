// node swing-daily-check.mjs [page]: Swing Away's calendar, settled pitches and saved attempts on one shared phone.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { drawingParts, openPage, phone as pagePhone, pressAt, wordsIn } from "./stand-in-page.mjs";
import { argPage, checker, loadPage, mulberry32, pageDecl, sharedPhone } from "./tl-blocks.mjs";
import { brokenBlock } from "./wrong-versions.mjs";

const page = argPage(), { row, failures } = checker();
const blocks = ["tl-physics", "tl-play", "tl-pitching", "staff", "shared-save", "leaderboard-rivals", "lineup", "game-rules", "game-endings", "game-days", "game-script",
	"motion", "play-hands", "play-timeline", "play-moment", "game-save", "swing-plan", "swing-at-bats", "swing-day", "swing-save"];
const context = loadPage(blocks, page), { TL, Staff, SwingPlan, SwingDay, SwingSave, SwingAtBats, PlayTimeline, PlayMoment } = context;
const fieldOfBearing = pageDecl(page, "fieldOfBearing", { TL });
const same = (got, wanted) => assert.deepEqual(structuredClone(got), structuredClone(wanted));
const first = "2027-01-01", dateOf = (d) => SwingPlan.date(new Date(2027, 0, d + 1)), lengths = [3, 6, 9];

row("T1 calendar and practice pool", () => {
	same(SwingPlan.LENGTHS, lengths);
	assert.equal(SwingPlan.date(new Date(2026, 11, 31, 23, 59, 59, 999)), "2026-12-31");
	assert.equal(dateOf(0), first);
	assert.equal(SwingPlan.day("2027-11-08") - SwingPlan.day("2027-11-06"), 2);
	assert.throws(() => SwingPlan.day("2027-02-29"));
	assert.throws(() => SwingPlan.assignment(first, 4));
	for (let d = -1; d <= 162; d++) {
		const date = dateOf(d), index = (d + 162) % 162, used = new Set();
		assert.equal(SwingPlan.day(date), d);
		lengths.forEach((n, i) => {
			const pitcherId = Staff.PITCHERS[(index + 2 * i) % 5].id;
			same(SwingPlan.assignment(date, n), { pitcherId, seed: `swing-v1-${index + 1}-${n}` });
			used.add(pitcherId);
		});
		assert.equal(used.size, 3);
		same(SwingPlan.reserved(date), used);
		const pool = SwingPlan.practice(date);
		assert.equal(pool.length, 2);
		for (const [i, man] of pool.entries()) {
			assert(!used.has(man.id));
			for (const u of [0, 1]) assert.equal(Staff.next(man.id, u, pool), pool[1 - i]);
			for (const id of used) assert.equal(Staff.next(id, i, pool), man);
		}
	}
	return [true, "162 days and both wraps"];
});

const version = "0.84.0", update = "0.85.0", start = (n = 3, date = first) => SwingDay.start(date, n, version, "new", "tap");
const empty = [-1, -1, -1], zero = { atBats: 0, hits: 0, homers: 0, runs: 0, walks: 0, strikeouts: 0, outs: 0 };
const pitch = { kind: "four-seam", stage: "first", region: "in", swung: false, worth: -.034 };
const strike = (g) => ({ ...g, result: {}, row: pitch, strikes: g.strikes + 1 });
const line = { h: 3, ab: 12, hr: 1, rbi: 2 };
function record(g, settled, facts) {
	settled.atBat = SwingAtBats.record(g, settled, { scored: [], line, mph: 92.5, timing: null, fieldOfBearing, ...facts });
	return settled;
}
const out = (g) => record(g, { ...g, result: { terminal: true, strikeout: true }, row: pitch, outs: g.outs + 1, bases: g.outs === 2 ? empty : g.bases,
	tally: { ...g.tally, atBats: g.tally.atBats + 1, outs: g.tally.outs + 1, strikeouts: g.tally.strikeouts + 1 } });
function homer(g, runs, feet, swing) {
	const { tally } = g;
	const play = { scoring: "home_run", hit: true, fielder: "", out_how: "", runner_out: "", ball_type: "fly_ball", sample: () => ({ ball: new TL.Vec3(0, 4, -100) }) };
	return record(g, { ...g, result: { terminal: true }, row: { ...pitch, swung: true }, bases: empty, feet, swing,
		tally: { ...tally, atBats: tally.atBats + 1, hits: tally.hits + 1, homers: tally.homers + 1, runs: tally.runs + runs } },
		{ play, scored: [...g.bases.filter((s) => s !== -1).reverse(), g.up], timing: "early", contact: { exit_mph: 107.2 } });
}
function ended({ memory, bases, balls, strikes, up, kinds, ...kept }, status) {
	return { ...kept, status, endVersion: update };
}

row("T3 line scores, order and final outs", () => {
	for (const n of lengths) {
		const cells = Array(n).fill(0), fresh = start(n);
		same(fresh, { date: first, length: n, planVersion: 1, ...SwingPlan.assignment(first, n), status: "underway", revision: 0, startVersion: version,
			endVersion: null, hitting: "new", aim: "tap", runsByInning: cells, runs: 0, hits: 0, homers: 0, longestFt: 0, inning: 1, outs: 0, bases: empty,
			balls: 0, strikes: 0, up: 0, pitchNumber: 0, kinds: [], tally: zero, memory: [], swings: [], atBats: [] });
		delete fresh.atBats;   // This fixture starts with the bases loaded and no history.
		const loaded = { ...fresh, bases: [7, 6, 5], up: 8, balls: 3, strikes: 2, pitchNumber: 5, kinds: Array(5).fill(pitch.kind), memory: Array(5).fill(pitch) };
		const foul = { ...pitch, swung: true, stage: "two", worth: 0 }, saved = structuredClone(loaded);
		const two = SwingDay.next(loaded, { ...loaded, row: foul, result: {} }, version);
		same(loaded, saved);
		same(two, { ...loaded, pitchNumber: 6, kinds: [...loaded.kinds, foul.kind], memory: [...loaded.memory, foul] });
		same(SwingDay.next(two, null, version), { ...two, pitchNumber: 7 });
		const tally = { ...zero, walks: 1, runs: 1 }, bases = [8, 7, 6];
		const walk = SwingDay.next(two, { ...two, balls: 4, bases, tally, row: pitch, result: { terminal: true, walk: true } }, version);
		cells[0] = 1;
		same(walk, { ...fresh, pitchNumber: 7, runs: 1, bases, tally, runsByInning: cells, memory: [...two.memory, pitch] });
		let g = SwingDay.next(walk, homer(walk, 4, 425), version);
		g = SwingDay.next(g, homer(g, 1, 390), version);
		cells[0] = 6;
		const line = { ...tally, atBats: 2, runs: 6, homers: 2, hits: 2 };
		same(g, { ...fresh, runsByInning: cells, runs: 6, hits: 2, homers: 2, longestFt: 425, up: 2, pitchNumber: 9, tally: line,
			memory: [...walk.memory, { ...pitch, swung: true }, { ...pitch, swung: true }] });
		const scored = structuredClone(g);
		for (let i = 1; i <= 3 * n; i++) {
			const last = i === 3 * n, before = { ...g, bases: [1, 0, -1] };
			g = SwingDay.next(before, out(before), update);
			const expected = { ...scored, inning: last ? n : 1 + Math.floor(i / 3), outs: last ? 3 : i % 3, bases: i % 3 ? before.bases : empty,
				pitchNumber: 9 + i, tally: { ...line, atBats: i + 2, outs: i, strikeouts: i }, up: (2 + i) % 9, memory: [...scored.memory, ...Array(i).fill(pitch)] };
			same(g, last ? ended(expected, "finished") : expected);
		}
		assert.throws(() => SwingDay.next(g, null, update));
		assert.throws(() => SwingDay.close(g, update));
		const games = { [first]: { [n]: g }, [dateOf(1)]: { [n]: start(n, dateOf(1)) } };
		assert.equal(SwingDay.best(games, n), 6);
		assert.equal(SwingDay.streak(games, n), 1);
		for (const d of [3, 2]) games[dateOf(d)] = { [n]: SwingDay.close(start(n, dateOf(d)), update) };
		assert.equal(SwingDay.streak(games, n), 2);
		games[dateOf(1)][n] = SwingDay.close(games[dateOf(1)][n], update);
		assert.equal(SwingDay.streak(games, n), 4);
		assert.equal(SwingDay.best(games, n), 6);
		assert.equal(SwingDay.best(games, n === 3 ? 6 : 3), null);
	}
	return [true, "3, 6, 9 including undecided"];
});

const key = "count-swing-daily", old = "count-swing-daily-old", other = { "count-full-game": "unchanged", "count-lineup": "also unchanged" };
function phone(value = null) {
	const main = sharedPhone(value), keys = { ...other };
	return { main, keys,
		getItem: (name) => name === key ? main.getItem() : keys[name] ?? null,
		setItem(name, text) {
			if (name === key) main.setItem(name, text);
			else if (main.full) throw new Error("no backup space");
			else keys[name] = text;
		} };
}
const open = (device, notices = []) => SwingSave.open(device, (words) => notices.push(words));
function kept(change) {
	assert(change.saved && !change.conflict);
	return change.game;
}
const release = (book, game, settled) => book.release(game, SwingDay.next(game, settled, update));
const tap = { ms: 417.126, point: { x: -.18267, y: .81234 }, aim: { x: -.18267, y: .80346 },
	hitting: "new", aimChoice: "tap", pageAimed: false, choice: "power", hit: "fly" };
const held = { ...tap, pageAimed: true, heldMs: 612.347 };
row("T4 reload, update, midnight and stale tabs", () => {
	const device = phone(), a = open(device), b = open(device);
	assert.equal(SwingSave.KEY, key);
	const initial = kept(a.start(start())), six = kept(b.start(start(6)));
	assert(b.start(start()).conflict);
	const older = b.read()[first][3];
	let g = initial;
	for (let i = 0; i < 8; i++) g = kept(release(a, g, out(g)));
	const take = kept(release(a, g, out(g)));
	assert.equal(take.status, "finished");
	const row = SwingSave.swing(9, held);
	same(row, [9, 417.13, -.1827, .8123, -.1827, .8035, 71, 612.35]);
	same(SwingSave.swing(9, tap), [...row.slice(0, 6), 67]);
	assert.equal(held.ms, 417.126);
	const hit = SwingDay.next(g, homer(g, 1, 432, row), update);
	assert(b.replace(take, hit).conflict);
	const scored = kept(a.replace(take, hit));
	same(scored, { ...hit, revision: 10 });
	assert(a.replace(take, hit).conflict);
	assert(release(b, older, strike(older)).conflict);
	const later = open(device);
	same(later.read(), { [first]: { 3: scored, 6: six } });
	const resumed = later.read()[first][3];
	const last = kept(release(later, resumed, out(resumed)));
	same(last, ended({ ...scored, revision: 11, pitchNumber: 10, outs: 3, tally: { ...scored.tally, atBats: 10, outs: 9, strikeouts: 9 },
		atBats: [...scored.atBats, out(scored).atBat] }, "finished"));
	assert(!open(device).start(start()).saved);
	assert(release(a, scored, out(scored)).conflict);
	const looking = kept(release(b, six, strike(six)));
	const sixHit = kept(b.replace(looking, SwingDay.next(six, homer(six, 1, 391, SwingSave.swing(1, tap)), update)));
	const tomorrow = open(device), yesterday = tomorrow.read()[first][6];
	same(yesterday, sixHit);
	const closed = kept(tomorrow.close(yesterday, update));
	same(closed, ended({ ...sixHit, revision: 3 }, "closed"));
	assert(tomorrow.close(yesterday, update).conflict);
	assert(release(b, sixHit, strike(sixHit)).conflict);
	const today = kept(tomorrow.start(start(3, dateOf(1))));
	same(open(device).read(), { [first]: { 3: last, 6: closed }, [dateOf(1)]: { 3: today } });
	same(device.keys, other);
	// A later schedule cannot change a kept arm or seed. Only the cells of an older final are required.
	const assigned = { ...start(), planVersion: 2, seed: "original", pitcherId: six.pitcherId };
	const minimal = { date: first, length: 6, status: "closed", runsByInning: [3, 0, 0, 0, 0, 0] };
	const compatible = { [first]: { 3: assigned, 6: minimal } };
	same(open(phone(JSON.stringify({ schema: 1, games: compatible }))).read(), compatible);
	assert.equal(SwingDay.best(compatible, 6), 3);
	return [true, "take replaced, both results locked"];
});

function reloadEveryPitch(save) {
	const device = phone(), book = () => save.open(device, assert.fail), read = () => book().read()[first][3];
	kept(book().start(start()));
	const expected = [];
	for (let i = 0; i < 10; i++) {
		for (let j = 0; j < 2; j++) {
			const g = read();
			kept(release(book(), g, strike(g)));
			same(read().atBats, expected);
		}
		const g = read(), current = book(), looking = out(g), take = kept(release(current, g, looking));
		same(read().atBats, [...expected, looking.atBat]);
		if (i === 8) {
			assert.equal(read().status, "finished");
			const hit = homer(g, 1, 419, save.swing(g.pitchNumber + 1, tap));
			kept(current.replace(take, SwingDay.next(g, hit, update)));
			expected.push(hit.atBat);
			assert.equal(JSON.parse(device.main.text).games[first][3].atBats.length, expected.length, "take counted twice");
			same(read().atBats, expected);
		} else expected.push(looking.atBat);
	}
	const game = read(), bats = SwingAtBats.list(game), hit = bats[8];
	assert.equal(game.status, "finished");
	assert.equal(bats.length, 10);
	same([hit.pitch, hit.timing, hit.stats, hit.avg, hit.before.today.hr, hit.after.today.hr, bats[9].before.today.so],
		[{ kind: pitch.kind, mph: 92.5 }, "early", line, .25, 0, 1, 1]);
	same(SwingAtBats.dots(game), [{ kind: "homer", feet: 419, degrees: 0, exitMph: 107.2 }]);
}
row("P1 every pitch reopened", () => {
	reloadEveryPitch(SwingSave);
	const write = "const result = write(expected, { ...next, revision: expected.revision + 1 });";
	const wrong = brokenBlock(blocks, page, "swing-save", [[write, "if (replace) next.atBats = [...expected.atBats, next.atBats.at(-1)]; " + write]]);
	assert.throws(() => reloadEveryPitch(wrong.SwingSave), /take counted twice/);
	return [true, "30 pitches, last out replaced, duplicate caught"];
});

const savedPhone = (g) => phone(JSON.stringify({ schema: 1, games: { [first]: { [g.length]: g } } }));
row("P1 old, incomplete and damaged lists", () => {
	let game = start();
	for (let i = 0; i < 5; i++) game = SwingDay.next(game, out(game), version);
	const { atBats, ...older } = game, damaged = structuredClone(atBats);
	damaged[2][9] = "fast";
	const warnings = [], original = context.console;
	context.console = { warn: (words) => warnings.push(words) };
	try {
		for (const rows of [undefined, atBats.slice(2), atBats.slice(0, 3), damaged, [null], {}]) {
			const device = savedPhone({ ...older, atBats: rows }), book = open(device);
			let g = book.read()[first][3];
			same(g, older);
			while (g.status === "underway") g = kept(release(book, g, out(g)));
			same(open(device).read()[first][3], g);
			assert(!("atBats" in g) && !SwingAtBats.covers(g));
			same(SwingAtBats.dots(g), []);
			same(SwingAtBats.list(g), []);
		}
		assert(warnings.length >= 5);
	} finally {
		context.console = original;
	}
	return [true, "all six games resumed and finished without a replay"];
});

// Eleven pitches an inning, eight swings, half held. Keep every row through the last out.
function fullGame(n, date) {
	let g = start(n, date);
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < 11; j++) {
			const number = g.pitchNumber + 1, offer = j % 3 !== 2;
			const play = j === 0 ? homer(g, 1, 410) : [4, 7, 10].includes(j) ? out(g) : strike(g);
			if (offer) {
				play.swing = SwingSave.swing(number, j % 2 ? tap : held);
				play.row = { ...play.row, swung: true };
			}
			play.strikes = Math.min(2, play.strikes);
			g = SwingDay.next(g, play, version);
			g.revision += offer ? 2 : 1;
		}
	}
	assert.equal(g.status, "finished");
	assert.equal(g.swings.length, 8 * n);
	return g;
}
row("T4 size of 162 full days", () => {
	const games = {};
	for (let d = 0; d < 162; d++) {
		const date = dateOf(d);
		games[date] = Object.fromEntries(lengths.map((n) => [n, fullGame(n, date)]));
	}
	const device = phone(JSON.stringify({ schema: 1, games })), book = open(device);
	kept(book.start(start(3, dateOf(162))));
	const text = device.main.text;
	assert(JSON.stringify(JSON.parse(text), (key, value) => key === "atBats" && Array.isArray(value) ? undefined : value).length < 1500000);
	assert(extraBytes(games[first][9]) <= 6144);
	const all = open(device).read();
	assert.equal(Object.keys(all).length, 163);
	for (const [date, day] of Object.entries(games)) same(all[date], day);
	return [true, `${Buffer.byteLength(text)} UTF-8 bytes including day 163 Start, +${extraBytes(games[first][9])} per 9 innings`];
});
function extraBytes({ atBats }) {
	return Buffer.byteLength(JSON.stringify({ atBats })) - 1;   // Two braces off, one comma on.
}

const notice = "Your game couldn't be saved. Keep this page open and try again.";
row("T8 blocked, read and write failures", () => {
	const warnings = [], blocked = pageDecl(page, "deviceStore", { console: { warn: (words) => warnings.push(words) } });
	const said = [], denied = open(blocked, said);
	assert.equal(warnings.length, 1);
	assert.equal(blocked.getItem(key), null);
	assert(!denied.start(start()).saved);
	same(denied.read(), {});
	same(said, [notice]);
	for (const fault of ["shut", "full"]) {
		const device = phone(), notices = [], book = open(device, notices), six = kept(book.start(start(6)));
		const original = device.main.text;
		device.main[fault] = true;
		assert(!book.start(start()).saved);
		assert(!book.start(start()).saved);
		same(book.read(), { [first]: { 6: six } });
		same(notices, [notice]);
		assert.equal(device.main.text, original);
		device.main[fault] = false;
		const initial = kept(book.start({ ...start(), hitting: "standard" }));
		same(initial, start());
		assert(book.start(start()).conflict);
		same(notices, [notice, ""]);
		device.main[fault] = true;
		const take = release(book, initial, strike(initial));
		assert(!take.saved && !take.conflict);
		const swing = SwingDay.next(initial, homer(initial, 1, 398, SwingSave.swing(1, tap)), version);
		const hit = book.replace(take.game, swing);
		assert(!hit.saved && !hit.conflict);
		same(book.read()[first][3], { ...swing, revision: 2 });
		device.main[fault] = false;
		same(open(device).read()[first][3], initial);
		const next = kept(release(book, hit.game, strike(hit.game)));
		assert.equal(next.runs, 1);
		assert.equal(next.revision, 3);
		same(open(device).read(), { [first]: { 3: next, 6: six } });
		same(notices, [notice, "", notice, ""]);
		same(device.keys, other);
	}
	return [true, "one notice, one Start, running game retried"];
});

row("T8 damaged saves and newer books", () => {
	const bad = (change) => JSON.stringify({ schema: 1, games: { [first]: { 3: { ...start(), ...change } } } });
	for (const value of ["{", '{"version":1,"days":{}}', bad({ outs: 3 }), bad({ bases: [1, 2, 9] }), bad({ memory: [{}] }),
		bad({ tally: {} }), bad({ swings: [[1]] }), bad({ kinds: ["unknown"] }), bad({ runsByInning: [1, 0, 0] }), bad({ seed: "" })]) {
		const device = phone(value), said = [], book = open(device, said);
		same(book.read(), {});
		same(device.keys, { ...other, [old]: value });
		kept(book.start(start()));
		same(open(device).read(), { [first]: { 3: start() } });
		same(said, [notice, ""]);
	}
	for (const value of ["bad", '{"schema":2,"games":{}}']) {
		const device = phone(value), said = [], book = open(device, said);
		device.main.full = value === "bad";
		assert(!book.start(start()).saved);
		same(book.read(), {});
		same(said, [notice]);
		same(device.keys, other);
		assert.equal(device.main.text, value);
		device.main.full = false;
		if (value === "bad") {
			kept(book.start(start()));
			assert.equal(device.keys[old], value);
		}
	}
	return [true, "backup required, future schema untouched"];
});

row("T8 stale retry", () => {
	const device = phone(), a = open(device), b = open(device);
	const g = kept(a.start(start()));
	device.main.full = true;
	const failed = release(a, g, out(g));
	assert(!failed.saved);
	device.main.full = false;
	const newer = kept(release(b, g, strike(g)));
	assert(release(a, failed.game, out(failed.game)).conflict);
	const nine = kept(a.start(start(9)));
	same(open(device).read(), { [first]: { 3: newer, 9: nine } });
	return [true, "other tab wins"];
});
function screens(today, earlier = {}) {
	const games = { ...earlier, [first]: today };
	const room = openPage(dirname(page instanceof URL ? fileURLToPath(page) : page), "", phone(JSON.stringify({ schema: 1, games })));
	const screen = room.look("swingScreen"), words = (id) => wordsIn(room.find(id).innerHTML);
	room.find("swing-title").firstChild = true;   // The stand-in has no cast sign to copy.
	screen.show();
	return { picker: words("swing-picker"), final(n) {
		const book = room.look("SwingDaily").read().games;
		screen.result(book[first][n], book);
		return words("swing-won") + " " + words("swing-result");
	} };
}
row("P2 three lengths on the picker", () => {
	const { picker, final } = screens({ 6: start(6), 9: fullGame(9, first) });
	assert(picker.includes("Today's games New games tomorrow 3 innings Ready Play today's game 6 innings Under way 0 runs 1st inning Resume"));
	const score = "Inning 1 2 3 4 5 6 7 8 9 R Herons 1 1 1 1 1 1 1 1 1 9";
	assert(picker.endsWith(`9 innings 9 runs ${score} 36 AB 9 H 9 HR 0 BB 27 K Full game ›`));
	assert(!picker.includes("Best"));
	assert(final(9).includes(score));
	return [true, "Ready, Resume and nine innings"];
});
row("P2 one reminder for today's finished games", () => {
	const yesterday = dateOf(-1);
	assert(!screens({ 6: start(6) }, { [yesterday]: { 3: fullGame(3, yesterday) } }).picker.includes("tomorrow"));
	const old = { date: first, length: 3, status: "finished", runsByInning: [0, 1, 0], hits: 2, homers: 0 };
	const { picker } = screens({ 3: old, 6: fullGame(6, first), 9: fullGame(9, first) });
	assert.equal(picker.match(/tomorrow/g)?.length, 1);
	assert(picker.includes("Today's games New games tomorrow 3 innings 1 run Inning 1 2 3 R Herons 0 1 0 1 2 H 0 HR Full game ›"));
	assert.equal(picker.match(/Full game ›/g)?.length, 3);
	return [true, "only today, three results, partial totals"];
});
function strikeouts(g) {
	while (g.status === "underway") g = SwingDay.next(g, out(g), version);
	return g;
}
row("P2 the fastest ball is caught", () => {
	const g = start(), one = SwingDay.next(g, homer(g, 1, 412), version), caught = out(one);
	caught.result.strikeout = false;
	caught.tally.strikeouts--;
	const play = { scoring: "out", hit: false, fielder: "CF", out_how: "caught", runner_out: "", ball_type: "line_drive", sample: () => ({ ball: new TL.Vec3(0, 2, -70) }) };
	const game = strikeouts(SwingDay.next(one, record(one, caught, { play, timing: "on time", contact: { exit_mph: 111.7 } }), version));
	const yesterday = dateOf(-1), { picker, final } = screens({ 3: game }, { [yesterday]: { 3: fullGame(3, yesterday) } });
	assert(picker.includes("3 innings 1 run Inning 1 2 3 R Herons 1 0 0 1 10 AB 1 H 1 HR 0 BB 8 K"));
	assert.equal(final(3), "● HR ● hit ○ out 1 run Final · 3 innings Inning 1 2 3 R Herons 1 0 0 1 1 of 10 H 1 HR 0 BB 8 K 412 ft Longest HR 112 mph Max exit velo Best so far 3 runs Days played in a row 2 Done Watch it back");
	return [true, "412 ft, 112 mph, two days"];
});
row("P2 no balls in play", () => {
	const { final } = screens({ 3: strikeouts(start()) });
	assert.equal(final(3), "0 runs Final · 3 innings Inning 1 2 3 R Herons 0 0 0 0 0 of 9 H 0 HR 0 BB 9 K None Longest HR None Max exit velo Best so far 0 runs Days played in a row 1 Done Watch it back");
	return [true, "no key, both None"];
});
row("P2 only the numbers kept", () => {
	const { atBats, ...oldGame } = fullGame(3, first);
	for (const game of [oldGame, { ...oldGame, atBats: atBats.slice(0, 6) }]) {
		const words = screens({ 3: game }).final(3);
		assert(words.startsWith("3 runs Final") && words.includes("3 of 12 H 3 HR 0 BB 9 K 410 ft Longest HR Best so far"));
	}
	const closed = { date: first, length: 3, status: "closed", inning: 2, runsByInning: [0, 1, 0] };
	assert.equal(screens({ 3: closed }).final(3), "1 run Closed · 3 innings · 2nd inning Inning 1 2 3 R Herons 0 1 0 1 Best so far 1 run Days played in a row 1 Done");
	return [true, "old, partial and line score alone"];
});

// Feed live plays through the same scorer as the page. Keep the simulation's answer separately from the save.
function simulate(n, seed) {
	const game = {}, rng = mulberry32(seed), expected = [];
	const count = pageDecl(page, "count", { game, mode: "live" }), inningOver = pageDecl(page, "inningOver", { game, TL });
	const addOuts = pageDecl(page, "addOuts", { game, TL, count, inningOver });
	const score = pageDecl(page, "ballInPlay", { game, count, addOuts, playText: () => "" });
	let g = start(n);
	while (g.status === "underway") {
		const exit_mph = 55 + 55 * rng(), state = TL.Launch.launch_state(exit_mph, 75 * rng() - 15, 88 * rng() - 44,
			{ pitch_ms: 38, attack_deg: 9, descent_deg: -6, spin_in: 0 }, new TL.Vec2(0, 0));
		state.contact_at = new TL.Vec3(0, .9, TL.Field.FRONT_Z);
		const play = TL.PlayCount.simulate({ launch: state, t_contact: .45, bases: g.bases, outs: g.outs, batter: g.up, rng });
		if (!play.scoring) continue;
		const feet = play.scoring === "home_run" ? Math.round(TL.Flight.predict(state.contact_at, state.velocity, 12, state.spin).distance * TL.Units.M_TO_FT) : 0;
		game.tally = { ...g.tally };
		game.outs = g.outs;
		const result = score(play), settled = record(g, { ...g, ...game, row: { ...pitch, swung: true }, feet, result },
			{ play, scored: game.scored, contact: { state, exit_mph }, timing: "on time", withBattedFlight: (_, fly) => fly() });
		expected.push({ inning: g.inning, half: 1, outs: g.outs + play.outs, bases: play.bases_after, runs: [0, g.runs + play.runs] });
		g = SwingDay.next(g, settled, version);
	}
	const saved = open(savedPhone(g)).read()[first][n], bats = SwingAtBats.list(saved);
	assert.equal(bats.length, expected.length, `missing rows, seed ${seed}`);
	assert.equal(SwingAtBats.dots(saved).length, expected.length);
	return { saved, bats, expected, bytes: extraBytes(saved) };
}

function firstWalk() {
	const g = start(), walk = record(g, { ...g, bases: [0, -1, -1], result: { terminal: true, walk: true }, row: pitch, tally: { ...zero, walks: 1 } });
	return SwingDay.next(g, walk, version);
}

row("P2 choices, catches, hits and the standing field", () => {
	const before = { ...start(), up: 1, bases: [0, -1, -1] }, force = { scoring: "fielders_choice", fielder: "SS", made: 1, force: 1,
		slot: 1, left: [1, -1, -1], after: { outs: 1 }, before, feet: 115, degrees: -17, scored: [], runs: 0 };
	const ground = { ...force, scoring: "out", out_how: "thrown out at first", made: 2, left: empty };
	const caught = { ...ground, out_how: "caught", fielder: "LF", ball_type: "line_drive", feet: 242 };
	const hit = { ...force, hit: true, made: 0, scoring: "single", field: "left", left: [1, -1, 0] };
	for (const bat of [{ ...force, force: 0 }, { ...ground, made: 3 }, caught, { ...ground, out_how: "out unassisted at second" },
		{ ...hit, made: 1 }, { ...ground, fielder: "C" }]) assert.equal(SwingAtBats.entry(bat), null);
	for (const [bat, kind] of [[force, "fielder's choice"], [ground, "double play"], [{ ...caught, made: 1, left: before.bases }, "fly out"],
		[{ ...caught, made: 1, left: before.bases, fielder: "2B", ball_type: "fly_ball" }, "pop out"],
		[hit, "single"], [{ ...hit, fielder: "", scoring: "ground_rule_double", left: [-1, 1, 0] }, "double"]]) {
		const entry = SwingAtBats.entry(bat);
		assert.equal(entry.play.kind, kind);
		if (bat.hit) assert.equal(entry.play.fielder, "LF");
		PlayTimeline.make(entry, TL.PlayCount.COUNT_PARK);
	}
	const walked = firstWalk(), struck = SwingDay.next(walked, out(walked), version);
	same(SwingAtBats.dots(struck), []);
	same(SwingAtBats.list(struck).map((bat) => SwingAtBats.entry(bat).play.kind), ["walk", "strikeout"]);
	return [true, "six standing, eight drawn"];
});

const samples = [];
row("P2 live results and the final board", () => {
	const park = TL.PlayCount.COUNT_PARK, wrong = [], sizes = [];
	let total = 0, drawn = 0;
	for (let i = 0; total < 655; i++) {
		const n = lengths[i] ?? 9, sample = simulate(n, i + 1), { bats, expected, bytes } = sample;
		if (i < lengths.length) samples.push(sample);
		if (n === 9) sizes.push(bytes);
		for (const [j, bat] of bats.entries()) {
			total++;
			const { today, ...after } = bat.after;
			same(after, expected[j]);
			const entry = SwingAtBats.entry(bat);
			if (!entry) continue;
			try {
				const play = PlayTimeline.make(entry, park);
				same(PlayMoment.boardAt(play, play.dur), expected[j]);
				drawn++;
			} catch (error) {
				wrong.push(`game ${i + 1} play ${j + 1} ${entry.play.kind} ${bat.fielder}: ${error.message}`);
			}
		}
	}
	assert(!wrong.length, wrong.slice(0, 8).join("\n"));
	assert(drawn >= .95 * total, `${drawn} of ${total}`);
	assert(Math.max(...sizes) <= 6144, sizes.join(", "));
	return [true, `${drawn}/${total} drawn, all boards match, 9 innings +${Math.min(...sizes)} to ${Math.max(...sizes)} bytes`];
});
function firstFly(date, offset, calm = false) {
	const room = openPage(dirname(page instanceof URL ? fileURLToPath(page) : page), "?mode=live&contact=new&aim=auto", pagePhone(), null, date);
	const daily = room.look("SwingDaily"), follow = {};
	room.page.beginFollow = pageDecl(page, "beginFollow", { TL, follow, mode: "live", FOLLOW_MIN_SPEED: pageDecl(page, "FOLLOW_MIN_SPEED"),
		menuMotion: { matches: calm }, camera: { position: { clone: () => ({}) } }, syncOrbit() {} });
	daily.start(daily.today(), 3);
	room.look("newGame")();
	room.look("nextAtBat")(true);
	room.pick({ swing: "power", hit: "fly" });
	const ms = pressAt(room.pitch(), offset);
	room.tap({ x: 0, y: .8 }, ms);
	room.wait(500 - ms);
	return { room, follow, daily, play: room.game.play };
}

row("homer shot in Swing Away, ordinary follow on a fly out", () => {
	const { play, follow } = firstFly(first, 0);
	assert.equal(play.ruling, "caught");
	assert.equal(follow.homer, false);
	for (const calm of [false, true]) {
		const { play, follow } = firstFly(dateOf(1), -18, calm);
		assert.equal(follow.homer, true);
		assert.equal(!!follow.low, !calm);
		assert(play.t_end > play.t_ball && play.sample(play.t_end).ball.z < play.sample(play.t_ball).ball.z);
		assert(!play.sparks);
	}
	return [true, "past the fence, low shot only with motion"];
});

row("Swing Away homer keeps the original scoring and saved row", () => {
	const { room, play, daily } = firstFly(dateOf(1), -18);
	room.finish();
	assert.equal(daily.record.seed, "swing-v1-2-3");
	same([play.scoring, play.runs, room.game.tally.runs, room.game.bases], ["home_run", 1, 1, empty]);
	same(daily.record.atBats, [[1, 0, 0, empty, 0, empty, [0], "home_run", "sinker", 93.6, 2, 0, 0, 0, 0, "", 0, "", 0, "fly_ball", "left", 392, -29.18, 103.9]]);
	return [true, "392 ft, one run, bases empty"];
});

row("a homer leaves the field sign hidden and silent", () => {
	const { room, play, daily } = firstFly(dateOf(1), -18), sign = room.find("homer-sign");
	assert.equal(play.ruling, "home_run");
	room.wait(play.t_ball * 1000 - 499);
	assert(sign.hidden && !sign.innerHTML);
	room.finish();
	assert(sign.hidden && !sign.innerHTML);
	assert.equal(room.look("homerSign.distance"), "392 ft");
	assert.equal(daily.record.longestFt, 392);
	return [true, "392 ft saved and in the card, no sign at the wall or in review"];
});

row("when enabled the call at the wall uses the saved feet, never on a foul or in the derby", () => {
	function enable(room) {
		const { show, clear } = pageDecl(page, "homerSign", { HOMER_SIGN_ENABLED: true, $: room.find,
			...room.look("({ game, mode, derbyMode, HOMER_NAMES })") });
		Object.assign(room.look("homerSign"), { show, clear });
	}
	const { room, play, daily } = firstFly(dateOf(1), -18), sign = room.find("homer-sign");
	enable(room);
	assert(!sign.hidden);
	room.wait(play.t_ball * 1000 - 501);
	assert.equal(sign.innerHTML, "");
	room.wait(2);
	const call = `<h2>Home run!</h2><p>${daily.record.longestFt} ft</p>`;
	assert.equal(sign.innerHTML, call);
	room.finish();
	assert.equal(sign.innerHTML, call);
	room.look("nextAtBat")();
	assert.equal(sign.innerHTML, "");

	const foul = firstFly(dateOf(1), -40);
	enable(foul.room);
	assert.equal(foul.play.ruling, "foul");
	foul.room.finish();
	assert.equal(foul.room.find("homer-sign").innerHTML, "");
	const derby = openPage(room.folder, "?mode=derby&seed=carry4&level=mlb&contact=new&aim=auto");
	enable(derby);
	derby.pick({ swing: "power", hit: "fly" });
	derby.tap({ x: 0, y: .8 }, pressAt(derby.pitch()));
	assert.equal(derby.game.play.ruling, "home_run");
	derby.finish();
	assert.equal(derby.find("homer-sign").innerHTML, "");
	return [true, wordsIn(call)];
});

// Press the buttons the screen wrote. A stand-in has no ancestors to pass its click up to.
function replay(saved, calm = false, holdCity = false) {
	const room = openPage(dirname(page instanceof URL ? fileURLToPath(page) : page), "", pagePhone({ [key]: savedPhone(saved).getItem(key) }));
	const { find, look } = room, screen = look("swingScreen"), history = look("history");
	if (holdCity) Object.assign(look("parkCity"), { isMaking: true, isMissing: true, reach: null });
	room.calm = calm;
	find("swing-title").firstChild = true;
	look("menuStep")({ group: "swing" });
	look("menuStep")(screen.step(saved));
	screen.result(saved, { [first]: { [saved.length]: saved } });
	function click(id, data) {
		const panel = find(id), target = panel.querySelectorAll("button").find(button => Object.entries(data).every(([k, v]) => button.dataset[k] === v));
		assert(target, JSON.stringify(data));
		panel.onclick({ target });
	}
	const watch = () => click("swing-result", { do: "watch" }), press = what => click("swing-controls", { do: what });
	const current = () => String(Number(find("swing-controls").innerHTML.match(/<\/small>(\d+) of/)[1]) - 1);
	const words = id => wordsIn(id === "swing-batter" ? ["swing-stats", "swing-other"].map(part => find(part).innerHTML).join(" ") : find(id).innerHTML);
	function pick(i) {
		for (let n = 0; Number(current()) !== i && n < saved.atBats.length; n++) press(Number(current()) > i ? "previous" : "next");
		assert.equal(current(), String(i));
	}
	const pass = ms => room.pass(ms, 60);
	function until(test) {
		for (let elapsed = 0; elapsed < 60000 && !test(); elapsed += 60) pass(60);
		assert(test(), `stuck at ${current()}: ${words("swing-won")} ${room.warnings}`);
	}
	watch();
	return { room, watch, press, history, current, words, pass, until, pick };
}

// Let the real timeline, sign, clock and controls run. Stand in only for the park's 3D pictures.
function withTrot(saved = fullGame(3, first), calm = false) {
	const watch = replay(saved, calm), { room } = watch, { find, look } = room;
	const seen = { plans: 0, leaves: 0, covered: false }, trot = look("homerTrot");
	const { plan, show, leave } = trot, { THREE } = room.page;
	const nothing = () => {};
	Object.assign(room.page, {
		getComputedStyle: () => ({ top: "0px" }), v: (...xyz) => new THREE.Vector3(...xyz),
		renderer: { getContext: () => ({ isContextLost: () => false }), render() { seen.frames++; } },
		parkPeople: { forTrot: nothing, spots: [] }, hitter: { body: {} }, landingRing: {}, batterShadow: nothing,
	});
	seen.frames = 0;
	look("parkScene").on = { object: new THREE.Group() };
	look("parkCrowd").cheerFor = () => nothing;
	Object.defineProperty(look("towerLamps"), "all", { value: [] });
	Object.defineProperty(look("trotMen"), "spots", { value: [] });
	Object.assign(look("trotMen"), { ready: nothing, enlarge: nothing, put: nothing, clear: nothing });
	look("fireworks").load = nothing;
	find("body").toggleAttribute = (name, on) => { if (name === "data-trot") seen.covered = on; };
	Object.assign(trot, {
		plan(...args) {
			seen.plans++;
			return plan(...args);
		},
		show(made, t, changed) {
			seen.now = t;
			seen.made = made;
			return show(made, t, changed);
		},
		leave() { seen.leaves++; leave(); }
	});
	const phase = () => find("swing-replay").dataset.phase;
	const clear = () => {
		assert(!seen.covered && !find("plays-from-above").querySelector("canvas").style.opacity);
		assert.equal(find("play-sign").innerHTML, "");
	};
	function checkHold() {
		const frame = room.view.moment;
		watch.pass(3960);
		assert.equal(phase(), "after");
		assert.equal(room.view.moment, frame);
		watch.pass(60);
		assert.equal(phase(), "before");
	}
	return { ...watch, trot, seen, phase, clear, checkHold };
}

function homeResult(room) {
	const moment = room.view.moment, { play, t } = moment;
	const { view, figure } = drawingParts(room, { names: room.view.names });
	const men = [];
	figure.man = (_, man) => men.push(man);
	view.draw(moment);
	assert(men.some(man => !man.runs), "the field was not drawn");
	for (const runner of play.runners) {
		assert(t >= runner.there, `result at ${t} ms before runner ${runner.slot} reached home at ${runner.there} ms`);
		const shown = men.find(man => man.runs && man.slot === runner.slot);
		if (shown) assert(room.look("Motion").gap(shown.p, PlayTimeline.BASES[0]) < .4, "runner stranded between bases");
	}
	assert(moment.bases.every(slot => slot === -1));
}

row("T1 replay runs the play, trot and result in order, but skips the trot on a double", () => {
	const { room, until, words, seen, phase, clear, checkHold } = withTrot();
	until(() => phase() === "play");
	const { play } = room.view.moment, gone = play.events.find(event => event.what === "gone").t;
	assert.equal(seen.plans, 1, "no trot planned for the home run");
	same(room.warnings, []);
	until(() => {
		if (seen.now >= gone) return true;
		assert(!words("play-sign") && !words("swing-won") && !words("swing-batter"));
		return false;
	});
	assert.match(words("play-sign"), /Home run · \d+ ft$/);
	until(() => seen.covered);
	assert(!words("swing-won") && !words("swing-batter"));
	until(() => seen.now >= seen.made.sign.to);
	assert(!words("play-sign") && seen.covered);
	until(() => phase() === "after");
	assert(seen.now >= seen.made.shown.to - 60);
	homeResult(room);
	assert.equal(room.view.moment.t, seen.made.ends);
	assert.equal(seen.leaves, 1);
	clear();
	assert.match(words("swing-won"), /Home run!/);
	assert.match(words("swing-batter"), /410 ft/);
	checkHold();

	const g = start(), hit = { scoring: "double", hit: true, fielder: "", out_how: "", runner_out: "", ball_type: "fly_ball" };
	const two = record(g, { ...g, row: pitch, bases: [-1, 0, -1], result: { terminal: true }, tally: { ...zero, atBats: 1, hits: 1 } },
		{ play: hit, contact: { exit_mph: 100 }, withBattedFlight: () => new TL.Vec3(0, 0, -105) });
	const onSecond = SwingDay.next(g, two, version);
	const next = withTrot(strikeouts(SwingDay.next(onSecond, homer(onSecond, 2, 410), version)));
	next.until(() => next.phase() === "after");
	assert.equal(next.room.view.moment.play.entry.play.kind, "double");
	assert.equal(next.seen.plans, 0);
	assert.match(next.words("swing-won"), /Double/);
	next.press("next");
	next.room.find("swing-park").fire("click", { stopPropagation() {} });
	assert.equal(next.phase(), "after");
	assert.equal(next.room.view.moment.play.runners.length, 2);
	homeResult(next.room);
	next.checkHold();
	return [true, "sign at the wall, double without a trot, both runners home on a tapped two-run homer"];
});

row("T2 replay pauses, skips and restores the park on every exit", () => {
	const { room, seen, press, pass, pick, until, phase, clear, words, checkHold } = withTrot();
	const sheet = room.find("plays-from-above").querySelector("canvas");
	for (const action of ["flight", "tap", "previous", "next", "leave"]) {
		pick(4);
		until(() => action === "flight" ? phase() === "play" && seen.now > seen.made.play.contact : seen.covered);
		const { now, leaves } = seen;
		press("pause");
		pass(900);
		assert.equal(seen.now, now);
		if (seen.covered) {
			const frames = seen.frames;
			sheet.onResize();
			assert.equal(seen.frames, frames + 1, "resize left the overhead park on the paused canvas");
			assert.equal(seen.now, now);
		}
		if (action === "tap" || action === "flight") {
			room.find("swing-park").fire("click", { stopPropagation() {} });
			assert.equal(phase(), "after");
			homeResult(room);
			assert.match(words("swing-batter"), /410 ft/);
			press("pause");
			pass(60); // First frame on resume advances zero ms.
			checkHold();
		} else press(action);
		assert.equal(seen.leaves, leaves + 1);
		clear();
		if (action === "leave") assert(!room.find("swing-result").hidden);
		else if (action !== "flight" && action !== "tap") {
			assert.equal(phase(), "before");
			press("pause");
		}
	}
	assert(!sheet.onResize);
	return [true, "tap in flight and during the trot, Previous, Next and Leave while paused"];
});

row("T3 replay keeps the calm trot and skips it on a standing field", () => {
	const { seen, room, pick, press, until, phase, words } = withTrot(fullGame(3, first), true);
	until(() => seen.covered || phase() === "after");
	assert(seen.covered && seen.made.still && !words("swing-batter"));
	until(() => phase() === "after");
	homeResult(room);
	assert.match(words("swing-batter"), /410 ft/);
	pick(3);
	room.view.ready = () => { throw Error("standing field"); };
	press("next");
	until(() => phase() === "after");
	assert(!room.view.moment.play && words("swing-won").includes("Home run!"));
	assert.equal(seen.plans, 1);
	return [true, "calm still followed by cards, no trot without a picture"];
});

row("T4 replay continues with one warning when the trot fails", () => {
	for (const when of ["plan", "show"]) {
		const { room, seen, trot, until, words, phase, clear } = withTrot();
		const fail = () => { throw Error("forced trot failure"); };
		if (when === "plan") trot.plan = fail;
		else {
			until(() => seen.covered || phase() === "after");
			trot.show = fail;
		}
		until(() => phase() === "after");
		same(room.warnings, ["The home run trot was not drawn: forced trot failure"]);
		homeResult(room);
		assert.equal(seen.leaves, 1);
		clear();
		assert.match(words("swing-won"), /Home run!/);
		until(() => phase() === "before");
	}
	return [true, "planning and drawing failures both recover"];
});

row("P2 replay after every at-bat", () => {
	let total = 0;
	assert.equal(samples.length, 3);
	for (const { saved, expected, bats } of samples) {
		const { room, until, current, words } = replay(saved), { find, view } = room, kept = room.storage.getItem(key);
		for (const [i, { inning, runs, outs, bases }] of expected.entries()) {
			until(() => current() === String(i) && words("swing-batter").includes("Timing"));
			const board = find("play-board").innerHTML;
			assert(board.includes(room.look("GameWords").moment({ inning, half: 1, outs, bases })));
			assert(board.includes(`Runs ${runs[1]}, Hits ${bats.slice(0, i + 1).filter(b => b.hit).length}"`));
			assert.equal(board.split("#sb-lampOn").length - 1, outs);
			assert.equal(board.split("#ffc659").length - 1, bases.filter(slot => slot !== -1).length);
			same(view.moment.bases, bases);
			assert.equal(!!view.moment.play, !!SwingAtBats.entry(bats[i]));
			total++;
		}
		until(() => !find("swing-result").hidden);
		assert.equal(room.framesAsked, 0);
		assert.equal(room.storage.getItem(key), kept);
		assert.equal(room.warnings.length, bats.filter(b => !SwingAtBats.entry(b)).length, room.warnings.join(", "));
	}
	return [true, `${total} at-bats, 3 games, every board and base matches`];
});

row("P2 replay card and words for every at-bat", () => {
	const pairs = new Set(), fields = { LF: "left", CF: "center", RF: "right" };
	let total = 0;
	assert.equal(samples.length, 3);
	for (const { saved, bats } of samples) {
		const { room, current, words, until } = replay(saved);
		for (const [i, bat] of bats.entries()) {
			until(() => {
				if (current() !== String(i)) return false;
				const phase = room.find("swing-replay").dataset.phase, card = words("swing-batter");
				if (phase === "inning") return false;
				const panel = room.find("swing-portrait").innerHTML, man = context.Lineup.PLAYERS[bat.slot], { id, no, pos } = man;
				assert(panel.includes('class="front"') && panel.includes('class="shot"') && panel.includes(`url(cards/${id}.jpg)`), id);
				assert(panel.includes(`<span class="no">${no}</span>`), id);
				assert(panel.includes(`<span class="role">${pos}</span>`), id);
				assert(panel.includes(`<h2 dir="auto">${context.Lineup.lastName(man)}</h2>`), id);
				if (phase === "play") {
					assert.equal(card, "");
					return false;
				}
				const told = phase === "after", { h, ab, hr, bb } = (told ? bat.after : bat.before).today;
				assert(card.includes(`${h}-${ab} Today`), card);
				assert.doesNotMatch(card, /\d+\.\d+ mph|\b(?:HR|BB|K|RBI)s\b/);
				if (!told) {
					assert(card.includes("AVG") && card.includes("RBI") && card.includes("RHP") && card.includes("4-seam"), card);
					assert.equal(words("swing-won"), "");
					return false;
				}
				const pair = words("swing-won"), [head, detail = ""] = pair.split(" · ");
				pairs.add(pair);
				assert(head && !/field|\b[CLR]F\b/i.test(detail), pair);
				if (head.includes(" to ")) {
					const places = { ...fields, P: "the pitcher", C: "the catcher", "1B": "first", "2B": "second", "3B": "third", SS: "short" };
					assert(head.endsWith(" to " + places[bat.fielder]), pair);
				}
				assert.equal(room.find("swing-won").innerHTML.includes("#sb-warm"), !!bat.homer, pair);
				assert(card.includes(Math.round(bat.pitch.mph) + " mph") && card.includes("Timing"), card);
				assert.equal(card.includes("Distance"), bat.feet !== undefined);
				assert.equal(card.includes("Exit velo"), bat.feet !== undefined);
				assert.equal(words("swing-stats"), `${h}-${ab} Today` + (hr ? ` ${hr} HR today` : bb ? ` ${bb} BB today` : ""));
				return true;
			});
			total++;
		}
	}
	if (process.env.SWING_WORDS) writeFileSync(process.env.SWING_WORDS, [...pairs].sort().join("\n") + "\n");
	return [true, `${total} at-bats, ${pairs.size} distinct calls in 3 games`];
});

row("P2 walk pace", () => {
	const { room, until, words } = replay(strikeouts(firstWalk()), true);
	assert.equal(room.view.moment.step.dur, 2000);
	until(() => words("swing-won").includes("Walk"));
	assert.equal(room.view.moment.step.dur, 2400);
	return [true, "2000 before, 2400 after"];
});

row("P2 close and wall catches keep their pace, a routine fly does not", () => {
	// Straight to center. At 390 ft he has time to wait, but he is on the track.
	let game = start();
	for (const feet of [220, 315, 390]) {
		const caught = out(game);
		caught.result.strikeout = false;
		caught.tally.strikeouts--;
		const play = { scoring: "out", hit: false, fielder: "CF", out_how: "caught", runner_out: "", ball_type: "fly_ball",
			sample: () => ({ ball: TL.Field.ground_point(0, feet / TL.Units.M_TO_FT) }) };
		game = SwingDay.next(game, record(game, caught, { play, timing: "on time", contact: { exit_mph: 100 } }), version);
	}
	const { room, pick, until, words } = replay(strikeouts(game), true);
	for (const [i, before, after] of [[0, 2400, 2600], [1, 2000, 2400], [2, 2400, 2600]]) {
		pick(i);
		assert.equal(room.view.moment.step.dur, before);
		until(() => words("swing-batter").includes("Timing"));
		assert.equal(room.view.moment.step.dur, after);
	}
	return [true, "220 and 390 ft at 2400/2600, 315 ft at 2000/2400"];
});

row("P2 replay pace and final score", () => {
	const saved = fullGame(3, first), kinds = new Set();
	// Close catches by zero-based at-bat in the seeded six- and nine-inning games.
	const close = new Map([[samples[1], [4, 5, 9, 14, 20, 21]], [samples[2], [2, 6, 8, 23, 37, 43]]]);
	for (const game of [...samples, { saved, bats: SwingAtBats.list(saved) }]) {
		const { room, pick, words, until } = replay(game.saved, true);
		for (const [i, bat] of game.bats.entries()) {
			const last = i === game.bats.length - 1;
			const kind = last ? "final" : bat.homer ? "homer" : close.get(game)?.includes(i) ? "close catch"
				: bat.hit ? "hit" : bat.scoring === "walk" ? "walk" : bat.runs ? "scoring out" : "out";
			kinds.add(kind);
			const [before, after] = last || bat.homer ? [2400, 4000] : kind === "close catch" ? [2400, 2600] : [2000, 2400];
			pick(i);
			assert.equal(room.view.moment.step.dur, before, kind);
			until(() => words("swing-batter").includes("Timing"));
			assert.equal(room.view.moment.step.dur, after, kind);
			if (last && game.saved === saved) assert.match(words("swing-won"), /Final: 3 runs$/);
		}
	}
	for (const kind of ["out", "close catch", "hit", "homer", "final"]) assert(kinds.has(kind));
	return [true, [...kinds].join(", ")];
});

row("P2 inning arrows, lamps, occupied bases and the park under the replay", () => {
	const saved = fullGame(3, first), { room, press } = replay(saved), { look, find } = room;
	const board = look("scorebug").board;
	for (const inning of [2, 10]) for (const half of [0, 1]) for (const outs of [0, 1, 2]) {
		const bases = [-1, -1, -1];
		bases[outs] = 0;
		const state = { inning, half, outs, bases, runs: [0, 0], since: [0, 0] };
		const html = board(state, 336, false);
		assert(html.includes(look("GameWords").moment(state)) && html.includes("Your team"));
		assert.equal(html.split("#sb-lampOn").length - 1, outs);
		assert.equal(html.split("#ffc659").length - 1, 1);
		assert(!/undefined|NaN/.test(html));
	}
	const file = dirname(page instanceof URL ? fileURLToPath(page) : page);
	let says;
	Object.assign(look("parkScene"), { onChange() {}, on: { board(value) { says = value; } } });
	Object.assign(look("parkBoard"), look(readFileSync(file + "/page/main/park-board.js", "utf8") + "\nparkBoard"));
	look("parkBoard").paint();
	assert.equal(says, null);
	assert(wordsIn(find("swing-stats").innerHTML).includes("0-0 Today"));
	press("leave");
	assert(!find("body").dataset.replay);
	return [true, "both halves, 2nd and 10th, all lamps and bases, PLAY BALL"];
});

row("P2 no result before its picture", () => {
	const saved = fullGame(3, first), kinds = new Set();
	for (const game of [{ saved, bats: SwingAtBats.list(saved) }, ...samples]) {
		const { room, pick, until } = replay(game.saved), call = room.find("swing-won");
		for (const [i, bat] of game.bats.entries()) {
			pick(i);
			const before = call.innerHTML, hits = game.bats.slice(0, i).filter(b => b.hit).length;
			assert.equal(before, "");
			until(() => {
				const { step, play, t } = room.view.moment;
				if (step.kind === "play" && (!play || t >= play.events.at(-1).t)) return true;
				const board = room.find("play-board").innerHTML;
				const now = play ? PlayMoment.boardAt(play, t) : bat.before;
				assert(board.includes(`Runs ${now.runs[1]}, Hits ${hits}"`));
				assert.equal(board.split("#sb-lampOn").length - 1, now.outs);
				if (bat.before.outs === 2) kinds.add("two outs");
				assert.equal(call.innerHTML, before, `at-bat ${i + 1}, ${t} ms: ${wordsIn(call.innerHTML)}`);
				if (play && bat.field && t >= play.contact) kinds.add(bat.homer ? "homer" : bat.hit ? "hit" : "out");
				return false;
			});
		}
	}
	for (const kind of ["hit", "out", "homer", "two outs"]) assert(kinds.has(kind), kind);

	const { room, words, pass, current, pick } = replay(saved);
	const head = () => words("swing-won"), card = () => words("swing-batter");
	let air = 0, results = 0;
	for (let frame = 0; frame < 2000 && current() !== "5"; frame++) {
		const { play, t } = room.view.moment, i = Number(current()), told = room.find("swing-replay").dataset.phase === "after";
		assert(!card().includes("AT BAT") && !room.find("swing-portrait").innerHTML.includes("AT BAT"));
		if (!told) {
			assert(!/Home run|first run|Strikeout/.test(head()), head());
			if (play) assert.equal(card(), "");
			else if (!head()) assert(card().includes(".250") && card().includes("4-seam"), card());
			if (play && t > play.contact && play.entry.play.homer) air++;
		} else if (head().includes("Home run!")) {
			assert.equal(head().includes("First run of the game"), i === 0);
			assert(card().includes("410 ft") && card().includes("107 mph") && card().includes("Early"));
			results++;
		} else if (head().includes("Strikeout")) assert(card().includes("Taken") && !card().includes("Distance"));
		pass(60);
	}
	assert(air && results && current() === "5", room.warnings.join(", "));
	pick(4);
	assert(!head() && card().includes("4-seam"));
	return [true, "pitch, flight, call and rewind"];
});

row("P2 tap the replay picture for the call, then the next batter", () => {
	const saved = fullGame(3, first), { room, press, current, words, pass, until, pick } = replay(saved);
	const park = room.find("swing-park"), moment = () => room.view.moment;
	function tapPark() {
		let stopped = false;
		park.fire("pointerdown");
		room.release();
		park.fire("click", { stopPropagation() { stopped = true; } });
		assert(stopped);
	}
	tapPark();
	homeResult(room);
	assert(words("swing-won").includes("Home run!") && words("swing-batter").includes("Timing"));
	tapPark();
	assert.equal(current(), "1");
	assert(words("swing-batter").includes("4-seam"));
	pick(3);
	until(() => words("swing-won").includes("2nd inning"));
	tapPark();
	assert.equal(current(), "4");
	assert(!words("swing-won") && words("swing-batter").includes("4-seam"));
	until(() => moment().play && moment().t > moment().play.contact);
	press("pause");
	tapPark();
	homeResult(room);
	assert(words("swing-won").includes("Home run!"));
	tapPark();
	pass(9000);
	assert(current() === "5" && !room.framesAsked && words("swing-controls").includes("Play"));
	room.calm = true;
	pick(saved.atBats.length - 1);
	tapPark();
	assert(words("swing-won").includes("Final: 3 runs"));
	const final = moment();
	tapPark();
	assert.equal(moment(), final);
	assert(room.find("swing-result").hidden && !room.framesAsked);
	return [true, "lead-in, next batter, inning, paused flight and final still"];
});

row("P2 replay controls and still pictures", () => {
	let g = start();
	for (let i = 0; i < 3; i++) g = SwingDay.next(g, homer(g, 1, 410), version);
	const caught = out(g);
	caught.result.strikeout = false;
	caught.tally.strikeouts--;
	const play = { scoring: "out", hit: false, fielder: "C", out_how: "caught", runner_out: "", ball_type: "popup", sample: () => ({ ball: new TL.Vec3(0, 1, -3) }) };
	g = strikeouts(SwingDay.next(g, record(g, caught, { play, timing: "late", contact: { exit_mph: 50 } }), version));
	const { room, watch, press, history, current, words, pass, until, pick } = replay(g, true, true);
	const disabled = action => room.find("swing-controls").querySelectorAll("button").find(button => button.dataset.do === action).disabled;
	const final = () => assert(!room.find("swing-result").hidden && room.find("swing-replay").hidden && !room.framesAsked);
	assert(disabled("previous") && !disabled("next"));
	press("previous");
	assert.equal(current(), "0");
	assert(words("swing-controls").includes(`1 of ${g.atBats.length}`));
	pass(500);
	assert(room.view.moment.step.t > 0, "the replay stood still for a city that was not ready");
	history.back();
	final();
	watch();
	Object.assign(room.look("parkCity"), { isMaking: false, isMissing: false, reach: 3000 });
	room.hide(true);
	pass(8000);
	assert.equal(room.view.moment.step.t, 0);
	room.hide(false);
	until(() => words("swing-won").includes("Home run!"));
	assert(room.view.moment.step.still);
	homeResult(room);
	press("pause");
	press("next");
	assert(!disabled("previous") && !disabled("next"));
	pick(5);
	pass(9000);
	assert(current() === "5" && !room.framesAsked && words("swing-controls").includes("Play"));
	press("previous");
	press("previous");
	press("pause");
	until(() => words("swing-won").includes("Popout"));
	assert.equal(words("swing-won"), "Popout to the catcher");
	assert(!room.view.moment.play && words("swing-batter").includes("50 mph"));
	const { view, marks } = drawingParts(room, { names: room.view.names });
	let fielders, labels;
	marks.labels = (g, men, names) => {
		fielders = men.filter(player => !player.runs);
		labels = names.fielders;
	};
	view.draw(room.view.moment);
	assert.equal(fielders.length, 9);
	assert(fielders.some(({ who, alpha }) => who === "P" && alpha > 0));
	for (const { who } of fielders) assert.equal(labels[who].text, who === "P" ? "P " + room.view.names.defense(who) : who);
	assert.equal(room.warnings.length, 1, room.warnings.join(", "));
	until(() => words("swing-won").includes("2nd inning"));
	press("leave");
	final();
	watch();
	for (let i = 0; i < g.atBats.length; i++) press("next");
	assert.equal(current(), String(g.atBats.length - 1));
	assert(!disabled("previous") && disabled("next"));
	until(() => !room.find("swing-result").hidden);
	final();
	return [true, "city, Back, background, stills, pause, six batters, standing field, inning, Done and end"];
});

process.exitCode = failures.length ? 1 : 0;

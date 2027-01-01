// node baseball-terms-check.mjs. Both phone values came from the stand-in page at 4972991 (0.88.0).
// Day 3, seed slam, skip to the first turn and putInPlay a home run with slot 7 on.
// Swing Away, new contact and auto aim, first power fly 18 ms early on the date below.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { readText } from "./read-text.mjs";
import { openPage, phone, wordsIn } from "./stand-in-page.mjs";

const folder = fileURLToPath(new URL(".", import.meta.url));
const date = "2027-01-02";
function resume(file, key, state) {
	const raw = readText(new URL(file, import.meta.url)).trimEnd();
	const storage = phone({ [key]: raw }), writes = [];
	const put = storage.setItem;
	storage.setItem = (name, text) => { writes.push(name); put(name, text); };
	const room = openPage(folder, "", storage, { steps: [{ state, href: "https://count.example/" }], at: 0 }, date);
	assert.deepEqual(writes, [], file);
	assert.equal(storage.getItem(key), raw);
	return room;
}

const full = resume("full-game-0.88.0.json", "count-full-game", { mode: "slow", day: 3 });
const { game, log } = full.look("fullGame.state"), words = full.look("GameWords");
assert.deepEqual([game.inning, game.half, game.outs, ...game.runs, log.length], [2, 1, 1, 2, 3, 19]);
assert.equal(log.at(-1).words, "2-run homer");
assert.match(wordsIn(full.look("gameSoFar").whole(log)), /You 2-run HR\b/);
assert.equal(words.day(log).line, "1-for-1, HR");
assert.equal(words.day(log).more, "2 RBI · 1 run");
assert.equal(words.result({ words: "3-run homer" }), "3-run HR");
assert.equal(full.look("swingTotal")(2, "HR"), "2 HR");

// A reader that prints the saved words unchanged must fail the same screen check.
const result = words.result;
try {
	words.result = entry => entry.words;
	assert.doesNotMatch(wordsIn(full.look("gameSoFar").whole(log)), /You 2-run HR\b/);
} finally {
	words.result = result;
}

const swing = resume("swing-away-0.88.0.json", "count-swing-daily", { mode: "live", counted: true, date, length: 3 });
const { record, games } = swing.look("SwingDaily");
assert.equal(record.startVersion, "0.88.0");
assert.deepEqual([record.inning, record.up, swing.game.pitchNumber, ...record.runsByInning], [1, 1, 1, 1, 0, 0]);
assert.deepEqual({ ...swing.game.tally }, { atBats: 1, hits: 1, homers: 1, runs: 1, walks: 0, strikeouts: 0, outs: 0 });
// Paint the result from the resumed record without finishing the game or changing the phone.
swing.look("swingScreen").result(record, games);
assert.match(wordsIn(swing.find("swing-result").innerHTML), /1 of 1 H 1 HR 0 BB 0 K 392 ft Longest HR 104 mph Max exit velo/);
console.log("PASS 0.88.0 full game and Swing Away resumed with the same numbers, new words and no writes");

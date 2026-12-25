// node derby-ratings-check.mjs [folder]: which derby rounds count for his record and the leaderboard once he can change a hitter's
// ratings. Whole rounds are played through the page's own parts (stand-in-page.mjs), and what the phone kept is read back.
// The rule: a round stops counting at the first pitch thrown to him with a rating that is not his own, and never counts again.
import { openPage, phone, pressAt, spotOff } from "./stand-in-page.mjs";
import { checker } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname;
const { check, failures } = checker();
const row = (name, ok, seen) => check(name, ok, ok ? "" : JSON.stringify(seen));
const RIVERS = 2, OTHER = 3;   // places in the order: the derby's own first hitter, and another man
// Swings to try for a homer, ms off the pitch's time, and one far too early, which is always an out.
const TRIES = [-6, -3, 0, 3, 6], EARLY = -90;

function start() {
	const room = openPage(FOLDER, "?mode=derby&level=mlb&seed=ratings", phone()), mode = room.look("derbyMode");
	const rate = (slot, rating, value) => room.look("rateHitter")(slot, rating, value);
	const man = (slot) => room.look("Lineup.PLAYERS")[slot], own = (slot, rating) => room.look("Lineup").own(man(slot), rating);
	return { room, mode, rate, back: (slot) => { for (const rating of ["contact", "timing", "power"]) rate(slot, rating, own(slot, rating)); },
		swing(ms) { const pitch = room.pitch(); room.tap(spotOff(pitch, { dx: 0, dy: 0 }), pressAt(pitch, ms)); room.finish(); } };
}
// Swings until one leaves the park, then early until the round ends. `during(game, outs)` before each of those pitches.
function play(game, during = () => {}) {
	const { mode, swing } = game;
	for (let i = 0; i < 9 && !mode.round.homers; i++) swing(TRIES[i % TRIES.length]);
	while (!mode.over) { during(game, mode.round.outs); swing(EARLY); }
	return saved(game);
}
// What the phone kept of his rounds: the record's feet and how many rounds the leaderboard has of him.
function saved({ room, mode }) {
	const { texts } = room.storage, record = JSON.parse(texts["count-derby"] ?? "null"), rounds = JSON.parse(texts["count-derby-rounds"] ?? "null");
	return { feet: mode.round.feet, record: record?.feet ?? 0, played: record?.rounds ?? 0, listed: rounds?.rounds.length ?? 0 };
}
const counted = ({ feet, record, played, listed }) => feet > 0 && record === feet && played === 1 && listed === 1;
const notCounted = ({ feet, record, played, listed }) => feet > 0 && record === 0 && played === 0 && listed === 0;

let game = start(), got = play(game);
row("a round with his own ratings is his record and on the leaderboard", counted(got) && game.mode.counts, got);

for (const rating of ["contact", "timing", "power"]) {
	game = start();
	const before = game.room.look("BATTER")[rating];
	game.rate(RIVERS, rating, before - 1);
	row(`a changed ${rating} is the batter's from the next swing`, game.room.look("BATTER")[rating] === before - 1, game.room.look("BATTER"));
	got = play(game);
	row(`one point of ${rating} changed: neither his record nor the leaderboard`, notCounted(got) && !game.mode.counts, got);
}

game = start();
got = play(game, ({ rate, back, mode }, outs) => {
	if (outs !== 4) return;
	rate(RIVERS, "contact", 90);
	game.warned = !mode.counts;
	back(RIVERS);
	game.cleared = mode.counts;
});
row("changed and put back before the next pitch: it counts, and the page said so both times", counted(got) && game.warned && game.cleared, [got, game.warned, game.cleared]);

game = start();
got = play(game, ({ rate, back }, outs) => {
	if (outs === 4) rate(RIVERS, "contact", 90);
	if (outs === 5) back(RIVERS);
});
row("put back after one pitch: too late, it never counts again", notCounted(got) && !game.mode.counts, got);

game.mode.start();
row("the round after it starts clean", game.mode.counts);

game = start();
game.rate(OTHER, "power", 99);
got = play(game);
row("another man's changed ratings do not touch the round", counted(got), got);
game.mode.send(OTHER);
row("and count against his own", !game.mode.counts && game.room.look("order").up === OTHER, game.room.look("order"));

process.exitCode = failures.length ? 1 : 0;

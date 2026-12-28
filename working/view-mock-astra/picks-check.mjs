// node picks-check.mjs [folder]: what the squares he marks in Work the Count do to his swing, what they cost in Location, and what the page says of them.
// The rows play the page's own parts in node (stand-in-page.mjs), with a man at 50 everywhere but in P5. folder: the copy to check, the one this file is in
// when left out. Every wanted number is worked out here by hand from the squares' places; the page is never asked for one.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { IN, countSwing, fastball, openPage, same, seat } from "./stand-in-page.mjs";
import { checker } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? dirname(fileURLToPath(import.meta.url));
const { row, passed, failures } = checker();

// ---- The squares, inches from the middle of the zone, right and up ----
// Three thirds of the plate's 17 and of the zone's 24.016 (.46 to 1.07 m), and a strip of 3 all round. They are numbered from the upper left, row by row.
const HALF_W = 8.5, HALF_H = 12.008, MIDDLE_M = .765;
const ACROSS = [-11.5, -8.5, -2.833, 2.833, 8.5, 11.5], UP = [15.008, 12.008, 4.003, -4.003, -12.008, -15.008];
const ALL = Array.from({ length: 25 }, (_, id) => id), NINE = [6, 7, 8, 11, 12, 13, 16, 17, 18];
const squareAt = (id) => ({ left: ACROSS[id % 5], right: ACROSS[id % 5 + 1], top: UP[Math.floor(id / 5)], bottom: UP[Math.floor(id / 5) + 1] });
const middleOf = (id) => { const { left, right, top, bottom } = squareAt(id); return { x: (left + right) / 2 * IN, y: MIDDLE_M + (top + bottom) / 2 * IN }; };

// ---- The player's hands ----
function open(contact = 50) {
	const room = openPage(FOLDER, "?mode=slow&level=mlb&seed=picks");
	seat(room, { contact, timing: 50, power: 50, speed: 50, aggressive: 50 });
	return room;
}
// His swing with these squares marked, on time and named right, at a fastball `right` and `up` in from the middle of the zone. `number` draws the scatter.
function swingAt(room, ids, [right, up], { number = 1, ends = "swing" } = {}) {
	const like = { ...fastball(room, 1), number, x: right / HALF_W, y: -up / HALF_H, inZone: Math.abs(right) <= HALF_W && Math.abs(up) <= HALF_H };
	return countSwing(room, { timing: "middle", swing: "normal", named: true, spots: ids.map(middleOf), ends }, like);
}
// How far off the ball the bat is sent, in.
const sentOff = ({ pitch: { crossing }, swing: { effectiveAim: aim } }) => [(aim.x - crossing.x) / IN, (aim.y - crossing.y) / IN];

// ---- The oval, by hand ----
// Aimed at the middle his bat leans -.562 rad, and a distance across it counts 1 / .58 times. Contact 50 reaches 6 in, with a sweet spot of 3, and a third of a miss counts.
const LEAN = -.562, ASPECT = .58, COUNTS = 1 / 3, SAME_IN = .01;
const oval = ([right, up]) => Math.hypot(right * Math.cos(LEAN) + up * Math.sin(LEAN), (up * Math.cos(LEAN) - right * Math.sin(LEAN)) / ASPECT);
// Every group here has its middle in the middle of the zone. Its reach goes to its farthest drawn corner, given first: `oval` of (2.833, 4.003) is 8.447,
// of (8.5, 12.008) 25.34, of (11.5, 15.008) 32.51. The sweet spot is 3 x 6 / reach. The scatter is 1.2 in, each way, for each doubling past the 8.447 of one
// square: 1.2 x log2(25.34 / 8.447) = 1.90, 1.2 x log2(32.51 / 8.447) = 2.33.
const ALONE = [12], GROUPS = [
	["the middle square", ALONE, [2.833, 4.003], 8.447, 2.131, 0],
	["two of the zone's corners", [8, 16], [8.5, 12.008], 25.34, .710, 1.902],
	["the zone's nine", NINE, [8.5, 12.008], 25.34, .710, 1.902],
	["all 25", ALL, [11.5, 15.008], 32.51, .554, 2.333],
];
const NUMBERS = Array.from({ length: 24 }, (_, i) => i + 1);   // the pitches a scatter is looked at on
const inches = (n) => n.toFixed(2), spread = (list) => Math.max(...list) - Math.min(...list);

row("P1 the oval reaches the farthest drawn corner of the marked squares, and no farther", () => {
	const room = open(), wrong = [], read = [];
	for (const [name, ids, corner, want] of GROUPS) {
		const { swing } = swingAt(room, ids, corner.map((edge) => .99 * edge)), reach = swing.reach.rx / IN;
		read.push(`${name} ${inches(reach)}`);
		if (Math.abs(reach - want) > SAME_IN || !swing.effectiveAim) wrong.push(`${name} ${inches(reach)}, want ${want}${swing.effectiveAim ? "" : ", a ball in its corner is out of reach"}`);
	}
	return [!wrong.length, wrong.join("; ") || `${read.join(", ")} in`];
});
row("P2 the sweet spot shrinks as the oval grows: a ball 2.5 in from the middle of one square leaves the bat .26 in off it", () => {
	const room = open(), wrong = [], read = [];
	for (const [name, ids, , , want] of GROUPS) {
		const sweet = swingAt(room, ids, [0, 0]).swing.reach.sweet.rx / IN;
		read.push(`${name} ${sweet.toFixed(3)}`);
		if (Math.abs(sweet - want) > SAME_IN) wrong.push(`${name} ${sweet.toFixed(3)}, want ${want}`);
	}
	// 2.5 in along the plate is 3.123 in the oval, and 2.131 of them are free: 2.5 x (1 - 2.131 / 3.123) / 3 = .265. The limit takes .001. With all of the 3 free it is .03.
	const off = Math.hypot(...sentOff(swingAt(room, ALONE, [2.5, 0])));
	if (Math.abs(off - .264) > SAME_IN) wrong.push(`the bat is ${inches(off)} in off, want .26`);
	return [!wrong.length, wrong.join("; ") || `${read.join(", ")} in; the bat ${inches(off)} in off`];
});
row("P3 however far off, less than 4 in of a miss counts: all 25 marked, the ball in the zone's upper right", () => {
	// (7.65, 10.8) is 22.8 in the oval, of which 7.4 would count, and up to 3.9 of scatter comes on top or off.
	const room = open(), offs = NUMBERS.map((number) => oval(sentOff(swingAt(room, ALL, [7.65, 10.8], { number })))), most = Math.max(...offs);
	return [most < 4 && most > 3, `at most ${inches(most)} in on ${offs.length} pitches`];
});
row("P4 marking more than one square scatters the swing, across the bat, and one square does not", () => {
	const room = open(), across = (ids) => NUMBERS.map((number) => sentOff(swingAt(room, ids, [5, 0], { number }))).map(([right, up]) => up * Math.cos(LEAN) - right * Math.sin(LEAN));
	// The ball is 6.25 in the oval from the middle, and .710 of it are free: up to 1.902 x (1 - .710 / 6.25) = 1.69 each way, 3.37 from end to end before the limit takes a little.
	const [one, nine] = [ALONE, NINE].map((ids) => spread(across(ids)));
	return [one < 1e-6 && nine > 2.2 && nine < 3.37, `one square ${inches(one)} in from end to end, the zone's nine ${inches(nine)}, on ${NUMBERS.length} pitches`];
});
row("P5 at contact 30 too, a ball in any corner of the one square he marks is touched, in all 25", () => {
	const room = open(30), missed = [];
	let count = 0;
	for (const id of ALL) {
		const { left, right, top, bottom } = squareAt(id), middle = [(left + right) / 2, (top + bottom) / 2];
		for (const at of [[left, top], [right, top], [right, bottom], [left, bottom]]) {
			count++;
			if (!swingAt(room, [id], at.map((edge, axis) => middle[axis] + .99 * (edge - middle[axis]))).swing.contact.contact) missed.push(`${id} at ${at}`);
		}
	}
	return [count === 100 && !missed.length, `${count - missed.length} of ${count} touched${missed.length ? `; not ${missed.slice(0, 4).join("; ")}` : ""}`];
});

// ---- Location, and the words ----
// The Location row of the panel after the pitch, [words, points, most], and the badge over the field, null when it is not there.
function saidOf(room) {
	room.finish();
	const [, words, points, most] = room.find("deck").innerHTML.match(/<span>Location<\/span><em>(.*?)<\/em><b>(\d+)\/(\d+)<\/b>/), badge = room.find("aim-readout");
	return { row: [words, Number(points), Number(most)], badge: badge.hidden ? null : badge.textContent };
}
row("P6 Location's most falls with the block round the marked squares, gaps too: 25 for one, 7 for all, and two opposite corners pay for all between", () => {
	// 25 / (columns x rows) ^ .4: 2 squares 25 / 1.320 = 19, 4 are 25 / 1.741 = 14, 9 are 25 / 2.408 = 10, 25 are 25 / 3.624 = 7.
	const prices = [["one square", ALONE, 25], ["a pair", [12, 13], 19], ["a block of four", [7, 8, 12, 13], 14], ["the zone's nine", NINE, 10],
		["two of the zone's corners", [8, 16], 10], ["the two farthest corners", [0, 24], 7], ["all 25", ALL, 7]], room = open();
	const seen = prices.map(([name, ids]) => {
		const { x, y } = middleOf(ids[0]);
		swingAt(room, ids, [x / IN, (y - MIDDLE_M) / IN]);
		const [, points, most] = saidOf(room).row;
		return [name, points, most];
	});
	const [ok, words] = same(seen, prices.map(([name, , most]) => [name, most, most]));
	return [ok, words || seen.map(([name, points, most]) => `${name} ${points}/${most}`).join(", ")];
});
// [what, the marked squares, where the ball crosses, Location's words, the badge]. The distance is to the nearest drawn edge.
const SAID = [
	["in the one square", ALONE, [2, 3], "In your square", "In your square"],
	["in one of two", [12, 13], [4, 0], "In your squares · Wide pick, 19 max", "In your squares"],
	["5 in off the plate past the outer square, which is drawn 3 deep", [14], [13.5, 0], "Off by 2.0 inches", "Aim 2.0 in"],
	["3 across and 4 down past a corner", ALONE, [5.833, -8.003], "Off by 5.0 inches", "Aim 5.0 in"],
	["between two far squares, 8.5 in from each", [10, 14], [0, 0], "Off by 8.5 inches · Wide pick, 13 max", "Aim 8.5 in"],
	["a hair outside", ALONE, [2.863, 0], "Off by 0.1 inches", "Aim 0.1 in"],
	["no square, a strike", [], [0, 0], "Called it outside, it was a strike", null],
];
for (const [i, [what, ids, at, words, badge]] of SAID.entries()) row(`W${i + 1} ${what}: "${words}"`, () => {
	const room = open();
	swingAt(room, ids, at);
	const said = saidOf(room), [ok, detail] = same([said.row[0], said.badge], [words, badge]);
	return [ok, detail || `badge ${badge ? `"${badge}"` : "not there"}`];
});
row(`W${SAID.length + 1} a pitch he takes: the same line, and no badge`, () => {
	const room = open();
	swingAt(room, ALONE, [5.833, -8.003], { ends: "take" });
	const said = saidOf(room), [ok, detail] = same([said.row[0], said.badge], ["Off by 5.0 inches", null]);
	return [ok, detail || said.row[0]];
});

console.log(`PICKS: ${failures.length ? `FAIL ${failures.length} of ${passed() + failures.length}: ${failures.join("; ")}` : `PASS ${passed()}`}`);
process.exitCode = failures.length ? 1 : 0;

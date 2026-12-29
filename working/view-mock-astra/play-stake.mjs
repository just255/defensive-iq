// What is at stake at a moment of a play from above, and whether it is whole and clear of the words and the team's label: one rule for
// play-motion-check.mjs (row F12, with its own projection) and for the browser rows of plays-from-above-live.mjs (C8 and C20), which give it the men
// as the page drew them. And who had the ball, by the flights alone, for the rows of both on who has a label (C18, C34).
const { max, hypot } = Math;
export const gap = (a, b) => hypot(...a.map((v, i) => v - b[i]));
export const WORDS = 66;   // px at the foot: the words

// Who bats left, by hand, by the side at bat and his slot in its order: the Lanterns' Sato, Maddox, Pike and Lindqvist.
export const batsLeft = (side, slot) => side === 0 && [0, 3, 5, 7].includes(slot);
// 1 for a right-handed batter, -1 for a left-handed one: what turns a right-handed batter's sideways length by the plate into his.
export const batSign = (side, slot) => batsLeft(side, slot) ? -1 : 1;

// The plays of `entries` that move differently: a name moves nobody, and who bats only by his hand, which his way shows. `playOf(entry)`: its timeline.
export const moving = (entries, playOf) => [...new Map(entries.map((entry) => {
	const play = playOf(entry);
	return [JSON.stringify([entry.play.kind, play.ball, play.runners.map(({ slot, ...it }) => it), play.fielders, play.dur]), entry];
})).values()];

// A man's figure on the picture, and the label under a fielder who is named.
export const figure = (man, named) => ({ x: man.at.x - .35 * man.size, y: man.at.y - 1.05 * man.size, w: .7 * man.size, h: man.size * (named ? 1.47 : 1.15) + (named ? 14 : 0) });
export const meets = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const covered = (box, [width, height], label) => box.x < 0 || box.y < 0 || box.x + box.w > width || box.y + box.h > height ? "leaves the picture"
	: meets(box, { x: 0, y: height - WORDS, w: width, h: WORDS }) ? "is under the words" : meets(box, label) ? "is under the team's label" : null;
// Who has the ball at `t`: the pitcher until the bat or the catch, nobody while it is thrown or hit.
export function hasIt(play, t) {
	const leg = play.ball.findLast((one) => one.t0 <= t);
	if (!leg || leg.kind === "pitch" && t < leg.t1) return "P";
	if (leg.kind === "carry") return leg.sender;
	return t < leg.t1 ? null : leg.taker;
}
export const NAMED = 500;   // ms a name and its side stay at the least
export const hadLately = (play, t, who) => Array.from({ length: NAMED / 10 + 1 }, (_, i) => max(0, t - i * 10)).some((when) => hasIt(play, when) === who);
// A label too long for its place is cut and ends in a period: whether `text` is `whole` cut so.
export const cutOf = (text, whole) => text.endsWith(".") && whole.startsWith(text.slice(0, -1));
export const hitBalls = (play) => play.ball.filter((b) => b.t0 >= play.contact && ["fly", "ground", "rest"].includes(b.kind));
const AFTER = 400;   // ms after the bat from which a ball that is hit is looked for; with none hit, it is looked for from the release
export const lookedFrom = (play) => hitBalls(play).length ? play.contact + AFTER : play.pitch;
export const ballBox = ({ x, y }) => ({ x: x - 5, y: y - 5, w: 10, h: 10 });
// What a man at stake is called where he is told of.
export const whoIs = (man, entry) => man.runs ? (man.slot === entry.slot ? "batter" : "runner") : man.who;
// Who is at stake at `t`, of the men `told`: the view is for the ball, which counts all the time, and goes with it.
// - Who has the ball; with no ball hit the catcher too.
// - Who goes for a batted ball: from GOES before he has it, or from STARTS after the bat if that is later.
// - At the far end of a throw, who takes it and the runner it is after: from the middle of its flight, not before. The runner until the
//   throw is there and he is, or he is out.
// - The batter: until he is at his base or out; not on a ball caught in the air, nor on a fielder's choice once it is fielded; on a homer from
//   the burst to first base.
// - The other runners, none on a homer, none who is out or home: all while a hit that is not caught in the air is not yet fielded, and who
//   comes home with no throw after him. In a relay it is instead the man the throws are after alone, all the way until he is there.
const GOES = 1000, STARTS = 500;   // ms
const halfWay = (leg) => (leg.t0 + leg.t1) / 2;
export function atStake(world, play, t, told) {
	const { BASES } = world.PlayTimeline, hit = hitBalls(play), gone = play.events.find(({ what }) => what === "gone");
	const throws = play.ball.filter((b) => b.kind === "throw"), fielded = hit.at(-1)?.t1, caughtFly = hit.length === 1 && hit[0].kind === "fly";
	const relay = throws.length > 1 && play.entry.play.kind !== "double play", leg = throws.find((b) => b.t0 <= t && t <= b.t1);
	const goes = t >= max(fielded - GOES, play.contact + STARTS);
	const fields = told.list.filter((man) => !man.runs && (man.ball || man.waits && (leg ? t >= halfWay(leg) : goes)));
	const counts = play.runners.filter((r) => {
		if (r.out && t >= r.outAt || r.to === 4 && t >= r.there) return false;
		if (!r.from) {
			if (gone) return t >= gone.t && t <= play.events.find(({ what }) => what === "call").t;
			return !caughtFly && !(play.entry.play.kind === "fielder's choice" && t > fielded) && t <= r.there;
		}
		if (!hit.length || gone) return false;
		if (relay) return gap(BASES[r.to], throws.at(-1).to) < 1 && t <= r.there;
		if (t <= fielded && !caughtFly) return true;
		const after = throws.find((b) => gap(BASES[r.to], b.to) < 1);
		return after ? t >= halfWay(after) && t <= max(after.t1, r.there) : !r.out && r.to === 4;
	});
	return [...(hit.length ? [] : ["C"]), ...fields.map((man) => man.id), ...counts.map((r) => `r${r.slot}`)];
}
// What F12 still fails on, a reason with its number of plays: each a runner or the batter, 3 px under at the most, far from the base where
// the play is decided. The row fails on a reason that is not here, and on more plays of one that is.
export const KNOWN = new Map([
	["double | 334 x 300 | runner | is under the words", 4],
	["double | 334 x 300 | batter | is under the team's label", 3],
	["homer | 334 x 300 | batter | is under the words", 2],
	["homer | 334 x 294 | batter | is under the words", 2],   // the same on the page, where the small phone's picture is that high
]);

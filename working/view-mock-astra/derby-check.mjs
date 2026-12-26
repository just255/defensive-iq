// node derby-check.mjs [page]: Home Run Derby's rules, records and first-touch rule (v52).
import { argPage, loadPage, mulberry32, sharedPhone } from "./tl-blocks.mjs";

const { Derby, TL } = loadPage(["tl-physics", "tl-play", "shared-save", "derby"], argPage());
let failed = 0;
function row(name, ok, seen = "") {
	failed += ok ? 0 : 1;
	console.log(`[${ok ? "PASS" : "FAIL"}] ${name}${ok ? "" : `: ${JSON.stringify(seen)}`}`);
}
const play = (swings, round = Derby.start()) => swings.reduce(Derby.swing, round);
const homers = (n, feet = 400) => Array(n).fill(feet);

row("ten outs end it, and nine do not", !Derby.over(play(homers(9, 0))) && Derby.over(play(homers(10, 0))));
row("nothing counts after it ends", play([...homers(10, 0), 450]).feet === 0);
const mixed = play([410, 450, 0, 380, 0]);
row("the score is the feet of the homers", mixed.feet === 1240 && mixed.homers === 3 && mixed.longest === 450, mixed);
row("an out ends the streak, the best one stays", mixed.streak === 0 && mixed.best === 2 && mixed.streaks.join() === "2,1", mixed);
row("the ball lights at the fifth in a row, not the fourth", !Derby.lit(play(homers(4))) && Derby.lit(play(homers(5))));
row("it stays lit until the streak ends", Derby.lit(play(homers(14))) && !Derby.lit(play([...homers(14), 0])));
const lights = (before, feet = 400) => Derby.lights(play(homers(before)), feet);
row("the fifth homer in a row lights the ball; the fourth and the sixth do not", lights(4) && !lights(3) && !lights(5), [3, 4, 5].map((n) => lights(n)));
row("a fifth ball that is an out lights nothing", !lights(4, 0));
row("a new streak lights it again", Derby.lights(play([...homers(5), 0, ...homers(4)]), 400));
row("a lit ball leaves faster", Derby.FIRE_EXIT > 1);
const smokes = [0, 3, 4, 5, 6].filter((n) => Derby.smokes(play(homers(n))));
row("a pitch smokes with four in a row only: not with none, three, five (lit) or six", smokes.join() === "4", smokes);
row("an out with four in a row ends the smoke, and so does the round's end", !Derby.smokes(play([...homers(4), 0])) && !Derby.smokes({ ...Derby.start(4), outs: Derby.OUTS }));
const kept = new Map(), store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
const first = Derby.book(store).add(play([410, 450, ...homers(10, 0)]));
const { changed } = Derby.start();
row("a round starts as counting, and a pitch to a man with his own ratings leaves it so", changed === false && !Derby.thrown(Derby.start(), false).changed);
row("a pitch to a man with changed ratings marks it for good, through swings and later pitches", Derby.thrown(play([400, 0], Derby.thrown(Derby.start(), true)), false).changed);
row("a first round sets every record", first.join() === "feet,homers,longest,best", first);
const second = Derby.book(store), broke = second.add(play([470, ...homers(10, 0)]));
row("a later round breaks only what it beat, after a refresh too", broke.join() === "longest" && second.records.feet === 860 && second.records.rounds === 2, second.records);
row("every streak is counted by length", JSON.stringify(second.records.streaks) === '{"1":1,"2":1}', second.records.streaks);
const warn = console.warn; let warned = 0; console.warn = () => { warned++; };
const broken = Derby.book({ getItem: () => "{nonsense", setItem() { throw Error("full"); } });
broken.add(play([400, ...homers(10, 0)]));
console.warn = warn;
row("a spoiled or full store says so and the round still counts", warned === 2 && broken.records.feet === 400, [warned, broken.records]);

// Two tabs open on one phone: each reads the records at its own load.
const textOf = (rounds, feet, homers, longest, best, streaks) => JSON.stringify({ rounds, feet, homers, longest, best, streaks });
const done = (feet, homers, longest, best, streaks) => ({ ...Derby.start(), outs: Derby.OUTS, feet, homers, longest, best, streaks });
const holds = (name, seen, want) => row(name, JSON.stringify(seen) === JSON.stringify(want), { seen, want });
// Runs `run` and gives what it warned about.
function told(run) {
	const said = [];
	console.warn = (words) => { said.push(words); };
	try { run(); } finally { console.warn = warn; }
	return said;
}
const GOOD = done(900, 3, 450, 2, [2, 1]), FAIR = done(500, 2, 420, 1, [1, 1]), LONG = done(470, 1, 470, 1, [1]);
{
	const phone = sharedPhone(), a = Derby.book(phone), b = Derby.book(phone);
	b.add(GOOD);
	b.add(FAIR);
	const beaten = a.add(LONG);
	holds("two tabs: the higher records stay, every round and streak is counted, and only what the phone's records lose is broken", [phone.text, a.records.feet, beaten],
		[textOf(3, 900, 3, 470, 2, { 1: 4, 2: 1 }), 900, ["longest"]]);
}
{
	const phone = sharedPhone(textOf(1, 100, 1, 100, 1, { 1: 1 })), a = Derby.book(phone), b = Derby.book(phone);
	let waiting;
	const said = told(() => {
		phone.full = true;
		a.add(GOOD);
		a.add(FAIR);
		waiting = a.records.rounds;
		phone.full = false;
	});
	b.add(LONG);
	a.add(FAIR);
	const room = phone.text;
	a.add(FAIR);
	holds("a full phone, then room again: the rounds that waited are counted with the newest records, once", [said.length, waiting, room, phone.text],
		[2, 3, textOf(5, 900, 3, 470, 2, { 1: 7, 2: 1 }), textOf(6, 900, 3, 470, 2, { 1: 9, 2: 1 })]);
}
{
	const phone = sharedPhone(textOf(1, 900, 3, 450, 2, { 1: 1, 2: 1 })), book = Derby.book(phone);
	phone.text = null;
	book.add(LONG);
	holds("records cleared while the page is open: the page's own are written", phone.text, textOf(2, 900, 3, 470, 2, { 1: 2, 2: 1 }));
}
for (const [what, text, warnings] of [["broken text", "{oops", 1], ["records of another shape", '{"version":2,"best":[]}', 0]]) {
	const phone = sharedPhone(textOf(1, 900, 3, 450, 2, { 1: 1, 2: 1 })), book = Derby.book(phone);
	phone.text = text;
	const said = told(() => book.add(LONG));
	holds(`${what} arriving while the page is open: the next round writes what the page holds over it`, [phone.text, said.length], [textOf(2, 900, 3, 470, 2, { 1: 2, 2: 1 }), warnings]);
}
{
	const phone = sharedPhone(textOf(1, 900, 3, 450, 2, { 1: 1, 2: 1 })), book = Derby.book(phone), newest = textOf(2, 950, 4, 450, 2, { 1: 2, 2: 1 });
	phone.text = newest;
	phone.shut = true;
	const said = told(() => book.add(LONG)), left = phone.text;
	phone.shut = false;
	book.add(LONG);
	holds("records that cannot be reached are not written over, and the round waits", [said.length, left, phone.text], [1, newest, textOf(4, 950, 4, 470, 2, { 1: 4, 2: 1 })]);
}
{
	const phone = sharedPhone(), book = Derby.book(phone);
	for (const round of [FAIR, LONG, GOOD]) book.add(round);
	holds("one tab writes its records at each round", phone.texts, [textOf(1, 500, 2, 420, 1, { 1: 2 }), textOf(2, 500, 2, 470, 1, { 1: 3 }), textOf(3, 900, 3, 470, 2, { 1: 4, 2: 1 })]);
}

// firstTouch (bb-1652): when a ball in play is first caught or down, on a grid of balls of every kind. The sim's own AIR phase,
// not our rule, says when the air ends, so the rule is tested against another reading.
const { Launch, Contact, Field, Vec2, Vec3, Spin, PlayCount } = TL, AIR = PlayCount.PHASES.AIR, STEP = 1 / 30, NEAR_GROUND_M = 0.12;
function hit(mph, deg, spray) {
	const state = Launch.launch_state(mph, deg, spray, { pitch_ms: 30, attack_deg: 16, descent_deg: -8, spin_in: 2000 * Spin.RPM_TO_RAD }, new Vec2(0, Contact.off_y_for_launch(deg, 16)));
	state.contact_at = new Vec3(0, .8, Field.FRONT_Z);
	const play = PlayCount.simulate({ launch: state, t_contact: .5, bases: TL.Regulation.EMPTY_BASES, outs: 0, batter: 0, men: undefined, rng: mulberry32(3) });
	play.t_contact = .5;
	return play;
}
// The first 1/120 s step where the sim says the ball is no longer in the air (the play's end if it never says so).
function airEnd(play) {
	for (let t = play.t_contact; t < play.t_end; t += 1 / 120) if (play.sample(t).phase !== AIR) return t;
	return play.t_end;
}
// A ball the AIR phase ended high up, with nobody holding it, met the wall.
const metWall = (play) => { const end = airEnd(play); return end < play.t_end && play.sample(end).ball.y > 1 && !play.sample(end).holder; };
const grid = [];
for (let mph = 50; mph <= 116; mph += 9) for (let deg = -40; deg <= 80; deg += 10) for (let spray = -80; spray <= 80; spray += 20) grid.push([mph, deg, spray]);
const early = [], unheld = [], late = [], seen = {};
for (const [mph, deg, spray] of grid) {
	const play = hit(mph, deg, spray);
	if (play.scoring === "home_run") continue;
	const t = Derby.firstTouch(play), at = play.sample(t), air = airEnd(play);
	seen[play.ruling + (at.holder ? " held" : " down")] = 1;
	if (t < air - STEP) early.push([mph, deg, spray, t, air]);
	if (!(at.holder || at.ball.y < NEAR_GROUND_M || t === play.t_end)) unheld.push([mph, deg, spray, at.ball.y]);
	if (t > air + STEP && !metWall(play)) late.push([mph, deg, spray, t, air]);
}
row("a ball is never touched earlier than the sim's AIR phase ends", early.length === 0, early.slice(0, 3));
row("at the touch the ball is held, or on the ground, or the play is over", unheld.length === 0, unheld.slice(0, 3));
row("only a ball that met the wall goes on past the end of its AIR phase", late.length === 0, late.slice(0, 3));
row("the grid has grounders, fouls and caught balls", ["fielded down", "foul down", "caught held"].every((k) => seen[k]), seen);
// Few grid balls meet the wall, so two named ones: 101 mph / 24 deg lands after the wall, 98 mph / 28 deg is held off it.
const [lands, held] = [hit(101, 24, 30), hit(98, 28, 30)], [landsAt, heldAt] = [lands, held].map((p) => p.sample(Derby.firstTouch(p)));
row("these two balls meet the wall", metWall(lands) && metWall(held), [airEnd(lands), airEnd(held)]);
row("a ball off the wall goes on to the ground", Derby.firstTouch(lands) > airEnd(lands) + STEP && landsAt.ball.y < NEAR_GROUND_M, [Derby.firstTouch(lands), airEnd(lands), landsAt.ball.y]);
row("a ball off the wall is touched when a fielder holds it", Derby.firstTouch(held) > airEnd(held) + STEP && !!heldAt.holder, [Derby.firstTouch(held), airEnd(held), heldAt.holder]);
console.log(failed ? `${failed} FAILED` : "all passed");
process.exitCode = failed ? 1 : 0;

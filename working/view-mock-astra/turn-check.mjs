// node turn-check.mjs [folder]: which way a hit goes: his timing and where the pitch crossed decide it, the same for every hitter, hit and hitting (bb-2101). A swing 50 ms off sends
// a middle pitch down on the foul line. "Comes down" is where the call reads the ball, its curve in the air included. The best moment itself is swing-check.mjs's job (N1), and how
// the page hands the turn to the two judges hitting-check.mjs's. Degrees are for a right-handed batter: minus is pull, plus the opposite field.
// Where a ball has to come down is worked out in swing-by-hand.mjs (landsAt) and flown there too (calledAt); T1 to T4 never ask landsAt, T5 and T7 neither: they compare hitters, or read the play's own call.
// folder: the copy to check, the one this file is in when left out; the bat's geometry is always the one beside this file.
import { AIM_KEY, CONTROLS_KEY, HITS, HITTING_KEY, IN, SWINGS, countSwing, openPage, phone, pressAt, seat, tapOff } from "./stand-in-page.mjs";
import { OFF_AT_MOST_DEG as WORST_DEG, calledAt, landsAt } from "./swing-by-hand.mjs";
import { checker } from "./tl-blocks.mjs";

const HITTINGS = ["standard", "new"], RATED = [0, 50, 99];
const PLACES = [-7, 0, 7];   // where a pitch crosses, in from the middle
const FASTBALL_MPH = 94;   // the same for every hitter compared: two pitches in turn can be 12 mph apart, and the ball leaves with it
const DRAWS = 3;   // how many pitches each swing is tried on: the page's own aim misses each by another bit
// T1: how far apart two hitters may send the same swing. T2: how far from the middle one on time may go. T4: how near a step has to be reached. All deg.
const APART_DEG = 3, MIDDLE_DEG = 4, REACH_DEG = 5;
// T3: how far the ball moves for 10 ms, 45 deg over 50 ms being 9, and how far off that is still steady.
const STEP_MS = 10, STEP_DEG = 9, STEADY_DEG = 2;
// T5: a better timing rating may cost this much at the same miss; and what it has to give 40 ms off: this much harder, on one side at least, and swings hit where a 50 misses, 60 off.
const SOFTER_MPH = 1.5, HARDER_MPH = 5, PAIRED_DRAWS = 25, PAIRS_AT_LEAST = 10, GAINS = 12;   // GAINS: on how many pitches that is averaged; by the page's miss one swing gains 2 mph and another 18
// SOFTER_MPH is held on average over PAIRED_DRAWS draws of the page's miss, those both hit: on one draw a mistake in time can make up for one in place (a bat sent under
// the ball climbs more steeply when it is early, and meets it squarer), on New only. PAIRS_AT_LEAST: fewer say nothing.
// T6: what Work the Count means by its timings, ms. T8 to T10: how near the ball comes to where it should, deg: the usual one within the .4 the page stops at and .1 for its
// flight in longer steps, and each within WORST_DEG. On fire, a ball near the foul pole can jump 5 deg for the least turn, so there it is APART_DEG, as far as two hitters may be apart.
// ONLY_THE_50: how many swings in all a 50 may hit that a 99 misses. On Standard none. On New a few: the bat is sent 3 to 4 in under or over the ball and passes its edge by a
// quarter inch, and one that comes at the wrong time climbs otherwise and grazes it. On the page's own pitches 16 of 10,080, 1 in 630; here at most 1 in 400.
const ONLY_THE_50 = { standard: 0, new: 1 / 400 };
// T8b: how many draws, and how far from no turn another one is looked for, deg.
// FINDABLE: how many balls in all may be left off their place though a turn would do: the look stops at the first try that misses the ball, and a ball that goes back past him
// asks for a big first step. 2 of 1,287 here; with 4 tries it was 13.
const MANY = 12, TURN_FAR_DEG = 60, FINDABLE = 1 / 250;
const MEANT = { early: -30, middle: 0, late: 30 }, LIT_WORST_DEG = APART_DEG, USUAL_DEG = .5;
// T12: how far from the ball he taps when he aims himself, in; within APART_DEG of the rule, as far as two hitters may be apart.
const OWN_ACROSS_IN = 4, OWN_UP_IN = 6;
// How much faster than it is hit a derby ball on fire leaves.
const LIT_SHARE = 1.06;

const same = (rating) => ({ power: rating, timing: rating, contact: rating, speed: 50, aggressive: 50 });
const timed = (timing) => ({ ...same(50), timing });
// A page in `mode` where the page aims, or he does with `aim` "tap". `played`: with the play, else only the swing is judged.
function open(folder, hitting, { mode = "live", more = "", played = false, aim = "auto" } = {}) {
	const room = openPage(folder, `?mode=${mode}&level=mlb&seed=turn${more}`, phone({ [HITTING_KEY]: hitting, [AIM_KEY]: aim, [CONTROLS_KEY]: "tap" }));
	if (!played) room.look("(only) => { startSwing = only; }")((pitch, swing) => { room.game.swing = swing; room.game.play = null; });
	return room;
}
// A swing for `hit`, `ms` off its best moment, at a pitch `across` in from the middle; `draw` is which of the page's misses it gets, `off` how far from the
// ball he taps, in, which counts only where he aims himself. No `hit`: on Standard he picks none then, the spot he taps makes it.
function swingAt(room, hit, across, ms, draw = 0, off = { dx: 0, dy: 0 }) {
	room.again();
	room.look("nextAtBat")(true);
	const pitch = room.pitch({ kind: "four-seam", x: across / 8.5, y: 0, speed: FASTBALL_MPH });
	pitch.number = 700 + draw;
	room.between(() => room.pick(hit ? { swing: "normal", hit } : { swing: "normal" }));
	return tapOff(room, { ms, ...off }).contact;
}
// A turn within TURN_FAR_DEG at which `asideAt(turn)`, how far to the right of its place the ball comes down, deg, is at most WORST_DEG; undefined when there is none. A ball hit almost
// straight up can move tens of degrees for one of the turn, so between two whole degrees on two sides of the place it is halved.
function turnThatDoes(asideAt) {
	let before;
	for (const deg of steps(-TURN_FAR_DEG, TURN_FAR_DEG, 1)) {
		let a = before, b = { deg, aside: asideAt(deg) };
		before = b;
		if (Math.abs(b.aside) <= WORST_DEG) return deg;
		if (!a || !(a.aside * b.aside < 0) || Math.abs(a.aside - b.aside) > 120) continue;   // on two sides, and not by going round behind him
		for (let i = 0; i < 8; i++) {
			const half = { deg: (a.deg + b.deg) / 2 };
			half.aside = asideAt(half.deg);
			if (Math.abs(half.aside) <= WORST_DEG) return half.deg;
			if (half.aside * a.aside > 0) a = half; else b = half;
		}
	}
}
const inPlay = (contact) => contact.kind === "in_play";
const DRAWN = Array.from({ length: DRAWS }, (_, draw) => draw);
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const steps = (from, to, by) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);
const at = ({ hit, across, ms }) => `${hit}, ${across} in, ${ms} ms`;

function checkAll(folder) {
	const { row, failures, passed } = checker();

	for (const hitting of HITTINGS) {
		row(`T1 ${hitting}: hitters rated ${RATED.join(", ")}, and rated so in timing alone, send the same swing within ${APART_DEG} degrees of each other`, () => {
			const room = open(folder, hitting);
			let pairs = 0, worst = { off: 0 };
			for (const man of [same, timed]) {
				const seen = RATED.map((rating) => {
					seat(room, man(rating));
					return HITS.flatMap((hit) => PLACES.flatMap((across) => [-45, -20, 0, 20, 45].map((ms) => { const contact = swingAt(room, hit, across, ms); return { hit, across, ms, deg: inPlay(contact) ? calledAt(room, contact) : null }; })));
				});
				seen[0].forEach((_, i) => {
					const degs = seen.map((all) => all[i].deg).filter((deg) => deg !== null);
					if (degs.length < 2) return;
					pairs += 1;
					const off = Math.max(...degs) - Math.min(...degs);
					if (off > worst.off) worst = { off, where: at(seen[0][i]) };
				});
			}
			return [pairs >= 60 && worst.off <= APART_DEG, `${pairs} swings hit by two of them or more, worst ${worst.off.toFixed(2)} apart${worst.where ? ` (${worst.where})` : ""}`];
		});
		row(`T2 ${hitting}: on time over the middle, every hit comes down within ${MIDDLE_DEG} degrees of the middle, for a 50 and a 99`, () => {
			const room = open(folder, hitting);
			const seen = [50, 99].flatMap((rating) => { seat(room, same(rating)); return HITS.map((hit) => ({ words: `${rating} ${hit}`, deg: median(DRAWN.map((draw) => calledAt(room, swingAt(room, hit, 0, 0, draw)))) })); });
			return [seen.every(({ deg }) => Math.abs(deg) <= MIDDLE_DEG), seen.map(({ words, deg }) => `${words} ${deg.toFixed(1)}`).join(", ")];
		});
		row(`T3 ${hitting}: on time, inside goes to the pull side and outside the other way; each ${STEP_MS} ms later moves the ball ${STEP_DEG} degrees the other way, within ${STEADY_DEG}, at every place`, () => {
			const room = open(folder, hitting), wrong = [];
			seat(room, same(99));
			let count = 0;
			for (const hit of HITS) for (const across of PLACES) {
				const line = steps(-50, 50, STEP_MS).map((ms) => ({ ms, deg: calledAt(room, swingAt(room, hit, across, ms)) })), onTime = line.find(({ ms }) => ms === 0).deg;
				if (across && Math.sign(across) * onTime < 5) wrong.push(`${hit} at ${across} in on time ${onTime.toFixed(1)}`);
				line.slice(1).forEach(({ ms, deg }, i) => { count += 1; if (Math.abs(deg - line[i].deg - STEP_DEG) > STEADY_DEG) wrong.push(`${at({ hit, across, ms })}: a step of ${(deg - line[i].deg).toFixed(1)}`); });
			}
			return [count === 90 && !wrong.length, `${count} steps, ${wrong.length} wrong${wrong.length ? `; ${wrong[0]}` : ""}`];
		});
		row(`T4 ${hitting}: a 99 reaches every 10 degrees from line to line on a middle pitch, 60 ms early to 60 late, and foul ground on both sides`, () => {
			const room = open(folder, hitting);
			seat(room, same(99));
			const seen = HITS.map((hit) => {
				const degs = steps(-60, 60, 5).map((ms) => swingAt(room, hit, 0, ms)).filter(inPlay).map((contact) => calledAt(room, contact));
				return { hit, missed: steps(-40, 40, 10).filter((deg) => !degs.some((got) => Math.abs(got - deg) <= REACH_DEG)), from: Math.min(...degs), to: Math.max(...degs) };
			});
			return [seen.every(({ missed, from, to }) => !missed.length && from < -45 && to > 45), seen.map(({ hit, missed, from, to }) => `${hit} ${from.toFixed(0)} to ${to.toFixed(0)}${missed.length ? `, never ${missed.join(" ")}` : ""}`).join("; ")];
		});
		row(`T5 ${hitting}: at the same miss a 99 in timing misses ${ONLY_THE_50[hitting] ? `at most 1 swing in ${1 / ONLY_THE_50[hitting]}` : "none"} that a 50 hits, and on average over the page's misses at most ${SOFTER_MPH} mph softer; 40 ms off his flies are ${HARDER_MPH} mph harder on average, on one side at least, and 60 off he still hits what a 50 misses`, () => {
			const room = open(folder, hitting), far = {}, seen = [50, 99].map((timing) => {
				seat(room, timed(timing));
				far[timing] = [-40, 40].map((ms) => steps(0, GAINS - 1, 1).map((draw) => swingAt(room, "fly", 0, ms, draw)));
				return HITS.flatMap((hit) => PLACES.flatMap((across) => steps(-60, 60, 15).flatMap((ms) => steps(0, PAIRED_DRAWS - 1, 1).map((draw) => { const { contact, exit_mph: mph } = swingAt(room, hit, across, ms, draw); return { hit, across, ms, contact, mph }; }))));
			});
			const pairs = seen[0].map((fifty, i) => ({ fifty, best: seen[1][i], softer: fifty.contact && seen[1][i].contact ? fifty.mph - seen[1][i].mph : 0 }));
			const more = pairs.filter(({ fifty, best }) => fifty.contact && !best.contact), cells = Object.values(Object.groupBy(pairs, ({ fifty }) => at(fifty)));
			const averages = cells.map((list) => ({ fifty: list[0].fifty, both: list.filter(({ fifty, best }) => fifty.contact && best.contact) })).filter(({ both }) => both.length >= PAIRS_AT_LEAST)
				.map(({ fifty, both }) => ({ fifty, softer: both.reduce((sum, { softer }) => sum + softer, 0) / both.length })), worst = averages.reduce((a, b) => (b.softer > a.softer ? b : a));
			const single = pairs.filter(({ softer }) => softer > SOFTER_MPH).length;
			const harder = Math.max(...far[50].map((side, i) => { const gained = side.flatMap((fifty, draw) => (fifty.contact ? far[99][i][draw].exit_mph - fifty.exit_mph : [])); return gained.reduce((sum, mph) => sum + mph, 0) / gained.length; }));
			const kept = pairs.filter(({ fifty, best }) => Math.abs(fifty.ms) === 60 && !fifty.contact && best.contact).length;
			return [more.length <= ONLY_THE_50[hitting] * pairs.length && averages.length >= 50 && worst.softer <= SOFTER_MPH && harder >= HARDER_MPH && kept > 0,
				`${pairs.length} swings, ${more.length} only the 50 hits (${(100 * more.length / pairs.length).toFixed(2)}%), on average at most ${worst.softer.toFixed(2)} mph softer (${at(worst.fifty)}) in ${averages.length} kinds of swing, single swings over ${SOFTER_MPH}: ${single}; ${harder.toFixed(1)} harder 40 ms off, ${kept} hit 60 off that the 50 misses`];
		});
		row(`T6 ${hitting}, Work the Count: meant early (30 ms), on time and meant late (30) come down where that sends the ball, fair, early to the pull side and late to the other`, () => {
			const wrong = [], words = [];
			let count = 0;
			for (const across of PLACES) for (const [timing, meantMs] of Object.entries(MEANT)) {
				const room = openPage(folder, "?mode=slow&seed=slow", phone({ [HITTING_KEY]: hitting })), want = landsAt(across * IN, meantMs), degs = [];
				for (const swing of SWINGS) {
					const { swing: { contact }, play } = countSwing(room, { timing, swing, spots: [{ x: across * IN, y: .765 }], named: true }, { x: across / 8.5, y: 0 });
					count += 1;
					const deg = inPlay(contact) ? calledAt(room, contact) : NaN;
					degs.push(deg);
					if (!(Math.abs(deg - want) <= WORST_DEG) || play.ruling === "foul" || meantMs && Math.sign(deg) !== Math.sign(meantMs)) wrong.push(`${timing}, ${swing}, ${across} in: ${deg.toFixed(1)} ${play?.ruling}, want ${want.toFixed(1)}`);
				}
				words.push(`${across} in ${timing} ${median(degs).toFixed(0)}`);
			}
			return [count === 27 && !wrong.length, `${words.join(", ")}${wrong.length ? `; ${wrong.length} wrong: ${wrong[0]}` : ""}`];
		});
		row(`T6b ${hitting}, Work the Count: the timing buttons say pull, center and other way`, () => {
			const room = openPage(folder, "?mode=slow&seed=slow", phone({ [HITTING_KEY]: hitting }));
			countSwing(room, { timing: "middle", swing: "normal" }, { x: 0, y: 0 });   // the panel is built with the pitch
			const said = room.find("deck").querySelectorAll("button").filter(({ dataset }) => dataset.pick === "timing").map(({ dataset, textContent }) => `${dataset.value}: ${textContent.replace(/\s+/g, " ")}`).join("; ");
			return [said === "early: Early pull; middle: On time center; late: Late other way", said];
		});
		row(`T7 ${hitting}: by the play's own call, a middle pitch hit 45 ms off is fair and 55 ms off foul, early and late, whoever hits it and whatever he goes for`, () => {
			const room = open(folder, hitting, { played: true }), seen = {}, wrong = [];
			for (const rating of RATED) {
				seat(room, same(rating));
				for (const hit of HITS) for (const ms of [-55, -45, 45, 55]) for (const draw of DRAWN) {
					const contact = swingAt(room, hit, 0, ms, draw);
					if (!inPlay(contact)) continue;   // a miss, or a foul off the bat's edge: where it comes down is nobody's
					const { play } = room.game, foulCatch = play.ruling === "caught" && Math.abs(room.TL.Field.bearing_of(play.sample(play.t_ball).ball)) > 45;
					const foul = play.ruling === "foul" || foulCatch, key = `${Math.abs(ms)} off`;
					seen[key] = (seen[key] ?? 0) + 1;
					if (foul !== Math.abs(ms) > 50) wrong.push(`${rating}, ${hit}, ${ms} ms: ${play.ruling}`);
				}
			}
			return [seen["45 off"] >= 30 && seen["55 off"] >= 15 && !wrong.length, `${JSON.stringify(seen)}, ${wrong.length} wrong${wrong.length ? `; ${wrong[0]}` : ""}`];
		});
		row(`T8 ${hitting}: the turn brings the ball within ${WORST_DEG} degrees of where it should come down, and the usual one within ${USUAL_DEG}`, () => {
			const room = open(folder, hitting), offs = [];
			for (const rating of [50, 99]) {
				seat(room, same(rating));
				for (const hit of HITS) for (const across of PLACES) for (const ms of steps(-50, 50, 10)) {
					const contact = swingAt(room, hit, across, ms, 1);
					if (inPlay(contact)) offs.push({ off: Math.abs(calledAt(room, contact) - landsAt(across * IN, ms)), where: `${rating}, ${at({ hit, across, ms })}` });
				}
			}
			const worst = offs.reduce((a, b) => (b.off > a.off ? b : a)), near = offs.filter(({ off }) => off <= USUAL_DEG).length / offs.length;
			return [offs.length >= 150 && worst.off <= WORST_DEG && near >= .95, `${offs.length} balls, ${(100 * near).toFixed(0)}% within ${USUAL_DEG}, worst ${worst.off.toFixed(2)} (${worst.where})`];
		});
		if (hitting === "new") row(`T8b new, the page aims, contact 20 and 50, ${MANY} draws: a ball more than ${WORST_DEG} degrees off its place is one that no turn of the swing within ${TURN_FAR_DEG} degrees sends there, but for at most 1 in ${1 / FINDABLE}`, () => {
			const room = open(folder, hitting), seen = {}, wrong = [];
			let balls = 0, off = 0;
			// The judge of each swing is kept, so that he can be asked at other turns.
			room.look("(seen) => { const turned = turnedToward; turnedToward = (target, judge, ...more) => { Object.assign(seen, { judge }); return turned(target, judge, ...more); }; }")(seen);
			for (const contact of [20, 50]) {
				seat(room, { ...same(50), contact });
				for (const hit of HITS) for (const across of PLACES) for (const ms of [-50, -40, -20, 0, 20, 40, 50]) for (const draw of steps(0, MANY - 1, 1)) {
					const made = swingAt(room, hit, across, ms, draw), want = landsAt(across * IN, ms), aside = (swing) => (calledAt(room, swing) - want + 540) % 360 - 180, offBy = (swing) => Math.abs(aside(swing));
					if (!inPlay(made)) continue;
					balls += 1;
					if (offBy(made) <= WORST_DEG) continue;
					off += 1;
					const turn = turnThatDoes((deg) => { const swing = seen.judge(deg); return inPlay(swing) ? aside(swing) : NaN; });
					if (turn !== undefined) wrong.push(`contact ${contact}, ${at({ hit, across, ms })}, draw ${draw}: ${offBy(made).toFixed(1)} off, turned ${made.turn.deg.toFixed(1)}, ${turn.toFixed(2)} would do`);
				}
			}
			return [balls >= 1200 && wrong.length <= FINDABLE * balls, `${balls} balls, ${off} off (${(100 * off / balls).toFixed(1)}%), ${wrong.length} of them with a turn that would do${wrong.length ? `; ${wrong[0]}` : ""}`];
		});
		row(`T9 ${hitting}: the place counts once: on time, a pitch 4.25 in off the middle comes down 6.7 degrees to its side, one over the plate's edge 13.4 and one 12 in out 18.9`, () => {
			const room = open(folder, hitting);
			seat(room, same(99));
			// 13.4 for 8.5 in, and past the edge at the same rate, while the best moment stays the edge's.
			const seen = [[4.25, 6.7], [8.5, 13.4], [12, 18.918]].flatMap(([across, deg]) => [-1, 1].map((side) => {
				const contact = swingAt(room, "line", side * across, 0), got = inPlay(contact) ? calledAt(room, contact) : NaN;
				return { ok: Math.abs(got - side * deg) <= WORST_DEG, words: `${side * across} in ${got.toFixed(1)}` };
			}));
			return [seen.every(({ ok }) => ok), seen.map(({ words }) => words).join(", ")];
		});
		row(`T10 ${hitting}: a derby ball on fire, which leaves faster than it is hit, comes down where one that is not does: within ${LIT_WORST_DEG} degrees of the rule, and the usual one within ${USUAL_DEG}`, () => {
			const words = [], ok = ["0", "9"].map((streak) => {
				const room = open(folder, hitting, { mode: "derby", more: `&streak=${streak}`, played: true }), offs = [];
				// What struck() does to the ball is wanted, and not the play it asks for.
				room.look("(play) => { simulatePlay = play; Derby.firstTouch = () => 0; }")(() => ({ scoring: "none", frames: [], t_end: 0, sample: () => ({ phase: "ground" }) }));
				seat(room, same(99));
				for (const across of PLACES) for (const ms of steps(-50, 50, 10)) for (const draw of DRAWN) {
					room.again();
					const pitch = room.pitch({ x: across / 8.5, y: 0 });
					pitch.number = 700 + draw;
					const { contact } = room.tap(pitch.crossing, pressAt(pitch, ms));
					if (inPlay(contact)) offs.push(Math.abs(calledAt(room, contact) - landsAt(across * IN, ms)));
				}
				const lit = room.look("derbyMode").lit, near = offs.filter((off) => off <= USUAL_DEG).length / offs.length, worst = Math.max(...offs);
				words.push(`${lit ? "on fire" : "not on fire"}: ${offs.length} balls, ${(100 * near).toFixed(0)}% within ${USUAL_DEG}, worst ${worst.toFixed(2)}`);
				return lit === (streak !== "0") && offs.length >= 90 && near >= .9 && worst <= LIT_WORST_DEG;
			});
			return [ok.every(Boolean), words.join("; ")];
		});
		row(`T11 ${hitting}: the turn is looked for in longer steps of flight, and leaves the play's own as they are: a play after ten judged swings is the one a page makes that judged none`, () => {
			const room = open(folder, hitting, { played: true }), fresh = open(folder, hitting, { played: true }), own = fresh.TL.Flight.STEP;
			for (const page of [room, fresh]) { seat(page, same(99)); page.pitch({ kind: "four-seam", x: 0, y: 0, speed: FASTBALL_MPH }); }
			let contact;
			for (const ms of steps(-45, 45, 10)) contact = swingAt(room, "line", 0, ms);
			Object.assign(room.game, { outs: 0, bases: fresh.game.bases });
			const [after, without] = [room, fresh].map((page) => { const { frames, ruling, t_end: end } = page.look("simulatePlay")(contact, 1); return JSON.stringify({ frames, ruling, end }); });
			return [inPlay(contact) && own === 1 / 120 && room.TL.Flight.STEP === own && after === without, `steps of 1/${(1 / room.TL.Flight.STEP).toFixed(0)} s after, 1/${(1 / own).toFixed(0)} before; the play is ${after === without ? "the same" : "another"}, ${JSON.parse(after).frames.length} and ${JSON.parse(without).frames.length} pictures`];
		});
		row(`T12 ${hitting}: a swing he aims himself, up to ${OWN_ACROSS_IN} in across and ${OWN_UP_IN} in up or down, comes down within ${APART_DEG} degrees of the rule: the pitch's place counts, not his finger's`, () => {
			const room = open(folder, hitting, { aim: "tap" }), hits = hitting === "new" ? HITS : [undefined], offs = [];
			for (const rating of [50, 99]) {
				seat(room, same(rating));
				for (const hit of hits) for (const across of PLACES) for (const ms of steps(-40, 40, 20)) for (const dx of [-OWN_ACROSS_IN, 0, OWN_ACROSS_IN]) for (const dy of steps(-OWN_UP_IN, OWN_UP_IN, 3)) {
					const contact = swingAt(room, hit, across, ms, 0, { dx, dy });
					if (inPlay(contact)) offs.push({ off: Math.abs(calledAt(room, contact) - landsAt(across * IN, ms)), dx, where: `${rating}, ${at({ hit: hit ?? "no hit picked", across, ms })}, tapped ${dx} across and ${dy} up` });
				}
			}
			const worst = offs.reduce((a, b) => (b.off > a.off ? b : a)), beside = offs.filter(({ dx }) => dx).length;
			return [beside >= 100 && worst.off <= APART_DEG, `${offs.length} balls, ${beside} of them tapped ${OWN_ACROSS_IN} in to a side, worst ${worst.off.toFixed(2)} (${worst.where})`];
		});
		row(`T13 ${hitting}: only the derby has a ball on fire: after a derby left on a streak, a swing in a live game is the one of a live game no derby came before`, () => {
			const room = open(folder, hitting, { mode: "derby", more: "&streak=9" }), fresh = open(folder, hitting), derby = room.look("derbyMode"), share = derby.exitShare;
			// As the menu leaves the derby for the game.
			room.look("setMode")("live"); room.look("newGame")(); room.look("nextAtBat")(true);
			const swings = [room, fresh].map((page) => { seat(page, same(99)); return steps(-40, 40, 20).map((ms) => swingAt(page, "fly", 0, ms)); });
			const [after, without] = swings.map((all) => JSON.stringify(all)), hit = swings[0].filter(inPlay).length;
			return [share === LIT_SHARE && derby.lit && derby.exitShare === 1 && hit === 5 && after === without,
				`a ball leaves ${share} times as fast in the derby and ${derby.exitShare} after it, its streak ${derby.lit ? "kept" : "gone"}; ${hit} balls in play, ${after === without ? "the same" : "others"}`];
		});
	}
	console.log(failures.length ? `TURN: FAIL ${failures.length}` : `TURN: PASS ${passed()}`);
	return failures.length === 0;
}

process.exitCode = checkAll(process.argv[2] ?? import.meta.dirname) ? 0 : 1;

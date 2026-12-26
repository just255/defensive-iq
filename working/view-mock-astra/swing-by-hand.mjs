// What a swing has to be judged with, and what then comes of it, worked out here for the node checks of the hitting and the aim: the aim the page has
// to make, the shares of a miss that count, New's reach, where the bat is sent and when. The numbers are typed, but for one: a tap's own share of its
// miss comes from the page's `TL.HitOval.aim_share` (row T2 of aim-check.mjs holds it to typed values at contact 50). The page's own functions for
// these (autoAim, missForTiming, bestMomentMs, timingOf, autoAimShare, countedShare, swingScales, forgiveGeometricSwing, swingReachOval, sweetSpotOf, swingAt, landsAtDeg, turnedToward,
// ruledAtDeg, and plate-reach.js's with the lean New plans with) are never called: a check that
// asks them for the wanted value cannot see a fault inside them. What else is taken from the page is the pitch, the seed, the man at the plate unless the
// check seated one (`seat` in stand-in-page.mjs), how far the page turned the swing, which is then held to where the ball has to come down, and the two judges at the very bottom:
// Tin League's own physics (`TL`) and the New bat's collision.
import { SWEET_SHARE, autoAimCountsBeside, pastSweet } from "./derby-rows.mjs";
import { HAND_MS, IN, Point, TL_IN, bestMsOf } from "./stand-in-page.mjs";
import { mulberry32 } from "./tl-blocks.mjs";

// How much of the page's own miss each swing takes.
export const LEVEL_SHARE = { contact: .75, normal: 1, power: 1.35 };
// His zone on the plate plane, m.
export const ZONE = { half_width: 8.5 * IN, bottom: .46, top: 1.07 };
// How strict the judges are with a miss in time, how much of that New counts, and the counted miss, ms, past which its bat never touches the ball.
const STRICTNESS = 2, NEW_COUNTS = .41, NEW_EDGE_MS = 53.1;
// Where the plate's front is on Tin League's axis, m, and how much deeper than a middle pitch New meets one over the plate's outside edge.
const PLATE_FRONT_Z = -17 * TL_IN, DEEPER_M = 5.5 * IN;
// Of a miss in time at timing rating 50, before that strictness: a half. Work the Count takes his miss in time as it is, whatever his rating.
const TIMING_AT_50 = .5;
export const COUNT_SLIDE = 1 / STRICTNESS;
// New's reach at contact rating 50, in, and what it grows by up to a rating of 99.
const REACH_IN = 6, REACH_GROWS = .5;
// The swing that may still touch a pitch down the middle, ms off, and how much of that is gone at the plate's edge.
const CUTOFF_MS = 90, CUTOFF_NARROWS = .3;
// Where a ball comes down, deg: a middle pitch on the foul line for a swing 50 ms off, a pitch over the plate's edge, 8.5 in out, that much farther to its side; never past the most
// Tin League turns a ball. How far off that the page may leave one, deg, by the play's own flight: two hitters may be 3 apart (S1), so each half of it. The page looks for its turn
// with a flight in longer steps, s, and what two workings of one number may differ by.
const LINE_DEG = 45, LINE_MS = 50, EDGE_DEG = 13.4, MOST_DEG = 75, SEARCH_STEP_S = 1 / 30, SAME_DEG = 1e-6;
export const OFF_AT_MOST_DEG = 1.5;

// How far off the plate he reaches, in, from the nearest point of the box, the plate's width by the zone's height, to the ball's center where it crosses: up to 2 normal, evenly
// weaker to 6, past that never touched. New's bat stops at the plate's edge on his own side, the right-handed batter's, below 0, and 2 past the box on the others.
const NORMAL_OFF = 2, END_OFF = 6, INSIDE_STOP_OFF = 0;
const held = (value, low, high) => Math.max(low, Math.min(high, value));
export const offBox = ({ x, y }) => Math.hypot(x - held(x, -ZONE.half_width, ZONE.half_width), y - held(y, ZONE.bottom, ZONE.top)) / IN;
// What Standard's judge is told of a ball there: how weak its hit is at least, 0 to 1, and whether nobody reaches it.
export const reachOf = ({ crossing }) => ({ weak: held((offBox(crossing) - NORMAL_OFF) / (END_OFF - NORMAL_OFF), 0, 1), out: offBox(crossing) > END_OFF });
// Where New's bat, sent to `aim` for this pitch and turned `turnDeg`, stops: as far short of it as the ball is past the stop, and for a stop sideways moved up or down along the bat, whose
// lean seen from the mound is read off a swing the bat makes there with no touch allowed.
export function stopsAt(room, pitch, aim, swing, turnDeg = 0) {
	const { x, y } = pitch.crossing, across = x - held(x, -ZONE.half_width - INSIDE_STOP_OFF * IN, ZONE.half_width + NORMAL_OFF * IN);
	const at = new Point(aim.x - across, aim.y - (y - held(y, ZONE.bottom - NORMAL_OFF * IN, ZONE.top + NORMAL_OFF * IN)), aim.z);
	if (!across) return at;
	const { geometry: { knob, tip } } = room.look("geometricBatting").contact({ pitch, aim: at, tapMs: pitch.flightMs - HAND_MS, zone: ZONE, contactPoseMs: HAND_MS, batter: batterOf(room), type: swing, allowContact: false, turnDeg });
	// By way of the lean's angle, as the rule names it: worked out without it the bat is 1e-16 m off, and the rows compare to the last digit.
	const run = tip.x - knob.x, rise = tip.y - knob.y, deep = tip.z - knob.z, lean = Math.atan(run * rise / (run * run + deep * deep));
	return new Point(at.x, at.y - across * Math.tan(lean), at.z);
}

// The man at the plate: with the ratings the check typed when it seated him, else as the page has him.
export const batterOf = (room) => room.batter ?? room.look("BATTER");

// How far off his time the page's aim has all of its miss, ms, and the part of it a swing on time has; between the two it grows evenly.
const WHOLE_MISS_MS = 65, ON_TIME_PART = .25;
// How far off the ball one standard deviation of the page's aim is, in, each way, with all of its miss: at this contact rating, for this swing.
const missIn = (contact) => 4.5 - 2 * (contact / 99);
export const pageMissIn = (contact, swing) => missIn(contact) * LEVEL_SHARE[swing];
// The number a text gives a draw to start from (FNV-1a).
const hashOf = (text) => [...text].reduce((state, character) => Math.imul(state ^ character.charCodeAt(0), 16777619), 2166136261);
// The aim the page has to make at the pitch in the air for this swing, `ms` off its time: a miss across and a miss up, each normal, drawn from the pitch's own number.
export function autoAimAt(room, swing, ms) {
	const { crossing, number } = room.game.pitch, uniform = mulberry32(hashOf(`${room.look("seed")}|aim|${number}`)), onTime = ON_TIME_PART;
	const size = missIn(batterOf(room).contact) * IN, share = LEVEL_SHARE[swing] * (onTime + (1 - onTime) * Math.min(1, Math.abs(ms) / WHOLE_MISS_MS));
	const miss = () => { const far = 1 - uniform(), way = uniform(); return size * Math.cos(2 * Math.PI * way) * Math.sqrt(-2 * Math.log(far)) * share; };
	const across = miss(), up = miss();
	return new Point(crossing.x + across, crossing.y + up, crossing.z);
}

// How much of his miss counts in Swing Away and the derby: `tap` of it in place and `slide` of it in time. `point` is what he or, with
// `pageAimed`, the page aims at: only New's oval for his own aim asks where it is, and a page's miss has the swing's share in its size already.
export function scalesOf(room, hitting, { pitch, swing, point, pageAimed = false }) {
	const batter = batterOf(room), tap = room.TL.HitOval.aim_share(batter);
	return { tap: pageAimed ? autoAimCountsBeside(tap) : hitting === "new" ? newTapShare(room, pitch, point, LEVEL_SHARE[swing]) : tap, slide: TIMING_AT_50 ** (batter.timing / 50) };
}
// How much of its miss a New swing he aims at `point` counts, in every mode: nothing in the sweet spot, and past it his rating's share, times `typeShare`, of the
// part beyond the spot's edge. `typeShare` is LEVEL_SHARE's. In the page's own order of multiplying: some rows compare to the last digit.
export function newTapShare(room, pitch, point, typeShare) {
	const { TL } = room;
	return TL.HitOval.aim_share(batterOf(room)) * typeShare * pastSweet(TL, pitch.crossing, point, reachOval(room, pitch), SWEET_SHARE);
}
// New's reach along the bat at this contact rating, in.
export const reachIn = (contact) => Math.max(0, REACH_IN * (1 + REACH_GROWS * (contact - 50) / 49));
// The oval of New's reach on this pitch: how far it goes along the bat, m, and its tilt, the bat's own there, rad.
function reachOval(room, { crossing }) {
	const { TL } = room, { contact } = batterOf(room);
	const tilt = TL.BattedBall.vba_for(TL.Launch.VBA_LEAGUE, TL.HitOval.zone_y(crossing.y, ZONE), crossing.x, TL.HitOval.hitter_of({ contact }).contact) * (Math.PI / 180);
	return { rx: reachIn(contact) * IN, tilt };
}
// Whether the New bat reaches the ball when aimed at `point`: the ball is in that oval around it. `counts` is how much of its distance is asked: the share that counts of an aim of the
// page's, all of it of a tap he aims.
export function reaches(room, pitch, point, counts = 1) {
	const { rx, tilt } = reachOval(room, pitch), x = pitch.crossing.x - point.x, y = pitch.crossing.y - point.y;
	return Math.hypot(x * Math.cos(tilt) + y * Math.sin(tilt), (y * Math.cos(tilt) - x * Math.sin(tilt)) / room.TL.HitOval.ASPECT) * counts <= rx;
}
// How far off the best moment of `pitch` a swing `elapsedMs` after he let the ball go is, ms, early below 0.
export const lateOf = (pitch, elapsedMs) => elapsedMs + HAND_MS - pitch.flightMs - bestMsOf(pitch);
// When the ball is as deep as New plans to meet it, ms after he let it go.
const meetingMs = ({ crossing, path, haste }) => 1000 * path.time_at_z(PLATE_FRONT_Z + DEEPER_M * Math.max(-1, Math.min(1, crossing.x / ZONE.half_width))) / haste;
// Whether a swing `lateMs` off a pitch that crosses `x` m from the middle may still touch it.
const inTime = (x, lateMs) => Math.abs(lateMs) <= CUTOFF_MS * (1 - CUTOFF_NARROWS * Math.min(1, Math.abs(x) / ZONE.half_width));

// Where a swing aimed at `aim`, its miss being `point`'s, `elapsedMs` after he let the ball go, ends up once his ratings have forgiven their part: the bat's
// place, m, and `lateMs`, its time off: off the best moment under Standard, off the crossing under New. `meantMs` of his timing was meant: Standard counts only
// the rest, and New all of it alike, but its edge in time goes by the rest. Under New nothing is forgiven past his reach (`reached`), the bat comes when the ball is
// where New plans to meet it (its stop off the plate is stopsAt's), `meetMs` comes on top of the time, `tapMs` is the time the bat is given, and `mayTouch` what the collision is told.
export function sentTo(hitting, { pitch, point, aim = point, elapsedMs, scales: { tap, slide }, meantMs = 0, meetMs = 0, reached = true }) {
	const { crossing, flightMs } = pitch, isNew = hitting === "new", lateMs = lateOf(pitch, elapsedMs), missedMs = lateMs - meantMs, back = 1 - tap;
	const sent = (tapMs, mayTouch) => ({ lateMs: tapMs + HAND_MS - flightMs, tapMs, mayTouch }), toBat = meetingMs(pitch) - flightMs - bestMsOf(pitch);
	if (isNew && !reached) return { x: aim.x, y: aim.y, ...sent(elapsedMs + toBat + meetMs, false) };
	const at = { x: aim.x + (crossing.x - point.x) * back, y: aim.y + (crossing.y - point.y) * back };
	if (!isNew) return { ...at, lateMs: missedMs * slide * STRICTNESS };
	return { ...at, ...sent(elapsedMs + lateMs * (slide * STRICTNESS * NEW_COUNTS - 1) + toBat + meetMs, offBox(crossing) <= END_OFF && inTime(crossing.x, lateMs) && Math.abs(missedMs) * slide * STRICTNESS <= NEW_EDGE_MS) };
}

// Where a swing `lateMs` off the best moment of a pitch that crosses `x` m from the middle sends the ball down, deg, below 0 to left, whatever his ratings.
export const landsAt = (x, lateMs) => Math.max(-MOST_DEG, Math.min(MOST_DEG, LINE_DEG * lateMs / LINE_MS + EDGE_DEG * x / ZONE.half_width));
// The bearing, deg, where the ball `contact` sends off is called fair or foul, flown here by Tin League's ball: past the bases once it has been on the ground, else where it stops, and
// for one over the fence where it crosses it. `stepS` is how long its steps are, s, the play's own when left out.
export function calledAt(room, contact, stepS) {
	const { TL } = room, { contact_at, velocity, spin } = contact.state, own = TL.Flight.STEP;
	TL.Flight.STEP = stepS ?? own;
	try {
		const flown = room.look("withBattedFlight")(contact, () => TL.Ball.fly(TL.Ball.start(contact_at, velocity, spin), TL.Air.still(),
			(ball) => ball.grounded_once && TL.Field.beyond_bases(ball.pos), TL.PlayCount.COUNT_PARK));
		return TL.Field.bearing_of(flown.at(-1).pos);
	} finally {
		TL.Flight.STEP = own;
	}
}
// The contact the judge at the bottom makes of the swing the page turned: `judge(deg)` asked again at the page's own turn. Its `turn` has the miss worked out here, which the page's has
// to be, and by the play's own flight it may not be more than OFF_AT_MOST_DEG: past that it is given as NaN, and no contact of the page's is like it.
function turnedAsMade(room, pitch, elapsedMs, judge) {
	const { deg = 0, offDeg = NaN } = room.game.swing?.contact.turn ?? {}, contact = judge(deg);
	if (!contact.contact || !contact.state?.contact_at) return contact;
	const want = landsAt(pitch.crossing.x, lateOf(pitch, elapsedMs)), off = calledAt(room, contact, SEARCH_STEP_S) - want;
	// Made by the page's own Object, as the contact is: a deep comparison tells it from node's.
	contact.turn = room.look("(deg, offDeg) => ({ deg, offDeg })")(deg, Math.abs(calledAt(room, contact) - want) > OFF_AT_MOST_DEG ? NaN : Math.abs(off - offDeg) < SAME_DEG ? offDeg : off);
	return contact;
}

// Standard's contact: Tin League's oval, asked with a swing `elapsedMs` after he let the ball go. A pitch seen faster than it is thrown is judged on the
// path it was thrown on, as many ms off as the swing was. It is asked as if the pitch's best moment were the crossing; then the contact goes back to its own time, and
// the ball to where it is then.
export function ovalContact(room, { pitch, point, elapsedMs, scales, swing, meantMs = 0, batOver = 0, launchDeg }) {
	const { TL } = room, savedMs = pitch.flightMs * (pitch.haste - 1), bestMs = bestMsOf(pitch), { weak, out } = reachOf(pitch);
	return turnedAsMade(room, pitch, elapsedMs, (turnDeg) => {
		const contact = TL.Contact.resolve(pitch.path, { type: swing, click_t: (elapsedMs + HAND_MS - bestMs + savedMs) / 1000 - TL.Swing.swing_time(swing), aim: new TL.Vec2(point.x, point.y), zone: ZONE,
			tap_scale: scales.tap, slide_scale: scales.slide * STRICTNESS, meant_s: meantMs / 1000, bat_over: batOver, launch_deg: launchDeg, turn_deg: turnDeg, least_taper: weak, out_of_reach: out }, batterOf(room));
		contact.t_contact += bestMs / 1000 - savedMs / 1000;
		const { state } = contact;
		if (state.contact_at) state.contact_at = state.contact_at.add(TL.Contact.at_plate(pitch.path).v.mul(bestMs / 1000));
		return contact;
	});
}
// New's contact: the bat's own path, asked with the aim and the time that are left of his.
export function batContact(room, { pitch, point, aim, elapsedMs, scales, swing, reached, meantMs = 0, meetMs = 0 }) {
	const sent = sentTo("new", { pitch, point, aim, elapsedMs, scales, meantMs, meetMs, reached });
	return turnedAsMade(room, pitch, elapsedMs, (turnDeg) => room.look("geometricBatting").contact({ pitch, aim: stopsAt(room, pitch, new Point(sent.x, sent.y, aim.z), swing, turnDeg), tapMs: sent.tapMs, zone: ZONE, contactPoseMs: HAND_MS,
		batter: batterOf(room), type: swing, allowContact: sent.mayTouch, turnDeg }));
}

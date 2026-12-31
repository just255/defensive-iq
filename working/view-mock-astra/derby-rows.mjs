// The derby's browser rows for the four fixes of bb-1652 (D1 to D4) and the pitch's speed (bb-1665: D1, D5), called by derbySpec in shoot.mjs:
// D1 every pitch down the middle, D2 the climbing camera for homers only, D3 an out ends at its first touch, D4 the round's
// card covers a bare field, D5 a tap as early or late counts as it does in Swing Away. Kept out of shoot.mjs, which already does several jobs.
//
// Every row plays pitch number 10 of a fresh page (`?seed=shots`), so each tap below gives the same ball every run. The taps are
// {dx, dy, ms}: inches off where the pitch crosses (dy negative is under the ball) and milliseconds off its best moment.
import { pageCaller } from './page-call.mjs';

// What New's picks ask of the bat: how far above the touch it is sent, in, and how much later its swing comes, ms. The one copy the tests
// hold the page to: typed from what the owner took (bb-1950), never read from the page, so a wrong page fails.
export const NEW_PICKS = { ground: { aimUpIn: 1.25, meetMs: 6 }, line: { aimUpIn: .35, meetMs: 0 }, fly: { aimUpIn: -.35, meetMs: 0 } };
// The launch each hit he goes for asks of the Standard bat when the page aims, degrees.
export const LAUNCH = { ground: 0, line: 17, fly: 28 };
// How much of what a tap's miss is forgiven still counts when the page aims. Typed here for the same reason.
export const AUTO_AIM_REST = .15;
// The sweet spot in New's reach, as a share of the reach (bb-2001). Typed here for the same reason.
export const SWEET_SHARE = .5;
// What the debug view draws each of them in, ring and words: green for the sweet spot, yellow for the reach around it. Typed here for the same reason.
export const RING_COLORS = { sweet: "#7dffb2", reach: "#ffe27a" };
// How far over the point he aims at the New bat is sent for this hit, m.
export const aimUpM = (hit) => NEW_PICKS[hit].aimUpIn * .0254;
// How much of its miss counts for the man at the plate of `room` (stand-in-page.mjs): at the Standard bat, of a tap he aims, and, with AUTO_AIM_REST of what that
// is forgiven, of an aim of the page's, under New too. `autoAimCountsBeside` takes the tap's own share. Of a tap he aims New counts what newTapCounts says.
export const tapCounts = (room) => room.look("TL.HitOval.aim_share(BATTER)");
// The part of a New tap's miss that lies past the sweet spot, 0 to 1. It uses only its arguments, so a browser spec can send it to the page.
export function pastSweet(TL, crossing, point, reach, sweetShare) {
	const miss = new TL.Vec2(crossing.x - point.x, crossing.y - point.y).rotated(-reach.tilt);
	const off = Math.hypot(miss.x, miss.y / TL.HitOval.ASPECT), edge = reach.rx * sweetShare;
	return off > edge ? 1 - edge / off : 0;
}
// How much of its miss a New tap at `point` counts on the pitch in the air, for a swing that counts `swingShare` of a miss.
export function newTapCounts(room, point, swingShare) {
	const { crossing } = room.game.pitch;
	return tapCounts(room) * swingShare * pastSweet(room.TL, crossing, point, room.look("swingReachOval")(crossing), SWEET_SHARE);
}
export const autoAimCountsBeside = (tap) => tap + AUTO_AIM_REST * (1 - tap);
export const autoAimCounts = (room) => autoAimCountsBeside(tapCounts(room));
// The New bat's forced Fly ball approach aims below the physical touch; Standard hits it where he touches. New's was picked in the middle of
// the taps that are homers on every pitch tried (48 of 48), so a small change of the swing does not spoil it.
export const DERBY_HOMER_TAP = { dx: 0, dy: 0.5, ms: 7.5 };
export const HOMER_TAPS = { standard: { dx: 0, dy: -0.6, ms: 0 }, new: DERBY_HOMER_TAP };
// What the derby does under each hitting (a value of the settings sheet's select): the locked approach's label on a tap, and how far
// above the ball the bat is sent, in. The New bat gets its fly ball from that aim; Standard gives a hold a fly ball's launch, degrees.
const HITTINGS = {
	standard: { onTap: 'Power', aimUpIn: 0, holdLaunch: LAUNCH.fly },
	new: { onTap: 'Power · Fly ball', aimUpIn: NEW_PICKS.fly.aimUpIn }
};
export const TAPS = {
	homer: DERBY_HOMER_TAP,
	caught: { dx: 0, dy: -2.5, ms: 0 },
	foul: { dx: 0, dy: -2.5, ms: 60 },   // later than the page's own man still hits: FOUL_MAN_TIMING
	ground: { dx: 1, dy: 2.8, ms: 0 },   // over the ball, past the sweet spot
	miss: { dx: 0, dy: 14, ms: 0 }
};
const MISSES_FIRST = 9;   // a round has ten outs: the tenth ends it
// The timing rating of the man who hits the foul. Fair ends 50 ms off, and the page's own man misses soon after; for this one a tap 5 ms or .2 in beside it is foul too.
const FOUL_MAN_TIMING = 99;
// What the round's last result must say for each ending, so a changed pitch or tap cannot quietly test another ending.
const ENDINGS = {
	miss: /^Swung through it$/, foul: /^Foul ball$/, ground: /^Ground ball$/, caught: /^Fly ball, \d+ feet$/
};
const CARD_SIZES = [[412, 807], [360, 640]];
// The page's pitch generator spreads the derby's pitches over a circle this wide (mode.js GROOVE_IN), in; a flown path crosses up
// to 0.0034 in off its target, so the check allows that much more.
const GROOVE_IN = 1, FLOWN_OFF_IN = 0.0034;
const TOSS_MPH = [60, 75], FLIGHT_OFF_MS = 5;   // a soft toss with its throw's own spread, and how near their average flight is to Swing Away's
const TAPS_OFF_MS = [-100, -40, -20, -4, 12, 30, 55];   // real ms off the ball's arrival
const FLY_APEX_M = 15, LOW_CAMERA_M = 0.6, AIM_RAD = 0.001, TOUCH_STEP_S = 1 / 30;

// Page side: `n` pitches let go in a row, each flown as far as its release; what each was and where it crossed, in from the
// middle of the zone.
function groove(n) {
	const { game, ZONE } = proof, mid = (ZONE.bottom + ZONE.top) / 2, seen = [];
	proof.renderer.render = () => proof.camera.updateMatrixWorld();   // 200 pitches in software take minutes with the drawing on
	for (let i = 0; i < n; i++) {
		proof.startPitch(); kit.stop();
		const p = game.pitch;
		kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
		seen.push({ kind: p.type.kind, mph: p.speed, ms: p.flightMs * p.stretch, off: Math.hypot(p.crossing.x, p.crossing.y - mid) / .0254 });
	}
	return seen;
}

// Page side: the pitch in the air from contact on, a frame each 1/30 s: is the follow low, where is the camera, and how far
// off the ball's shadow on the grass does it point (rad).
function watchFlight() {
	const { game, follow, camera, TL, THREE, fromTL } = proof, p = game.pitch, y = game.play, aim = new THREE.Vector3(), frames = [];
	let apex = 0;
	for (let s = 0; s <= y.t_end - y.t_contact; s += 1 / 30) {
		kit.step(kit.playStamp(p, y.t_contact, s));
		const ball = y.sample(y.t_contact + s).ball;
		apex = Math.max(apex, ball.y);
		camera.getWorldDirection(aim);
		const want = fromTL(new TL.Vec3(ball.x, 0, ball.z)).sub(camera.position).normalize();
		frames.push({ s, on: follow.on, low: !!follow.low, height: camera.position.y, angle: Math.acos(Math.min(1, aim.dot(want))) });
	}
	return { scoring: y.scoring, ruling: y.ruling, apex, frames: frames.filter(f => f.on) };
}

// Page side: the slugger with a timing rating of `timing` bats, in a new round.
function seatSlugger(timing) {
	const { order, SLUGGER, newGame, nextAtBat } = proof;
	order.pinned = { ...SLUGGER, timing };
	newGame();
	nextAtBat(true);
}

// Page side: how long after the sim says the ball is no longer in the air the play ends, s (the play was cut at the touch).
function touchGap() {
	const y = proof.game.play, AIR = proof.TL.PlayCount.PHASES.AIR;
	for (let t = y.t_contact; t < y.t_end + 1; t += 1 / 120) {
		if (y.sample(t).phase !== AIR) return { ruling: y.ruling, gap: y.t_end - t, air: t - y.t_contact };
	}
	return { ruling: y.ruling, gap: null };
}

// Page side: what shows now. `overlay` counts the pixels the overlay canvas has drawn on.
function reading() {
	const seen = id => { const e = document.getElementById(id) ?? document.querySelector(id); return !!e && !e.hidden && e.getClientRects().length > 0; };
	const pixels = overlay.getContext('2d').getImageData(0, 0, overlay.width, overlay.height).data;
	let drawn = 0;
	for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 0) drawn++;
	return { overlay: drawn, zone: proof.zone.visible, ball: proof.baseball.visible, pitchTag: seen('pitch-tag'), tapTag: seen('tap-tag'),
		pill: seen('camera-pill'), result: seen('result') && result.textContent.length > 0, strip: seen('.strip'), card: seen('derby-end'),
		button: document.getElementById('action-label').textContent, mode: document.body.dataset.game };
}

// Page side: in mode `name` at `level`, the next pitch tapped where it crosses, `ms` of real time off the moment the ball is seen to
// reach the plate, less the bat's own time to get there. The same man swings at the same spot in every mode. What the review says of the timing, and whether the timing missed it.
function tapOff(name, level, ms) {
	const { game, screen, baseball, order, SLUGGER } = proof;
	proof.renderer.render = () => proof.camera.updateMatrixWorld();   // hundreds of steps in software take minutes with the drawing on
	if (document.body.dataset.game !== name) throw Error('the mode is ' + document.body.dataset.game);
	document.getElementById('level').value = level;
	order.pinned = { ...SLUGGER };
	proof.selectLevel();
	proof.startPitch(); kit.stop();
	const p = Object.assign(game.pitch, { x: 0, y: 0 }), z = t => (kit.step(p.releaseAt + t), baseball.position.z);
	kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
	const STEP = 10;   // ms: the ball's speed hardly changes in one, so a straight line finds its arrival to a few hundredths
	let t = 0, before = z(0), after = z(STEP);
	for (; after < p.crossing.z; t += STEP, before = after, after = z(t + STEP)) if (t > 2000) throw Error('the ball never reached the plate');
	const arrival = t + STEP * (p.crossing.z - before) / (after - before);
	const pos = screen(p.crossing);
	kit.tap(pos.x, pos.y, p.releaseAt + arrival + ms - proof.CONTACT_POSE_MS * p.stretch);
	kit.finish();
	proof.derbyMode.cancel();
	return { arrival, says: document.getElementById('timing-error').textContent, missed: game.swing?.contact.contact === false };
}

// Page side: where a swing sent the bat: the New bat's own aim, or the swing's point, which is what Standard aims at.
export function swingAim(swing) {
	return swing?.contact.geometry?.aim ?? swing?.point;
}

// Page side: which hitting judged a swing (this pitch's, unless told another), as the settings sheet's select names it.
// hitting-check.mjs asks it in node, always with a swing or null.
export function judgedBy(swing = proof.game.swing) {
	return swing?.contact.geometry ? 'new' : swing?.contact.oval ? 'standard' : null;
}

// Page side: a choice made in one of the settings sheet's selects.
export function chooseSetting(id, value) {
	const select = document.getElementById(id);
	select.value = value;
	select.dispatchEvent(new Event('change', { bubbles: true }));
}

// Page side: one derby pitch swung at on time, by a tap (`held` null) or a hold of `held` ms with no aim scatter. `aimOf` is swingAim
// and `judge` is judgedBy.
function derbyControl(held, aimOf, judge) {
	const { game, screen, derbyMode } = proof;
	proof.startPitch(); kit.stop();
	const p = game.pitch;
	kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
	const at = screen(p.crossing), time = p.releaseAt + p.stretch * (p.flightMs + p.bestMs - proof.CONTACT_POSE_MS);
	kit.finger('pointerdown', at.x, at.y, time - (held ?? 0));
	const onPress = game.swing;
	const realTL = TL, draws = [];
	if (held !== null) globalThis.TL = { ...realTL, PlayCount: { ...realTL.PlayCount, Rng: uniform => ({
		...realTL.PlayCount.Rng(uniform), randfn(mean, sigma) {
		draws.push([mean, sigma]);
		if (draws.length === 2) globalThis.TL = realTL;
		return 0;
	} }) } };
	try {
		kit.finger('pointerup', 10, 10, time + (held === null ? 50 : 0));
	} finally {
		globalThis.TL = realTL;
	}
	const swing = game.swing, label = document.getElementById('swing-type');
	const flightHidden = !label.getClientRects().length;
	kit.finish(); derbyMode.cancel();
	const reviewHidden = label.hidden && !label.getClientRects().length;
	const tag = document.getElementById('tap-tag'), tagText = tag.hidden ? '' : tag.textContent;
	const timing = !document.getElementById('timing').hidden && document.getElementById('timing-error').textContent;
	const approach = document.getElementById('approach-pill');
	const seen = { pressed: !!onPress, released: !!swing && swing !== onPress, ms: swing?.timingMs,
		type: swing?.choice, judge: judge(swing), aimUpIn: (aimOf(swing)?.y - p.crossing.y) / .0254, launch: swing?.contact.launch_deg, draws: draws.length,
		flightHidden, reviewHidden, tagText, timing, heldMs: swing?.heldMs, approach: { visible: !!approach.getClientRects().length, disabled: approach.disabled,
			label: approach.textContent.trim(), closed: approach.getAttribute('aria-expanded') === 'false' } };
	proof.startPitch(); kit.stop();
	seen.cleared = label.hidden && label.textContent === '' && document.getElementById('review-tags').hidden;
	kit.step(game.pitch.windupAt + 1000 * proof.RELEASE + .01);
	kit.finish(); derbyMode.cancel();
	return seen;
}

async function automaticPitch() {
	const { game, startPitch, renderer, camera, RELEASE } = proof;
	renderer.render = () => camera.updateMatrixWorld();
	startPitch(); kit.stop();
	kit.step(game.pitch.windupAt + 1000 * RELEASE + .01);
	kit.finish();
	const start = performance.now(), pitch = game.pitch;
	await new Promise(done => setTimeout(done, 1200));
	const held = game.phase === 'review' && game.pitch === pitch && !document.getElementById('feedback').hidden;
	while (game.pitch === pitch && performance.now() - start < 3000) await new Promise(requestAnimationFrame);
	const elapsed = performance.now() - start;
	return { held, elapsed, started: game.pitch !== pitch, tagsGone: document.getElementById('review-tags').hidden };
}

export async function derbyRows({ evaluate, open, pitch, row, shot, changeSize, click }) {
	const call = pageCaller(evaluate);
	// A fresh page with the man at the plate that the tap `name` of TAPS was picked for: the page's own, but for the foul.
	const openFor = async name => { await open(); if (name === 'foul') await call(seatSlugger, FOUL_MAN_TIMING); };
	// That page at pitch 10, the pitch played (to its contact, with `stop`) and what it gave.
	const tenth = async (name, stop) => { await openFor(name); await evaluate('proof.game.pitchNumber=' + MISSES_FIRST); return pitch(TAPS[name], stop); };

	// The logo can show the menu before the browser has finished the step back.
	const battingPractice = async () => {
		await click('#to-menu');
		for (const selector of ['#main-modes [data-group=swing]', '#swing-modes [data-mode=live]']) {
			await call(async sign => {
				const until = performance.now() + 5000;
				while (history.state?.mode || !document.querySelector(sign)?.getClientRects().length) {
					if (performance.now() >= until) throw Error('No visible sign: ' + sign);
					await new Promise(requestAnimationFrame);
				}
			}, selector);
			await click(selector);
		}
	};
	const chooseControls = async value => {
		await click('#open-settings');
		await call(chooseSetting, 'batting-controls', value);
		await click('#settings-done');
	};
	const forced = ({ approach }, label) => approach.visible && approach.disabled && approach.closed && approach.label === label;
	// The page as the owner gets it has Standard hitting. It also aims his taps, so the address asks for taps he aims himself.
	const openWith = hitting => open('&aim=tap', { asOwner: hitting === 'standard' });
	for (const [hitting, { onTap, aimUpIn, holdLaunch }] of Object.entries(HITTINGS)) {
		await openWith(hitting);
		const tapped = await call(derbyControl, null, swingAim, judgedBy);
		row(`${hitting} hitting: Tap swings on press at Power with the approach locked on ${onTap}`, tapped.pressed && !tapped.released && tapped.type === 'power'
			&& tapped.judge === hitting && Math.abs(tapped.ms) < .001 && Math.abs(tapped.aimUpIn - aimUpIn) < 1e-6 && forced(tapped, onTap), tapped);
		row(`${hitting} hitting: the Derby result shows tap distance and timing and clears on the next pitch`,
			tapped.flightHidden && tapped.reviewHidden && /^Tap \d+\.\d in$/.test(tapped.tagText) && tapped.timing === '0 ms' && tapped.cleared, tapped);
		await chooseControls('hold');
		for (const [held, swing] of [[90, 'contact'], [240, 'normal'], [610, 'power']]) {
			const seen = await call(derbyControl, held, swingAim, judgedBy);
			row(`${hitting} hitting: after ${held} ms the release swings at ${swing} and auto-aims for Fly ball`, !seen.pressed && seen.released
				&& seen.type === swing && seen.judge === hitting && Math.abs(seen.ms) < .001 && forced(seen, 'Fly ball') && seen.draws === 2
				&& Math.abs(seen.aimUpIn - aimUpIn) < 1e-6 && (holdLaunch === undefined || Math.abs(seen.launch - holdLaunch) < 1e-3), seen);
			row(`${hitting} hitting: the ${held} ms hold gives a Derby result with auto-aim distance and timing`,
				Math.round(seen.heldMs) === held && seen.flightHidden && seen.reviewHidden && /^Auto aim \d+\.\d in$/.test(seen.tagText)
				&& seen.timing === '0 ms' && seen.cleared, seen);
		}
		await chooseControls('tap');
	}
	await openWith('standard');
	const gone = await pitch(HOMER_TAPS.standard);
	row('standard hitting: a homer scores its feet and costs no out', gone.homer && /^Gone! \d{3} feet/.test(gone.text)
		&& gone.feet > 300 && gone.homers === 1 && gone.outs === 0, gone);
	await open();
	const next = await call(automaticPitch);
	row('the next Derby pitch starts about 1.5 seconds after the result', next.held && next.started
		&& next.tagsGone && next.elapsed >= 1400 && next.elapsed < 2600, next);

	// D1: every pitch is the four-seam, inside the groove around the zone's middle, thrown softly, and at the plate as soon as Swing Away's fastball.
	await open();
	const thrown = await call(groove, 200), fastballMs = await evaluate('proof.fastballMs');
	const worst = Math.max(...thrown.map(t => t.off)), speeds = thrown.map(t => t.mph);
	row('D1 200 of 200 pitches are four-seams within ' + GROOVE_IN + ' in of the middle, ' + TOSS_MPH.join('-') + ' mph',
		thrown.length === 200 && thrown.every(t => t.kind === 'four-seam' && t.off <= GROOVE_IN + FLOWN_OFF_IN && t.mph > TOSS_MPH[0] && t.mph < TOSS_MPH[1]),
		{ kinds: [...new Set(thrown.map(t => t.kind))], worstIn: +worst.toFixed(4), mph: [Math.min(...speeds), Math.max(...speeds)].map(m => +m.toFixed(1)) });
	const flight = thrown.reduce((sum, t) => sum + t.ms, 0) / thrown.length;
	row('D1 they reach the plate within ' + FLIGHT_OFF_MS + ' ms of Swing Away\'s fastball', Math.abs(flight - fastballMs) < FLIGHT_OFF_MS, { flight, fastballMs });
	await open();
	await pitch(null);
	const reads = await evaluate('[document.getElementById("pitch-tag").textContent,proof.game.pitch.speed]');
	row('D1 the speed on the screen is the one he sees', Math.abs(parseFloat(reads[0].split(' ').at(-1)) - 94.2) < 6 && reads[1] < TOSS_MPH[1], reads);

	// D2: a homer gets the low shot; a caught fly ball gets the plain follow, looking at the grass under the ball.
	await tenth('homer', 0);
	const homer = await call(watchFlight);
	const lowShot = homer.frames.filter(f => f.s >= .3 && f.s <= 1.1);
	row('D2 a homer: the follow is low and the camera under ' + LOW_CAMERA_M + ' m', homer.scoring === 'home_run' && lowShot.length > 20 && lowShot.every(f => f.low && f.height < LOW_CAMERA_M),
		{ scoring: homer.scoring, frames: lowShot.length, high: Math.max(...lowShot.map(f => f.height)) });
	await tenth('caught', 0);
	const fly = await call(watchFlight);
	const lost = Math.max(...fly.frames.map(f => f.angle));
	row('D2 a caught fly ball (over ' + FLY_APEX_M + ' m): never low, the camera points at the grass under it',
		fly.ruling === 'caught' && fly.apex > FLY_APEX_M && fly.frames.length > 60 && fly.frames.every(f => !f.low) && lost < AIM_RAD,
		{ ruling: fly.ruling, apex: +fly.apex.toFixed(1), frames: fly.frames.length, lowFrames: fly.frames.filter(f => f.low).length, worstRad: lost });

	// D3: a grounder, a foul and a caught fly end when the sim says the ball is down or held, not .35 s later.
	for (const [name, ruling] of [['ground', 'fielded'], ['foul', 'foul'], ['caught', 'caught']]) {
		await tenth(name);
		const touch = await evaluate('(' + touchGap + ')()');
		row('D3 a ' + name + ' ball: the play ends within 1/30 s of the sim\'s first touch', touch.ruling === ruling && touch.gap !== null && Math.abs(touch.gap) < TOUCH_STEP_S, touch);
	}

	// D4: the card that ends a round covers a bare field, whichever way the last out came.
	for (const [w, h] of CARD_SIZES) {
		await changeSize(w, h, 2);
		for (const ending of Object.keys(ENDINGS)) {
			if (w < 400 && ending !== 'foul' && ending !== 'caught') continue;
			await openFor(ending);
			for (let i = 0; i < MISSES_FIRST; i++) await pitch(TAPS.miss);
			const last = await pitch(TAPS[ending]);
			const size = w + 'x' + h + ' ' + ending;
			row('D4 ' + size + ': nine misses, then the ending the row means', last.outs === 10 && ENDINGS[ending].test(last.text), [last.outs, last.text]);
			const up = await evaluate('(' + reading + ')()');
			row('D4 ' + size + ': the card is up over a bare field',
				up.card && up.overlay === 0 && !up.zone && !up.ball && !up.pitchTag && !up.tapTag && !up.pill && !up.result && !up.strip && up.button === 'Play again', up);
			if (ending === 'foul' || ending === 'caught') await shot('derby-' + w + 'x' + h + '-end-' + ending);
			if (w < 400 || ending !== 'miss') continue;
			// The derby's round is over and its card is up; batting practice from the menu still draws its review (the card's reading asks the mode).
			await battingPractice();
			await pitch(null);   // a pitch let go, to its review
			const live = await evaluate('(' + reading + ')()');
			row('D4 Batting practice after a finished round draws its review', live.mode === 'live' && live.overlay > 0 && live.zone && live.pitchTag && !live.tapTag && live.result, live);
		}
	}
	// Play again deals a new round. The field and tag return after one pitch let go.
	await changeSize(412, 807, 2);
	await open();
	for (let i = 0; i <= MISSES_FIRST; i++) await pitch(TAPS.miss);
	await evaluate('action.click()');
	await pitch(null);
	const fresh = await evaluate('(' + reading + ')()');
	row('D4 Play again brings back the zone, pitch tag and overlay', fresh.zone && fresh.pitchTag && !fresh.tapTag && fresh.overlay > 0 && !fresh.card && fresh.button === 'Next pitch', fresh);

	// D5: a timing offset reads the same in both modes. The actual collisions depend on the pitches.
	for (const level of ['mlb', 'youth']) {
		const seen = {};
		for (const name of ['derby', 'live']) {
			await open();
			if (name === 'live') await battingPractice();
			seen[name] = [];
			for (const ms of TAPS_OFF_MS) seen[name].push(await call(tapOff, name, level, ms));
		}
		const says = name => seen[name].map(t => t.says).join(' | ');
		row('D5 ' + level + ': the same real tap offset reads the same in Derby and Swing Away', says('derby') === says('live') &&
			/early/.test(says('live')) && /late/.test(says('live')) && seen.derby[0].missed && seen.live[0].missed,
			{ derby: says('derby'), live: says('live'), arrivals: ['derby', 'live'].map(name => Math.round(seen[name][0].arrival)) });
	}
}

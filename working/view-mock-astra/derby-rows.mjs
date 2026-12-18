// The derby's browser rows for the four fixes of bb-1652 (D1 to D4) and the pitch's speed (bb-1665: D1, D5), called by derbySpec in shoot.mjs:
// D1 every pitch down the middle, D2 the climbing camera for homers only, D3 an out ends at its first touch, D4 the round's
// card covers a bare field, D5 a tap as early or late counts as it does in Swing Away. Kept out of shoot.mjs, which already does several jobs.
//
// Every row plays pitch number 10 of a fresh page (`?seed=shots`), so each tap below gives the same ball every run. The taps are
// {dx, dy, ms}: inches off where the pitch crosses (dy negative is under the ball) and milliseconds off its arrival.
const TAPS = {
	homer: { dx: 0, dy: -2, ms: 0 },
	caught: { dx: 0, dy: -3, ms: 0 },   // a fly ball that goes up 40 m and is caught
	foul: { dx: 0, dy: 1, ms: -40 },
	ground: { dx: 0, dy: 2, ms: 0 },
	miss: { dx: 0, dy: 14, ms: 0 }
};
const MISSES_FIRST = 9;   // a round has ten outs: the tenth ends it
// What the round's last result must say for each ending, so a changed pitch or tap cannot quietly test another ending.
const ENDINGS = {
	miss: /^Out, swung through it/, foul: /^Out, foul ball/, ground: /^Out, ground ball/, caught: /^Out, fly ball, \d+ feet/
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
	return { overlay: drawn, zone: proof.zone.visible, ball: proof.baseball.visible, legend: seen('legend'), aim: seen('aim-readout'),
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
	return { arrival, says: document.getElementById('timing-error').textContent, missed: game.swing?.contact.timing_miss };
}

function derbyControl(held) {
	const { game, screen, derbyMode } = proof;
	proof.startPitch(); kit.stop();
	const p = game.pitch;
	kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
	const at = screen(p.crossing), time = p.releaseAt + p.stretch * (p.flightMs - proof.CONTACT_POSE_MS);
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
	const firstLabel = label.hidden ? '' : label.textContent;
	kit.finish(); derbyMode.cancel();
	const reviewLabel = !label.hidden && label.textContent;
	const seen = { pressed: !!onPress, released: !!swing && swing !== onPress, ms: swing?.timingMs,
		type: swing?.choice, launch: swing?.contact.launch_deg, hit: swing?.contact.contact, draws: draws.length,
		firstLabel, reviewLabel, pickersHidden: ['tap-swing-picker', 'auto-hit-picker'].every(id => document.getElementById(id).hidden) };
	proof.startPitch(); kit.stop();
	seen.cleared = label.hidden && label.textContent === '';
	kit.step(game.pitch.windupAt + 1000 * proof.RELEASE + .01);
	kit.finish(); derbyMode.cancel();
	return seen;
}

export async function derbyRows({ evaluate, open, pitch, row, shot, changeSize, click }) {
	const call = (fn, ...args) => evaluate('(' + fn + ')(' + args.map(a => JSON.stringify(a)).join(',') + ')');
	// A fresh page at pitch 10, the pitch played (to its contact, with `stop`) and what it gave.
	const tenth = async (tap, stop) => { await open(); await evaluate('proof.game.pitchNumber=' + MISSES_FIRST); return pitch(tap, stop); };

	await open();
	const tapped = await call(derbyControl, null);
	row('Tap swings on press at Power with no pickers', tapped.pressed && !tapped.released && tapped.type === 'power'
		&& Math.abs(tapped.ms) < .001 && tapped.pickersHidden, tapped);
	row('the Power tap label stays through the derby result and clears on the next pitch',
		tapped.firstLabel === 'Power' && tapped.reviewLabel === 'Power' && tapped.cleared, tapped);
	const chooseControls = async value => {
		await click('#open-settings');
		await evaluate(`(s=>{s.value='${value}';s.dispatchEvent(new Event('change',{bubbles:true}))})(document.getElementById('batting-controls'))`);
		await click('#settings-done');
	};
	await chooseControls('hold');
	for (const [held, type, label] of [[90, 'contact', 'Contact'], [240, 'normal', 'Normal'], [610, 'power', 'Power']]) {
		const seen = await call(derbyControl, held);
		const want = `${label} · ${held} ms`;
		row(`Hold and release swings on release at ${label} and auto-aims for Fly ball`, !seen.pressed && seen.released
			&& seen.type === type && Math.abs(seen.ms) < .001 && seen.pickersHidden && seen.draws === 2
			&& seen.hit && Math.abs(seen.launch - 28) < 2, seen);
		row(`the ${label} hold label has the held ms and clears on the next derby pitch`,
			seen.firstLabel === want && seen.reviewLabel === want && seen.cleared, seen);
	}
	await chooseControls('tap');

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
	const reads = await evaluate('[document.getElementById("pitch-info").textContent,proof.game.pitch.speed]');
	row('D1 the speed on the screen is the one he sees', Math.abs(parseFloat(reads[0].split(', ')[1]) - 94.2) < 6 && reads[1] < TOSS_MPH[1], reads);

	// D2: a homer gets the low shot; a caught fly ball gets the plain follow, looking at the grass under the ball.
	await tenth(TAPS.homer, 0);
	const homer = await call(watchFlight);
	const lowShot = homer.frames.filter(f => f.s >= .3 && f.s <= 1.1);
	row('D2 a homer: the follow is low and the camera under ' + LOW_CAMERA_M + ' m', homer.scoring === 'home_run' && lowShot.length > 20 && lowShot.every(f => f.low && f.height < LOW_CAMERA_M),
		{ scoring: homer.scoring, frames: lowShot.length, high: Math.max(...lowShot.map(f => f.height)) });
	await tenth(TAPS.caught, 0);
	const fly = await call(watchFlight);
	const lost = Math.max(...fly.frames.map(f => f.angle));
	row('D2 a caught fly ball (over ' + FLY_APEX_M + ' m): never low, the camera points at the grass under it',
		fly.ruling === 'caught' && fly.apex > FLY_APEX_M && fly.frames.length > 60 && fly.frames.every(f => !f.low) && lost < AIM_RAD,
		{ ruling: fly.ruling, apex: +fly.apex.toFixed(1), frames: fly.frames.length, lowFrames: fly.frames.filter(f => f.low).length, worstRad: lost });

	// D3: a grounder, a foul and a caught fly end when the sim says the ball is down or held, not .35 s later.
	for (const [name, ruling] of [['ground', 'fielded'], ['foul', 'foul'], ['caught', 'caught']]) {
		await tenth(TAPS[name]);
		const touch = await evaluate('(' + touchGap + ')()');
		row('D3 a ' + name + ' ball: the play ends within 1/30 s of the sim\'s first touch', touch.ruling === ruling && touch.gap !== null && Math.abs(touch.gap) < TOUCH_STEP_S, touch);
	}

	// D4: the card that ends a round covers a bare field, whichever way the last out came.
	for (const [w, h] of CARD_SIZES) {
		await changeSize(w, h, 2);
		for (const ending of Object.keys(ENDINGS)) {
			if (w < 400 && ending !== 'foul' && ending !== 'caught') continue;
			await open();
			for (let i = 0; i < MISSES_FIRST; i++) await pitch(TAPS.miss);
			const last = await pitch(TAPS[ending]);
			const size = w + 'x' + h + ' ' + ending;
			row('D4 ' + size + ': nine misses, then the ending the row means', last.outs === 10 && ENDINGS[ending].test(last.text), [last.outs, last.text]);
			const up = await evaluate('(' + reading + ')()');
			row('D4 ' + size + ': the card is up over a bare field',
				up.card && up.overlay === 0 && !up.zone && !up.ball && !up.legend && !up.aim && up.pill && up.result && up.strip && up.button === 'Play again', up);
			if (ending === 'foul' || ending === 'caught') await shot('derby-' + w + 'x' + h + '-end-' + ending);
			if (w < 400 || ending !== 'miss') continue;
			// The derby's round is over and its card is up; Exhibition from the menu still draws its review (the card's reading asks the mode).
			await click('#to-menu'); await click('[data-group=swing]'); await click('#swing-modes [data-mode=live]');
			await pitch(null);   // a pitch let go, to its review
			const live = await evaluate('(' + reading + ')()');
			row('D4 Exhibition after a finished round draws its review', live.mode === 'live' && live.overlay > 0 && live.zone && live.legend, live);		}
	}
	// Play again deals a new round: the field is drawn on, the zone and the legend are back after one pitch let go.
	await changeSize(412, 807, 2);
	await open();
	for (let i = 0; i <= MISSES_FIRST; i++) await pitch(TAPS.miss);
	await evaluate('action.click()');
	await pitch(null);
	const fresh = await evaluate('(' + reading + ')()');
	row('D4 Play again: the zone, the legend and the overlay are back', fresh.zone && fresh.legend && fresh.overlay > 0 && !fresh.card && fresh.button === 'Next pitch', fresh);

	// D5: the same real miss is told, and judged, the same in the derby and in Swing Away, at the fastest level and the slowest.
	for (const level of ['mlb', 'youth']) {
		const seen = {};
		for (const name of ['derby', 'live']) {
			await open();
			if (name === 'live') { await click('#to-menu'); await click('[data-group=swing]'); await click('#swing-modes [data-mode=live]'); }
			seen[name] = [];
			for (const ms of TAPS_OFF_MS) seen[name].push(await call(tapOff, name, level, ms));
		}
		const says = name => seen[name].map(t => t.says + (t.missed ? ', missed' : '')).join(' | ');
		row('D5 ' + level + ': a tap as many real ms off reads and counts the same in the derby and in Swing Away', says('derby') === says('live') && /early/.test(says('live')) && /late/.test(says('live')) && /missed/.test(says('live')),
			{ derby: says('derby'), live: says('live'), arrivals: ['derby', 'live'].map(name => Math.round(seen[name][0].arrival)) });
	}
}

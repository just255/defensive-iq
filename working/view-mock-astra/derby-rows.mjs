// The derby's browser rows for the four fixes of bb-1652 (D1 to D4), called by derbySpec in shoot.mjs:
// D1 every pitch down the middle, D2 the climbing camera for homers only, D3 an out ends at its first touch, D4 the round's
// card covers a bare field. Kept out of shoot.mjs, which already does several jobs.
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
		seen.push({ kind: p.type.kind, mph: p.speed, off: Math.hypot(p.crossing.x, p.crossing.y - mid) / .0254 });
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

export async function derbyRows({ evaluate, open, pitch, row, shot, changeSize, click }) {
	const call = (fn, ...args) => evaluate('(' + fn + ')(' + args.map(a => JSON.stringify(a)).join(',') + ')');
	// A fresh page at pitch 10, the pitch played (to its contact, with `stop`) and what it gave.
	const tenth = async (tap, stop) => { await open(); await evaluate('proof.game.pitchNumber=' + MISSES_FIRST); return pitch(tap, stop); };

	// D1: every pitch is the four-seam, inside the groove around the zone's middle, thrown softly.
	await open();
	const thrown = await call(groove, 200);
	const worst = Math.max(...thrown.map(t => t.off)), speeds = thrown.map(t => t.mph);
	row('D1 200 of 200 pitches are four-seams within ' + GROOVE_IN + ' in of the middle, 60-75 mph',
		thrown.length === 200 && thrown.every(t => t.kind === 'four-seam' && t.off <= GROOVE_IN + FLOWN_OFF_IN && t.mph > 60 && t.mph < 75),
		{ kinds: [...new Set(thrown.map(t => t.kind))], worstIn: +worst.toFixed(4), mph: [Math.min(...speeds), Math.max(...speeds)].map(m => +m.toFixed(1)) });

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
}

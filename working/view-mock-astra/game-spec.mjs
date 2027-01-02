// Every mode played the way the owner plays it: the real lineup, the real pitchers, real taps, for whole innings.
// `node shoot.mjs game`. The other specs pin one hitter and a practice arm to measure things; this one sets the arm only in the staff exercise,
// so a pitch kind, a hitter or a result that breaks the page stops it. New features get a happy path here or in their
// own spec (the table in NOTES-tests.md).
import { DERBY_HOMER_TAP, NEW_PICKS, autoAimCountsBeside, chooseSetting, judgedBy, swingAim } from './derby-rows.mjs';
import { driver } from './plays-from-above-drive.mjs';
import { pageCaller } from './page-call.mjs';
import { IN } from './stand-in-page.mjs';
import { autoAimAt } from './swing-by-hand.mjs';

// What Swing Away does under each hitting (a value of the settings sheet's select). `hitOnTap`: a tap picks a hit type beside the
// swing. `aimUpIn`: how far over the ball each hit type sends the bat, in; Standard keeps the aim and gives a hold its launch, degrees.
const HITTINGS = {
  standard: { hitOnTap: false, aimUpIn: { ground: 0, line: 0, fly: 0 }, launch: { ground: 0, line: 17, fly: 28 } },
  new: { hitOnTap: true, aimUpIn: Object.fromEntries(Object.entries(NEW_PICKS).map(([hit, { aimUpIn }]) => [hit, aimUpIn])) }
};

// Exhibition on the kit's clock: `pitches` pitches from one pitcher, tapped well, badly or not at all. Returns what was
// thrown, what came of it and the first thing that was wrong.
function playExhibition({ id, pitches, random }) {
  const { game, screen, order, derbyMode, savedStats } = proof, bad = [], results = {}, kinds = {}, lineup = {};
  let x = random;
  const u = () => (x = (x * 16807) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  addEventListener('error', e => bad.push('page error: ' + (e.error?.stack ?? e.message)));
  proof.renderer.render = () => proof.camera.updateMatrixWorld();
  order.pinned = null;
  proof.newGame();
  if (proof.mound.arm !== proof.PRACTICE_ARM) bad.push('practice did not start with its own arm');
  proof.putOnMound(proof.Staff.arm(proof.Staff.PITCHERS.find(man => man.id === id)));
  proof.nextAtBat(true);
  const lines = () => JSON.stringify(Lineup.PLAYERS.map(man => [savedStats.line(man.id), savedStats.today(man.id)]));
  const before = lines();
  const at = () => `${game.balls}-${game.strikes}, ${game.outs} out, ${game.pitch?.type.kind}, ${game.result?.text ?? 'no result'}`;
  const want = (ok, what) => { if (!ok) bad.push(what + ' (' + at() + ')'); };
  for (let n = 0; n < pitches && !bad.length; n++) {
    try {
      const up = order.up, ended = game.result?.terminal, runs = game.tally.runs;
      action.click(); kit.stop();
      if (ended) {
        want(game.phase === 'ready' && game.balls + game.strikes === 0, 'a new at-bat starts at 0-0');
        want(order.up === (up + 1) % 9, 'the next man bats');
        action.click(); kit.stop();
      }
      want(game.phase === 'windup', 'the button starts a pitch');
      const p = game.pitch;
      kinds[p.type.kind] = (kinds[p.type.kind] ?? 0) + 1;
      lineup[order.up] = 1;
      kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
      want(game.phase === 'flight', 'he lets it go');
      if (u() < .7) {
        const aim = p.crossing.clone(), loose = u() < .3 ? 5 : 1;
        aim.x += g() * loose * .0254; aim.y += (g() * loose - 1) * .0254;
        const pos = screen(aim), reach = proof.inTouchArea(aim);
        kit.tap(pos.x, pos.y, p.releaseAt + p.stretch * (p.flightMs + Math.min(p.bestMs + g() * 14 * loose, proof.LATE_TAP_MS - 1) - proof.CONTACT_POSE_MS));
        want(!!game.swing === reach, reach ? 'a tap near the ball swings' : 'a tap out of reach does nothing');
      }
      const play = game.play;
      if (play) {
        const length = play.t_end - play.t_contact;
        for (let t = 0; t < length; t += .1) kit.step(kit.playStamp(p, play.t_contact, t));
        kit.step(kit.playStamp(p, play.t_contact, length) + 1);
      } else kit.step(p.releaseAt + p.stretch * (p.flightMs + 200) + 1);
      want(game.phase === 'review' && !!game.result?.text, 'the pitch ends with a result');
      want(result.textContent === game.result.text, 'the result is on the screen');
      want(game.balls <= 4 && game.strikes <= 3 && game.outs <= 3, 'a legal count');
      want(game.result.terminal || (game.balls < 4 && game.strikes < 3), 'four balls or three strikes end the at-bat');
      const on = game.bases.filter(slot => slot >= 0);
      want(new Set(on).size === on.length, 'one man on each base');
      want([...document.querySelectorAll('.bases .on')].length === on.length, 'the diamond lights the men on base');
      want(document.getElementById('count').textContent === game.balls + '–' + game.strikes, 'the count is on the board');
      want(game.tally.runs - runs === game.scored.length && document.getElementById('runs').textContent === String(game.tally.runs), 'the runs are on the board');
      if (game.result.terminal) {
        const what = game.play?.scoring === 'home_run' ? 'homer' : /^Strikeout/.test(game.result.text) ? 'strikeout' : /^Walk/i.test(game.result.text) ? 'walk' : game.play?.hit ? 'hit' : 'out';
        results[what] = (results[what] ?? 0) + 1;
      }
    } catch (e) { bad.push('threw ' + (e.stack ?? e) + ' (' + at() + ')'); }
  }
  const { tally } = game;
  if (lines() !== before) bad.push('practice changed the saved lines');
  for (const type of proof.mound.arm.types) if (!kinds[type.kind]) bad.push('never threw his ' + type.kind);
  if (Object.keys(lineup).length !== 9) bad.push('only ' + Object.keys(lineup).length + ' hitters batted');
  return { bad, kinds, results, tally: { ...tally } };
}

// The next pitch, down the middle, on the kit's clock: in the windup, or with `thrown`, just let go.
export function middlePitch(thrown, x = 0, y = 0) {
  if (proof.game.result?.terminal && document.body.dataset.game === 'live') proof.nextAtBat();
  proof.startPitch(); kit.stop();
  const p = Object.assign(proof.game.pitch, { x, y, inZone: true });
  if (thrown) kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
}

// The last swing's selected speed, aim and timing. Standard gives a bat speed only to a swing that touches the ball.
export function swingSeen() {
  const { swing, phase } = proof.game;
  const label = document.getElementById('swing-type');
  const target = swing?.contact.geometry?.targetMph ?? swing?.contact.bat_mph ?? null;
  const speedOffset = target === null ? null : target - proof.TL.Swing.average_mph(proof.BATTER);
  return { phase, swung: !!swing, choice: swing?.choice, heldMs: swing?.heldMs, speedOffset, aimIn: swing?.aimIn, ms: swing?.timingMs,
    label: label.hidden ? '' : label.textContent, launch: swing?.contact.launch_deg, hit: swing?.contact.contact };
}

// A press held `held` ms, released on time. A moved finger starts and ends well away from the strike zone. `aimOf` is swingAim.
// Gives where the page aimed (`miss`) and where the bat was sent (`aim`), both in off the ball.
function heldSwing(aimOf, held, moved = false, zeroMiss = false) {
  const { game: { pitch: p }, screen } = proof, at = screen(p.crossing);
  const time = p.releaseAt + p.stretch * (p.flightMs + p.bestMs - proof.CONTACT_POSE_MS);
  const realTL = TL, draws = [];
  kit.finger('pointerdown', ...(moved ? [8, 12] : [at.x, at.y]), time - held);
  const onPress = !!proof.game.swing;
  kit.finger('pointermove', at.x, at.y, time - 1);
  if (zeroMiss) globalThis.TL = { ...realTL, PlayCount: { ...realTL.PlayCount, Rng: uniform => ({
    ...realTL.PlayCount.Rng(uniform), randfn(mean, sigma) {
    draws.push([mean, sigma]);
    if (draws.length === 2) globalThis.TL = realTL;
    return 0;
  } }) } };
  try {
    kit.finger('pointerup', ...(moved ? [field.clientWidth - 8, 12] : [at.x, at.y]), time);
  } finally {
    globalThis.TL = realTL;
  }
  const swing = proof.game.swing, off = (at, axis) => (at?.[axis] - p.crossing[axis]) / .0254;
  const aim = aimOf(swing), miss = swing?.point;
  return { onPress, draws, missXIn: off(miss, 'x'), missYIn: off(miss, 'y'), aimXIn: off(aim, 'x'), aimYIn: off(aim, 'y') };
}

// Page side: what New's page aim at the pitch in the air is drawn from, and how much of a miss of his own the man at the plate counts.
function pageAimDrawnFrom() {
  const { game, BATTER, TL } = proof;
  return { seed: new URLSearchParams(location.search).get('seed'), number: game.pitch.number, contact: BATTER.contact, tap: TL.HitOval.aim_share(BATTER) };
}

// Where New's page aim has to be for a swing at its best moment, and where that sends the bat, worked out apart from the page:
// [missXIn, missYIn, aimXIn, aimYIn], as heldSwing gives them. The bat goes to what counts of the miss, and `aimUpIn` over it.
function pageAimOff({ seed, number, contact, tap }, swing, aimUpIn) {
  const onTheBall = { crossing: { x: 0, y: 0, z: 0 }, number };
  const { x, y } = autoAimAt({ game: { pitch: onTheBall }, batter: { contact }, look: () => seed }, swing, 0), miss = [x / IN, y / IN];
  const [countedX, countedY] = miss.map(off => off * autoAimCountsBeside(tap));
  return [...miss, countedX, countedY + aimUpIn];
}

function tappedSwing() {
  const { game, screen } = proof, p = game.pitch;
  const point = p.crossing.clone(); point.x += 2 * .0254; point.y -= .0254;
  const at = screen(point), time = p.releaseAt + p.stretch * (p.flightMs + p.bestMs - proof.CONTACT_POSE_MS);
  kit.finger('pointerdown', at.x, at.y, time);
  const swing = game.swing;
  kit.finger('pointerup', at.x - 30, at.y - 30, time + 60);
  return { pressed: !!swing, sameSwing: swing === game.swing, aimError: swing?.point.distanceTo(point),
    locked: document.getElementById('approach-pill').disabled };
}

function aimSpread() {
  const { autoAim, seededRandom, THREE } = proof, crossing = new THREE.Vector3(.1, .8, 0);
  const n = 10000, rows = [];
  for (const contact of [20, 80]) for (const [type, share] of Object.entries({ contact: .75, normal: 1, power: 1.35 })) {
    const random = TL.PlayCount.Rng(seededRandom('aim spread ' + contact + ' ' + type));
    const sums = [0, 0], squares = [0, 0];
    for (let i = 0; i < n; i++) {
      const p = autoAim(crossing, { contact }, Hold.SWINGS[type].share, random);
      for (const [j, axis] of ['x', 'y'].entries()) {
        const miss = (p[axis] - crossing[axis]) / .0254;
        sums[j] += miss;
        squares[j] += miss * miss;
      }
    }
    const mean = sums.map(sum => sum / n), sd = squares.map((sum, i) => Math.sqrt(sum / n - mean[i] ** 2));
    rows.push({ contact, type, mean, sd, want: (4.5 - 2 * contact / 99) * share });
  }
  const draws = [];
  const point = autoAim(crossing, { contact: 50 }, Hold.SWINGS.power.share, { randfn(mean, sd) {
    draws.push([mean, sd]);
    return draws.length === 1 ? .01 : -.02;
  } });
  return { rows, draws, dx: point.x - crossing.x, dy: point.y - crossing.y };
}

// A press on the zone's middle `from` ms after the pitch's own `start` ("windupAt" or "releaseAt"), let go at `to`, with a frame
// at each of `frames`. Returns how strongly the bottom of the ring is drawn in each frame, 0 to 255.
function watchedPress(start, from, to, frames) {
  const { game: { pitch: p }, screen, ZONE, THREE } = proof, at = screen(new THREE.Vector3(0, (ZONE.bottom + ZONE.top) / 2, 0));
  const canvas = document.getElementById('overlay'), px = canvas.width / canvas.getBoundingClientRect().width, RADIUS = 75, seen = [];
  kit.finger('pointerdown', at.x, at.y, p[start] + from);
  let held = true;
  for (const ms of frames) {
    if (held && ms >= to) { kit.finger('pointerup', at.x, at.y, p[start] + to); held = false; }
    kit.step(p[start] + ms);
    seen.push(canvas.getContext('2d').getImageData(Math.round(at.x * px), Math.round((at.y + RADIUS) * px), 1, 1).data[3]);
  }
  return seen;
}

// How many pixels over the field are the flash or the sparks of a ball catching fire, at the frame on the screen.
function sparksSeen() {
  const canvas = document.getElementById('overlay'), px = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let n = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 40 && px[i] > 200 && px[i + 1] > 60 && px[i + 1] < 235 && px[i + 2] < 150) n++;
  return n;
}

// Draws the overlay with only the fire's glows that `keep` wants by number, and returns how many there were. The page sums them with
// 'lighter' on a canvas of their own, the oldest first, so the last one is the glow on the ball.
function fireGlows(keep = () => true) {
  const { renderer, camera, render } = proof, drawScene = renderer.render, overlay = document.getElementById('overlay');
  const brush = CanvasRenderingContext2D.prototype, { fill } = brush;
  let n = 0;
  renderer.render = () => camera.updateMatrixWorld();
  brush.fill = function (...args) {
    if (this.canvas !== overlay && this.globalCompositeOperation === 'lighter' && !keep(n++)) return;
    fill.apply(this, args);
  };
  try { render(); } finally {
    brush.fill = fill;
    renderer.render = drawScene;
  }
  return n;
}

// Compare the flame in the glove, or the glow on the flying ball, with that effect removed. The older glows of the tail are counted
// (`glows`) and left out of the rest. `front` is how many pixels the leading edge of the ball's disc has on its way across the screen,
// `onFront` how many of them the fire changes, and `behind` the farthest change in ball widths. `glows` is fireGlows.
function fireDrawn(glows) {
  const { scene, camera, renderer, baseball, screen, game, pitchAt, fromTL, RELEASE, THREE } = proof, { phase, pitch, play } = game;
  const flame = scene.getObjectByName('fire'), canvas = document.getElementById('overlay'), dpr = renderer.getPixelRatio();
  const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const flameTake = shown => {
    flame.visible = shown;
    renderer.render(scene, camera);
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  };
  const glowTake = keep => { glows(keep); return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; };
  // The camera's shake runs on the page's clock: hold it, so that nothing but the fire differs between two takes.
  const clock = performance.now, now = performance.now(), changed = [];
  const compare = (on, off, width, place) => {
    const ink = (px, i, c) => px[i + c] * px[i + 3] / 255;
    for (let i = 0; i < on.length; i += 4) {
      if ([0, 1, 2].reduce((sum, c) => sum + Math.abs(ink(on, i, c) - ink(off, i, c)), 0) >= 24) changed.push(place(i / 4 % width, Math.floor(i / 4 / width)));
    }
  };
  let tail;
  performance.now = () => now;
  try {
    tail = glows();
    if (flame.visible) compare(flameTake(true), flameTake(false), w, (x, y) => [(x + .5) / dpr, (h - y - .5) / dpr]);
    flame.visible = phase === 'windup' && changed.length > 0;
    if (tail) compare(glowTake(i => i === tail - 1), glowTake(() => false), canvas.width, (x, y) => [(x + .5) / dpr, (y + .5) / dpr]);
    glows();
  } finally {
    performance.now = clock;
  }
  if (!changed.length) return { pixels: 0, glows: tail, front: 0, onFront: 0, behind: 0 };
  const ball = screen(baseball.position), side = screen(baseball.position.clone().addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), .0366));
  const r = side.x - ball.x, seen = Math.max(r + 1.2, phase === 'play' ? 5 : 3);
  const away = ([x, y]) => Math.hypot(x - ball.x, y - ball.y);
  let front = 0, onFront = 0;
  if (phase !== 'windup') {
    const next = screen(phase === 'play' ? fromTL(play.sample(play.now + .001).ball) : pitchAt(pitch, 1000 * (pitch.clock - RELEASE) + 1));
    const dx = next.x - ball.x, dy = next.y - ball.y, run = Math.hypot(dx, dy);
    const leads = at => away(at) < r && (at[0] - ball.x) * dx + (at[1] - ball.y) * dy > .72 * r * run;
    for (let y = Math.floor((ball.y - r) * dpr); y <= (ball.y + r) * dpr; y++) {
      for (let x = Math.floor((ball.x - r) * dpr); x <= (ball.x + r) * dpr; x++) if (leads([(x + .5) / dpr, (y + .5) / dpr])) front++;
    }
    onFront = changed.filter(leads).length;
  }
  return { pixels: changed.length, glows: tail, front, onFront, behind: +((Math.max(...changed.map(away)) - seen) / (2 * seen)).toFixed(2) };
}

// The homer just tapped (derbyHomer(0)), played from contact to its end: the flash and sparks at contact, the fire on the ball 2 s
// later (the sparks are out by then), the most sparks on any frame, and on how many frames, all told and from the wall on, the
// ball burned. `seen` is sparksSeen, `drawn` is fireDrawn and `glows` is fireGlows.
function fireThrough(seen, drawn, glows) {
  const { game, TL, COUNT_PARK } = proof, { pitch, play } = game, fire = { contact: 0, flight: 0, most: 0, burned: 0, wallFrames: 0 };
  proof.renderer.render = () => proof.camera.updateMatrixWorld();
  for (let i = 0; i / 30 < play.t_end - play.t_contact; i++) {
    kit.step(kit.playStamp(pitch, play.t_contact, i / 30));
    const n = seen(), { ball } = play.sample(play.now);
    if (i === 0) fire.contact = n;
    if (i === 60) fire.flight = drawn(glows).pixels;
    if (glows()) fire.burned++;
    fire.most = Math.max(fire.most, n);
    if (TL.Field.ground_distance(ball) < TL.Launch.wall_at(TL.Field.bearing_of(ball), COUNT_PARK)) continue;
    fire.wallFrames++;
  }
  return fire;
}

// One derby pitch with the homer fixture, stopped `stop` seconds after contact (past the end if omitted).
// Returns null when the ball stayed in the park.
function derbyHomer(tap, stop) {
  const { game, screen } = proof;
  proof.startPitch(); kit.stop();
  const p = game.pitch;
  kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
  const aim = p.crossing.clone(); aim.x += tap.dx * .0254; aim.y += tap.dy * .0254;
  const pos = screen(aim);
  kit.tap(pos.x, pos.y, p.releaseAt + p.stretch * (p.flightMs + p.bestMs + tap.ms - proof.CONTACT_POSE_MS));
  const { play } = game, length = play ? play.t_end - play.t_contact : 0, homer = play?.scoring === 'home_run';
  let low = Infinity;
  const frame = t => { kit.step(kit.playStamp(p, play.t_contact, t)); low = Math.min(low, proof.camera.position.y); };
  if (homer) for (let t = 0; t < Math.min(stop ?? length, length); t += 1 / 30) frame(t);
  if (homer && stop !== undefined) return { low };
  kit.step((play ? kit.playStamp(p, play.t_contact, length) : p.releaseAt + p.stretch * (p.flightMs + 200)) + 1);
  proof.derbyMode.cancel();
  return homer ? { low } : null;
}

// The next derby pitch, swung at 14 in over the ball: an out.
function derbyMiss() {
  const { game, screen } = proof;
  proof.startPitch(); kit.stop();
  const p = game.pitch;
  kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
  const aim = p.crossing.clone(); aim.y += 14 * .0254;
  const pos = screen(aim), box = field.getBoundingClientRect();
  const e = new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', button: 0, clientX: box.left + pos.x, clientY: box.top + pos.y });
  Object.defineProperty(e, 'timeStamp', { value: p.releaseAt + p.stretch * (p.flightMs + p.bestMs - proof.CONTACT_POSE_MS) });
  field.dispatchEvent(e);
  kit.step(p.releaseAt + p.stretch * (p.flightMs + 200) + 1);
  proof.derbyMode.cancel();
}

// The next derby pitch, stopped at `share` of its way to the plate.
function pitchOnItsWay(share) {
  proof.startPitch(); kit.stop();
  const p = proof.game.pitch;
  kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
  kit.step(p.releaseAt + p.stretch * p.flightMs * share);
}

// The fire in the wind-up of the next derby pitch, `t` seconds into it: the pixels it changes, and how many it would with nothing in
// front of it. `drawn` is fireDrawn and `glows` is fireGlows.
function fireInWindup(t, drawn, glows) {
  proof.startPitch(); kit.stop();
  kit.step(proof.game.pitch.windupAt + 1000 * t);
  const { material } = proof.scene.getObjectByName('fire'), shown = drawn(glows).pixels;
  material.depthTest = false;
  const whole = drawn(glows).pixels;
  material.depthTest = true;
  return { shown, whole };
}

// How the ball looks in the frame on the screen: the puffs of smoke behind it, the puffs that are not, and how strongly its
// stitches glow (the one mesh on the ball).
function ballLook() {
  const { game, scene, camera, baseball, THREE } = proof, [glow] = baseball.children, smoke = scene.getObjectByName('smoke');
  const far = at => at.applyMatrix4(camera.matrixWorldInverse).length(), ball = far(baseball.position.clone()), puffs = { behind: 0, before: 0 };
  if (smoke.visible) for (let i = 0; i < smoke.geometry.drawRange.count; i++) puffs[far(new THREE.Vector3().fromBufferAttribute(smoke.geometry.attributes.position, i)) >= ball ? 'behind' : 'before']++;
  return { phase: game.phase, ...puffs, glow: glow.visible ? +glow.material.opacity.toFixed(3) : 0 };
}

// Page side. One solo homer, three other hits, a walk and six fielded outs. Extra innings here are scoreless.
function playedGame(length) {
  const date = proof.daily.today(), version = proof.dailyVersion, empty = [-1, -1, -1];
  let game = SwingDay.start(date, length, version, 'new', 'tap');
  function turn(scoring, degrees, feet, mph, fielder = '') {
    const walk = scoring === 'walk', strikeout = scoring === 'strikeout', homer = scoring === 'home_run';
    const hit = !walk && !strikeout && scoring !== 'out', ground = feet < 150, scored = homer ? [game.up] : [];
    const outs = game.outs + Number(!hit && !walk), tally = { ...game.tally };
    let bases = [...game.bases];
    if (outs === 3 || homer) bases = empty;
    else if (ground) bases = [-1, bases[0], bases[1]];
    else if (walk || hit) bases[scoring === 'double' ? 1 : 0] = game.up;
    if (walk) tally.walks++;
    else tally.atBats++;
    if (strikeout) tally.strikeouts++;
    if (hit) tally.hits++;
    if (homer) { tally.homers++; tally.runs++; }
    tally.outs += outs - game.outs;
    const ball = feet && proof.TL.Field.ground_point(degrees, feet * proof.FT);
    const play = { scoring, fielder, hit, ball_type: ground ? 'ground_ball' : hit && !homer ? 'line_drive' : 'fly_ball',
      out_how: hit ? '' : ground ? 'thrown out at first' : 'caught', runner_out: '', sample: () => ({ ball }) };
    const row = { kind: 'four-seam', stage: 'first', region: 'in', swung: !!ball, worth: 0 };
    const settled = { ...game, result: { terminal: true, walk, strikeout }, row, tally, bases, outs, feet: homer ? feet : 0 };
    settled.atBat = SwingAtBats.record(game, settled, { play, scored, line: { h: 3, ab: 12, hr: 1, rbi: 2 }, mph: 92,
      timing: ball ? 'on time' : null, contact: { exit_mph: mph }, withBattedFlight: () => ball,
      fieldOfBearing: () => fielder === 'CF' ? 'center' : degrees < 0 ? 'left' : 'right' });
    game = SwingDay.next(game, settled, version);
  }
  turn('strikeout');
  turn('single', -22, 210, 94, 'LF');
  turn('out', 14, 295, 99, 'CF');
  turn('out', -30, 118, 84, 'SS');
  turn('home_run', -17, 412, 106);
  turn('strikeout');
  turn('single', 28, 190, 88, 'RF');
  turn('out', 18, 105, 76, '2B');
  turn('out', -6, 330, 98, 'CF');
  turn('strikeout');
  turn('double', 36, 285, 102, 'RF');
  turn('walk');
  turn('out', -36, 125, 86, '3B');
  turn('out', 5, 280, 90, 'CF');
  for (let i = 3; i < length; i++) for (let j = 0; j < 3; j++) turn('strikeout');
  localStorage.setItem(SwingSave.KEY, JSON.stringify({ schema: 1, games: { [date]: { [length]: game } } }));
  return SwingAtBats.dots(proof.daily.games[date][length]).length;
}

// The built page with the kit's clock, without its substitute batter and arm.
export async function swingDailySpec({ testPage, go, refresh, evaluate, call, until, untilCity, changeSize, shot, keepAtLoad, kit, parkStands, publish }) {
  const only = process.argv.find(arg => arg.startsWith('--only='))?.slice(7).split(',');
  const wants = name => !only || only.includes(name);
  const check = (ok, name) => { if (!ok) throw Error('SWING FAIL ' + name); };
  const run = pageCaller(evaluate), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const phone = [411, 741, 2], today = '2027-01-01', tomorrow = '2027-01-02';
  const main = '#main-modes', picker = '#swing-picker', preview = '#swing-preview', end = '#swing-end';
  const swing = '[data-group=swing]', start = '#swing-preview [data-do=start]', done = '#swing-end [data-do=done]';
  const choice = n => `#swing-picker [data-length="${n}"] button`;
  const visible = selector => run(s => !!document.querySelector(s)?.getClientRects().length, selector);
  const wait = selector => until(() => visible(selector), 'Missing ' + selector);
  async function tap(selector) {
    await until(() => run(s => {
      const button = document.querySelector(s);
      if (!button?.getClientRects().length || (button.closest('.menu') && history.state?.mode)) return false;
      button.scrollIntoView({ block: 'nearest' });
      const r = button.getBoundingClientRect();
      if (button.disabled || button.closest('[inert]') || !button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) return false;
      button.click();
      return true;
    }, selector), 'visible control ' + selector);
  }
  async function back(selector) {
    await evaluate('history.back()');
    await wait(selector);
  }
  const park = () => until(() => run(parkStands), 'Daily park did not open');
  async function reload() {
    await refresh();
    await evaluate(kit);
    await park();
  }
  const date = day => keepAtLoad('day', `window.dayOfPlay='${day}'; window.Date=class extends Date {
    constructor(...args){super(...(args.length ? args : [window.dayOfPlay+'T12:00:00']))}
  }`);
  async function fresh() {
    await date(today);
    await call('Page.navigate', { url: 'about:blank' });
    await keepAtLoad('daily', `if(location.protocol==='http:'){localStorage.clear();localStorage.setItem('count-park','small');localStorage.setItem('count.aim','tap')}`);
    await go(testPage, { daily: true });
    await keepAtLoad('daily');
    if (await visible('#splash')) await tap('#splash [data-do=play]');
    await park();
    await wait(main);
  }
  const book = () => evaluate('JSON.parse(localStorage.getItem(SwingSave.KEY)).games');
  async function play(n) {
    await tap(choice(n));
    await tap(start);
    await wait('#swing-score');
  }
  function almostOver(length, runs) {
    const data = JSON.parse(localStorage.getItem(SwingSave.KEY)), g = data.games[proof.daily.today()][length];
    delete g.atBats;   // A game from before the list was kept.
    const outs = length * 3 - 1;
    Object.assign(g, { inning: length, outs: 2, balls: 0, strikes: 2, kinds: ['four-seam', 'four-seam'], pitchNumber: outs * 3 + 2, revision: outs * 3 + 2,
      bases: [1, 2, 3], runs, hits: runs });
    g.runsByInning[0] = runs;
    Object.assign(g.tally, { outs, atBats: outs + runs, runs, hits: runs });
    localStorage.setItem(SwingSave.KEY, JSON.stringify(data));
  }
  function release(middle) {
    proof.beginPitch();
    const p = proof.game.pitch;
    if (middle) Object.assign(p, { x: 0, y: 0, inZone: true });
    kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
    return [p.number, p.type.kind, p.x, p.y, p.speed, p.flightMs, p.crossing];
  }
  async function finish(space) {
    await run(release, true);
    await evaluate('kit.finish()');
    check(await evaluate('proof.game.phase==="review" && action.textContent.includes("See results") && document.getElementById("swing-end").hidden'), 'last out stays in review');
    if (space) await evaluate('document.body.dispatchEvent(new KeyboardEvent("keydown",{code:"Space",bubbles:true}))');
    else await tap('#action');
    await wait(done);
    check(await evaluate('proof.startPitch();proof.game.phase==="review" && action.disabled'), 'no pitch behind result');
  }
  // A private build change must keep the version marked by Play across later reloads.
  await keepAtLoad('seen');
  await changeSize(...phone);
  if (wants('T2')) {
    await fresh();
    check(await evaluate('[...document.querySelectorAll("#main-modes .mode")].map(b=>b.dataset.group||b.dataset.mode).join()==="swing,count,derby"'), 'T2 sign order');
    await tap(swing);
    await tap('#swing-practice [data-mode=live]');
    check(await evaluate('proof.mound.arm===proof.PRACTICE_ARM && !proof.game.counted'), 'T2 practice');
    await tap('#to-menu');
    await until(() => evaluate('history.state?.group==="swing"'), 'Back to picker');
    await wait(picker);
    await tap('#swing-practice [data-back]');
    await tap('[data-mode=derby]');
    await wait('#hitter-sheet[open]');
    await back(main);
    await tap('[data-group=count]');
    await wait('#count-modes [data-mode=slow]');
    await go(testPage + '?mode=live', { daily: true, asOwner: true });
    await run(release, true);
    await evaluate('kit.finish()');
    check(await evaluate('proof.mound.arm===proof.PRACTICE_ARM && !proof.game.counted && !localStorage.getItem(SwingSave.KEY)'), 'T2 old live link');
    console.log('T2 PASS  Three visible signs, picker, batting practice, direct Derby, Back, Work the Count and old live link');
  }
  async function picture(selector, name) {
    await evaluate('Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))');
    const size = await evaluate('innerWidth+"x"+innerHeight');
    check(await run(s => {
      const box = document.querySelector(s);
      return box.scrollWidth <= box.clientWidth + 1 && (box.id !== 'swing-end' || box.scrollHeight <= box.clientHeight) && !/rank|board|place today|of 12/i.test(box.innerText)
        && [...box.querySelectorAll('button')].filter(b => b.getClientRects().length).every(b => {
          const target = b.closest('.played') || b;
          return target.offsetHeight >= 44 && target.offsetWidth >= 44 && b.scrollWidth <= b.clientWidth + 1;
        });
    }, selector), `T7 ${size} ${name} fit, targets and exclusions`);
    await shot(`swing-${size}-${name}`);
  }
  if (wants('T7')) for (const [w, h] of [phone, [640, 360], [360, 640]]) {
    await changeSize(w, h, 2, true);
    await fresh();
    await picture(main, 'main');
    await tap(swing);
    const five = await evaluate('SwingPlan.LENGTHS.find(n=>proof.Staff.PITCHERS.find(m=>m.id===SwingPlan.assignment(proof.daily.today(),n).pitcherId).pitches.length===5)');
    await tap(choice(five));
    check(await run(n => {
      const arm = proof.Staff.arm(proof.Staff.PITCHERS.find(m => m.id === SwingPlan.assignment(proof.daily.today(), n).pitcherId));
      const list = document.querySelectorAll('#swing-preview li');
      return document.querySelector('#swing-preview .name h2').textContent === arm.man.name && list.length === 5 && arm.types.every((t, i) =>
        list[i].textContent === t.name + Math.round(t.speedRatio * arm.fastball) + ' mph' && list[i].style.getPropertyValue('--pitch') === t.color);
    }, five), 'T7 five pitches in order');
    await picture(preview, 'preview');
    await tap('#swing-preview [data-do=back]');
    await wait(picker);
    check(await evaluate('localStorage.getItem(SwingSave.KEY)===null'), 'T7 Back stays Ready');
    await play(9);
    check(await evaluate('document.getElementById("scoreboard").getAttribute("aria-label").includes("0 runs, 1st inning of 9")'), 'T7 live count');
    await shot(`swing-${w}x${h}-game`);
    await run(almostOver, 9, 1);
    await reload();
    await finish(w === 411);
    check(await evaluate('document.querySelectorAll("#swing-end td").length===11 && document.querySelectorAll("#swing-end td.hit").length===1 && document.querySelector("#swing-won h2").textContent==="1 run" && document.querySelector("#swing-result .totals b").textContent==="1 of 28" && !document.querySelector("#swing-won .key")'), 'T7 nine innings, Total and hits without a list');
    await picture(end, 'final');
    await tap(done);
    await wait(picker);
    await play(6);
    await back(picker);
    check(await evaluate('["New games tomorrow","Ready","Under way","Full game ›"].every(t=>document.getElementById("swing-picker").textContent.includes(t))'), 'T7 all picker states');
    await picture('#swing-modes', 'picker');
    console.log('T7 PASS  ' + w + 'x' + h + ' menu, five pitches, Back, scoreboard, nine innings, Done and picker');
  }
  if (wants('played')) {
    await changeSize(...phone);
    await fresh();
    async function withCity(selector, name) {
      await untilCity(() => evaluate('!!proof.parkCity.reach'), 'Swing Away city did not stand');
      if (selector === end) check(await visible('#swing-park canvas') && await visible('#swing-won .key'), 'park and key');
      await picture(selector, name);
    }
    async function seed(n) {
      check(await run(playedGame, n) === 10, 'ten balls in play');
      await tap(swing);
      await wait(choice(n));
    }
    async function openCard() {
      check(await run(() => {
        const card = document.querySelector('#swing-picker .played');
        card.scrollIntoView({ block: 'nearest' });
        const r = card.getBoundingClientRect(), middle = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (!middle?.closest('[data-do=result]')) return false;
        middle.click();
        return true;
      }), 'center of the played card opens the full game');
      await wait(done);
    }
    await seed(3);
    // A waiting pitch holds the city builder until the dark picture is taken.
    await evaluate('localStorage.setItem("count-park","big"); proof.game.toCome={canCome:false}; proof.parkScene.want("big")');
    await openCard();
    check(await evaluate('proof.parkCity.isMaking && !proof.parkCity.reach') && !await visible('#swing-park canvas') && await visible('#swing-won h2'), 'runs before city');
    await picture(end, 'waiting');
    await evaluate('proof.game.toCome=null');
    await withCity(end, 'full');
    await changeSize(741, 411);
    await withCity(end, 'full');
    await tap(done);
    await wait(choice(3));
    await withCity('#swing-modes', 'played');
    await changeSize(...phone);
    await withCity('#swing-modes', 'played');
    await back(main);
    await changeSize(360, 640);
    await seed(9);
    await withCity('#swing-modes', 'played');
    await openCard();
    await reload();
    await wait(done);
    await withCity(end, 'full');
    await back(choice(9));
    check(!await visible(end) && await visible(picker), 'Back to the picker');
    console.log('T7 PASS  played picker and full game, dark ground, city, turn, Done, reload and Back');
  }
  await changeSize(...phone);
  if (wants('replay')) {
    const watch = '#swing-result [data-do=watch]', controls = '#swing-controls [data-do=', pause = controls + 'pause]';
    const clock = driver({ call, evaluate });
    await clock.clocked(true);
    // shoot counts console errors. Keep warnings too, through the reload in the middle of a play.
    await keepAtLoad('warnings', `if(location.protocol==='http:'){
      const warn = console.warn;
      // This one is said by a Chrome that draws on the processor, not by the game.
      console.warn = (...args) => { if (!args.join(' ').includes('KHR_parallel_shader_compile')) sessionStorage.replayWarnings = (sessionStorage.replayWarnings || '') + args.join(' '); warn(...args); };
    }`);
    await fresh();
    await tap(swing);
    await tap(choice(3));
    await back(picker);
    await play(3);
    // Take three strikes per batter through the real releases, reviews and inning changes.
    for (let i = 0; i < 26; i++) {
      await run(release, true);
      await evaluate('kit.finish()');
      if (i % 3 === 2) await tap('#action');
    }
    await finish(false);
    const finished = (await book())[today][3];
    check(finished.status === 'finished' && finished.atBats.length === 9, 'three complete innings');
    await tap(watch);
    await tap(pause);
    check(await run(() => {
      clock.pass(15000);
      return document.querySelector('#swing-controls .at-bat').textContent.endsWith('1 of 9')
        && document.querySelector('#swing-controls [data-do=pause]').textContent === 'Play';
    }), 'pause at the first pitch');
    await back(watch);
    await back(choice(3));
    await tap(choice(3));
    await tap(watch);
    await evaluate('clock.pass(3700)');
    await reload();
    await wait(watch);
    await back(choice(3));
    await tap(choice(3));
    await tap(watch);
    for (let i = 0; i < 9; i++) check(await run(n => clock.until(() =>
      document.querySelector('#swing-controls .at-bat')?.textContent.endsWith((n + 1) + ' of 9')
      && document.querySelector('#swing-won title')?.textContent.startsWith('Strikeout')), i), 'strikeout ' + (i + 1));
    await evaluate('clock.pass(10000)');
    await wait(watch);
    check(same((await book())[today][3], finished), 'replay leaves the book alone');
    await tap(done);
    await until(() => evaluate('history.state?.group==="swing"'), 'Done to the picker');
    await back(main);

    await run(playedGame, 3);
    await evaluate('proof.parkScene.want("big")');
    await tap(swing);
    await tap(choice(3));
    await tap(watch);
    await untilCity(() => evaluate('!!proof.parkCity.reach'), 'Swing Away city did not stand');
    await wait('#swing-park canvas');
    for (let i = 0; i < 4; i++) await tap(controls + 'next]');
    // Hold each moment while the phone turns. The resize observer repaints the same ball and men.
    for (const moment of ['before', 'flight', 'after']) {
      if (moment === 'flight') await evaluate('clock.pass(5400)');
      if (moment === 'after') check(await evaluate('clock.until(()=>document.querySelector("#swing-won title")?.textContent.startsWith("Home run!"))'), 'home run');
      check(await run(when => {
        const head = document.querySelector('#swing-won title')?.textContent, card = document.getElementById('swing-other').innerText;
        if (!document.querySelector('#swing-controls .at-bat').textContent.includes('5 of ')) return false;
        if (when === 'after') return head?.includes('First run of the game') && card.includes('412 ft') && card.includes('106 mph');
        return !head && (when === 'before' ? card.includes('4-seam') : !card);
      }, moment), 'homer ' + moment);
      for (const size of [phone, [360, 640], [741, 411]]) {
        await changeSize(...size);
        await picture(end, 'replay-' + moment);
      }
    }
    await tap(controls + 'leave]');
    await wait(watch);
    await back(choice(3));
    await until(() => evaluate('history.state?.group==="swing"'), 'Back to the picker');
    await back(main);
    const warnings = await evaluate('sessionStorage.replayWarnings');
    check(!warnings, 'unexpected warning ' + warnings);
    await keepAtLoad('warnings');
    await clock.stop();
    await changeSize(...phone);
    console.log('P1 PASS  Three innings, replay to the end, pause, Back, reload, Done and three moments at three sizes');
  }
  if (wants('T4')) {
    await fresh();
    const oldKeys = () => evaluate('[proof.savedStats.line(Lineup.PLAYERS.at(-1).id),...["count.aim","count-park","count-last-pitcher"].map(k=>localStorage.getItem(k))]');
    await evaluate('proof.savedStats.add(Lineup.PLAYERS.at(-1).id,{ab:2,h:1});localStorage.setItem("count-last-pitcher",proof.Staff.PITCHERS[0].id)');
    const old = await oldKeys();
    await reload();
    await tap(swing);
    await tap(choice(3));
    await run(day => { window.dayOfPlay = day; }, tomorrow);
    await tap(start);
    await wait(picker);
    check(await evaluate('!history.state?.date && !localStorage.getItem(SwingSave.KEY)'), 'T4 Start rechecks date');
    await run(day => { window.dayOfPlay = day; }, today);
    await reload();
    await play(3);
    const first = await book();
    await tap('#open-settings');
    await reload();
    check(await visible('#settings-sheet[open]') && same(await book(), first), 'T4 settings reload');
    await back('#action');
    await until(() => evaluate('!document.getElementById("settings-sheet").open'), 'Settings stayed open');
    await run(release, true);
    await evaluate('kit.finish();proof.nextAtBat(true);proof.showReadyCards()');
    await tap('#batter-card');
    await reload();
    await until(() => evaluate('!history.state.card && proof.game.counted'), 'T4 card reload');
    await back(picker);
    await play(6);
    await run(almostOver, 6, 2);
    await reload();
    const two = await book(), original = two[today][3];
    check(original.pitchNumber === 1 && two[today][6].runs === 2, 'T4 two lengths');
    await back(picker);
    await tap('#swing-practice [data-back]');
    await wait(main);
    const next = await evaluate('proof.build+1');
    publish(next);
    await evaluate('document.dispatchEvent(new Event("visibilitychange"))');
    await tap('#update');
    await until(() => evaluate(`document.body?.dataset.loaded==="true" && window.proof?.build===${next}`), 'Update did not arrive');
    if (await visible('#splash')) await tap('#splash [data-do=play]');
    await park();
    await evaluate(kit);
    await tap(swing);
    check(same(await book(), two) && await evaluate('document.querySelectorAll("#swing-picker [data-do=resume]").length===2'), 'T4 resumed records survive a build change');
    await tap(choice(3));
    check(same(await evaluate('proof.daily.record'), original), 'T4 resumed record, including start version');
    // A second document of this origin resumes the very same record and gets one pitch ahead.
    await evaluate('var other=document.createElement("iframe");other.src=location.pathname;document.body.append(other)');
    await until(() => evaluate('!!other.contentWindow.proof?.parkScene.shown'), 'Second sitting did not load');
    await run(day => {
      const p = other.contentWindow.proof;
      p.daily.resume(day, 3);
      p.newGame();
      p.nextAtBat(true);
      p.beginPitch();
      p.animatePitch(p.game.pitch.windupAt + p.RELEASE * 1000 + .01);
      other.remove();
    }, today);
    const newer = await book();
    await run(release, true);
    await wait(picker);
    check(newer[today][3].pitchNumber === 2 && same(newer, await book()), 'T4 stale release returns to newer picker');
    await tap(choice(3));
    await run(almostOver, 3, 1);
    await reload();
    await run(day => { window.dayOfPlay = day; }, tomorrow);
    await tap('#open-settings');
    await wait('#settings-sheet[open]');
    await evaluate('history.back()');
    await until(() => evaluate('!document.getElementById("settings-sheet").open'), 'Midnight settings stayed open');
    await finish(false);
    const finished = (await book())[today][3];
    check(finished.status === 'finished' && finished.startVersion === original.startVersion && finished.endVersion === await evaluate('proof.dailyVersion'), 'T4 active game crosses midnight');
    await reload();
    await wait(done);
    await tap(done);
    await wait(picker);
    await tap(choice(3));
    await wait(done);
    check(same((await book())[today][3], finished), 'T4 read-only reopen');
    await tap(done);
    await wait(picker);
    await tap(choice(6));
    await date(tomorrow);
    await reload();
    await wait(done);
    const after = await book(), closed = after[today][6];
    check(closed.status === 'closed' && closed.runs === 2 && same(closed.runsByInning, two[today][6].runsByInning)
      && await evaluate('document.getElementById("swing-won").textContent.includes("Closed · 6 innings · 6th inning")'), 'T4 reload closes with earned runs');
    await tap(done);
    await wait(picker);
    await reload();
    check(!await visible(end) && await evaluate('document.querySelectorAll("#swing-picker [data-do=preview]").length===3')
      && same(await book(), after) && same(old, await oldKeys()), 'T4 closed once, three fresh games and unrelated keys');
    console.log('T4 PASS  Two games, settings, card, update, stale tab, midnight, read-only results and old saves');
    publish();
  }

  if (wants('T6')) {
    await fresh();
    await tap(swing);
    await play(3);
    const fields = g => [g.pitchNumber, g.up, g.balls, g.strikes, g.outs, g.bases, g.kinds, g.tally, g.memory, g.inning];
    const actual = () => run(pick => pick({ ...proof.game, up: proof.order.up, memory: proof.battingMemory, inning: proof.daily.inning }), fields);
    await run(release, false);
    const take = (await book())[today][3];
    check(take.pitchNumber === 1 && !take.memory[0].swung && await evaluate('proof.game.phase==="flight"'), 'T6 take at release');
    await reload();
    check(same(await actual(), fields(take)), 'T6 release reload');
    await run(almostOver, 3, 0);
    await reload();
    await run(release, true);
    check((await book())[today][3].status === 'finished', 'T6 take projects the last out');
    const swung = await run(() => {
      const { simulatePlay, game, screen, CONTACT_POSE_MS } = proof, p = game.pitch, pos = screen(p.crossing);
      proof.playFixture = (...args) => ({ ...simulatePlay(...args), ruling: 'home_run', scoring: 'home_run', runs: 4,
        scored: [3, 2, 1, 0], bases_after: [-1, -1, -1], hit: true, bases: 4, outs: 0 });
      kit.tap(pos.x, pos.y, p.releaseAt + p.stretch * (p.flightMs + p.bestMs - CONTACT_POSE_MS));
      const s = game.swing, round = (n, by) => Math.round(n * by) / by;
      return [p.number, round(s.tapMs, 100), ...[s.point.x, s.point.y, s.aim.x, s.aim.y].map(n => round(n, 10000)), 2 + 8 * (1 + 3)];
    });
    check(await evaluate('proof.game.phase==="flight"'), 'T6 reload before review');
    const ahead = (await book())[today][3];
    await reload();
    const saved = (await book())[today][3];
    check(same(saved, ahead) && saved.status === 'underway' && saved.runs === 4 && saved.homers === 1 && saved.up === 1
      && saved.memory.at(-1).swung && same(saved.swings, [swung]) && same(await actual(), fields(saved)), 'T6 post-reload outcome and swing history');
    const pitch = await run(release, false);
    await run(g => localStorage.setItem(SwingSave.KEY, JSON.stringify({ schema: 1, games: { [g.date]: { [g.length]: g } } })), saved);
    await reload();
    check(same(await run(release, false), pitch), 'T6 same next pitch');
    console.log('T6 PASS  Projected take and scoring replacement, full swing, tally, memory, order and next pitch');
  }

  if (wants('T8')) for (const problem of ['access', 'read', 'write', 'damage']) {
    await fresh();
    const original = problem === 'damage' ? '{broken' : JSON.stringify({ schema: 1, games: {} });
    await run(value => localStorage.setItem(SwingSave.KEY, value), original);
    function block(which) {
      const store = localStorage, { getItem, setItem } = Storage.prototype;
      window.savedText = key => getItem.call(store, key);
      window.retry = () => {
        Object.defineProperty(window, 'localStorage', { configurable: true, value: store });
        Object.assign(Storage.prototype, { getItem, setItem });
      };
      const fail = () => { throw new DOMException('Blocked', 'QuotaExceededError'); };
      if (which === 'access') Object.defineProperty(window, 'localStorage', { configurable: true, get: fail });
      if (which === 'read') Storage.prototype.getItem = function(key) { return key === 'count-swing-daily' ? fail() : getItem.call(this, key); };
      if (which === 'write') Storage.prototype.setItem = function(key, value) { return key === 'count-swing-daily' ? fail() : setItem.call(this, key, value); };
    }
    const warned = () => run(() => {
      const notice = document.getElementById('swing-notice');
      return !!notice.getClientRects().length && notice.getAttribute('role') === 'status'
        && document.body.innerText.split("Your game couldn't be saved. Keep this page open and try again.").length === 2;
    });
    await keepAtLoad('trouble', `(${block})('${problem}')`);
    await reload();
    await tap(swing);
    await tap(choice(3));
    if (problem !== 'damage') await tap(start);
    check(await warned(), 'T8 visible warning ' + problem);
    check(await visible(start) && await evaluate('!proof.game.counted') && await evaluate('savedText(SwingSave.KEY)') === original, 'T8 no false start or lost text');
    await reload();
    if (problem !== 'damage') await tap(start);
    else {
      await tap('#swing-preview [data-do=back]');
      await wait(picker);
      await tap(choice(3));
    }
    check(await warned() && await evaluate('savedText(SwingSave.KEY)') === original && await evaluate('savedText("count.aim")==="tap"'), 'T8 visible warning after reload ' + problem);
    await keepAtLoad('trouble');
    await evaluate('retry()');
    await tap(start);
    check(await visible('#swing-score') && !await visible('#swing-notice') && (await book())[today][3].pitchNumber === 0, 'T8 retry clears notice ' + problem);
    if (problem === 'damage') check(await evaluate('localStorage.getItem("count-swing-daily-old")') === original, 'T8 intact backup');
    if (problem === 'write') {
      await run(block, problem);
      await run(release, true);
      await evaluate('kit.finish()');
      check(await warned() && (await book())[today][3].pitchNumber === 0, 'T8 running write waits in memory');
      await evaluate('retry()');
      await run(release, true);
      check(!await warned() && (await book())[today][3].pitchNumber === 2, 'T8 next write recovers');
    }
    console.log('T8 PASS  ' + problem + ', single warning, preserved text, reload and retry');
  }
  await keepAtLoad('day');
}

export async function gameSpec({ page, testPage, go, evaluate, changeSize, sleep, shot, phone }) {
  const failed = [], row = (name, ok, seen) => {
    console.log('GAME ' + (ok ? 'PASS ' : 'FAIL ') + name + (seen === undefined ? '' : ' | ' + JSON.stringify(seen)));
    if (!ok) failed.push(name);
  };
  const click = async selector => { await evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()'); await sleep(120); };
  const run = pageCaller(evaluate);
  // The page as the owner gets it has Standard hitting. It also aims his taps, so the address asks for taps he aims himself.
  const goWith = (hitting, address) => go(address + '&aim=tap', { asOwner: hitting === 'standard' });
  await changeSize(...phone);

  // ---- Exhibition, against each pitcher and at each level ----
  const games = [['holloway', 'mlb'], ['brannigan', 'mlb'], ['mercer', 'mlb'], ['dufresne', 'mlb'], ['serrano', 'mlb'],
    ['brannigan', 'youth'], ['mercer', '13u'], ['serrano', 'hs']];
  for (const hitting of Object.keys(HITTINGS)) {
    const all = {};
    for (const [i, [id, level]] of games.entries()) {
      // The hitters' lines are read as the page loads, so the last game's are cleared before it.
      await go(page); await evaluate('localStorage.clear()');
      await goWith(hitting, testPage + `?mode=live&level=${level}&seed=game-${id}-${level}`);
      const r = await run(playExhibition, { id, pitches: 170, random: 101 + i });
      row(`${hitting} hitting: 170 pitches of Exhibition against ${id}, ${level}`, !r.bad.length, r.bad.length ? r.bad.slice(0, 3) : { kinds: r.kinds, results: r.results, tally: r.tally });
      for (const [what, n] of Object.entries(r.results)) all[what] = (all[what] ?? 0) + n;
    }
    row(`${hitting} hitting: strikeouts, walks, hits, homers and outs all happened`, ['strikeout', 'walk', 'hit', 'homer', 'out'].every(what => all[what] > 0), all);
  }

  // ---- Tap, Hold and release, and the pitch feedback ----
  const controlsPage = testPage + '?mode=live&level=mlb&seed=hold';
  const setting = () => evaluate('document.getElementById("batting-controls").value');
  const approach = () => evaluate(`document.getElementById('approach-label').textContent`);
  // `choice` is the hit, the swing or both, as the menu offers them.
  const pick = async choice => {
    await click('#approach-pill');
    await click('#approach-grid ' + Object.entries(choice).map(([group, value]) => `[data-${group}=${value}]`).join(''));
  };
  const chooseControls = async value => {
    await run(chooseSetting, 'batting-controls', value);
    await click('#settings-done');
  };
  const finish = () => evaluate('kit.finish()');
  const speedIs = (a, b) => a !== null && Math.abs(a - b) < 1e-9;
  // What the Approach menu offers, and whether it is on one row.
  const offered = async () => {
    await click('#approach-pill');
    const buttons = await evaluate(`[...document.querySelectorAll('#approach-grid button')].map(button => ({
      text: button.textContent, top: button.getBoundingClientRect().top }))`);
    await click('#approach-pill');
    return { names: buttons.map(({ text }) => text).join('|'), oneRow: buttons.every(({ top }) => top === buttons[0].top) };
  };
  await changeSize(412, 807, 1);
  for (const [hitting, { hitOnTap, aimUpIn, launch }] of Object.entries(HITTINGS)) {
    const says = (name, ok, seen) => row(`${hitting} hitting: ${name}`, ok, seen);
    const tapLabel = swing => hitOnTap ? `${swing} · Line drive` : swing, tapPick = swing => hitOnTap ? { hit: 'line', swing } : { swing };
    await evaluate('localStorage.removeItem("count.batting-controls")');
    await goWith(hitting, controlsPage);
    await click('#open-settings');
    says('Controls defaults to Tap in Settings', await setting() === 'tap' && await evaluate('document.getElementById("settings-sheet").open'));
    await shot(`controls-${hitting}-settings`);
    await click('#settings-done');
    says(`Tap starts with ${tapLabel('Normal')} selected`, await approach() === tapLabel('Normal'));
    await shot(`controls-${hitting}-picker-tap`);
    if (!hitOnTap) {
      const swings = await offered();
      says('Tap offers one row of three swings', swings.names === 'Contact|Normal|Power' && swings.oneRow, swings);
    }
    for (const [label, speed] of [['Contact', -1], ['Normal', 1], ['Power', 4]]) {
      await pick(tapPick(label.toLowerCase()));
      says(`picking ${label} closes Approach and names the pick`, await approach() === tapLabel(label)
        && await evaluate('document.getElementById("approach-menu").hidden'));
      await run(middlePitch, true);
      const input = await run(tappedSwing), seen = await run(swingSeen), judge = await run(judgedBy);
      says(`Tap chooses ${label} and swings at the touch on press`, input.pressed && input.sameSwing && input.aimError < 1e-3
        && input.locked && judge === hitting && speedIs(seen.speedOffset, speed) && seen.choice === label.toLowerCase()
        && seen.label === '' && Math.abs(seen.ms) < .001, { ...input, ...seen, judge });
      await finish();
      says(`the pitch result shows the ${label} tap label`, (await run(swingSeen)).label === label);
    }
    await run(middlePitch, true);
    says('the next pitch clears the label and keeps the Power pick', (await run(swingSeen)).label === '' && await approach() === tapLabel('Power'));
    await finish();
    await click('#open-settings');
    await chooseControls('hold');
    says('Hold shows only the hit type from the current approach', await approach() === 'Line drive');
    const firstLoad = await evaluate('performance.timeOrigin');
    await goWith(hitting, controlsPage);
    says('Hold and release survives a reload and shows the default Line drive pick',
      await evaluate('performance.timeOrigin') !== firstLoad && await setting() === 'hold' && await approach() === 'Line drive');
    await shot(`controls-${hitting}-picker-hold`);
    const hits = await offered();
    says('Hold offers one row of three hit types', hits.names === 'Fly ball|Line drive|Ground ball' && hits.oneRow, hits);
    for (const [label, held, speed] of [['Contact', 90, -1], ['Normal', 240, 1], ['Power', 610, 4]]) {
      await run(middlePitch, true);
      // Standard gives a bat speed only to a swing that touches the ball, so its hold is swung with no aim scatter. New's has its scatter, which is worked out here.
      const zeroMiss = hitting === 'standard', want = zeroMiss ? [0, 0, 0, aimUpIn.line] : pageAimOff(await run(pageAimDrawnFrom), label.toLowerCase(), aimUpIn.line);
      const input = await run(heldSwing, swingAim, held, false, zeroMiss), seen = await run(swingSeen), judge = await run(judgedBy);
      const { missXIn, missYIn, aimXIn, aimYIn } = input;
      const sent = [missXIn, missYIn, aimXIn, aimYIn].every((off, i) => Math.abs(off - want[i]) < 1e-6);
      says(`Hold and release chooses ${label} after ${held} ms and swings on release`,
        !input.onPress && judge === hitting && sent && speedIs(seen.speedOffset, speed) && Math.abs(seen.ms) < .001
        && seen.choice === label.toLowerCase() && Math.round(seen.heldMs) === held && seen.label === '', { ...seen, missXIn, missYIn, aimXIn, aimYIn, want, judge });
      await finish();
      says(`the pitch result shows the ${label} hold and its duration`, (await run(swingSeen)).label === `${label} · ${held} ms`);
    }
    for (const [hit, want] of Object.entries(aimUpIn)) {
      await pick({ hit });
      for (const [x, y] of [[0, 0], [-.998, -.998], [.998, .998]]) {
        await run(middlePitch, true, x, y);
        const input = await run(heldSwing, swingAim, 610, true, true), seen = await run(swingSeen);
        says(`${hit} zero-scatter auto-aim offsets the aim by ${want} in${launch ? ` and launches at ${launch[hit]} degrees` : ''} at ${x}, ${y} regardless of the finger`,
          !input.onPress && input.draws.length === 2 && Math.abs(input.aimXIn) < 1e-6 && Math.abs(input.aimYIn - want) < 1e-6
          && Math.abs(seen.ms) < .001 && (!launch || Math.abs(seen.launch - launch[hit]) < 1e-3), { ...input, ...seen });
        await finish();
        if (hit === 'fly' && x === 0) {
          const label = await evaluate(`(()=>{const el=document.getElementById('swing-type'), box=el.getBoundingClientRect();
            const panel = document.getElementById('feedback').getBoundingClientRect();
            return { text: el.textContent, inPanel: park.contains(el) && box.top >= panel.top && box.bottom <= panel.bottom
              && box.left >= panel.left && box.right <= panel.right, lines: box.height / parseFloat(getComputedStyle(el).lineHeight),
              fits: el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth === innerWidth }; })()`);
          says('the Power hold label stays on one line inside the field panel through review', label.text === 'Power · 610 ms'
            && label.inPanel && label.lines < 1.1 && label.fits, label);
          await shot(`controls-${hitting}-label`);
        }
      }
    }
  }
  const spread = await run(aimSpread);
  for (const { contact, type, mean, sd, want } of spread.rows) {
    row(`auto-aim spread for contact ${contact}, ${type} swing`, mean.every(m => Math.abs(m) < .12)
      && sd.every(s => Math.abs(s / want - 1) < .04), { mean, sd, want });
  }
  row('auto-aim draws x then y exactly once and applies the swing share',
    spread.draws.length === 2 && spread.draws.every(([mean]) => mean === 0)
    && Math.abs(spread.dx - .0135) < 1e-10 && Math.abs(spread.dy + .027) < 1e-10, spread.draws);
  await run(middlePitch, true);
  row('the next pitch clears the hold label and keeps the Fly ball pick', (await run(swingSeen)).label === '' && await approach() === 'Fly ball');
  const through = await run(watchedPress, 'releaseAt', 20, 1500, [320, 1000, 1500]), taken = await run(swingSeen);
  row('held through is a take', taken.phase === 'review' && !taken.swung, taken);
  row('the ring is drawn while he holds, and gone once the pitch is past', through[0] > 200 && through[1] === 0 && through[2] === 0, through);
  await run(middlePitch, false);
  const early = await run(watchedPress, 'windupAt', 300, 700, [600, 750, 900]), none = await run(swingSeen);
  row('letting go in the windup is no swing, and the ring fades', none.phase === 'windup' && !none.swung && early[0] > early[1] && early[1] > 0 && early[2] === 0, { ...none, early });
  await evaluate('kit.step(proof.game.pitch.windupAt+1000*proof.RELEASE+.01)');
  await run(heldSwing, swingAim, 300);
  const again = await run(swingSeen);
  row('and he can press again for the same pitch', speedIs(again.speedOffset, 1), again);
  // Finish the stepped pitch and return to Ready to open the batter's card.
  await finish();
  await evaluate('proof.nextAtBat()');

  // ---- What a refresh keeps, and what it does not (bb-1575) ----
  const saved = () => evaluate('(()=>{const man=Lineup.PLAYERS[0];return {stats:proof.savedStats.line(man.id),contact:man.contact}})()');
  await evaluate('proof.savedStats.add(Lineup.PLAYERS[0].id,{ab:2,h:1,r:1})');
  const before = await saved();
  await evaluate('document.getElementById("batter-card").click();document.querySelector("#cards .shot").click();document.querySelector("#cards [data-n=\\"0\\"]").click();(s=>{s.value=3;s.dispatchEvent(new Event("input",{bubbles:true}))})(document.querySelector("#cards [data-rating=contact]"))');
  const moved = await saved();
  await go(testPage + '?mode=live&level=hs');
  const after = await saved();
  row('a refresh keeps the stats and resets the sliders', before.stats.ab > 0 && moved.contact === 3 && after.contact === before.contact && JSON.stringify(after.stats) === JSON.stringify(before.stats), [before, moved.contact, after]);
  await click('#open-settings');
  await chooseControls('tap');
  await changeSize(...phone);

  // ---- The Approach and glass player cards at the approved phone size ----
  await go(controlsPage);
  const hint = () => evaluate('!document.getElementById("feedback").hidden && !document.getElementById("guide").hidden');
  const firstHint = await hint();
  await click('#action');
  await evaluate('kit.stop()');
  const pitchHint = await hint();
  await evaluate('proof.nextAtBat(true)');
  row('the batting hint shows until the first Ready press and stays gone at the next Ready',
    firstHint && !pitchHint && !await hint() && await evaluate('park.dataset.phase') === 'ready');
  const approachLayout = () => evaluate(`(() => {
    const box = id => document.getElementById(id).getBoundingClientRect();
    const camera = box('camera-pill'), pill = box('approach-pill'), parkBox = box('park');
    const strip = document.querySelector('.park .strip').getBoundingClientRect(), menu = document.getElementById('approach-menu');
    return { viewport: [innerWidth, innerHeight], canvas: [field.clientWidth, field.clientHeight],
      parkHeight: parkBox.height, inset: [strip.left - parkBox.left, parkBox.right - strip.right, strip.top - Math.max(camera.bottom, pill.bottom)],
      sameRow: camera.top === pill.top && camera.right < pill.left && pill.right < parkBox.right,
      expanded: !menu.hidden, pressed: [...menu.querySelectorAll('[aria-pressed=true]')].map(button => [button.dataset.swing, button.dataset.hit]),
      count: menu.querySelectorAll('button').length, label: document.getElementById('approach-label').textContent };
  })()`);
  const closedApproach = await approachLayout();
  await shot('approach-390x844-closed');
  await click('#approach-pill');
  const openApproach = await approachLayout();
  await shot('approach-390x844-open');
  row('390 × 844 Approach is on one row with Camera, opens the 3 × 3 grid, and keeps the current pick',
    closedApproach.viewport.join() === '390,844' && closedApproach.sameRow && openApproach.sameRow
    && !closedApproach.expanded && openApproach.expanded && openApproach.count === 9
    && openApproach.label === 'Normal · Line drive' && openApproach.label === closedApproach.label
    && openApproach.pressed.flat().join() === 'normal,line', { closedApproach, openApproach });
  row('the glass player strip sits directly under the pills and the dropdown leaves the field size alone',
    closedApproach.inset.join() === '9,9,8' && Math.abs(closedApproach.parkHeight - 662) < 3
    && closedApproach.canvas.join() === openApproach.canvas.join(), closedApproach);
  await click('#approach-grid [data-hit=ground][data-swing=contact]');
  await run(middlePitch, true);
  const midPitch = await evaluate(`document.getElementById('approach-pill').disabled`);
  await finish();
  row('Approach keeps the pick through the pitch and unlocks in review',
    midPitch && await approach() === 'Contact · Ground ball' && await evaluate('!document.getElementById("approach-pill").disabled'));

  // ---- The controls around the field ----
  await go(page + '?mode=live&level=mlb');
  const open = () => evaluate('!document.getElementById("camera-menu").hidden');
  const shut = await open();
  await click('#camera-pill'); const opened = await open();
  await click('[data-cam="L"]');
  const lookGuide = await run(() => {
    const panel = document.getElementById('feedback'), box = panel.getBoundingClientRect();
    return park.contains(panel) && !panel.hidden && document.getElementById('result').textContent === 'Explore the park'
      && document.getElementById('guide').textContent.includes('Drag to look around')
      && document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === field;
  });
  row('Look uses the field spot for its guide and lets dragging through', lookGuide);
  await click('#camera-pill');
  await click('[data-cam="B"]');
  row('the camera pill opens its list, and a pick closes it and names the view', !shut && opened && !await open() && await evaluate('document.getElementById("field-label").textContent') === 'Catcher wide', [shut, opened]);
  await click('#open-settings');
  await click('#slow');
  row('Slow x4 turns on in Settings', await evaluate('document.querySelector("#settings-sheet[open] #slow").getAttribute("aria-pressed")') === 'true');
  await click('#slow');
  await click('#settings-done');
  await click('#action');
  row('a pitch starts from the wide view', ['windup', 'flight'].includes(await evaluate('park.dataset.phase')));
  await evaluate('(l=>{l.value="youth";l.dispatchEvent(new Event("change"))})(document.getElementById("level"))');
  row('a new level in the middle of a pitch starts the at-bat over', await evaluate('park.dataset.phase') === 'ready' && await evaluate('document.getElementById("count").textContent') === '0–0');

  // ---- The derby's fire, homer camera, record and hitter ----
  const derby = async (extra = '') => {
    await go(testPage + '?level=mlb&mode=derby&seed=derby-game' + extra);
    await evaluate('localStorage.clear();proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)');
  };
  await derby();
  const homer = async stop => { for (let i = 0; i < 12; i++) { const r = await run(derbyHomer, DERBY_HOMER_TAP, stop); if (r) return r; } return null; };
  const regular = await (async () => { await derby(); return evaluate('proof.camera.position.y'); })();
  const low = await homer(1); await evaluate('proof.render()');
  const fireNow = () => evaluate('(' + fireDrawn + ')(' + fireGlows + ')');
  const cold = await fireNow();
  row('the camera drops low as a homer leaves', !!low && low.low < regular - .4 && low.low < .6, { regular, ...low });
  await derby('&streak=5');
  const hot = await homer(1); await evaluate('proof.render()');
  const burning = await fireNow();
  row('a lit ball burns on the screen and a plain one does not', !!hot && burning.pixels > 60 && cold.pixels === 0 && cold.glows === 0, { burning, cold });
  // The first pitch of the round has to be the homer: an out would end the streak the round starts with.
  const firstHomer = async extra => { await derby(extra); return await run(derbyHomer, DERBY_HOMER_TAP, 0) ? evaluate('(' + fireThrough + ')(' + [sparksSeen, fireDrawn, fireGlows].join() + ')') : null; };
  const fifth = await firstHomer('&streak=4');
  row('the fifth homer in a row: fire at contact', !!fifth && fifth.contact > 300, fifth);
  row('the fifth homer in a row: its own ball burns in flight', !!fifth && fifth.flight > 60, fifth);
  // The pitch that can light the ball smokes and its stitches glow (bb-1664); a lit one flies in on fire (bb-1666).
  const look = async () => ({ ...await run(ballLook), fire: await fireNow() });
  const near = async (share = .9) => { await run(pitchOnItsWay, share); return look(); };
  const plain = seen => seen.behind + seen.before === 0 && seen.glow === 0;
  const unlit = seen => seen.fire.pixels === 0 && seen.fire.glows === 0;
  await derby('&streak=4');
  const smoking = await near();
  row('a pitch with four in a row: smoke behind the ball, glowing stitches, no fire', smoking.phase === 'flight' && smoking.behind > 20 && smoking.before === 0 && smoking.glow > .5 && unlit(smoking), smoking);
  await evaluate('document.getElementById("to-menu").click()');
  const left = await run(ballLook);
  row('leaving the derby in the middle of it leaves a plain ball', plain(left), left);
  await derby('&streak=4');
  const hit = await run(derbyHomer, DERBY_HOMER_TAP, .1) && await look();
  row('its homer: the smoke and the glow end at the bat, and the fire begins', !!hit && hit.phase === 'play' && plain(hit) && hit.fire.pixels > 60, hit);
  await derby('&streak=5');
  const lit = await near();
  row('a pitch with five in a row: fire, a tail of glows, no smoke', lit.phase === 'flight' && plain(lit) && lit.fire.pixels > 60 && lit.fire.glows > 3, lit);
  await derby('&streak=5');
  const half = await near(.5);
  // The fire stays close to the ball (bb-1677), and the plain ball shows at its front (bb-1714).
  for (const [where, { fire }] of [['halfway', half], ['near the plate', lit]]) row(`${where} the fire reaches no further than two ball widths behind the ball and leaves its front clear`,
    fire.pixels > 60 && fire.behind <= 2 && fire.front > 0 && fire.onFront === 0, fire);
  // In the wind-up the mitt, the hands and the body hide the fire while the ball is in the mitt, and it licks out past them (bb-1673).
  const windup = async t => { await derby('&streak=5'); return evaluate('(' + fireInWindup + ')(' + [t, fireDrawn, fireGlows].join() + ')'); };
  const gloved = await windup(.45), out = await windup(1.35);
  row('the ball in the glove: some of its fire shows, and most is hidden', gloved.shown > 60 && gloved.shown < .6 * gloved.whole, gloved);
  row('the ball out of the glove: its fire shows', out.shown > 60 && out.shown > .6 * out.whole, out);
  await derby('&streak=4');
  await run(derbyMiss);
  const struckOut = await near();
  row('the pitch after an out that ended four in a row is plain', struckOut.phase === 'flight' && plain(struckOut) && unlit(struckOut), struckOut);
  await derby();
  const cool = await near();
  row('a pitch with none in a row is plain', cool.phase === 'flight' && plain(cool) && unlit(cool), cool);
  const first = await firstHomer('');
  row('a first homer: no fire at contact', !!first && first.contact === 0, first);
  row('a first homer: no fire as it passes the wall', !!first && first.wallFrames > 5 && first.burned === 0 && first.most === 0, first);
  await derby();
  for (let i = 0; i < 80 && !await evaluate('proof.derbyMode.over'); i++) {
    // A homer, then an out: a round that ends with something in the book.
    if (i % 3 === 0) await homer(); else await run(derbyMiss);
  }
  const round = await evaluate('({over:proof.derbyMode.over,feet:proof.derbyMode.round.feet,homers:proof.derbyMode.round.homers,shown:!document.getElementById("derby-end").hidden})');
  row('a whole round ends on its final with the feet counted', round.over && round.shown && round.homers > 0 && round.feet > 300 * round.homers, round);
  await go(testPage + '?level=mlb&mode=derby');
  await evaluate('proof.showReadyCards()');
  const strip = await evaluate('document.querySelector("#pitcher-card b").innerText');
  row('his record is still there after a refresh', strip.includes(round.feet.toLocaleString('en-US') + ' feet'), strip);
  await evaluate('proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)');
  await click('#batter-card'); await click('#hitter-sheet [data-n="0"]');
  await click('#hitter-sheet [data-do=fresh]'); await sleep(250);
  const sent = await evaluate('({up:proof.order.up,name:document.querySelector("#batter-card b").textContent,open:proof.stepOut.open,outs:proof.derbyMode.round.outs})');
  row('his name on the field opens the sheet, and Start new round sends another hitter up', sent.up === 0 && sent.name === 'Marcus Bell' && !sent.open && sent.outs === 0, sent);

  if (failed.length) throw Error('game failed: ' + failed.join('; '));
}

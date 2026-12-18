// Every mode played the way the owner plays it: the real lineup, the real pitchers, real taps, for whole innings.
// `node shoot.mjs game`. The other specs pin one hitter and a practice arm to measure things; this one pins nothing,
// so a pitch kind, a hitter or a result that breaks the page stops it. New features get a happy path here or in their
// own spec (the table in NOTES-tests.md).

// Exhibition on the kit's clock: `pitches` pitches from one pitcher, tapped well, badly or not at all. Returns what was
// thrown, what came of it and the first thing that was wrong.
function playExhibition({ id, pitches, random }) {
  const { game, screen, order, derbyMode, savedStats } = proof, bad = [], results = {}, kinds = {}, lineup = {};
  let x = random;
  const u = () => (x = (x * 16807) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  addEventListener('error', e => bad.push('page error: ' + (e.error?.stack ?? e.message)));
  proof.renderer.render = () => proof.camera.updateMatrixWorld();
  order.pinned = null;
  proof.newGame(); proof.nextAtBat(true);
  if (proof.mound.arm.man?.id !== id) bad.push('?pitcher=' + id + ' put ' + proof.mound.arm.man?.id + ' on the mound');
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
        kit.tap(pos.x, pos.y, p.releaseAt + p.stretch * (p.flightMs + Math.min(g() * 14 * loose, proof.LATE_TAP_MS - 1) - proof.CONTACT_POSE_MS));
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
  // The board and the nine hitters' saved lines count the same at-bats.
  const sum = key => Lineup.PLAYERS.reduce((all, man) => all + savedStats.line(man.id)[key], 0), { tally } = game;
  for (const [key, mine] of [['ab', 'atBats'], ['h', 'hits'], ['hr', 'homers'], ['r', 'runs'], ['bb', 'walks']]) {
    if (sum(key) !== tally[mine]) bad.push(`the hitters' ${key} add up to ${sum(key)}, the board has ${tally[mine]}`);
  }
  for (const type of proof.mound.arm.types) if (!kinds[type.kind]) bad.push('never threw his ' + type.kind);
  if (Object.keys(lineup).length !== 9) bad.push('only ' + Object.keys(lineup).length + ' hitters batted');
  return { bad, kinds, results, tally: { ...tally } };
}

// The next pitch, down the middle, on the kit's clock: in the windup, or with `thrown`, just let go.
function middlePitch(thrown, x = 0, y = 0) {
  if (proof.game.result?.terminal && document.body.dataset.game === 'live') proof.nextAtBat();
  proof.startPitch(); kit.stop();
  const p = Object.assign(proof.game.pitch, { x, y, inZone: true });
  if (thrown) kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
}

// The last swing: how steeply the bat rose (Tin League's type has its own angle), and the player's aim and timing.
function swingSeen() {
  const { swing, phase } = proof.game;
  const label = document.getElementById('swing-type');
  return { phase, rise: swing?.contact.attack_deg ?? null, aimIn: swing?.aimIn, ms: swing?.timingMs,
    label: label.hidden ? '' : label.textContent, launch: swing?.contact.launch_deg, hit: swing?.contact.contact };
}

// A press held `held` ms, released on time. A moved finger starts and ends well away from the strike zone.
function heldSwing(held, moved = false, zeroMiss = false) {
  const { game: { pitch: p }, screen } = proof, at = screen(p.crossing);
  const time = p.releaseAt + p.stretch * (p.flightMs - proof.CONTACT_POSE_MS);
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
  const swing = proof.game.swing;
  let aimError;
  if (swing) {
    const { contact, point } = swing, { aimed, shape } = contact.oval;
    const batOver = -TL.Contact.off_y_for_launch(proof.battingOptions.launch, contact.attack_deg);
    const clamped = TL.HitOval.clamp_to_reach(new TL.Vec2(point.x, point.y), proof.ZONE);
    const want = clamped.add(new TL.Vec2(0, batOver * shape.ry).rotated(shape.tilt));
    aimError = aimed.sub(want).length();
  }
  return { onPress, draws, aimError };
}

function tappedSwing() {
  const { game, screen } = proof, p = game.pitch;
  const point = p.crossing.clone(); point.x += 2 * .0254; point.y -= .0254;
  const at = screen(point), time = p.releaseAt + p.stretch * (p.flightMs - proof.CONTACT_POSE_MS);
  kit.finger('pointerdown', at.x, at.y, time);
  const swing = game.swing;
  kit.finger('pointerup', at.x - 30, at.y - 30, time + 60);
  return { pressed: !!swing, sameSwing: swing === game.swing, aimError: swing?.point.distanceTo(point),
    locked: document.getElementById('tap-swing-picker').matches(':disabled') };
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

// Compare the glove flame or the head of the flying glow with that effect removed. Exclude the older tail glows.
// `onFace` counts changes in the central half-radius, and `behind` measures the farthest change in ball widths.
function fireDrawn() {
  const { scene, camera, renderer, baseball, screen, game, THREE } = proof;
  const fire = scene.getObjectByName('fire'), tail = scene.getObjectByName('fire-tail'), leather = scene.getObjectByName('fire-leather');
  const effects = [fire, tail, leather].filter(effect => effect.visible);
  if (!effects.length) return { pixels: 0, onFace: 0, behind: 0 };
  const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, dpr = renderer.getPixelRatio();
  const take = () => { renderer.render(scene, camera); const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
  const { instanceCount, attributes: { center, glow } } = tail.geometry;
  const first = [center, glow].map(attr => attr.array.slice(0, attr.itemSize));
  if (tail.visible) {
    for (const attr of [center, glow]) {
      attr.copyAt(0, attr, instanceCount - 1);
      attr.needsUpdate = true;
    }
    tail.geometry.instanceCount = 1;
  }
  let on, off;
  try {
    on = take();
    effects.forEach(effect => { effect.visible = false; });
    off = take();
  } finally {
    for (const [i, attr] of [center, glow].entries()) {
      attr.array.set(first[i]);
      attr.needsUpdate = true;
    }
    tail.geometry.instanceCount = instanceCount;
    effects.forEach(effect => { effect.visible = true; });
  }
  const ball = screen(baseball.position), side = screen(baseball.position.clone().addScaledVector(new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), .0366));
  const r = side.x - ball.x, seen = Math.max(r + 1.2, game.phase === 'play' ? 5 : 3);
  let pixels = 0, onFace = 0, far = 0;
  for (let i = 0; i < on.length; i += 4) {
    if (Math.abs(on[i] - off[i]) + Math.abs(on[i + 1] - off[i + 1]) + Math.abs(on[i + 2] - off[i + 2]) < 24) continue;
    const away = Math.hypot((i / 4 % w + .5) / dpr - ball.x, (h - Math.floor(i / 4 / w) - .5) / dpr - ball.y);
    pixels++; far = Math.max(far, away);
    if (away < .5 * r) onFace++;
  }
  return { pixels, onFace, behind: +((far - seen) / (2 * seen)).toFixed(2) };
}

// The homer just tapped (derbyHomer(0)), played from contact to its end: the flash and sparks at contact, the fire on the ball 2 s
// later (the sparks are out by then), the most sparks on any frame, and on how many frames, all told and from the wall on, the
// ball burned. `seen` is sparksSeen, `drawn` is fireDrawn.
function fireThrough(seen, drawn) {
  const { game, TL, COUNT_PARK } = proof, { pitch, play } = game, fire = { contact: 0, flight: 0, most: 0, burned: 0, wallFrames: 0 }, { render } = proof.renderer;
  proof.renderer.render = () => proof.camera.updateMatrixWorld();
  for (let i = 0; i / 30 < play.t_end - play.t_contact; i++) {
    kit.step(kit.playStamp(pitch, play.t_contact, i / 30));
    const n = seen(), { ball } = play.sample(play.now);
    if (i === 0) fire.contact = n;
    if (i === 60) {
      const stub = proof.renderer.render;
      proof.renderer.render = render;
      fire.flight = drawn().pixels;
      proof.renderer.render = stub;
    }
    if (proof.scene.getObjectByName('fire-tail').visible) fire.burned++;
    fire.most = Math.max(fire.most, n);
    if (TL.Field.ground_distance(ball) < TL.Launch.wall_at(TL.Field.bearing_of(ball), COUNT_PARK)) continue;
    fire.wallFrames++;
  }
  return fire;
}

// One derby pitch tapped square, stopped `stop` seconds after contact (past the end if it is not given).
// Returns null when the ball stayed in the park.
function derbyHomer(stop) {
  const { game, screen } = proof;
  proof.startPitch(); kit.stop();
  const p = game.pitch;
  kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
  const aim = p.crossing.clone(); aim.y -= 1.5 * .0254;
  const pos = screen(aim), box = field.getBoundingClientRect();
  const e = new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', button: 0, clientX: box.left + pos.x, clientY: box.top + pos.y, cancelable: true });
  Object.defineProperty(e, 'timeStamp', { value: p.releaseAt + p.stretch * (p.flightMs - proof.CONTACT_POSE_MS) });
  field.dispatchEvent(e);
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
  Object.defineProperty(e, 'timeStamp', { value: p.releaseAt + p.stretch * (p.flightMs - proof.CONTACT_POSE_MS) });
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
// front of it. `drawn` is fireDrawn.
function fireInWindup(t, drawn) {
  proof.startPitch(); kit.stop();
  kit.step(proof.game.pitch.windupAt + 1000 * t);
  const { material } = proof.scene.getObjectByName('fire'), shown = drawn().pixels;
  material.depthTest = false;
  const whole = drawn().pixels;
  material.depthTest = true;
  return { shown, whole };
}

// How the ball looks in the frame on the screen: the puffs of smoke behind it, the puffs that are not, and how strongly its
// stitches glow (the one mesh on the ball), and how many tail glows are visible.
function ballLook() {
  const { game, scene, camera, baseball, THREE } = proof, [glow] = baseball.children, smoke = scene.getObjectByName('smoke'), tail = scene.getObjectByName('fire-tail');
  const far = at => at.applyMatrix4(camera.matrixWorldInverse).length(), ball = far(baseball.position.clone()), puffs = { behind: 0, before: 0 };
  if (smoke.visible) for (let i = 0; i < smoke.geometry.drawRange.count; i++) puffs[far(new THREE.Vector3().fromBufferAttribute(smoke.geometry.attributes.position, i)) >= ball ? 'behind' : 'before']++;
  return { phase: game.phase, ...puffs, glow: glow.visible ? +glow.material.opacity.toFixed(3) : 0, tail: tail.visible ? tail.geometry.instanceCount : 0 };
}

export async function gameSpec({ page, testPage, go, evaluate, changeSize, sleep, shot, phone }) {
  const failed = [], row = (name, ok, seen) => {
    console.log('GAME ' + (ok ? 'PASS ' : 'FAIL ') + name + (seen === undefined ? '' : ' | ' + JSON.stringify(seen)));
    if (!ok) failed.push(name);
  };
  const click = async selector => { await evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()'); await sleep(120); };
  const run = (fn, ...args) => evaluate('(' + fn + ')(' + args.map(a => JSON.stringify(a)).join() + ')');
  await changeSize(...phone);

  // ---- Exhibition, against each pitcher and at each level ----
  const all = {};
  const games = [['holloway', 'mlb'], ['brannigan', 'mlb'], ['mercer', 'mlb'], ['dufresne', 'mlb'], ['serrano', 'mlb'],
    ['brannigan', 'youth'], ['mercer', '13u'], ['serrano', 'hs']];
  for (const [i, [id, level]] of games.entries()) {
    // The hitters' lines are read as the page loads, so the last game's are cleared before it.
    await go(page); await evaluate('localStorage.clear()');
    await go(testPage + `?mode=live&level=${level}&pitcher=${id}&seed=game-${id}-${level}`);
    const r = await run(playExhibition, { id, pitches: 170, random: 101 + i });
    row(`170 pitches of Exhibition against ${id}, ${level}`, !r.bad.length, r.bad.length ? r.bad.slice(0, 3) : { kinds: r.kinds, results: r.results, tally: r.tally });
    for (const [what, n] of Object.entries(r.results)) all[what] = (all[what] ?? 0) + n;
  }
  row('strikeouts, walks, hits, homers and outs all happened', ['strikeout', 'walk', 'hit', 'homer', 'out'].every(what => all[what] > 0), all);

  // ---- Tap, Hold and release, and the feedback below the field ----
  const controlsPage = testPage + '?mode=live&level=mlb&seed=hold';
  const setting = () => evaluate('document.getElementById("batting-controls").value');
  const pickers = () => evaluate(`['tap-swing-picker', 'auto-hit-picker'].map(id => {
    const el = document.getElementById(id);
    return el.hidden ? '' : el.querySelector('[aria-pressed=true]').textContent;
  })`);
  const chooseControls = async value => {
    await evaluate(`(s=>{s.value='${value}';s.dispatchEvent(new Event('change',{bubbles:true}))})(document.getElementById('batting-controls'))`);
    await click('#settings-done');
  };
  const finish = () => evaluate('kit.finish()');
  const riseIs = (a, b) => a !== null && Math.abs(a - b) < .01;
  await changeSize(412, 807, 1);
  await go(controlsPage);
  await click('#open-settings');
  row('Controls defaults to Tap in Settings', await setting() === 'tap' && await evaluate('document.getElementById("settings-sheet").open'));
  await shot('controls-settings');
  await click('#settings-done');
  row('Tap shows the swing picker with Normal selected', (await pickers()).join('|') === 'Normal|');
  await shot('controls-picker-tap');
  for (const [label, rise] of [['Contact', 9], ['Normal', 12], ['Power', 16]]) {
    await click(`#tap-swing-picker [data-value=${label.toLowerCase()}]`);
    await run(middlePitch, true);
    const input = await run(tappedSwing), seen = await run(swingSeen);
    row(`Tap chooses ${label} and swings at the touch on press`, input.pressed && input.sameSwing && input.aimError < 1e-3
      && input.locked && riseIs(seen.rise, rise) && seen.label === label && Math.abs(seen.ms) < .001, { ...input, ...seen });
    await finish();
    row(`the ${label} tap label stays through the pitch result`, (await run(swingSeen)).label === label);
  }
  await run(middlePitch, true);
  row('the next pitch clears the label and keeps the Power pick', (await run(swingSeen)).label === '' && (await pickers()).join('|') === 'Power|');
  await finish();
  await click('#open-settings');
  await chooseControls('hold');
  const firstLoad = await evaluate('performance.timeOrigin');
  await go(controlsPage);
  row('Hold and release survives a reload and shows the default Line drive pick',
    await evaluate('performance.timeOrigin') !== firstLoad && await setting() === 'hold' && (await pickers()).join('|') === '|Line drive');
  await shot('controls-picker-hold');
  for (const [label, held, rise] of [['Contact', 90, 9], ['Normal', 240, 12], ['Power', 610, 16]]) {
    await run(middlePitch, true);
    const input = await run(heldSwing, held), seen = await run(swingSeen);
    row(`Hold and release chooses ${label} after ${held} ms and swings on release`,
      !input.onPress && input.aimError < 1e-9 && riseIs(seen.rise, rise) && Math.abs(seen.ms) < .001
      && seen.label === `${label} · ${held} ms`, { ...seen, aimError: input.aimError });
    await finish();
  }
  const spread = await run(aimSpread);
  for (const { contact, type, mean, sd, want } of spread.rows) {
    row(`auto-aim spread for contact ${contact}, ${type} swing`, mean.every(m => Math.abs(m) < .12)
      && sd.every(s => Math.abs(s / want - 1) < .04), { mean, sd, want });
  }
  row('auto-aim draws x then y exactly once and applies the swing share',
    spread.draws.length === 2 && spread.draws.every(([mean]) => mean === 0)
    && Math.abs(spread.dx - .0135) < 1e-10 && Math.abs(spread.dy + .027) < 1e-10, spread.draws);
  for (const [kind, want] of [['ground', 0], ['line', 17], ['fly', 28]]) {
    await click(`#auto-hit-picker [data-value=${kind}]`);
    for (const [x, y] of [[0, 0], [-.998, -.998], [.998, .998]]) {
      await run(middlePitch, true, x, y);
      const input = await run(heldSwing, 610, true, true), seen = await run(swingSeen);
      row(`${kind} zero-miss auto-aim launches near ${want}° at ${x}, ${y} regardless of the finger`, !input.onPress
        && input.draws.length === 2 && seen.hit && seen.aimIn < .001 && Math.abs(seen.ms) < .001 && Math.abs(seen.launch - want) < 2, seen);
      await finish();
      if (kind === 'fly' && x === 0) {
        const label = await evaluate(`(()=>{const el=document.getElementById('swing-type'), box=el.getBoundingClientRect();
          return { text: el.textContent, below: box.top >= field.getBoundingClientRect().bottom, lines: box.height / parseFloat(getComputedStyle(el).lineHeight),
            fits: el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth === innerWidth }; })()`);
        row('the Power hold label stays on one line below the field through review', label.text === 'Power · 610 ms'
          && label.below && label.lines < 1.1 && label.fits, label);
        await shot('controls-label');
      }
    }
  }
  await run(middlePitch, true);
  row('the next pitch clears the hold label and keeps the Fly ball pick', (await run(swingSeen)).label === '' && (await pickers()).join('|') === '|Fly ball');
  const through = await run(watchedPress, 'releaseAt', 20, 1500, [320, 1000, 1500]), taken = await run(swingSeen);
  row('held through is a take', taken.phase === 'review' && taken.rise === null, taken);
  row('the ring is drawn while he holds, and gone once the pitch is past', through[0] > 200 && through[1] === 0 && through[2] === 0, through);
  await run(middlePitch, false);
  const early = await run(watchedPress, 'windupAt', 300, 700, [600, 750, 900]), none = await run(swingSeen);
  row('letting go in the windup is no swing, and the ring fades', none.phase === 'windup' && none.rise === null && early[0] > early[1] && early[1] > 0 && early[2] === 0, { ...none, early });
  await evaluate('kit.step(proof.game.pitch.windupAt+1000*proof.RELEASE+.01)');
  await run(heldSwing, 300, 0);
  const again = await run(swingSeen);
  row('and he can press again for the same pitch', riseIs(again.rise, 12), again);
  // The stepped clock is still in flight. Finish the pitch so the cards are available between pitches.
  await finish();

  // ---- What a refresh keeps, and what it does not (bb-1575) ----
  const saved = () => evaluate('(()=>{const man=Lineup.PLAYERS[0];return {stats:proof.savedStats.line(man.id),contact:man.contact}})()');
  const before = await saved();
  await evaluate('document.getElementById("batter-card").click();document.querySelector("#cards .shot").click();document.querySelector("#cards [data-n=\\"0\\"]").click();(s=>{s.value=3;s.dispatchEvent(new Event("input",{bubbles:true}))})(document.querySelector("#cards [data-rating=contact]"))');
  const moved = await saved();
  await go(testPage + '?mode=live&level=hs');
  const after = await saved();
  row('a refresh keeps the stats and resets the sliders', before.stats.ab > 0 && moved.contact === 3 && after.contact === before.contact && JSON.stringify(after.stats) === JSON.stringify(before.stats), [before, moved.contact, after]);
  await click('#open-settings');
  await chooseControls('tap');
  await changeSize(...phone);

  // ---- The controls around the field ----
  await go(page + '?mode=live&level=mlb');
  const open = () => evaluate('!document.getElementById("camera-menu").hidden');
  const shut = await open();
  await click('#camera-pill'); const opened = await open();
  await click('[data-cam="B"]');
  row('the camera pill opens its list, and a pick closes it and names the view', !shut && opened && !await open() && await evaluate('document.getElementById("field-label").textContent') === 'Catcher wide', [shut, opened]);
  await click('#slow');
  row('Slow x4 turns on', await evaluate('document.getElementById("slow").getAttribute("aria-pressed")') === 'true');
  await click('#slow');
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
  const homer = async stop => { for (let i = 0; i < 12; i++) { const r = await run(derbyHomer, stop); if (r) return r; } return null; };
  const regular = await (async () => { await derby(); return evaluate('proof.camera.position.y'); })();
  const low = await homer(1); await evaluate('proof.render()');
  const cold = await run(fireDrawn);
  row('the camera drops low as a homer leaves', !!low && low.low < regular - .4 && low.low < .6, { regular, ...low });
  await derby('&streak=5');
  const hot = await homer(1); await evaluate('proof.render()');
  const burning = await run(fireDrawn);
  row('a lit ball burns on the screen and a plain one does not', !!hot && burning.pixels > 60 && cold.pixels === 0, { burning, cold });
  // The first pitch of the round has to be the homer: an out would end the streak the round starts with.
  const firstHomer = async extra => { await derby(extra); return await run(derbyHomer, 0) ? evaluate('(' + fireThrough + ')(' + sparksSeen + ',' + fireDrawn + ')') : null; };
  const fifth = await firstHomer('&streak=4');
  row('the fifth homer in a row: fire at contact', !!fifth && fifth.contact > 300, fifth);
  row('the fifth homer in a row: its own ball burns in flight', !!fifth && fifth.flight > 60, fifth);
  // The pitch that can light the ball smokes and its stitches glow (bb-1664); a lit one flies in on fire (bb-1666).
  const look = async () => ({ ...await run(ballLook), fire: await run(fireDrawn) });
  const near = async (share = .9) => { await run(pitchOnItsWay, share); return look(); };
  const plain = seen => seen.behind + seen.before === 0 && seen.glow === 0;
  const unlit = seen => seen.fire.pixels === 0 && seen.tail === 0;
  await derby('&streak=4');
  const smoking = await near();
  row('a pitch with four in a row: smoke behind the ball, glowing stitches, no fire', smoking.phase === 'flight' && smoking.behind > 20 && smoking.before === 0 && smoking.glow > .5 && unlit(smoking), smoking);
  await evaluate('document.getElementById("to-menu").click()');
  const left = await run(ballLook);
  row('leaving the derby in the middle of it leaves a plain ball', plain(left), left);
  await derby('&streak=4');
  const hit = await run(derbyHomer, .1) && await look();
  row('its homer: the smoke and the glow end at the bat, and the fire begins', !!hit && hit.phase === 'play' && plain(hit) && hit.fire.pixels > 60, hit);
  await derby('&streak=5');
  const lit = await near();
  row('a pitch with five in a row: fire, a tail of glows, no smoke', lit.phase === 'flight' && plain(lit) && lit.fire.pixels > 60 && lit.tail > 3, lit);
  await derby('&streak=5');
  const half = await near(.5);
  // The fire stays close to the ball and leaves it in sight (bb-1677).
  for (const [where, { fire }] of [['halfway', half], ['near the plate', lit]]) row(`${where} the fire reaches no further than two ball widths behind the ball and leaves its face clear`, fire.pixels > 60 && fire.behind <= 2 && fire.onFace === 0, fire);
  // In the wind-up the mitt, the hands and the body hide the fire while the ball is in the mitt, and it licks out past them (bb-1673).
  const windup = async t => { await derby('&streak=5'); return evaluate('(' + fireInWindup + ')(' + t + ',' + fireDrawn + ')'); };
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
  const round = await evaluate('({over:proof.derbyMode.over,feet:proof.derbyMode.round.feet,homers:proof.derbyMode.round.homers,shown:!document.getElementById("derby-end").hidden,strip:document.querySelector(".strip").innerText.replace(/\\s+/g," ")})');
  row('a whole round ends on its final with the feet counted', round.over && round.shown && round.homers > 0 && round.feet > 300 * round.homers, round);
  await go(testPage + '?level=mlb&mode=derby');
  const strip = await evaluate('document.querySelector(".strip").innerText.replace(/\\s+/g," ")');
  row('his record is still there after a refresh', strip.includes(round.feet.toLocaleString('en-US') + ' feet'), strip);
  await evaluate('proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)');
  await click('#batter-card'); await click('#cards .shot'); await click('#cards [data-n="0"]');
  await click('#cards [data-do=send]'); await sleep(250);
  const sent = await evaluate('({up:proof.order.up,name:document.querySelector("#batter-card b").textContent,open:proof.playerCards.open,outs:proof.derbyMode.round.outs})');
  row('Send him up puts another hitter in a new round', sent.up === 0 && sent.name === 'Marcus Bell' && !sent.open && sent.outs === 0, sent);

  if (failed.length) throw Error('game failed: ' + failed.join('; '));
}

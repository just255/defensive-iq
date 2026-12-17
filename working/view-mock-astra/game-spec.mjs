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
        const pos = screen(aim), box = field.getBoundingClientRect(), reach = proof.inTouchArea(aim);
        const e = new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', button: 0, clientX: box.left + pos.x, clientY: box.top + pos.y, cancelable: true });
        Object.defineProperty(e, 'timeStamp', { value: p.releaseAt + p.stretch * (p.flightMs + Math.min(g() * 14 * loose, proof.LATE_TAP_MS - 1) - proof.CONTACT_POSE_MS) });
        field.dispatchEvent(e);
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

// How many pixels over the field are fire, at the frame on the screen.
function fireSeen() {
  const canvas = document.getElementById('overlay'), px = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  let n = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 40 && px[i] > 200 && px[i + 1] > 60 && px[i + 1] < 235 && px[i + 2] < 150) n++;
  return n;
}

// The homer just tapped (derbyHomer(0)), played from contact to its end: the fire on the screen at contact, 2 s later (the
// embers are out by then), and the most on any frame from contact on and from the wall on. `seen` is fireSeen.
function fireThrough(seen) {
  const { game, TL, COUNT_PARK } = proof, { pitch, play } = game, fire = { contact: 0, flight: 0, most: 0, pastWall: 0, wallFrames: 0 };
  proof.renderer.render = () => proof.camera.updateMatrixWorld();
  for (let i = 0; i / 30 < play.t_end - play.t_contact; i++) {
    kit.step(kit.playStamp(pitch, play.t_contact, i / 30));
    const n = seen(), { ball } = play.sample(play.now);
    if (i === 0) fire.contact = n;
    if (i === 60) fire.flight = n;
    fire.most = Math.max(fire.most, n);
    if (TL.Field.ground_distance(ball) < TL.Launch.wall_at(TL.Field.bearing_of(ball), COUNT_PARK)) continue;
    fire.wallFrames++;
    fire.pastWall = Math.max(fire.pastWall, n);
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

// The next derby pitch, stopped 9/10 of the way to the plate.
function pitchNearPlate() {
  proof.startPitch(); kit.stop();
  const p = proof.game.pitch;
  kit.step(p.windupAt + 1000 * proof.RELEASE + .01);
  kit.step(p.releaseAt + p.stretch * p.flightMs * .9);
}

// How the ball looks in the frame on the screen: the puffs of smoke behind it, the puffs that are not, and how strongly its
// stitches glow. The smoke is the scene's one cloud of points, and the glow the one mesh on the ball.
function ballLook() {
  const { game, scene, camera, baseball, THREE } = proof, [glow] = baseball.children, smoke = scene.children.find(o => o.isPoints);
  const far = at => at.applyMatrix4(camera.matrixWorldInverse).length(), ball = far(baseball.position.clone()), puffs = { behind: 0, before: 0 };
  if (smoke.visible) for (let i = 0; i < smoke.geometry.drawRange.count; i++) puffs[far(new THREE.Vector3().fromBufferAttribute(smoke.geometry.attributes.position, i)) >= ball ? 'behind' : 'before']++;
  return { phase: game.phase, ...puffs, glow: glow.visible ? +glow.material.opacity.toFixed(3) : 0 };
}

export async function gameSpec({ page, testPage, go, evaluate, changeSize, sleep, phone }) {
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

  // ---- What a refresh keeps, and what it does not (bb-1575) ----
  const saved = () => evaluate('(()=>{const man=Lineup.PLAYERS[0];return {stats:proof.savedStats.line(man.id),contact:man.contact}})()');
  const before = await saved();
  await evaluate('document.getElementById("batter-card").click();document.querySelector("#cards .shot").click();document.querySelector("#cards [data-n=\\"0\\"]").click();(s=>{s.value=3;s.dispatchEvent(new Event("input",{bubbles:true}))})(document.querySelector("#cards [data-rating=contact]"))');
  const moved = await saved();
  await go(testPage + '?mode=live&level=hs');
  const after = await saved();
  row('a refresh keeps the stats and resets the sliders', before.stats.ab > 0 && moved.contact === 3 && after.contact === before.contact && JSON.stringify(after.stats) === JSON.stringify(before.stats), [before, moved.contact, after]);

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
  const homer = async stop => { for (let i = 0; i < 12; i++) { const r = await run(derbyHomer, stop); if (r) return r; } return null; };
  const regular = await (async () => { await derby(); return evaluate('proof.camera.position.y'); })();
  const low = await homer(1); await evaluate('proof.render()');
  const cold = await run(fireSeen);
  row('the camera drops low as a homer leaves', !!low && low.low < regular - .4 && low.low < .6, { regular, ...low });
  await derby('&streak=5');
  const hot = await homer(1); await evaluate('proof.render()');
  const burning = await run(fireSeen);
  row('a lit ball burns on the screen and a plain one does not', !!hot && burning > cold + 300, { burning, cold });
  // The first pitch of the round has to be the homer: an out would end the streak the round starts with.
  const firstHomer = async extra => { await derby(extra); return await run(derbyHomer, 0) ? evaluate('(' + fireThrough + ')(' + fireSeen + ')') : null; };
  const fifth = await firstHomer('&streak=4');
  row('the fifth homer in a row: fire at contact', !!fifth && fifth.contact > 300, fifth);
  row('the fifth homer in a row: its own ball burns in flight', !!fifth && fifth.flight > 300, fifth);
  // The pitch that can light the ball smokes and its stitches glow (bb-1664); a lit one flies in on fire (bb-1666).
  const look = async () => ({ ...await run(ballLook), fire: await run(fireSeen) });
  const near = async () => { await run(pitchNearPlate); return look(); };
  const plain = seen => seen.behind + seen.before === 0 && seen.glow === 0;
  await derby('&streak=4');
  const smoking = await near();
  row('a pitch with four in a row: smoke behind the ball, glowing stitches, no fire', smoking.phase === 'flight' && smoking.behind > 20 && smoking.before === 0 && smoking.glow > .5 && smoking.fire === 0, smoking);
  await evaluate('document.getElementById("to-menu").click()');
  const left = await run(ballLook);
  row('leaving the derby in the middle of it leaves a plain ball', plain(left), left);
  await derby('&streak=4');
  const hit = await run(derbyHomer, .1) && await look();
  row('its homer: the smoke and the glow end at the bat, and the fire begins', !!hit && hit.phase === 'play' && plain(hit) && hit.fire > 300, hit);
  await derby('&streak=5');
  const lit = await near();
  row('a pitch with five in a row: fire, no smoke', lit.phase === 'flight' && plain(lit) && lit.fire > 300, lit);
  await derby('&streak=4');
  await run(derbyMiss);
  const struckOut = await near();
  row('the pitch after an out that ended four in a row is plain', struckOut.phase === 'flight' && plain(struckOut) && struckOut.fire === 0, struckOut);
  await derby();
  const cool = await near();
  row('a pitch with none in a row is plain', cool.phase === 'flight' && plain(cool) && cool.fire === 0, cool);
  const first = await firstHomer('');
  row('a first homer: no fire at contact', !!first && first.contact === 0, first);
  row('a first homer: no fire as it passes the wall', !!first && first.wallFrames > 5 && first.pastWall === 0 && first.most === 0, first);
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

// Browser proof for the live and Derby field spot. Run with node shoot.mjs field-spot.
function fieldLayout() {
  const park = document.getElementById('park'), field = document.getElementById('field');
  const { game, screen, THREE, ZONE, zone } = proof;
  const fieldBox = field.getBoundingClientRect(), parkBox = park.getBoundingClientRect();
  const box = selector => {
    const rect = document.querySelector(selector)?.getBoundingClientRect();
    return rect?.width && rect.height ? rect.toJSON() : null;
  };
  const corners = [-ZONE.half_width, ZONE.half_width].flatMap(x => [ZONE.top, ZONE.bottom].map(y => screen(new THREE.Vector3(x, y, 0))));
  const strikeZone = zone.visible ? {
    left: fieldBox.left + Math.min(...corners.map(p => p.x)), right: fieldBox.left + Math.max(...corners.map(p => p.x)),
    top: fieldBox.top + Math.min(...corners.map(p => p.y)), bottom: fieldBox.top + Math.max(...corners.map(p => p.y))
  } : null;
  const boxes = {
    camera: box('#camera-pill'), approach: box('#approach-pill'), batter: box('#batter-card'), pitcher: box('#pitcher-card'),
    panel: box('#feedback'), pitchTag: box('#pitch-tag'), tapTag: box('#tap-tag'), strikeZone
  };
  const overlap = [];
  const entries = Object.entries(boxes).filter(([, rect]) => rect);
  entries.forEach(([a, first], index) => {
    for (const [b, second] of entries.slice(index + 1)) {
      const width = Math.min(first.right, second.right) - Math.max(first.left, second.left);
      const height = Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top);
      if (width > 0 && height > 0) overlap.push([a, b, +width.toFixed(2), +height.toFixed(2)]);
    }
  });
  const { camera, approach, batter, pitcher, panel, pitchTag, tapTag } = boxes;
  const content = panel ?? (batter && pitcher && { left: batter.left, right: pitcher.right, top: batter.top });
  const near = (a, b) => Math.abs(a - b) < .1;
  const inset = !content || (near(content.left, parkBox.left + park.clientLeft + 8)
    && near(content.right, parkBox.right - park.clientLeft - 8)
    && near(content.top, Math.max(camera.bottom, approach?.bottom ?? 0) + 8));
  const pillsAtEdges = near(camera.left, fieldBox.left + 8)
    && near(approach.right, fieldBox.right - 8) && near(camera.top, approach.top)
    && (!content || near(camera.left, content.left) && near(approach.right, content.right));
  const passesThrough = rect => !!rect && document.elementFromPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2) === field;
  const text = id => document.getElementById(id).textContent;
  const leader = name => document.getElementById(name + '-leader').getAttribute('d');
  const contact = game.swing?.contact;
  const sceneBalls = [
    contact?.contact && proof.fromTL(contact.state.contact_at),
    proof.baseball.visible && proof.baseball.position
  ].filter(p => p && p.clone().applyMatrix4(proof.camera.matrixWorldInverse).z < 0);
  const right = new THREE.Vector3().setFromMatrixColumn(proof.camera.matrixWorld, 0);
  const clearBall = sceneBalls.every(position => {
    const p = screen(position), r = screen(position.clone().addScaledVector(right, proof.TL.Bat.BALL_R)).x - p.x;
    const x = p.x + fieldBox.left, y = p.y + fieldBox.top;
    return [pitchTag, tapTag].filter(Boolean).every(t => Math.hypot(x - Math.max(t.left, Math.min(x, t.right)),
      y - Math.max(t.top, Math.min(y, t.bottom))) >= r);
  });
  const board = box('#scoreboard'), runs = box('#runs'), outs = box('#outs');
  return {
    phase: game.phase, hitting: document.getElementById('hitting').value, viewport: [innerWidth, innerHeight],
    canvas: [fieldBox.left, fieldBox.top, fieldBox.width, fieldBox.height, field.width, field.height],
    shown: entries.map(([name]) => name).filter(name => !['camera', 'approach', 'strikeZone'].includes(name)),
    inset, pillsAtEdges, overlap, strikeTop: strikeZone?.top, panelBottom: panel?.bottom, clearBall,
    scorePadding: board && [runs.left - board.left, board.right - outs.right],
    passThrough: passesThrough(panel), batterDisabled: document.querySelector('#batter-card').disabled, pitcherDisabled: document.querySelector('#pitcher-card').disabled,
    batterPassThrough: passesThrough(batter), pitcherPassThrough: passesThrough(pitcher),
    title: text('result'), result: game.result?.text,
    tags: [text('pitch-tag'), text('tap-tag')], leaders: ['pitch', 'tap'].map(leader),
    tagPassThrough: passesThrough(pitchTag) && passesThrough(tapTag),
    speaks: text('review-description'), tagsSilent: document.getElementById('review-tags').getAttribute('aria-hidden') === 'true',
    timing: !!box('#timing'), swingType: box('#swing-type') ? text('swing-type') : '',
    numbers: box('#result-numbers') ? [text('exit-speed'), text('launch-angle')] : [],
    contact: !!contact?.contact,
    expectedNumbers: contact?.contact ? [`${contact.exit_mph.toFixed(1)} mph`, `${Math.round(contact.launch_deg)}°`] : []
  };
}

function menuOverSpot(menuId, selector) {
  const menu = document.getElementById(menuId), spot = document.querySelector(selector);
  const a = menu.getBoundingClientRect(), b = spot.getBoundingClientRect();
  const left = Math.max(a.left, b.left), right = Math.min(a.right, b.right);
  const top = Math.max(a.top, b.top), bottom = Math.min(a.bottom, b.bottom);
  const field = document.getElementById('field').getBoundingClientRect();
  return a.left >= field.left && a.right <= field.right && a.top >= field.top && a.bottom <= field.bottom
    && right > left && bottom > top && menu.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
}

export function pillPairs() {
  const camera = document.getElementById('camera-pill'), approach = document.getElementById('approach-pill');
  const spot = document.getElementById('field-spot').getBoundingClientRect(), faults = [];
  const picks = [...document.querySelectorAll('#approach-grid button')], picked = picks.find(pick => pick.getAttribute('aria-pressed') === 'true');
  const fits = pill => {
    const label = pill.querySelector('span'), range = document.createRange();
    range.selectNodeContents(label);
    const letters = range.getBoundingClientRect(), button = pill.getBoundingClientRect();
    return letters.left >= button.left && letters.right <= button.right && label.getClientRects().length === 1;
  };
  for (const choice of document.querySelectorAll('[data-cam]')) {
    choice.click();
    for (const pick of approach.disabled ? [null] : picks) {
      pick?.click();
      const a = camera.getBoundingClientRect(), b = approach.getBoundingClientRect();
      if (a.left !== spot.left || b.right !== spot.right || a.top !== b.top || a.right > b.left || !fits(camera) || !fits(approach)) {
        faults.push([camera.textContent.trim(), approach.textContent.trim()]);
      }
    }
  }
  document.querySelector('[data-cam="A"]').click();
  picked?.click();
  return faults;
}

function stepIntoPlay() {
  const { game, screen, RELEASE, CONTACT_POSE_MS } = proof;
  if (game.phase === 'windup') kit.step(game.pitch.windupAt + 1000 * RELEASE + .01);
  const pitch = game.pitch, at = screen(pitch.crossing);
  kit.tap(at.x, at.y, pitch.releaseAt + pitch.stretch * (pitch.flightMs + pitch.bestMs - CONTACT_POSE_MS));
  if (!game.play) {
    kit.finish();
    proof.derbyMode.cancel();
    return false;
  }
  kit.step(kit.playStamp(pitch, game.play.t_contact, .001));
  proof.derbyMode.cancel();
  return game.phase === 'play';
}

function moveReviewMarks() {
  const { game, selectCamera } = proof;
  game.pitch.crossing.x = 8;
  game.swing.point.x = -8;
  selectCamera('B');
}

function edgeArrows() {
  const { screen, game } = proof;
  const { width, height } = document.getElementById('field').getBoundingClientRect();
  const reading = (name, point, right) => {
    const tag = document.getElementById(name + '-tag'), d = document.getElementById(name + '-leader').getAttribute('d');
    if (!point || tag.hidden || !d) return false;
    const coordinates = d.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi).map(Number);
    const toward = screen(point), [, , x, y, wingX, wingY] = coordinates;
    return coordinates.length === 10 && Math.abs(x - (right ? width - 5 : 5)) < .1 && y >= 5 && y <= height - 5
      && (x - wingX) * (toward.x - x) + (y - wingY) * (toward.y - y) > 0;
  };
  return [reading('pitch', game.pitch.crossing, true), reading('tap', game.swing?.point, false)];
}

function takeOutside() {
  const { game, nextAtBat, startPitch, RELEASE } = proof;
  nextAtBat();
  startPitch();
  kit.stop();
  kit.step(game.pitch.windupAt + 1000 * RELEASE + .01);
  game.pitch.crossing.x = 8;
  kit.finish();
  proof.derbyMode.cancel();
}

function swingAndMiss() {
  const { game, nextAtBat, startPitch, RELEASE, CONTACT_POSE_MS, screen } = proof;
  nextAtBat();
  startPitch();
  kit.stop();
  Object.assign(game.pitch, { x: 0, y: 0 });
  kit.step(game.pitch.windupAt + 1000 * RELEASE + .01);
  const p = game.pitch, mark = screen(p.crossing);
  kit.tap(mark.x, mark.y, p.releaseAt + p.stretch * (p.flightMs - CONTACT_POSE_MS - 120));
  kit.finish();
  proof.derbyMode.cancel();
}

// Page side: throws one pitch and lets it go by. In how many of its pictures, from the release to the plate, does any of the ball lie under something that is
// drawn over the field, and under what.
function ballUnderPanels() {
  const { game, nextAtBat, startPitch, RELEASE, screen, baseball, camera, THREE, TL, derbyMode } = proof;
  if (game.result?.terminal) nextAtBat();
  startPitch(); kit.stop();
  const { pitch } = game, field = document.getElementById('field'), box = field.getBoundingClientRect(), under = {}, STEPS = 60;
  kit.step(pitch.windupAt + 1000 * RELEASE + .01);
  let pictures = 0, covered = 0;
  for (let i = 0; i <= STEPS; i++) {
    kit.step(pitch.releaseAt + .01 + pitch.stretch * pitch.flightMs * i / STEPS);
    if (game.phase !== 'flight' || !baseball.visible) continue;
    pictures++;
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const at = screen(baseball.position), r = Math.abs(screen(baseball.position.clone().addScaledVector(right, TL.Bat.BALL_R)).x - at.x);
    const x = box.left + at.x, y = box.top + at.y;
    const over = ['#batter-card', '#pitcher-card', '#feedback', '#camera-pill', '#approach-pill'].filter(name => {
      const one = document.querySelector(name), rect = one?.getBoundingClientRect();
      return rect?.width > 0 && rect.height > 0 && getComputedStyle(one).visibility === 'visible'
        && Math.hypot(x - Math.max(rect.left, Math.min(x, rect.right)), y - Math.max(rect.top, Math.min(y, rect.bottom))) < r;
    });
    if (over.length) covered++;
    for (const name of over) under[name] = (under[name] ?? 0) + 1;
  }
  kit.finish(); derbyMode.cancel();
  return { pictures, all: STEPS + 1, covered, under };
}

function lookAway() {
  proof.selectCamera('L');
  const { camera, THREE } = proof;
  camera.position.set(0, 1, 2);
  camera.lookAt(new THREE.Vector3(0, 1, 3));
  proof.render();
  return ['pitch', 'tap'].every(name => document.getElementById(name + '-tag').hidden
    && !document.getElementById(name + '-leader').hasAttribute('d'));
}

function stillReview() {
  const { renderer, camera, render } = proof, drawScene = renderer.render;
  const tag = document.getElementById('pitch-tag'), bounds = tag.getBoundingClientRect.bind(tag);
  let measured = 0;
  renderer.render = () => camera.updateMatrixWorld();
  tag.getBoundingClientRect = () => { measured++; return bounds(); };
  try {
    for (let i = 0; i < 12; i++) render();
  } finally {
    renderer.render = drawScene;
    delete tag.getBoundingClientRect;
  }
  return measured;
}

export async function fieldSpotSpec({ go, evaluate, changeSize, shot, call, until, testPage }) {
  const failed = [];
  const row = (name, ok, value) => {
    console.log('FIELD SPOT ' + (ok ? 'PASS ' : 'FAIL ') + name + (value === undefined ? '' : ' | ' + JSON.stringify(value)));
    if (!ok) failed.push(name);
  };
  const run = (fn, ...args) => evaluate('(' + fn + ')(' + args.map(arg => JSON.stringify(arg)).join() + ')');
  const nextFrame = () => evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))');
  const layout = async () => { await nextFrame(); return run(fieldLayout); };
  const tap = async selector => {
    const [x, y] = await evaluate('(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector(' + JSON.stringify(selector) + ').getBoundingClientRect())');
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const closeCard = async () => {
    await tap('#cards [data-do=close]');
    await until(() => evaluate('!proof.playerCards.open'), 'The player card stayed open');
  };
  // In the derby his name opens the hitter's sheet. Its way out throws a pitch; the level change brings Ready back, as above.
  const closeSheet = async () => {
    await tap('#hitter-sheet [data-do=in]');
    await until(() => evaluate('!proof.stepOut.open'), "The hitter's sheet stayed open");
    await evaluate('kit.stop();proof.selectLevel()');
  };
  const takeControl = value => evaluate('localStorage.setItem("count.batting-controls",' + JSON.stringify(value) + ')');

  const cardsOnly = process.argv.includes('--cards-only');
  const openField = async (mode, asOwner) => {
    await go(`${testPage}?mode=${mode}&level=mlb&seed=field-spot&aim=tap`, { asOwner });
    await evaluate('proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)');
  };
  const openCard = async (name, player, close, assigned) => {
    const selector = `#${player}-card`, want = await evaluate(`document.querySelector('${selector} b').textContent`);
    await tap(selector);
    const title = await evaluate('document.querySelector("#cards[open] .front h2, #hitter-sheet[open] .shot h2")?.textContent ?? null');
    row(`${name} tapping ${player} opens their card`, title === want && (!assigned || want === assigned), { title, want, assigned });
    if (title) await close();
  };
  const duringPitch = stage => ['windup', 'flight'].includes(stage.phase) && stage.shown.join() === 'batter,pitcher'
    && stage.batterDisabled && stage.pitcherDisabled && stage.batterPassThrough && stage.pitcherPassThrough;

  // Keep the daily assignment. The harness normally puts the practice arm on the mound.
  await changeSize(390, 844, 2);
  await go(testPage, { daily: true });
  await tap('#main-modes [data-group=swing]');
  await tap('#swing-picker [data-length="3"] [data-do=preview]');
  await evaluate('document.querySelector("#swing-preview [data-do=start]").scrollIntoView({block:"nearest"})');
  await tap('#swing-preview [data-do=start]');
  await evaluate('proof.showReadyCards()');
  const assigned = await evaluate('proof.game.counted && proof.mound.arm.man?.name'), daily = await layout();
  row('the counted pitcher is named and available between pitches', !!assigned && daily.phase === 'ready' && !daily.pitcherDisabled && daily.inset && daily.pillsAtEdges, { assigned, daily });
  await openCard('counted', 'pitcher', closeCard, assigned);
  await tap('#action');
  await evaluate('kit.stop()');
  const dailyPitch = await layout();
  row('both counted cards let taps through during a pitch', duringPitch(dailyPitch), dailyPitch);

  // A phone held sideways: the field is short, so the cards would lie over the pitch (S3). They come back after it.
  const SIDEWAYS_PITCHES = 6;
  if (!cardsOnly) for (const [w, h] of [[844, 340], [568, 320]]) {
    await changeSize(w, h, 2);
    for (const mode of ['live', 'derby']) {
      await openField(mode, true);
      const thrown = [];
      for (let i = 0; i < SIDEWAYS_PITCHES; i++) thrown.push(await run(ballUnderPanels));
      row(`${w}x${h}-${mode} from the release to the plate the ball is never under a panel`, thrown.every(p => p.pictures === p.all && p.covered === 0), thrown);
      await evaluate('proof.selectLevel()');
      const between = await layout();
      row(`${w}x${h}-${mode} the player cards are back after the pitch`, between.phase === 'ready' && between.shown.join() === 'batter,pitcher', between.shown);
    }
  }

  for (const [w, h] of [[390, 844], [360, 640], [412, 694]]) {
    if (cardsOnly && w !== 390) continue;
    await changeSize(w, h, 2);
    for (const control of ['tap', 'hold']) {
      for (const [hitting, mode] of [['standard', 'live'], ['standard', 'derby'], ['new', 'live'], ['new', 'derby']]) {
        if (cardsOnly && (control !== 'tap' || hitting !== 'standard')) continue;
        const name = `${w}x${h}-${mode}-${control}-${hitting}`;
        const capture = state => !cardsOnly && shot(`field-spot-${name}-${state}`);
        await go(testPage + '?mode=slow&level=mlb');
        await takeControl(control);
        // The page as the owner gets it has Standard hitting. It also aims his taps, so the address asks for taps he aims himself.
        await openField(mode, hitting === 'standard');
        const hint = await layout();
        await capture('hint');
        await tap('#action');
        await evaluate('kit.stop()');
        const firstPitch = await layout();
        // A level change can get back to Ready even before completing the first at-bat or round.
        await evaluate('proof.selectLevel()');
        const ready = await layout();
        await capture('ready');
        if (w === 360) {
          const faults = await run(pillPairs);
          row(`${name} every camera and approach label fits its edge in one row`, !faults.length, faults);
        }
        await openCard(name, 'batter', mode === 'live' ? closeCard : closeSheet);
        if (!cardsOnly) {
          await tap('#camera-pill');
          row(`${name} Camera menu takes hits over a player card`, await run(menuOverSpot, 'camera-menu', '#batter-card'));
          await tap('#camera-pill');
          if (mode === 'live') {
            await tap('#approach-pill');
            row(`${name} Approach menu takes hits over a player card`, await run(menuOverSpot, 'approach-menu', '#batter-card'));
            await tap('#approach-pill');
          }
        }
        await tap('#action');
        await evaluate('kit.stop()');
        const pitch = await layout();
        for (let i = 0; i < 8; i++) {
          if (await run(stepIntoPlay) || i === 7) break;
          await evaluate('if (proof.game.result.terminal) proof.nextAtBat(); proof.startPitch(); kit.stop()');
        }
        const play = await layout();
        if (play.phase === 'play') {
          await evaluate('kit.finish();proof.derbyMode.cancel()');
          // The shake of a hard Derby hit runs on the page's clock and is over before a real play ends; a stepped one gets here sooner.
          await until(() => evaluate('proof.derbyMode.shake(performance.now()) === null'), 'The camera kept shaking');
          await evaluate('proof.render()');
        }
        const review = await layout();
        const stages = { hint, firstPitch, ready, pitch, play, review };
        row(`${name} the hint, cards and result take turns in the same spot`,
          hint.phase === 'ready' && hint.title === (control === 'hold' ? 'Hold to load, let go to swing' : 'Tap to aim and swing')
          && hint.shown.join() === 'panel' && hint.passThrough && ready.phase === 'ready' && ready.shown.join() === 'batter,pitcher' && !ready.batterDisabled
          && ready.pitcherDisabled === (mode === 'live') && ready.pitcherPassThrough === ready.pitcherDisabled
          && [firstPitch, pitch].every(duringPitch)
          && play.phase === 'play' && play.shown.length === 0 && review.phase === 'review' && review.title === review.result
          && review.shown.join() === 'panel,pitchTag,tapTag' && review.passThrough
          && Object.values(stages).every(stage => stage.inset && stage.pillsAtEdges), stages);
        if (cardsOnly) continue;
        await capture('review');
        await tap('#camera-pill');
        row(`${name} Camera menu takes hits over the result`, await run(menuOverSpot, 'camera-menu', '#feedback'));
        row(`${name} canvas bounds and backing pixels are identical across all phases`, ready.viewport.join() === [w, h].join()
          && Object.values(stages).every(stage => stage.canvas.join() === ready.canvas.join()),
        Object.fromEntries(Object.entries(stages).map(([key, stage]) => [key, stage.canvas])));
        row(`${name} swing shows both tags and leaders clear of the baseball, with one spoken description`,
          review.clearBall && review.leaders.every(Boolean) && review.tagPassThrough && review.tagsSilent
          && review.tags[0].match(/\d+\.\d$/) && review.tags[1].startsWith(control === 'hold' ? 'Auto aim ' : 'Tap ')
          && review.speaks.includes(review.tags[0] + ' mph.') && review.speaks.includes(review.tags[1].replace(/ in$/, ' inches.')), review);
        row(`${name} contact numbers and swing timing are in the shared card`, review.hitting === hitting && review.contact && review.timing
          && review.numbers.join() === review.expectedNumbers.join() && (mode === 'derby' ? !review.swingType : !!review.swingType), review);
        if (w === 360 && mode === 'live') row(`${name} the scoreboard has equal left and right clearance`,
          review.scorePadding.every(gap => gap >= 10) && Math.abs(review.scorePadding[0] - review.scorePadding[1]) < 1, review.scorePadding);
        // In play the camera has left the plate to follow the ball, so the zone is not something to keep clear.
        const collisions = Object.entries(stages).flatMap(([key, stage]) => stage.overlap
          .filter(pair => !pair.includes('strikeZone') || key !== 'play' && !pair.some(name => name.endsWith('Tag'))).map(pair => [key, ...pair]));
        row(`${name} field overlays clear the zone, the pills and each other`, collisions.length === 0,
          { collisions, strikeTop: review.strikeTop, panelBottom: review.panelBottom });
        if (w === 360 && control === 'tap') {
          await tap('#camera-pill');
          if (mode === 'live') {
            await nextFrame();
            const measures = await run(stillReview);
            row(`${name} a still review reuses the tag positions`, measures === 0, measures);
          }
          await evaluate('proof.selectCamera("B")');
          const wide = await layout();
          row(`${name} switching cameras repositions both tags`, wide.clearBall
            && wide.leaders.every((d, i) => d && d !== review.leaders[i]), wide.leaders);
          await changeSize(w, h + 24, 2);
          const resized = await layout();
          row(`${name} resizing repositions both tags`, resized.clearBall
            && resized.leaders.every((d, i) => d && d !== wide.leaders[i]), resized.leaders);
          await changeSize(w, h, 2);
          await evaluate('proof.selectCamera("A")');
          await run(moveReviewMarks);
          const edge = await run(edgeArrows);
          row(`${name} both offscreen swing marks have outward arrows at their nearest edges`, edge.every(Boolean), edge);
          row(`${name} marks behind the Look around camera have no tags or leaders`, await run(lookAway));
          await evaluate('proof.selectCamera("B")');
          await run(takeOutside);
          const taken = await layout(), arrows = await run(edgeArrows);
          row(`${name} a take shows its edge arrow and a title with no numbers or timing`, arrows[0] && !arrows[1]
            && taken.shown.join() === 'panel,pitchTag' && !taken.numbers.length && !taken.timing, taken);
          await run(swingAndMiss);
          const missed = await layout();
          row(`${name} a miss keeps both tags and timing and omits the contact numbers`,
            !missed.contact && missed.timing && !missed.numbers.length && missed.shown.join() === 'panel,pitchTag,tapTag'
            && missed.leaders.every(Boolean), missed);
        }
      }
    }
  }
  if (failed.length) throw Error('Field spot failed: ' + failed.join('; '));
}

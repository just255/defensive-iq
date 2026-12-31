// The drawn man in the page, at the plate and on the bases. Run with node shoot.mjs drawn-batter. Its rows, by their number in the test plan:
//   C5   from 2 m off the plate he is the man on the bases, before that the man at the plate: never both or neither, in every picture of a hit
//   C24  nothing of him is built or painted during a pitch, however the page was opened
//   C30  in the derby he stays in the box, and behind the menu he is not seen
//   C31  each of the nine hitters wears the saved look, at the plate and on the bases
//   C32  dressPlayer() puts on a new look between pitches and refuses during one
//   C42  the shadows of his feet are under them while he is at the plate, and gone from there when he is not
//   C43  as the page opens he is as large as he is made: he is dressed after the field and the batter have their places
// NOTES-tests.md tells how each row was seen to fail.
import { DERBY_HOMER_TAP, TAPS as DERBY_TAPS } from './derby-rows.mjs';
import { needNames, runInPage } from './results-spec.mjs';

const SIZES = [[390, 844], [412, 807]];
const NAMES = ['game', 'hitter', 'runners', 'renderer', 'scene', 'camera', 'screen', 'TL', 'THREE', 'order', 'newGame', 'nextAtBat', 'derbyMode',
  'dressPlayer', 'PITCH_TYPES', 'FASTBALL_MPH', 'CONTACT_POSE_MS', 'DISPLAY_HZ', 'turf'];
// Two looks that differ from each other and from the default one in body and in color.
const SAVED = { preset: 'stocky', sizes: { forearmGirth: .75 }, skin: 'deep', jersey: 'navy', cap: 'gold', battingBase: 'red', shoeBase: 'royal' };
const OTHER = { preset: 'tall', skin: 'fair', jersey: 'maroon' };
// What readMan() finds on a man in SAVED, the sizes in millimeters. Typed, never taken from the players' module, which has to draw him so. In the default
// look it is e59a65, fff2d5, 25867c, 20262b, fffbeb, 393, 98 and 413; a stocky man whose own forearms are not saved has 109.
const SAVED_DRAWN = { skin: '633d2a', jersey: '1d3557', helmet: 'f1b75b', gloves: 'b3413c', shoes: '2b5fb3', chest: 423, forearm: 87, shin: 385 };
// Off the ball's crossing, inches, and off its best moment, ms. A homer in a game needs Power and Fly ball. The derby has its own two that stay in the
// park: after a few homers in a row the ball is on fire, and then every tap is a homer. `out` is a late fly, caught 3 times in 4: of `other` only 1 in 9 is an out.
const TAPS = { homer: [DERBY_HOMER_TAP], out: [{ dy: -3, ms: 30 }], other: [{}, { ms: 12 }, { dy: .5 }, { ms: -14, dy: .3 }, { ms: 16, dy: .4 }, { dy: 2.5, ms: -20 }],
  derbyOther: [DERBY_TAPS.ground, DERBY_TAPS.caught] };

// Page side. Puts `window.him` in the page: it looks at him in every picture the page draws, and plays a pitch a frame at a time. The pictures
// themselves are not drawn, only him.draw() draws one.
function watchHim() {
  const { game, hitter, runners, renderer, scene, camera, screen, TL, THREE, order, derbyMode } = proof;
  const SWAP_M = 2, ALONG = .98, MOST_FRAMES = 6000, drawing = renderer.render, prints = new WeakMap();
  const gameNow = () => document.body.hasAttribute('data-menu') ? 'menu' : document.body.dataset.game;
  const figures = () => ({ plate: hitter.drawn?.group, bases: runners[0].children[0] });
  const inView = figure => {
    for (let one = figure; one !== scene; one = one.parent) if (!one?.visible) return false;
    let meshes = 0;
    figure.traverseVisible(one => { if (one.isMesh) meshes++; });
    return meshes > 0;
  };
  // The shapes and colors of what he wears, as a short text. Each geometry is read once.
  const printOf = geometry => {
    if (!prints.has(geometry)) {
      let sum = 2166136261;
      for (const name of ['position', 'color']) {
        const { array } = geometry.attributes[name];
        for (const bits of new Uint32Array(array.buffer, array.byteOffset, array.length)) sum = Math.imul(sum ^ bits, 16777619);
      }
      prints.set(geometry, `${geometry.attributes.position.count}-${(sum >>> 0).toString(16)}`);
    }
    return prints.get(geometry);
  };
  const wearing = (...parts) => { const all = []; for (const part of parts) part.traverse(one => { if (one.isMesh) all.push(printOf(one.geometry)); }); return all.join(' '); };
  const looksNow = () => { const { plate, bases } = figures(); return { plate: wearing(plate), bases: wearing(bases) }; };

  const manIn = figure => { let man; figure.traverse(one => { if (one.isSkinnedMesh) man = one; }); return man; };
  const jointAt = (man, name) => man.skeleton.bones.find(bone => bone.name === name).getWorldPosition(new THREE.Vector3());
  // The colors seen on some of his parts and three of his sizes, read off his mesh and its painted canvases: see SAVED_DRAWN.
  function readMan(man) {
    const { geometry, material, skeleton } = man, { position, color, uv, skinIndex, skinWeight } = geometry.attributes, corners = {}, plain = new THREE.Color();
    for (const { start, count, materialIndex } of geometry.groups) {
      const canvas = material[materialIndex].map?.image, painted = !!canvas;
      const pixels = canvas?.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      const pixelAt = (share, size) => Math.min(size - 1, Math.max(0, Math.floor(share * size)));
      for (let n = start; n < start + count; n++) {
        const joint = skeleton.bones[skinWeight.getX(n) < .5 ? skinIndex.getY(n) : skinIndex.getX(n)].name;
        const at = painted && 4 * (pixelAt(1 - uv.getY(n), canvas.height) * canvas.width + pixelAt(uv.getX(n), canvas.width));
        const seen = painted ? [...pixels.subarray(at, at + 3)].map(part => part.toString(16).padStart(2, '0')).join('') : plain.fromBufferAttribute(color, n).getHexString();
        (corners[joint] ??= []).push({ seen, painted, x: position.getX(n), y: position.getY(n) });
      }
    }
    const most = list => { const counts = {}; for (const { seen } of list) counts[seen] = (counts[seen] ?? 0) + 1; return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'none'; };
    const paintOn = joint => most(corners[joint].filter(({ painted }) => painted)), mm = meters => Math.round(1000 * meters);
    const wide = joint => { const xs = corners[joint].map(({ x }) => x); return mm(Math.max(...xs) - Math.min(...xs)); };
    return { skin: most(corners['elbow.L']), jersey: most(corners.chest), helmet: corners.head.reduce((top, one) => one.y > top.y ? one : top).seen,
      gloves: paintOn('wrist.L'), shoes: paintOn('toe.L'), chest: wide('chest'), forearm: wide('elbow.L'), shin: mm(jointAt(man, 'knee.L').distanceTo(jointAt(man, 'ankle.L'))) };
  }

  // The turf's shadows of his feet: how many are not within UNDER_M of the ankle of the man at the plate, and how many lie within PLATE_M of home.
  const UNDER_M = .3, PLATE_M = 3;
  function shadowsNow() {
    const man = manIn(figures().plate), feet = Object.entries({ 'ankle.L': 'leadFoot', 'ankle.R': 'rearFoot' }).map(([ankle, foot]) => [jointAt(man, ankle), proof.turf.uniforms[foot].value]);
    return { astray: feet.filter(([ankle, { x, y }]) => Math.hypot(ankle.x - x, ankle.z + y) > UNDER_M).length, atPlate: feet.filter(([, { x, y }]) => Math.hypot(x, y) < PLATE_M).length };
  }

  // Where he must be in the picture that is drawn now. Once he has scored he may be at the plate or gone.
  const placesNow = () => {
    if (gameNow() === 'menu') return ['nowhere'];
    if (game.phase !== 'play' || gameNow() === 'derby') return ['plate'];
    const { pos, scored } = game.play.sample(game.play.now).runners.find(({ who }) => who === 'batter');
    return scored ? ['plate', 'nowhere'] : [TL.Field.ground_distance(pos) > SWAP_M ? 'bases' : 'plate'];
  };
  let saw, last;
  const watch = () => { saw = { pictures: 0, plate: 0, bases: 0, nowhere: 0, both: 0, wrong: 0, first: null, turnedAway: 0, shadowAstray: 0, shadowLeft: 0, looks: {}, drawn: {} }; last = null; };
  function look() {
    const seen = Object.entries(figures()).filter(([, figure]) => inView(figure)).map(([place]) => place);
    const place = seen.length > 1 ? 'both' : seen[0] ?? 'nowhere', wanted = placesNow();
    saw.pictures++;
    saw[place]++;
    if (!wanted.includes(place)) {
      saw.wrong++;
      saw.first ??= `${place} in picture ${saw.pictures}, ${game.phase}, not ${wanted.join(' or ')}`;
    }
    for (const at of seen) {
      const key = `${order.up} ${at}`, figure = figures()[at], print = wearing(figure), looks = saw.looks[key] ??= new Set();
      if (!looks.has(print)) (saw.drawn[key] ??= []).push(readMan(manIn(figure)));
      looks.add(print);
    }
    if (gameNow() !== 'menu') {
      const { astray, atPlate } = shadowsNow();
      if (seen.includes('plate')) saw.shadowAstray += astray > 0;
      else saw.shadowLeft += atPlate > 0;
    }
    if (!seen.includes('bases')) { last = null; return; }
    const { position, quaternion } = runners[0], moved = last && position.clone().sub(last);
    if (moved?.length() > .005 && moved.normalize().dot(new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion)) < ALONG) saw.turnedAway++;
    last = position.clone();
  }
  watch();
  // The day board photographs him once behind the menu, to a target of its own (page/main/day-portrait.js): only a picture drawn to the screen is seen.
  renderer.render = () => { if (renderer.getRenderTarget()) return; camera.updateMatrixWorld(); look(); };

  // A pitch on the check's clock, `hz` frames a second. With `turns` the browser gets a turn after each frame, so what waits in timers runs.
  let frame, hz, turns;
  async function step() {
    const { phase, pitch } = game;
    kit.step((phase === 'windup' ? pitch.windupAt : pitch.releaseAt) + 1000 * ++frame / hz);
    if (phase === 'windup' && game.phase !== 'windup') frame = 0;
    if (turns) await new Promise(done => setTimeout(done));
  }
  // By the button the player has. `middle` makes it a fastball down the middle.
  function start({ rate = proof.DISPLAY_HZ, withTurns = false, middle = false } = {}) {
    [frame, hz, turns] = [0, rate, withTurns];
    for (let clicks = 0; game.phase !== 'windup'; clicks++) {
      if (clicks === 2) throw new Error(`No pitch after ${clicks} clicks, ${game.phase}`);
      (gameNow() === 'slow' ? deck.querySelector('[data-do=step]') : action).click();
      kit.stop();
    }
    if (middle) Object.assign(game.pitch, { type: proof.PITCH_TYPES[0], speed: proof.FASTBALL_MPH, x: 0, y: 0, inZone: true });
  }
  // Until `stop` says so or the pitch is over. In Work the Count he swings as soon as he can.
  async function playOn(stop = () => false) {
    for (let n = 0; game.phase !== 'review' && !stop(); n++) {
      if (n === MOST_FRAMES) throw new Error(`The pitch did not end, ${game.phase}`);
      await step();
      if (gameNow() === 'slow') deck.querySelector('[data-do=swing]:enabled')?.click();
    }
    derbyMode.cancel();   // the derby's next pitch comes when the check asks for it
  }
  function tap({ dx = 0, dy = 0, ms = 0 }) {
    const { pitch } = game, aim = pitch.crossing.clone();
    aim.x += dx * .0254; aim.y += dy * .0254;
    const at = screen(aim);
    kit.tap(at.x, at.y, pitch.releaseAt + pitch.stretch * (pitch.flightMs + pitch.bestMs + ms - proof.CONTACT_POSE_MS));
  }
  async function swing(at, how) {
    start(how);
    await playOn(() => game.phase === 'flight');
    if (gameNow() !== 'slow') tap(at);
  }
  function approach(hit, kind) {
    const pick = document.querySelector(`#approach-grid [data-hit=${hit}][data-swing=${kind}]`);
    pick.click();
    if (pick.getAttribute('aria-pressed') !== 'true') throw new Error(`The approach ${hit}, ${kind} was not taken`);
  }
  const KINDS = { homer: play => play.scoring === 'home_run', hit: play => play.hit && play.scoring !== 'home_run',
    out: play => !play.hit && play.ruling !== 'foul', other: play => play.scoring !== 'home_run' && play.ruling !== 'foul' };
  const made = () => ({ geometries: new THREE.BufferGeometry().id, textures: new THREE.Texture().id });   // three.js numbers them as they are made
  const since = before => { const now = made(); return Object.fromEntries(Object.keys(now).map(key => [key, now[key] - before[key] - 1])); };
  const tried = work => { try { work(); return null; } catch (error) { return error.message; } };
  let before = null;   // the camera's place before a picture of him

  window.him = {
    wearing, looksNow,
    seen: () => ({ ...saw, looks: undefined, drawn: undefined }),
    // Pitches, each to a new batter with nobody on, until one ends as `kind` says; that one stops when he is seen `pictures` times on the bases, or
    // `seconds` after contact.
    async until({ kind, taps, power, pictures = Infinity, seconds = Infinity }) {
      for (let n = 0; n < 24; n++) {
        proof.nextAtBat(true);
        if (gameNow() === 'live') approach(power ? 'fly' : 'line', power ? 'power' : 'normal');
        watch();
        await swing(taps[n % taps.length], { middle: gameNow() === 'live' });
        const { play } = game;
        if (play && KINDS[kind](play)) {
          await playOn(() => saw.bases >= pictures || game.phase === 'play' && play.now - play.t_contact >= seconds);
          return { pitches: n + 1, scoring: play.scoring };
        }
        kit.finish(); derbyMode.cancel();
      }
      throw new Error(`No ${kind} in 24 pitches`);
    },
    async finish() { await playOn(); return him.seen(); },
    drawnNow() { const { plate, bases } = figures(); return { plate: readMan(manIn(plate)), bases: readMan(manIn(bases)) }; },
    // The page's first pitch: how much was made in it, and how much dressing him makes, which shows that the count works.
    async firstPitch(at) {
      if (game.pitch) throw new Error('A pitch was thrown before the first one');
      if (gameNow() === 'live') approach('fly', 'power');
      const worn = figures(), from = made();
      watch();
      await swing(at, { withTurns: true, middle: gameNow() === 'live' });
      await playOn();
      const inPitch = since(from), same = Object.entries(figures()).every(([place, figure]) => figure === worn[place]), again = made();
      proof.dressPlayer();
      hitter.drawn.finishPaint();
      return { game: gameNow(), inPitch, same, dressing: since(again), swung: !!game.swing, bases: saw.bases, pictures: saw.pictures };
    },
    async menuPictures(most) {
      watch();
      for (const from = performance.now(); saw.pictures < most && performance.now() - from < 10000;) await new Promise(requestAnimationFrame);
      return { game: gameNow(), ...him.seen() };
    },
    // The nine in turn, until each was seen at the plate and on the bases, with what each wore there.
    async nine(taps) {
      Object.assign(order, { pinned: null });
      proof.newGame(); proof.nextAtBat(true); approach('line', 'normal'); watch();
      let pitches = 0;
      const slots = Array.from(Lineup.PLAYERS, (_, slot) => slot), all = slots.flatMap(slot => [`${slot} plate`, `${slot} bases`]);
      for (; pitches < 200 && !all.every(key => saw.looks[key]); pitches++) {
        await swing(taps[pitches % taps.length], { rate: 10 });
        await playOn();
      }
      return { pitches, looks: Object.fromEntries(all.map(key => [key, [...saw.looks[key] ?? []]])), drawn: Object.fromEntries(all.map(key => [key, saw.drawn[key] ?? []])) };
    },
    // `saves` are two texts for storage: he is dressed as the first before a pitch, asked to change to the second in each part of it, and changed after it.
    async dressing(key, saves, homer) {
      const out = { said: {}, looks: {} }, dress = () => tried(proof.dressPlayer), ask = when => { out.said[when] = dress(); out.looks[when] = looksNow(); };
      proof.nextAtBat(true); approach('fly', 'power');
      localStorage.setItem(key, saves[0]);
      ask('ready');
      localStorage.setItem(key, saves[1]);
      start({ middle: true });
      ask('windup');
      await playOn(() => game.phase === 'flight');
      ask('flight');
      tap(homer);
      await playOn(() => game.phase === 'play');
      if (game.phase !== 'play') throw new Error('No ball in play to dress him in');
      ask('play');
      await playOn();
      ask('review');
      proof.nextAtBat(true); watch();
      await swing(homer, { middle: true });
      await playOn();
      return { ...out, after: him.seen() };
    },
    // What is on the canvas after this is a picture of him on the bases from near by, or of the game's own camera. back() gives the camera back.
    draw(near) {
      before = { position: camera.position.clone(), quaternion: camera.quaternion.clone() };
      if (near) {
        const { position, quaternion } = runners[0];
        camera.position.set(3, 1.5, 4).applyQuaternion(quaternion).add(position);
        camera.lookAt(position.x, .95, position.z);
        camera.updateMatrixWorld();
      }
      drawing.call(renderer, scene, camera);
    },
    back() { camera.position.copy(before.position); camera.quaternion.copy(before.quaternion); camera.updateMatrixWorld(); },
  };
}

// Page side. A save with `changes` to the default look: its text for storage, and what he wears in it, from the module itself and not from the page's own dressing.
async function saveWith(changes) {
  const { DEFAULT_LOOK, SAVE_KEY, SAVE_VERSION, atPlate, batFigure, makeRunnerFigure, onBases, toText } = await import(new URL('player/player.mjs', location.href).href);
  const look = { ...DEFAULT_LOOK, ...changes }, makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const man = makeRunnerFigure({ look: onBases(look), paint: { width: 1, makeCanvas } }), bat = batFigure(atPlate(look));
  const looks = { plate: him.wearing(man.group, bat.mesh), bases: him.wearing(man.group) };
  man.remove(); bat.remove();
  return { key: SAVE_KEY, text: JSON.stringify({ version: SAVE_VERSION, active: 'a', players: [{ id: 'a', name: 'Player 1', number: 7, bats: 'R', look: toText(look) }] }), looks };
}

export async function drawnBatterSpec({ go, evaluate, changeSize, shot, testPage }) {
  const failed = [];
  const row = (name, ok, value) => {
    console.log(`DRAWN BATTER ${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(value)}`);
    if (!ok) failed.push(name);
  };
  const run = (name, ...args) => evaluate(`him.${name}(${args.map(arg => JSON.stringify(arg)).join()})`);
  const open = async query => {
    await go(testPage + query);
    await needNames(evaluate, NAMES);
    await runInPage(evaluate, watchHim);
  };
  const picture = async (name, near) => { await run('draw', near); await shot(`drawn-batter-${name}`); await run('back'); };
  const right = ({ pictures, wrong, both, turnedAway }) => pictures > 0 && wrong === 0 && both === 0 && turnedAway === 0;
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const equal = (one, other) => one.plate === other.plate && one.bases === other.bases;

  async function fromMenu(index, size, firstPitch) {
    // An address opened before in this tab may come back with a mode in its history, so each menu has an address of its own.
    // The menu's address names no hitting and no aim, and the pitches after it are swung with New by taps he aims, which hit the ball where
    // the page's own aim could miss it: the phone has both saved.
    await evaluate('localStorage.setItem("count.hitting","new");localStorage.setItem("count.aim","tap")');
    await open(`?v=${index + 1}`);
    const hidden = async when => { const saw = await run('menuPictures', 10); row(`C30 ${size} behind the menu he is hidden, ${when}`, saw.game === 'menu' && saw.pictures >= 10 && saw.nowhere === saw.pictures, saw); };
    await hidden('as the page opens');
    await click('#main-modes [data-group=swing]');
    await click('#swing-modes:not([hidden]) [data-mode=live]');
    await firstPitch('from the menu');
    await click('#to-menu');
    await hidden('back from a game');
    await evaluate('localStorage.removeItem("count.hitting");localStorage.removeItem("count.aim")');
  }

  for (const [index, [width, height]] of SIZES.entries()) {
    const size = `${width}x${height}`, address = mode => `?mode=${mode}&level=mlb&seed=drawn-batter`;
    const firstPitch = async how => {
      const saw = await run('firstPitch', DERBY_HOMER_TAP), { inPitch, dressing, same, swung, bases } = saw;
      // Where a runner is seen, he has to be seen in the pitch that is counted.
      const ran = saw.game === 'derby' ? bases === 0 : saw.game === 'slow' || bases > 0;
      row(`C24 ${size} nothing is built or painted in the first pitch, ${how}`, same && swung && ran && !inPitch.geometries && !inPitch.textures
        && dressing.geometries > 0 && dressing.textures > 0, saw);
    };
    await changeSize(width, height);

    await open(address('live'));
    const save = await runInPage(evaluate, saveWith, SAVED), other = await runInPage(evaluate, saveWith, OTHER);
    const plain = await runInPage(evaluate, saveWith, {});
    if (new Set([save, other, plain].flatMap(({ looks }) => [looks.plate, looks.bases])).size !== 6) throw Error('The looks to tell apart are alike');
    await evaluate(`localStorage.setItem(${JSON.stringify(save.key)}, ${JSON.stringify(save.text)})`);

    if (process.argv.includes('--menu-only')) {
      await fromMenu(index, size, firstPitch);
      continue;
    }
    await open(address('live'));
    // Before the first pitch, as that ends with dressing him again.
    const opened = await run('drawnNow'), typed = JSON.stringify(SAVED_DRAWN);
    row(`C43 ${size} he is as large as he is made, in his saved colors, as the page opens`, [opened.plate, opened.bases].every(man => JSON.stringify(man) === typed), opened);
    await firstPitch('?mode=live');
    for (const [kind, taps, pictures] of [['homer', TAPS.homer, 90], ['hit', TAPS.other, 40], ['out', TAPS.out, 40]]) {
      const told = await run('until', { kind, taps, power: kind === 'homer', pictures });
      await picture(`${size}-${kind}`, true);
      const saw = await run('finish');
      row(`C5 ${size} batter to runner, ${kind}`, right(saw) && saw.plate > 0 && saw.bases >= pictures, { ...told, ...saw });
      const { plate, bases, shadowAstray, shadowLeft } = saw;
      row(`C42 ${size} his feet have their shadows at the plate and leave none there, ${kind}`, plate > 0 && bases >= pictures && !shadowAstray && !shadowLeft, { plate, bases, shadowAstray, shadowLeft });
    }
    const nine = await run('nine', TAPS.other), strange = Object.entries(nine.looks).filter(([key, worn]) => worn.length !== 1 || worn[0] !== save.looks[key.split(' ')[1]]);
    row(`C31 ${size} all nine hitters wear the saved look`, Object.keys(nine.looks).length === 18 && !strange.length, { pitches: nine.pitches, strange, saved: save.looks });
    const off = Object.entries(nine.drawn).filter(([, men]) => men.length !== 1 || JSON.stringify(men[0]) !== typed);
    row(`C31 ${size} all nine hitters are drawn in the colors and sizes of the save`, Object.keys(nine.drawn).length === 18 && !off.length, { off: off.slice(0, 3), of: off.length, typed: SAVED_DRAWN });
    const { said, looks, after } = await run('dressing', save.key, [other.text, save.text], DERBY_HOMER_TAP);
    const during = ['windup', 'flight', 'play'];
    row(`C32 ${size} dressPlayer() works between pitches`, !said.ready && equal(looks.ready, other.looks) && !said.review && equal(looks.review, save.looks) && right(after) && after.bases > 0,
      { ready: said.ready ?? 'done', review: said.review ?? 'done', after });
    row(`C32 ${size} dressPlayer() refuses during a pitch and changes nothing`, during.every(when => /between pitches/.test(said[when]) && equal(looks[when], other.looks)),
      Object.fromEntries(during.map(when => [when, said[when] ?? 'nothing thrown'])));

    await open(address('slow'));
    await firstPitch('?mode=slow');

    await open(address('derby'));
    await evaluate('proof.newGame(); proof.nextAtBat(true)');   // go() put the practice arm on the mound, not the derby's
    await firstPitch('?mode=derby');
    for (const [kind, name, taps] of [['homer', 'a homer', TAPS.homer], ['other', 'another ball in play', TAPS.derbyOther]]) {
      const told = await run('until', { kind, taps, seconds: .8 });
      if (kind === 'homer') await picture(`${size}-derby-homer`, false);
      const saw = await run('finish');
      row(`C30 ${size} he stays in the box in the derby, ${name}`, right(saw) && saw.plate === saw.pictures, { ...told, ...saw });
    }

    await fromMenu(index, size, firstPitch);
  }
  if (failed.length) throw Error(`drawn-batter failed: ${failed.join('; ')}`);
}

// The parks in the game, in a browser, as a phone's touches find them. node shoot.mjs park [--base=<folder>] [--rows=T3,T7]
// `--base` names another copy of the page (its index.html): T18 compares What's New and the version's numbers with it. Without it that
// comparison is not made, and says so. T4 stands last: it plays 200 swings in every park, and tells which of their balls are seen going through a wall.
// `--full` runs T11 at the speed test's full length, about two minutes, begun by its address.
import { createServer } from 'node:http';
import { once } from 'node:events';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { PARKS } from './park/parks.mjs';
import { SEEN_KEY } from './news-spec.mjs';
import { RESULT_NAMES, needNames, option, playSwings, runInPage, swingList } from './results-spec.mjs';

const WIDE = 412, TALL = 807;
const DIRECT = 180, LOOP = 20, SPARE = 100;       // swings a park, as playSwings plays them; a pitch too far outside for a tap is a take
const LEVEL = 'mlb';
const PICKS = PARKS.map(({ id }) => id);
const CDN = 'https://cdn.jsdelivr.net/';          // where both pages load three from
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const PROOF = /window\.proof=\{.*\};(?=document\.body\.dataset\.loaded=)/;
const PRIVATE = /private test/i;                  // words of the time before 0.74, which nobody may read any more
const SPEED = '?speed=1';
export const PARK_FILE = 'park/park.mjs';
// What the speed test must say it did, in this order, both times.
export const TIMED = ['First time', 'Second time'].flatMap(time => PARKS.flatMap(({ name }) => ['batting', 'look around', 'ball hit', 'crowd cheers'].map(part => `${time}, ${name}, ${part}`)));
const SHORT_S = 1.2;                              // a part of the speed test, in every row but the full run: a frame of the software drawing takes up to about 170 ms, and a gap counts only 300 ms into a part
const GAP_FROM_MS = 300;                          // the earliest a gap that counts can begin in its part

// ---- The speed test's text ----
const timesThere = (rows, parts) => parts.map(part => ({ part, times: rows.filter(row => row.part === part).length })).filter(({ times }) => times !== 1).map(({ part, times }) => `${part}: there ${times} times`);
const inOrder = (rows, parts) => rows.map(({ part }) => part).join() === parts.join();
// What is wrong with the longest gaps: each of `parts` once and in order, with when it began, our own ms, those outside, and a step with its ms.
function gapFaults(gaps, parts) {
  const isGap = cells => {
    const [, began, step] = cells.match(/^(\d+) +\d+\.\d +\d+\.\d +(\S+) \d+\.\d$/) ?? [];
    return Number(began) >= GAP_FROM_MS && step !== 'none';   // `none`: no step was marked
  };
  const faults = [...timesThere(gaps, parts), ...gaps.filter(({ cells }) => !isGap(cells)).map(({ part, cells }) => `${part}: ${cells}`)].map(fault => `longest gap, ${fault}`);
  return inOrder(gaps, parts) ? faults : [...faults, 'the longest gaps in another order'];
}
// Its two tables, each row { park, part, cells }: the numbers of every part, and the longest gap of each of `parts` that was run, with what is wrong there.
export function readSpeedTest(text, parts) {
  const numbers = [], gaps = [];
  let time = '', park = '', rows = numbers;
  for (const line of text.split('\n')) {
    if (/^(First|Second) time/.test(line)) [time, rows] = [line.match(/^\w+ time/)[0], numbers];
    else if (time && /^Longest gap/.test(line)) rows = gaps;
    else if (time && /^\S/.test(line)) park = line;
    else if (time && line) rows.push({ park, part: `${time}, ${park}, ${line.slice(1, 14).trim()}`, cells: line.slice(14).trim() });
  }
  return { numbers, gaps, faults: gapFaults(gaps, parts) };
}

// ---- In the page ----
const parkOn = () => ({ id: proof.parkScene.shown?.id ?? null, name: proof.parkScene.shown?.name ?? null, isDrawn: !!proof.parkScene.on && proof.parkScene.on.object.parent === proof.scene, lacksCity: !!proof.parkCity?.isMissing });
const settingsClosed = () => !document.getElementById('settings-sheet').open && !history.state?.settings;
const isShown = selector => [...document.querySelectorAll(selector)].some(each => each.getClientRects().length > 0);
const inMenu = () => document.body.hasAttribute('data-menu');
const buttonAt = selector => {
  const button = [...document.querySelectorAll(selector)].find(each => each.getClientRects().length > 0 && !each.disabled);
  if (!button) return null;
  button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const box = button.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2, top = document.elementFromPoint(x, y);
  return { x, y, covered: button.contains(top) ? null : top?.id || top?.className || top?.tagName || 'the edge of the screen' };
};
// How many triangles the batting view has with the park that is on.
function battingTriangles() {
  proof.selectCamera('A');
  proof.render();
  return proof.renderer.info.render.triangles;
}
// Everything a change of park must leave alone: what is saved, the settings, and the game as it stands.
function kept() {
  const { game, fullGame, derbyMode, order } = proof, saved = Object.entries({ ...localStorage }).filter(([key]) => key !== 'count-park').sort();
  const settings = [...document.querySelectorAll('#settings-sheet :is(select, input, [aria-pressed])')].filter(({ id }) => id !== 'pick-park').map(each => [each.id, each.value, each.getAttribute('aria-pressed')]);
  return JSON.stringify({ saved, settings, game: { phase: game.phase, balls: game.balls, strikes: game.strikes, outs: game.outs, bases: game.bases, kinds: game.kinds, pitch: game.pitchNumber, says: game.result?.text },
    full: fullGame.on ? fullGame.state : null, round: derbyMode.round, up: order.up, count: document.getElementById('count').textContent });
}
// Steps the pitch on its way until he may choose (`open`) or until it is over. The derby would throw its next one by itself: here it waits.
function stepPitch(moment) {
  const { game } = proof, MOST_MS = 60000, reached = { open: () => document.querySelector('#deck [data-do=swing]')?.disabled === false, over: () => game.phase === 'review' }[moment];
  kit.stop();
  const from = Math.max(performance.now(), game.pitch.frameAt ?? 0);
  let now = from;
  while (!reached() && now - from < MOST_MS) kit.step(now += 16);
  proof.derbyMode.cancel();
  return reached();
}
// Pitches tapped on time until one is a hit, on a stepped clock, with nothing drawn: what the people's materials hold at each frame.
function crowdFrames() {
  const { game, scene, renderer, camera, screen, CONTACT_POSE_MS, DISPLAY_HZ, nextAtBat, startPitch } = proof, MOST_PITCHES = 40, MOST_FRAMES = 60 * DISPLAY_HZ;
  const people = new Set(), moved = [], clock = performance.now;
  scene.traverse(({ material }) => { for (const one of [material].flat()) if (one?.uniforms?.cheer && one.uniforms.time) people.add(one); });
  if (!people.size) throw Error('no crowd in the scene');
  const now = () => JSON.stringify([...people].map(({ uniforms: { time, cheer, still } }) => [time.value, cheer.value, still.value]));
  renderer.render = () => camera.updateMatrixWorld();
  performance.now = () => 0;
  let pitches = 0, frames = 0, after = null;
  try {
    nextAtBat(true);
    while (!after && pitches < MOST_PITCHES) {
      if (game.result?.terminal) nextAtBat();
      startPitch();
      kit.stop();
      pitches++;
      const { pitch } = game, was = now(), [[from]] = JSON.parse(was);
      let most = 0, tapped = false;
      for (let frame = 1; game.phase !== 'review'; frame++) {
        if (frame > MOST_FRAMES) throw Error('a pitch did not end');
        kit.step(1000 * frame / DISPLAY_HZ);
        if (game.phase === 'windup' || game.phase === 'flight') {
          frames++;
          if (now() !== was) moved.push(`frame ${frame}, ${game.phase}: ${now()}, not ${was}`);
        } else most = Math.max(most, JSON.parse(now())[0][1]);
        if (tapped || game.phase !== 'flight') continue;
        const at = screen(pitch.crossing);
        kit.tap(at.x, at.y, pitch.releaseAt + pitch.stretch * (pitch.flightMs - CONTACT_POSE_MS));
        tapped = true;
      }
      const [[to, end]] = JSON.parse(now());
      if (game.play?.hit) after = { cheer: most, ran: to - from, end };
    }
  } finally { performance.now = clock; }
  return { pitches, frames, moved, after };
}
// What the graphics card holds with each park on, after the first and after the last of `rounds` rounds: seen from the plate and in Look around,
// with the people by the seats behind home modeled.
function memoryOfRounds(ids, rounds) {
  const { parkScene, selectCamera, render, renderer } = proof, BY_THE_SEATS = [0, 4, 20];
  let first = null, tenth = null;
  for (let round = 0; round < rounds; round++) {
    tenth = ids.map(id => {
      parkScene.want(id);
      if (parkScene.shown?.id !== id) throw Error(`${id} did not come on`);
      selectCamera('L');
      const { on } = parkScene, far = on.triangles;
      on.near(BY_THE_SEATS);
      if (!(on.triangles > far)) throw Error(`${id}: nobody was modeled`);
      render();
      selectCamera('A');
      render();
      const { geometries, textures } = renderer.info.memory;
      return { geometries, textures };
    });
    first ??= tenth;
  }
  return { first, tenth };
}
// Look around by the seats, everyone far, and the finger's place on the field. `far`: the triangles of the park without a modeled person.
function bySeats() {
  const { parkScene, orbit, camera, selectCamera, render, renderer, THREE } = proof, FROM_TARGET_M = 40, POLAR = 1.35, STEPS = 24;
  selectCamera('L');
  const { on } = parkScene, far = on.triangles;
  for (let step = 0; step < STEPS; step++) {
    camera.position.copy(orbit.target).add(new THREE.Vector3().setFromSphericalCoords(FROM_TARGET_M, POLAR, 2 * Math.PI * step / STEPS));
    orbit.update();
    on.near(camera.position.toArray());
    const isNear = on.triangles > far;
    on.allFar();
    if (!isNear) continue;
    render();
    const { left, top, width, height } = renderer.domElement.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2, far: on.triangles };
  }
  throw Error('nobody sits near any of these places');
}
// Where the page stands: the tab's step, the game's mode and view, the park, the menu, and the speed test's screen.
const standing = () => JSON.stringify({ step: history.state, mode: document.body.dataset.game, view: document.querySelector('[data-cam][aria-pressed=true]').dataset.cam, park: proof.parkScene.shown?.id ?? null,
  menu: document.body.hasAttribute('data-menu'), phase: proof.game.phase, running: proof.speedTest.running, screen: !document.getElementById('speed-test-screen').hidden, shut: document.querySelector('main').inert });
const saved = () => JSON.stringify(Object.entries({ ...localStorage }).sort());
const testSays = () => ({ running: proof.speedTest.running, words: document.querySelector('#speed-test-screen .says').textContent, text: document.querySelector('#speed-test-screen pre').textContent,
  over: document.getElementById('speed-test-screen').dataset.state === 'over' });
// The speed test to its end, begun by `begin` in the page: at every frame which part is on, how many pictures were drawn since the frame before, and
// what the people's materials hold; and every write to what the phone keeps.
async function watchTest(seconds) {
  const { renderer, parkScene, speedTest } = proof, draw = renderer.render, says = document.querySelector('#speed-test-screen .says'), frames = [], writes = [];
  const isWrite = ['setItem', 'removeItem', 'clear'], kept = isWrite.map(name => Storage.prototype[name]);
  isWrite.forEach((name, i) => { Storage.prototype[name] = function (...all) { writes.push(`${name} ${all[0]}`); return kept[i].apply(this, all); }; });
  let drawn = 0, id = 0;
  renderer.render = (...all) => { drawn++; return draw.apply(renderer, all); };
  const tick = at => {
    let crowd = null;
    parkScene.on?.object.traverse(({ material }) => { for (const one of [material].flat()) if (one?.uniforms?.cheer && one.uniforms.time) crowd ??= { cheer: one.uniforms.cheer.value, time: one.uniforms.time.value }; });
    frames.push({ at, part: says.textContent, drawn, crowd });
    drawn = 0;
    id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  try {
    if (seconds) await speedTest.run({ seconds });
    else await new Promise(done => { const look = () => speedTest.running ? setTimeout(look, 200) : done(); look(); });
  } finally {
    cancelAnimationFrame(id);
    renderer.render = draw;
    isWrite.forEach((name, i) => { Storage.prototype[name] = kept[i]; });
  }
  return { frames, writes };
}
// From before any script of a page on: the frames in which the page was loaded and no park stood, and those of them in which no cover lay there.
function watchField() {
  const seen = window.fieldSeen = { frames: 0, bare: 0 };
  const look = () => {
    requestAnimationFrame(look);
    if (document.body?.dataset.loaded !== 'true' || !window.proof || !document.getElementById('splash').hidden) return;
    const { parkScene } = proof;
    if (parkScene.shown) return;
    seen.frames++;
    if (!document.getElementById('park-cover').getClientRects().length) seen.bare++;
  };
  requestAnimationFrame(look);
}
// What lies over the field, as words, null for what is not there; and what watchField() counted.
function overField() {
  const words = selector => { const part = document.querySelector(selector); return part.getClientRects().length ? part.textContent.trim() : null; };
  return { cover: words('#park-cover'), line: words('#park-failed p'), shown: proof.parkScene.shown?.id ?? null, ...window.fieldSeen };
}
// What the game stands at while the cover lies there, for 900 ms at most: each state once.
async function whileCovered() {
  const states = new Set(), until = performance.now() + 900;
  while (performance.now() < until && !document.getElementById('park-cover').hidden) {
    states.add(JSON.stringify([proof.game.phase, document.body.dataset.gameScreen, document.body.dataset.playStep, proof.fullGame.state.log.length]));
    await new Promise(done => setTimeout(done, 20));
  }
  return [...states];
}
// Page side: the buttons of a park that could not be had and the menu's signs that are on the screen, and each button that lies on a sign.
function onSigns() {
  const shown = selector => [...document.querySelectorAll(selector)].filter(each => each.getClientRects().length > 0);
  const buttons = shown('#park-failed button'), signs = shown('.menu .mode');
  const meet = (a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom; };
  return { buttons: buttons.length, signs: signs.length, over: buttons.flatMap(button => signs.filter(sign => meet(button, sign)).map(sign => `${button.id} lies on ${sign.getAttribute('aria-label') ?? sign.textContent.trim()}`)) };
}
// Page side: what an at-bat offers of a pitch, and whether one was thrown (`phase`) or is asked for and waits (`waits`).
function offered() {
  const { game } = proof;
  return { ready: !document.getElementById('action').disabled, card: !document.getElementById('feedback').hidden, phase: game.phase, waits: !!game.toCome };
}
// Before any script of a page: what it says to the console is kept, for the clean-page row.
const listen = `window.parkSaid = []; for (const how of ['warn', 'error']) { const say = console[how]; console[how] = (...words) => { parkSaid.push(words.join(' ')); say.apply(console, words); }; }`;

// What the park that is on is drawn of, for a straight line to meet, by every face that has no holes: `meet(from, to)` gives the nearest face a line comes
// to, as { part, at, way: 0 at `from`, 1 at `to` }, or null. A face with holes is one of a material that is transparent or leaves out dots (alphaTest),
// as nets and halos are, or the crowd's own material, which leaves out dots too. The track is ground. A face is met only from the side it is
// drawn on, as for an eye. It runs in the page. follow-hidden.mjs of the job of 0.74 takes it too.
export function drawnPark() {
  const { scene, THREE, parkScene } = proof, LEVELS = ['field', 'seats', 'concourse', 'club', 'upper', 'roof', 'lights'], LEAF = 6;
  const parts = parkScene.on.object.children.map((part, i) => [LEVELS[i], part]);
  const hasHoles = ({ name, transparent, alphaTest }) => transparent || alphaTest > 0 || name === 'crowd';
  const spots = [], owners = [], both = [];
  scene.updateMatrixWorld();
  for (const [name, part] of parts) part.traverseVisible(mesh => {
    const { isMesh, isInstancedMesh, count, geometry, material, matrixWorld } = mesh;
    if (!isMesh || material.name === 'track' || hasHoles(material)) return;
    const { index, attributes: { position } } = geometry, corners = index?.count ?? position.count, at = new THREE.Vector3(), place = new THREE.Matrix4();
    for (let n = 0; n < (isInstancedMesh ? count : 1); n++) {
      if (isInstancedMesh) mesh.getMatrixAt(n, place);
      for (let i = 0; i < corners; i++) {
        at.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(place).applyMatrix4(matrixWorld);
        spots.push(at.x, at.y, at.z);
        if (i % 3 === 0) { owners.push(name); both.push(material.side === THREE.DoubleSide); }
      }
    }
  });
  // A tree of boxes over the faces, split in the middle of the longest side.
  const bounds = faces => {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const face of faces) for (let i = 0; i < 9; i++) { const x = spots[9 * face + i], k = i % 3; if (x < low[k]) low[k] = x; if (x > high[k]) high[k] = x; }
    return { low, high };
  };
  const branch = faces => {
    const { low, high } = bounds(faces);
    if (faces.length <= LEAF) return { low, high, faces };
    const wide = high.map((x, k) => x - low[k]), k = wide.indexOf(Math.max(...wide)), middle = face => spots[9 * face + k] + spots[9 * face + 3 + k] + spots[9 * face + 6 + k];
    faces.sort((a, b) => middle(a) - middle(b));
    const half = faces.length >> 1;
    return { low, high, two: [branch(faces.slice(0, half)), branch(faces.slice(half))] };
  };
  const tree = branch(owners.map((_, face) => face));
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const corner = (face, i) => [spots[9 * face + 3 * i], spots[9 * face + 3 * i + 1], spots[9 * face + 3 * i + 2]], less = (a, b) => a.map((x, k) => x - b[k]);
  function wayTo(face, from, along) {
    const a = corner(face, 0), one = less(corner(face, 1), a), two = less(corner(face, 2), a), p = cross(along, two), facing = dot(one, p);
    if (both[face] ? facing === 0 : facing <= 0) return Infinity;
    const s = less(from, a), u = dot(s, p) / facing, q = cross(s, one), v = dot(along, q) / facing, way = dot(two, q) / facing;
    return u < 0 || v < 0 || u + v > 1 || way < 0 || way > 1 ? Infinity : way;
  }
  return {
    faces: owners.length,
    meet(from, to) {
      const along = less(to, from), open = [tree];
      let way = Infinity, met = null;
      while (open.length) {
        const { low, high, faces, two } = open.pop();
        let near = 0, far = Math.min(1, way);
        for (let k = 0; k < 3; k++) {
          if (along[k] === 0) { if (from[k] < low[k] || from[k] > high[k]) near = Infinity; continue; }
          const a = (low[k] - from[k]) / along[k], b = (high[k] - from[k]) / along[k];
          near = Math.max(near, Math.min(a, b));
          far = Math.min(far, Math.max(a, b));
        }
        if (near > far) continue;
        if (two) open.push(...two);
        else for (const face of faces) { const there = wayTo(face, from, along); if (there < way) [way, met] = [there, face]; }
      }
      return met === null ? null : { part: owners[met], way, at: from.map((x, k) => x + way * along[k]) };
    }
  };
}

// Of `balls`, each { n, velocity, spin, at, forS } as playSwings wrote them, those whose way meets the drawn park before the rules end it, `forS` seconds
// after contact: the first face each one meets. The rules know a fence between the lines and a backstop, and no other wall. `isFence`:
// it is that fence's own face, a few cm before the line the ball bounces off, so nothing is gone through. It needs window.drawnPark.
export function throughWalls(balls) {
  const { TL, fromTL, withBattedFlight } = proof, { Ball, Air, Flight, PlayCount: { COUNT_PARK } } = TL, park = drawnPark(), PAD_M = .1, vector = xyz => new TL.Vec3(...xyz.map(Number)), met = [];
  for (const { n, velocity, spin, at, forS } of balls) {
    // In the page a ball off the bat flies by the bat's own flight, which `geometry` asks for.
    const path = withBattedFlight({ geometry: {} }, () => Ball.fly(Ball.start(vector(at), vector(velocity), vector(spin)), Air.still(), null, COUNT_PARK));
    const spots = path.slice(0, Math.floor(forS / Flight.STEP + 1e-6) + 1).map(({ pos }) => fromTL(pos).toArray());
    for (let i = 1; i < spots.length; i++) {
      const hit = park.meet(spots[i - 1], spots[i]);
      if (!hit) continue;
      const [x, y, z] = hit.at, spot = proof.toTL(new proof.THREE.Vector3(x, y, z)), deg = TL.Field.bearing_of(spot), farM = TL.Field.ground_distance(spot), fence = COUNT_PARK.solve(deg);
      met.push({ n, part: hit.part, afterS: (i - 1 + hit.way) * Flight.STEP, deg, farM, highM: y, isFence: fence > 0 && y <= COUNT_PARK.FENCE_H && Math.abs(farM - fence) < PAD_M });
      break;
    }
  }
  return met;
}

// The parks' file as one that is not to be had: its loading fails. A 404 would fail it as well, but shoot.mjs takes what the browser says of that as an
// error on the page.
export const notThere = answer => answer.setHeader('Content-Type', TYPES['.mjs']).end('throw new Error("not there");');

// The base copy, given out as shoot.mjs gives the page: with the same `proof`, and every other file from this folder.
// `send(file, give, answer)` may keep a file back or not give it.
export async function serveBase(folder, testPage, send = (file, give) => give()) {
  const page = readFileSync(join(folder, 'index.html'), 'utf8'), proof = (await (await fetch(testPage)).text()).match(PROOF)?.[0], loaded = 'document.body.dataset.loaded=';
  if (!proof || page.split(loaded).length !== 2) throw Error('The base copy could not be given the test page\'s `proof`');
  const server = createServer(({ url }, answer) => {
    const [path] = url.split('?'), file = path.replace(/^\/proof\//, '');
    if (!file) return answer.setHeader('Content-Type', TYPES['.html']).end(page.replace(loaded, () => proof + loaded));
    if (!existsSync(file)) return answer.writeHead(404).end();
    send(file, () => answer.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream').end(readFileSync(file)), answer);
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { address: `http://127.0.0.1:${server.address().port}/proof/`, close: () => server.close() };
}

export async function parkSpec({ testPage, baseUrl, pageFile, go, refresh, evaluate, call, until, untilCity, changeSize, writeOut, pageErrors }) {
  const rows = option('rows')?.split(','), base = option('base'), site = `${baseUrl}/site/`, failed = [];
  const run = (fn, ...args) => runInPage(evaluate, fn, ...args);
  let count = 0;
  async function row(id, what, body) {
    if (rows && !rows.includes(id)) return;
    count++;
    const errors = pageErrors();
    let faults, saw = '';
    try { [faults, saw] = await body(); } catch (error) { faults = [`stopped: ${error.message.split('\n')[0]}`]; }
    if (pageErrors() !== errors) faults.push('an error on the page');
    console.log(`PARK ${faults.length ? 'FAIL' : 'PASS'} ${id} ${what} | ${[...faults, saw].filter(Boolean).join('; ')}`);
    if (faults.length) failed.push(id);
  }

  // ---- The hands ----
  async function tap(selector, then, ...args) {
    let at = null;
    const isFree = async () => { at = await run(buttonAt, selector); return !!at && !at.covered; };
    await until(isFree, `${selector} cannot be pressed`).catch(error => { throw Error(`${error.message.split('\n')[0]}: ${at ? `it lies under ${at.covered}` : 'it is not on the screen'}`); });
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y }] });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    if (then) await until(() => run(then, ...args), `${selector} was pressed and nothing came of it`);
  }
  const openSettings = () => tap('#open-settings', isShown, '#settings-done');
  const closeSettings = () => tap('#settings-done', settingsClosed);
  // The phone's own list opens over a select, out of the page's reach: the choice in it is made as the phone hands it over.
  async function pick(id) {
    await openSettings();
    await run(value => {
      const list = document.getElementById('pick-park');
      list.value = value;
      list.dispatchEvent(new Event('change'));
    }, id);
    await closeSettings();
    await isOn(id);
  }
  const nameOf = id => PARKS.find(park => park.id === id)?.name ?? null;
  async function isOn(id, name = nameOf(id)) {
    // A park with a place in a city is on when its city stands too: while that is made, a pitch may wait and the triangles are not the park's.
    await untilCity(async () => { const { id: there, lacksCity } = await run(parkOn); return there === id && !lacksCity; }, `the park ${id} did not come on, with its city`);
    const on = await run(parkOn);
    if (on.name !== name || !on.isDrawn) throw Error(`picked ${id}, on is ${JSON.stringify(on)}`);
  }
  // The same address again would keep the step of the tab's history it stood on, and so its game.
  const openMenu = async (address = testPage, how) => { await call('Page.navigate', { url: 'about:blank' }); await go(address, how); };
  // The address as it is: with the specs' own choices in it, it would open a game.
  const openTest = () => openMenu(testPage + SPEED, { asOwner: true });
  const still = async address => { await go(address); await evaluate('kit.stop()'); };
  const live = `${testPage}?mode=live&level=${LEVEL}&seed=park-swings`;

  await changeSize(WIDE, TALL);
  await call('Page.addScriptToEvaluateOnNewDocument', { source: listen });
  const before = base && await serveBase(base, testPage);
  try {
    // One walk through the four games, by their signs. In each one a pitch is thrown, then the park is changed: T6 looks at the park and at what is
    // kept, T13 at Settings, where the speed test has no button.
    const walks = { T6: [], T13: [] }, seen = [];
    const settingsHas = async (where, wanted) => {
      await openSettings();
      const buttons = await run(() => [...document.querySelectorAll('#settings-sheet button')].filter(each => each.getClientRects().length > 0).map(each => each.textContent.trim())), has = buttons.includes('Create a park');
      if (has !== wanted) walks.T13.push(`${where}: "Create a park" is ${has ? '' : 'not '}there: ${buttons}`);
      if (buttons.some(text => /speed/i.test(text))) walks.T13.push(`${where}: a button of the speed test: ${buttons}`);
      await closeSettings();
    };
    const throwIt = async () => { await evaluate('proof.startPitch()'); if (!await run(stepPitch, 'over')) throw Error('the pitch did not end'); };
    const scouted = async () => {
      await tap('#deck [data-do=step]', () => ['windup', 'flight'].includes(proof.game.phase));
      if (!await run(stepPitch, 'open')) throw Error('he was never asked');
      await tap('#deck [data-do=take]');
      if (!await run(stepPitch, 'over')) throw Error('the pitch did not end');
    };
    const GAMES = [
      { name: 'Batting practice', signs: ['[data-group=swing]', '[data-mode=live]'], play: throwIt },
      { name: 'Derby', signs: ['[data-mode=derby]', '#hitter-sheet [data-do=start]'], play: throwIt },
      { name: 'Practice', signs: ['[data-group=count]', '[data-mode=slow]'], play: scouted },
      { name: 'Full game', signs: ['[data-group=count]', '[data-group=days]', '#day-tabs [data-day]', '#day-detail [data-do=play]'], play: async () => {
        // A saved game can go on straight at his at-bat, with nothing to skip.
        const SKIP = '#full-game [data-do=skip]';
        if (await run(isShown, SKIP)) await tap(SKIP, skip => !document.querySelector(skip), SKIP);
        // The gold button takes no press in its first moment.
        for (let i = 0; i < 40 && !await run(isShown, '#deck [data-do=step]'); i++) {
          if (await run(isShown, '#full-game [data-do=step]')) await tap('#full-game [data-do=step]');
          await evaluate('new Promise(done => setTimeout(done, 150))');
        }
        await scouted();
      } }
    ];
    async function enter({ name, signs }) {
      for (const sign of signs) await tap(`${sign.startsWith('#') ? '' : '.menu '}${sign}`);
      await until(async () => !await run(inMenu), `${name} did not start`);
    }
    async function walk() {
      await openMenu();
      await pick('big');
      let on = 'big';
      for (const [i, { name, signs, play }] of GAMES.entries()) {
        // Reloaded where he stands, in the menu and then in each game; then a new tab.
        await refresh();
        await isOn(on);
        await openMenu();
        await isOn(on);
        await settingsHas('the menu', true);
        await enter({ name, signs });
        await isOn(on);
        await settingsHas(`${name}, before a pitch`, false);
        await play();
        await isOn(on);
        const was = await run(kept), next = PARKS[i % PARKS.length].id;
        await pick(next);
        const now = await run(kept);
        if (now !== was) walks.T6.push(`${name}: the change of park changed ${was} into ${now}`);
        on = next;
        await settingsHas(`${name}, after a pitch`, false);
        seen.push(`${name} ${next}`);
      }
      await refresh();
      await isOn(on);
    }
    const testIsOver = () => document.getElementById('speed-test-screen').hidden && !history.state?.speedTest;
    async function byAddress() {
      await openMenu(`${testPage}${SPEED}&mode=live`);
      await evaluate('new Promise(done => setTimeout(done, 300))');
      if (await run(() => proof.speedTest.running)) walks.T13.push('with a mode in the address the speed test runs');
      await openTest();
      await until(() => run(() => proof.speedTest.running), 'the address did not start the speed test');
      if (await evaluate('location.search')) walks.T13.push(`while it runs the address still has ${await evaluate('location.search')}`);
      await tap('#speed-test-screen [data-do=leave]');
      await until(() => run(testIsOver), 'the speed test did not stop');
      if (!await run(inMenu) || await evaluate('location.search')) walks.T13.push('left, it is not a plain menu');
      await refresh();
      if (!await run(inMenu) || await run(() => proof.speedTest.running)) walks.T13.push('loaded again, it is not a plain menu');
    }
    if (!rows || rows.includes('T6') || rows.includes('T13')) {
      let stopped = [];
      try {
        await walk();
        if (!rows || rows.includes('T13')) await byAddress();
      } catch (error) { stopped = [`stopped after ${seen.join(', ') || 'nothing'}: ${error.message.split('\n')[0]}`]; }
      await row('T6', 'the pick holds after a reload and in every game, and changing it keeps the game, what is saved and the settings', async () => [[...walks.T6, ...stopped], seen.join(', ')]);
      await row('T13', 'the way to the builder is there from the menu and nowhere in a game, and the speed test comes by its address alone, from the menu', async () => [[...walks.T13, ...stopped], seen.join(', ')]);
    }

    // ---- The speed test ----
    // Once for all its rows: a full game of his is saved with a pitch in it, and he is back at the menu, with another view and park than the test's
    // last, on a step of the tab's history that has a mark.
    // Every run ends where it began: at the marked step when the page's own test began it, at a plain menu after the address.
    let stands = null, plain = null;
    // Each park's own triangles by its name in the list, seen apart from the speed test, to hold its numbers against.
    const trianglesOf = {};
    async function measureParks() {
      await still(live);
      for (const id of PICKS) {
        await pick(id);
        trianglesOf[await run(() => document.getElementById('pick-park').selectedOptions[0].text)] = await run(battingTriangles);
      }
    }
    async function readyToTest() {
      if (isAsked('T11')) await measureParks();
      await openMenu();
      await pick('classic');
      const [game] = GAMES.slice(-1);
      await enter(game);
      await game.play();
      if (!(await run(saved)).includes('count-full-game')) throw Error('no full game is saved');
      await openMenu();
      await isOn('classic');
      plain = await run(standing);
    }
    // At the menu, with another view than the test's last, on a step of the tab's history that has a mark.
    async function markStep() {
      await openMenu();
      const [game] = GAMES.slice(-1);
      await enter(game);
      await run(view => proof.selectCamera(view), 'B');
      await tap('#to-menu', () => document.body.hasAttribute('data-menu') && !history.state?.mode);
      await run(() => history.replaceState({ ...history.state, mark: 'here' }, ''));
      await isOn('classic');
      stands = await run(standing);
    }
    const startTest = async () => { await openTest(); await until(() => run(() => proof.speedTest.running), 'the address did not start the speed test'); };
    const isWhole = async (when, wanted) => { const now = await run(standing); return now === wanted ? [] : [`${when}: ${now}, not ${wanted}`]; };
    const TESTED = ['T11', 'T14', 'U12', 'U13'], isAsked = id => !rows || rows.includes(id);
    if (TESTED.some(isAsked) || isAsked('U14') || isAsked('U16')) {
      const found = Object.fromEntries([...TESTED, 'U14', 'U16'].map(id => [id, []])), looked = {}, isFull = process.argv.includes('--full');
      const wholeRun = async () => {
        const before = await run(saved);
        // The address knows only the full length. The short run is begun in the page, from the marked step.
        await (isFull ? startTest() : markStep());
        const { frames, writes } = await run(watchTest, isFull ? null : SHORT_S), { words, text } = await run(testSays), after = await run(saved);
        writeOut('.proof-8/speed-test.txt', `${text}\n`);
        // T11: every part of every park, twice, each with its numbers and, where it was run, its longest gap.
        const { numbers, gaps, faults } = readSpeedTest(text, TIMED);
        found.T11.push(...timesThere(numbers, TIMED));
        for (const { park, part, cells } of numbers) {
          const [mean, longest, missed, triangles, calls] = cells.split(/\s+/).map(Number);
          if (!(mean > 1 && longest >= mean && missed >= 0 && triangles > 10000 && calls > 5)) found.T11.push(`${part}: ${cells}`);
          if (part.endsWith('batting') && triangles !== trianglesOf[park]) found.T11.push(`${part}: ${triangles} triangles, the park has ${trianglesOf[park]}`);
        }
        if (!inOrder(numbers, TIMED)) found.T11.push('another order');
        found.T11.push(...faults);
        for (const wanted of [/Screen \d+ x \d+, pixel ratio/, /Screen beat \d+\.\d ms/]) if (!wanted.test(text)) found.T11.push(`no ${wanted}`);
        if (words) found.T11.push(`it says "${words}"`);
        await call('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] });
        await tap('#speed-test-screen [data-do=copy]', () => document.querySelector('#speed-test-screen .says').textContent !== '');
        if (await evaluate('navigator.clipboard.readText()').then(copied => copied.replaceAll('\r\n', '\n')) !== text) found.T11.push('Copy gave another text');
        await run(() => { navigator.clipboard.writeText = () => Promise.reject(Error('refused')); getSelection().removeAllRanges(); });
        await tap('#speed-test-screen [data-do=copy]', () => document.querySelector('#speed-test-screen .says').textContent.includes('did not copy'));
        if ((await run(() => getSelection().toString())).replaceAll('\r\n', '\n').trim() !== text.trim()) found.T11.push('the text is not selected when Copy is refused');
        looked.T11 = `${numbers.length} parts, ${gaps.length} longest gaps, ${isFull ? 'full length' : `${SHORT_S} s each`}`;
        // T14
        // A city's making keeps its own count on the phone while it lasts (city-tries.js), whoever asked for the park.
        const own = writes.filter(write => !write.endsWith(' count-city-tries'));
        if (own.length) found.T14.push(`written: ${own}`);
        if (before !== after) found.T14.push(`saved before ${before}, after ${after}`);
        looked.T14 = `${JSON.parse(before).length} saved texts, a full game among them`;
        // U12 and U13, from the frames after a part's first 0.3 s, as the test itself counts them.
        const SETTLED_MS = 320, parts = Map.groupBy(frames.filter(({ part }) => / Part \d+ of \d+\./.test(part)), ({ part }) => part), cheered = [];
        let pictures = 0;
        for (const [part, all] of parts) {
          const counted = all.filter(({ at }) => at - all[0].at > SETTLED_MS), odd = counted.filter(({ drawn }) => drawn !== 1), cheers = part.includes('crowd cheers');
          pictures += counted.length;
          if (!counted.length || odd.length) found.U13.push(`${part} ${odd.length} of ${counted.length} frames have not one picture, ${odd[0]?.drawn}`);
          const crowds = all.slice(2).map(({ crowd }) => crowd).filter(Boolean), most = Math.max(...crowds.map(({ cheer }) => cheer)), ran = crowds.length ? crowds.at(-1).time - crowds[0].time : 0;
          if (cheers) cheered.push(part);
          if (crowds.length && (cheers ? !(most > .2 && ran > .2) : most !== 0 || ran !== 0)) found.U12.push(`${part} cheer up to ${most}, ${ran} s of its time`);
          if (cheers && !crowds.length) found.U12.push(`${part} no crowd`);
        }
        const cheers = TIMED.filter(part => part.endsWith('crowd cheers')).length;
        if (parts.size !== TIMED.length) found.U13.push(`${parts.size} parts, not ${TIMED.length}`);
        if (cheered.length !== cheers) found.U12.push(`${cheered.length} cheers, not ${cheers}`);
        looked.U12 = `${cheered.length} cheers`;
        looked.U13 = `${pictures} frames in ${parts.size} parts`;
        await tap('#speed-test-screen [data-do=leave]', testIsOver);
        found.U16.push(...await isWhole('after the whole run', isFull ? plain : stands));
        looked.U16 = isFull ? plain : stands;
      };
      const ENDINGS = {
        Stop: { by: () => tap('#speed-test-screen [data-do=leave]') },
        Back: { by: () => evaluate('history.back()') },
        'a dark screen': { says: /^The test stopped\. Run it again\./, by: () => run(() => {
          for (const isHidden of [true, false]) {
            Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
            document.dispatchEvent(new Event('visibilitychange'));
          }
          delete document.hidden;
        }) },
        'an error': { says: /^The test broke off: no room for it\./, by: () => run(() => {
          const { renderer } = proof, draw = renderer.render;
          renderer.render = () => { renderer.render = draw; throw Error('no room for it'); };
        }) }
      };
      const endings = async () => {
        for (const [name, { says, by }] of Object.entries(ENDINGS)) {
          await startTest().catch(async error => { throw Error(`before ${name}: ${error.message.split("\n")[0]}, ${await run(standing)}`); });
          await until(() => run(() => document.querySelector('#speed-test-screen .says').textContent.includes('Part 1 ')), `${name}: the first part did not begin`);
          if (!await run(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 3).closest('#speed-test-screen'))) found.U14.push('a touch on the field reaches the game');
          await by();
          if (says) {
            await until(async () => (await run(testSays)).over, `${name} did not end it`);
            const { words } = await run(testSays);
            if (!says.test(words)) found.U14.push(`${name}: it says "${words}"`);
            await tap('#speed-test-screen [data-do=leave]');
          }
          await until(() => run(testIsOver), `${name}: its screen stayed`);
          await evaluate('new Promise(done => setTimeout(done, 300))');
          const wrong = await isWhole(`after ${name}`, plain);
          found.U14.push(...wrong);
          if (['Stop', 'Back'].includes(name)) found.U16.push(...wrong);
        }
        looked.U14 = Object.keys(ENDINGS).join(', ');
      };
      const all = Object.keys(found), stop = ids => error => { for (const id of ids) found[id].push(`stopped: ${error.message.split('\n')[0]}`); };
      const isReady = await readyToTest().then(() => true, error => { stop(all)(error); return false; });
      if (isReady && (isAsked('U14') || isAsked('U16'))) await endings().catch(stop(['U14', 'U16']));
      if (isReady && [...TESTED, 'U16'].some(isAsked)) await wholeRun().catch(stop([...TESTED, 'U16']));
      const WHAT = { T11: 'the speed test runs to its end, and its text has every part of every park twice, to copy or to select', T14: 'the speed test saves nothing',
        U12: 'the people of the three parks cheer in their part of the speed test, and only there', U13: 'one picture a frame in every part of the speed test',
        U14: 'Stop, Back, a dark screen and an error each bring back the mode, the view, the park and the menu', U16: 'after the speed test the tab is on the step it was on' };
      for (const id of all) await row(id, WHAT[id], async () => [found[id], looked[id]]);
    }

    await row('U17', 'when the finger lets go in Look around, the people near him are modeled', async () => {
      await still(live);
      await pick('big');
      const { x, y, far } = await run(bySeats), triangles = () => evaluate('proof.parkScene.on.triangles');
      await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (const by of [4, 8]) await call('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + by, y }] });
      const during = await triangles();
      await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await evaluate('new Promise(done => setTimeout(done, 200))');
      const after = await triangles();
      return [[...(during === far ? [] : [`${during} triangles while it is down, ${far} before`]), ...(after > far ? [] : ['nobody is modeled'])], `the park has ${far} triangles, then ${after}`];
    });

    await row('T7', 'a park built by touch is saved, and "Play here" opens the game\'s menu with it on and in the list', async () => {
      await openMenu();
      await pick('small');
      // "Play here" goes back to the game that opened the builder, at the address it had
      const menu = await evaluate('location.href');
      await openSettings();
      await tap('#build-park');
      await until(() => evaluate('location.pathname.endsWith("/park-builder.html") && !!document.querySelector(".card")'), 'the builder did not open');
      await tap('.card', () => window.mock?.screen === 'look');
      await tap('#change', () => mock.screen === 'edit');
      await tap('#colors');
      const color = await run(() => JSON.stringify(mock.park.colors));
      await tap('#tray button[aria-pressed=false]', was => JSON.stringify(mock.park.colors) !== was, color);
      await tap('#done', () => mock.screen === 'look');
      const made = await run(() => ({ id: mock.park.id, name: mock.park.name, colors: mock.park.colors }));
      await tap('#play');
      await until(() => evaluate(`location.href === ${JSON.stringify(menu)} && document.body?.dataset.loaded === 'true'`), '"Play here" did not open the game');
      const faults = await run(inMenu) ? [] : ['not at the menu'];
      await openMenu();
      await isOn(made.id, made.name);
      if (await run(() => JSON.stringify(proof.parkScene.shown.colors)) !== JSON.stringify(made.colors)) faults.push('its colors are not the ones he chose');
      await openSettings();
      const list = await run(() => { const { value, options } = document.getElementById('pick-park'); return { value, names: [...options].map(({ text }) => text) }; });
      await closeSettings();
      if (list.value !== made.id || !list.names.includes(made.name)) faults.push(`the list has ${JSON.stringify(list)}`);
      return [faults, `${made.id}, "${made.name}"`];
    });

    await row('T12', 'both pages load only what is in their folder and three, all of it is there, and neither has anything to say in the console', async () => {
      const faults = [], saw = [];
      await openMenu();
      await pick('big');
      for (const page of [pageFile, 'park-builder.html']) {
        await call('Page.navigate', { url: site + page });
        await until(() => evaluate(`location.pathname.endsWith(${JSON.stringify(page)}) && (document.body?.dataset.loaded === 'true' || !!document.querySelector('.card.ready'))`), `${page} did not open`);
        await evaluate('new Promise(done => setTimeout(done, 1500))');
        const asked = await run(() => performance.getEntriesByType('resource').map(({ name, responseStatus }) => ({ name, status: responseStatus }))), said = await run(() => parkSaid);
        const outside = asked.filter(({ name }) => !/^(?:data|blob):/.test(name) && !name.startsWith(site) && !name.startsWith(CDN)), missing = asked.filter(({ status }) => status >= 400);
        if (outside.length) faults.push(`${page} asks for ${outside.map(({ name }) => name)}`);
        if (missing.length) faults.push(`${page} does not get ${missing.map(({ name }) => name)}`);
        if (said.length) faults.push(`${page} says ${said.join(' / ')}`);
        if (!asked.some(({ name }) => name.includes('/park/'))) faults.push(`${page} loads nothing of park/`);
        saw.push(`${page} ${asked.length} files`);
      }
      return [faults, saw.join(', ')];
    });

    await row('T18', '"private test" is nowhere: not in the menu, on What\'s New, in Settings or in the speed test\'s heading; the number and What\'s New are what they were', async () => {
      const { version } = JSON.parse(readFileSync('version.json', 'utf8')), faults = [];
      const read = async address => {
        await openMenu(address);
        const numbers = await run(() => [...document.querySelectorAll('[data-version]')].map(each => ({ number: each.textContent, by: each.parentElement.textContent.replace(/\s+/g, ' ').trim() })));
        // The page's own code too: the speed test's heading is only written at its end.
        const whole = await run(() => document.documentElement.outerHTML);
        // The menu's own button is not there for a new player; the one in Settings always is.
        await openSettings();
        await tap('#settings-sheet [data-news]', () => history.state?.news === true);
        return { numbers, whole, news: await run(() => document.querySelector('dialog[open]:not(#settings-sheet)').textContent.replace(/\s+/g, ' ').trim()) };
      };
      const now = await read(testPage), was = before && await read(before.address);
      if (!now.whole.includes(': speed test`')) faults.push('the speed test\'s heading was not found, so nothing of it was looked at');
      if (PRIVATE.test(now.whole)) faults.push(`the page says "${now.whole.match(PRIVATE)}": ${now.whole.slice(now.whole.search(PRIVATE) - 60).slice(0, 80)}`);
      if (!now.numbers.length || now.numbers.some(({ number }) => !number.includes(version))) faults.push(`version ${version}, on the page ${JSON.stringify(now.numbers)}`);
      if (was && was.news !== now.news) faults.push('What\'s New has other words');
      if (was && was.numbers.map(({ number }) => number).join() !== now.numbers.map(({ number }) => number).join()) faults.push('another version number');
      return [faults, `${now.numbers.length} numbers, What's New ${now.news.length} letters${was ? ', as the base copy' : ', NOT COMPARED: no --base'}`];
    });

    // ---- A park that is slow, or does not come ----
    // This folder's page from a server that can keep the park's file back: `how` is "at once", "late" (held until `give()`, however long the page takes
    // to load), "not there" or "never".
    const LOADING = 'Loading Small park', FAILED = 'Small park could not be loaded.';
    async function withSlowPark(body) {
      const slow = { how: 'at once' }, waits = [], held = [];
      const answers = { 'late': (give, answer) => { held.push(give); waits.push(answer); }, 'not there': (give, answer) => notThere(answer), 'never': (give, answer) => { waits.push(answer); } };
      const site = await serveBase('.', testPage, (file, give, answer) => file === PARK_FILE && slow.how in answers ? answers[slow.how](give, answer) : give());
      const { identifier } = await call('Page.addScriptToEvaluateOnNewDocument', { source: `(${watchField})()` });
      // Everything is given at once again. The browser lets no page ask for a file that one before it still waits for, so those end here; and first away
      // from that page, which would miss them.
      slow.give = () => {
        slow.how = 'at once';
        for (const give of held.splice(0)) give();
      };
      slow.end = async () => {
        await call('Page.navigate', { url: 'about:blank' });
        for (const answer of waits.splice(0)) answer.destroy();
        held.length = 0;
        slow.how = 'at once';
      };
      try { return await body(slow, site.address); } finally {
        await call('Page.removeScriptToEvaluateOnNewDocument', { identifier });
        await slow.end();
        site.close();
      }
    }
    // Loaded again with the park's file kept back `how`: what he sees meanwhile and after it, and what is wrong with it.
    async function loadedAgain(slow, how, where, faults, meanwhile = async () => {}) {
      slow.how = how;
      await refresh();
      const say = (is, what) => { if (!is) faults.push(`${where}, ${how}: ${what}`); };
      if (how !== 'not there') {
        await until(async () => (await run(overField)).cover === LOADING, `${where}, ${how}: no cover`);
        await meanwhile(say);
      }
      if (how === 'late') {
        slow.give();
        await isOn('small');
      }
      else await until(async () => (await run(overField)).line === FAILED, `${where}, ${how}: no line`);
      const { cover, line, bare, frames } = await run(overField), pick = await run(() => localStorage.getItem('count-park'));
      // With no park the cover stays, under its line.
      say((cover === null) === (how === 'late'), `the cover says ${cover}`);
      say(how !== 'late' || line === null, `the line says ${line}`);
      say(frames > 0 && !bare, `no cover in ${bare} of ${frames} frames before that`);
      say(pick === 'small', `the pick is ${pick}`);
      return `${where} ${how} ${frames} frames`;
    }
    await row('T19', 'a slow park: a cover with its name, at the menu, between his at-bats and at bat; then the park, or the line; no pitch without a park, and the pick is kept', () => withSlowPark(async (slow, address) => {
      const faults = [], saw = [], ways = ['late', 'not there', 'never'];
      await openMenu(address);
      await pick('small');
      const signsAreFree = async say => {
        for (const sign of ['#open-settings', '.menu [data-group=swing]', '.menu [data-group=count]']) say((await run(buttonAt, sign))?.covered === null, `${sign} cannot be pressed`);
      };
      for (const how of ways) saw.push(await loadedAgain(slow, how, 'the menu', faults, signsAreFree));
      slow.how = 'at once';
      // A file that never came: his next pick asks for it anew.
      await pick('small');
      if ((await run(overField)).line !== null) faults.push('picked again, the line stays');
      const full = GAMES.find(({ name }) => name === 'Full game');
      await enter(full);
      const standsStill = async say => {
        const states = await run(whileCovered);
        say(states.length === 1, `under the cover it went through ${states.join(' ')}`);
      };
      for (const how of ways) {
        saw.push(await loadedAgain(slow, how, 'between', faults, standsStill));
        if (await run(() => document.body.dataset.gameScreen) !== 'between') faults.push('it is not between his at-bats');
      }
      await slow.end();
      await openMenu(address);
      await enter(full);
      await isOn('small');
      await full.play();
      const noPitch = async say => {
        say(await run(() => document.querySelector('#deck [data-do=step]').disabled), 'READY takes a press');
        await standsStill(say);
      };
      for (const how of ways) {
        saw.push(await loadedAgain(slow, how, 'at bat', faults, noPitch));
        if (await run(() => document.body.dataset.gameScreen) !== 'at-bat') faults.push('it is not at bat');
        if (how !== 'late') continue;
        if (await run(() => proof.game.phase) !== 'ready') faults.push('a pitch was thrown by itself when the park came');
        await tap('#deck [data-do=step]', () => proof.game.phase !== 'ready');
      }
      return [faults, saw.join(', ')];
    }));
    await row('T20', 'the splash stands with no park and no cover, and Play brings the picked one, or its cover', () => withSlowPark(async (slow, address) => {
      const faults = [];
      const behind = async when => {
        const { cover, line, shown } = await run(overField);
        if (!await run(isShown, '#splash')) faults.push(`${when}: there is no splash`);
        if (cover !== null || line !== null || shown !== null) faults.push(`${when}, behind the splash: ${JSON.stringify({ cover, line, shown })}`);
      };
      const play = () => tap('#splash [data-do=play]', () => document.getElementById('splash').hidden);
      await openMenu(address);
      await pick('small');
      // As after an update, at every load from here on: shoot.mjs has each page seen before it opens.
      const { identifier } = await call('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.protocol === 'http:') localStorage.setItem(${JSON.stringify(SEEN_KEY)}, '1')` });
      slow.how = 'late';
      await refresh();
      await behind('at once');
      await until(() => run(() => performance.getEntriesByType('resource').some(({ name, responseEnd }) => name.includes('/park/park.mjs') && responseEnd > 0)), 'the park did not load behind the splash');
      await evaluate('new Promise(done => setTimeout(done, 300))');
      await behind('when it is loaded');
      await play();
      if ((await run(parkOn)).id !== 'small' || (await run(overField)).cover !== null) faults.push('after Play the park he picked is not there at once');
      slow.how = 'never';
      await refresh();
      await behind('one that never comes');
      await play();
      if ((await run(overField)).cover !== LOADING) faults.push(`after Play, still loading: ${JSON.stringify(await run(overField))}`);
      await call('Page.removeScriptToEvaluateOnNewDocument', { identifier });
      return [faults, 'a park that came behind the splash, and one that did not'];
    }));

    // ---- Nothing saved, and the parks' file not to be had ----
    // One opening for both rows, on a copy that cannot give that file: the menu first (T11b), then the derby's Start and a Swing Away at-bat, then
    // Try again (T3).
    const found = { T3: [], T11b: [] };
    if (isAsked('T3') || isAsked('T11b')) await withSlowPark(async (slow, address) => {
      const BIG_FAILED = 'Big park could not be loaded.', LIVE_SIGN = '.menu [data-mode=live]', errors = pageErrors();
      let part = 'T11b';
      const say = (is, what) => { if (!is) found[part].push(what); };
      const spaceBar = async () => { for (const type of ['rawKeyDown', 'keyUp']) await call('Input.dispatchKeyEvent', { type, key: ' ', code: 'Space', windowsVirtualKeyCode: 32 }); };
      const openSwing = () => tap('.menu [data-group=swing]', isShown, LIVE_SIGN);
      try {
        slow.how = 'not there';
        await changeSize(411, 741);
        await openMenu(address, { park: null });
        await until(async () => (await run(overField)).line === BIG_FAILED, `the menu does not say "${BIG_FAILED}"`);
        const { buttons, signs, over } = await run(onSigns), again = await run(buttonAt, '#park-again');
        say(buttons === 1 && signs === 3 && !over.length, `at the menu ${buttons} buttons and ${signs} signs, ${over.join(', ') || 'none on another'}`);
        say(again?.covered === null, `at the menu Try again cannot be pressed: ${again ? `it lies under ${again.covered}` : 'it is not there'}`);
        await openSettings();
        await closeSettings();
        await openSwing();
        await tap('#swing-modes [data-back]', isShown, '#main-modes [data-mode=derby]');

        part = 'T3';
        // The derby's Start asks for a pitch without asking first whether a park stands.
        await tap('#main-modes [data-mode=derby]', isShown, '#hitter-sheet [data-do=start]');
        await tap('#hitter-sheet [data-do=start]', () => !document.getElementById('hitter-sheet').getClientRects().length);
        say((await run(offered)).phase === 'ready', 'the derby\'s Start threw a pitch with no park');
        await tap('#to-menu', () => document.body.hasAttribute('data-menu') && !history.state?.mode);
        await openSwing();
        await tap(LIVE_SIGN, () => !document.body.hasAttribute('data-menu'));
        const { cover, line, shown } = await run(overField);
        say(cover !== null && line === BIG_FAILED && shown === null, `at bat: ${JSON.stringify({ cover, line, shown })}`);
        say(await run(isShown, '#park-again') && !await run(isShown, '#park-other'), 'the buttons are not Try again alone');
        const given = await run(offered);
        say(!given.ready && !given.card && given.phase === 'ready' && !given.waits, `with no park the at-bat offers ${JSON.stringify(given)}`);
        await spaceBar();
        const pressed = await run(offered);
        say(pressed.phase === 'ready' && !pressed.waits, `the space bar with no park: ${JSON.stringify(pressed)}`);
        slow.give();
        await tap('#park-again');
        await isOn('big');
        const come = await run(offered), free = await run(buttonAt, '#action');
        say(come.ready && come.card && come.phase === 'ready' && !come.waits && free?.covered === null, `after Try again, with no press: ${JSON.stringify(come)}`);
        // The same key that threw nothing before.
        await spaceBar();
        await until(() => run(() => proof.game.phase !== 'ready'), 'after Try again the space bar throws no pitch');
      } catch (error) {
        for (const id of part === 'T11b' ? ['T11b', 'T3'] : ['T3']) found[id].push(`stopped: ${error.message.split('\n')[0]}`);
      }
      if (pageErrors() !== errors) found[part].push('an error on the page');
      await changeSize(WIDE, TALL);
    });
    await row('T3', 'nothing saved and the parks\' file not to be had: Big\'s name and Try again alone, no pitch; tried again, Big stands and READY throws', async () => [found.T3, 'the derby\'s Start, an at-bat and the space bar']);
    await row('T11b', 'a park that does not come, in the menu: Try again lies on no sign and takes a press, and Settings and Swing Away open by touch', async () => [found.T11b, '411 x 741']);

    await row('T5', 'the crowd of the picked park is still from the windup to contact, and moves and cheers in the play of a hit', async () => {
      const faults = [], saw = [];
      for (const { id } of PARKS) {
        await still(live);
        await pick(id);
        const { pitches, frames, moved, after } = await run(crowdFrames);
        await isOn(id);
        if (moved.length) faults.push(`${id}: it moves during the pitch, ${moved[0]}`);
        if (!after) faults.push(`${id}: no hit in ${pitches} pitches`);
        else if (!(after.cheer === 1 && after.ran > 1 && after.end === 0)) faults.push(`${id}: in the play of a hit ${JSON.stringify(after)}`);
        saw.push(`${id} ${frames} still frames in ${pitches} pitches, then a cheer to ${after?.cheer} and ${after?.ran.toFixed(1)} s of its time`);
      }
      return [faults, saw.join(', ')];
    });

    await row('T9', 'nothing piles up: ten rounds of all parks hold as much graphics memory as one', async () => {
      const faults = [];
      await still(live);
      await pick(PARKS[0].id);                     // park.mjs is loaded from here on, so every change below is at once
      // What is made once and then held, as a texture only one park uses, is made before anything is counted.
      await run(memoryOfRounds, PICKS, 1);
      await isOn(PICKS.at(-1));
      const { first, tenth } = await run(memoryOfRounds, PICKS, 10);
      await isOn(PICKS.at(-1));
      for (const [i, id] of PICKS.entries()) if (JSON.stringify(first[i]) !== JSON.stringify(tenth[i])) faults.push(`${id}: ${JSON.stringify(first[i])} after one round, ${JSON.stringify(tenth[i])} after ten`);
      if (first[0].geometries === first.at(-1).geometries) faults.push('a park adds no geometry, so this row could not see any');
      return [faults, PICKS.map((id, i) => `${id} ${JSON.stringify(tenth[i])}`).join(', ')];
    });

    await row('T4', `the same ${DIRECT + LOOP} swings give the same flights and results in every park, and which balls are seen going through a wall`, async () => {
      const faults = [], saw = [], swings = swingList(1, DIRECT + LOOP + SPARE), told = [];
      // Low and hard at the seats beside home, where no rule stops it: a count that misses this one could miss them all.
      const THROUGH = { n: 'on purpose', velocity: [49, 3, 9], spin: [0, 0, 0], at: [0, .9, 0], forS: 3 };
      let firsts = null;
      for (const id of PICKS) {
        await still(live);
        await pick(id);
        await needNames(evaluate, RESULT_NAMES);
        const { lines, swung } = await run(playSwings, { level: LEVEL, swings, direct: DIRECT, loop: LOOP, nudgeM: 0 });
        await isOn(id);
        const plays = lines.map(line => JSON.parse(line).play).filter(Boolean);
        writeOut(`.proof-8/park-swings-${id}.txt`, lines.join('\n') + '\n');
        firsts ??= lines;
        const other = lines.filter((line, i) => line !== firsts[i]).length;
        if (swung !== LOOP || !plays.length) faults.push(`${id}: ${swung} swings in the loop, ${plays.length} balls in play`);
        if (other || lines.length !== firsts.length) faults.push(`${id}: ${other} of ${lines.length} lines are not those in ${PICKS[0]}`);
        await evaluate(`window.drawnPark = ${drawnPark}`);
        const hit = lines.map((line, n) => ({ n, ...JSON.parse(line) })).filter(({ play }) => play);
        const [ours, ...met] = await run(throughWalls, [THROUGH, ...hit.map(({ n, swing: { velocity, spin, at, t }, play }) => ({ n, velocity, spin, at, forS: play.ballS - t }))]);
        if (ours?.n !== THROUGH.n) faults.push(`${id}: the ball sent through the seats on purpose met nothing`);
        const gone = met.filter(({ isFence }) => !isFence).length, fouls = hit.filter(({ play }) => !play.fair).length;
        told.push(`${id}: ${gone} of ${hit.length} balls go through a wall, ${met.length - gone} more bounce off the fence; ${fouls} of the balls are foul`,
          `  on purpose: ${ours?.part}, ${ours?.deg.toFixed(0)} deg, ${ours?.farM.toFixed(1)} m out, ${ours?.highM.toFixed(1)} m up`,
          ...met.map(({ n, part, afterS, deg, farM, highM, isFence }) => {
            const { swing, play } = hit.find(one => one.n === n);
            return `  line ${n + 1}: ${swing.exitMph.toFixed(0)} mph, ${swing.launchDeg.toFixed(0)} deg up | ${isFence ? 'bounces off the fence' : `goes through ${part}`} at ${deg.toFixed(1)} deg, ${farM.toFixed(1)} m out, ${highM.toFixed(1)} m up, ${afterS.toFixed(2)} s after contact | ${play.fair ? 'fair' : 'foul'}, ${play.scoring || play.ruling}, ended by the rules at ${(play.ballS - swing.t).toFixed(2)} s`;
          }));
        saw.push(`${id} ${plays.length} in play, ${plays.filter(({ scoring }) => scoring === 'home_run').length} homers, ${gone} through a wall, ${fouls} foul`);
      }
      writeOut('.proof-8/park-through-walls.txt', told.join('\n') + '\n');
      return [faults, saw.join(', ')];
    });
  } finally {
    before?.close();
  }
  if (!count) throw Error('No row was run');
  if (failed.length) throw Error(`park failed: ${failed.join(' ')}`);
}

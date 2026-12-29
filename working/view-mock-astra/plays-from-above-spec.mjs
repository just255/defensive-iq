// Browser rows for the plays from above (page/main/plays-from-above.js, play-cards.js, play-view.js, play-figure.js, play-marks.js, park-from-above.js).
// Run with node shoot.mjs plays-from-above; T10-base needs another copy of the page: BASE=<its file> node shoot.mjs plays-from-above.
// `--rows=T10-parks,T10-refresh` runs only those, each by the first word of its id.
//   T9   at six sizes the scene with no play, the bases full, has every man, ring and bag whole and clear of the words and the team's label, a
//        homer's ball never leaves the picture, and after a turn the same moment is there at the new size; the team's label, the words, the signs,
//        the cards, the buttons and the list fit; with reduced motion a play is one still
//   C7, C8, C14, C20, C33, C34  the plays played on a player's screen: plays-from-above-live.mjs
//   T10  the picture is of the park that is in the scene now, it outlives the graphics memory and a refresh, and the at-bat is after it as it was before;
//        every park he picks in Settings is in the open view at once, and after a refresh as soon as it is loaded. T10-blocked: a full game loaded
//        again with the parks' file not to be had stands under the cover, and goes on once it is tried again
//   T8b  at Big the city is in the picture, taken once, after the play that was on as it came
// The page is driven by plays-from-above-drive.mjs: the game opens the view, nothing moves by itself (the plays' clock runs only when a row lets it),
// and a warning or an error of the page stops the run. The timeline's rules are play-timeline-check.mjs's, the clock's and the presses'
// plays-from-above-check.mjs's.
import { savedGames } from './full-game-spec.mjs';
import { walkDay } from './full-game-walk.mjs';
import { PARK_FILE, notThere, serveBase } from './park-spec.mjs';
import { PARKS } from './park/parks.mjs';
import { ballBox, covered, figure, WORDS } from './play-stake.mjs';
import { driver } from './plays-from-above-drive.mjs';
import { liveRows, underChange } from './plays-from-above-live.mjs';
import { option } from './results-spec.mjs';
import { loadPage } from './tl-blocks.mjs';

const SIZES = [[390, 844], [412, 807], [390, 664], [360, 740], [844, 340], [800, 330]], TURN = [[390, 844], [844, 340]];
// The tallest box a phone may give the picture, px: here the infield's width, not its height, says how near it is seen.
const TALL_BOX = 640;
const NARROW = 360;   // px: a picture narrower than this has the team's label on two lines
const FINGER = 44;   // px: no button is lower
// More runs than any stretch between two of his at-bats brings, both of two digits: the longest that line can be.
const MANY_RUNS = [12, 10];
// The longest names an at-bat of his can have (page/main/play-words.js), and one longer than any.
const LONG_RESULTS = ['Single to center', 'Ground-rule double', 'Home run to center'];
const SEED = '?seed=full-game';
const CITY_KIT = 'park/city.mjs';   // what the city round a park is drawn with: nothing of a city is in the scene before it has come
const BALL_HIGH_MS = 3000;   // into a homer: earlier the view is the one every play opens with, which ends below the stands
// Shares of the picture's px: another park differs in more than OTHER, the same one in less than SAME.
const OTHER = .02, SAME = .005;
const BLOCKS = ['tl-physics', 'tl-play', 'tl-pitching', 'staff', 'leaderboard-rivals', 'lineup', 'game-rules', 'game-endings', 'game-days', 'game-script', 'game-words'];
const DAYS = [1, 2, 3, 4, 5, 6, 7], FIELDS = ['LF', 'CF', 'RF'];

// What the scripts of all days hold: { homers: the first to each field, words: every result, signs: one entry for every run sign }.
function scripted(pageFile) {
  const page = loadPage(BLOCKS, pageFile), { runSign } = page.GameWords, homers = {}, words = new Set(), signs = new Map();
  for (const day of DAYS) walkDay(page, day, entry => {
    if ('scores' in entry) return;
    const { play: { kind, fielder } } = entry;
    if (kind === 'homer') homers[fielder] ??= entry;
    words.add(entry.words);
    if (entry.runs) signs.set(JSON.stringify(runSign(entry)), entry);
  });
  const none = FIELDS.filter(field => !homers[field]);
  if (none.length) throw Error(`no day has a homer to ${none}`);
  return { homers: FIELDS.map(field => homers[field]), words: [...words], signs: [...signs.values()] };
}

// Page side: the scene with no play, the bases full and a man at bat: the men and the bags as the page draws them, and the team's label, in the
// picture's px.
function standing() {
  const moment = { play: null, t: 0, bases: [1, 2, 3], outs: 0, batting: 1, from: null, batter: 4 };
  const { men } = seen.draw(moment), lens = PlayPlaces.lensOf(proof.playView.viewOf(moment), proof.parkFromAbove.toImage);
  const picture = seen.sheet.getBoundingClientRect(), { left, top, width, height } = document.getElementById('play-team').getBoundingClientRect();
  return { size: seen.size(), label: { x: left - picture.left, y: top - picture.top, w: width, h: height }, men, bags: PlayTimeline.BASES.slice(0, 4).map(base => lens.place(base, 0)) };   // home to third
}

// The ring on the ground round a man who runs: `ring` of his size to each side, as flat as the ground is seen.
const ringBox = ({ at, size, ring, flat }) => ({ x: at.x - size * ring, y: at.y - size * ring * flat, w: 2 * size * ring, h: 2 * size * ring * flat });

// What of the men who run, their rings and the four bags is not whole, clear of the words and of the label.
function standingFaults({ size, label, men, bags }) {
  const runners = men.filter(man => man.runs), faults = [];
  if (runners.length !== 4 || bags.length !== 4 || runners.some(man => !(man.ring > 0 && man.flat > 0))) faults.push(`${runners.length} men with their rings, ${bags.length} bags`);
  const boxes = [...runners.flatMap(man => [[`man ${man.slot}`, figure(man, false)], [`the ring of man ${man.slot}`, ringBox(man)]]), ...bags.map((at, i) => [`bag ${i}`, ballBox(at)])];
  for (const [what, box] of boxes) {
    const wrong = covered(box, size, label);
    if (wrong) faults.push(`${what} ${wrong}`);
  }
  for (const man of runners) if (man.alpha < .99) faults.push(`man ${man.slot} is faded to ${man.alpha.toFixed(2)}`);
  return faults;
}

// Page side: the ball of each homer, every 50 ms of its way from the bat until it is down.
function wholeHomers(homers) {
  const [width, height] = seen.size(), faults = [];
  let balls = 0, nearest = Infinity;
  for (const entry of homers) {
    const play = PlayTimeline.make(entry, proof.TL.PlayCount.COUNT_PARK), { t: down } = play.events.find(({ what }) => what === 'gone');
    for (let t = play.contact; t < down; t += 50) {
      const { bases, outs } = PlayMoment.boardAt(play, t), drawn = seen.draw({ play, t, bases, outs, batting: entry.side, from: null }).balls;
      if (drawn.length !== 1) { faults.push(`${entry.play.fielder} at ${t} ms: ${drawn.length} balls`); continue; }
      const [{ x, y, r }] = drawn, room = Math.min(x - r, y - r, width - x - r, height - y - r);
      balls++;
      nearest = Math.min(nearest, room);
      if (room < 0) faults.push(`${entry.play.fielder} at ${t} ms: the ball is ${(-room).toFixed(1)} px out`);
    }
  }
  return { faults, figures: `${balls} balls of ${homers.length} homers, never nearer than ${nearest.toFixed(1)} px to an edge` };
}

// Page side: `window.fits`, for words on the picture. fits.box(element) says what of it lies outside of the picture, or "". fits.lines(node, from, to) is the
// number of lines its text stands on.
function watchWords() {
  const lines = (node, from = 0, to = node.childNodes.length) => {
    const range = document.createRange(), feet = [];
    range.setStart(node, from);
    range.setEnd(node, to);
    for (const { top, bottom, width } of range.getClientRects()) if (width && !feet.some(line => top < line.bottom - 2 && bottom > line.top + 2)) feet.push({ top, bottom });
    return feet.length;
  };
  const box = element => {
    const picture = seen.sheet.getBoundingClientRect(), range = document.createRange();
    range.selectNodeContents(element);
    const over = Math.max(...[element.getBoundingClientRect(), range.getBoundingClientRect()].map(({ left, top, right, bottom }) => Math.max(picture.left - left, picture.top - top, right - picture.right, bottom - picture.bottom)));
    return over > .5 ? `${over.toFixed(1)} px of "${element.textContent}" out of the picture` : '';
  };
  // Every movement of the words is over.
  const still = () => document.getElementById('plays-from-above').getAnimations({ subtree: true }).forEach(each => each.finish());
  window.fits = { lines, box, still };
}

// Page side: his team's label with either half in it: inside the picture, on one line, or on two in a picture narrower than `narrow` px. Where one
// line is asked for, its square sized as before build 75, by its flex-basis alone, must break it.
function teamLabel(narrow) {
  const { playCards } = proof, label = document.getElementById('play-team'), wanted = seen.size()[0] < narrow ? 2 : 1, faults = [], figures = [];
  const lines = () => fits.lines(label.lastChild, 0, label.lastChild.length);
  const put = half => { label.innerHTML = playCards.team(half); fits.still(); };
  for (const half of [GameRules.AWAY, GameRules.HOME]) {
    put(half);
    const on = lines(), out = fits.box(label), said = label.textContent;
    if (on !== wanted) faults.push(`"${said}" stands on ${on} lines, not ${wanted}`);
    if (out) faults.push(out);
    figures.push(`"${said}" on ${on}, ${Math.round(label.getBoundingClientRect().width)} px wide`);
  }
  if (wanted === 1) {
    label.querySelector('i').style.cssText = 'width: auto; flex-basis: 12px';
    const on = lines();
    if (on === 1) faults.push('MISSED "the square sized by its basis alone"');
    else figures.push(`caught "the square sized by its basis alone": ${on} lines`);
    put(GameRules.HOME);
  }
  return { faults, figures: `picture ${Math.round(seen.size()[0])}: ${figures.join('; ')}` };
}

// Page side: the longest of every line of words, each put where the page puts it. `many`: runs of both teams since his last at-bat.
function longestWords(words, signs, many) {
  const { playCards, fullGame: { state } } = proof, faults = [], widest = {};
  const put = (id, html, what, selectors) => {
    const place = document.getElementById(id);
    place.innerHTML = html;
    fits.still();
    for (const element of place.querySelectorAll(selectors)) {
      const range = document.createRange(), out = fits.box(element);
      range.selectNodeContents(element);
      const shown = range.getBoundingClientRect(), { width } = shown, line = place.getBoundingClientRect();
      if (out) faults.push(`${what}: ${out}`);
      // Words too long for their line run out at its end only.
      const aside = Math.abs(shown.left - line.left - (line.right - shown.right));
      if (id === 'play-words' && aside > 2) faults.push(`${what}: "${element.textContent}" is ${aside.toFixed(1)} px off its middle`);
      if (fits.lines(element) > 1) faults.push(`${what}: "${element.textContent}" stands on ${fits.lines(element)} lines`);
      if (!(widest[what]?.width >= width)) widest[what] = { width, text: element.textContent };
    }
  };
  for (const text of words) put('play-words', playCards.words({ ...signs[0], words: text }, true), 'words', 'h2, .micro');
  for (const entry of signs) {
    put('play-sign', playCards.runs(entry), 'sign', 'h2, b, .micro');
    const [above, score] = ['h2', 'b'].map(part => document.querySelector(`#play-sign ${part}`).getBoundingClientRect());
    if (score.top < above.bottom) faults.push(`the sign: the score is not under "${document.querySelector('#play-sign h2').textContent}"`);
    const out = fits.box(document.querySelector('#play-sign .sign'));
    if (out) faults.push(`the sign itself: ${out}`);
  }
  document.getElementById('play-sign').innerHTML = '';
  const his = { side: GameRules.HOME, slot: GameDays.HIM, runs: 0 }, others = many.map((runs, side) => ({ side, slot: 0, runs }));
  put('play-words', playCards.upWords(GameWords.sinceHis([his, ...others])), 'since', '.since, h2');
  // The card between two halves, in the longest innings there are.
  const { game } = state;
  try {
    for (const half of [GameRules.AWAY, GameRules.HOME]) for (const inning of [1, 12]) {
      state.game = { ...game, inning, half };
      put('play-card', playCards.card('sides'), 'sides', '.half > .micro, h2, .sides b');
      for (const name of document.querySelectorAll('#play-card .sides b')) if (name.scrollWidth > name.parentElement.parentElement.clientWidth) faults.push(`sides: "${name.textContent}" is wider than its card`);
    }
  } finally { state.game = game; }
  document.getElementById('play-card').innerHTML = '';
  return { faults, figures: `${words.length} results, ${signs.length} signs; widest ${Object.values(widest).map(({ width, text }) => `"${text}" ${Math.round(width)}`).join(', ')}; picture ${Math.round(seen.size()[0])}` };
}

// Page side: the card of what his at-bat changed, with each of `results` for its own: all of it in the picture, and its first line whole or broken at its dot.
function hisCard(results) {
  fits.still();
  const card = document.querySelector('#play-card .told'), [line] = card.children, [text] = line.childNodes, dot = text.data.indexOf('·'), own = text.data, faults = [], figures = [];
  for (const said of [own, ...results.map(result => `${own.slice(0, dot + 2)}${result}`)]) {
    text.data = said;
    faults.push(...[...card.children].map(fits.box).filter(Boolean));
    if (dot < 0 || fits.lines(text, 0, dot) > 1 || fits.lines(text, dot + 1, text.length) > 1) faults.push(`"${said}" is broken elsewhere than at its dot`);
    figures.push(`"${said}" on ${fits.lines(text, 0, text.length)}`);
  }
  text.data = own;
  return { faults, figures: `lines: ${figures.join(', ')}` };
}

// Page side: the picture's height, the deck's, and every button under it that is too low or not whole on the screen.
function underPicture(finger) {
  const deck = document.getElementById('full-game'), faults = [], step = document.body.dataset.playStep, buttons = [...deck.querySelectorAll('button')];
  for (const button of buttons) {
    const { left, top, right, bottom, height } = button.getBoundingClientRect(), words = button.dataset.do;
    if (height < finger) faults.push(`${step}: ${words} is ${height.toFixed(1)} px high`);
    if (Math.min(left, top, innerWidth - right, innerHeight - bottom) < 0) faults.push(`${step}: ${words} is not whole on the screen`);
    if (!button.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))) faults.push(`${step}: ${words} is covered`);
  }
  return { step, faults, buttons: buttons.map(({ dataset }) => dataset.do).join(' '), picture: seen.size()[1], deck: deck.getBoundingClientRect().height };
}

// Page side: "The game so far" opened, scrolled to its end, and closed by a press on it.
function wholeList() {
  document.querySelector('#full-game [data-do=list]').click();
  const list = document.getElementById('play-list'), rows = [...list.querySelectorAll('p')], faults = [], { length } = proof.fullGame.state.log;
  if (list.hidden || rows.length !== length) faults.push(`${rows.length} rows of ${length}`);
  const longer = list.scrollHeight - list.clientHeight, at = list.getBoundingClientRect(), picture = seen.sheet.getBoundingClientRect();
  if (at.top < picture.top || at.bottom > picture.bottom) faults.push('the list is not inside the picture');
  if (longer <= 0) faults.push('the game is not longer than the box: nothing to scroll');
  list.scrollTop = list.scrollHeight;
  const { left, top, right, bottom } = rows.at(-1).getBoundingClientRect();
  if (bottom > at.bottom || top < at.top || !rows.at(-1).contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2))) faults.push('its last row does not come up');
  list.click();
  if (!list.hidden) faults.push('a press on it does not close it');
  return { faults, figures: `${rows.length} rows, ${Math.round(longer)} px longer than its box of ${Math.round(at.height)}` };
}

// Page side: draws `entry` at `t` ms and keeps the moment for later.
function drawPlay(entry, t) {
  const play = PlayTimeline.make(entry, proof.TL.PlayCount.COUNT_PARK), { bases, outs } = PlayMoment.boardAt(play, t);
  window.moment = { play, t, bases, outs, batting: entry.side, from: null };
  proof.playView.draw(moment);
}

// Page side: `window.otherPark(on)`: a purple tower stands in the park, or the park is as it was.
function watchPark() {
  const { scene, THREE } = proof, tower = new THREE.Mesh(new THREE.BoxGeometry(60, 20, 60), new THREE.MeshBasicMaterial({ color: 0xff00ff }));
  tower.position.set(0, 10, -80);
  window.otherPark = on => { if (on) scene.add(tower); else tower.removeFromParent(); };
}

// Page side: pictures of the view. pictures.now() reads it, pictures.apart(a, b) is the share of px that differ clearly.
function watchPictures() {
  const now = () => { const { sheet } = seen; return sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data; };
  const apart = (a, b) => {
    if (a.length !== b.length) return 1;
    let off = 0;
    for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 24) off++;
    return off / (a.length / 4);
  };
  window.pictures = { now, apart };
}

// Page side, before the page itself runs, after the plays' own clock: the plays' first frames go by as soon as the page is loaded, before anything it asked for
// can arrive. `window.early`: whether the view was open then, and the id of the park that was on, null while none stands.
function openEarly() {
  const watch = new MutationObserver(() => {
    if (document.body?.dataset.loaded !== 'true') return;
    watch.disconnect();
    clock.pass(40);
    window.early = { isOpen: !document.getElementById('plays-from-above').hidden, park: proof.parkScene.shown?.id ?? null };
  });
  watch.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-loaded'] });
}

// Page side: what a full game shows of a park that is not to be had: the cover, its line, the step, how much of the game is played, and whether Skip
// and the gold button under the picture can be pressed.
function underCover() {
  const isThere = selector => document.querySelector(selector).getClientRects().length > 0;
  return { cover: isThere('#park-cover'), line: isThere('#park-failed') ? document.querySelector('#park-failed p').textContent : null, step: document.body.dataset.playStep,
    log: proof.fullGame.state.log.length, buttons: [...document.querySelectorAll('#full-game :is([data-do=skip], [data-do=step])')].map(({ dataset, disabled }) => `${dataset.do} ${disabled ? 'off' : 'on'}`).join(', ') };
}

// Page side: of the rows of the picture of `moment` that lie above the far end of the park's stands: how many there are, and the share of their px in
// which the picture there is now differs from window.last.
function aboveThePark() {
  const { THREE, toTL, parkScene, parkFromAbove, playView } = proof, { sheet } = seen, stands = new THREE.Box3();
  for (const level of parkScene.on.object.children.slice(1, 6)) stands.expandByObject(level);   // the seats to the roof
  const view = playView.viewOf(moment), farM = -toTL(new THREE.Vector3(0, 0, stands.min.z)).z;
  const rows = Math.max(0, Math.floor((parkFromAbove.toImage([0, farM])[1] - view.y) * view.k / view.height * sheet.height)), length = rows * sheet.width * 4;
  return { rows, of: sheet.height, share: rows ? pictures.apart(last.subarray(0, length), pictures.now().subarray(0, length)) : 0 };
}

// Page side: the at-bat as it is: where the game's camera is, its canvas, what of the men, ball and zone is seen, and the pixels of the field and of what
// is drawn over it. With `again` it is drawn once more first, else it is read as the view left it in this turn of the page.
function atBat(again) {
  const { camera, zone, baseball, landingRing, delivery, hitter, fielders, runners, renderer, render, turf } = proof;
  if (again) render();
  const field = renderer.domElement, over = document.getElementById('overlay');
  return { place: camera.matrixWorld.elements.join(), lens: camera.projectionMatrix.elements.join(), canvas: [field.width, field.height].join(),
    seen: [zone, baseball, landingRing, delivery.body, hitter.body, ...fielders, ...runners].map(({ visible }) => Number(visible)).join(''),
    feet: turf.uniforms.leadFoot.value.toArray().join(), picture: field.toDataURL(), over: over.toDataURL() };
}

// Page side: the game at his at-bat, as numbers: camera, canvas, where all that is seen stands (the men and the zone too) and the board, and whether the
// field is what stands in its place.
function atThePlate() {
  const { camera, zone, renderer, scene } = proof, { width, height } = renderer.domElement, things = [];
  const at = document.getElementById('field').getBoundingClientRect(), middle = document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2);
  const words = selector => document.querySelector(selector).textContent.replace(/\s+/g, ' ').trim();
  proof.render();
  scene.traverseVisible(({ type, matrixWorld }) => things.push(`${type} ${matrixWorld.elements.map(value => value.toFixed(5)).join()}`));
  return { place: camera.matrixWorld.elements.join(), lens: camera.projectionMatrix.elements.join(), canvas: [width, height, at.width, at.height].join(),
    seen: `${things.length} things, ${things.join(' | ')}`,
    zone: `${zone.visible} ${zone.matrixWorld.elements.join()}`, score: words('#game-score'), board: words('.scoreboard'),
    clear: String(!middle.closest('#plays-from-above')) };
}

export async function playsFromAboveSpec({ go, refresh, evaluate, call, until, untilCity, changeSize, shot, testPage, pageFile, baseFile, specPark, setPage }) {
  const drive = driver({ go, refresh, evaluate, call, until, untilCity, changeSize, testPage }), { run, press, screenIs, toStep } = drive, under = underChange(run);
  const { homers, words, signs } = scripted(pageFile), saves = savedGames(pageFile), failed = [];
  const rows = option('rows')?.split(','), isAsked = fits => !rows || rows.some(fits);
  // The warning a lost graphics memory brings is the page's own, and the rows that take the memory away ask for it.
  const LOST = /not taken: the graphics memory is gone$/;
  let count = 0;
  await drive.start();
  async function row(id, name, test, expected) {
    if (!isAsked(asked => asked === id.split(' ')[0])) return;
    count++;
    // A row that cannot be finished fails with what stopped it, and the next one goes on.
    let pass = false, told;
    try { [pass, told] = await test(); } catch (error) { told = `stopped: ${error.message.split('\n')[0]}`; }
    await drive.check(id, expected);
    console.log(`${id} ${pass ? 'PASS' : 'FAIL'} | ${name} | ${told}`);
    if (!pass) failed.push(id);
  }
  // What a row reads pictures and words with, on a page where the game has opened the view.
  const readies = async () => { await run(watchPictures); await run(watchWords); };
  const opened = async () => { await drive.opened(); await readies(); };
  // The full game going by, by the menu's signs: day 1 from its start, or on with day `goesOn` as the phone keeps it.
  const between = async (width, height, goesOn = null) => {
    await drive.between(width, height, { day: goesOn ?? DAYS[0], goesOn: goesOn !== null });
    await readies();
  };
  const openOn = async save => { await drive.openOn(save, SEED); await readies(); };
  // "Go bat", once it takes a press.
  async function toPlate() {
    await run(() => clock.pass(600));
    await press('#full-game .action[data-do=step]');
    await until(() => run(screenIs, 'at-bat'), 'His at-bat did not open');
  }
  async function goBat() {
    await press('#full-game [data-do=skip]');
    await toPlate();
  }
  // The game opens the view anew, and the one moment that pictures are compared by is drawn.
  const picture = async () => {
    await run(() => { proof.fullGameScreen.follow(); clock.pass(40); });
    await run(drawPlay, homers[0], 1500);
  };
  // `window.last`: the picture kept to compare with. apart() is the share of px in which the one there is now differs from it.
  const keep = () => run(() => { window.last = pictures.now(); });
  const apart = () => run(() => pictures.apart(last, pictures.now()));
  // Whatever comes of `test`, the specs' own park is picked after it: the phone keeps the pick, and the next rows are about that one.
  const thenSpecPark = test => async () => { try { return await test(); } finally { await drive.park(specPark); } };
  async function loseMemory() {
    await run(() => {
      window.context = proof.renderer.getContext();
      window.memory = context.getExtension('WEBGL_lose_context');
      memory.loseContext();
    });
    await until(() => evaluate('context.isContextLost()'), 'The graphics memory was not lost');
  }
  async function memoryBack() {
    // Long enough for the page to have been told, and for three to be ready for it again.
    await evaluate('new Promise(done => setTimeout(done, 300))');
    await evaluate('memory.restoreContext()');
    await until(() => evaluate('!context.isContextLost()'), 'The graphics memory did not come back');
    await evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))');
  }
  // A picture that is not the one before it, with something of the park hidden, and not an empty one either.
  const isNew = share => share > .001 && share < .5;
  const percent = share => `${(share * 100).toFixed(3)} %`;
  // A tab of the first size on the full game that the phone keeps.
  async function goOn({ day, game }) {
    await drive.standOn(day, game, SEED);
    await between(...SIZES[0], day);
  }
  const told = ({ faults, figures }) => [!faults.length, `${faults.length ? `${faults.length} faults, first ${faults.slice(0, 3).join('; ')}; ` : ''}${figures}`];
  // A row that the page changed under it must fail as well: `found` is how many faults that brought.
  const refused = ({ faults, figures }, found) => [!faults.length && found > 0, `${told({ faults, figures })[1]}; ${found ? `caught "the view half a picture low": ${found} faults` : 'MISSED "the view half a picture low"'}`];

  const infieldRow = where => row(`T9-bases ${where}`, 'with no play and the bases full, every man who runs, his ring and every bag are whole and clear of the words and the label', async () => {
    const drawn = await run(standing), faults = standingFaults(drawn);
    const found = await under('off', async () => standingFaults(await run(standing)).length);
    const ys = drawn.bags.map(({ y }) => Math.round(y));
    return refused({ faults, figures: `${drawn.size.map(Math.round).join(' x ')}, the bags from ${Math.min(...ys)} to ${Math.max(...ys)} down` }, found);
  });

  const isOfSizes = id => id.startsWith('T9-') && id !== 'T9-turn';
  for (const [width, height] of isAsked(isOfSizes) ? SIZES : []) {
    const where = `${width}x${height}`, decks = [];
    const deck = async () => decks.push(await run(underPicture, FINGER));
    await between(width, height);
    await infieldRow(where);
    await row(`T9-homers ${where}`, 'the ball of a homer to left, center and right stays in the picture', async () => {
      const seenNow = await run(wholeHomers, homers);
      return refused(seenNow, await under('off', async () => (await run(wholeHomers, homers)).faults.length));
    });
    await row(`T9-label ${where}`, `his team's label, in both halves, stands in the picture on one line, or on two in a picture narrower than ${NARROW} px`, async () => told(await run(teamLabel, NARROW)));
    await deck();
    await toStep('play');
    await deck();
    await press('#full-game [data-do=skip]');
    await run(() => clock.pass(20));
    await deck();
    await row(`T9-words ${where}`, 'the longest words, run signs, runs since his last at-bat and sides card stand in the picture, each line of them on one line, a sign\'s score under its words', async () => told(await run(longestWords, words, signs, MANY_RUNS)));
    await openOn(saves.changed);
    await deck();
    await row(`T9-his ${where}`, 'the card of what his at-bat changed is in the picture, its first line whole or broken at its dot', async () => told(await run(hisCard, LONG_RESULTS)));
    await openOn(saves.extra);
    await deck();
    await row(`T9-list ${where}`, 'the opened list holds the game, and scrolls to its last row', async () => told(await run(wholeList)));
    await row(`T9-deck ${where}`, `every button is ${FINGER} px high, on the screen and free, and at every step the picture and what is under it keep their heights`, async () => {
      const faults = decks.flatMap(each => each.faults), heights = [...new Set(decks.map(each => `picture ${each.picture}, deck ${each.deck}`))];
      if (heights.length > 1) faults.push(`${heights.length} heights`);
      return told({ faults, figures: `${heights.join(' and ')}; ${decks.map(each => `${each.step}: ${each.buttons}`).join(', ')}` });
    });
    await row(`T9-still ${where}`, 'with reduced motion a play is one still picture with its words, from its first frame on', async () => {
      const asks = value => call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
      await asks('reduce');
      try {
        await between(width, height);
        await toStep('play');
        const { faults, figures } = await run(() => {
          const all = document.getElementById('plays-from-above'), look = () => ({ picture: pictures.now(), html: all.innerHTML, moving: all.getAnimations({ subtree: true }).length });
          const first = look(), faults = [], said = document.querySelector('#play-words h2').textContent, before = proof.fullGame.state.log.length;
          clock.pass(1500);
          const later = look(), off = pictures.apart(first.picture, later.picture);
          if (off || first.html !== later.html) faults.push(`${(off * 100).toFixed(2)} % of the picture differs at 1500 ms, the words ${first.html === later.html ? 'do not' : 'do'}`);
          if (first.moving) faults.push(`${first.moving} movements`);
          if (!said) faults.push('no words at the first frame');
          if (proof.fullGame.state.log.length !== before) faults.push('the play was over by then');
          clock.pass(200);
          if (proof.fullGame.state.log.length !== before + 1) faults.push('the play did not end after it');
          return { faults, figures: `"${said}"` };
        });
        return told({ faults, figures });
      } finally { await asks('no-preference'); }
    });
  }
  if (isAsked(id => id === 'T9-bases')) {
    await between(...SIZES[0]);
    const low = await run(() => seen.size()[1]);
    await run(tall => { document.getElementById('park').style.cssText = `flex: none; height: ${tall}px`; }, TALL_BOX);
    await until(() => run(low => seen.size()[1] > low && seen.sheet.height === Math.round(seen.size()[1] * devicePixelRatio), low), 'The view kept its height');
    await infieldRow('a tall box');
  }
  await row('T9-turn', 'turned in mid-play, the same moment is drawn at the new size', async () => {
    const [before, after] = TURN;
    await between(...before);
    await run(drawPlay, homers[0], 1500);
    const was = await run(() => seen.size());
    await changeSize(...after, 2);
    await until(() => run(was => String(seen.size()) !== String(was) && seen.sheet.width === Math.round(seen.size()[0] * devicePixelRatio), was), 'The view kept its old size');
    const { size, off, blank } = await run(() => {
      const turned = pictures.now();
      proof.playView.draw(moment);
      const drawn = pictures.now();
      return { size: seen.size(), off: pictures.apart(turned, drawn), blank: turned.every(value => !value) };
    });
    await shot('plays-from-above-turned');
    return [off === 0 && !blank, `${was.map(Math.round).join('x')} to ${size.map(Math.round).join('x')}, ${off * 100} % of it differs from the moment drawn anew${blank ? ', and it is blank' : ''}`];
  });

  await liveRows({ drive, row, go, changeSize, testPage, pageFile });

  if (isAsked(id => ['T10-at-bat', 'T10-park', 'T10-canvas', 'T10-memory', 'T10-parks'].includes(id))) {
    await between(...SIZES[0]);
    await goBat();
  }
  // By hand: in the game the field has another height behind the view, so only this shows that open() itself changes nothing.
  await row('T10-at-bat', 'the camera, the canvas, the men, the zone and the picture of the at-bat are the same after open() and after close()', async () => {
    const { before, opened, closed, ms } = await run((atBat, entry, drawPlay) => {
      const before = atBat(true), begun = performance.now();
      proof.playView.open();
      seen.sheet.getContext('2d').getImageData(0, 0, 1, 1);
      const took = performance.now() - begun, opened = atBat(false);
      drawPlay(entry, 1500);
      const drawn = performance.now();
      for (let t = 0; t < 2000; t += 20) proof.playView.draw({ ...moment, t });
      seen.sheet.getContext('2d').getImageData(0, 0, 1, 1);
      const each = (performance.now() - drawn) / 100;
      proof.playView.close();
      return { before, opened, closed: atBat(true), ms: { took, each } };
    }, atBat, homers[0], drawPlay);
    const differs = Object.keys(before).flatMap(key => [before[key] !== opened[key] && `${key} after open()`, before[key] !== closed[key] && `${key} after close()`]).filter(Boolean);
    const told = `open() ${ms.took.toFixed(1)} ms, one draw ${ms.each.toFixed(2)} ms, ${before.seen} seen`;
    return [!differs.length && before.seen.includes('1'), differs.length ? `not the same: ${differs.join(', ')}; ${told}` : told];
  });
  await row('T10-park', 'another park in the scene is in the picture when the game opens the view again, and after retake() while it is open', async () => {
    await run(watchPark);
    await picture();
    await keep();
    await toPlate();
    await run(() => otherPark(true));
    await picture();
    const said = await run(() => {
      const again = pictures.apart(last, pictures.now());
      otherPark(false);
      proof.playView.retake();
      return { again, back: pictures.apart(last, pictures.now()) };
    });
    return [said.again > .02 && said.back === 0, `opened again ${(said.again * 100).toFixed(1)} % differs, with the first park back and retaken ${said.back * 100} %`];
  });
  await row('T10-canvas', 'a canvas that came back from the background as new is drawn on in full again', async () => {
    await picture();
    await keep();
    const off = await run(() => { seen.sheet.getContext('2d').reset(); proof.playView.draw(moment); return pictures.apart(last, pictures.now()); });
    return [off === 0, `${off * 100} % differs`];
  });
  await row('T10-memory','with the graphics memory gone the last picture stays, and a new one is taken once it is back', async () => {
    await run(watchPark);
    await picture();
    await keep();
    await loseMemory();
    const lost = await run(() => {
      proof.playView.retake();
      proof.playView.draw(moment);
      const apart = pictures.apart(last, pictures.now());
      // Another park meanwhile: only a new picture can show it.
      otherPark(true);
      return apart;
    });
    await memoryBack();
    const back = await run(() => { const apart = pictures.apart(last, pictures.now()); otherPark(false); proof.playView.retake(); const same = pictures.apart(last, pictures.now()); return { apart, same }; });
    return [lost === 0 && isNew(back.apart) && back.same < SAME, `gone: ${lost * 100} % differs; back, with another park: ${(back.apart * 100).toFixed(2)} %; with the first again: ${(back.same * 100).toFixed(3)} %`];
  }, LOST);
  await row('T10-parks', 'each park he picks in Settings is in the open view at once, as when the game opens it again, and it outlives the graphics memory', thenSpecPark(async () => {
    const faults = [], figures = [], openedAgain = async () => { await toPlate(); await picture(); };
    await picture();
    // The specs' own park is on as the row begins, so it is picked last.
    for (const id of [...PARKS.map(({ id }) => id).filter(id => id !== specPark), specPark]) {
      await keep();
      await drive.park(id);
      // A city that came while a play stood on the screen is in the picture from the next play on.
      await run(drawPlay, homers[0], 1500);
      const changed = await apart();
      await keep();
      await openedAgain();
      const again = await apart();
      if (changed <= OTHER) faults.push(`${id} picked: the picture is the one before, ${percent(changed)} differs`);
      if (again >= SAME) faults.push(`${id} picked: ${percent(again)} differs once opened again`);
      figures.push(`${id} picked ${percent(changed)}, opened again ${percent(again)}`);
      await keep();
      await loseMemory();
      // Only a new picture can show it.
      await run(() => { proof.parkScene.on.object.visible = false; });
      await memoryBack();
      const without = await apart();
      await run(() => { proof.parkScene.on.object.visible = true; });
      await openedAgain();
      const whole = await apart();
      if (!isNew(without)) faults.push(`${id}, the memory back: no new picture, ${percent(without)} differs without the park`);
      if (whole >= SAME) faults.push(`${id}, the memory back: ${percent(whole)} differs with the park there again`);
      figures.push(`memory back without it ${percent(without)}, with it ${percent(whole)}`);
    }
    return told({ faults, figures: figures.join('; ') });
  }), LOST);
  await row('T10-refresh', 'a refresh between two of his at-bats opens the screen with the same picture of the park', async () => {
    await goOn(saves.changed);
    // As text, which outlives the page.
    const look = () => run(() => { const { sheet } = seen, small = document.createElement('canvas'); Object.assign(small, { width: sheet.width, height: sheet.height }).getContext('2d').drawImage(sheet, 0, 0); return small.toDataURL(); });
    const before = await look(), step = await evaluate('document.body.dataset.playStep');
    await refresh();
    await opened();
    const { apart, blank, now } = await run(async before => {
      const image = new Image(), then = document.createElement('canvas'), is = pictures.now();
      image.src = before;
      await image.decode();
      Object.assign(then, { width: image.width, height: image.height }).getContext('2d').drawImage(image, 0, 0);
      return { apart: pictures.apart(then.getContext('2d').getImageData(0, 0, then.width, then.height).data, is), blank: is.every((value, i) => i % 4 === 3 || value === is[i % 4]), now: document.body.dataset.playStep };
    }, before);
    return [apart < SAME && !blank && now === step, `step "${step}", then "${now}"; ${(apart * 100).toFixed(3)} % differs${blank ? ', and it is blank' : ''}`];
  });
  await row('T10-parks-refresh', 'after a refresh that opens the view before the park he picked is loaded, that park is in the picture once it is on', thenSpecPark(async () => {
    const { id } = PARKS.at(-1);
    await goOn(saves.changed);
    await drive.park(id);
    const { identifier } = await call('Page.addScriptToEvaluateOnNewDocument', { source: `(${openEarly})()` });
    try { await refresh(); } finally { await call('Page.removeScriptToEvaluateOnNewDocument', { identifier }); }
    await opened();
    const early = await run(() => window.early ?? null), faults = [];
    if (!early?.isOpen || early.park !== null) faults.push(`the view did not open before the park was on: ${JSON.stringify(early)}`);
    await drive.parkIsOn(id);
    await run(drawPlay, homers[0], 1500);
    await keep();
    await goBat();
    await picture();
    const again = await apart();
    if (again >= SAME) faults.push(`${id}: ${percent(again)} differs once opened again`);
    return told({ faults, figures: `opened on ${early?.park ?? 'no park'}, then ${id}; opened again ${percent(again)}` });
  }));
  // Runs `body` on a copy of the page whose server answers by `send` (park-spec.mjs). The page's own faults are kept on the copy's address, so they
  // are read while the page is there; one fails row `id` in the place of what stopped it.
  async function onCopy(id, send, body) {
    const site = await serveBase('.', testPage, send);
    try { return await body(site.address); } finally {
      try { await drive.check(id); } finally { site.close(); }
    }
  }
  await row('T10-blocked', 'a full game loaded again with the parks\' file not to be had: the cover, no play runs, Skip and the gold button are off; tried again, the plays go on in Big', () => {
    let isGone = false;
    return onCopy('T10-blocked', (file, give, answer) => isGone && file === PARK_FILE ? notThere(answer) : give(), async address => {
      const faults = [], say = (is, what) => { if (!is) faults.push(what); };
      const BIG_FAILED = 'Big park could not be loaded.', OFF = 'skip off, step off';
      const STILL_MS = 10000;   // of the plays' clock: a card, the sides and more than one play would go by in it
      await changeSize(...SIZES[0], 2);
      await drive.openOn(saves.changed, SEED, { page: address, park: 'big' });
      isGone = true;
      await refresh();
      await drive.opened();
      await until(async () => (await run(underCover)).line === BIG_FAILED, `no "${BIG_FAILED}"`);
      const was = await run(underCover);
      await run(ms => clock.pass(ms), STILL_MS);
      const is = await run(underCover);
      say(was.cover && is.cover, 'there is no cover');
      say(is.step === was.step && is.log === was.log, `under the cover it went from step "${was.step}" and ${was.log} at-bats to "${is.step}" and ${is.log}`);
      say(was.buttons === OFF && is.buttons === OFF, `under the cover: ${was.buttons}, then ${is.buttons}`);
      isGone = false;
      await drive.tap('#park-again');
      await drive.parkIsOn('big');
      const went = await run(log => clock.until(() => proof.fullGame.state.log.length > log), is.log), now = await run(underCover);
      say(went && !now.cover && now.line === null && !now.buttons.includes(' off'), `tried again: ${JSON.stringify(now)}`);
      return told({ faults, figures: `step "${was.step}", ${was.log} at-bats under the cover, ${now.log} once Big was on` });
    });
  });
  await row('T8b', 'at Big the picture from above has the city, taken once, after the play that was on as it came; a city is not seen that far at Small', () => {
    const held = [];
    let isHeld = true;
    return onCopy('T8b', (file, give) => isHeld && file === CITY_KIT ? held.push(give) : give(), async address => {
      const faults = [], say = (is, what) => { if (!is) faults.push(what); };
      const city = () => run(() => ({ reach: proof.parkCity.reach, missing: proof.parkCity.isMissing })), takes = () => run(() => seen.takes.length);
      await drive.between(...SIZES[0], { page: address, park: 'big' });
      await readies();
      const before = await city();
      say(before.missing && before.reach === null, `before the city ${JSON.stringify(before)}`);
      // The picture of one moment before the city stands, and what is in the scene then. A homer's ball is high by then, and the view reaches past the
      // stands.
      await run(drawPlay, homers[0], BALL_HIGH_MS);
      await keep();
      await run(() => { window.sceneThen = new Set(proof.scene.children); });
      await toStep('play');
      await run(() => { clock.pass(200); window.onPlay = seen.last.play; });
      const had = await takes();
      isHeld = false;
      for (const give of held.splice(0)) give();
      await untilCity(() => run(() => !proof.parkCity.isMissing), 'Big\'s city did not come');
      await run(() => clock.pass(200));
      const during = await takes() - had, reach = (await city()).reach;
      say(await run(() => !!onPlay && seen.last.play === onPlay), 'no play was on as the city came');
      say(during === 0, `during the play it was taken ${during} times`);
      say(reach === 3000, `with the city it is seen ${reach} m far`);
      await run(() => clock.until(() => seen.last.play !== onPlay));
      await run(() => clock.pass(500));
      const after = await takes() - had;
      say(after === 1, `after the play it was taken ${after} times`);
      // The same moment again, as a play of its own.
      await run(drawPlay, homers[0], BALL_HIGH_MS);
      const came = await run(aboveThePark);
      say(came.rows > 0 && came.share > OTHER, `above the stands (${came.rows} rows of ${came.of}) ${percent(came.share)} differs from before the city`);
      // What has come into the scene since is the city: a picture taken without it must be another.
      await keep();
      const added = await run(() => {
        window.added = proof.scene.children.filter(each => !sceneThen.has(each));
        for (const each of added) each.visible = false;
        proof.playView.retake();
        return added.length;
      });
      const without = await run(aboveThePark);
      await run(() => { for (const each of added) each.visible = true; proof.playView.retake(); });
      say(added > 0 && without.share > OTHER, `${added} things came into the scene, and without them ${percent(without.share)} differs above the stands`);
      await drive.park('small');
      const small = await city();
      say(small.reach === null, `at Small ${JSON.stringify(small)}`);
      return told({ faults, figures: `${came.rows} rows of ${came.of} above the stands: ${percent(came.share)} from before the city, ${percent(without.share)} from the same without it; taken ${after} times` });
    });
  });
  if (baseFile) for (const [width, height] of TURN) await row(`T10-base ${width}x${height}`, `after "Go bat" camera, lens, canvas, men, zone, score and board are those of ${baseFile}`, async () => {
    const stands = {};
    await changeSize(width, height, 2);
    try {
      for (const file of [baseFile, pageFile]) {
        setPage(file);
        await drive.standOn(DAYS[0], null, SEED);
        await until(() => run(screenIs, 'between'), 'The full game did not open');
        await run(() => clock.pass(40));
        await goBat();
        // The field's canvas gets its new size in the next frame.
        await until(() => run(() => { const { domElement: field } = proof.renderer; return field.height === Math.floor(field.getBoundingClientRect().height * devicePixelRatio); }), 'The field kept the size of the plays from above');
        stands[file] = await run(atThePlate);
      }
    } finally { setPage(pageFile); }
    const [base, now] = [stands[baseFile], stands[pageFile]], differs = Object.keys(base).filter(key => base[key] !== now[key]);
    return [!differs.length && base.clear === 'true', `${differs.length ? `not the same: ${differs.map(key => `${key}: ${base[key].slice(0, 160)} / ${now[key].slice(0, 160)}`).join('; ')}; ` : ''}${now.canvas}, ${now.seen.split(',')[0]}, ${now.board}`];
  });
  else if (isAsked(id => id === 'T10-base')) console.log('T10-base LEFT OUT | no other copy of the page to compare with: give BASE=<its file>');
  await drive.stop();
  if (!count) throw Error('No row was run');
  if (failed.length) throw Error(`plays-from-above failed: ${failed.join(', ')}`);
}

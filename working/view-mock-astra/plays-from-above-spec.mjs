// Browser rows for the plays from above (page/main/plays-from-above.js, play-cards.js, play-view.js, play-men.js, park-from-above.js).
// Run with node shoot.mjs plays-from-above; T10-base needs another copy of the page: BASE=<its file> node shoot.mjs plays-from-above.
// `--rows=T10-parks,T10-refresh` runs only those, each by the first word of its id.
//   T9   at six sizes the bases, a man and a ring on each are whole and clear of the words at every zoom, a homer's ball never leaves the picture,
//        and after a turn the same moment is there at the new size; the label, the words, the signs, the cards, the buttons and the list fit; with
//        reduced motion a play is one still
//   T10  the picture is of the park that is in the scene now, it outlives the graphics memory and a refresh, and the at-bat is after it as it was before;
//        every park he picks in Settings is in the open view at once, and after a refresh as soon as it is loaded
// The game opens the view, and nothing moves by itself: the plays' clock runs only when a row lets it (`clock`). What the view draws is read off its
// canvas's own calls. The timeline's rules are play-timeline-check.mjs's, the clock's and the presses' plays-from-above-check.mjs's.
import { savedGames } from './full-game-spec.mjs';
import { walkDay } from './full-game-walk.mjs';
import { pageCaller } from './page-call.mjs';
import { PARKS, TODAY } from './park/parks.mjs';
import { option } from './results-spec.mjs';
import { loadPage } from './tl-blocks.mjs';

const SIZES = [[390, 844], [412, 807], [390, 664], [360, 740], [844, 340], [800, 330]], TURN = [[390, 844], [844, 340]];
// The tallest box a phone may give the picture, px: here the infield's width, not its height, says how near it is seen.
const TALL_BOX = 640;
const WORDS = 66;   // px at the foot of the picture that belong to the words
const FINGER = 44;   // px: no button is lower
// More runs than any stretch between two of his at-bats brings, both of two digits: the longest that line can be.
const MANY_RUNS = [12, 10];
// The longest names an at-bat of his can have (page/main/play-words.js), and one longer than any.
const LONG_RESULTS = ['Single to center', 'Ground-rule double', 'Home run to center'];
const SEED = '?seed=full-game';
// Shares of the picture's px: another park differs in more than OTHER, the same one in less than SAME.
const OTHER = .02, SAME = .005;
const BLOCKS = ['tl-physics', 'tl-play', 'tl-pitching', 'staff', 'leaderboard-rivals', 'lineup', 'game-rules', 'game-endings', 'game-days', 'game-script', 'game-words'];
const DAYS = [1, 2, 3, 4, 5, 6, 7], FIELDS = ['LF', 'CF', 'RF'];

// What the scripts of all days hold: { homers: the first to each field, plays: one of each that looks different, words: every result, signs: one entry
// for every run sign }.
function scripted(pageFile) {
  const page = loadPage(BLOCKS, pageFile), { runSign } = page.GameWords, homers = {}, plays = new Map(), words = new Set(), signs = new Map();
  for (const day of DAYS) walkDay(page, day, entry => {
    if ('scores' in entry) return;
    const { play: { kind, fielder, outs, scored }, before } = entry, looks = [kind, fielder, outs, scored.length, before.outs, before.bases.map(slot => slot >= 0)];
    if (kind === 'homer') homers[fielder] ??= entry;
    plays.set(JSON.stringify(looks), entry);
    words.add(entry.words);
    if (entry.runs) signs.set(JSON.stringify(runSign(entry)), entry);
  });
  const none = FIELDS.filter(field => !homers[field]);
  if (none.length) throw Error(`no day has a homer to ${none}`);
  return { homers: FIELDS.map(field => homers[field]), plays: [...plays.values()], words: [...words], signs: [...signs.values()] };
}

// Page side, before the page itself runs: `window.clock`, the plays' own frames. clock.pass(ms) lets them go by; clock.until(test) lets them go by
// until `test` gives true, and says whether it did.
function ownClock() {
  const FRAME_MS = 20, MOST_MS = 60000, ask = window.requestAnimationFrame.bind(window), drop = window.cancelAnimationFrame.bind(window), MINE = -1;
  let now = 0, frame = null;
  window.requestAnimationFrame = call => {
    if (call.name !== 'playFrame') return ask(call);
    frame = call;
    return MINE;
  };
  window.cancelAnimationFrame = id => { if (id === MINE) frame = null; else drop(id); };
  const pass = ms => {
    for (const end = now + ms; now < end;) {
      now += FRAME_MS;
      const call = frame;
      frame = null;
      call?.(now);
    }
  };
  window.clock = { pass, until: test => {
    for (const end = now + MOST_MS; now < end && !test();) pass(FRAME_MS);
    return test();
  } };
}

// Page side: `window.seen` in the page. seen.marks(moment) draws it and gives everything drawn on the park as boxes, { left, top, right, bottom,
// color, line: how wide an outline is, else 0, path: its points, corners: how many, 0 for a round one, man: the man it is part of }, in the picture's px. seen.meets(mark, box): they touch.
function watchView() {
  const sheet = document.querySelector('#plays-from-above canvas'), g = sheet.getContext('2d'), { playView, playMen } = proof;
  let marks = [], path = [], round = false, man = null;
  const instead = (name, first) => { const own = g[name]; g[name] = (...args) => { first(...args); return own.apply(g, args); }; };
  const boxOf = (points, more) => ({ left: Math.min(...points.map(([x]) => x)) - more, right: Math.max(...points.map(([x]) => x)) + more,
    top: Math.min(...points.map(([, y]) => y)) - more, bottom: Math.max(...points.map(([, y]) => y)) + more });
  const mark = (color, line) => { if (path.length) marks.push({ ...boxOf(path, line / 2), color, line, path, corners: round ? 0 : path.length, man }); };
  const oval = (x, y, rx, ry) => { round = true; path.push([x - rx, y - ry], [x + rx, y + ry]); };
  instead('beginPath', () => { path = []; round = false; });
  instead('moveTo', (x, y) => path.push([x, y]));
  instead('lineTo', (x, y) => path.push([x, y]));
  instead('ellipse', oval);
  instead('arc', (x, y, r) => oval(x, y, r, r));
  instead('fill', () => mark(g.fillStyle, 0));
  instead('stroke', () => mark(g.strokeStyle, g.lineWidth));
  instead('fillRect', (x, y, w, h) => { path = [[x, y], [x + w, y + h]]; round = false; mark(g.fillStyle, 0); });
  const drawMan = playMen.draw;
  playMen.draw = (...args) => { man = args[4]; drawMan(...args); man = null; };
  window.seen = { sheet, size: () => { const { width, height } = sheet.getBoundingClientRect(); return [width, height]; },
    meets({ left, top, right, bottom, line, path, corners }, box) {
      // A line is each of its parts, not all that lies between them.
      if (line && corners > 2) return path.slice(1).some((point, i) => seen.meets({ ...boxOf([path[i], point], line / 2), corners: 2 }, box));
      if (right <= box.left || left >= box.right || bottom <= box.top || top >= box.bottom) return false;
      // A round one leaves its corners free: how far the box's nearest point is from its middle, in its own half widths.
      const x = (left + right) / 2, y = (top + bottom) / 2, away = (at, low, high, half) => (Math.max(low, Math.min(at, high)) - at) / half;
      return corners > 0 || Math.hypot(away(x, box.left, box.right, right - x), away(y, box.top, box.bottom, bottom - y)) < 1;
    },
    marks(moment) { marks = []; playView.draw(moment); return marks; } };
}

// Page side: the bases full and a man at bat, at zooms from the infield to the whole field. What is not whole above the words is a fault.
function wholeInfield(words) {
  const [width, height] = seen.size(), faults = [], figures = [];
  for (const from of [0, .25, .5, .75, 1]) {
    const marks = seen.marks({ play: null, t: 0, bases: [1, 2, 3], outs: 0, batting: 1, from, batter: 4 });
    const rings = marks.filter(({ man, line, corners }) => !man && line && !corners), bases = marks.filter(({ man, line, corners }) => !man && !line && corners === 5);
    const runners = new Set(marks.filter(({ man }) => man?.runner).map(({ man }) => man)), men = marks.filter(({ man }) => man?.runner);
    if (rings.length !== 4 || bases.length !== 3 || runners.size !== 4) faults.push(`zoom ${from}: ${rings.length} rings, ${bases.length} bases, ${runners.size} men`);
    for (const [what, all] of Object.entries({ rings, bases, men })) for (const { left, top, right, bottom } of all) {
      const over = Math.max(-left, -top, right - width, bottom - (height - words));
      if (over > 0) faults.push(`zoom ${from}: one of the ${what} is ${over.toFixed(1)} px out`);
    }
    const all = [...rings, ...bases, ...men];
    figures.push(`${from}: ${Math.min(...all.map(({ left }) => left)).toFixed()} to ${Math.max(...all.map(({ right }) => right)).toFixed()} by ${Math.min(...all.map(({ top }) => top)).toFixed()} to ${Math.max(...all.map(({ bottom }) => bottom)).toFixed()}`);
  }
  return { faults, figures: `${width}x${height}, zoom ${figures.join('; ')}` };
}

// Page side: the ball of each homer, every 50 ms of its way from the bat until it is down.
function wholeHomers(homers) {
  const [width, height] = seen.size(), faults = [];
  let balls = 0, nearest = Infinity;
  for (const entry of homers) {
    const play = PlayTimeline.make(entry, proof.TL.PlayCount.COUNT_PARK), { t: down } = play.events.find(({ what }) => what === 'gone');
    for (let t = play.contact; t < down; t += 50) {
      const { bases, outs } = PlayMoment.boardAt(play, t), glow = seen.marks({ play, t, bases, outs, batting: entry.side, from: 0 }).filter(({ corners, line, right, left, color, man }) => !man && !corners && !line && right - left > 12 && color.startsWith('rgba(255, 243, 209'));
      if (glow.length !== 1) { faults.push(`${entry.play.fielder} at ${t} ms: ${glow.length} balls`); continue; }
      const [{ left, top, right, bottom }] = glow, room = Math.min(left, top, width - right, height - bottom);
      balls++;
      nearest = Math.min(nearest, room);
      if (room < 0) faults.push(`${entry.play.fielder} at ${t} ms: the ball is ${(-room).toFixed(1)} px out`);
    }
  }
  return { faults, figures: `${balls} balls of ${homers.length} homers, never nearer than ${nearest.toFixed(1)} px to an edge` };
}

// Page side: what is drawn of each play, every `step` ms from the bat to its end, that touches the label of his team.
function clearLabel(plays, step) {
  const picture = seen.sheet.getBoundingClientRect(), { left, top, right, bottom } = document.getElementById('play-team').getBoundingClientRect(), faults = [];
  const label = { left: left - picture.left, top: top - picture.top, right: right - picture.left, bottom: bottom - picture.top };
  let moments = 0;
  for (const entry of plays) {
    const play = PlayTimeline.make(entry, proof.TL.PlayCount.COUNT_PARK);
    for (let t = play.contact; t < play.dur; t += step) {
      const { bases, outs } = PlayMoment.boardAt(play, t), over = seen.marks({ play, t, bases, outs, batting: entry.side, from: 0 }).filter(mark => seen.meets(mark, label));
      moments++;
      if (over.length) faults.push(`${entry.words} at ${Math.round(t)} ms: ${over[0].man ? 'a man' : over[0].corners ? 'the way or a tag' : 'a ring or the ball'} ${Math.round(over[0].left)} to ${Math.round(over[0].right)} by ${Math.round(over[0].top)} to ${Math.round(over[0].bottom)}`);
    }
  }
  return { faults, figures: `${moments} moments of ${plays.length} plays, label ${Object.values(label).map(Math.round).join(' ')}, type ${parseFloat(getComputedStyle(document.getElementById('play-team')).fontSize)} px` };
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
  window.moment = { play, t, bases, outs, batting: entry.side, from: 0 };
  proof.playView.draw(moment);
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

// Page side: picks a park as a player does: the sheet opened, which fills the list, the list changed, the sheet closed.
function pickPark(id) {
  document.getElementById('open-settings').click();
  const list = document.getElementById('pick-park');
  list.value = id;
  list.dispatchEvent(new Event('change'));
  document.getElementById('settings-done').click();
}

// Page side, before the page itself runs, after ownClock: the plays' first frames go by as soon as the page is loaded, before anything it asked for
// can arrive. `window.early`: whether the view was open then, and the id of the park that was on, null for today's.
function openEarly() {
  const watch = new MutationObserver(() => {
    if (document.body?.dataset.loaded !== 'true') return;
    watch.disconnect();
    clock.pass(40);
    window.early = { isOpen: !document.getElementById('plays-from-above').hidden, park: proof.parkScene.shown?.id ?? null };
  });
  watch.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-loaded'] });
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

export async function playsFromAboveSpec({ go, refresh, evaluate, call, until, changeSize, shot, testPage, pageFile, baseFile, setPage }) {
  const run = pageCaller(evaluate), { homers, plays, words, signs } = scripted(pageFile), saves = savedGames(pageFile), failed = [];
  const rows = option('rows')?.split(','), isAsked = fits => !rows || rows.some(fits);
  let count = 0;
  const { identifier } = await call('Page.addScriptToEvaluateOnNewDocument', { source: `(${ownClock})()` });
  async function row(id, name, test) {
    if (!isAsked(asked => asked === id.split(' ')[0])) return;
    count++;
    const [pass, told] = await test();
    console.log(`${id} ${pass ? 'PASS' : 'FAIL'} | ${name} | ${told}`);
    if (!pass) failed.push(id);
  }
  const screenIs = name => document.body.dataset.gameScreen === name && !document.body.hasAttribute('data-menu');
  const press = selector => run(at => document.querySelector(at).click(), selector);
  // The game has opened the view: its first frame does. It stands at the start of its first step.
  async function opened() {
    await until(() => run(screenIs, 'between'), 'The full game did not open');
    await run(() => clock.pass(40));
    if (await run(() => document.getElementById('plays-from-above').hidden)) throw Error('The first frame did not open the view');
    await run(watchView);
    await run(watchPictures);
    await run(watchWords);
  }
  // The full game going by, by the menu's signs: day 1 from its start, or on with day `goesOn` as the phone keeps it.
  async function between(width, height, goesOn = null) {
    await changeSize(width, height, 2);
    await go(testPage);
    // An unfinished game would be asked about first, and the page has read it by now.
    if (goesOn === null && await run(() => { const kept = localStorage.getItem(GameSave.KEY) !== null; localStorage.removeItem(GameSave.KEY); return kept; })) await refresh();
    for (const sign of ['[data-group=count]', '[data-group=days]', `#day-tabs [data-day="${goesOn ?? DAYS[0]}"]`, '#day-detail [data-do=play]']) await press(sign);
    await opened();
  }
  // A tab that stands on day `day` of a phone that keeps `game`, or no game, is loaded again.
  async function standOn(day, game = null) {
    await go(testPage + SEED);
    await run((day, game) => {
      localStorage.removeItem(GameSave.KEY);
      if (game) GameSave.open(localStorage).keep(game);
      history.pushState({ mode: 'slow', day }, '');
    }, day, game);
    await refresh();
  }
  const openOn = async ({ day, game }) => { await standOn(day, game); await opened(); };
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
  const toStep = async kind => { if (!await run(kind => clock.until(() => document.body.dataset.playStep === kind), kind)) throw Error(`The step "${kind}" did not come`); };
  // The game opens the view anew, and the one moment that pictures are compared by is drawn.
  const picture = async () => {
    await run(() => { proof.fullGameScreen.follow(); clock.pass(40); });
    await run(drawPlay, homers[0], 1500);
  };
  // `window.last`: the picture kept to compare with. apart() is the share of px in which the one there is now differs from it.
  const keep = () => run(() => { window.last = pictures.now(); });
  const apart = () => run(() => pictures.apart(last, pictures.now()));
  async function pick(id) {
    await run(pickPark, id);
    await isOn(id);
  }
  const isOn = id => until(() => run((id, today) => (proof.parkScene.shown?.id ?? today) === id, id, TODAY), `The park ${id} did not come on`);
  // Whatever comes of `test`, today's park is picked after it: the phone keeps the pick, and the next rows are about today's.
  const thenTodays = test => async () => { try { return await test(); } finally { await pick(TODAY); } };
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
    await standOn(day, game);
    await between(...SIZES[0], day);
  }
  const told = ({ faults, figures }) => [!faults.length, `${faults.length ? `${faults.length} faults, first ${faults.slice(0, 3).join('; ')}; ` : ''}${figures}`];

  const infieldRow = where => row(`T9-bases ${where}`, 'every base, the man and the ring on it are whole above the words, at every zoom', async () => {
    return told(await run(wholeInfield, WORDS));
  });

  const isOfSizes = id => id.startsWith('T9-') && id !== 'T9-turn';
  for (const [width, height] of isAsked(isOfSizes) ? SIZES : []) {
    const where = `${width}x${height}`, decks = [];
    const deck = async () => decks.push(await run(underPicture, FINGER));
    await between(width, height);
    await infieldRow(where);
    await row(`T9-homers ${where}`, 'the ball of a homer to left, center and right stays in the picture', async () => told(await run(wholeHomers, homers)));
    await row(`T9-label-homers ${where}`, 'nothing of a homer to left, center or right touches the label of his team', async () => told(await run(clearLabel, homers, 50)));
    await row(`T9-label ${where}`, 'no man, ring, ball or tag of any play touches it', async () => told(await run(clearLabel, plays, 100)));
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

  if (isAsked(id => ['T10-at-bat', 'T10-park', 'T10-memory', 'T10-parks'].includes(id))) {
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
    // The purple tower beyond the wall in place of the wall's padding, or the park as it was.
    await run(() => {
      const { scene, THREE, padding } = proof, tower = new THREE.Mesh(new THREE.BoxGeometry(60, 20, 60), new THREE.MeshBasicMaterial({ color: 0xff00ff }));
      tower.position.set(0, 10, -80);
      window.otherPark = on => { padding.visible = !on; if (on) scene.add(tower); else tower.removeFromParent(); };
    });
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
  await row('T10-memory', 'with the graphics memory gone the last picture stays, and a new one is taken once it is back', async () => {
    await picture();
    await keep();
    await loseMemory();
    const lost = await run(() => {
      proof.playView.retake();
      proof.playView.draw(moment);
      const apart = pictures.apart(last, pictures.now());
      // Another park meanwhile: only a new picture can show it.
      proof.padding.visible = false;
      return apart;
    });
    await memoryBack();
    const back = await run(() => { const apart = pictures.apart(last, pictures.now()); proof.padding.visible = true; proof.playView.retake(); const same = pictures.apart(last, pictures.now()); return { apart, same }; });
    return [lost === 0 && isNew(back.apart) && back.same < SAME, `gone: ${lost * 100} % differs; back, without the wall's padding: ${(back.apart * 100).toFixed(2)} %; with it again: ${(back.same * 100).toFixed(3)} %`];
  });
  await row('T10-parks', 'each park he picks in Settings is in the open view at once, as when the game opens it again, and it outlives the graphics memory', thenTodays(async () => {
    const faults = [], figures = [], openedAgain = async () => { await toPlate(); await picture(); };
    await picture();
    for (const id of [...PARKS.map(({ id }) => id), TODAY]) {
      await keep();
      await pick(id);
      const changed = await apart();
      await keep();
      await openedAgain();
      const again = await apart();
      if (changed <= OTHER) faults.push(`${id} picked: the picture is the one before, ${percent(changed)} differs`);
      if (again >= SAME) faults.push(`${id} picked: ${percent(again)} differs once opened again`);
      figures.push(`${id} picked ${percent(changed)}, opened again ${percent(again)}`);
      if (id === TODAY) continue;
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
  }));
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
  await row('T10-parks-refresh', 'after a refresh that opens the view before the park he picked is loaded, that park is in the picture once it is on', thenTodays(async () => {
    const { id } = PARKS.at(-1);
    await goOn(saves.changed);
    await pick(id);
    const { identifier } = await call('Page.addScriptToEvaluateOnNewDocument', { source: `(${openEarly})()` });
    try { await refresh(); } finally { await call('Page.removeScriptToEvaluateOnNewDocument', { identifier }); }
    await opened();
    const early = await run(() => window.early ?? null), faults = [];
    if (!early?.isOpen || early.park !== null) faults.push(`the view did not open before the park was on: ${JSON.stringify(early)}`);
    await isOn(id);
    await run(drawPlay, homers[0], 1500);
    await keep();
    await goBat();
    await picture();
    const again = await apart();
    if (again >= SAME) faults.push(`${id}: ${percent(again)} differs once opened again`);
    return told({ faults, figures: `opened on ${early?.park ?? TODAY}, then ${id}; opened again ${percent(again)}` });
  }));
  if (baseFile) for (const [width, height] of TURN) await row(`T10-base ${width}x${height}`, `after "Go bat" camera, lens, canvas, men, zone, score and board are those of ${baseFile}`, async () => {
    const stands = {};
    await changeSize(width, height, 2);
    try {
      for (const file of [baseFile, pageFile]) {
        setPage(file);
        await standOn(DAYS[0]);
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
  await call('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  if (!count) throw Error('No row was run');
  if (failed.length) throw Error(`plays-from-above failed: ${failed.join(', ')}`);
}

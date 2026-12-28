// Browser rows for the full game: its day board, the question about an unfinished one, a refresh at any moment, the level and the time it
// gives, the end of the game under quick fingers, and what every screen of it measures. `node shoot.mjs full-game` runs them;
// `--only=G3a,SIDE-pair` runs some of them, a row named by its id with "-" for each space.
// The full-game checks and game-save-check.mjs hold its rules, its words and its save in node.
import { pageCaller } from './page-call.mjs';
import { option } from './results-spec.mjs';
import { underFinger } from './ring-finger.mjs';
import { loadPage } from './tl-blocks.mjs';

// ---- The saved games the rows start from ----
// They are made with the page's own blocks: the scripted at-bats are the day's, and his own are results the rules know.
const BLOCKS = ['tl-physics', 'tl-play', 'tl-pitching', 'staff', 'leaderboard-rivals', 'lineup', 'game-rules', 'game-days', 'game-script', 'game-save', 'result-points', 'game-words'];
// What an at-bat of his may come to here, in the order a search tries them, and the points of the pitches of his first at-bat, his second and so on:
// as in a game that is played, no two of his at-bats on the final screen are worth the same.
const HIS_RESULTS = ['HR8', '2B7', '1B9', 'BB', 'GO4', 'K'], PITCH_SCORES = [[40, 75, 62], [75, 100], [0, 75, 55, 50], [75, 75, 97], [55, 38]];
// The at-bats a game must still have when the rows watch it end by itself, and the at-bats and innings of the tallest final screen.
const LINES_LEFT = 4, TALLEST = { atBats: 5, innings: 10 };
// Any number does: the page counts its pitches on from it.
const PITCHES_THROWN = 40;

export function savedGames(pageFile) {
  const { GameDays, GameRules, GameSave, GameScript, GameWords, Lineup, ResultPoints, Staff } = loadPage(BLOCKS, pageFile);
  const { HOME, AWAY, INNINGS } = GameRules, { HIM } = GameDays, kind = Object.keys(Staff.KINDS)[0];
  const hits = ['1B', '2B', '3B', 'HR'], atBatsOf = ({ log }) => log.filter(GameWords.isHis);
  const lead = ({ game: { runs } }) => runs[HOME] - runs[AWAY], waits = state => GameScript.waits(state);

  // The state after an at-bat of his that came to `token`.
  function bats(state, token) {
    const { game } = state, { code } = GameRules.parse(token), bases = hits.indexOf(code) + 1;
    const { words, ...play } = GameRules.resolve(token, game.outs, game.bases, HIM, slot => GameDays.TEAMS[HOME].men[slot].speed);
    const line = Lineup.credit({ walk: code === 'BB', strikeout: code === 'K', runs: GameRules.fold(game, play).runs,
      play: ['BB', 'K'].includes(code) ? null : { hit: bases > 0, bases, outs: play.outs, scoring: code === 'HR' ? 'home_run' : '' } });
    return GameScript.his(state, play, words, { scores: PITCH_SCORES[atBatsOf(state).length % PITCH_SCORES.length], line });
  }
  // Every state a game can come to from `state`, one after the other. A script that runs out ends that game.
  function* states(state) {
    yield state;
    if (waits(state) === 'over') return;
    if (waits(state) === 'his') { for (const token of HIS_RESULTS) yield* states(bats(state, token)); return; }
    let next;
    try { next = GameScript.next(state); } catch (error) { if (error instanceof GameScript.RanOut) return; throw error; }
    yield* states(next);
  }
  function first(days, fits) {
    for (const day of days) for (const state of states(GameScript.start(day))) if (fits(state)) return state;
    return null;
  }
  // The first state of `days` that fits the first of `wants` any state fits: a later one of `wants` is the nearest thing to it.
  function find(what, days, ...wants) {
    for (const [i, fits] of wants.entries()) {
      const state = first(days, fits);
      if (state) return { what: i ? `${what} (the nearest: choice ${i + 1})` : what, state };
    }
    throw Error('No game is ' + what);
  }
  // The end of the game when it comes without another at-bat of his: { state, lines: the scripted at-bats up to it }, else null.
  function endOf(state) {
    let lines = 0;
    for (; waits(state) === 'scripted'; lines++) state = GameScript.next(state);
    return waits(state) === 'over' ? { state, lines } : null;
  }
  // His at-bat under way at `balls` and `strikes`.
  const inTrip = ({ what, state }, balls, strikes) => {
    const pitches = Array(balls + strikes);
    return { what: `${what}, ${balls}-${strikes} on him`, state: { ...state, trip: { balls, strikes, kinds: pitches.fill(kind), scores: [...pitches.keys()].map(i => PITCH_SCORES[0][i % PITCH_SCORES[0].length]) } } };
  };

  const days = GameDays.DAYS.map(({ day }) => day), others = days.filter(day => day !== 3), on = game => game.bases.some(slot => slot >= 0);
  const behindIn = innings => state => waits(state) === 'his' && atBatsOf(state).length > 0 && innings.includes(state.game.inning) && lead(state) < 0 && on(state.game);
  const overWith = won => state => state.game.over && state.game.inning === INNINGS && (lead(state) > 0) === won && atBatsOf(state).length >= 4;
  const unfinished = find('day 3 unfinished, behind, men on, him up next', [3], behindIn([5]), behindIn([4, 6]));
  const lostWith = end => end !== null && lead(end.state) < 0;
  const last = find('his last at-bat, and a strikeout in it loses the game', others.filter(day => first([day], overWith(true))), state => waits(state) === 'his' && lostWith(endOf(bats(state, 'K'))));
  const win = find('a finished win, on the day of that last at-bat', [last.state.day], overWith(true));
  const goingBy = state => waits(state) === 'scripted' && atBatsOf(state).length > 0 && GameWords.isHis(state.log.at(-1)) && state.log.at(-1).runs > 0;
  // An at-bat of his with runs, clutch points and a teammate who then brings him home: the longest line of "How you changed the game".
  const hasLongest = ({ log }) => log.some((entry, i) => GameWords.isHis(entry) && ResultPoints.clutch(entry) > 0 && GameWords.changed(log, i).then);
  const found = {
    unfinished,
    atBat: inTrip(unfinished, 1, 1),
    win,
    loss: find('a finished loss', others.filter(day => day !== win.state.day), overWith(false)),
    tallest: find(`a final of ${TALLEST.innings} innings with ${TALLEST.atBats} at-bats of his`, days,
      state => state.game.over && state.game.inning === TALLEST.innings && atBatsOf(state).length === TALLEST.atBats,
      state => state.game.over && state.game.inning >= TALLEST.innings && atBatsOf(state).length >= TALLEST.atBats - 1),
    extra: find('a day under way in extra innings', days, state => waits(state) === 'his' && state.game.inning > INNINGS),
    longest: find('a final screen with the longest line', days, state => state.game.over && hasLongest(state)),
    changed: find('the game going by after an at-bat of his that changed it', others, state => goingBy(state) && on(state.game) && ResultPoints.clutch(state.log.at(-1)) > 0, goingBy),
    ending: find(`${LINES_LEFT} or more at-bats from an end without him`, others, state => endOf(state)?.lines >= LINES_LEFT),
    lastAtBat: inTrip(last, 0, 2)
  };

  // The state as the phone keeps it (main/full-game.js, `save`).
  function gameOf({ day, log, trip }) {
    const his = log.filter(GameWords.isHis).map(({ play, words, scores, line }) => ({ play, words, scores, line }));
    const pitches = his.reduce((sum, { scores }) => sum + scores.length, trip.scores.length), row = { kind, stage: 'first', region: Object.keys(Staff.SWING_PCT.first)[0], swung: false, worth: 0 };
    return { day, number: PITCHES_THROWN, memory: GameSave.memoryOf(Array(pitches).fill(row)).seen, played: log.length, his, trip };
  }
  // The save read back as a reload reads it: what it says went wrong, or null.
  function problemOf(game) {
    let text = null;
    const storage = { getItem: () => text, setItem: (_, next) => { text = next; } };
    GameSave.open(storage).keep(game);
    const { game: read, problem } = GameSave.open(storage);
    return problem ?? (read ? null : 'no game was read');
  }
  return Object.fromEntries(Object.entries(found).map(([name, { what, state }]) => {
    const game = gameOf(state), { runs, inning } = state.game;
    return [name, { what, game, state, problem: problemOf(game), waits: waits(state), day: state.day, lines: endOf(state)?.lines, won: lead(state) > 0,
      said: `day ${state.day}, inning ${inning}, ${GameWords.standing(runs)}, ${atBatsOf(state).length} at-bats of his` + (state.trip.scores.length ? `, ${state.trip.balls}-${state.trip.strikes} on him` : '') }];
  }));
}

// ---- Page side ----
// The first element on the screen that fits `selector`: the middle of it (`across` of its width), its words, and what covers that point.
function buttonAt(selector, across = .5) {
  const button = [...document.querySelectorAll(selector)].find(each => each.getClientRects().length > 0 && !each.disabled);
  if (!button) return null;
  const box = button.getBoundingClientRect(), x = box.left + across * box.width, y = box.top + box.height / 2, top = document.elementFromPoint(x, y);
  return { x, y, words: button.textContent.trim(), covered: button.contains(top) ? null : top?.id || top?.className || top?.tagName || 'the edge of the screen' };
}
// Which screen is on, and the game as it stands.
function gameNow() {
  const { fullGame: { on, day, state }, levelInForce } = proof, { phase, swing } = proof.game;
  return { screen: document.body.hasAttribute('data-menu') ? 'menu' : document.body.dataset.gameScreen ?? null, on, day, level: levelInForce(), phase, swung: !!swing,
    played: on ? state.log.length : 0, game: on ? state.game : null, trip: on ? state.trip : null };
}
// The game as it stood after `played` at-bats.
const gameAfter = played => { const { log, game } = proof.fullGame.state; return log.length < played ? null : log[played]?.before ?? game; };
// The day board: its heading, each tab as it is read out and whether it can be pressed where it stands, and what is told of the picked day.
const boardNow = () => {
  const words = each => each.textContent.replace(/\s+/g, ' ').trim(), detail = document.getElementById('day-detail');
  return { heading: document.getElementById('days-heading').textContent, problem: document.getElementById('day-problem').textContent, told: words(detail),
    runs: [...detail.querySelectorAll('.runs strong')].map(words).join('–'), buttons: [...detail.querySelectorAll('button')].map(words),
    tabs: [...document.querySelectorAll('#day-tabs [data-day]')].map(tab => {
      const box = tab.getBoundingClientRect();
      return { day: Number(tab.dataset.day), label: tab.getAttribute('aria-label'), picked: tab.getAttribute('aria-pressed') === 'true', focused: tab === document.activeElement, wide: box.width,
        open: !tab.disabled && tab.getClientRects().length > 0 && tab.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)) };
    }) };
};
// The names of the days that any text or label of the page has, on the screen or not.
function dayNames() {
  const all = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT), said = [document.title];
  while (all.nextNode()) if (!all.currentNode.parentElement.closest('script, style')) said.push(all.currentNode.data);
  for (const name of ['aria-label', 'title', 'alt', 'aria-description']) for (const each of document.querySelectorAll(`[${name}]`)) said.push(each.getAttribute(name));
  const text = said.join('\n').toLowerCase();
  return { texts: said.length, names: GameDays.DAYS.map(({ kind }) => kind).filter(kind => text.includes(kind.toLowerCase())) };
}
// The level picker of the open Settings: its words, or null when its row is not shown.
const pickerNow = () => { const picker = document.getElementById('level'); return picker.getClientRects().length ? picker.selectedOptions[0].textContent.trim() : null; };
// Every control on the screen that says "Watch".
const watchSigns = () => [...document.querySelectorAll('button, select, input, a, [role=button], [data-do]')].filter(each => each.getClientRects().length > 0)
  .map(each => [each.textContent, each.getAttribute('aria-label'), each.getAttribute('title')].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()).filter(words => /\bwatch/i.test(words));
const savedText = () => localStorage.getItem(GameSave.KEY);
// The phone keeps this game: the page finds it when it is loaded again.
const keepGame = game => GameSave.open(localStorage).keep(game);
// What is on between his at-bats stands for `ms` of its own clock, a slow frame counted for no more than FRAME_MS, and then that clock is held.
function holdPlays(ms) {
  const FRAME_MS = 50;
  return new Promise(done => {
    let stood = 0, last = null;
    const frame = now => {
      stood += last === null ? 0 : Math.min(FRAME_MS, now - last);
      last = now;
      if (stood < ms) return requestAnimationFrame(frame);
      proof.playClock.hold('check');
      done(true);
    };
    requestAnimationFrame(frame);
  });
}
const viewIsOpen = () => !document.getElementById('plays-from-above').hidden;
// Takes the park from above once more, after noteDrawing: { taken: the pictures it took, him, shadow, zone: whether any of them had it, covered: the
// view stands over the middle of the field }.
function parkTaken() {
  const { left, top, width, height } = document.getElementById('field').getBoundingClientRect(), over = document.elementFromPoint(left + width / 2, top + height / 2);
  parksDrawn.length = 0;
  proof.playView.retake();
  const has = what => parksDrawn.some(drawn => drawn[what]);
  return { taken: parksDrawn.length, him: has('him'), shadow: has('shadow'), zone: has('zone'), covered: !!over?.closest('#plays-from-above') };
}
// Writes down every click of the full game's box: what it landed on, and when.
function noteClicks() {
  window.clicksSeen = [];
  document.addEventListener('click', event => clicksSeen.push({ on: event.target.closest('button')?.textContent.trim() ?? 'no button', at: performance.now() }), true);
}
// Steps the pitch, a frame of 16 ms at a time and with nothing drawn, up to a moment: "open" (he may swing), "shut" (no longer) or "over".
// `inZone` makes it a strike or a ball before it is thrown. Gives the ms it took, or null when the moment did not come.
function stepPitch(moment, inZone = null) {
  const { game, renderer, camera } = proof, draw = renderer.render, MOST_MS = 60000;
  const open = () => document.querySelector('#deck [data-do=swing]')?.disabled === false;
  const reached = { open, shut: () => !open(), over: () => game.phase === 'review' }[moment];
  kit.stop();
  if (inZone !== null) game.pitch.inZone = inZone;
  renderer.render = () => camera.updateMatrixWorld();
  const from = Math.max(performance.now(), game.pitch.frameAt ?? 0);
  let now = from;
  while (!reached() && now - from < MOST_MS) kit.step(now += 16);
  renderer.render = draw;
  proof.render();
  return reached() ? now - from : null;
}
// The menu's and the panels' own movements are over: what is measured stays where it is.
const stillness = () => Promise.all(document.getAnimations().filter(each => each.playState === 'running' && each.effect.getComputedTiming().endTime < Infinity).map(each => each.finished.catch(() => {}))).then(() => true);

// Measures the screen that is on: { faults: what breaks a rule, figures: what was measured }. `width` and `height` are the ones asked for: a
// page that is too wide can make the window's own grow. Only the texts and buttons in what fits the selector `of` are looked at.
function measureScreen({ width, height, press, chip, of = '*' }) {
  const faults = [], NEAR = .75, root = document.querySelector('dialog[open]') ?? (document.body.hasAttribute('data-menu') ? document.getElementById('menu') : document.querySelector('main'));
  const shown = each => { const box = each.getBoundingClientRect(); return each.getClientRects().length > 0 && box.width > 1 && box.height > 1 && getComputedStyle(each).visibility !== 'hidden'; };
  const brief = text => { const words = text.replace(/\s+/g, ' ').trim(); return words.length > 40 ? words.slice(0, 40) + '…' : words; };
  const px = n => Math.round(10 * n) / 10;
  // How far `box` stands out of `frame`, the worst side.
  const out = (box, frame) => Math.max(frame.left - box.left, box.right - frame.right, frame.top - box.top, box.bottom - frame.bottom);
  const screen = { left: 0, top: 0, right: width, bottom: height };
  const around = each => { const list = []; for (let up = each.parentElement; up && up !== document.documentElement; up = up.parentElement) list.push(up); return list; };

  // Sideways.
  const wide = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth, root.scrollWidth);
  if (wide > width) faults.push(`the screen scrolls sideways: ${wide} px of ${width}`);

  // Texts: in the screen, in what cuts them off, and in their own box from side to side. A line set tighter than its letters is no cut.
  let texts = 0, lowest = 0;
  const read = node => {
    for (const child of node.childNodes) {
      if (child.nodeType === 1 && !['svg', 'select', 'script', 'style'].includes(child.tagName.toLowerCase())) read(child);
      if (child.nodeType !== 3 || !child.textContent.trim() || !shown(node) || !node.closest(of)) continue;
      texts++;
      let own = node;
      while (getComputedStyle(own).display === 'inline') own = own.parentElement;
      const range = document.createRange(), box = own.getBoundingClientRect(), cut = [own, ...around(own)].filter(each => getComputedStyle(each).overflowX !== 'visible');
      range.selectNodeContents(child);
      for (const line of range.getClientRects()) {
        const middle = (line.top + line.bottom) / 2, half = Math.min(line.bottom - line.top, parseFloat(getComputedStyle(node).lineHeight) || Infinity) / 2;
        const words = { left: line.left, right: line.right, top: middle - half, bottom: middle + half }, name = `"${brief(child.textContent)}"`;
        lowest = Math.max(lowest, words.bottom);
        if (out(words, screen) > NEAR) faults.push(`${name} is ${px(out(words, screen))} px off the screen`);
        else if (Math.max(box.left - words.left, words.right - box.right) > NEAR) faults.push(`${name} is ${px(Math.max(box.left - words.left, words.right - box.right))} px wider than its box`);
        else for (const each of cut) {
          const over = out(words, each.getBoundingClientRect());
          if (over > NEAR) { faults.push(`${name} is cut off by ${px(over)} px`); break; }
        }
      }
    }
  };
  read(root);

  // Buttons: where a finger presses them, which can be more than what is drawn.
  const buttons = [...root.querySelectorAll('button, select, [data-do]')].filter(each => shown(each) && !each.disabled && !each.closest('[inert]') && each.closest(of)), sizes = [];
  for (const button of buttons) {
    const box = button.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2, name = `"${brief(button.getAttribute('aria-label') ?? button.textContent) || button.className}"`;
    const hit = at => button.contains(document.elementFromPoint(x, at));
    const frames = [screen, ...around(button).filter(each => getComputedStyle(each).overflowY !== 'visible').map(each => each.getBoundingClientRect())];
    const off = Math.max(...frames.map(frame => out(box, frame)));
    if (off > NEAR) { faults.push(`the button ${name} is ${px(off)} px off the screen or its list`); continue; }
    if (!hit(y)) { faults.push(`the button ${name} is covered`); continue; }
    let tall = box.height;
    if (tall < press) {
      let top = y, bottom = y;
      while (hit(top - 1) && y - top < press) top--;
      while (hit(bottom + 1) && bottom - y < press) bottom++;
      tall = Math.max(tall, bottom - top + 1);
    }
    const isChip = button.classList.contains('chip');
    sizes.push({ name, tall: px(tall), isChip });
    if (tall < (isChip ? chip : press) - .5) faults.push(`the button ${name} is ${px(tall)} px high, not ${isChip ? chip : press}`);
    lowest = Math.max(lowest, box.bottom);
  }
  if (!texts || !buttons.length) faults.push(`nothing to measure: ${texts} texts and ${buttons.length} buttons`);
  const least = chips => { const own = sizes.filter(({ isChip }) => isChip === chips).sort((a, b) => a.tall - b.tall)[0]; return own ? `${own.tall} px ${own.name}` : null; };
  const figures = { texts, buttons: buttons.length, shortestButton: least(false), roomBelow: px(height - lowest), wide };
  if (least(true)) figures.shortestPick = `${least(true)} (the picks shared with Practice may be ${chip})`;

  return { faults, figures };
}
// Measures the tag over the field while he picks, with the text it has: it says what a homer gives and no more, stands on the camera button's row
// at the field's right edge, and leaves that button and the zone free.
function measureTag() {
  const faults = [], px = n => Math.round(10 * n) / 10, tag = document.querySelector('.stake'), { THREE, ZONE } = proof;
  if (!tag?.getClientRects().length) return { faults: ['the tag is not on the screen'], figures: {} };
  const field = document.getElementById('field').getBoundingClientRect(), box = tag.getBoundingClientRect(), camera = document.getElementById('camera-pill').getBoundingClientRect();
  const corners = [-ZONE.half_width, ZONE.half_width].flatMap(x => [ZONE.top, ZONE.bottom].map(y => proof.screen(new THREE.Vector3(x, y, 0))));
  const zone = { left: field.left + Math.min(...corners.map(({ x }) => x)), right: field.left + Math.max(...corners.map(({ x }) => x)),
    top: field.top + Math.min(...corners.map(({ y }) => y)), bottom: field.top + Math.max(...corners.map(({ y }) => y)) };
  const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, words = tag.innerText.replace(/\s+/g, ' ').trim();
  if (!/^With a homer (You’re down|You tie it|You lead|You win) \d+–\d+$/i.test(words)) faults.push(`the tag says "${words}"`);
  if (meets(box, zone)) faults.push(`the tag covers the zone by ${px(box.bottom - zone.top)} px`);
  if (meets(box, camera)) faults.push(`the tag covers the camera button by ${px(camera.right - box.left)} px`);
  if (Math.abs(box.top - camera.top) > 1) faults.push(`the tag's top is ${px(box.top - camera.top)} px from the camera button's`);
  if (Math.abs(field.right - box.right - (camera.left - field.left)) > 1) faults.push(`the tag is ${px(field.right - box.right)} px from the field's right edge, the camera button ${px(camera.left - field.left)} px from its left`);
  return { faults, figures: { tag: words, tagWide: px(box.width), tagHigh: px(box.height), cameraToTag: px(box.left - camera.right), tagToZone: px(zone.top - box.bottom), fieldHigh: px(field.height) } };
}
// The settings sheet as it is on the screen: which of these controls are there, the most room between two rows that follow each other, px, how high the
// sheet is, and how many pixels of the overlay over the field are painted (the power ring, when the sheet shows it).
function sheetNow(controls) {
  const sheet = document.getElementById('settings-sheet'), overlay = document.getElementById('overlay'), seen = each => each.getClientRects().length > 0;
  const rows = [...document.querySelector('.settings-panel').children].filter(seen).map(each => each.getBoundingClientRect()).sort((a, b) => a.top - b.top);
  const pixels = overlay.getContext('2d').getImageData(0, 0, overlay.width, overlay.height).data;
  let painted = 0;
  for (let i = 3; i < pixels.length; i += 4) painted += pixels[i] > 0;
  return { there: controls.filter(id => seen(document.getElementById(id))), gap: Math.round(Math.max(...rows.slice(1).map((row, i) => row.top - rows[i].bottom))),
    high: Math.round(sheet.getBoundingClientRect().height), painted };
}
// The open card of a day: which side is up, its tables and the row under his name as they are read, and how much of his picture has something on it, 0 to 1.
function dayCardNow() {
  const card = document.querySelector('#cards[open] .flip'), words = each => [...each.children].map(({ textContent }) => textContent.trim()).join(' '), picture = card.querySelector('.shot canvas');
  let filled = 0;
  if (picture && !picture.hidden && picture.width) {
    const { data } = picture.getContext('2d').getImageData(0, 0, picture.width, picture.height);
    for (let i = 3; i < data.length; i += 4) filled += data[i] > 0;
    filled /= data.length / 4;
  }
  return { side: card.classList.contains('back') ? 'stats' : 'picture', rows: [...card.querySelectorAll('.rear tr')].map(words),
    key: [...card.querySelectorAll('.front .key > div')].map(({ textContent }) => textContent.trim()).join(' '), filled: Math.round(100 * filled) / 100 };
}
// The two teams over the count with `runs` on the board for both: `gaps` are the px between each name, with "Your team" under his, and its runs, and
// from its words to the nearest edge of its half.
function measureTeams(runs) {
  return [...document.querySelectorAll('#game-score > div:not(.inning)')].map(team => {
    const [name, number] = team.children, half = team.getBoundingClientRect(), panel = team.parentElement.getBoundingClientRect(), range = document.createRange();
    number.textContent = runs;
    range.selectNodeContents(name);
    const words = range.getBoundingClientRect(), to = number.getBoundingClientRect(), px = n => Math.round(10 * n) / 10;
    return { words: name.innerText.replace(/\s+/g, ' '), gaps: [to.left - words.right, words.left - half.left, half.right - to.right, words.top - panel.top, panel.bottom - words.bottom].map(px) };
  });
}
// Puts into the tag the widest text that GameWords.stakes gives, over every score up to `most` runs a side, any men on, early and at the end.
function widestStakes(most) {
  const { INNINGS, HOME } = GameRules, { EMPTY_BASES } = TL.Regulation, words = document.querySelector('.stake b'), seen = new Map();
  for (const inning of [1, INNINGS]) for (let men = 0; men <= 3; men++) for (let away = 0; away <= most; away++) for (let home = 0; home <= most; home++) {
    // A home side ahead in its last inning does not bat.
    if (inning === INNINGS && home > away) continue;
    const text = GameWords.stakes({ inning, half: HOME, outs: 0, bases: EMPTY_BASES.map((empty, i) => i < men ? i : empty), runs: [away, home], up: [0, GameDays.HIM], over: false });
    if (seen.has(text)) continue;
    words.textContent = text[0].toUpperCase() + text.slice(1);
    seen.set(text, words.getBoundingClientRect().width);
  }
  const [widest] = [...seen].sort(([, a], [, b]) => b - a)[0];
  words.textContent = widest[0].toUpperCase() + widest.slice(1);
  return { texts: seen.size, words: words.textContent };
}
// How far the words of each of the `signs` are from its studs, or from its ends when it has none, px: a stud is drawn 12 px in from either
// end, 12 px wide, 5.5 px of it from its middle.
function studGaps(signs) {
  return [...document.querySelectorAll(signs)].flatMap(sign => {
    const range = document.createRange(), box = sign.getBoundingClientRect(), look = getComputedStyle(sign), STUD_ENDS = 12 + 6 + 5.5;
    range.selectNodeContents(sign.querySelector('span'));
    const words = range.getBoundingClientRect(), spacing = parseFloat(look.letterSpacing) || 0, taken = look.backgroundImage.includes('radial-gradient') ? STUD_ENDS : 0;
    return [words.left - box.left - taken, box.right - taken - (words.right - spacing)].map(gap => Math.round(10 * gap) / 10);
  });
}
// Where the `signs` stand: from the left, how wide, and how far under the first one.
const placesOf = signs => [...document.querySelectorAll(signs)].map((sign, _, [first]) => {
  const { left, width, top } = sign.getBoundingClientRect();
  return { left, width, under: top - first.getBoundingClientRect().top };
});
// Puts the tallest words the card of "You're up" can have on it: every inning, out and base, with one digit of runs and two. Gives how many it
// tried, the words, and how far they push the gold button out of its panel, px.
function tallestMoment() {
  const deck = document.getElementById('full-game'), [, large, last] = deck.querySelector('.moment').children, button = deck.querySelector('.action'), { game } = proof.fullGame.state, all = [];
  const put = ([moment, stakes]) => { large.textContent = moment; last.innerHTML = stakes; };
  const out = () => button.getBoundingClientRect().bottom - deck.getBoundingClientRect().bottom;
  for (const inning of [6, 12]) for (const outs of [0, 1, 2]) for (let men = 0; men < 8; men++) for (const runs of [[3, 2], [12, 10], [10, 10], [10, 12]]) {
    const now = { ...game, inning, outs, runs, bases: [1, 2, 4].map((bit, slot) => men & bit ? slot : -1) };
    const words = [GameWords.moment(now), `${GameWords.standing(runs)}. With a homer: <b>${GameWords.stakes(now)}</b>`];
    put(words);
    all.push({ words, high: large.parentElement.scrollHeight, over: out() });
  }
  const tallest = all.reduce((a, b) => (b.over - a.over || b.high - a.high || b.words.join().length - a.words.join().length) > 0 ? b : a);
  put(tallest.words);
  return { tried: all.length, words: `${large.textContent} / ${last.textContent}`, over: Math.round(10 * tallest.over) / 10 };
}
// From here on `lastDrawn` tells what the last picture of the field had: him, at the plate or on his way, the shadow under his feet, and the zone.
// `parksDrawn` tells it of every picture another camera took: the park from above.
function noteDrawing() {
  const { renderer, camera, hitter, runners, turf, zone, game } = proof, { render } = renderer, NOWHERE = 1000;   // m, where the page puts a shadow away
  window.lastDrawn = null;
  window.parksDrawn = [];
  renderer.render = (...args) => {
    const drawn = { him: hitter.body.visible || runners[0].visible, shadow: turf.uniforms.leadFoot.value.x < NOWHERE, zone: zone.visible, phase: game.phase };
    if (args[1] === camera) window.lastDrawn = drawn; else parksDrawn.push(drawn);
    return render.apply(renderer, args);
  };
}

// ---- The rows ----
const SIZES = [[390, 844], [412, 807]];
// A phone's browser with its bars on: the field is then at most FIELD_LOW px high, and the zone starts nearest to its top.
const SHORT = [390, 664], FIELD_LOW = 320;
// A phone held sideways, with its browser's bars on.
const SIDEWAYS = [844, 340];
// The day board only: narrower phones, upright and sideways, and one turned sideways with the board on it, as the menu's first signs are not whole there.
const NARROW = [[360, 740], [800, 330]], TURNED = [667, 331];
const DESKTOP = [1372, 840];
// Settings: the phone the pictures of it are taken on, what Work the Count has no use for, what it keeps, and the most room between two rows, px: Done stands 34 under the rest.
const SETTINGS_PHONE = [411, 741], RING_AND_TAPS = ['batting-controls', 'aim', 'power-ring-size', 'power-ring-percent', 'settings-reset'], ALWAYS = ['hitting', 'pick-park', 'settings-done'], ROWS_APART = 36;
// The card of day 1 with days 1 and 5 played, by hand from the two lines above: 9 at-bats, 4 hits, 2 doubles and 2 homers come to 4 + 2 + 6 = 12 bases, day 1 alone to 3 + 2 + 6 = 11 in 5.
const DAY_CARD = { rows: [' AVG OBP SLG OPS', 'Total .444 .444 1.333 1.778', 'Day 1 .600 .600 2.200 2.800', ' AB H 2B 3B HR RBI R BB SO', 'Total 9 4 2 0 2 8 4 0 2', 'Day 1 5 3 2 0 2 4 2 0 1'],
  key: '.444AVG 2HR 8RBI 1.778OPS' };
// The least part of his picture that has him on it: he stands in the middle of it, from the belt up.
const FILLED = .15;
// The least room between a team's name and its runs on the day board, px.
const RUNS_PX = 5;
// The most runs a side of the scores the tag is tried with, and the least room between a sign's words and its studs, px.
const MOST_RUNS = 19, STUD_PX = 6;
// The least room around the words and the runs of a team over the count, px.
const TEAM_PX = 1;
// The least width of a day's tab, held upright, and the least room between the question's two answers, px.
const TAB_PX = 44, ANSWERS_PX = 16;
const MOVED = 'This game went on in another tab. Here it is as your phone has it now.';
// The least height of a button, CSS px, and of the picks at the plate: they are Practice's own, 40 px in work-the-count.css.
const PRESS_PX = 44, PICK_PX = 40;
// Enabled in Work the Count's sheet: Park, What's New, Leave game and Done, and in Practice's also Level. Hitting is locked.
const SHEET_BUTTONS = { full: 4, practice: 5 };
const DAYS = [1, 2, 3, 4, 5, 6, 7];
// Finished days as the phone keeps them. The first has the longest line of his.
const LONGEST_LINE = { ab: 5, h: 3, d: 2, t: 0, hr: 2, r: 2, rbi: 4, bb: 0, so: 1, sf: 0 }, HIS_LINE = { ...LONGEST_LINE, ab: 4, h: 1, d: 0, hr: 0 };
const finished = (day, runs, line = HIS_LINE, clutch = 0) => {
  const latest = runs[1] > runs[0] ? 'won' : 'lost';
  return [day, { day, latest, first: latest, runs, line, score: 68, clutch, hitting: 'standard', version: 1 }];
};
const WON_DAY = finished(1, [5, 10], LONGEST_LINE, 12), LOST_DAY = finished(5, [10, 8]);
// What a pick may take in a full game, ms, and how far a clock of 16 ms frames may read off it.
const MLB_MS = 25000, SLACK_MS = 100;
// How long a step between his at-bats stands before it is held, ms: longer than it takes no press (HOLD_MS in main/plays-from-above.js), and
// shorter than its shortest card.
const STOOD_MS = 500;
const FULL_GAME = '[data-group=days]', COUNT = '[data-group=count]', SWING_AWAY = '[data-group=swing]', LOGO = '#to-menu', NEXT = '#full-game .action[data-do=step]', STEP_IN = '#deck [data-do=step]';
// The day board: a day's tab, the picked day's button, and the question's two answers.
const TABS = '#day-tabs', TAB = day => `${TABS} [data-day="${day}"]`, PLAY = '#day-detail [data-do=play]', ERASE = '#day-detail [data-do=start]', GO_ON = '#day-detail [data-do=resume]', BACK = '#days-modes [data-back]';

export async function fullGameSpec({ go, refresh, evaluate, call, until, changeSize, shot, testPage, phone, pageFile, kitInstall, pageErrors }) {
  const failed = [], run = pageCaller(evaluate), saves = savedGames(pageFile), seed = '?seed=full-game', errorsBefore = pageErrors();
  const only = option('only')?.split(','), known = new Set(), dashed = id => id.replaceAll(' ', '-'), wanted = id => !only || only.includes(dashed(id));
  // A row that cannot be finished fails with what stopped it, and the next one starts from its own page.
  async function row(id, what, body) {
    known.add(dashed(id));
    if (!wanted(id)) return;
    let ok = false, saw;
    try { [ok, saw] = await body(); } catch (error) { saw = `stopped: ${error.message.split('\n')[0]}`; }
    console.log(`FULLGAME ${ok ? 'PASS' : 'FAIL'} ${id} ${what} | ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`);
    if (!ok) failed.push(id);
  }
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // ---- The hands ----
  async function touch({ x, y }) {
    await Promise.all([call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }), call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })]);
  }
  async function find(selector, across) {
    await until(() => run(buttonAt, selector, across), `${selector} did not come up`);
    const at = await run(buttonAt, selector, across);
    if (at.covered) throw Error(`${selector} is covered by ${at.covered}`);
    return at;
  }
  // A finger on the middle of the button, and what has to be true once the page has taken it.
  async function tap(selector, then, ...args) {
    const at = await find(selector);
    await touch(at);
    await until(() => run(then, ...args), `"${at.words || selector}" was pressed and nothing came of it`);
  }
  const onScreen = selector => [...document.querySelectorAll(selector)].some(each => each.getClientRects().length > 0);
  const screenIs = name => document.body.dataset.gameScreen === name && !document.body.hasAttribute('data-menu');
  // Between his at-bats and on the final screen a button takes no press in its first moment, so it is pressed until `then` is true.
  const pressUntil = (selector, then, ...args) => until(async () => {
    if (await run(then, ...args)) return true;
    const at = await run(buttonAt, selector);
    if (at?.covered) throw Error(`${selector} is covered by ${at.covered}`);
    if (at) await touch(at);
    return run(then, ...args);
  }, `${selector} never took a press`);
  const playAgain = () => pressUntil('#full-game [data-do=again]', () => document.body.dataset.gameScreen !== 'final');
  // The gold button on to his at-bat: what comes before "You're up" is pressed away.
  const goBat = () => pressUntil(NEXT, screenIs, 'at-bat');
  const toStep = kind => pressUntil(NEXT, kind => document.body.dataset.playStep === kind, kind);
  const morePlayed = before => proof.fullGame.state.log.length > before;
  const inFlight = () => ['windup', 'flight'].includes(proof.game.phase);
  // From a full game it leads back to the day board.
  const logo = () => tap(LOGO, () => document.body.hasAttribute('data-menu') && !history.state?.mode);
  const openDays = async () => { await tap(COUNT, onScreen, FULL_GAME); await tap(FULL_GAME, onScreen, PLAY); };
  const pick = day => tap(TAB(day), tab => document.querySelector(tab).getAttribute('aria-pressed') === 'true', TAB(day));
  const playDay = async (day, then = () => !document.body.hasAttribute('data-menu'), ...args) => { await pick(day); await tap(PLAY, then, ...args); };
  const board = () => run(boardNow), labelOf = async day => (await board()).tabs.find(tab => tab.day === day).label;
  const back = async (then, ...args) => { await evaluate('history.back()'); await until(() => run(then, ...args), 'Back did nothing'); };

  // ---- The pages ----
  let screens = 0;
  const watching = [];
  async function noWatch(name) {
    screens++;
    watching.push(...(await run(watchSigns)).map(words => `${name}: ${words}`));
  }
  // A new tab on a phone that keeps `games` only, each finished one among its days. With no `address` the menu opens.
  async function open(address, ...games) {
    await call('Page.navigate', { url: 'about:blank' });
    await call('Storage.clearDataForOrigin', { origin: new URL(testPage).origin, storageTypes: 'local_storage' });
    await go(testPage + address, { asOwner: true });
    await evaluate('proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)');
    for (const { game } of games) {
      await run(keepGame, game);
      await reload();
    }
  }
  async function reload() {
    await refresh();
    await evaluate(kitInstall);
  }
  // The day board on a phone that keeps these finished days and this unfinished game, saved by the page of `version`.
  async function boardWith(days, { game = null, version = 1 } = {}) {
    await open('');
    await run((days, game, version) => localStorage.setItem(GameSave.KEY, JSON.stringify({ version, days, game })), Object.fromEntries(days), game, version);
    await reload();
    await openDays();
  }
  // The tab's history as the day board leaves it, on `day`.
  async function standOn(day) {
    await run(on => { history.pushState({ group: 'days' }, ''); history.pushState({ mode: 'slow', day: on }, ''); }, day);
    await reload();
  }
  async function openOn(save) {
    await open(seed, save);
    await standOn(save.day);
  }
  // From the scouting card: he steps in, and the pitch comes up to where he may swing.
  async function stepIn(inZone) {
    await tap(STEP_IN, inFlight);
    if (await run(stepPitch, 'open', inZone) === null) throw Error('The pitch never slowed for his pick');
  }
  async function take() {
    await tap('#deck [data-do=take]', () => !document.querySelector('#deck [data-do=take]:enabled'));
  }

  // ---- The days ----
  await changeSize(...phone);
  await row('G3a', 'with nothing saved all seven days are there and each opens, day 4 first (no key: the menu must open; no pitch is thrown)', async () => {
    const opened = [];
    await open('');
    await openDays();
    await noWatch('the days');
    const { tabs: list } = await board(), shut = list.filter(({ open }) => !open).map(({ day }) => day);
    if (!same(list.map(({ day }) => day), DAYS) || shut.length) return [false, `the board has days ${list.map(({ day }) => day)}, and ${shut.length ? `day ${shut} cannot be pressed` : 'all can be pressed'}`];
    for (const day of [4, ...DAYS.filter(each => each !== 4)]) {
      await playDay(day);
      const now = await run(gameNow);
      opened.push(now.on && now.day);
      await logo();
    }
    return [same(opened, [4, 1, 2, 3, 5, 6, 7]), `pressed 4, then the others; opened ${opened}`];
  });
  await row('G3b', `a finished day played again to another result shows the newer one (${saves.lastAtBat.what})`, async () => {
    const { day } = saves.win, words = async () => { await pick(day); return `${await labelOf(day)} ${(await board()).runs}`; };
    await open('', saves.win);
    await openDays();
    const before = await words();
    await run(keepGame, saves.lastAtBat.game);
    await standOn(day);
    await noWatch('the scouting card');
    await stepIn(true);
    await take();
    await run(stepPitch, 'over');
    await noWatch('the score of the pitch');
    await tap(STEP_IN, () => ['between', 'final'].includes(document.body.dataset.gameScreen));
    if (await run(screenIs, 'between')) await tap('#full-game [data-do=skip]', screenIs, 'final');
    const [away, home] = await evaluate('proof.fullGame.state.game.runs');
    await pressUntil('#full-game [data-do=days]', onScreen, PLAY);
    const after = await words(), want = `Day ${day}, Lost ${away}–${home}`;
    return [before.startsWith(`Day ${day}, Won `) && home < away && after === want, `before "${before}", after "${after}", the game just ended ${away}–${home}`];
  });

  // ---- The level and the time ----
  // The picker is a row of Settings: the sheet is opened to read it, and closed again.
  async function pickerShown() {
    await tap('#open-settings', onScreen, '#settings-done');
    const said = await run(pickerNow);
    await tap('#settings-done', () => !document.getElementById('settings-sheet').open && !history.state?.settings);
    return said;
  }
  for (const [id, address, picks] of [['G14a', seed, true], ['G14b', `${seed}&level=hs`, false]]) {
    await row(id, `with High school ${picks ? 'picked in Exhibition' : 'in the address'}, a full game hides the picker, is MLB and gives 25 s; Exhibition has High school again`, async () => {
      await open(address);
      if (picks) await run(() => { const picker = document.getElementById('level'); picker.value = 'hs'; picker.dispatchEvent(new Event('change', { bubbles: true })); });
      const loaded = await evaluate('performance.timeOrigin'), first = { picker: await pickerShown(), level: (await run(gameNow)).level };
      await logo();
      await openDays();
      await playDay(2, screenIs, 'between');
      const inGame = { picker: await pickerShown(), level: (await run(gameNow)).level };
      await noWatch('between his at-bats');
      await tap('#full-game [data-do=skip]', selector => /Go bat/.test(document.querySelector(selector)?.textContent), NEXT);
      await goBat();
      await stepIn(true);
      const ms = await run(stepPitch, 'shut');
      await run(stepPitch, 'over');
      await logo();
      // Out of the days, then out of the pair.
      await back(onScreen, FULL_GAME);
      await back(onScreen, SWING_AWAY);
      await tap(SWING_AWAY, onScreen, '[data-mode=live]');
      await tap('[data-mode=live]', () => document.body.dataset.game === 'live' && !document.body.hasAttribute('data-menu'));
      const again = { picker: await pickerShown(), level: (await run(gameNow)).level }, sameLoad = await evaluate('performance.timeOrigin') === loaded;
      const hs = { picker: 'High school', level: 'hs' };
      return [same(first, hs) && same(inGame, { picker: null, level: 'mlb' }) && Math.abs(ms - MLB_MS) <= SLACK_MS && same(again, hs) && sameLoad,
        `Exhibition ${JSON.stringify(first)}; the full game ${JSON.stringify(inGame)}, ${ms} ms for a pick; Exhibition again ${JSON.stringify(again)}${sameLoad ? '' : ', in another load'}`];
    });
  }

  // ---- A refresh ----
  // The page loaded again: the game before, the game now, and the same at-bats in it. In fast forward a line may already have come by.
  async function reloaded() {
    const before = await run(gameNow);
    await reload();
    const after = await run(gameNow), then = await run(gameAfter, before.played);
    return { before, after, goesOn: after.on && after.day === before.day && after.played >= before.played && same(then, before.game) };
  }
  const told = ({ played, game }) => `${played} at-bats, ${game.runs.join('–')}, ${game.outs} out, bases ${game.bases}`;
  await row('G15a', `a refresh with the pitch in the air after a take at 0-0 goes on there, and the taken strike counts (${saves.unfinished.said})`, async () => {
    await openOn(saves.unfinished);
    await goBat();
    await stepIn(true);
    await take();
    const { before, after, goesOn } = await reloaded(), { balls, strikes, scores } = after.trip;
    const took = before.phase === 'flight' && !before.swung && before.trip.scores.length === 0;
    return [took && goesOn && after.played === before.played && after.screen === 'at-bat' && balls === 0 && strikes === 1 && scores.length === 1,
      `before: ${before.phase}, ${told(before)}; after: ${told(after)}, ${balls}-${strikes} with ${scores.length} pitches scored, screen ${after.screen}`];
  });
  await row('G15b', `a refresh in fast forward goes on there (${saves.changed.said})`, async () => {
    await openOn(saves.changed);
    await pressUntil(NEXT, morePlayed, saves.changed.game.played);
    const { before, after, goesOn } = await reloaded();
    return [goesOn && before.played > saves.changed.game.played && after.screen === 'between', `before: ${told(before)}; after: ${told(after)}, screen ${after.screen}`];
  });
  await row('G15c', `a refresh on the final screen stays there (${saves.win.said})`, async () => {
    await openOn(saves.win);
    const { before, after, goesOn } = await reloaded();
    return [goesOn && before.screen === 'final' && after.screen === 'final' && after.played === before.played, `before: ${told(before)}, screen ${before.screen}; after: ${told(after)}, screen ${after.screen}`];
  });

  // ---- Another day over an unfinished one ----
  await row('U9', 'day 5 played with day 3 unfinished asks first; Back leaves the save byte for byte; "Erase and start" opens day 5 and drops day 3 (no key: the menu must open; no pitch is thrown)', async () => {
    const asks = () => document.getElementById('days-heading').textContent === 'Day 3 is not finished' && /^Starting day 5 erases your day 3 game\./.test(document.getElementById('day-detail').textContent.trim());
    await open('', saves.unfinished);
    await openDays();
    const text = await run(savedText), changed = async () => await run(savedText) !== text;
    if (!text) return [false, 'the phone keeps no game to lose'];
    await playDay(5, asks);
    await noWatch('the question');
    if (await changed()) return [false, 'the save changed as the question came up'];
    await back(onScreen, PLAY);
    const kept5 = (await board()).tabs.find(({ picked }) => picked).day;
    if (await changed()) return [false, 'the save changed after Back'];
    await tap(PLAY, asks);
    await tap(ERASE, () => !document.body.hasAttribute('data-menu'));
    const now = await run(gameNow), kept = JSON.parse(await run(savedText)).game?.day;
    await logo();
    const third = await labelOf(3);
    return [kept5 === 5 && now.day === 5 && kept === 5 && third === 'Day 3', `the save stayed the same ${text.length} characters, and Back kept day ${kept5} picked; "Erase and start" opened day ${now.day}, the save has day ${kept}, and the board says "${third}"`];
  });

  await row('U9 go on', '"Go on with day 3" in the question opens that game at once, as he left it; the phone\'s Back then leads to the board (no key: the menu must open; no pitch is thrown)', async () => {
    await open('', saves.unfinished);
    await openDays();
    const text = await run(savedText);
    await playDay(7, onScreen, GO_ON);
    const { words } = await find(GO_ON);
    await tap(GO_ON, () => !document.body.hasAttribute('data-menu'));
    const now = await run(gameNow), { state } = saves.unfinished, asLeft = now.day === 3 && now.played === state.log.length && same(now.game.runs, state.game.runs), kept = await run(savedText) === text;
    await back(onScreen, PLAY);
    return [words === 'Go on with day 3' && asLeft && kept && now.screen === 'between', `"${words}" opened day ${now.day} with ${now.played} at-bats, ${now.game.runs.join('–')}, screen ${now.screen}; the save is ${kept ? 'the same' : 'another'}`];
  });

  await row('T13', 'the ways out of the board that no other row takes: its Back link, from the question to the day he had picked and from there to Full game and Practice, "Go on", and a game another tab moved on (no key: the menu must open; no pitch is thrown)', async () => {
    const pickedNow = async () => { const { heading, tabs } = await board(); return [heading, tabs.find(({ picked }) => picked)?.day ?? null]; };
    await open('', saves.unfinished);
    await openDays();
    const text = await run(savedText), opens = await pickedNow();
    await playDay(6, onScreen, ERASE);
    const asked = await pickedNow();
    await tap(BACK, onScreen, PLAY);
    const left = await pickedNow();
    await tap(BACK, onScreen, FULL_GAME);
    await tap(FULL_GAME, onScreen, PLAY);
    const again = await pickedNow();
    await tap(PLAY, screenIs, 'between');
    const { day, played } = await run(gameNow), kept = await run(savedText) === text, wrong = await movedOn(), after = await pickedNow();
    return [same([opens, asked, left, again, after], [['Pick a day', 3], ['Day 3 is not finished', null], ['Pick a day', 6], ['Pick a day', 3], ['Pick a day', 3]]) && day === 3 && played === saves.unfinished.state.log.length && kept && !wrong.length,
      `it opens on ${opens}; the question ${asked}; Back ${left}; Back and in again ${again}; "Go on" opened day ${day} after ${played} at-bats, the save ${kept ? 'the same' : 'another'}; moved on by another tab ${after}${wrong}`];
  });
  await row('T14', 'no text and no label of the page has a day\'s name: each day picked before and after it was played, the question, and every screen of a game (no key: the menu must open; no pitch is thrown)', async () => {
    const found = [], looks = [];
    const look = async where => { const { texts, names } = await run(dayNames); looks.push(texts); found.push(...names.map(name => `${where}: ${name}`)); };
    for (const [what, days] of [['not played', []], ['finished', DAYS.map(day => finished(day, [5, 10]))]]) {
      await boardWith(days);
      for (const day of DAYS) { await pick(day); await look(`day ${day} ${what}`); }
    }
    for (const day of DAYS) { await playDay(day, screenIs, 'between'); await look(`day ${day} begun`); await logo(); }
    await boardWith([], saves.unfinished);
    await look('under way');
    await playDay(5, onScreen, ERASE);
    await look('the question');
    await tap(GO_ON, screenIs, 'between');
    await goBat();
    await look('at the plate');
    for (const save of [saves.win, saves.loss]) { await openOn(save); await look(`the final screen of day ${save.day}`); }
    return [!found.length && Math.min(...looks) > 100, found.length ? found.join('; ') : `${looks.length} looks, at least ${Math.min(...looks)} texts each`];
  });
  await row('T15 keys', 'the tabs are reached and picked with the keyboard and the picked one keeps the focus, and so on to the question and its safe answer (no key: the menu must open; no pitch is thrown)', async () => {
    const press = async (key, code, text) => { for (const type of [text ? 'keyDown' : 'rawKeyDown', 'keyUp']) await call('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code, ...type === 'keyDown' && { text } }); };
    const next = () => press('Tab', 9), enter = () => press('Enter', 13, '\r'), focus = () => run(() => { const { dataset, textContent } = document.activeElement; return dataset.day ? `tab ${dataset.day}` : textContent.trim(); });
    await open('', saves.unfinished);
    await openDays();
    await pick(1);
    const way = [await focus()];
    for (let i = 0; i < 4; i++) await next();
    way.push(await focus());
    await enter();
    const { tabs } = await board(), marks = tabs.filter(({ picked, focused }) => picked || focused).map(({ day, picked, focused }) => [day, picked, focused]);
    const ring = await run(() => { const { outlineStyle, outlineWidth } = getComputedStyle(document.activeElement); return outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2; });
    for (let i = 0; i < 4; i++) await next();   // days 6 and 7, his card, then Play
    way.push(await focus());
    await enter();
    await until(() => run(onScreen, GO_ON), 'Enter on Play did nothing');
    way.push(await focus());
    return [same(way, ['tab 1', 'tab 5', 'Play', 'Go on with day 3']) && same(marks, [[5, true, true]]) && ring, `the focus goes ${way.join(' > ')}; picked and focused ${JSON.stringify(marks)}, its ring ${ring ? 'is' : 'is not'} there`];
  });

  // ---- Leave game ----
  // Where he stands: Settings, the menu, the group of its signs that is on the screen, and the tab's step.
  const standsAt = () => ({ settings: document.getElementById('settings-sheet').open, menu: document.body.hasAttribute('data-menu'),
    group: [...document.querySelectorAll('.menu .modes')].filter(each => each.getClientRects().length).map(each => each.id).join(), step: history.state?.group ?? null });
  const LEFT = { settings: false, menu: true };
  for (const [from, note, group, before, enter] of [
    ['a full game', true, 'days', 'count', async () => { await openDays(); await playDay(3, screenIs, 'between'); await goBat(); }],
    ['Practice', false, 'count', null, async () => { await tap(COUNT, onScreen, FULL_GAME); await tap('#count-modes [data-mode=slow]', () => !document.body.hasAttribute('data-menu')); }]
  ]) await row(`LEAVE ${from}`, `one press of "Leave game" in Settings leaves ${from} for the signs it was started from, and the phone's Back goes on from there (no key: the menu must open; no pitch is thrown)`, async () => {
    await open('', saves.unfinished);
    await enter();
    const text = await run(savedText);
    await tap('#open-settings', onScreen, '#leave-game');
    const noted = await run(onScreen, '.leave .in-force');
    await touch(await find('#leave-game'));
    await until(() => run(() => document.body.hasAttribute('data-menu') && !history.state?.mode && !history.state?.settings), '"Leave game" was pressed once and the menu did not come');
    const left = await run(standsAt), kept = await run(savedText) === text;
    await back(was => (history.state?.group ?? null) === was, before);
    const after = await run(standsAt), wants = [{ ...LEFT, group: `${group}-modes`, step: group }, { ...LEFT, group: `${before ?? 'main'}-modes`, step: before }];
    return [noted === note && kept && same([left, after], wants), `"Your game is kept." ${noted ? 'is' : 'is not'} there; after one press ${JSON.stringify(left)}, after Back ${JSON.stringify(after)}; the save is ${kept ? 'the same' : 'another'}`];
  });

  // ---- Settings, and what Work the Count has no use for ----
  await row('SETTINGS', 'in Work the Count the sheet has no Controls, Aim or power ring and no hole where they were; at the menu after it all of them are back (no key: the menu must open)', async () => {
    await changeSize(...SETTINGS_PHONE, 2);
    await open('');
    await tap(COUNT, onScreen, FULL_GAME);
    await tap('#count-modes [data-mode=slow]', () => !document.body.hasAttribute('data-menu'));
    const sheets = [];
    for (const [i, where] of ['count', 'menu'].entries()) {
      if (i) await logo();
      await tap('#open-settings', onScreen, '#settings-done');
      await run(stillness);
      await shot(`settings-${SETTINGS_PHONE.join('x')}-${where}`);
      const sheet = await run(sheetNow, [...RING_AND_TAPS, ...ALWAYS]);
      // At rest the ring does not fit whole over the sheet of this phone: where the sheet has its slider, the ring is looked for under a finger on it.
      if (sheet.there.includes('power-ring-size')) sheet.sized = await underFinger({ evaluate, call }, async () => (await run(sheetNow, [])).painted);
      sheets.push(sheet);
      await tap('#settings-done', () => !document.getElementById('settings-sheet').open && !history.state?.settings);
    }
    await changeSize(...phone);
    const [count, menu] = sheets, right = same(count.there, ALWAYS) && same(menu.there, [...RING_AND_TAPS, ...ALWAYS]);
    return [right && count.painted === 0 && menu.sized > 0 && Math.max(count.gap, menu.gap) <= ROWS_APART && count.high < menu.high, `in Work the Count ${JSON.stringify(count)}; at the menu ${JSON.stringify(menu)}`];
  });

  // ---- His card on the day board ----
  await row('CARD', 'his card on Pick a day has the numbers of the saved days, and its other side his picture (no key: the menu must open)', async () => {
    await boardWith([WON_DAY, LOST_DAY]);
    await pick(1);
    await tap('#day-detail [data-do=stats]', onScreen, '#cards .flip');
    const stats = await run(dayCardNow);
    await tap('#cards .turn', () => !document.querySelector('#cards .flip').classList.contains('back'));
    // He is photographed between other jobs of the page: until then the card is plain.
    const pictured = () => { const picture = document.querySelector('#cards .front .shot canvas'); return !!picture && !picture.hidden; };
    await until(() => run(pictured), 'His picture never came');
    await run(stillness);
    const front = await run(dayCardNow);
    await shot('full-game-day-card');
    return [stats.side === 'stats' && front.side === 'picture' && same(stats.rows, DAY_CARD.rows) && front.key === DAY_CARD.key && front.filled >= FILLED,
      `${stats.side}: ${stats.rows.join(' | ')}; ${front.side}: ${front.key}, ${front.filled} of the picture filled`];
  });

  // ---- The end under quick fingers ----
  await row('P6b', `two quick taps on "Skip play" as the game ends do not start the day over (${saves.ending.said})`, async () => {
    const { day, lines, game: { played } } = saves.ending, last = played + lines - 1;
    await openOn(saves.ending);
    await pressUntil(NEXT, morePlayed, last - 1);
    await toStep('play');
    await run(holdPlays, STOOD_MS);
    await run(noteClicks);
    // "Play again" comes up under the right half of "Skip play".
    const at = await find(NEXT, .75);
    await Promise.all([touch(at), touch(at)]);
    await until(() => evaluate('clicksSeen.length>1'), 'Two taps did not make two clicks');
    const [first, second] = await evaluate('clicksSeen'), end = await run(gameNow), gap = Math.round(second.at - first.at);
    const stays = end.screen === 'final' && end.day === day && end.played === last + 1 && end.game.over;
    // And later a tap there does start it over, so it was the wait that held the second one.
    await playAgain();
    const { played: anew } = await run(gameNow);
    return [stays && first.on === 'Skip play' && second.on === 'Play again' && anew < played, `the taps landed on "${first.on}" and, ${gap} ms later, on "${second.on}"; then screen ${end.screen}, ${end.played} at-bats; a later "Play again" left ${anew}`];
  });

  // ---- The browser's Forward ----
  await row('P6c', 'the browser\'s Forward from the menu opens the day that was left, not Practice (no key: the menu must open; no pitch is thrown)', async () => {
    const day = 2, now = async () => { const { screen, on, day } = await run(gameNow); return { mode: await evaluate('document.body.dataset.game'), screen, on, day }; };
    await open('');
    await openDays();
    await playDay(day, screenIs, 'between');
    const left = await now();
    await logo();
    await evaluate('history.forward()');
    await until(() => run(() => !document.body.hasAttribute('data-menu')), 'Forward did nothing');
    const again = await now();
    return [left.on && left.day === day && same(again, left), `left ${JSON.stringify(left)}; after Forward ${JSON.stringify(again)}`];
  });

  // ---- When he and the zone are drawn ----
  const camera = async key => {
    await tap('#camera-pill', onScreen, `#camera-menu [data-cam=${key}]`);
    await tap(`#camera-menu [data-cam=${key}]`, wanted => document.getElementById('camera-menu').hidden && document.querySelector(`[data-cam=${wanted}]`).getAttribute('aria-pressed') === 'true', key);
  };
  // Looks at the last picture at each named moment: `wrong` has those that had him, or his shadow, when they should not, or lacked him.
  // Between his at-bats the field is covered, and `seeAbove` looks at the picture of the park that stands over it.
  function lookout() {
    const moments = [], wrong = [];
    return { moments, wrong, async see(moment, him) {
      const drawn = await evaluate('window.lastDrawn');
      moments.push(moment);
      if (!drawn) wrong.push(`${moment}: nothing was drawn`);
      else if (drawn.him !== him || drawn.shadow !== him) wrong.push(`${moment}: he is ${drawn.him ? '' : 'not '}drawn, his shadow is ${drawn.shadow ? '' : 'not '}`);
    }, async seeAbove(moment) {
      await until(() => run(viewIsOpen), 'The plays from above did not open');
      const park = await run(parkTaken);
      moments.push(moment);
      if (!park.taken || !park.covered || park.him || park.shadow) wrong.push(`${moment}: ${JSON.stringify(park)}`);
    } };
  }
  // One pitch of his at the plate, taken in the zone, from the scouting card on.
  async function seePitch(see, where) {
    await see(`${where}, the scouting card`, true);
    await stepIn(true);
    await see(`${where}, the picks`, true);
    await take();
    await run(stepPitch, 'shut');
    await see(`${where}, the pitch taken`, true);
    await run(stepPitch, 'over');
    await see(`${where}, the score`, true);
  }
  for (const [key, view] of [['A', 'close'], ['B', 'wide']]) {
    await row(`BATTER ${view}`, `the ${view} camera: he and his shadow are drawn from "Go bat" to the score of the pitch, and at no other time of a full game`, async () => {
      const { moments, wrong, see, seeAbove } = lookout();
      await openOn(saves.unfinished);
      await run(noteDrawing);
      await seeAbove('before "Go bat"');
      await goBat();
      await camera(key);
      await seePitch(see, 'after "Go bat"');
      await tap(STEP_IN, onScreen, '.arsenal');
      await see('stepped out', true);
      // The last at-bat of a game: a refresh comes back to it.
      await openOn(saves.lastAtBat);
      await run(noteDrawing);
      await camera(key);
      await seePitch(see, 'his last at-bat');
      await tap(STEP_IN, () => ['between', 'final'].includes(document.body.dataset.gameScreen));
      if (await run(screenIs, 'between')) {
        await seeAbove('after his last at-bat');
        await tap('#full-game [data-do=skip]', screenIs, 'final');
      }
      await see('the final screen', false);
      await playAgain();
      await seeAbove('the day played again');
      return [!wrong.length, wrong.length ? wrong.join('; ') : `${moments.length} moments looked at: ${moments.join('; ')}`];
    });
  }
  await row('BATTER Practice', 'in Practice he and his shadow are drawn at every moment, between pitches and at-bats too, also right after a full game was left (no key: the menu must open)', async () => {
    const { moments, wrong, see, seeAbove } = lookout(), practice = () => tap('#count-modes [data-mode=slow]', () => !document.body.hasAttribute('data-menu'));
    const seeOn = async what => { await tap(STEP_IN, onScreen, '.arsenal'); await see(`Practice, ${what}`, true); };
    await open('');
    await run(noteDrawing);
    await tap(COUNT, onScreen, FULL_GAME);
    await practice();
    await seePitch(see, 'Practice');
    await seeOn('the next pitch');
    await logo();
    await tap(FULL_GAME, onScreen, PLAY);
    await playDay(1, screenIs, 'between');
    await seeAbove('the full game between');
    await logo();
    await back(onScreen, FULL_GAME);
    await practice();
    await seePitch(see, 'Practice after a full game');
    for (let pitch = 2; pitch <= 3; pitch++) {
      await seeOn(`pitch ${pitch}`);
      await seePitch(see, `Practice, pitch ${pitch}`);
    }
    await seeOn('the next at-bat');
    return [!wrong.length, wrong.length ? wrong.join('; ') : `${moments.length} moments looked at`];
  });
  await row('ZONE', `no strike zone in the park's picture between his at-bats nor on the final screen, right after the last play and after a refresh; at his at-bat it is there (${saves.unfinished.said}; ${saves.ending.said})`, async () => {
    await openOn(saves.unfinished);
    await run(noteDrawing);
    await goBat();
    const atBat = await evaluate('window.lastDrawn?.zone');
    await openOn(saves.ending);
    await run(noteDrawing);
    await until(() => run(viewIsOpen), 'The plays from above did not open');
    const park = await run(parkTaken);
    await tap('#full-game [data-do=skip]', screenIs, 'final');
    const last = await evaluate('window.lastDrawn.zone');
    await reload();
    const again = await evaluate('proof.zone.visible'), { screen } = await run(gameNow);
    return [atBat && park.taken > 0 && park.covered && !park.zone && !last && !again && screen === 'final', `drawn at his at-bat ${atBat}, over the field between ${JSON.stringify(park)}, on the final screen ${last}, there after a refresh ${again}, screen ${screen}`];
  });

  // ---- The tag over the field ----
  for (const [width, height] of [...SIZES, SHORT]) await row(`TAG ${width}x${height}`, `the tag with its longest text is on the camera button's row, clear of that button and the zone, in both cameras`, async () => {
    const said = [], faults = [];
    await changeSize(width, height, 2);
    await openOn(saves.unfinished);
    await goBat();
    await stepIn(true);
    for (const key of ['A', 'B']) {
      await camera(key);
      const { texts, words } = await run(widestStakes, MOST_RUNS), { faults: found, figures } = await run(measureTag);
      faults.push(...found);
      if (height === SHORT[1] && figures.fieldHigh > FIELD_LOW) faults.push(`the field is ${figures.fieldHigh} px high, not a short one`);
      said.push(`camera ${key}, "${words}" of ${texts} texts, ${JSON.stringify(figures)}`);
    }
    await shot(`full-game-${width}x${height}-tag-longest`);
    return [!faults.length, [...faults, ...said].join('; ')];
  });
  await changeSize(...phone);

  // ---- The card before his at-bat ----
  for (const [width, height] of [...SIZES, SHORT, SIDEWAYS, ...NARROW]) await row(`UP ${width}x${height}`, `"You're up" with the tallest words of its card: they are whole, and "Go bat" stays in its panel and on the screen`, async () => {
    await changeSize(width, height, 2);
    await openOn(saves.unfinished);
    await toStep('up');
    const { tried, words, over } = await run(tallestMoment), { faults, figures } = await run(measureScreen, { width, height, press: PRESS_PX, chip: PICK_PX, of: '#full-game *' });
    if (over > 0) faults.push(`"Go bat" is ${over} px out of its panel`);
    await shot(`full-game-${width}x${height}-up-tallest`);
    return [!faults.length, `${faults.length ? `${faults.join('; ')}. ` : ''}${tried} moments, tallest "${words}", ${JSON.stringify(figures)}`];
  });
  await changeSize(...phone);

  // ---- The scouting card ----
  // A phone held sideways has no room for all of it: there the gold button comes before what the pitcher throws. Everywhere else it is the last.
  const scouting = () => ({ scrolled: scrollY, high: innerHeight, parts: [...document.querySelectorAll('#deck > *')].map(part => {
    const { top, bottom } = part.getBoundingClientRect();
    return { what: part.matches('.action') ? 'button' : part.querySelector('.arsenal') ? 'pitches' : 'moment', top, bottom, words: part.textContent.replace(/\s+/g, ' ').trim() };
  }).sort((a, b) => a.top - b.top) });
  const SHORT_ORDER = ['moment', 'button', 'pitches'], LONG_ORDER = ['moment', 'pitches', 'button'];
  for (const [where, [width, height], order, full] of [['', SIDEWAYS, SHORT_ORDER, true], ['', NARROW[1], SHORT_ORDER, true], ['', TURNED, SHORT_ORDER, true], ['', SIZES[1], LONG_ORDER, true], ['', DESKTOP, LONG_ORDER, true], [' Practice', SIDEWAYS, LONG_ORDER, false]])
    await row(`SCOUT ${width}x${height}${where}`, order === SHORT_ORDER ? '"Step into the box" stands right under the card that says what a homer gives, whole on the screen before he scrolls, and the pitches come after it' : 'the scouting card as it was: the moment, the pitches, the button', async () => {
      await changeSize(width, height, 2);
      if (full) { await openOn(saves.unfinished); await goBat(); } else await open('?mode=slow&seed=full-game');
      await until(() => run(onScreen, '.arsenal'), 'The scouting card did not come up');
      await run(stillness);
      const { scrolled, high, parts } = await run(scouting), seen = parts.map(({ what }) => what), button = parts.find(({ what }) => what === 'button'), faults = [];
      if (!same(seen, order)) faults.push(`the order is ${seen}`);
      if (parts.some(({ top }, i) => i && top < parts[i - 1].bottom)) faults.push('one part lies over another');
      if (full && !parts[0].words.includes('With a homer')) faults.push(`the first card says "${parts[0].words}"`);
      if (order === SHORT_ORDER) {
        const { covered } = await run(buttonAt, STEP_IN);
        if (scrolled || button.top < 0 || button.bottom > high) faults.push('the button is not whole on the screen');
        if (covered) faults.push(`the button is covered by ${covered}`);
      }
      await shot(`full-game-${width}x${height}-scout${full ? '' : '-practice'}`);
      return [!faults.length, `${faults.length ? `${faults.join('; ')}. ` : ''}${parts.map(({ what, top, bottom }) => `${what} ${Math.round(top)} to ${Math.round(bottom)}`).join(', ')} of ${high} px`];
    });
  await changeSize(...phone);

  // The day board after another tab has moved the game on: the older tab, on another day, finds it with its next play.
  async function movedOn() {
    await open('');
    await openDays();
    await playDay(1, screenIs, 'between');
    await run(keepGame, saves.unfinished.game);
    await pressUntil(NEXT, () => document.body.hasAttribute('data-menu') && !!document.getElementById('day-problem').getClientRects().length);
    const { problem } = await board();
    return problem === MOVED ? [] : [`the line says "${problem}"`];
  }
  // Settings over a full game at the plate, or over Practice.
  const settingsOver = async full => {
    if (full) { await openOn(saves.unfinished); await goBat(); } else await open('?mode=slow&seed=full-game');
    await tap('#open-settings', onScreen, '#leave-game');
    if (!await run(onScreen, '#hitting:disabled:has(option[value="new"]:checked)')) throw Error('Hitting should show New and be locked');
    if (!full) return;
    // Under Settings the scoreboard's two rows are as dim as each other.
    const [teams, count] = await run(() => ['.teams', '.scoreboard'].map(row => getComputedStyle(document.querySelector(row)).opacity));
    if (teams !== count || count === '1') throw Error(`the score's row has opacity ${teams}, the count's ${count}`);
  };
  for (const [width, height] of [...SIZES, SIDEWAYS]) await row(`TEAMS ${width}x${height}`, `the scoreboard says which team is his, and with ${MOST_RUNS} runs each every word has room`, async () => {
    await changeSize(width, height, 2);
    await openOn(saves.changed);
    await run(holdPlays, STOOD_MS);
    const teams = await run(measureTeams, MOST_RUNS), least = Math.min(...teams.flatMap(({ gaps }) => gaps));
    return [same(teams.map(({ words }) => words.toLowerCase()), ['lanterns', 'herons your team']) && least >= TEAM_PX, JSON.stringify(teams)];
  });
  await changeSize(...phone);

  // ---- What every screen measures ----
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`, played = only?.some(id => id.startsWith(`SIZE-${size}-`));
    // The screen that `reach` leads to. The ones after it go on from there, so with --only it is reached for them too.
    const screen = async (name, what, reach, atPlate = false) => {
      await measured(name, what, reach, atPlate);
      if (played && !wanted(`SIZE ${size} ${name}`)) await reach();
    };
    const measured = (name, what, reach, atPlate) => row(`SIZE ${size} ${name}`, what, async () => {
      await reach();
      await run(stillness);
      const { faults, figures } = await run(measureScreen, { width, height, press: PRESS_PX, chip: PICK_PX });
      if (atPlate) {
        const tag = await run(measureTag);
        faults.push(...tag.faults);
        Object.assign(figures, tag.figures);
      }
      await noWatch(name);
      await shot(`full-game-${size}-${name}`);
      return [!faults.length, `${faults.length ? `${faults.join('; ')}. ` : ''}${JSON.stringify(figures)}`];
    });
    const heldOn = async save => { await openOn(save); await run(holdPlays, STOOD_MS); };
    await changeSize(width, height, 2);
    await screen('pair', 'the menu\'s pair, Full game and Practice (no key: the menu must open)', async () => { await open(''); await tap(COUNT, onScreen, FULL_GAME); });
    await screen('before-him', 'the game going by before his first at-bat', async () => { await open(seed); await standOn(1); await run(holdPlays, STOOD_MS); });
    await screen('after-change', `the game going by after an at-bat that changed it (${saves.changed.said})`, () => heldOn(saves.changed));
    await screen('plate-close', `at the plate with men on, the close camera (${saves.unfinished.said})`, async () => { await openOn(saves.unfinished); await goBat(); await noWatch('the scouting card'); await stepIn(true); }, true);
    await screen('plate-wide', 'at the plate, the wide camera', () => camera('B'), true);
    for (const [name, save] of [['final-win', saves.win], ['final-loss', saves.loss], ['final-long', saves.tallest], ['final-longest-line', saves.longest]]) await screen(name, `the final screen: ${save.what} (${save.said})`, async () => {
      await openOn(save);
      if (!await run(screenIs, 'final')) throw Error('the final screen did not come up');
    });
    for (const full of [true, false]) await screen(full ? 'settings-full' : 'settings-practice', `Settings in ${full ? 'a full game' : 'Practice'}`, () => settingsOver(full));
  }

  // ---- What the day board measures ----
  // Each of its screens is whole before he scrolls: every text and button of it, with Back.
  const UNDER_WAY = { game: saves.unfinished.game }, WEEK = DAYS.map(day => day === 1 ? WON_DAY : finished(day, day % 2 ? [3, 4] : [10, 12]));
  const BOARD = [
    ['new', 'nothing played', () => boardWith([])],
    ['going', 'an unfinished day, with a won and a lost one', () => boardWith([WON_DAY, LOST_DAY], UNDER_WAY)],
    ['picked', 'a won day with the longest line of his, picked while another is unfinished', async () => { await boardWith([WON_DAY, LOST_DAY], UNDER_WAY); await pick(1); }],
    ['lost', 'a lost day picked', async () => { await boardWith([WON_DAY, LOST_DAY]); await pick(5); }],
    ['all', 'all seven finished', () => boardWith(WEEK)],
    ['extra', 'a day under way in extra innings', () => boardWith(WEEK, { game: saves.extra.game })],
    ['question', 'the question about the unfinished day', async () => { await boardWith([WON_DAY, LOST_DAY], UNDER_WAY); await playDay(1, onScreen, ERASE); }],
    ['moved', 'the line about the other tab', async () => { const [wrong] = await movedOn(); if (wrong) throw Error(wrong); }],
    ['older', 'the longest line about the save, over a day not played', () => boardWith([], { ...UNDER_WAY, version: 0 })]
  ];
  for (const [width, height] of [...SIZES, SHORT, SIDEWAYS, ...NARROW, TURNED]) {
    const size = `${width}x${height}`, upright = height > width, turned = width === TURNED[0];
    await changeSize(width, height, 2);
    for (const [name, what, reach] of BOARD) await row(`BOARD ${size} ${name}`, `the day board: ${what}`, async () => {
      if (turned) await changeSize(...phone);
      await reach();
      if (turned) await changeSize(width, height, 2);
      await run(stillness);
      const { faults, figures } = await run(measureScreen, { width, height, press: PRESS_PX, chip: PICK_PX, of: '#days-modes' }), gaps = await run(studGaps, '#day-detail .action'), { tabs, problem } = await board();
      const asks = name === 'question', buttons = asks ? 3 : DAYS.length + 3, narrowest = Math.min(...tabs.map(({ wide }) => wide));
      if (figures.buttons !== buttons) faults.push(`${figures.buttons} buttons, not ${buttons}`);
      if (!(Math.min(...gaps) >= STUD_PX)) faults.push(`the words are ${gaps.join(', ')} px from the studs, not ${STUD_PX}`);
      if (upright && narrowest < TAB_PX) faults.push(`a tab is ${narrowest} px wide, not ${TAB_PX}`);
      if (!problem === ['moved', 'older'].includes(name)) faults.push(`the line about the save says "${problem}"`);
      if (!asks) {
        if (!await run(onScreen, '#day-detail button[data-do=stats]:enabled .shot')) faults.push('missing player card for stats');
        figures.runsApart = Math.min(...await run(() => [...document.querySelectorAll('#day-detail .runs p')].map(team => {
          const words = document.createRange();
          words.selectNodeContents(team.firstChild);
          return team.querySelector('strong').getBoundingClientRect().left - words.getBoundingClientRect().right;
        })));
        if (figures.runsApart < RUNS_PX) faults.push(`a team's name is ${figures.runsApart} px from its runs, not ${RUNS_PX}`);
      }
      if (asks) {
        const [from, to] = await run((...signs) => signs.map(sign => { const { left, right, top, bottom } = document.querySelector(sign).getBoundingClientRect(); return { left, right, top, bottom }; }), ERASE, GO_ON);
        figures.between = Math.max(to.top - from.bottom, from.top - to.bottom, to.left - from.right, from.left - to.right);
        if (figures.between < ANSWERS_PX) faults.push(`the answers are ${figures.between} px apart, not ${ANSWERS_PX}`);
      }
      await noWatch(`the board, ${name}`);
      await shot(`full-game-${size}-board-${name}`);
      return [!faults.length, `${faults.length ? `${faults.join('; ')}. ` : ''}${JSON.stringify({ ...figures, narrowest, gaps })}`];
    });
    if (turned) continue;
    await row(`STILL ${size}`, 'the week stands where it is whichever day is picked: finished, under way or not played', async () => {
      await boardWith([WON_DAY, LOST_DAY], UNDER_WAY);
      const tops = [];
      for (const day of [1, 3, 4, 5]) { await pick(day); await run(stillness); tops.push((await run(buttonAt, TAB(day))).y); }
      return [Math.max(...tops) - Math.min(...tops) < 1, `the middle of the tabs, days 1, 3, 4 and 5 picked: ${tops.join(', ')}`];
    });
    await row(`T15 twice ${size}`, 'two quick taps on Play over an unfinished day lose no game', async () => {
      await boardWith([WON_DAY], UNDER_WAY);
      await pick(5);
      const text = await run(savedText), at = await find(PLAY);
      await run(noteClicks);
      await Promise.all([touch(at), touch(at)]);
      await until(() => evaluate('clicksSeen.length>1'), 'Two taps did not make two clicks');
      const [first, second] = await evaluate('clicksSeen'), { on, day } = await run(gameNow), kept = await run(savedText) === text;
      return [first.on === 'Play' && second.on !== 'Erase and start' && kept, `the taps landed on "${first.on}" and "${second.on}"; the save is ${kept ? 'the same' : 'another'}, ${on ? `day ${day} is on` : 'the menu is open'}`];
    });
  }

  // ---- A phone held sideways ----
  {
    const [width, height] = SIDEWAYS;
    // What stands on the screen that `reach` leads to, before he scrolls: the texts and the `buttons` buttons in `of` are whole and high enough,
    // and the words of the `signs` are clear of their studs. `reach` may give faults of its own.
    const side = (name, what, { of, buttons, signs }, reach) => row(`SIDE ${name}`, `${width}x${height}: ${what}`, async () => {
      const own = await reach() ?? [];
      await run(stillness);
      const { faults, figures } = await run(measureScreen, { width, height, press: PRESS_PX, chip: PICK_PX, of }), gaps = signs ? await run(studGaps, signs) : [];
      faults.push(...own);
      if (figures.buttons !== buttons) faults.push(`${figures.buttons} buttons, not ${buttons}`);
      if (signs && !(Math.min(...gaps) >= STUD_PX)) faults.push(`the words are ${gaps.join(', ')} px from the studs, not ${STUD_PX}`);
      if (signs && !gaps.length) faults.push(`no sign fits ${signs}`);
      await noWatch(name);
      await shot(`full-game-${width}x${height}-${name}`);
      return [!faults.length, `${faults.length ? `${faults.join('; ')}. ` : ''}${JSON.stringify({ ...figures, gaps })}`];
    });
    const BOX = { of: '#full-game button', signs: '#full-game .action' };
    await changeSize(width, height, 2);
    await side('pair', 'Full game and Practice stand as Swing Away\'s pair does, and Back is whole (no key: the menu must open)', { of: '#count-modes', buttons: 3, signs: '#count-modes .action' }, async () => {
      await open('');
      await tap(SWING_AWAY, onScreen, '[data-mode=live]');
      const pair = await run(placesOf, '#swing-modes .mode');
      await back(onScreen, COUNT);
      await tap(COUNT, onScreen, FULL_GAME);
      const own = await run(placesOf, '#count-modes .action');
      return same(own, pair) ? [] : [`the pair stands at ${JSON.stringify(own)}, Swing Away's at ${JSON.stringify(pair)}`];
    });
    for (const full of [true, false]) await side(full ? 'settings-full' : 'settings-practice', `Settings in ${full ? 'a full game' : 'Practice'} is whole`, { of: '#settings-sheet *', buttons: full ? SHEET_BUTTONS.full : SHEET_BUTTONS.practice }, () => settingsOver(full));
    await side('between', `the short list, "Skip to my at-bat" and "Skip play" (${saves.changed.said})`, { ...BOX, buttons: 3 }, async () => { await openOn(saves.changed); await run(holdPlays, STOOD_MS); });
    await side('go-bat', `the short list and "Go bat" (${saves.unfinished.said})`, { ...BOX, buttons: 2 }, async () => { await openOn(saves.unfinished); await toStep('up'); });
    await side('final-loss', `the final screen of a loss (${saves.loss.said})`, { ...BOX, buttons: 2 }, () => openOn(saves.loss));
    await side('final', `the final screen's two signs: ${saves.tallest.what} (${saves.tallest.said})`, { ...BOX, buttons: 2 }, () => openOn(saves.tallest));
  }
  await row('G1', 'no control on any screen says "Watch"', async () => [!watching.length && screens > 0, watching.length ? watching.join('; ') : `${screens} screens looked at`]);
  await row('ERR', 'the page made no error', async () => [pageErrors() === errorsBefore, `${pageErrors() - errorsBefore} errors`]);
  await changeSize(...phone);
  const unknown = (only ?? []).filter(id => !known.has(id));
  if (unknown.length) throw Error(`--only=${unknown.join()}: the rows are ${[...known].join()}`);
  if (failed.length) throw Error('full-game failed: ' + failed.join('; '));
}

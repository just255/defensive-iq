// Browser rows for the full game: its days, the question about an unfinished one, a refresh at any moment, the level and the time it
// gives, the end of the game under quick fingers, and what every screen of it measures. `node shoot.mjs full-game` runs them;
// `--only=G3a,SIDE-pair` runs some of them, a row named by its id with "-" for each space.
// The full-game checks and game-save-check.mjs hold its rules, its words and its save in node.
import { pageCaller } from './page-call.mjs';
import { option } from './results-spec.mjs';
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
  const { GameDays, GameRules, GameSave, GameScript, GameWords, Lineup, Staff } = loadPage(BLOCKS, pageFile);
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
  const found = {
    unfinished,
    atBat: inTrip(unfinished, 1, 1),
    win,
    loss: find('a finished loss', others.filter(day => day !== win.state.day), overWith(false)),
    tallest: find(`a final of ${TALLEST.innings} innings with ${TALLEST.atBats} at-bats of his`, days,
      state => state.game.over && state.game.inning === TALLEST.innings && atBatsOf(state).length === TALLEST.atBats,
      state => state.game.over && state.game.inning >= TALLEST.innings && atBatsOf(state).length >= TALLEST.atBats - 1),
    changed: find('the game going by after an at-bat of his that changed it', others, state => goingBy(state) && on(state.game), goingBy),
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
// The list of days: each day's words, and whether it can be pressed where it stands.
const dayList = () => [...document.querySelectorAll('#day-list [data-day]')].map(button => {
  const box = button.getBoundingClientRect();
  return { day: Number(button.dataset.day), words: button.textContent.replace(/\s+/g, ' ').trim(),
    open: !button.disabled && button.getClientRects().length > 0 && button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)) };
});
// The level picker of the header: its words, or null when it is not on the screen.
const pickerNow = () => { const picker = document.getElementById('level'); return picker.getClientRects().length ? picker.selectedOptions[0].textContent.trim() : null; };
// Every control on the screen that says "Watch".
const watchSigns = () => [...document.querySelectorAll('button, select, input, a, [role=button], [data-do]')].filter(each => each.getClientRects().length > 0)
  .map(each => [each.textContent, each.getAttribute('aria-label'), each.getAttribute('title')].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()).filter(words => /\bwatch/i.test(words));
const savedText = () => localStorage.getItem(GameSave.KEY);
// The phone keeps this game: the page finds it when it is loaded again.
const keepGame = game => GameSave.open(localStorage).keep(game);
// The next line comes by itself after a moment. A press stops that, and with no timer to be had at its end none comes until the next line.
function holdLines() {
  const box = document.getElementById('full-game'), later = window.setTimeout;
  window.setTimeout = () => 0;
  for (const type of ['pointerdown', 'pointerup']) box.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 1 }));
  window.setTimeout = later;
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
// From here on `lastDrawn` tells what the last picture of the field had: him, at the plate or on his way, the shadow under his feet, and the zone.
function noteDrawing() {
  const { renderer, hitter, runners, turf, zone, game } = proof, { render } = renderer, NOWHERE = 1000;   // m, where the page puts a shadow away
  window.lastDrawn = null;
  renderer.render = (...args) => {
    window.lastDrawn = { him: hitter.body.visible || runners[0].visible, shadow: turf.uniforms.leadFoot.value.x < NOWHERE, zone: zone.visible, phase: game.phase };
    return render.apply(renderer, args);
  };
}

// ---- The rows ----
const SIZES = [[390, 844], [412, 807]];
// A phone's browser with its bars on: the field is then at most FIELD_LOW px high, and the zone starts nearest to its top.
const SHORT = [390, 664], FIELD_LOW = 320;
// A phone held sideways, with its browser's bars on.
const SIDEWAYS = [844, 340];
// The most runs a side of the scores the tag is tried with, and the least room between a sign's words and its studs, px.
const MOST_RUNS = 19, STUD_PX = 6;
// The least room around the words and the runs of a team over the count, px.
const TEAM_PX = 1;
const MOVED = 'This game went on in another tab. Here it is as your phone has it now.';
// The least height of a button, CSS px, and of the picks at the plate: they are Practice's own, 40 px in work-the-count.css.
const PRESS_PX = 44, PICK_PX = 40;
// Settings' own in Work the Count: Controls, Hitting, What's New, Leave game, Reset and Done.
const SHEET_BUTTONS = 6;
const DAYS = [1, 2, 3, 4, 5, 6, 7];
// What a pick may take in a full game, ms, and how far a clock of 16 ms frames may read off it.
const MLB_MS = 25000, SLACK_MS = 100;
const FULL_GAME = '[data-group=days]', COUNT = '[data-group=count]', SWING_AWAY = '[data-group=swing]', LOGO = '#to-menu', NEXT = '#full-game .action[data-do=step]', STEP_IN = '#deck [data-do=step]';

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
  // The final screen's buttons wake up a moment after it comes, so "Play again" is pressed until it takes.
  const playAgain = () => until(async () => { if (!await run(screenIs, 'final')) return true; const again = await run(buttonAt, '#full-game [data-do=again]'); if (again) await touch(again); return false; }, '"Play again" never took a press');
  const inFlight = () => ['windup', 'flight'].includes(proof.game.phase);
  // From a full game it leads back to the list of days.
  const logo = () => tap(LOGO, () => document.body.hasAttribute('data-menu') && !history.state?.mode);
  const openDays = async () => { await tap(COUNT, onScreen, FULL_GAME); await tap(FULL_GAME, onScreen, '#day-list'); };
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
  // The tab's history as the list of days leaves it, on `day`.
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
    const list = await run(dayList), shut = list.filter(({ open }) => !open).map(({ day }) => day);
    if (!same(list.map(({ day }) => day), DAYS) || shut.length) return [false, `the list has days ${list.map(({ day }) => day)}, and ${shut.length ? `day ${shut} cannot be pressed` : 'all can be pressed'}`];
    for (const day of [4, ...DAYS.filter(each => each !== 4)]) {
      await tap(`#day-list [data-day="${day}"]`, () => !document.body.hasAttribute('data-menu'));
      const now = await run(gameNow);
      opened.push(now.on && now.day);
      await logo();
    }
    return [same(opened, [4, 1, 2, 3, 5, 6, 7]), `pressed 4, then the others; opened ${opened}`];
  });
  await row('G3b', `a finished day played again to another result shows the newer one (${saves.lastAtBat.what})`, async () => {
    const { day } = saves.win, words = async () => (await run(dayList)).find(each => each.day === day).words;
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
    // The final screen's buttons wake up a moment after it comes.
    await until(async () => { const at = await run(buttonAt, '#full-game [data-do=days]'); if (at) await touch(at); return run(onScreen, '#day-list'); }, '"Another day" did not go back to the days');
    const after = await words(), want = `Day ${day}Lost ${away}–${home}`;
    return [before.startsWith(`Day ${day}Won`) && home < away && after === want, `before "${before}", after "${after}", the game just ended ${away}–${home}`];
  });

  // ---- The level and the time ----
  for (const [id, address, picks] of [['G14a', seed, true], ['G14b', `${seed}&level=hs`, false]]) {
    await row(id, `with High school ${picks ? 'picked in Exhibition' : 'in the address'}, a full game hides the picker, is MLB and gives 25 s; Exhibition has High school again`, async () => {
      await open(address);
      if (picks) await run(() => { const picker = document.getElementById('level'); picker.value = 'hs'; picker.dispatchEvent(new Event('change', { bubbles: true })); });
      const loaded = await evaluate('performance.timeOrigin'), first = { picker: await run(pickerNow), level: (await run(gameNow)).level };
      await logo();
      await openDays();
      await tap('#day-list [data-day="2"]', screenIs, 'between');
      const inGame = { picker: await run(pickerNow), level: (await run(gameNow)).level };
      await noWatch('between his at-bats');
      await tap('#full-game [data-do=skip]', selector => /Go bat/.test(document.querySelector(selector)?.textContent), NEXT);
      await tap(NEXT, screenIs, 'at-bat');
      await stepIn(true);
      const ms = await run(stepPitch, 'shut');
      await run(stepPitch, 'over');
      await logo();
      // Out of the days, then out of the pair.
      await back(onScreen, FULL_GAME);
      await back(onScreen, SWING_AWAY);
      await tap(SWING_AWAY, onScreen, '[data-mode=live]');
      await tap('[data-mode=live]', () => document.body.dataset.game === 'live' && !document.body.hasAttribute('data-menu'));
      const again = { picker: await run(pickerNow), level: (await run(gameNow)).level }, sameLoad = await evaluate('performance.timeOrigin') === loaded;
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
    await tap(NEXT, screenIs, 'at-bat');
    await stepIn(true);
    await take();
    const { before, after, goesOn } = await reloaded(), { balls, strikes, scores } = after.trip;
    const took = before.phase === 'flight' && !before.swung && before.trip.scores.length === 0;
    return [took && goesOn && after.played === before.played && after.screen === 'at-bat' && balls === 0 && strikes === 1 && scores.length === 1,
      `before: ${before.phase}, ${told(before)}; after: ${told(after)}, ${balls}-${strikes} with ${scores.length} pitches scored, screen ${after.screen}`];
  });
  await row('G15b', `a refresh in fast forward goes on there (${saves.changed.said})`, async () => {
    await openOn(saves.changed);
    await tap(NEXT, played => proof.fullGame.state.log.length > played, saves.changed.game.played);
    const { before, after, goesOn } = await reloaded();
    return [goesOn && before.played > saves.changed.game.played && after.screen === 'between', `before: ${told(before)}; after: ${told(after)}, screen ${after.screen}`];
  });
  await row('G15c', `a refresh on the final screen stays there (${saves.win.said})`, async () => {
    await openOn(saves.win);
    const { before, after, goesOn } = await reloaded();
    return [goesOn && before.screen === 'final' && after.screen === 'final' && after.played === before.played, `before: ${told(before)}, screen ${before.screen}; after: ${told(after)}, screen ${after.screen}`];
  });

  // ---- Another day over an unfinished one ----
  await row('U9', 'day 5 tapped with day 3 unfinished asks first; Back leaves the save byte for byte; "Erase and start" opens day 5 and drops day 3 (no key: the menu must open; no pitch is thrown)', async () => {
    const day5 = '#day-list [data-day="5"]', asks = () => document.getElementById('days-heading').textContent === 'Day 3 is not finished' && /^Starting day 5 erases your day 3 game\./.test(document.getElementById('day-list').textContent.trim());
    await open('', saves.unfinished);
    await openDays();
    const text = await run(savedText), changed = async () => await run(savedText) !== text;
    if (!text) return [false, 'the phone keeps no game to lose'];
    await tap(day5, asks);
    await noWatch('the question');
    if (await changed()) return [false, 'the save changed as the question came up'];
    await back(onScreen, day5);
    if (await changed()) return [false, 'the save changed after Back'];
    await tap(day5, asks);
    await tap('#day-list [data-do=start]', () => !document.body.hasAttribute('data-menu'));
    const now = await run(gameNow), kept = JSON.parse(await run(savedText)).game?.day;
    await logo();
    const third = (await run(dayList)).find(({ day }) => day === 3).words;
    return [now.day === 5 && kept === 5 && third === 'Day 3', `the save stayed the same ${text.length} characters; "Erase and start" opened day ${now.day}, the save has day ${kept}, and the list says "${third}"`];
  });

  await row('U9 go on', '"Go on with day 3" in the question opens that game at once, as he left it; the phone\'s Back then leads to the list (no key: the menu must open; no pitch is thrown)', async () => {
    await open('', saves.unfinished);
    await openDays();
    const text = await run(savedText);
    await tap('#day-list [data-day="7"]', onScreen, '#day-list [data-do=resume]');
    const { words } = await find('#day-list [data-do=resume]');
    await tap('#day-list [data-do=resume]', () => !document.body.hasAttribute('data-menu'));
    const now = await run(gameNow), { state } = saves.unfinished, asLeft = now.day === 3 && now.played === state.log.length && same(now.game.runs, state.game.runs), kept = await run(savedText) === text;
    await back(onScreen, '#day-list [data-day="3"]');
    return [words === 'Go on with day 3' && asLeft && kept && now.screen === 'between', `"${words}" opened day ${now.day} with ${now.played} at-bats, ${now.game.runs.join('–')}, screen ${now.screen}; the save is ${kept ? 'the same' : 'another'}`];
  });

  // ---- Leave game ----
  // Where he stands: Settings, the menu, the group of its signs that is on the screen, and the tab's step.
  const standsAt = () => ({ settings: document.getElementById('settings-sheet').open, menu: document.body.hasAttribute('data-menu'),
    group: [...document.querySelectorAll('.menu .modes')].filter(each => each.getClientRects().length).map(each => each.id).join(), step: history.state?.group ?? null });
  const LEFT = { settings: false, menu: true };
  for (const [from, note, group, before, enter] of [
    ['a full game', true, 'days', 'count', async () => { await openDays(); await tap('#day-list [data-day="3"]', screenIs, 'between'); await tap(NEXT, screenIs, 'at-bat'); }],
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

  // ---- The end under quick fingers ----
  await row('P6b', `two quick taps on "Next batter" as the game ends do not start the day over (${saves.ending.said})`, async () => {
    const { day, lines, game: { played } } = saves.ending, last = played + lines - 1;
    await openOn(saves.ending);
    await run(holdLines);
    for (let now = (await run(gameNow)).played; now < last; now = (await run(gameNow)).played) {
      await tap(NEXT, before => proof.fullGame.state.log.length > before, now);
      await run(holdLines);
    }
    await run(noteClicks);
    // "Play again" comes up under the right half of "Next batter".
    const at = await find(NEXT, .75);
    await Promise.all([touch(at), touch(at)]);
    await until(() => evaluate('clicksSeen.length>1'), 'Two taps did not make two clicks');
    const [first, second] = await evaluate('clicksSeen'), end = await run(gameNow), gap = Math.round(second.at - first.at);
    const stays = end.screen === 'final' && end.day === day && end.played === last + 1 && end.game.over;
    // And later a tap there does start it over, so it was the wait that held the second one.
    await playAgain();
    const { played: anew } = await run(gameNow);
    return [stays && first.on === 'Next batter' && second.on === 'Play again' && anew < played, `the taps landed on "${first.on}" and, ${gap} ms later, on "${second.on}"; then screen ${end.screen}, ${end.played} at-bats; a later "Play again" left ${anew}`];
  });

  // ---- The browser's Forward ----
  await row('P6c', 'the browser\'s Forward from the menu opens the day that was left, not Practice (no key: the menu must open; no pitch is thrown)', async () => {
    const day = 2, now = async () => { const { screen, on, day } = await run(gameNow); return { mode: await evaluate('document.body.dataset.game'), screen, on, day }; };
    await open('');
    await openDays();
    await tap(`#day-list [data-day="${day}"]`, screenIs, 'between');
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
  function lookout() {
    const moments = [], wrong = [];
    return { moments, wrong, async see(moment, him) {
      const drawn = await evaluate('window.lastDrawn');
      moments.push(moment);
      if (!drawn) wrong.push(`${moment}: nothing was drawn`);
      else if (drawn.him !== him || drawn.shadow !== him) wrong.push(`${moment}: he is ${drawn.him ? '' : 'not '}drawn, his shadow is ${drawn.shadow ? '' : 'not '}`);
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
      const { moments, wrong, see } = lookout();
      await openOn(saves.unfinished);
      await run(noteDrawing);
      await camera(key);
      await see('before "Go bat"', false);
      await tap(NEXT, screenIs, 'at-bat');
      await seePitch(see, 'after "Go bat"');
      await tap(STEP_IN, onScreen, '.arsenal');
      await see('stepped out', true);
      // The last at-bat of a game: a refresh comes back to it.
      await openOn(saves.lastAtBat);
      await run(noteDrawing);
      await camera(key);
      await seePitch(see, 'his last at-bat');
      await tap(STEP_IN, () => ['between', 'final'].includes(document.body.dataset.gameScreen));
      await run(holdLines);
      await see('after his last at-bat', false);
      if (await run(screenIs, 'between')) {
        await tap('#full-game [data-do=skip]', screenIs, 'final');
        await see('the final screen', false);
      }
      await playAgain();
      await see('the day played again', false);
      return [!wrong.length, wrong.length ? wrong.join('; ') : `${moments.length} moments looked at: ${moments.join('; ')}`];
    });
  }
  await row('BATTER Practice', 'in Practice he and his shadow are drawn at every moment, between pitches and at-bats too, also right after a full game was left (no key: the menu must open)', async () => {
    const { moments, wrong, see } = lookout(), practice = () => tap('#count-modes [data-mode=slow]', () => !document.body.hasAttribute('data-menu'));
    const seeOn = async what => { await tap(STEP_IN, onScreen, '.arsenal'); await see(`Practice, ${what}`, true); };
    await open('');
    await run(noteDrawing);
    await tap(COUNT, onScreen, FULL_GAME);
    await practice();
    await seePitch(see, 'Practice');
    await seeOn('the next pitch');
    await logo();
    await tap(FULL_GAME, onScreen, '#day-list');
    await tap('#day-list [data-day="1"]', screenIs, 'between');
    await see('the full game between', false);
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
  await row('ZONE', `no strike zone on the final screen, right after the last line and after a refresh; between his at-bats it is there (${saves.ending.said})`, async () => {
    await openOn(saves.ending);
    await run(holdLines);
    await run(noteDrawing);
    await tap(NEXT, played => proof.fullGame.state.log.length > played, saves.ending.game.played);
    await run(holdLines);
    const between = await evaluate('window.lastDrawn.zone');
    await tap('#full-game [data-do=skip]', screenIs, 'final');
    const last = await evaluate('window.lastDrawn.zone');
    await reload();
    const again = await evaluate('proof.zone.visible'), { screen } = await run(gameNow);
    return [between && !last && !again && screen === 'final', `drawn between ${between}, on the final screen ${last}, there after a refresh ${again}, screen ${screen}`];
  });

  // ---- The tag over the field ----
  for (const [width, height] of [...SIZES, SHORT]) await row(`TAG ${width}x${height}`, `the tag with its longest text is on the camera button's row, clear of that button and the zone, in both cameras`, async () => {
    const said = [], faults = [];
    await changeSize(width, height, 2);
    await openOn(saves.unfinished);
    await tap(NEXT, screenIs, 'at-bat');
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

  // The list of days after another tab has moved the game on: the older tab, on another day, finds it with its next line.
  const movedOn = async () => {
    await open('');
    await openDays();
    await tap('#day-list [data-day="1"]', screenIs, 'between');
    await run(holdLines);
    await run(keepGame, saves.unfinished.game);
    await tap(NEXT, () => document.body.hasAttribute('data-menu') && !!document.querySelector('#day-list .problem')?.getClientRects().length);
    const line = await run(() => document.querySelector('#day-list .problem').textContent);
    return line === MOVED ? [] : [`the line says "${line}"`];
  };
  // Settings over a full game at the plate, or over Practice.
  const settingsOver = async full => {
    if (full) { await openOn(saves.unfinished); await tap(NEXT, screenIs, 'at-bat'); } else await open('?mode=slow&seed=full-game');
    await tap('#open-settings', onScreen, '#leave-game');
    if (!full) return;
    // Under Settings the scoreboard's two rows are as dim as each other.
    const [teams, count] = await run(() => ['.teams', '.scoreboard'].map(row => getComputedStyle(document.querySelector(row)).opacity));
    if (teams !== count || count === '1') throw Error(`the score's row has opacity ${teams}, the count's ${count}`);
  };
  for (const [width, height] of [...SIZES, SIDEWAYS]) await row(`TEAMS ${width}x${height}`, `the scoreboard says which team is his, and with ${MOST_RUNS} runs each every word has room`, async () => {
    await changeSize(width, height, 2);
    await openOn(saves.changed);
    await run(holdLines);
    const teams = await run(measureTeams, MOST_RUNS), least = Math.min(...teams.flatMap(({ gaps }) => gaps));
    return [same(teams.map(({ words }) => words.toLowerCase()), ['lanterns', 'herons your team']) && least >= TEAM_PX, JSON.stringify(teams)];
  });
  await changeSize(...phone);

  // ---- What every screen measures ----
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`, played = only?.some(id => id.startsWith(`SIZE-${size}-`) || id === `STUDS-${size}`);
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
    const heldOn = async save => { await openOn(save); await run(holdLines); };
    await changeSize(width, height, 2);
    await screen('pair', 'the menu\'s pair, Full game and Practice (no key: the menu must open)', async () => { await open(''); await tap(COUNT, onScreen, FULL_GAME); });
    await screen('days', 'the days with nothing saved', () => tap(FULL_GAME, onScreen, '#day-list'));
    await screen('days-played', `the days with a win, a loss and an unfinished one (${[saves.win, saves.loss, saves.unfinished].map(({ said }) => said).join('; ')})`, async () => {
      await open('', saves.win, saves.loss, saves.unfinished);
      await openDays();
      const list = (await run(dayList)).map(({ words }) => words).join('; ');
      if (![/Won \d/, /Lost \d/, /Go on/].every(words => words.test(list))) throw Error(`the list says ${list}`);
    });
    await screen('question', 'the question about the unfinished day', () => tap('#day-list [data-day="2"]', onScreen, '#day-list [data-do=start]'));
    await row(`STUDS ${size}`, `the words of the question's two signs keep ${STUD_PX} px from their studs`, async () => {
      const gaps = await run(studGaps, '#day-list .row .action');
      return [gaps.length === 4 && Math.min(...gaps) >= STUD_PX, `${gaps.join(', ')} px`];
    });
    await screen('before-him', 'the game going by before his first at-bat', async () => { await open(seed); await standOn(1); await run(holdLines); });
    await screen('after-change', `the game going by after an at-bat that changed it (${saves.changed.said})`, () => heldOn(saves.changed));
    await screen('plate-close', `at the plate with men on, the close camera (${saves.unfinished.said})`, async () => { await openOn(saves.unfinished); await tap(NEXT, screenIs, 'at-bat'); await noWatch('the scouting card'); await stepIn(true); }, true);
    await screen('plate-wide', 'at the plate, the wide camera', () => camera('B'), true);
    for (const [name, save] of [['final-win', saves.win], ['final-loss', saves.loss], ['final-long', saves.tallest]]) await screen(name, `the final screen: ${save.what} (${save.said})`, async () => {
      await openOn(save);
      if (!await run(screenIs, 'final')) throw Error('the final screen did not come up');
    });
    await screen('days-moved', 'the days with the line about the other tab', async () => { const [wrong] = await movedOn(); if (wrong) throw Error(wrong); });
    for (const full of [true, false]) await screen(full ? 'settings-full' : 'settings-practice', `Settings in ${full ? 'a full game' : 'Practice'}`, () => settingsOver(full));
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
    const DAY_3 = { of: '#day-list [data-day="3"], #day-list .problem', buttons: 1 };
    await side('day-list', 'the list opens with the unfinished day 3 in view', DAY_3, async () => { await open('', saves.win, saves.loss, saves.unfinished); await openDays(); });
    await side('days-moved', 'the list with the line about the other tab: that line and the unfinished day 3 are both in view', DAY_3, movedOn);
    for (const full of [true, false]) await side(full ? 'settings-full' : 'settings-practice', `Settings in ${full ? 'a full game' : 'Practice'} is whole`, { of: '#settings-sheet *', buttons: SHEET_BUTTONS }, () => settingsOver(full));
    const listAtItsEnd = async () => {
      await open('', saves.win, saves.loss, saves.unfinished);
      await openDays();
      await run(() => document.querySelector('#day-list [data-day="7"]').scrollIntoView({ block: 'end' }));
    };
    await side('days', 'Back under the list of days is whole, the list scrolled to its end', { of: '#days-modes [data-back]', buttons: 1 }, listAtItsEnd);
    await side('question', 'the question asked from the end of the list: its heading, its words, its two signs and Back', { of: '#days-modes', buttons: 3, signs: '#day-list .row .action' }, async () => {
      await listAtItsEnd();
      await tap('#day-list [data-day="7"]', onScreen, '#day-list [data-do=start]');
    });
    await side('between', `"Skip to my at-bat" and "Next batter" (${saves.changed.said})`, { ...BOX, buttons: 2 }, async () => { await openOn(saves.changed); await run(holdLines); });
    await side('go-bat', `"Go bat" (${saves.unfinished.said})`, { ...BOX, buttons: 1 }, () => openOn(saves.unfinished));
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

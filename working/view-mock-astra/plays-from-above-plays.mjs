// Which plays the browser checks of the plays from above are run on, found in the page's own days: every scripted play with a kept game that
// stands right before it, the names its picture can show, and which of them have the longest. Used by plays-from-above-live.mjs and build-75/pictures-spec.mjs.
import { loadPage } from './tl-blocks.mjs';

const BLOCKS = ['tl-physics', 'tl-play', 'tl-pitching', 'staff', 'leaderboard-rivals', 'lineup', 'game-rules', 'game-endings', 'game-days', 'game-script', 'game-save',
  'result-points', 'game-words', 'motion', 'play-hands', 'play-timeline', 'play-moment', 'play-names'];
// How many kinds of play the walk reaches.
export const KINDS = 13;
// His own name in the checks of the longest names, of 20 letters.
export const LONG_NAME = 'Alexandria Abcdefghijklmnopqrst';
// What his turns come to on the way to a play: a walk, after which all 13 kinds of play are reached.
const HIS = 'BB';
const PITCHES_THROWN = 40;   // any number does: the page counts its pitches on from it

// The page's blocks, once for each file.
const loaded = new Map();
export function world(pageFile) {
  if (!loaded.has(pageFile)) loaded.set(pageFile, loadPage(BLOCKS, pageFile));
  return loaded.get(pageFile);
}
export const timeline = (page, entry) => page.PlayTimeline.make(entry, page.TL.PlayCount.COUNT_PARK);

// The state as the phone keeps it (main/full-game.js, `save`).
function kept({ GameSave, GameWords, Staff }, { day, log, trip }) {
  const his = log.filter(GameWords.isHis).map(({ play, words, scores, line }) => ({ play, words, scores, line }));
  const kind = Object.keys(Staff.KINDS)[0], row = { kind, stage: 'first', region: Object.keys(Staff.SWING_PCT.first)[0], swung: false, worth: 0 };
  return { day, number: PITCHES_THROWN, memory: GameSave.memoryOf(Array(his.reduce((sum, one) => sum + one.scores.length, 0)).fill(row)).seen, played: log.length, his, trip };
}

function hisTurn({ GameDays, GameRules, GameScript, Lineup }, state) {
  const { game } = state, { words, ...play } = GameRules.resolve(HIS, game.outs, game.bases, GameDays.HIM, slot => GameDays.TEAMS[GameRules.HOME].men[slot].speed);
  return GameScript.his(state, play, words, { scores: [0], line: Lineup.credit({ walk: true, strikeout: false, runs: GameRules.fold(game, play).runs, play: null }) });
}

// Every scripted play of the seven days on the way where each of his turns is a walk: { day, entry, before: the kept game that stands before it,
// after: the one that stands after it }. A day whose script runs out ends there.
export function walked(page) {
  const { GameDays, GameScript } = page, list = [];
  for (const { day } of GameDays.DAYS) {
    let state = GameScript.start(day);
    for (let waits = GameScript.waits(state); waits !== 'over'; waits = GameScript.waits(state)) {
      if (waits === 'his') { state = hisTurn(page, state); continue; }
      let next;
      try { next = GameScript.next(state); } catch (error) { if (error instanceof GameScript.RanOut) break; throw error; }
      list.push({ day, entry: next.log.at(-1), at: state, next });
      state = next;
    }
  }
  return list.map(({ day, entry, at, next }) => ({ day, entry, before: kept(page, at), after: kept(page, next) }));
}

// The kept game at a turn of his, or right after it: the first of `day`. { day, at: before the turn, after: after it }.
export function hisTurns(page, day) {
  const { GameScript } = page;
  let state = GameScript.start(day);
  while (GameScript.waits(state) === 'scripted') state = GameScript.next(state);
  if (GameScript.waits(state) !== 'his') throw Error(`day ${day} has no turn of his`);
  return { day, at: kept(page, state), after: kept(page, hisTurn(page, state)) };
}

// The plays of `list`, the longest names first: of two plays the one with more letters in its two longest names, then more men on base, then more runs.
export function longestFirst(page, list) {
  const letters = one => namesOf(page, one, LONG_NAME).slice(0, 2).join('').length, onBase = one => one.entry.before.bases.filter(slot => slot >= 0).length;
  return [...list].sort((a, b) => letters(b) - letters(a) || onBase(b) - onBase(a) || b.entry.runs - a.entry.runs);
}

// The names a picture of `entry` can show, the longest first: who bats and who is on base, and who plays in the field.
export function namesOf({ GameDays, GameRules, PlayNames }, { day, entry }, own) {
  const { side, slot, before } = entry, field = GameRules.AWAY + GameRules.HOME - side;
  const runners = [slot, ...before.bases.filter(on => on >= 0)].map(on => PlayNames.batter(side, on, own));
  const fielders = ['P', ...GameDays.TEAMS[field].men.map(man => man.pos).filter(pos => pos !== 'P' && pos !== 'DH')].map(pos => PlayNames.fielder(field, pos, day, own));
  return [...runners, ...fielders].sort((a, b) => b.length - a.length);
}

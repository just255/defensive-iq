// The saved players, as they lie in the browser's storage under SAVE_KEY, in JSON:
//   { version: 1, active: <id>, players: [{ id, name, number, bats: 'R', look }] }   look: the text of toText()
// This file only reads. Whatever is wrong with a save, the game gets a look to play with.
import { CHOICES } from './choices/choices.mjs';
import { fromText, toText } from './choices/numbers-text.mjs';
import { startPlayer } from './choices/player.mjs';
import { DEFAULT_LOOK } from './dressing.mjs';

export const SAVE_KEY = 'count-players', SAVE_VERSION = 1;
export const BATS = 'R';   // the swing there is
export const SAVED_NUMBER = /^\d{1,2}$/;   // the form of a jersey number
const shown = value => JSON.stringify(value);

// The choices a look's text leaves out. fromText() starts those as every player starts and does not say so. So the text is read again
// after one that has another value everywhere: a choice that now comes out different is not in the text, or not in words known here.
function leftOut(text, look) {
  const others = CHOICES.map(({ key, options, start }) => [key, (options.find(({ value }) => value !== start) ?? options[0]).value]);
  const { player } = fromText(`${toText({ ...startPlayer(), ...Object.fromEntries(others) })}\n${text}`);
  return CHOICES.filter(({ key }) => player[key] !== look[key]);
}

// The active player's { name, number, look, unread, missing } in the text of a save, with DEFAULT_LOOK's choice for each one
// missing, or the { problem } that keeps him out of the game.
function activeIn(text) {
  let save;
  try { save = JSON.parse(text); } catch (error) { return { problem: `it is damaged (${error.message})` }; }
  if (save?.version !== SAVE_VERSION) return { problem: `its version is ${shown(save?.version)}, not ${SAVE_VERSION}` };
  if (!Array.isArray(save.players) || !save.players.length) return { problem: 'it has no players' };
  const active = save.players.find(one => one?.id != null && one.id === save.active);
  if (!active) return { problem: `its active player, ${shown(save.active)}, is not in it` };
  if (active.bats !== BATS) return { problem: `its active player bats ${shown(active.bats)}, not ${shown(BATS)}` };
  if (typeof active.look !== 'string') return { problem: 'its active player has no look' };
  const { player, unread } = fromText(active.look);
  if (!player) return { problem: 'its active player has no ready-made body that is known here' };
  const missing = leftOut(active.look, player);
  const name = typeof active.name === 'string' ? active.name.trim() : '';
  // Preserve a leading zero. A missing or invalid jersey number shows as a dash on the card.
  const digits = typeof active.number === 'number' ? String(active.number) : active.number;
  const number = typeof digits === 'string' && SAVED_NUMBER.test(digits) ? digits : undefined;
  return { name, number, look: { ...player, ...Object.fromEntries(missing.map(({ key }) => [key, DEFAULT_LOOK[key]])) }, unread, missing: missing.map(choice => choice.text) };
}

// The look to play with and where it is `from`: 'save', or DEFAULT_LOOK for 'no save', 'blocked storage' or 'bad save'. `store` needs only
// getItem. `warn` gets one line when something in the save is not used; no save and blocked storage are no fault of it, so `from` alone
// tells those.
export function readSave(store, warn) {
  let text;
  try { text = store.getItem(SAVE_KEY); } catch { return { look: DEFAULT_LOOK, from: 'blocked storage' }; }
  if (text === null) return { look: DEFAULT_LOOK, from: 'no save' };
  const { name, number, look, unread, missing, problem } = activeIn(text);
  if (problem) {
    warn(`The saved player (${SAVE_KEY}) is not used, the default one plays: ${problem}.`);
    return { look: DEFAULT_LOOK, from: 'bad save' };
  }
  const odd = [unread.length && `not understood: ${unread.join('; ')}`, missing.length && `as the default player has them: ${missing.join('; ')}`].filter(Boolean);
  if (odd.length) warn(`The saved player (${SAVE_KEY}) plays, but not all of his look is used. ${odd.join('. ')}.`);
  return { name, number, look, from: 'save' };
}

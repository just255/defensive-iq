// What a change of the player makes of the text his save has. player/src/save.mjs has the form of a save, and reads it. Nothing is stored here.
const NEW_NAME = 'Rookie', NEW_NUMBER = 1;
// What each field of a change becomes in the save of `player`; undefined leaves the field as it is. Name and number come as they were typed. A look comes as
// the choices that were changed, as choicesOf() names them, and they go onto his look as the reader gives it.
const SAVED_AS = {
  name: nameOf,
  number: numberOf,
  look: (choices, player) => lookWith(asRead(player).look, choices),
};

// The look in a text of toText(). One that is not read whole is an error.
function lookIn(text) {
  const { player, unread } = fromText(text);
  if (!player || unread.length) throw new Error(`The look is not saved, not understood in it: ${unread.join('; ')}`);
  return player;
}
const optionsOf = look => Object.fromEntries(CHOICES.map(({ key }) => [key, look[key]]));
// A look choice by choice: the body type as `preset`, each option by its key, and each size by its name, null where he has the body type's own.
const choicesOf = look => ({ preset: look.preset, ...optionsOf(look), ...Object.fromEntries(SLIDERS.map(({ name }) => [name, look.sizes[name] ?? null])) });
// The text of `look` with `choices` laid over it.
function lookWith(look, choices) {
  const own = choicesOf(look), strange = Object.keys(choices).filter(name => !(name in own));
  if (strange.length) throw new Error(`A look has no ${strange.join(', ')} to change`);
  const all = { ...own, ...choices };
  const made = SLIDERS.reduce((player, { name }) => all[name] === null ? player : withSize(player, name, all[name]), { preset: all.preset, sizes: {}, ...optionsOf(all) });
  const text = toText(made);
  lookIn(text);
  return text;
}
// Two changes as one: of a field the later value wins, and in the look of each choice. A name that is empty changes nothing, so it does not take the place of
// one that waits.
function mergedChange(earlier, later) {
  const both = { ...earlier, ...later };
  if (earlier?.name !== undefined && 'name' in later && !nameOf(later.name)) both.name = earlier.name;
  return both.look ? { ...both, look: { ...earlier?.look, ...later.look } } : both;
}

const newPlayer = id => ({ id, name: NEW_NAME, number: NEW_NUMBER, bats: BATS, look: toText(DEFAULT_LOOK) });
const isName = name => typeof name === 'string' && name.trim() !== '';
const isNumber = number => number === null || ['number', 'string'].includes(typeof number) && SAVED_NUMBER.test(number);

// The save in `text`, or null when it has no list of players in the version known here.
function saveIn(text) {
  let save;
  try { save = JSON.parse(text); } catch { return null; }   // the caller keeps such a text
  return save?.version === SAVE_VERSION && Array.isArray(save.players) ? save : null;
}
// What the reader gives of `player` alone.
const asRead = player => readSave({ getItem: () => JSON.stringify({ version: SAVE_VERSION, active: player.id, players: [player] }) }, () => {});
// The player as he is when the reader can use him. Otherwise what is wrong with him is made good, and his look only if it is wrong.
function repaired(player) {
  const isRead = one => asRead(one).from === 'save';
  if (isRead(player)) return player;
  const { id, name, number } = player, fresh = newPlayer(id);
  const mended = { ...player, bats: BATS, name: isName(name) ? name : fresh.name, number: isNumber(number) ? number : fresh.number };
  return isRead(mended) ? mended : { ...mended, look: fresh.look };
}

// { text, old }: the save `text` (null for none) after `change`, any of { name, number, look }, and the text that could not be used, to be kept
// elsewhere, or null. Only the active player changes. Without one a new player becomes it, whose id newId(ids) gives, new among `ids`.
// Where nothing differs the text is the same.
function changedSave(text, change, newId) {
  const unknown = Object.keys(change).filter(field => !(field in SAVED_AS));
  if (unknown.length) throw new Error(`A saved player has no ${unknown.join(', ')} to change`);
  const save = saveIn(text), players = save?.players ?? [], active = players.find(one => one?.id != null && one.id === save.active);
  const before = active ? repaired(active) : newPlayer(newId(players.map(one => one?.id)));
  const values = Object.entries(change).map(([field, value]) => [field, SAVED_AS[field](value, before)]).filter(([field, value]) => value !== undefined && value !== before[field]);
  if (!values.length) return { text, old: null };
  const after = { ...before, ...Object.fromEntries(values) };
  return {
    text: JSON.stringify({ ...(save ?? { version: SAVE_VERSION }), active: after.id, players: active ? players.map(one => one === active ? after : one) : [...players, after] }),
    old: save ? null : text,
  };
}

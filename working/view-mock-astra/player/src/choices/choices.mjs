// Everything a player can be given, in one table: the panel, the copied text, the random player and the checks all read it.
// A choice: its `key` in the player, its `tab` (and `item`, the part of the Gear tab it is in), its `label`, its `text` in a copied
// player, where that is not the label (it never changes, so that old players can be read), and its `options`, each a value, a label and maybe a color.
import { BODIES } from '../pieces/body.mjs';
import { option, swatches } from './cloth.mjs';
import { GEAR_KINDS } from './gear-kinds.mjs';
import { words } from './labels.mjs';
import { ofSlot } from '../pieces/pieces.mjs';

const NONE = option('none', 'None'), OFF_ON = [option('off', 'Off'), option('on', 'On')];
const PIECE_LABELS = { mask: 'Catcher\'s mask', glove: 'Glove, open web', glove_closed: 'Glove, closed web', mitt_block: 'Mitt, padded blocks' };
// Every piece of a slot, so a new one shows up by itself.
const every = slot => ofSlot(slot).map(({ name }) => option(name, PIECE_LABELS[name] ?? words(name.replace(/^[a-z]+_/, ''))));

const SKIN = [['fair', 'Fair', 0xf0c4a8], ['light', 'Light', 0xe6b19e], ['tan', 'Tan', 0xe59a65], ['bronze', 'Bronze', 0xc07c4e],
  ['brown', 'Brown', 0x915a38], ['deep', 'Deep brown', 0x633d2a]].map(row => option(...row));
const HAIR = [['black', 'Black', 0x322529], ['darkbrown', 'Dark brown', 0x523828], ['brown', 'Brown', 0x765d4d],
  ['blond', 'Blond', 0xc99a58], ['red', 'Red', 0x9a4a28], ['gray', 'Gray', 0x9a9a98]].map(row => option(...row));
const IRIS = [['brown', 'Brown', 0x5a3420], ['black', 'Black', 0x2a1c17], ['hazel', 'Hazel', 0x8a6a35], ['green', 'Green', 0x4f7a52],
  ['blue', 'Blue', 0x4a7fa8], ['gray', 'Gray', 0x7f8f98]].map(row => option(...row));
const SHIRTS = swatches('cream white gray navy green royal maroon black');
const ACCENTS = swatches('white pine navy royal red maroon gold black');
const STRONG = swatches('green pine navy royal red maroon gold black');

const HEAD = [
  { key: 'head', label: 'Head shape', options: every('head'), start: 'head_square' },
  { key: 'eyes', label: 'Eyes', options: every('eyes'), start: 'eyes_calm' },
  { key: 'eyeColor', label: 'Eye color', options: IRIS, start: 'brown' },
  { key: 'brows', label: 'Eyebrows', options: every('brows'), start: 'brows_angled' },
  { key: 'nose', label: 'Nose', options: every('nose'), start: 'nose_regular' },
  { key: 'mouth', label: 'Mouth', options: every('mouth'), start: 'mouth_smirk' },
  { key: 'hair', label: 'Hair', options: [NONE, ...every('hair')], start: 'hair_short' },
  { key: 'hairColor', label: 'Hair color', options: HAIR, start: 'black' },
  { key: 'beard', label: 'Beard', options: [NONE, ...every('beard')], start: 'none' },
  { key: 'skin', label: 'Skin tone', options: SKIN, start: 'tan' },
];
const HEADWEAR = { item: 'headwear', label: 'Hat' };
const WORN = [
  { key: 'hat', item: HEADWEAR.item, label: 'On his head', options: [NONE, ...every('headwear')], start: 'cap' },
  { key: 'catcher', item: HEADWEAR.item, label: 'Catcher\'s gear', options: OFF_ON, start: 'off' },
  { key: 'bat', item: 'bat', label: 'Bat', options: [NONE, ...every('bat')], start: 'none' },
  { key: 'batting', item: 'batting', label: 'Batting gloves', options: [option('off', 'None'), option('on', 'On')], start: 'off' },
  { key: 'glove', item: 'fielding', label: 'In his hand', options: [NONE, ...every('glove')], start: 'none' },
];
const PAINT = GEAR_KINDS.flatMap(({ kind, label, parts }) => parts.map(part => ({ ...part, item: kind, text: `${label}, ${part.word.toLowerCase()}` })));
const UNIFORM = [
  { key: 'jersey', label: 'Jersey', options: SHIRTS, start: 'cream' },
  { key: 'trim', label: 'Trim', options: ACCENTS, start: 'pine' },
  { key: 'pants', label: 'Pants', options: SHIRTS, start: 'white' },
  { key: 'socks', label: 'Socks', options: STRONG, start: 'green' },
  { key: 'cap', label: 'Cap, helmet, catcher\'s gear', text: 'Cap', options: STRONG, start: 'green' },
  { key: 'belt', label: 'Belt', options: ACCENTS, start: 'navy' },
];

// The parts of the Gear tab, one open at a time.
export const GEAR_ITEMS = [HEADWEAR, ...GEAR_KINDS.map(({ kind, label }) => ({ item: kind, label }))];
const offered = ({ item }) => GEAR_ITEMS.some(one => one.item === item);
const inTab = (tab, choices) => choices.map(choice => ({ text: choice.label, ...choice, tab }));

export const PRESETS = Object.keys(BODIES).map(value => ({ value, label: words(value) }));
export const CHOICES = [...inTab('head', HEAD), ...inTab('gear', [...WORN.filter(offered), ...PAINT]), ...inTab('colors', UNIFORM)];
export const TEAMS = [
  { label: 'Home greens', colors: { jersey: 'cream', trim: 'pine', pants: 'white', socks: 'green', cap: 'green', belt: 'navy' } },
  { label: 'Road grays', colors: { jersey: 'gray', trim: 'red', pants: 'gray', socks: 'navy', cap: 'navy', belt: 'navy' } },
  { label: 'Maroon and gold', colors: { jersey: 'maroon', trim: 'gold', pants: 'white', socks: 'maroon', cap: 'maroon', belt: 'black' } },
];

const BY_KEY = new Map(CHOICES.map(choice => [choice.key, choice]));
export const choiceOf = key => BY_KEY.get(key);
export const optionOf = (player, key) => choiceOf(key).options.find(({ value }) => value === player[key]);

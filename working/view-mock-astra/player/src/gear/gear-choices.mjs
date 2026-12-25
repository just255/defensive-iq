// Everything a piece of gear can be given, in the form of the page's own choices: `key`, `label`, `options`, `start`, and `word`, its name in
// a copied player where that is not the label: it never changes, so that old players can be read. The painter, the part colors, the
// ready-made looks and the checks all read it.
import { LOGOS } from './logo-paths.mjs';
import { inUse } from './parts-in-use.mjs';
import { PATTERNS } from './patterns.mjs';
import { COLORS, LEATHERS, STAINS } from './swatches.mjs';

const NONE = { value: 'none', label: 'None' }, WOOD = { value: 'wood', label: 'Bare wood' }, SAME = { value: 'same', label: 'Like the back' };
const PLACES = [{ value: 'strap', label: 'Strap' }, { value: 'back', label: 'Back of the hand' }];
const named = list => list.map(({ value, label }) => ({ value, label }));
const MARKS = [NONE, ...named(LOGOS)], OR_NONE = [NONE, ...COLORS], OR_WOOD = [WOOD, ...COLORS];
const table = rows => rows.map(([key, label, options, start, word = label]) => ({ key, label, options, start, word }));

export const GEAR_CHOICES = {
  bat: table([
    ['batBarrel', 'Barrel', named(PATTERNS.bat_barrel), 'maple'], ['batStain', 'Wood stain', STAINS, 'natural'],
    ['batBase', 'Barrel color', OR_WOOD, 'wood'], ['batSecond', 'Second color', COLORS, 'navy'], ['batThird', 'Third color', COLORS, 'red'],
    ['batHandle', 'Handle', named(PATTERNS.bat_handle), 'tape'], ['batGrip', 'Handle color', COLORS, 'black'],
    ['batKnob', 'Knob', OR_WOOD, 'wood'], ['batRing', 'Ring', OR_NONE, 'gold'],
    ['batLogo', 'Logo', MARKS, 'bison'], ['batLogoColor', 'Logo color', COLORS, 'black'], ['batLogoOutline', 'Logo outline', OR_NONE, 'none']]),
  shoes: table([
    ['shoePattern', 'Pattern', named(PATTERNS.shoe), 'heel_block'], ['shoeBase', 'Shoe color', COLORS, 'white'], ['shoeSecond', 'Second color', COLORS, 'navy'],
    ['shoeThird', 'Third color', COLORS, 'gold'], ['shoeMidsole', 'Midsole', COLORS, 'cream'], ['shoeSole', 'Sole and cleats', COLORS, 'cream'],
    ['shoeCollar', 'Tongue', COLORS, 'navy'], ['shoeLaces', 'Laces', COLORS, 'gold'],
    ['shoeLogo', 'Logo', MARKS, 'comet'], ['shoeLogoColor', 'Logo color', COLORS, 'navy'], ['shoeLogoOutline', 'Logo outline', OR_NONE, 'none']]),
  batting: table([
    ['battingBack', 'Back', named(PATTERNS.batting_back), 'piped'], ['battingBase', 'Glove color', COLORS, 'black'], ['battingSecond', 'Second color', COLORS, 'gold'],
    ['battingThird', 'Third color', COLORS, 'gold'], ['battingPalm', 'Palm', COLORS, 'black'], ['battingTrim', 'Trim', COLORS, 'gold'], ['battingKnuckles', 'Knuckle pads', [SAME, ...COLORS], 'same'],
    ['battingStrap', 'Strap', named(PATTERNS.batting_strap), 'piping'], ['battingStrapColor', 'Strap color', COLORS, 'black'],
    ['battingLogo', 'Logo', MARKS, 'anvil_star'], ['battingLogoPlace', 'Logo place', PLACES, 'strap'], ['battingLogoColor', 'Logo color', COLORS, 'gold'], ['battingLogoOutline', 'Logo outline', OR_NONE, 'none']]),
  fielding: table([
    ['gloveShell', 'Back and fingers', LEATHERS, 'tan', 'Shell'], ['glovePalm', 'Palm and pocket', LEATHERS, 'tan'], ['gloveWeb', 'Web', LEATHERS, 'saddle'],
    ['gloveLaces', 'Laces', LEATHERS, 'cream'], ['glovePiping', 'Piping', LEATHERS, 'saddle'], ['gloveLining', 'Inside', LEATHERS, 'saddle', 'Lining']]),
};
const ALL = new Map(Object.values(GEAR_CHOICES).flat().map(choice => [choice.key, choice]));

// What the second and the third color paint, by the choice of the pattern and its value, where a few words can say it. In every other
// pattern they are "Pattern color 1" and "Pattern color 2".
const PAINTED = {
  batBarrel: { fade: ['Toward the tip'], argyle: ['Diamonds', 'Thin lines'], rings: ['Wide rings', 'Thin rings'], marble: ['Veins', 'Clouds'] },
  shoePattern: { toe_fade: ['Toe'], heel_block: ['Heel', 'Heel edge'], camo: ['Camo blocks'], speckled: ['Midsole', 'Some specks'], sweep: ['Side panel', 'Panel edge'] },
  battingBack: { chevrons: ['Arrows', 'Thin lines'], honeycomb: ['Cell lines', 'Filled cells'], piped: [undefined, 'Back piping'], two_tone: ['Fingers', 'Fingertip line'], topo: ['Thin lines', 'Thick lines'] },
};
const PATTERN_COLORS = { batSecond: ['batBarrel', 0], batThird: ['batBarrel', 1], shoeSecond: ['shoePattern', 0], shoeThird: ['shoePattern', 1], battingSecond: ['battingBack', 0], battingThird: ['battingBack', 1] };
const HANDLE_LINE = 'Handle line';   // a dipped handle has a line in the bat's third color, whatever the barrel does with it

// The label of one of the page's choices as it stands beside the rest of the design, `choice`.
export function labelIn({ key, label }, choice) {
  if (!PATTERN_COLORS[key]) return label;
  const [pattern, place] = PATTERN_COLORS[key], name = PAINTED[pattern][choice[pattern]]?.[place] ?? `Pattern color ${place + 1}`;
  if (key !== 'batThird' || choice.batHandle !== 'dipped') return name;
  return inUse(key, { ...choice, batHandle: 'wood' }) ? `${name}, ${HANDLE_LINE.toLowerCase()}` : HANDLE_LINE;
}

// The gear as it starts, and any choice laid over it.
export const startOf = kind => Object.fromEntries(GEAR_CHOICES[kind].map(({ key, start }) => [key, start]));
// The chosen option of one key. A choice that is missing or unknown is an error, never a silent stand-in.
export function chosen(choice, key) {
  const option = ALL.get(key)?.options.find(({ value }) => value === choice[key]);
  if (!option) throw new Error(`${key} cannot be ${choice[key]}`);
  return option;
}

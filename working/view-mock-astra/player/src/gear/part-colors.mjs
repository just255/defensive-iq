// The flat color of every zone a piece names, for the parts that carry no map. Zones that do carry one get the
// color the painter puts there, so a small part without a map still matches.
import { chosen } from './gear-choices.mjs';
import { BLACK, WHITE, mix } from './paint-tools.mjs';
import { patternOf } from './patterns.mjs';

// Three shades of the palm's one color, each a step deeper into the pocket. Dark leather steps up instead: a darker black
// would not show.
const PALM_STEP = .045, DARK = 0x50;
export function palmTones(color) {
  const brightest = Math.max(color >> 16 & 255, color >> 8 & 255, color & 255), toward = brightest < DARK ? WHITE : BLACK;
  return [1, 2, 3].map(step => mix(color, toward, step * PALM_STEP));
}

const PAD_STEP = .15;   // the knuckle pads against the back of the glove, when they have no color of their own
const PARTS = {
  bat(color, choice) {
    const wood = color('batStain'), or = key => choice[key] === 'wood' ? wood : color(key), barrel = patternOf('bat_barrel', choice.batBarrel);
    const paint = barrel.wood ? wood : or('batBase'), tip = choice.batBarrel === 'fade' ? color('batSecond') : paint;
    return { bat_knob: or('batKnob'), bat_handle: choice.batHandle === 'wood' ? wood : color('batGrip'), bat_ring: choice.batRing === 'none' ? paint : color('batRing'), bat_barrel: paint, bat_end: tip };
  },
  shoes(color, choice) {
    const base = color('shoeBase'), second = color('shoeSecond');
    return { shoe_upper: base, shoe_toe: choice.shoePattern === 'toe_fade' ? second : base, shoe_heel: ['heel_block', 'shards'].includes(choice.shoePattern) ? second : base,
      shoe_tongue: color('shoeCollar'), shoe_laces: color('shoeLaces'), shoe_midsole: choice.shoePattern === 'speckled' ? second : color('shoeMidsole'), shoe_sole: color('shoeSole'), shoe_cleats: color('shoeSole') };
  },
  batting(color, choice) {
    const base = color('battingBase'), second = color('battingSecond');
    return { batting_back: base, batting_fingers: choice.battingBack === 'two_tone' ? second : base, batting_palm: color('battingPalm'),
      batting_knuckles: choice.battingKnuckles === 'same' ? mix(base, BLACK, PAD_STEP) : color('battingKnuckles'), batting_strap: color('battingStrapColor'), batting_trim: color('battingTrim') };
  },
  fielding(color) {
    const [one, two, three] = palmTones(color('glovePalm')), shell = color('gloveShell');
    return { glove_shell: shell, glove_pocket: three, glove_palm_1: one, glove_palm_2: two, glove_palm_3: three, glove_web: color('gloveWeb'),
      glove_piping: color('glovePiping'), glove_lining: color('gloveLining'), laces: color('gloveLaces'), strap: shell };
  },
};
// `kind` is bat, shoes, batting or fielding. Gives { zone name: color }.
export const partColors = (kind, choice) => PARTS[kind](key => chosen(choice, key).color, choice);

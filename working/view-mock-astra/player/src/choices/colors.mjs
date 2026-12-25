// The color of each surface: a piece names its colors as they were first drawn, and here a name in a slot becomes a part of
// the uniform, the gear, the skin or the hair. Every other name (steel, the eyes) has its color in palettes.json.
import PALETTE from '../pieces/palettes.json';
import { optionOf } from './choices.mjs';
import { GEAR_KINDS } from './gear-kinds.mjs';
import { partColors } from '../gear/part-colors.mjs';

const UNIFORM = {
  shirt: { cloth: 'jersey', trim: 'trim' },
  pants: { ivory: 'pants', green: 'socks', navy: 'belt' },
  headwear: { green: 'cap', navy: 'cap', trim: 'trim' },
  catcher_chest: { navy: 'cap', trim: 'trim' },
  catcher_abdomen: { navy: 'cap', trim: 'trim' },
  legguard: { navy: 'cap', trim: 'trim' },
};
const KIND_OF = new Map(GEAR_KINDS.map(({ kind, slot }) => [slot, kind]));
const ZONES = { glove: { leather: 'laces' } };   // where a piece calls a zone by another name than the paint does
const CREASE = .5, LID = .72, BEARD = .82;   // the mouth and the eyelids' line against the skin, a lid that hangs down too, the beard against the hair
const darker = (color, share) => [16, 8, 0].reduce((sum, shift) => sum + (Math.round((color >> shift & 255) * share) << shift), 0);

// colorsOf(player) gives the function that knows the color of a name on one of his pieces.
export function colorsOf(player) {
  const chosen = key => optionOf(player, key).color, gear = new Map();
  const gearColor = (kind, zone) => { if (!gear.has(kind)) gear.set(kind, partColors(kind, player)); return gear.get(kind)[zone]; };
  return (piece, name) => {
    if (name === 'skin') return chosen('skin');
    if (name === 'hair') return chosen('hairColor');
    if (name === 'iris') return chosen('eyeColor');
    if (name === 'beard') return darker(chosen('hairColor'), BEARD);
    if (name === 'eyelid') return darker(chosen('skin'), LID);
    if (name === 'web' && ['head', 'eyes', 'mouth'].includes(piece.slot)) return darker(chosen('skin'), CREASE);
    if (piece.name === 'cap' && name === 'navy') return chosen('trim');   // the cap's brim and button
    const kind = KIND_OF.get(piece.slot), part = UNIFORM[piece.slot]?.[name];
    if (kind) return gearColor(kind, ZONES[piece.slot]?.[name] ?? name);
    return part ? chosen(part) : PALETTE[name];
  };
}

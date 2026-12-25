// The kinds of gear that can be painted, in the order of the Gear tab: what the pieces are listed under (`slot`), and its parts and
// ready-made looks from gear/. A kind with no piece yet is left out, and comes by itself when it is there.
import { GEAR_CHOICES } from '../gear/gear-choices.mjs';
import { GEAR_LOOKS } from '../gear/gear-looks.mjs';
import { ofSlot } from '../pieces/pieces.mjs';

export const GEAR_KINDS = [
  { kind: 'bat', label: 'Bat', slot: 'bat' },
  { kind: 'batting', label: 'Batting gloves', slot: 'battinggloves' },
  { kind: 'fielding', label: 'Glove', slot: 'glove' },
  { kind: 'shoes', label: 'Shoes', slot: 'shoes' },
].filter(({ slot }) => ofSlot(slot).length).map(row => ({ ...row, parts: GEAR_CHOICES[row.kind], looks: GEAR_LOOKS[row.kind] }));

// The ready-made look a player has on of one kind, if none of its parts was changed.
export const lookOf = (player, { looks }) => looks.find(({ choices }) => Object.entries(choices).every(([key, value]) => player[key] === value));

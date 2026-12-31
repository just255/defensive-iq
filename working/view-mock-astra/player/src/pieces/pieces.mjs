// Every piece there is: the one list of them. The head and all that is on it is built as one, by wear() in wear.mjs.
import TABLE from './moved-by.json';
import { BODIES, HEAD_SIZES, SCALES } from './body.mjs';
import { neck } from './neck.mjs';
import { chest } from './chest.mjs';
import { abdomen } from './abdomen.mjs';
import { pelvis } from './pelvis.mjs';
import { thigh } from './thigh.mjs';
import { shin } from './shin.mjs';
import { upperArm, forearm } from './arm.mjs';
import { hand } from './hand.mjs';
import { glove } from './glove.mjs';
import { glove_closed } from './glove_closed.mjs';
import { cleat } from './shoe.mjs';
import { protector, protector_belly } from './protector.mjs';
import { mitt } from './mitt.mjs';
import { mitt_block } from './mitt_block.mjs';
import { legguard } from './legguard.mjs';
import { bats } from './bat.mjs';
import { battingGlove, battingGrip } from './batting_glove.mjs';
import { head_long, head_square } from './head.mjs';
import { eyes } from './eyes.mjs';
import { brows } from './brows.mjs';
import { mouths } from './mouth.mjs';
import { noses } from './nose.mjs';
import { hair_short } from './hair_short.mjs';
import { hair_swept } from './hair_swept.mjs';
import { beard_short } from './beard_short.mjs';
import { cap } from './cap.mjs';
import { helmet } from './helmet.mjs';
import { mask } from './mask.mjs';

export const PIECES = [
  neck,
  protector,
  protector_belly,
  glove,
  glove_closed,
  mitt,
  mitt_block,
  chest,
  abdomen,
  pelvis,
  ...['L', 'R'].flatMap(s => [upperArm(s), forearm(s), ...hand(s), thigh(s), shin(s), ...cleat(s), ...legguard(s)]),
  ...hand('R', true),
  ...bats,
  ...['L', 'R'].flatMap(s => [...battingGlove(s)]),
  battingGrip('R'),
  head_square,
  head_long,
  ...noses,
  ...eyes,
  ...brows,
  ...mouths,
  hair_short,
  hair_swept,
  beard_short,
  cap,
  helmet,
  mask,
];

export const sideless = name => name.replace(/\.[LR]$/, '');   // both sides of a piece are one shape, mirrored
export const ofSlot = slot => PIECES.filter(piece => piece.slot === slot);
export function pieceNamed(name) {
  const piece = PIECES.find(piece => piece.name === name);
  if (!piece) throw new Error(`There is no piece ${name}`);
  return piece;
}

// The numbers of a body that a piece is built from: the sliders and the sizes of the head that move it, as moved-by.json has them, and every other
// number. Nothing for a piece that was not measured, such as the head's; it is built again when any number it asks for has changed.
const LENGTHS = Object.keys(BODIES.athlete).filter(name => ![...SCALES, ...HEAD_SIZES].includes(name));
export const numbersOf = ({ name }) => TABLE.moves[sideless(name)] && [...LENGTHS, ...TABLE.moves[sideless(name)]];

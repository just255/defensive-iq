import { head } from './head.mjs';
import { neck } from './neck.mjs';
import { hair_short } from './hair_short.mjs';
import { cap } from './cap.mjs';
import { helmet } from './helmet.mjs';
import { chest } from './chest.mjs';
import { abdomen } from './abdomen.mjs';
import { pelvis } from './pelvis.mjs';
import { thigh } from './thigh.mjs';
import { shin } from './shin.mjs';
import { upperArm, forearm } from './arm.mjs';
import { hand } from './hand.mjs';
import { glove } from './glove.mjs';

import { cleat } from './shoe.mjs';

import { mask } from './mask.mjs';
import { protector, protector_belly } from './protector.mjs';

import { mitt } from './mitt.mjs';

import { legguard } from './legguard.mjs';

export const PIECES = [
  head,
  neck,
  hair_short,
  cap,
  helmet,
  mask,
  protector,
  protector_belly,
  glove,
  mitt,
  chest,
  abdomen,
  pelvis,
  ...['L', 'R'].flatMap(s => [upperArm(s), forearm(s), ...hand(s), thigh(s), shin(s), ...cleat(s), ...legguard(s)]),
];




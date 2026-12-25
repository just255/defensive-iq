// The colors gear comes in: the uniform's own cloth, and the wood stains and leathers that only gear has.
import { option, swatches } from '../choices/cloth.mjs';

export const COLORS = swatches('white cream gray black navy royal green pine maroon red gold');

// `color` is the wood itself, `late` the dark part of its rings, `glow` what a torch leaves of it.
const stain = (value, label, color, late, glow) => ({ value, label, color, late, glow });
export const STAINS = [stain('natural', 'Natural', 0xe0b98a, 0xb07a48, 0xdf8b2c), stain('honey', 'Honey', 0xc98a45, 0x8a4f20, 0xdc8424),
  stain('walnut', 'Walnut', 0x7a5236, 0x412718, 0xb87a45), stain('cherry', 'Cherry', 0x92452f, 0x551f18, 0xcb5a2c), stain('black', 'Black', 0x35302d, 0x151313, 0x8d7f70)];

export const LEATHERS = [option('tan', 'Tan', 0xcf9354), option('saddle', 'Saddle', 0xa8622e), option('brown', 'Brown', 0x6e4529), option('mahogany', 'Mahogany', 0x5b2622),
  ...swatches('black cream navy royal red green gold')];

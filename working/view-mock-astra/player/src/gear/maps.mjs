// The four paint maps: sizes, where the zones lie, and where a logo goes. u runs along the canvas from
// the left, v up from its bottom.
import { clamp } from './paint-tools.mjs';

export const MAPS = {
  bat: { inches: [33.6, 8], canvas: [2048, 512],
    zones: { knob: [0, .036], handle: [.036, .417], ring: [.417, .432], barrel: [.432, 1] } },
  shoe: { inches: [12, 6], canvas: [1024, 512],
    // The edges of the midsole from heel to toe, as [u, v]. Give the model's own when it is there.
    zones: { midsoleTop: [[0, .3], [.1, .29], [.3, .215], [.55, .19], [.8, .205], [.94, .265], [1, .32]],
      midsoleBottom: [[0, .165], [.2, .135], [.5, .1], [.8, .105], [1, .17]] } },
  batting_back: { inches: [4.5, 9], canvas: [512, 1024],
    // Where the knuckle pads begin on a usual hand (give the model's own when it is there) and where the fingers do, and each finger from
    // u to u: index, middle, ring, little. The thumb lies between u 0 and `thumb`.
    zones: { pads: .39, roots: .585, thumb: .132, fingers: [[.14, .355], [.36, .57], [.575, .785], [.79, 1]] } },
  // `upsideDown`: v 1 is at the hand, so while his arm hangs this map's top is below. Its logo is turned to read then.
  batting_strap: { inches: [9, 2.25], canvas: [1024, 256], zones: {}, upsideDown: true },
};

// The middle of the logo's box and its size in inches. On the bat, 5 in from the tip and reading along it. On the strap it fits on the raised
// pad (TAB in batting_cuff.mjs: 1.57 x .83 in, .04 in from the middle).
export const LOGO_PLACES = {
  bat: { at: [1 - 5 / MAPS.bat.inches[0], .5], box: [4, 1.75] },
  shoe: { at: [.42, .47], box: [2.9, 1.55] },
  batting_back: { at: [.5, .35], box: [1.7, 1.5] },
  batting_strap: { at: [.504, .5], box: [1.42, .72] },
};

// The bat's thickness by inches from the knob, for grain and grips that must look right on the round wood.
const BAT_DIAMETERS = [[0, 1.6], [.6, 2], [1, 1.65], [2, 1.2], [3, 1.06], [5, .95], [9, .95], [14, 1.11], [16, 1.24], [18, 1.46],
  [20, 1.72], [21.6, 1.93], [23.6, 2.21], [25.6, 2.36], [29.6, 2.5], [32.6, 2.51], [33.6, 2.3]];
export function batRadius(u) {
  const x = clamp(u) * MAPS.bat.inches[0], i = Math.max(1, BAT_DIAMETERS.findIndex(([at]) => at >= x)), [[a, da], [b, db]] = [BAT_DIAMETERS[i - 1], BAT_DIAMETERS[i]];
  return (da + (db - da) * clamp((x - a) / (b - a))) / 2;
}

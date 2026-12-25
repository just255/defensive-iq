// Wood, cut the way a bat is turned: the tree's rings are read on the bat's own round surface, so the grain runs in long
// lines on two sides, opens into arches on the other two, and closes around the back by itself.
import { around, noise } from '../noise.mjs';
import { batRadius } from '../maps.mjs';
import { BLACK, WHITE, mix, paintTones, smooth } from '../paint-tools.mjs';

// Inches. `heart` is how far the middle of the tree lay from the bat, `rings` how many to an inch, `wander` how much a ring
// strays along the bat, `late` how much of a ring is its dark part.
const MAPLE = { heart: 5, rings: 3.6, wander: 1.25, late: .42, line: .42, fiber: .15, cloud: .16, seed: 11 };
const ASH = { heart: 4.2, rings: 4.6, wander: .8, late: .3, line: .82, fiber: .3, cloud: .06, seed: 31 };

// Slow changes are read at every fourth pixel up a column and joined by straight lines: the eye cannot tell, and it is much
// quicker. A row more than the canvas has lets the last ones be joined too.
const APART = 4;
function slowly(height, read) {
  const values = Float64Array.from({ length: Math.ceil(height / APART) + 2 }, (_, i) => read(i * APART));
  return row => { const i = Math.floor(row / APART), low = values[i]; return low + (values[i + 1] - low) * (row / APART - i); };
}

// `span` limits the work to some columns of the canvas, for a bat whose wood is mostly painted over.
function grain(ctx, { width, height, inch, colors, span: [from, to] = [0, width] }, { heart, rings, wander, late, line, fiber, cloud, seed }) {
  const at = noise(seed), years = new Map(), paint = [[0, mix(colors.base, WHITE, .1)], [.25, colors.base], [1, colors.second]];
  paintTones(ctx, { height, from, to }, paint, column => {
    const u = column / width, x = column / inch[0], radius = batRadius(u), lean = at(x * .05, 7.5) * wander * 1.6;
    const depths = slowly(height, row => {
      const [y, z] = around(row / height, radius);
      return Math.hypot(heart + y + lean + at(x * .11, y * .55, z * .55 + 40) * wander + at(x * .4, y * 1.7, z * 1.7 + 80) * .09, z) * rings;
    });
    const clouds = slowly(height, row => { const [y, z] = around(row / height, radius); return at(x * .22, y * .8, z * .8 + 120) * cloud; });
    return row => {
      const [y, z] = around(row / height, radius), depth = depths(row), ring = Math.floor(depth), into = depth - ring;
      if (!years.has(ring)) years.set(ring, .55 + .45 * at(ring * .73 + .4, 3.3, .5));   // no two years grow alike
      const strength = years.get(ring);
      const dark = smooth(1 - late * 1.6, .95, into) * (1 - smooth(.95, 1, into));
      const threads = at(x * .5, y * 17, z * 17) * .6 + at(x * 1.6, y * 34, z * 34 + 9) * .4;
      return .25 + dark * strength * line + threads * fiber * (.6 + dark) + clouds(row);
    };
  });
}
export const maple = (ctx, options) => grain(ctx, options, MAPLE);
export const ash = (ctx, options) => grain(ctx, options, ASH);

// Wood scorched by a torch and rubbed down: the soft part of each ring chars, the hard part keeps its glow.
export function tempered(ctx, { width, height, inch, colors, span: [from, to] = [0, width] }) {
  const at = noise(37), char = mix(colors.second, BLACK, .86), brown = mix(colors.second, BLACK, .52);
  const paint = [[0, char], [.3, mix(char, brown, .55)], [.52, brown], [.74, mix(brown, colors.third, .72)], [.9, colors.third], [1, mix(colors.third, 0xffe9a8, .4)]];
  paintTones(ctx, { height, from, to }, paint, column => {
    const u = column / width, x = column / inch[0], radius = batRadius(u), handle = 1 - smooth(.3, .58, u);
    const depths = slowly(height, row => {
      const [y, z] = around(row / height, radius);
      const stray = at(x * .085, y * .4, z * .4) * 2.4 + at(x * .22, y * .75, z * .75 + 30) + at(x * .8, y * 2, z * 2 + 60) * .09;
      return Math.hypot(3.4 + y + stray, z) * 1.55;
    });
    const torch = slowly(height, row => { const [y, z] = around(row / height, radius); return at(x * .2, y * .7, z * .7 + 90) * .42; });
    return row => {
      const [y, z] = around(row / height, radius), depth = depths(row), into = depth - Math.floor(depth);
      const glow = .72 * smooth(0, .6, into) * (1 - smooth(.72, 1, into)) + .28 * (.5 - .5 * Math.cos(depth * 2 * Math.PI * 3));
      const threads = at(x * .45, y * 13, z * 13) * .6 + at(x * 1.3, y * 30, z * 30 + 9) * .4;
      return .16 + glow * (.8 - .3 * handle) + threads * (.14 + .2 * glow) + torch(row) - .05 * handle;
    };
  });
}

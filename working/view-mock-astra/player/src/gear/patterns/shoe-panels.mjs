// Designs cut for the side of a shoe, heel at the left and toe at the right. Places are [u, v].
import { seeded } from '../noise.mjs';
import { BLACK, WHITE, css, ground, mix, polygon } from '../paint-tools.mjs';

const placed = ({ width, height }, points) => points.map(([u, v]) => [u * width, (1 - v) * height]);

// The back of the shoe in one bold piece, its front edge broken at an angle, with a sliver of the third color behind it.
const HEEL = [[0, 0], [.33, 0], [.29, .235], [.17, .32], [.135, .52], [.235, .78], [.25, 1], [0, 1]];
export function heelBlock(ctx, options) {
  ground(ctx, options);
  polygon(ctx, placed(options, HEEL.map(([u, v]) => [u && u + .017, v])), options.colors.third);
  polygon(ctx, placed(options, HEEL), options.colors.second);
}

// A guard along the bottom that climbs to the laces in one kinked blade: broad, straight-edged, and joined to the midsole,
// so it reads as a panel of the shoe and as nobody's stripe.
const SWEEP = [[.2, 0], [.225, .26], [.5, .315], [.6, .5], [.585, 1], [.76, 1], [.705, .46], [.775, .345], [1, .345], [1, 0]];
const SWEEP_LIGHT = [[.6, .5], [.585, 1], [.76, 1], [.705, .46]], SWEEP_EDGE = [[.225, .26], [.5, .315], [.6, .5], [.585, 1], [.567, 1], [.582, .507], [.489, .337], [.215, .282]];
export function sweep(ctx, options) {
  const { colors } = options;
  ground(ctx, options);
  polygon(ctx, placed(options, SWEEP), colors.second);
  polygon(ctx, placed(options, SWEEP_LIGHT), mix(colors.second, WHITE, .1));
  polygon(ctx, placed(options, SWEEP_EDGE), colors.third);
}

// Large cut facets, thick at the heel and thinning out toward the toe.
const FACET = 1.15;   // inches
export function shards(ctx, options) {
  const { width, height, inch, colors } = options, chance = seeded(109), columns = Math.ceil(width / inch[0] / FACET) + 2, rows = Math.ceil(height / inch[1] / FACET) + 2;
  const corner = Array.from({ length: rows + 1 }, () => Array.from({ length: columns + 1 }, () => [chance() * .8 - .4, chance() * .8 - .4]));
  const at = (x, y) => [(x - 1 + corner[y][x][0]) * FACET * inch[0], (y - 1 + corner[y][x][1]) * FACET * inch[1]];
  ground(ctx, options);
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
    const four = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)], cut = chance() < .5 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
    for (const three of cut) {
      const points = three.map(i => four[i]), u = points.reduce((sum, p) => sum + p[0], 0) / 3 / width, pick = chance() + (u - .3) * 1.5, light = chance() * .22 - .11;
      const color = pick < .14 ? colors.third : pick < .62 ? colors.second : colors.base;
      // A stroke in the same color closes the hairline between two facets.
      const shade = mix(color, light < 0 ? BLACK : WHITE, Math.abs(light));
      polygon(ctx, points, shade);
      ctx.strokeStyle = css(shade);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

// The midsole's own shape on the canvas, for its color and for the specks.
export function midsole(ctx, { width, height, zones }, color) {
  polygon(ctx, placed({ width, height }, [...zones.midsoleTop, ...zones.midsoleBottom.toReversed()]), color);
}

// Chips of the other two colors set in a midsole of the second.
const CHIPS = 330;
export function speckled(ctx, options) {
  const { width, height, inch, colors, zones } = options, chance = seeded(127), heights = [...zones.midsoleTop, ...zones.midsoleBottom].map(([, v]) => v);
  const low = Math.min(...heights), high = Math.max(...heights);
  ground(ctx, options);
  ctx.save();
  midsole(ctx, options, colors.second);
  ctx.clip();
  for (let i = 0; i < CHIPS; i++) {
    const x = chance() * width, y = (1 - low - chance() * (high - low)) * height, size = (.018 + .05 * chance() ** 2) * inch[0], turn = chance() * 6.28;
    const chip = Array.from({ length: 5 }, (_, k) => { const a = turn + k * 1.257, r = size * (.6 + chance() * .8); return [x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r]; });
    polygon(ctx, chip, i % 3 ? colors.base : colors.third);
  }
  ctx.restore();
}

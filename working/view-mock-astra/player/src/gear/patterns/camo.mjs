// Digital camo: blocks on a grid, in patches two sizes deep. Whole blocks go around the bat, so the first row meets the last.
import { around, noise } from '../noise.mjs';
import { css, ground } from '../paint-tools.mjs';

// `block` is one block in inches; `cover(u)` from 0 to 1 is how thick the patches lie along the canvas; `spots` turns on a
// third color, and `size` makes the patches larger or smaller.
export function camo(ctx, options) {
  const { width, height, inch, colors, block, cover = () => .5, spots = true, size = 1 } = options, at = noise(67);
  const rows = Math.round(height / inch[1] / block[1]), columns = Math.ceil(width / inch[0] / block[0]), radius = rows * block[1] / 2 / Math.PI;
  ground(ctx, options);
  const patch = (x, y, z, far) => at(x * .42 / size, y * .62 / size, z * .62 / size + far) + .55 * at(x * 1.15 / size, y * 1.7 / size, z * 1.7 / size + far);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const x = (column + .5) * block[0], [y, z] = around((row + .5) / rows, radius), limit = .5 - cover(column / columns);
    const color = patch(x, y, z, 0) > limit + .06 ? colors.second : spots && patch(x, y, z, 60) > limit + .24 ? colors.third : undefined;
    if (color === undefined) continue;
    const [left, right] = [column, column + 1].map(k => Math.round(k * block[0] * inch[0])), [top, bottom] = [row, row + 1].map(k => Math.round(k * height / rows));
    ctx.fillStyle = css(color);
    ctx.fillRect(left, top, right - left, bottom - top);
  }
}

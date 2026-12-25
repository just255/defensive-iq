// The height lines of a map, every fourth one heavier, over the ground color.
import { crossings } from '../contours.mjs';
import { around, noise } from '../noise.mjs';
import { css, ground } from '../paint-tools.mjs';

const CELL = .06, STEP = .085, LINE = .022, HEAVY = .04, REACH = 11;   // inches, but for the step in height and the number of steps
export function topo(ctx, options) {
  const { width, height, inch, colors, size = 1 } = options, at = noise(97);
  const rows = Math.round(height / inch[1] / CELL), columns = Math.ceil(width / inch[0] / CELL) + 1, radius = rows * CELL / 2 / Math.PI;
  const field = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: columns }, (_, column) => {
    const x = column * CELL / size, [y, z] = around(row / rows, radius / size);
    return at(x * .33, y * .33, z * .33 + 5) + .28 * at(x * .85, y * .85, z * .85 + 25);
  }));
  ground(ctx, options);
  ctx.lineCap = 'round';
  for (let i = -REACH; i <= REACH; i++) {
    const heavy = i % 4 === 0;
    ctx.strokeStyle = css(heavy ? colors.third : colors.second);
    ctx.lineWidth = (heavy ? HEAVY : LINE) * inch[0];
    ctx.beginPath();
    for (const [[x0, y0], [x1, y1]] of crossings((x, y) => field[y][x], columns, rows + 1, i * STEP + .003)) {
      ctx.moveTo(x0 * CELL * inch[0], y0 * height / rows);
      ctx.lineTo(x1 * CELL * inch[0], y1 * height / rows);
    }
    ctx.stroke();
  }
}

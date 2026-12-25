// Designs cut for the back of a batting glove, fingers up, and for its strap. Places are [u, v].
import { BLACK, WHITE, css, ground, mix, polygon } from '../paint-tools.mjs';

const at = ({ width, height }, [u, v]) => [u * width, (1 - v) * height];
function line(ctx, options, points, color, inches) {
  ctx.strokeStyle = css(color);
  ctx.lineWidth = inches * options.inch[0];
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';
  ctx.beginPath();
  for (const p of points) ctx.lineTo(...at(options, p));
  ctx.stroke();
}

// Two broad arrows toward the wrist, with a fine line of the third color under each. They lie whole between the cuff and the knuckle pads, and
// inside the edges of the back: all heights are shares of the height at which the pads begin.
const ARROWS = [.82, .60], ARM = [.27, .15], THICK = .125, MIDDLE = .5, UNDER = .028;
export function chevrons(ctx, options) {
  const { colors, zones: { pads } } = options, wing = (top, side, share = 1) => [MIDDLE + side * ARM[0] * share, (top + ARM[1] * share) * pads], tip = top => [MIDDLE, top * pads];
  ground(ctx, options);
  for (const top of ARROWS) {
    const low = top - THICK;
    polygon(ctx, [wing(top, -1), tip(top), wing(top, 1), wing(low, 1, .9), tip(low), wing(low, -1, .9)].map(p => at(options, p)), colors.second);
    line(ctx, options, [wing(low - UNDER, -1, .86), tip(low - UNDER), wing(low - UNDER, 1, .86)], colors.third, .06);
  }
}

// Cells across the back of the hand, a few of them filled. The top row ends just under the knuckle pads, so no pad cuts a cell.
const CELL = .46, ROWS = 5, CLEAR = .06, FIRST = .26;   // in inches: a cell's radius, its room under the pads, and where the first column is
const FILLED = ['0 1', '1 3', '2 2', '3 1'];            // by row from the top, and column
export function honeycomb(ctx, options) {
  const { height, inch, colors, zones: { pads } } = options, wide = CELL * Math.sqrt(3), top = pads * height / inch[1] - CELL - CLEAR, cells = [];
  ground(ctx, options);
  for (let row = 0; row < ROWS; row++) for (let column = 0; column < 6; column++)
    cells.push({ at: [(column + (row % 2) / 2) * wide + FIRST, top - row * CELL * 1.5], filled: FILLED.includes(`${row} ${column}`) });
  const hexagon = ([x, y], size) => Array.from({ length: 6 }, (_, k) => { const a = (k + .5) * Math.PI / 3; return [(x + Math.cos(a) * size) * inch[0], height - (y + Math.sin(a) * size) * inch[1]]; });
  for (const { at, filled } of cells) polygon(ctx, hexagon(at, CELL * .8), filled ? colors.third : mix(colors.base, WHITE, .05));
  ctx.strokeStyle = css(colors.second);
  ctx.lineWidth = .045 * inch[0];
  ctx.lineJoin = 'round';
  for (const { at } of cells) { polygon(ctx, hexagon(at, CELL)); ctx.stroke(); }
}

// Piping from the outer two knuckles down to the wrist. The pads over the knuckles are the glove's own.
export function pipedBack(ctx, options) {
  const { colors } = options;
  ground(ctx, options);
  line(ctx, options, [[.145, .3725], [.19, .345], [.31, .27], [.32, 0]], colors.third, .07);
  line(ctx, options, [[1, .325], [.94, .3], [.82, .22], [.8, 0]], colors.third, .07);
}

// The fingers in the second color with tips left in the first, cut on a slant. The thumb is all in the second.
const TIP = .115, SLANT = .03, LENGTHS = [.9, 1, .945, .8];   // how high each finger reaches
export function twoTone(ctx, options) {
  const { colors, zones: { fingers, roots, thumb } } = options;
  ground(ctx, options);
  polygon(ctx, [[0, 1], [0, 0], [thumb, 0], [thumb, roots - .02], [.36, roots - .02], [.57, roots + .01], [.79, roots - .02], [1, roots - .07], [1, 1]].map(p => at(options, p)), colors.second);
  fingers.forEach(([left, right], i) => {
    const from = LENGTHS[i] - TIP;
    polygon(ctx, [[left, from + SLANT], [right, from], [right, 1], [left, 1]].map(p => at(options, p)), colors.base);
    line(ctx, options, [[left, from + SLANT], [right, from]], colors.third, .05);
  });
}

// Piping along both edges of the strap and around the end of its closing tab.
const PIPE = .1, INSET = .13, TAB = .235;   // inches, but for the tab's place around the strap
export function piping(ctx, options) {
  const { width, height, inch, colors } = options, low = INSET / (height / inch[1]);
  ground(ctx, options);
  const lines = [[[0, low], [1, low]], [[0, 1 - low], [1, 1 - low]], [[TAB + .02, low], [TAB, low + .16], [TAB, 1 - low - .16], [TAB + .02, 1 - low]]];
  // A darker line beside the piping sets it into the strap.
  for (const points of lines) line(ctx, options, points, mix(colors.base, BLACK, .35), PIPE * 1.7);
  for (const points of lines) line(ctx, options, points, colors.second, PIPE);
}

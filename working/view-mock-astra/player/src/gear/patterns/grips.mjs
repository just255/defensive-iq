// What the hands hold. All are drawn inside `span`, the handle's first and last pixel.
import { BLACK, WHITE, css, ground, mix, paintTones, smooth } from '../paint-tools.mjs';

// The light on wrapped or cut material: the color itself, darker in a groove, lighter on an edge.
const relief = color => [[0, mix(color, BLACK, .55)], [.5, color], [1, mix(color, WHITE, .28)]];
const part = v => v - Math.floor(v);

// Tape wound from the knob up, each turn lying over the last. One turn per `TURN` inches brings the line back to itself.
const TURN = 1.15;
export function tape(ctx, { width, height, inch, colors, span: [from, to] = [0, width] }) {
  paintTones(ctx, { height, from, to }, relief(colors.base), column => row => {
    const across = part((column - from) / inch[0] / TURN + row / height);
    const lap = 1 - smooth(0, .055, across), edge = smooth(.86, .94, across) * (1 - smooth(.965, 1, across)), roll = .1 * Math.sin(across * Math.PI);
    return .44 + roll - lap * .4 + edge * .3 - smooth(.985, 1, across) * .3;
  });
}

// Grooves both ways around the handle, cut into a pattern of small raised diamonds.
const DIAMOND = .62, AROUND = 4;
export function crosshatch(ctx, { width, height, inch, colors, span: [from, to] = [0, width] }) {
  paintTones(ctx, { height, from, to }, relief(colors.base), column => row => {
    const x = (column - from) / inch[0] / DIAMOND, y = row / height * AROUND, a = part(x + y), b = part(x - y);
    const groove = Math.min(a, 1 - a, b, 1 - b), lit = a < .5 && b > .5 ? .05 : a > .5 && b < .5 ? -.07 : 0;
    return .5 + lit - .42 * (1 - smooth(.02, .085, groove)) + .2 * smooth(.07, .1, groove) * (1 - smooth(.1, .16, groove));
  });
}

// The handle dipped in paint, knob first, with a thin line where the second dip stopped short.
const DIP = .72, LINE = .11, GAP = .16;
export function dipped(ctx, options) {
  const { width, height, inch, colors, span: [from, to] = [0, width] } = options, end = from + (to - from) * DIP;
  ctx.fillStyle = css(colors.base);
  ctx.fillRect(from, 0, end - from, height);
  ctx.fillStyle = css(colors.second);
  ctx.fillRect(end + GAP * inch[0], 0, LINE * inch[0], height);
}

export function plain(ctx, options) { ground(ctx, options); }

// Two designs laid around the barrel, both clear of the logo near the tip.
import { css, ground, polygon } from '../paint-tools.mjs';

// Four diamonds around, so they read as diamonds from every side, with thin lines crossing over them. Inches from the knob.
const ARGYLE = { start: 15.9, long: 3.5, count: 3, around: 4, line: .055 };
export function argyle(ctx, options) {
  const { height, inch, colors } = options, { start, long, count, around, line } = ARGYLE, step = long * inch[0], left = start * inch[0], high = height / around, end = left + count * step;
  const middles = Array.from({ length: around + 1 }, (_, i) => i * high);   // the first and the last are one diamond, over the seam
  const along = (x, y, side, rise) => [-1, 0, 1].map(share => [x + share * step / 2, y - side * rise(share) * high / 2]);
  ground(ctx, options);
  for (let i = 0; i < count; i++) for (const y of middles) {
    const edge = side => along(left + (i + .5) * step, y, side, share => 1 - Math.abs(share));
    polygon(ctx, [...edge(1), ...edge(-1).reverse()], colors.second);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(left - step * .3, 0, end - left + step * .6, height);
  ctx.clip();
  ctx.strokeStyle = css(colors.third);
  ctx.lineWidth = line * inch[0];
  ctx.beginPath();
  for (let i = -1; i <= count; i++) for (const y of middles) for (const side of [-1, 1]) {
    along(left + (i + .5) * step, y, side, share => share).forEach(([a, b], k) => k ? ctx.lineTo(a, b) : ctx.moveTo(a, b));
  }
  ctx.stroke();
  ctx.restore();
}

// Rings around the barrel, [inches from the knob, width, color], thinning toward the tip.
const RINGS = [[16, 1.5, 'second'], [17.75, .22, 'third'], [18.25, 1.05, 'second'], [19.55, .16, 'third'], [19.95, .6, 'second'], [20.8, .12, 'third'], [21.15, .28, 'second']];
export function rings(ctx, options) {
  const { height, inch, colors } = options;
  ground(ctx, options);
  for (const [at, wide, name] of RINGS) {
    ctx.fillStyle = css(colors[name]);
    ctx.fillRect(at * inch[0], 0, wide * inch[0], height);
  }
}

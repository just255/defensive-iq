// Paint flung at the piece: each throw is a torn body with a trail of drops, all leaning one way, the drops smaller and
// rarer the farther they flew.
import { seeded } from '../noise.mjs';
import { css, ground } from '../paint-tools.mjs';

// Every drop is drawn again above and below, so one that crosses the edge of the canvas comes back on the other side.
function drop(ctx, height, x, y, long, wide, lean, chance) {
  const bumps = 9, edge = Array.from({ length: bumps }, () => .72 + chance() * .5), reach = Math.max(long, wide) * 1.3;
  for (const shift of [-height, 0, height]) {
    if (y + shift + reach < 0 || y + shift - reach > height) continue;
    const at = i => { const turn = i / bumps * 2 * Math.PI, r = edge[(i + bumps) % bumps], a = Math.cos(turn) * long * r, b = Math.sin(turn) * wide * r;
      return [x + a * Math.cos(lean) - b * Math.sin(lean), y + shift + a * Math.sin(lean) + b * Math.cos(lean)]; };
    const half = i => { const [a, b] = [at(i), at(i + 1)]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
    ctx.beginPath();
    ctx.moveTo(...half(bumps - 1));
    for (let i = 0; i < bumps; i++) ctx.quadraticCurveTo(...at(i), ...half(i));
    ctx.fill();
  }
}

// `throws` are [u, v, size in inches, 'second' or 'third'], `lean` their direction in degrees up from level.
export function splatter(ctx, options) {
  const { width, height, inch, colors, throws, lean } = options, way = -lean * Math.PI / 180, chance = seeded(83);
  const around = () => (chance() + chance() + chance()) * 2 / 3 - 1;   // near 0 more often than near -1 or 1
  ground(ctx, options);
  for (const [u, v, inches, name] of throws) {
    const size = inches * inch[0], put = (along, across, long, wide) => drop(ctx, height,
      u * width + along * Math.cos(way) - across * Math.sin(way), (1 - v) * height + along * Math.sin(way) + across * Math.cos(way), long, wide, way + around() * .5, chance);
    ctx.fillStyle = css(colors[name]);
    for (let i = 0; i < 15; i++) { const r = (.045 + .12 * chance() ** 1.6) * size; put(around() * size * .95, around() * size * .3, r * (1.1 + chance() * 1.1), r * .8); }
    for (let i = 0; i < 70; i++) {
      const far = around() * 1.8, r = size * (.01 + .065 * chance() ** 3) * (1.25 - Math.abs(far) * .5);
      put(far * size, around() * size * (.38 + .25 * Math.abs(far)), r * (1 + chance() * .9), r);
    }
  }
}

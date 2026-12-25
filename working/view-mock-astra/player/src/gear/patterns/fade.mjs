// One color running into the next, slow at both ends as sprayed paint is. `from` and `to` are [u, v] places on the canvas.
import { css, ground, smooth } from '../paint-tools.mjs';

const STEPS = 16;
export function fade(ctx, options) {
  const { width, height, colors, from, to } = options, blend = ctx.createLinearGradient(from[0] * width, (1 - from[1]) * height, to[0] * width, (1 - to[1]) * height);
  ground(ctx, options);
  for (let i = 0; i <= STEPS; i++) blend.addColorStop(i / STEPS, css(colors.second, smooth(0, 1, i / STEPS)));
  ctx.fillStyle = blend;
  ctx.fillRect(0, 0, width, height);
}

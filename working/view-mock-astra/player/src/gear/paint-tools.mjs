// Small things every pattern uses: colors as numbers, the ground coat, and a picture made of one tone per pixel.
const parts = color => [color >> 16 & 255, color >> 8 & 255, color & 255];
export const css = (color, alpha = 1) => alpha === 1 ? '#' + color.toString(16).padStart(6, '0') : `rgba(${parts(color)}, ${alpha})`;
export const mix = (from, to, share) => {
  const a = parts(from), b = parts(to);
  return a.reduce((sum, v, i) => sum * 256 + Math.round(v + (b[i] - v) * share), 0);
};
export const clamp = (v, low = 0, high = 1) => v < low ? low : v > high ? high : v;
export const smooth = (from, to, v) => { const t = clamp((v - from) / (to - from)); return t * t * (3 - 2 * t); };
export const BLACK = 0x000000, WHITE = 0xffffff;

// The coat under a pattern. `bare` leaves what is already there, for paint over wood.
export function ground(ctx, { width, height, colors, bare }) {
  if (bare) return;
  ctx.fillStyle = css(colors.base);
  ctx.fillRect(0, 0, width, height);
}

export function polygon(ctx, points, color) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  if (color === undefined) return;
  ctx.fillStyle = css(color);
  ctx.fill();
}

// Fills the columns `from` to `to` with a tone from 0 to 1 at each pixel, colored by `stops`: [tone, color], in order.
const TONES = 1024;
export function paintTones(ctx, { height, from, to }, stops, toneAt) {
  const table = new Uint32Array(TONES + 1), left = Math.floor(from), columns = Math.ceil(to) - left;
  for (let i = 0; i <= TONES; i++) {
    const t = i / TONES, k = Math.max(1, stops.findIndex(([at]) => at >= t)), [low, a] = stops[k - 1], [high, b] = stops[k];
    const [red, green, blue] = parts(mix(a, b, clamp((t - low) / (high - low))));
    table[i] = 0xff000000 | blue << 16 | green << 8 | red;
  }
  const image = ctx.createImageData(columns, height), pixels = new Uint32Array(image.data.buffer);
  for (let x = 0; x < columns; x++) {
    const tone = toneAt(left + x + .5);   // work that is the same all the way up a column is done once
    for (let y = 0; y < height; y++) pixels[y * columns + x] = table[Math.round(clamp(tone(y + .5)) * TONES)];
  }
  ctx.putImageData(image, left, 0);
}

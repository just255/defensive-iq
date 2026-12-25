// Draws one of the invented marks in a color, inside a box about a middle point.
import { LOGOS } from './logo-paths.mjs';
import { css } from './paint-tools.mjs';

// `outline` is a color, or nothing for none; `edge` is its thickness as a share of the mark's shorter side. `mirror` flips
// the mark where it stands, for a surface that shows the canvas from behind, and `upsideDown` turns it half around.
export function drawLogo(ctx, value, { x, y, width, height, color, outline, edge = .045, mirror = false, upsideDown = false }) {
  const logo = LOGOS.find(one => one.value === value);
  if (!logo) throw new Error('No logo is called ' + value);
  const room = outline === undefined ? 0 : edge * 2 * Math.min(logo.width, logo.height);
  const scale = Math.min(width / (logo.width + room), height / (logo.height + room)), path = new Path2D(logo.path);
  ctx.save();
  ctx.translate(x, y);
  if (upsideDown) ctx.rotate(Math.PI);
  ctx.scale(mirror ? -scale : scale, scale);
  ctx.translate(-logo.width / 2, -logo.height / 2);
  if (room) {
    ctx.strokeStyle = css(outline);
    ctx.lineWidth = room;
    ctx.lineJoin = 'round';
    ctx.stroke(path);
  }
  ctx.fillStyle = css(color);
  ctx.fill(path, 'evenodd');
  ctx.restore();
}

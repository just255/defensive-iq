// Puts a design together: paint(map, choice, makeCanvas) gives one canvas for one paint map, with the ground, the pattern and
// the logo on it. makeCanvas(width, height) gives an empty canvas, of the page or off it.
import { chosen } from './gear-choices.mjs';
import { drawLogo } from './logos.mjs';
import { LOGO_PLACES, MAPS } from './maps.mjs';
import { css } from './paint-tools.mjs';
import { patternOf } from './patterns.mjs';
import { midsole } from './patterns/shoe-panels.mjs';

const color = (choice, key) => chosen(choice, key).color;
const colorsOf = (choice, start, base = color(choice, start + 'Base')) => ({ base, second: color(choice, start + 'Second'), third: color(choice, start + 'Third') });

function draw(sheet, place, value, options) {
  const { draw: pattern, ...settings } = patternOf(place, value);
  pattern(sheet.ctx, { ...sheet.size, ...settings, ...options });
}

// Wood is slow to paint, so each zone of a bat in one wood is painted once for whoever hands in `woods`, a Map to keep them in.
function layWood(sheet, value, stain, colors, [from, to], woods) {
  const name = [value, stain, from, to, sheet.size.width].join();
  if (!woods.has(name)) {
    const layer = sheet.another(), kept = sheet.another(to - from);
    draw(layer, 'bat_barrel', value, { colors, span: [from, to] });
    kept.ctx.drawImage(layer.canvas, -from, 0);
    woods.set(name, kept.canvas);
  }
  sheet.ctx.drawImage(woods.get(name), from, 0);
}

function paintBat(sheet, choice, woods) {
  const { size: { width, height, zones }, ctx } = sheet, barrel = patternOf('bat_barrel', choice.batBarrel);
  const { color: base, late: second, glow: third } = chosen(choice, 'batStain'), wood = { base, second, third };
  // Zone edges fall on whole pixels, so no edge is blurred.
  const columns = ([from, to]) => [Math.round(from * width), Math.round(to * width)];
  const only = (zone, work) => { const [from, to] = columns(zone); ctx.save(); ctx.beginPath(); ctx.rect(from, 0, to - from, height); ctx.clip(); work([from, to]); ctx.restore(); };
  const coat = (zone, paint) => only(zone, () => { ctx.fillStyle = css(paint); ctx.fillRect(0, 0, width, height); });
  // The bat is one piece of wood first, drawn only where paint and tape will leave it bare.
  const bare = !barrel.wood && choice.batBase === 'wood', body = [zones.ring[0], zones.barrel[1]];
  const seen = [[zones.knob, choice.batKnob === 'wood'], [zones.handle, ['wood', 'dipped'].includes(choice.batHandle)], [body, barrel.wood || bare]];
  for (const [zone, shows] of seen) if (shows) layWood(sheet, barrel.wood ? barrel.value : 'maple', choice.batStain, wood, columns(zone), woods);
  if (!barrel.wood) {
    const layer = sheet.another();
    draw(layer, 'bat_barrel', barrel.value, { colors: colorsOf(choice, 'bat', bare ? base : color(choice, 'batBase')), bare });
    only(body, () => ctx.drawImage(layer.canvas, 0, 0));
  }
  if (choice.batHandle !== 'wood') {
    const span = columns(zones.handle), layer = sheet.another();
    draw(layer, 'bat_handle', choice.batHandle, { span, colors: { base: color(choice, 'batGrip'), second: color(choice, 'batThird') } });
    only(zones.handle, () => ctx.drawImage(layer.canvas, 0, 0));
  }
  if (choice.batKnob !== 'wood') coat(zones.knob, color(choice, 'batKnob'));
  if (choice.batRing !== 'none') coat(zones.ring, color(choice, 'batRing'));
}

function paintShoe(sheet, choice) {
  const { ctx, size } = sheet, { width, height, zones } = size, pattern = patternOf('shoe', choice.shoePattern);
  draw(sheet, 'shoe', pattern.value, { colors: colorsOf(choice, 'shoe') });
  if (!pattern.ownMidsole) midsole(ctx, size, color(choice, 'shoeMidsole'));
  ctx.beginPath();
  for (const [u, v] of [[0, 0], ...zones.midsoleBottom, [1, 0]]) ctx.lineTo(u * width, (1 - v) * height);
  ctx.fillStyle = css(color(choice, 'shoeSole'));
  ctx.fill();
}

// What each map is painted with, the first part of the keys that name its logo, and its `place` where the logo can stand on one of two maps.
const PAINTERS = {
  bat: { paint: paintBat, logo: 'bat' },
  shoe: { paint: paintShoe, logo: 'shoe' },
  batting_back: { paint: (sheet, choice) => draw(sheet, 'batting_back', choice.battingBack, { colors: colorsOf(choice, 'batting') }), logo: 'batting', place: 'back' },
  batting_strap: { paint: (sheet, choice) => draw(sheet, 'batting_strap', choice.battingStrap, { colors: { base: color(choice, 'battingStrapColor'), second: color(choice, 'battingTrim') } }), logo: 'batting', place: 'strap' },
};

// `mirror` turns only the logo around, where it stands: heel and toe, knob and tip stay where the map has them. `width` makes
// a smaller canvas of the same shape. `zones` replaces some of the map's zones with the model's own; `woods`
// is for a page that paints again and again: see layWood().
export function paint(map, choice, makeCanvas, { mirror = false, width = MAPS[map].canvas[0], zones, woods = new Map() } = {}) {
  const { inches, canvas: [wide, tall], zones: usual, upsideDown } = MAPS[map], height = Math.round(width * tall / wide), { paint: work, logo, place } = PAINTERS[map];
  const size = { width, height, inch: [width / inches[0], height / inches[1]], zones: { ...usual, ...zones } };
  const another = (across = width) => { const canvas = makeCanvas(across, height); return { canvas, ctx: canvas.getContext('2d'), size, another }; };
  const sheet = another();
  work(sheet, choice, woods);
  if (logo && choice[logo + 'Logo'] !== 'none' && (!place || choice[logo + 'LogoPlace'] === place)) {
    const { at: [u, v], box } = LOGO_PLACES[map];
    drawLogo(sheet.ctx, chosen(choice, logo + 'Logo').value, { x: u * width, y: (1 - v) * height, width: box[0] * size.inch[0], height: box[1] * size.inch[1],
      color: color(choice, logo + 'LogoColor'), outline: color(choice, logo + 'LogoOutline'), mirror, upsideDown });
  }
  return sheet.canvas;
}

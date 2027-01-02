// node ball-art.mjs regenerates the ball inside each marked part of the artwork.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BallSeam } from './page/blocks/ball-seam.js';

export function ballArt(cx, cy, r, { small = false, id }) {
  const { base, patches, runs, legs, style, rimRadius, rimOpacity } = BallSeam.drawing(small);
  const { colors } = BallSeam;
  const f = v => +v.toFixed(r > 50 ? 1 : 2);
  const point = ([x, y]) => `${f(cx + x * r)} ${f(cy - y * r)}`;
  const path = points => 'M' + points.map(point).join('L');
  const circle = `<circle cx="${cx}" cy="${cy}" r="${r}"`;
  return [
    `<clipPath id="${id}-round">${circle}/></clipPath><g clip-path="url(#${id}-round)">${circle} fill="${base}"/>`,
    ...patches.map(({ points, color }) => `<path d="${path(points)}Z" fill="${color}"/>`),
    '<g fill="none" stroke-linecap="round" stroke-linejoin="round">',
    `<path d="${runs.map(path).join('')}" stroke="${colors.seam}" stroke-width="${f(style.line * r)}"/>`,
    `<path d="${legs.map(path).join('')}" stroke="${colors.thread}" stroke-width="${f(style.thick * r)}"/></g>`,
    `<circle cx="${cx}" cy="${cy}" r="${f(r * rimRadius)}" fill="none" stroke="${colors.rim}" stroke-opacity="${String(rimOpacity).slice(1)}" stroke-width="${f(r * style.rim)}"/></g>`
  ].join('');
}

// Return the same replacements for a read-only check and for a write. Leave the signs' transforms and shadows in place.
export function ballFiles(folder) {
  const signs = ['swing', 'count', 'derby', 'full', 'practice'];
  const files = [
    ['page/art/logo.svg', ['logo'], 250, 189.5, 14.6],
    ['icons/icon.svg', ['icon'], 256, 250, 103],
    ['page/page.html', signs, 0, 0, 10.9]
  ];
  return files.map(([file, names, x, y, r]) => {
    const source = readFileSync(join(folder, file), 'utf8');
    let output = source;
    for (const name of names) {
      const start = `<!-- ball: ${name} -->`, end = '<!-- /ball -->';
      const at = output.indexOf(start), stop = output.indexOf(end, at);
      if (at < 0 || at !== output.lastIndexOf(start) || stop < 0) throw Error(`Missing or repeated ${start} in ${file}`);
      const art = ballArt(x, y, r, { small: name !== 'icon', id: name + '-ball' });
      output = output.slice(0, at + start.length) + art + output.slice(stop);
    }
    return { file, source, output };
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const { file, source, output } of ballFiles(import.meta.dirname)) {
    if (source !== output) writeFileSync(join(import.meta.dirname, file), output);
    console.log(file, source === output ? 'unchanged' : 'updated');
  }
}

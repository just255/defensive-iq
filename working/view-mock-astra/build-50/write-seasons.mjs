import { readFileSync, writeFileSync } from 'node:fs';
// Writes the simulated seasons into build-50/staff.js and index.html, between SEASONS' braces.
export function writeSeasons(cards) {
  const rows = Object.entries(cards).map(([id, c]) => `\t\t${id}: { ip: ${c.ip}, era: "${c.era}", h: ${c.h}, hr: ${c.hr}, r: ${c.r}, bb: ${c.bb}, so: ${c.so}, avg: "${c.avg}" },`).join('\n');
  for (const file of ['build-50/staff.js', 'index.html']) {
    const text = readFileSync(file, 'utf8'), out = text.replace(/(\tconst SEASONS = \{\n)[^}]*(?:\{[^}]*\},\n)*(\t\};)/, (_, a, b) => `${a}${rows}\n${b}`);
    writeFileSync(file, out); console.log(file, out === text ? 'unchanged' : 'seasons written');
  }
}

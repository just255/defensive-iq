// B1 step 4 check: ParkGeom's new out_normal/foul_crossing in index.html equal TL_PARK's old ones in index-v8.html
// with the sheet's renames (foul_wall -> wall, park.out_normal(k) -> ParkGeom.out_normal(wall, k), the signatures
// gaining `wall`) and one tab less. Exit 1 on a difference.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const OLD_START = ["\t\t\t// Foul-wall edge k's normal out of the field (park.gd:274-276).",
  '\t\t\t// The foul-wall edge step a->b crosses OUTWARD, {edge, t}, or null (park.gd:319-340).'];

// The member starting at the one line `start`, through its closing line `<indent>},`.
function member(lines, start, label) {
  const at = lines.flatMap((l, i) => (l === start ? [i] : []));
  if (at.length !== 1) throw Error(label + ': start found ' + at.length + ' times: ' + start);
  const indent = start.match(/^\t*/)[0];
  const end = lines.indexOf(indent + '},', at[0]);
  return lines.slice(at[0], end + 1);
}

const v8 = readFileSync(root + 'index-v8.html', 'utf8').split('\n');
const page = readFileSync(root + 'index.html', 'utf8').split('\n');
let bad = 0;
for (const start of OLD_START) {
  const want = member(v8, start, 'v8').map((l) => l.slice(1)
    .replace('out_normal(k) {', 'out_normal(wall, k) {')
    .replace('foul_crossing(a, b) {', 'foul_crossing(wall, a, b) {')
    .replace('park.out_normal(k)', 'ParkGeom.out_normal(wall, k)')
    .replaceAll('foul_wall', 'wall'));
  const got = member(page, start.slice(1), 'page');
  const same = want.join('\n') === got.join('\n');
  console.log((same ? 'EQUAL ' : 'DIFFER ') + got.length + ' lines vs ' + want.length + ': ' + start.trim());
  if (!same) {
    bad++;
    const i = got.findIndex((l, j) => l !== want[j]);
    console.log('  first diff line ' + i + ':\n  got  ' + got[i] + '\n  want ' + want[i]);
  }
}
process.exit(bad ? 1 : 0);

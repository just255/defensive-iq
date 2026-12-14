// B1 check C4: the Count's park puts its one foul-wall edge (the backstop) backstopFt behind the plate's back point for
// each of the page's LEVELS rows, and park_of throws without backstopFt. Exit 1 on any failure.
import { loadTL, pageLevels } from '../tl-blocks.mjs';

const TL = loadTL(['tl-physics', 'tl-play']);
const rows = Object.values(pageLevels());
let bad = 0;
console.log('rows read: ' + rows.length);
if (rows.length !== 4) {
  bad++;
}
for (const row of rows) {
  const park = TL.PlayCount.park_of({ ...row, fenceH: 3 });
  const want = row.backstopFt / TL.Units.M_TO_FT;
  const got = park.FOUL_WALL[0].y;
  const ok = Math.abs(got - want) <= 1e-12;
  if (!ok) {
    bad++;
  }
  console.log((ok ? '[PASS] ' : '[FAIL] ') + row.label + ': backstopFt ' + row.backstopFt + ', D ' + got.toFixed(6)
    + ' m (want ' + want.toFixed(6) + ', diff ' + Math.abs(got - want) + ')');
}
try {
  TL.PlayCount.park_of({ baseFt: 90, wallFt: 300, fenceH: 3 });
  bad++;
  console.log('[FAIL] park_of without backstopFt did not throw');
} catch (e) {
  console.log('[PASS] park_of without backstopFt throws: ' + e.message);
}
console.log(bad ? 'C4: FAIL ' + bad : 'C4: PASS');
process.exit(bad ? 1 : 0);

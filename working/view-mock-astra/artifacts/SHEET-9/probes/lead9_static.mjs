// SHEET-9 phase 1, lead's static check of park-home.js (plan-9.md v5, T10 and T23).
// park-home.js must read the stand step and the backstop sizes from `kit`, never type them again.
// Usage: node artifacts/SHEET-9/probes/lead9_static.mjs [file]   (default: park-home.js in the job folder)
// Prints one [PASS]/[FAIL] line per check and exits 1 on any FAIL.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || resolve(here, '../../../park-home.js');
const lines = readFileSync(file, 'utf8').split(/\r?\n/);

// A number literal equal to one of these values, not part of a longer number.
const literal = v => new RegExp(`(^|[^0-9.])0?${v.replace('.', '\\.')}0*([^0-9]|$)`);
const checks = [
  ['T10 stand step (STAND_STEP.rise/.run)', ['.34', '.81']],
  ['T23 backstop sizes (BACKSTOP / PARK_JSON)', ['12.192', '1.2192', '7.3152', '24.384']],
];
let failed = 0;
for (const [name, values] of checks) {
  const hits = [];
  lines.forEach((text, i) => {
    for (const v of values) if (literal(v).test(text)) hits.push(`${i + 1}: ${v}: ${text.trim().slice(0, 100)}`);
  });
  if (hits.length) failed++;
  console.log(`[${hits.length ? 'FAIL' : 'PASS'}] ${name}: ${hits.length} retyped literal(s) in ${file}`);
  for (const h of hits) console.log('  ' + h);
}
process.exit(failed ? 1 : 0);

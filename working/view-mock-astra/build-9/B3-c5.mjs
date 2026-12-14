// B3's C5 dry read: every proof member the home spec's in-page functions (and installPix) read, each looked up in the
// `window.proof={...}` string shoot.mjs injects. Usage: node build-9/B3-c5.mjs [file] (default shoot.mjs).
import { readFileSync } from 'node:fs';
const file = process.argv[2] || new URL('../shoot.mjs', import.meta.url);
const src = readFileSync(file, 'utf8');
const proofText = src.match(/window\.proof=\{(.*?)\};document/)[1];
const members = new Set(proofText.split(',').map(s => s.trim()).map(s => s.startsWith('get ') ? s.slice(4, s.indexOf('(')) : s));
const fns = ['installPix', 'homeLevels', 'homeView', 'homeNumbers', 'backstopFace'];
let read = 0, missing = 0;
for (const fn of fns) {
  const start = src.indexOf('\nfunction ' + fn + '(');
  if (start < 0) { console.log('MISSING function ' + fn); missing++; continue; }
  const body = src.slice(start, src.indexOf('\n}\n', start));
  const names = new Set();
  for (const m of body.matchAll(/proof\.(\w+)/g)) names.add(m[1]);
  for (const m of body.matchAll(/\{([\w,]+)\}=proof\b/g)) m[1].split(',').forEach(n => names.add(n));
  for (const n of names) {
    read++;
    const ok = members.has(n);
    if (!ok) missing++;
    console.log(fn.padEnd(13) + ' proof.' + n.padEnd(12) + (ok ? 'in window.proof' : 'NOT in window.proof'));
  }
}
console.log('members in window.proof: ' + members.size + '; names read: ' + read + '; missing: ' + missing);
process.exitCode = missing || !read ? 1 : 0;

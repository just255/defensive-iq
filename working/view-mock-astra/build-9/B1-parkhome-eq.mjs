// B1 step 2 check: index.html's parkHome text (`function parkHome(kit) {` to the first following line `}`) against
// park-home.js lines 4-428, byte for byte. Exit 1 when they differ.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const md5 = (t) => createHash('md5').update(t, 'utf8').digest('hex');

const pageLines = readFileSync(root + 'index.html', 'utf8').split('\n');
const starts = pageLines.flatMap((l, i) => (l === 'function parkHome(kit) {' ? [i] : []));
if (starts.length !== 1) throw Error('start line found ' + starts.length + ' times');
const end = pageLines.indexOf('}', starts[0]);
if (end < 0) throw Error('no closing line');
const pageText = pageLines.slice(starts[0], end + 1).join('\n');
const homeText = readFileSync(root + 'park-home.js', 'utf8').split('\n').slice(3, 428).join('\n');
console.log('index.html lines ' + (starts[0] + 1) + '-' + (end + 1) + ' (' + (end - starts[0] + 1) + ') md5 ' + md5(pageText));
console.log('park-home.js lines 4-428 (425) md5 ' + md5(homeText));
console.log(pageText === homeText ? 'EQUAL' : 'DIFFER');
process.exit(pageText === homeText ? 0 : 1);

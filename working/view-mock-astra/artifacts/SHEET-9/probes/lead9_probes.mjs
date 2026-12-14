// SHEET-9 lead probes: each a broken copy of the lead's stub park-home.js (one exact-text edit), run through
// park-shoot.mjs on the views named; its output goes to probe-<id>.txt. Shows each H check can FAIL.
// Run: node artifacts/SHEET-9/probes/lead9_probes.mjs [id ...]   (from the view-mock-astra folder or anywhere)
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = fileURLToPath(new URL('../../../', import.meta.url));
const stub = readFileSync(root + 'park-home.js', 'utf8');
const PAD = "  box(0, BACKSTOP.wallH / 2, -.15, BACKSTOP.halfWidth * 2, BACKSTOP.wallH, .3, 0x1d4a52);\n";
const FINISH = '  parts.finish();\n';
// [id, anchor, replacement, views, the check it must fail]
const PROBES = [
  ['h1', FINISH, '  box(-13.5, 2, -2, 1, 1, 1, 0xff0000); // PROBE H1: a part at x = 13.5, past halfWidth\n' + FINISH,
    ['A-youth'], 'H1 footprint'],
  ['h2', PAD, PAD.replace('-.15', '-.20') + '  // PROBE H2: padding 5 cm back\n', ['A-youth'], 'H2 backstop face'],
  ['h3', FINISH, '  box(0, 18.76, -14.70, 1, 1, 1, 0xff0000); // PROBE H3: a part at the Youth Look camera\n' + FINISH,
    ['look-youth'], 'H3 Look camera clear'],
  ['h5', FINISH, '  box(0, 1, 20, 1, 1, 1, 0xff0000); // PROBE H5: a part 20 m on the field side\n' + FINISH,
    ['A-youth'], 'H5 batting views'],
  ['h6', 'net.name', 'for (let i = 0; i < 20; i++) mesh(backstop, new THREE.BoxGeometry(.2, .2, .2), ' +
    'new THREE.MeshBasicMaterial({color: 0xff0000}), -11 + 1.1 * i, 6, .2); // PROBE H6: 20 separate meshes\n  net.name',
    ['look-youth'], 'H6 perf'],
  ['same', 'return group;', 'kit.lampGlow.opacity = .3; // PROBE patchSame: a shared page material changed\n  return group;',
    ['look-13u'], 'H5 patchSame'],
];
const want = process.argv.slice(2);
for (const [id, anchor, replace, views, check] of PROBES) {
  if (want.length && !want.includes(id)) continue;
  if (stub.split(anchor).length !== 2) throw Error(id + ': anchor not found once');
  const file = here + 'probe-' + id + '.js';
  writeFileSync(file, stub.replace(anchor, () => replace));
  const r = spawnSync(process.execPath, [root + 'park-shoot.mjs', ...views],
    { env: { ...process.env, PARK_HOME: file }, encoding: 'utf8', timeout: 150000 });
  const text = (r.stdout || '') + (r.stderr || '');
  writeFileSync(here + 'probe-' + id + '.txt', text);
  const line = text.split('\n').find(l => l.includes('] ' + check + ':')) || '(no line for ' + check + ')';
  console.log(id.padEnd(5), 'rc', r.status, line.trim().slice(0, 200));
}

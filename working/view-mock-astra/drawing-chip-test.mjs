// node drawing-chip-test.mjs: chipWatch() told by hand what Chrome would tell it, and which chip which-chip.mjs names; no browser. Exits 1 when a row fails.
import { chipWatch } from './drawing-chip.mjs';
import { chipOf, threadsOf } from './which-chip.mjs';

const CARD = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4080 SUPER (0x00002702) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const CPU = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';
const BASIC = 'ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)';
// What the page tells during the run, what it tells when it is asked at the end (null: it throws), and the verdict wanted. Then the graphics process
// (null: none, GONE: no answer) before the first page, a value for each time it is asked there, during the run, and at the end.
const GONE = 'gone', STEADY = [[7], 7, 7];
const ROWS = [
  ['the card all along', 'card', [{ name: CARD }], [{ name: CARD }], true],
  ['the CPU all along', 'cpu', [{ name: CPU }], [{ name: CPU }], true],
  ['the CPU for the card', 'card', [{ name: CPU }], [{ name: CPU }], false],
  ['the card for the CPU', 'cpu', [{ name: CARD }], [{ name: CARD }], false],
  ['software Direct3D for the card', 'card', [{ name: BASIC }], [{ name: BASIC }], false],
  ['a chip that gives no name', 'card', [{ name: 'not told' }], [{ name: 'not told' }], false],
  ['the card, then the CPU at the end', 'card', [{ name: CARD }], [{ name: CPU }], false],
  ['a context lost on the way', 'card', [{ name: CARD }, { lost: true }], [{ name: CARD }], false],
  ['a context the check itself lost', 'card', [{ name: CARD }, { lostOnPurpose: true }], [{ name: CARD }], true],
  ['a context found lost at the end', 'card', [{ name: CARD }], [{ lost: true }, { name: CARD }], false],
  ['no context can be made at the end', 'card', [{ name: CARD }], [{ missing: 'webgl' }], false],
  ['nothing drew during the run', 'card', [], [{ name: CARD }], false],
  ['the page does not answer at the end', 'card', [{ name: CARD }], null, false],
  ['the end tells nothing', 'card', [{ name: CARD }], [], false],
  ['another graphics process at the end, nothing else told', 'card', [{ name: CARD }], [{ name: CARD }], false, [[7], 7, 8]],
  ['another graphics process from the first context on, nothing told', 'card', [{ name: CARD }], [{ name: CARD }], false, [[7], 8, 8]],
  ['no graphics process yet before the first page', 'card', [{ name: CARD }], [{ name: CARD }], true, [[null, null, 7], 7, 7]],
  ['no graphics process at the end', 'card', [{ name: CARD }], [{ name: CARD }], false, [[7], 7, null]],
  ['the graphics process cannot be read', 'card', [{ name: CARD }], [{ name: CARD }], false, [[7], 7, GONE]],
];
let failed = 0;
for (const [what, kind, during, end, want, [before, midway, last] = STEADY] of ROWS) {
  const early = [...before];
  let now = () => early.shift();
  const tell = told => chip.message('Runtime.bindingCalled', { name: 'drawnBy', payload: JSON.stringify(told) });
  const graphicsProcess = async () => { const id = now(); if (id === GONE) throw Error(GONE); return id; };
  const chip = chipWatch({ kind, graphicsProcess, print() {}, async call(method) {
    if (method !== 'Runtime.evaluate') return {};
    if (!end) return { exceptionDetails: { text: 'gone' } };
    end.forEach(tell);
    return {};
  } });
  await chip.install();
  now = () => midway;
  during.forEach(tell);
  now = () => last;
  const got = await chip.verdict();
  if (got !== want) failed++;
  console.log(`${got === want ? 'PASS' : 'FAIL'} ${what}: ${got}`);
}
// The page side, in a made-up page with one context: what it tells, by what happens to the context.
async function toldBy(happens) {
  const told = [], page = { drawnBy: text => told.push(Object.keys(JSON.parse(text))[0]) };
  class Canvas extends EventTarget { getContext() { return context; } }
  const canvas = new Canvas(), gone = () => canvas.dispatchEvent(new Event('webglcontextlost'));
  const loser = { loseContext: gone }, context = { getExtension: name => name === 'WEBGL_lose_context' ? loser : null, isContextLost: () => false };
  page.HTMLCanvasElement = Canvas; page.OffscreenCanvas = class { getContext() {} };
  let source;
  await chipWatch({ kind: 'card', graphicsProcess: async () => 7, async call(_, params) { source = params.source ?? source; } }).install();
  Function('window', source)(page);
  canvas.getContext('webgl2');
  happens({ gone, loser });
  return told.join();
}
const LOSSES = [
  ['a loss nobody asked for', ({ gone }) => gone(), 'name,lost'],
  ['loseContext()', ({ loser }) => loser.loseContext(), 'name,lostOnPurpose'],
  ['loseContext(), then a loss nobody asked for', ({ gone, loser }) => { loser.loseContext(); gone(); }, 'name,lostOnPurpose,lost'],
];
for (const [what, happens, want] of LOSSES) {
  const got = await toldBy(happens);
  if (got !== want) failed++;
  console.log(`${got === want ? 'PASS' : 'FAIL'} the page tells of ${what}: ${got}`);
}
let refused = false;
try { chipWatch({ kind: 'gpu', call() {} }); } catch { refused = true; }
if (!refused) failed++;
console.log(`${refused ? 'PASS' : 'FAIL'} an unknown kind is refused`);
// What is run, COUNT_DRAW ('' for none), and the chip and the threads wanted.
const CHOICES = [
  ['shoot.mjs derby', '', 'card', 2],
  ['shoot.mjs news --only=C6,C8', '', 'card', 2],
  ['shoot.mjs cost --out=x.json', '', 'card', 2],
  ['shoot.mjs sweep', '', 'cpu', 4],
  ['shoot.mjs home', '', 'card', 2],
  ['shoot.mjs hit sweep', '', 'cpu', 4],
  ['shoot.mjs', '', 'cpu', 4],
  ['contact-probe.mjs smoke', '', 'cpu', 4],
  ['shoot.mjs derby', 'cpu', 'cpu', 11],
  ['shoot.mjs sweep', 'card', 'card', 2],
];
for (const [args, asked, chip, threads] of CHOICES) {
  const got = `${chipOf(args, asked)} ${threadsOf(args, asked)}`, ok = got === `${chip} ${threads}`;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${args}${asked && `, COUNT_DRAW=${asked}`}: ${got}`);
}
console.log(`${ROWS.length + LOSSES.length + 1 + CHOICES.length} rows, ${failed} failed`);
process.exitCode = failed ? 1 : 0;

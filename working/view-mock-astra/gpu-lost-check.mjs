// A phone can drop the page's graphics memory while the tab is in the background. This kills Chrome's GPU process
// under the menu, waits for the page to recover, and compares the park with how it looked before.
// node gpu-lost-check.mjs <folder for the two pictures> [page, 'index.html' if left out] [--park=<id>]. Needs a real GPU: software
// drawing never loses a canvas. `--park`: that park is picked first, and it is looked at in Look around, its scoreboard in view.
// With none the small park is picked, which has no city to wait for, and it is looked at as the page opens.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const here = dirname(fileURLToPath(import.meta.url)), PARK = '--park=', { park = [], rest } = Object.groupBy(process.argv.slice(2), arg => arg.startsWith(PARK) ? 'park' : 'rest');
const named = park[0]?.slice(PARK.length), parkId = named ?? 'small';
const [folder, address = named ? 'index.html?mode=live' : 'index.html'] = rest, out = resolve(folder);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = createServer((req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const body = readFileSync(resolve(here, '.' + path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const dir = mkdtempSync(resolve(here, '.headless-'));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new',
  '--remote-debugging-port=0', '--user-data-dir=' + dir, '--disable-gpu-process-crash-limit', '--no-first-run',
  'about:blank'], { stdio: 'ignore' });
let failed = 1;
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(100);
    try { port = readFileSync(resolve(dir, 'DevToolsActivePort'), 'utf8').split('\n'); } catch {}
  }
  const ws = new WebSocket(`ws://127.0.0.1:${port[0]}${port[1]}`);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  const waiting = new Map();
  let id = 0;
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { waiting.get(m.id)(m); waiting.delete(m.id); }
  };
  const call = (method, params = {}, sessionId) => new Promise((ok, no) => {
    waiting.set(++id, m => m.error ? no(new Error(method + ': ' + m.error.message)) : ok(m.result));
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => call(method, params, sessionId);
  const js = async expression => {
    const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description);
    return r.result.value;
  };
  await page('Emulation.setDeviceMetricsOverride', { width: 412, height: 694, deviceScaleFactor: 2, mobile: true });
  // Stillness, so the two pictures can be compared.
  await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const site = `http://127.0.0.1:${server.address().port}/`;
  // The profile is empty: the pick is put on the phone from a plain file of the site, before the page opens.
  await page('Page.navigate', { url: site + 'version.json' });
  await sleep(500);
  await js(`localStorage.setItem('count-park', ${JSON.stringify(parkId)})`);
  await page('Page.navigate', { url: site + address });
  await sleep(5000);
  // The Settings row does not show the picked park when that one is not on.
  const on = await js(`document.getElementById('open-settings').click();document.getElementById('pick-park').value`);
  await js(`document.getElementById('settings-done').click()`);
  await sleep(500);
  if (on !== parkId || !await js(`performance.getEntriesByType('resource').some(({ name }) => name.includes('/park/park.mjs'))`)) throw new Error(`the park ${parkId} is not on: ${on}`);
  if (named) {
    await js(`document.getElementById('camera-pill').click();document.querySelector('[data-cam=L]').click()`);
    // To its scoreboard: near, then low. What the page writes over the field is taken away.
    const mouse = (type, x, y, more) => page('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1, ...more });
    for (let i = 0; i < 40; i++) await mouse('mouseWheel', 206, 450, { button: 'none', buttons: 0, deltaX: 0, deltaY: -120 });
    await mouse('mousePressed', 206, 550);
    for (let y = 550; y >= 250; y -= 50) await mouse('mouseMoved', 206, y);
    await mouse('mouseReleased', 206, 250);
    await js(`document.head.append(Object.assign(document.createElement('style'), { textContent: '#park > :not(canvas) { visibility: hidden !important }' }))`);
    await sleep(500);
  }
  const shot = async name => {
    const { data } = await page('Page.captureScreenshot', {});
    writeFileSync(resolve(out, name), Buffer.from(data, 'base64'));
    return data;
  };
  // Mean brightness of 16 x 16 cells over the sky, the crowd and the wall (the top 60% of the window).
  const cells = data => js(`(async()=>{const i=new Image();i.src='data:image/png;base64,${data}';await i.decode();
    const c=new OffscreenCanvas(16,16),g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(i,0,0,i.width,i.height*.6,0,0,16,16);const d=g.getImageData(0,0,16,16).data,o=[];
    for(let k=0;k<d.length;k+=4)o.push(d[k]+d[k+1]+d[k+2]);return o})()`);
  console.log('GPU', await js(`(()=>{const g=new OffscreenCanvas(1,1).getContext('webgl');
    return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})()`));
  await js(`window.seen=[];for(const t of ['webglcontextlost','webglcontextrestored'])
    document.querySelector('#field').addEventListener(t,()=>seen.push(t));0`);
  const before = await shot('before.png');
  await call('Browser.crashGpuProcess').catch(e => console.log(e.message));
  await sleep(5000);
  const after = await shot('after.png');
  const seen = await js('seen'), a = await cells(before), b = await cells(after);
  const worst = Math.max(...a.map((x, k) => Math.abs(x - b[k])) );
  console.log('events', seen.join(' '), '| worst cell change', worst, 'of 765');
  const restored = seen.includes('webglcontextrestored'), same = worst <= 6;
  console.log(`[${restored ? 'PASS' : 'FAIL'}] the page lost its graphics memory and got it back`);
  console.log(`[${same ? 'PASS' : 'FAIL'}] the park looks the same after as before`);
  failed = restored && same ? 0 : 1;
  ws.close();
} finally {
  const gone = new Promise(done => chrome.once('exit', done));
  chrome.kill();
  await gone;
  server.close();
  await sleep(500);
  rmSync(dir, { recursive: true, force: true, maxRetries: 10 });
}
process.exit(failed);

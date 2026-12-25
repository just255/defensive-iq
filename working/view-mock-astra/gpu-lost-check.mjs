// A phone can drop the page's graphics memory while the tab is in the background. This kills Chrome's GPU process
// under the menu, waits for the page to recover, and compares the park with how it looked before.
// node gpu-lost-check.mjs <folder for the two pictures> [page, 'index.html' if left out]. Needs a real GPU: software
// drawing never loses a canvas.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const here = dirname(fileURLToPath(import.meta.url)), out = resolve(process.argv[2]);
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
  await page('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/${process.argv[3] || 'index.html'}` });
  await sleep(5000);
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

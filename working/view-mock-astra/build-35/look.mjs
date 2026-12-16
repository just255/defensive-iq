// Quick look: node build-35/look.mjs <out dir> <w> <h>: plays a Work the Count at-bat and saves each stage.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
const [out, w, h] = [process.argv[2], +process.argv[3], +process.argv[4]];
const T = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png' };
const server = createServer((q, r) => { const p = '.' + new URL(q.url, 'http://x').pathname; if (!existsSync(p)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p)); });
await new Promise(d => server.listen(0, '127.0.0.1', d));
const dir = mkdtempSync(resolve('.headless-'));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank'], { stdio: 'ignore' });
try {
  let port; for (let i = 0; i < 100 && !port; i++) { await sleep(100); try { port = readFileSync(resolve(dir, 'DevToolsActivePort'), 'utf8').split('\n'); } catch {} }
  const { webSocketDebuggerUrl } = (await (await fetch(`http://127.0.0.1:${port[0]}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(webSocketDebuggerUrl); await new Promise(d => ws.onopen = d);
  const wait = new Map(); let id = 0;
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)(m); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') console.log('EXCEPTION', JSON.stringify(m.params.exceptionDetails.exception?.description).slice(0, 600)); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type !== 'log') console.log(m.params.type, m.params.args.map(a => a.value)); };
  const call = (method, params = {}) => new Promise(d => { wait.set(++id, d); ws.send(JSON.stringify({ id, method, params })); });
  const js = async x => { const r = (await call('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw Error(r.exceptionDetails.exception.description); return r.result.value; };
  const shot = async n => { const { result } = await call('Page.captureScreenshot'); writeFileSync(`${out}/${n}-${w}x${h}.png`, Buffer.from(result.data, 'base64')); };
  const until = async (x, what) => { for (let i = 0; i < 200; i++) { if (await js(x)) return; await sleep(50); } throw Error('never: ' + what); };
  await call('Runtime.enable'); await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await call('Emulation.setTouchEmulationEnabled', { enabled: true });
  await call('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/index.html?seed=look` });
  await until('document.body?.dataset.loaded==="true"', 'load');
  await call('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/index.html` });
  await sleep(300); await until('document.body?.dataset.loaded==="true"', 'load');
  await js(`document.querySelector('.menu [data-mode=slow]').click()`); await sleep(400);
  const fit = () => js(`(()=>{const b=[...deck.querySelectorAll('button')].at(-1).getBoundingClientRect();return 'page '+document.documentElement.scrollHeight+' of '+innerHeight+', last button ends '+Math.round(b.bottom)+', park '+Math.round(park.getBoundingClientRect().height)+', wide '+document.documentElement.scrollWidth})()`);
  await shot('1-scout'); console.log('scout', await fit());
  await js(`deck.querySelector('[data-do=step]').click()`); await sleep(500); await shot('2-windup'); console.log('windup', await fit());
  await js(`deck.querySelector('[data-pick=type]').click()`);
  await until(`deck.querySelector('[data-do=swing]')?.disabled===false`, 'near-stop'); await sleep(700);
  const box = await js(`(()=>{const b=field.getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()`);
  const touch = async (type, x, y) => call('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', box[0] + box[2] * .5, box[1] + box[3] * .5); await touch('touchMove', box[0] + box[2] * .5, box[1] + box[3] * .62); await touch('touchEnd'); await sleep(200);
  await js(`deck.querySelector('[data-value=late]').click(),deck.querySelector('[data-value=power]').click()`);
  await shot('3-pick'); console.log('pick', await fit(), await js(`deck.querySelector('[data-pick=type]').getAttribute('aria-pressed')`));
  await js(`deck.querySelector('[data-do=swing]').click()`); await sleep(250); await shot('4-swing');
  await until(`park.dataset.phase==='review'`, 'review'); await sleep(900); await shot('5-review'); console.log('review', await fit(), await js('deck.innerText.replace(/\\n+/g," | ")'));
  ws.close();
} finally { const gone = new Promise(d => chrome.once('exit', d)); chrome.kill(); await gone; server.close(); await sleep(500); rmSync(dir, { recursive: true, force: true, maxRetries: 10 }); }

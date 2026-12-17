// Pictures of a look's menu and game: node build-45/shots.mjs <page under build-45> <out prefix>  (headless, its own server)
import { spawn } from 'node:child_process'; import { writeFileSync, readFileSync, existsSync, mkdtempSync } from 'node:fs'; import { createServer } from 'node:http'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const [, , PAGE, OUT] = process.argv;
const shoot = readFileSync('shoot.mjs', 'utf8').replace(/\r/g, ''), [, from, to] = shoot.match(/source\.replace\((".*?"),\n\s*(".*")\) : source/);
const fn = (n) => { const a = shoot.indexOf('function ' + n + '('); return shoot.slice(a, shoot.indexOf('\n}\n', a) + 3); };
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json' };
const server = createServer((q, r) => { const f = q.url.split('?')[0].replace('/proof/', ''); if (f === 'plain') return r.setHeader('Content-Type', types.html), r.end(readFileSync(PAGE)); if (!f) return r.setHeader('Content-Type', types.html), r.end(readFileSync(PAGE, 'utf8').replace(JSON.parse(from), () => JSON.parse(to)) + `<script>${fn('hitCase')}${fn('pageKit')}</script>`); if (!existsSync(f)) return r.writeHead(404).end(); r.setHeader('Content-Type', types[f.split('.').pop()] ?? 'application/octet-stream'); r.end(readFileSync(f)); }).listen(8795, '127.0.0.1');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9378', '--user-data-dir=' + mkdtempSync(join(tmpdir(), '.headless-look-')), '--use-angle=d3d11', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let t; for (let i = 0; i < 40 && !t; i++) { await wait(250); try { t = (await (await fetch('http://127.0.0.1:9378/json')).json()).find((p) => p.type === 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.onopen = r); let id = 0; const on = new Map(), errors = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); on.get(d.id)?.(d); };
const send = (method, params = {}) => new Promise((r) => { on.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }); await send('Runtime.enable');
const ev = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
const shot = async (n) => { const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${OUT}-${n}.png`, Buffer.from(s.result.data, 'base64')); };
const over = `(()=>{const d=document.documentElement,small=[...document.querySelectorAll('button,select,[role=button]')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().height<44).map(e=>(e.id||e.textContent.trim()).slice(0,20)+' '+Math.round(e.getBoundingClientRect().height));return 'page '+d.scrollWidth+'x'+d.scrollHeight+' of '+innerWidth+'x'+innerHeight+(small.length?' small: '+small.join(', '):'')})()`;
for (const [w, h] of [[412, 807], [360, 640], [844, 390]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: w === 412 ? 2 : 1, mobile: true });
  for (const mode of ['', 'live', 'slow']) {
    await send('Page.navigate', { url: !mode ? 'http://127.0.0.1:8795/proof/plain' : `http://127.0.0.1:8795/proof/${mode ? '' : 'plain'}?level=mlb&seed=s43${mode ? '&mode=' + mode : ''}` });
    for (let i = 0; i < 80; i++) { await wait(250); if (await ev("document.body?.dataset.loaded==='true'||typeof proof!=='undefined'").catch(() => 0)) break; } await wait(1800);
    
    if (mode === 'live') { await ev("pageKit();hitCase('mlb','A',0,0,0,0,-1.2,15);0"); await ev('proof.hitEnd();0'); await wait(300); }
    if (mode === 'slow') { await ev('action.click();0'); await wait(5200); }
    console.log(w + 'x' + h, mode || 'menu', await ev(over)); await shot(`${w}x${h}-${mode || 'menu'}`);
  } }
console.log('errors', errors.length, errors.slice(0, 3)); await send('Browser.close').catch(() => {}); chrome.kill(); server.close(); process.exit(0);

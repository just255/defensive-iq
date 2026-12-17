// Pictures and sizes of the game at many screens, both modes: node build-43/shots.mjs <out folder> (needs build-40/look-server.mjs)
import { spawn } from 'node:child_process'; import { writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const OUT = process.argv[2], SIZES = [[360, 640], [390, 664], [412, 694], [412, 807], [430, 932], [820, 1180], [844, 390], [740, 360], [1180, 820], [1440, 900], [1920, 1080], [600, 600]];
const only = process.argv[3]?.split(',');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9377', '--user-data-dir=' + mkdtempSync(join(tmpdir(), '.headless-sizes-')), '--use-angle=d3d11', 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
let t; for (let i = 0; i < 40 && !t; i++) { await wait(250); try { t = (await (await fetch('http://127.0.0.1:9377/json')).json()).find(p => p.type === 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const on = new Map();
ws.onmessage = m => { const d = JSON.parse(m.data); on.get(d.id)?.(d); };
const send = (method, params = {}) => new Promise(r => { on.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
const size = `(()=>{const p=park.getBoundingClientRect(),d=document.documentElement,late=[...document.querySelectorAll('main *')].filter(e=>e.checkVisibility()&&!e.closest('svg')&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().bottom>innerHeight+1)).length;return 'deck '+Math.round(deck.getBoundingClientRect().height)+' field '+Math.round(p.width)+'x'+Math.round(p.height)+' page '+d.scrollWidth+'x'+d.scrollHeight+(d.scrollHeight>innerHeight||d.scrollWidth>innerWidth||late?'  OVER ('+late+')':'')})()`;
for (const [w, h] of SIZES) { if (only && !only.includes(w + 'x' + h)) continue;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1300 });
  for (const mode of ['live', 'slow']) {
    await send('Page.navigate', { url: `http://127.0.0.1:8793/proof/?level=mlb&seed=s43&mode=${mode}` });
    for (let i = 0; i < 80; i++) { await wait(250); if (await ev("document.body?.dataset.loaded==='true'||typeof proof!=='undefined'").catch(() => 0)) break; } await wait(900);
    const out = []; out.push(await ev(size));
    if (mode === 'live') { await ev("pageKit();hitCase('mlb','A',0,0,0,0,-1.2,15);0"); out.push(await ev(size)); await ev('proof.hitEnd();0'); out.push(await ev(size)); }
    else { await ev('action.click();0'); await wait(5200); out.push(await ev(size)); await send('Page.captureScreenshot', { format: 'png' }).then(s => writeFileSync(OUT + '/' + w + 'x' + h + '-pick.png', Buffer.from(s.result.data, 'base64'))); await ev("document.querySelector('[data-do=swing]').click();0"); await wait(7000); out.push(await ev(size)); }
    const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${OUT}/${w}x${h}-${mode}.png`, Buffer.from(s.result.data, 'base64'));
    console.log(`${w}x${h} ${mode}: ${[...new Set(out)].join(' | ')}`);
  } }
await send('Browser.close').catch(() => {}); chrome.kill(); process.exit(0);

// Pictures of the cards mock: node build-49/card-shots.mjs  (headless, one Chrome)
import { spawn } from 'node:child_process'; import { writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, resolve } from 'node:path';
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9379', '--user-data-dir=' + mkdtempSync(join(tmpdir(), '.headless-card-')), 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms)); let t; for (let i = 0; i < 40 && !t; i++) { await wait(250); try { t = (await (await fetch('http://127.0.0.1:9379/json')).json()).find(p => p.type === 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const on = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') console.log('ERROR', JSON.stringify(d.params).slice(0, 300)); on.get(d.id)?.(d); };
const send = (method, params = {}) => new Promise(r => { on.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }); await send('Runtime.enable');
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true }); if (r.result.exceptionDetails) console.log(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
const shot = async n => { await wait(350); const s = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`build-49/cards-${n}.png`, Buffer.from(s.result.data, 'base64')); };
for (const [w, h] of [[412, 807], [412, 694], [360, 640]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await send('Page.navigate', { url: 'file:///' + resolve('build-49/ball-cards.html').replaceAll('\\', '/') }); await wait(700);
  const over = () => ev("(()=>{const r=document.querySelector('.rear'),f=document.querySelector('.flip').getBoundingClientRect(),d=document.querySelector('.done').getBoundingClientRect();return 'back '+r.scrollHeight+' in '+r.clientHeight+', wide '+r.scrollWidth+' in '+r.clientWidth+', card '+Math.round(f.top)+'..'+Math.round(d.bottom)+' of '+innerHeight+', page '+document.documentElement.scrollWidth+'x'+document.documentElement.scrollHeight})()");
  await shot(w + 'x' + h + '-game');
  for (const who of ['bat', 'pit']) {
    await ev("document.querySelector('[data-open=" + who + "]').click()"); await wait(300); await shot(w + 'x' + h + '-' + who + '-front'); console.log(w, h, who, await over());
    await ev("document.querySelector('.shot').click()"); await wait(600); await shot(w + 'x' + h + '-' + who + '-back'); console.log('  flipped', await ev("document.querySelector('.flip').classList.contains('back')"), '| slider or tab tap keeps it', await ev("(document.querySelector('.rear input,.rear [data-tab]').click(),document.querySelector('.flip').classList.contains('back'))"));
    await ev('history.back()'); await wait(300); console.log('  closed by Back', await ev("document.getElementById('sheet').hidden"));
  }
}
await send('Browser.close').catch(() => {}); chrome.kill(); process.exit(0);

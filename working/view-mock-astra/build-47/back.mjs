// The Back button: node build-47/back.mjs [page]  (from the game's folder; its own headless Chrome and server)
import { spawn } from 'node:child_process'; import { readFileSync, existsSync, mkdtempSync } from 'node:fs'; import { createServer } from 'node:http'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
const PAGE = process.argv[2] ?? 'index.html', types = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' };
let old = true, version = 0; const OLD = '<!doctype html><body data-loaded="true" data-old>the old page';
const server = createServer((q, r) => { const f = q.url.split('?')[0].slice(1); r.setHeader('Cache-Control', 'max-age=600'); r.setHeader('Content-Type', types[f.split('.').pop()] ?? 'application/octet-stream');
  if (f === 'version.json' && version) return r.end(JSON.stringify({ version }));
  if (f === 'slow.html' && old) return r.end(OLD); if (f === 'index.html') return r.end(readFileSync(PAGE)); if (!f || !existsSync(f)) return r.writeHead(404).end(); r.end(readFileSync(f)); }).listen(8796, '127.0.0.1');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9380', '--user-data-dir=' + mkdtempSync(join(tmpdir(), '.headless-back-')), '--use-angle=d3d11', '--disable-features=BackForwardCache', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let t; for (let i = 0; i < 40 && !t; i++) { await wait(250); try { t = (await (await fetch('http://127.0.0.1:9380/json')).json()).find((p) => p.type === 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.onopen = r); let id = 0, failed = 0; const on = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.exceptionThrown') { failed++; console.log('ERROR', d.params.exceptionDetails.exception?.description); } on.get(d.id)?.(d); };
const send = (method, params = {}) => new Promise((r) => { on.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }); await send('Runtime.enable');
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, userGesture: true })).result?.result?.value;
const at = () => ev(`document.body?.dataset.loaded!=='true'?'loading':'old' in document.body.dataset?'OLD PAGE':(document.body.hasAttribute('data-menu')?'menu':document.body.dataset.game)+(new URLSearchParams(location.search).get('v')??'')`);
const is = async (want, what) => { let a; for (let i = 0; i < 60; i++) { a = await at(); if (a === want) { await wait(400); if (await at() === want) break; } await wait(200); } a = await at(); if (a !== want) failed++; console.log(a === want ? 'PASS' : 'FAIL', what, '->', a, a === want ? '' : 'wanted ' + want); };
const go = (p) => send('Page.navigate', { url: 'http://127.0.0.1:8796/' + p }), back = () => ev('history.back();0'), tap = (s) => ev(`document.querySelector('${s}').click();0`);
const back2 = async () => { const h = (await send('Page.getNavigationHistory')).result; await send('Page.navigateToHistoryEntry', { entryId: h.entries[h.currentIndex - 1].id }); };
await go('slow.html?level=mlb'); await is('OLD PAGE', 'the old page is in the tab'); old = false;
await go('index.html?v=45'); await is('menu45', 'the game opens on its menu');
for (const m of ['slow', 'live']) { await tap(`[data-mode=${m}]`); await is(m + '45', m + ' starts'); await back2(); await is('menu45', 'Back from ' + m); }
await tap('[data-mode=slow]'); await tap('#to-menu'); await is('menu45', 'the logo');
await tap('[data-mode=live]'); await is('live45', 'live after the logo'); await back2(); await is('menu45', 'Back once more');
await ev(`document.querySelector('[data-mode=slow]').click();document.querySelector('#to-menu').click();document.querySelector('[data-mode=live]').click();0`); await is('live45', 'a mode tapped right after the logo'); await back2(); await is('menu45', 'and Back from it');
await tap('[data-mode=slow]'); await ev('location.reload();0'); await wait(800); await is('slow45', 'a refresh in a game stays in it'); await back2(); await is('menu45', 'and Back from it');
await back2(); await is('slow', 'Back from the menu to the old address'); await back2().catch(() => 0);
version = 99; await go('index.html?v=45'); await is('menu45', 'the game again'); await tap('[data-mode=slow]'); await is('slow45', 'slow'); await wait(1500); await tap('#update'); await is('menu99', 'Update from a game');
console.log('entries', (await send('Page.getNavigationHistory')).result.entries.map((e) => e.url.split('/').pop()).join(' | '));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); await send('Browser.close').catch(() => {}); chrome.kill(); server.close(); process.exit(failed ? 1 : 0);

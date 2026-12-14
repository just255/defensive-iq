// node contact-probe.mjs [levels=youth,13u,hs,mlb] [pitches per level=30] [cameras=A]
// MEASUREMENT ONLY (build-10 count-probe): does a perfect tap connect, and how fast does contact fall off as the tap
// drifts in time or on screen? Every tap is a real touch sent through Chrome's input pipeline
// (CDP Input.dispatchTouchEvent: hit test, pointerdown on the canvas, the page's own handlePointer), never a call into
// Contact. The pitch clock is held by shoot.mjs's `kit` (frames stepped by hand), and each touch carries an explicit
// time stamp, so the tap's time is exact while the page's input path is the player's.
// Reused from shoot.mjs by its text (it runs Chrome when imported and exports nothing): the Chrome executable and flags,
// the proof hook, `pageKit` and the PHONE screen. The CDP glue below is this probe's own.
// Writes build-10/probe-results.txt and build-10/probe-run-<stamp>.jsonl (one line per tap).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import { resolve, dirname } from 'node:path';
import { createServer } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const [LEVEL_ARG = 'youth,13u,hs,mlb', PER_LEVEL_ARG = '30', CAMERA_ARG = 'A'] = process.argv.slice(2);
const LEVEL_KEYS = LEVEL_ARG.split(','), PER_LEVEL = +PER_LEVEL_ARG, CAMERAS = CAMERA_ARG.split(',');
const SEED = 'contact-probe';
// The sheet's rows: timing offsets (ms, position ideal) and screen offsets (ball diameters, time ideal).
const TIMING_MS = [-80, -60, -45, -30, -20, -10, 10, 20, 30, 45, 60, 80];
const DIAMETERS = [0.5, 1, 2, 3, 4];
const DIRECTIONS = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };

// ---- Reused from shoot.mjs's text ----
const SHOOT = readFileSync('shoot.mjs', 'utf8');
const cut = name => {
  const i = SHOOT.indexOf('function ' + name + '(');
  if (i < 0) throw Error('shoot.mjs has no function ' + name);
  return SHOOT.slice(i, SHOOT.indexOf('\n}\n', i) + 2);
};
const HOOK = 'document.body.dataset.loaded=';
function proofHook() {
  const lines = SHOOT.split('\n'), at = lines.findIndex(l => l.includes('source.replace("' + HOOK + '",'));
  const text = JSON.parse(lines[at + 1].trim().replace(/\) : source\);$/, ''));
  if (!text.startsWith('window.proof={') || !text.endsWith(HOOK)) throw Error('proof hook not found in shoot.mjs');
  return text;
}
function chromeLaunch(dir) {
  const m = SHOOT.match(/const chrome = spawn\((process\.env\.CHROME \|\| '[^']+'), \[([\s\S]*?)\], \{windowsHide/);
  if (!m) throw Error('Chrome launch not found in shoot.mjs');
  // shoot.mjs passes its own `--` arguments through; the probe passes none.
  const noArgs = { argv: [] };
  return { exe: Function('process', 'return ' + m[1])(process), args: Function('process', 'dir', 'return [' + m[2] + ']')(noArgs, dir) };
}
const PHONE = Function('return ' + SHOOT.match(/const PHONE=(\[[^\]]+\])/)[1])();
const KIT_INSTALL = '(' + cut('pageKit') + ')()';

// ---- Page functions (run in the page from their text) ----
// Records every pointerdown the page receives (capture phase, before handlePointer): the tap's real event.
function installRecorder() {
  window.probe = { last: null };
  addEventListener('pointerdown', e => {
    window.probe.last = { stamp: e.timeStamp, target: e.target.id || e.target.tagName, type: e.pointerType,
      primary: e.isPrimary, button: e.button, x: e.clientX, y: e.clientY };
  }, true);
}
// The next pitch from the page's own Ready button, its frame loop stopped (kit), still in the windup.
function nextPitch() {
  const { game } = proof;
  for (let i = 0; i < 3 && game.phase !== 'windup'; i++) action.click();
  kit.stop();
  if (game.phase !== 'windup') throw Error('No windup: ' + game.phase);
  return game.pitch;
}
// The page's own pitch mix: `n` pitches from makePitch through the game, every one taken (so the counts run their
// course), each recorded before its release.
function pitchMix(n) {
  const { game, RELEASE, LATE_TAP_MS } = proof;
  const out = [];
  for (let k = 0; k < n; k++) {
    const count = game.balls + '-' + game.strikes;
    const p = window.probe.nextPitch();
    out.push({ kind: p.type.kind, name: p.type.name, x: p.x, y: p.y, speed: p.speed, inZone: p.inZone, count,
      intent: p.intent ?? null, number: p.number });
    kit.step(p.windupAt + 1000 * RELEASE * p.stretch + .01);
    kit.step(p.releaseAt + (p.flightMs + LATE_TAP_MS) * p.stretch + 1);
    if (game.phase !== 'review') throw Error('Taken pitch did not reach review: ' + game.phase);
  }
  return out;
}
// One tap set up: a fresh pitch made `pitch` (before release, as hitCase does), the clock stepped to the frame at the
// tap (never past the late window, which would end the pitch), and the touch's client point and page time.
// `follow`: aim at the ball where it is drawn at the tap moment instead of the plate crossing.
function prepareTap(pitch, offMs, dxD, dyD, follow) {
  const { game, RELEASE, LATE_TAP_MS, PITCH_TYPES, screen, pitchAt, baseball, inTouchArea } = proof;
  const p = window.probe.nextPitch();
  Object.assign(p, { type: PITCH_TYPES.find(t => t.kind === pitch.kind), x: pitch.x, y: pitch.y, speed: pitch.speed,
    inZone: pitch.inZone });
  kit.step(p.windupAt + 1000 * RELEASE * p.stretch + .01);
  if (game.phase !== 'flight') throw Error('No flight: ' + game.phase);
  const elapsed = p.flightMs + offMs;
  const shown = Math.min(elapsed, p.flightMs + LATE_TAP_MS - .5);
  if (shown > 0) kit.step(p.releaseAt + shown * p.stretch);
  const at = follow ? pitchAt(p, elapsed) : p.crossing.clone();
  const s = screen(at), r = baseball.geometry.parameters.radius;
  // The ball's diameter on screen at the crossing: the unit of the position offsets.
  const c = screen(p.crossing), D = 2 * (screen(p.crossing.clone().setX(p.crossing.x + r)).x - c.x);
  const box = field.getBoundingClientRect();
  const x = box.left + s.x + dxD * D, y = box.top + s.y + dyD * D;
  window.probe.last = null;
  return { x, y, T: p.releaseAt + elapsed * p.stretch, origin: performance.timeOrigin, D, flightMs: p.flightMs,
    crossingInTouchArea: inTouchArea(p.crossing), atPoint: document.elementFromPoint(x, y)?.id ?? null,
    box: [box.left, box.top, box.width, box.height], screen: [s.x, s.y],
    crossing: [p.crossing.x, p.crossing.y, p.crossing.z], ball: [at.x, at.y, at.z] };
}
// What the tap did: the page's own swing (if any), the failed test and its margin, and the pitch played out to review.
function readTap() {
  const { game, TL, LATE_TAP_MS } = proof;
  const p = game.pitch, s = game.swing, ev = window.probe.last;
  const out = { event: ev, swung: !!s };
  if (s) {
    const c = s.contact, at = TL.Contact.at_plate(p.path);
    // The distance test's input, rebuilt from Tin League's own meet_offset for the report only.
    const d = TL.Contact.meet_offset(at.p, at.v, new TL.Vec2(s.point.x, s.point.y), c.dt_ms / 1000,
      TL.Swing.attack_deg(TL.Swing.NORMAL)).length();
    const u = Math.hypot(c.u.x, c.u.y);
    Object.assign(out, { kind: c.kind, contact: c.contact, dt_ms: c.dt_ms, u, d_m: d, reach_m: u > 1e-3 ? d / u : null,
      timingMs: s.timingMs, aimIn: s.aimIn, point: [s.point.x, s.point.y, s.point.z],
      timeFail: Math.abs(c.dt_ms) > 1000 * TL.Contact.TIMING_WINDOW, distFail: u > 1 });
  }
  const end = game.play ? p.releaseAt + 1000 * game.play.t_end * p.stretch + 1
    : p.releaseAt + (p.flightMs + LATE_TAP_MS) * p.stretch + 1;
  kit.step(end);
  out.phase = game.phase;
  out.result = result.textContent;
  return out;
}

// ---- CDP glue ----
const dir = mkdtempSync(resolve('.headless-'));
const { exe, args } = chromeLaunch(dir);
const chrome = spawn(exe, args, { windowsHide: true, env: { ...process.env, TEMP: dir, TMP: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
let log = '', seq = 0, ws, server, pageErrors = 0;
chrome.stderr.on('data', c => log += c);
const waiting = new Map();
const call = (method, params = {}) => new Promise((ok, no) => {
  const id = ++seq; waiting.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params }));
});
async function evaluate(expression) {
  const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
const run = (fn, ...a) => evaluate('(' + fn.toString() + ')(' + a.map(x => JSON.stringify(x)).join(',') + ')');
async function load(url) {
  await call('Page.navigate', { url });
  for (let i = 0; i < 300; i++) {
    if (await evaluate('location.href===' + JSON.stringify(url) + ' && document.body?.dataset.loaded==="true"').catch(() => false)) {
      await evaluate(KIT_INSTALL);
      await run(installRecorder);
      await evaluate('window.probe.nextPitch=' + nextPitch.toString());
      return;
    }
    await sleep(100);
  }
  throw Error('Page did not load: ' + url);
}
// A touch at client (x, y) with the page time stamp T (ms after timeOrigin), corrected by the measured bias.
async function touch(x, y, T, origin, biasMs) {
  const timestamp = (origin + T - biasMs) / 1000;
  await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp });
  await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: timestamp + .001 });
}
// CDP's epoch time stamp against the page's event.timeStamp: three touches on the field in the ready phase (which the
// page ignores), each stamped 300 ms ahead; bias = what the page saw minus what was asked.
async function calibrate() {
  const biases = [];
  for (let i = 0; i < 3; i++) {
    const { now, origin, x, y } = await evaluate('(()=>{window.probe.last=null;const b=field.getBoundingClientRect();' +
      'return {now:performance.now(),origin:performance.timeOrigin,x:b.left+b.width/2,y:b.top+b.height/2}})()');
    await touch(x, y, now + 300, origin, 0);
    const ev = await evaluate('window.probe.last');
    if (!ev) throw Error('Calibration touch reached no pointerdown');
    biases.push(ev.stamp - (now + 300));
  }
  return biases;
}

// ---- The probe ----
function tapRows() {
  const rows = [{ row: 'ideal', off: 0, dx: 0, dy: 0, follow: false }];
  for (const off of TIMING_MS) rows.push({ row: 'time ' + (off > 0 ? '+' : '') + off + ' ms', off, dx: 0, dy: 0, follow: false });
  for (const n of DIAMETERS) for (const [name, [dx, dy]] of Object.entries(DIRECTIONS))
    rows.push({ row: 'pos ' + n + ' D ' + name, off: 0, dx: dx * n, dy: dy * n, follow: false });
  // Extra (not on the sheet): the tap on the ball where it is drawn at the tap moment, early or late.
  for (const off of TIMING_MS) rows.push({ row: 'follow ' + (off > 0 ? '+' : '') + off + ' ms', off, dx: 0, dy: 0, follow: true });
  return rows;
}
const fmt = (x, n = 1) => x == null ? '-' : (+x).toFixed(n);
function summarize(taps, calib) {
  const out = [];
  const say = s => out.push(s);
  const pitches = new Set(taps.map(t => t.key)).size;
  say('Count contact probe (build-10), ' + new Date().toISOString());
  say('Levels ' + LEVEL_KEYS.join(',') + ', ' + PER_LEVEL + ' pitches each, camera(s) ' + CAMERAS.join(',') + ', phone ' +
    PHONE.join('x') + ', seed ' + SEED + '; ' + pitches + ' pitch x camera cases, ' + taps.length + ' taps.');
  say('Every tap: CDP Input.dispatchTouchEvent at the computed client point with an explicit time stamp; the pitch clock');
  say('held by shoot.mjs kit. "contact" = Contact.resolve returned contact:true (in play, foul, or foul tip).');
  say('Rows: "time" = ideal position, tap off in time; "pos" = ideal time, tap off on screen by n ball diameters (D, the');
  say('ball at the crossing); "follow" (extra) = tap on the ball where it is drawn at the tap moment (past the mitt time');
  say('the ball rests in the mitt). "in area" = pitches whose crossing is inside inTouchArea.');
  say('Time-stamp calibration (page event.timeStamp minus requested, ms): ' + calib.map(c => c.map(b => b.toFixed(2)).join(' ')).join(' | '));
  const stampErr = taps.filter(t => t.event).map(t => t.event.stamp - t.prep.T);
  say('Realized stamp error over all taps (ms): min ' + fmt(Math.min(...stampErr), 2) + ' max ' + fmt(Math.max(...stampErr), 2) +
    ' (' + stampErr.length + ' events of ' + taps.length + ' taps)');
  const targets = {};
  for (const t of taps) { const k = t.event ? t.event.target + '/' + t.event.type : 'no event'; targets[k] = (targets[k] || 0) + 1; }
  say('pointerdown target/pointerType: ' + JSON.stringify(targets));
  say('');
  const rows = [...new Set(taps.map(t => t.row))];
  say(['row', 'taps', 'swung', 'contact', 'rate', 'rate(in area)', 'in_play', 'foul', 'tip', 'whiff:time', 'whiff:dist', 'no swing:off canvas', 'no swing:on canvas', 'dt_ms range', 'aim in range'].join('\t'));
  for (const r of rows) {
    const T = taps.filter(t => t.row === r), area = T.filter(t => t.prep.crossingInTouchArea);
    const sw = T.filter(t => t.swung), con = T.filter(t => t.contact);
    const k = kind => T.filter(t => t.contact && t.kind === kind).length;
    const dts = sw.map(t => t.dt_ms), aims = sw.map(t => t.aimIn);
    say([r, T.length, sw.length, con.length, fmt(100 * con.length / T.length) + '%',
      fmt(100 * area.filter(t => t.contact).length / Math.max(area.length, 1)) + '% of ' + area.length,
      k('in_play'), k('foul'), k('swinging_strike'),
      sw.filter(t => !t.contact && t.timeFail).length, sw.filter(t => !t.contact && t.distFail).length,
      T.filter(t => !t.swung && t.event?.target !== 'field').length, T.filter(t => !t.swung && t.event?.target === 'field').length,
      dts.length ? fmt(Math.min(...dts), 2) + '..' + fmt(Math.max(...dts), 2) : '-',
      aims.length ? fmt(Math.min(...aims), 2) + '..' + fmt(Math.max(...aims), 2) : '-'].join('\t'));
  }
  say('');
  say('Ideal taps that did not connect (time test |dt| > 60 ms, distance test |d| > reach):');
  const bad = taps.filter(t => t.row === 'ideal' && !t.contact);
  if (!bad.length) say('  none');
  for (const t of bad) say('  ' + t.key + ' ' + JSON.stringify(t.pitch) + ' swung ' + t.swung + (t.swung ? ' dt ' + fmt(t.dt_ms, 3) +
    ' ms (over by ' + fmt(Math.abs(t.dt_ms) - 60, 3) + '), d ' + fmt(t.d_m * 39.37, 3) + ' in vs reach ' + fmt(t.reach_m && t.reach_m * 39.37, 3) +
    ' in, u ' + fmt(t.u, 3) : ' (no swing: event ' + JSON.stringify(t.event) + ', crossing in touch area ' + t.prep.crossingInTouchArea + ')'));
  const ideal = taps.filter(t => t.row === 'ideal');
  say('');
  say('Ideal taps: worst |dt| ' + fmt(Math.max(...ideal.filter(t => t.swung).map(t => Math.abs(t.dt_ms))), 4) + ' ms, worst aim error ' +
    fmt(Math.max(...ideal.filter(t => t.swung).map(t => t.aimIn)), 4) + ' in, worst |u| ' + fmt(Math.max(...ideal.filter(t => t.swung).map(t => t.u)), 4) +
    '; reach seen ' + [...new Set(taps.filter(t => t.reach_m).map(t => (t.reach_m * 39.37).toFixed(3)))].join(',') + ' in');
  const Ds = ideal.map(t => t.prep.D);
  say('Ball diameter on screen at the crossing: ' + fmt(Math.min(...Ds), 2) + '..' + fmt(Math.max(...Ds), 2) + ' CSS px');
  say('Field canvas boxes [left, top, width, height] CSS px: ' + [...new Set(ideal.map(t => t.prep.box.map(v => v.toFixed(1)).join(',')))].join(' | '));
  const ys = ideal.map(t => t.prep.screen[1]);
  say('Ideal tap screen y in the field: ' + fmt(Math.min(...ys)) + '..' + fmt(Math.max(...ys)) + ' px');
  const mix = {};
  for (const t of ideal) { const k = t.pitch.level + ' ' + t.pitch.name; mix[k] = (mix[k] || 0) + 1; }
  say('Pitch mix (ideal row, per camera): ' + JSON.stringify(mix));
  say('Ideal crossings outside the touch area: ' + ideal.filter(t => !t.prep.crossingInTouchArea).length + ' of ' + ideal.length);
  return out.join('\n') + '\n';
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
mkdirSync('build-10', { recursive: true });
const jsonl = 'build-10/probe-run-' + stamp + '.jsonl';
try {
  for (let i = 0; i < 100 && !log.includes('DevTools listening'); i++) await sleep(100);
  const base = log.match(/ws:\/\/([^/]+)\//)[1];
  const targets = await (await fetch('http://' + base + '/json/list')).json();
  ws = new WebSocket(targets.find(x => x.type === 'page').webSocketDebuggerUrl);
  ws.onmessage = e => {
    const { id, result, error, method, params } = JSON.parse(e.data);
    if (id) { const p = waiting.get(id); waiting.delete(id); error ? p.no(Error(error.message)) : p.ok(result); }
    else if (method === 'Runtime.exceptionThrown') { pageErrors++; console.error(JSON.stringify(params).slice(0, 800)); }
  };
  await once(ws, 'open');
  await call('Page.enable'); await call('Runtime.enable');
  const hook = proofHook();
  server = createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(readFileSync('index.html', 'utf8').replace(HOOK, hook));
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const [w, h, dpr] = PHONE;
  await call('Emulation.setDeviceMetricsOverride', { width: w, height: h, mobile: true, deviceScaleFactor: dpr });
  await call('Emulation.setTouchEmulationEnabled', { enabled: true });
  const root = 'http://127.0.0.1:' + server.address().port + '/proof/';
  const taps = [], calib = [], rows = tapRows();
  writeFileSync(jsonl, '');
  for (const lvl of LEVEL_KEYS) {
    await load(root + '?level=' + lvl + '&seed=' + SEED);
    const mix = await evaluate('(' + pitchMix.toString() + ')(' + PER_LEVEL + ')');
    for (const cam of CAMERAS) {
      await load(root + '?level=' + lvl + '&seed=' + SEED + '&cam=' + cam);
      const biases = await calibrate();
      calib.push(biases);
      const bias = biases.reduce((a, b) => a + b, 0) / biases.length;
      for (const [i, pitch] of mix.entries()) {
        for (const r of rows) {
          const prep = await run(prepareTap, pitch, r.off, r.dx, r.dy, r.follow);
          await touch(prep.x, prep.y, prep.T, prep.origin, bias);
          const got = await run(readTap);
          if (got.phase !== 'review') throw Error('Pitch did not end: ' + got.phase);
          const tap = { key: lvl + '/' + cam + '/' + i, row: r.row, pitch: { level: lvl, ...pitch }, prep, ...got };
          taps.push(tap);
          writeFileSync(jsonl, JSON.stringify(tap) + '\n', { flag: 'a' });
        }
        console.log(lvl, cam, 'pitch', i + 1, 'of', mix.length, 'ideal:', taps.filter(t => t.key === lvl + '/' + cam + '/' + i && t.row === 'ideal')[0].kind);
      }
    }
  }
  const text = summarize(taps, calib) + 'Page exceptions: ' + pageErrors + '\nRaw taps: ' + jsonl + '\n';
  writeFileSync('build-10/probe-results.txt', text);
  console.log(text);
} finally {
  server?.close();
  if (ws?.readyState === 1) await Promise.race([call('Browser.close').catch(() => {}), sleep(750)]);
  else chrome.kill();
  if (chrome.exitCode == null) await Promise.race([once(chrome, 'exit'), sleep(5000)]);
  ws?.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
}

// node contact-probe.mjs [levels=youth,13u,hs,mlb] [pitches per level=30] [cameras=A] [sweep]
// node contact-probe.mjs --lab build-62/lab/touch-cases.json   replay current-model lab rows with real touches
// MEASUREMENT ONLY (build-10 count-probe, SHEET-10): does a perfect tap connect, and how fast does contact fall off as
// the tap drifts in time or on screen? The page's contact test is Tin League's hit oval: a swing misses when |dt| is
// past the FOUL window at the crossing (`Contact.foul_window`, 63-90 ms) or the ball is outside the slid oval's taper
// (`oval.hit` false). `sweep` replaces the rows by one ideal tap per pitch per location cell (SWEEP_CELLS).
// Every tap is a real touch sent through Chrome's input pipeline
// (CDP Input.dispatchTouchEvent: hit test, a press held HELD_MS and let go on the canvas, the page's own letGo), never a call into
// Contact. The pitch clock is held by shoot.mjs's `kit` (frames stepped by hand), and each touch carries an explicit
// time stamp, so the tap's time is exact while the page's input path is the player's.
// Reused from shoot.mjs by its text (it runs Chrome when imported and exports nothing): the Chrome executable and flags,
// the proof hook, `pageKit` and the PHONE screen. The CDP glue below is this probe's own.
// Writes build-10/probe-results-oval.txt (sweep: build-10/sweep-results.txt) and build-10/probe-run-<stamp>.jsonl (one
// line per tap).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { once } from 'node:events';
import { extname, resolve, sep } from 'node:path';
import { createServer } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { readText } from './read-text.mjs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const [LEVEL_ARG = 'youth,13u,hs,mlb', PER_LEVEL_ARG = '30', CAMERA_ARG = 'A', MODE_ARG = ''] = process.argv.slice(2);
if (LEVEL_ARG === '--lab' && !process.argv[3]) throw Error('Use --lab build-62/lab/touch-cases.json');
const LAB = LEVEL_ARG === '--lab' ? JSON.parse(readFileSync(PER_LEVEL_ARG, 'utf8')) : null;
const LEVEL_KEYS = LEVEL_ARG.split(','), PER_LEVEL = +PER_LEVEL_ARG, CAMERAS = CAMERA_ARG.split(',');
const SWEEP = MODE_ARG === 'sweep';
const SEED = 'contact-probe';
// The sheet's rows: timing offsets (ms, position ideal) and screen offsets (ball diameters, time ideal).
const TIMING_MS = [-80, -60, -45, -30, -20, -10, 10, 20, 30, 45, 60, 80];
const DIAMETERS = [0.5, 1, 2, 3, 4];
const DIRECTIONS = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
// SHEET-10: each window edge 1 ms either side, never on it: the old 60 ms edge, the ideal-tap slide edge 52.5 ms, the
// late gate 90 ms ("time" rows only).
const EDGE_MS = [-61, -59, -53, -52, 52, 53, 59, 61, 89, 91];
// The late gate's rows: +89 swings wherever the ideal tap swings, +91 never swings.
const GATE_IN_ROW = 'time ' + msLabel(89), GATE_OUT_ROW = 'time ' + msLabel(91);
// The location sweep (plan-10 "Location sweep"): where the ball crosses, and the plan's prediction and Tin League's
// measured contact rate (aim_modes.gd:332-340) beside each. `zone`: [x, y] in the pitch frame (half widths, half
// heights, + low); `off`: inches outside the plate's edge at the zone's middle height, the side alternating by pitch;
// `below` / `above`: inches under the zone's bottom / over its top, over the plate's middle.
const ZONE_CELL = { predicted: '40/40 contact', tin: '82.5-85%' };
const SWEEP_CELLS = [
  ...[-0.5, 0.5].flatMap(y => [-0.8, -0.4, 0, 0.4, 0.8].map(x => ({ name: 'zone ' + x + ',' + y, zone: [x, y], ...ZONE_CELL }))),
  { name: 'off 1.3 in', off: 1.3, predicted: '40/40, in play (dx 0.196)', tin: '82.5%' },
  { name: 'off 4.2 in', off: 4.2, predicted: '40/40, in play (dx 0.633)', tin: '85.0%' },
  { name: 'below 3.3 in', below: 3.3, predicted: '40/40 contact, all foul back (dy -0.858)', tin: '70.0%' },
  { name: 'below 3.7 in', below: 3.7, predicted: 'foul tip (dy -0.962)', tin: '-' },
  { name: 'below 4.0 in', below: 4.0, predicted: 'miss (dy -1.040)', tin: '-' },
  { name: 'below 5.0 in', below: 5.0, predicted: 'miss (dy -1.300)', tin: '-' },
  { name: 'below 8.7 in', below: 8.7, predicted: 'no swing: outside the touch area', tin: '0.0%' },
  { name: 'above 3.2 in', above: 3.2, predicted: '40/40 contact, foul back (dy 0.832)', tin: '75.0%' },
  { name: 'above 3.3 in', above: 3.3, predicted: '40/40 contact, foul back (dy 0.858)', tin: '-' },
  { name: 'above 8.7 in', above: 8.7, predicted: 'no swing (touch area)', tin: '0.0%' },
];
// A realized crossing farther than this from its cell's target is listed.
const SWEEP_TARGET_TOL_IN = 0.2;

// ---- Reused from shoot.mjs's text ----
const SHOOT = readText('shoot.mjs');
const cut = name => {
  const i = SHOOT.indexOf('function ' + name + '(');
  if (i < 0) throw Error('shoot.mjs has no function ' + name);
  return SHOOT.slice(i, SHOOT.indexOf('\n}\n', i) + 2);
};
const HOOK = 'document.body.dataset.loaded=';
function proofHook() {
  const lines = SHOOT.split('\n'), at = lines.findIndex(l => l.includes("path==='/proof/' ? source.replace"));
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
// Records every pointerup the page receives (capture phase, before letGo): the swing's real event.
function installRecorder() {
  window.probe = { last: null };
  addEventListener('pointerup', e => {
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
// The row's `offMs` is the judged contact's offset, so the tap goes CONTACT_POSE_MS before it (SHEET-11).
function prepareTap(pitch, offMs, dxD, dyD, follow) {
  const { game, RELEASE, LATE_TAP_MS, PITCH_TYPES, screen, pitchAt, baseball, inTouchArea, TL, L, zoneOf, pitchXY,
    CONTACT_POSE_MS } = proof;
  const p = window.probe.nextPitch();
  Object.assign(p, { type: PITCH_TYPES.find(t => t.kind === pitch.kind), x: pitch.x, y: pitch.y, speed: pitch.speed,
    inZone: pitch.inZone });
  kit.step(p.windupAt + 1000 * RELEASE * p.stretch + .01);
  if (game.phase !== 'flight') throw Error('No flight: ' + game.phase);
  const elapsed = p.flightMs + offMs - CONTACT_POSE_MS;
  const shown = Math.min(elapsed, p.flightMs + LATE_TAP_MS - .5);
  if (shown > 0) kit.step(p.releaseAt + shown * p.stretch);
  const at = follow ? pitchAt(p, elapsed) : p.crossing.clone();
  const s = screen(at), r = baseball.geometry.parameters.radius;
  // The ball's diameter on screen at the crossing: the unit of the position offsets.
  const c = screen(p.crossing), D = 2 * (screen(p.crossing.clone().setX(p.crossing.x + r)).x - c.x);
  const box = field.getBoundingClientRect();
  const x = box.left + s.x + dxD * D, y = box.top + s.y + dyD * D;
  window.probe.last = null;
  // The crossing in the pitch frame (half widths, half heights, + low), for the sweep's report.
  const cross = pitchXY(TL.Pitch.zone_cell(p.crossing.x, p.crossing.y, zoneOf(L)));
  return { x, y, T: p.releaseAt + elapsed * p.stretch, origin: performance.timeOrigin, D, flightMs: p.flightMs,
    crossingInTouchArea: inTouchArea(p.crossing), atPoint: document.elementFromPoint(x, y)?.id ?? null,
    box: [box.left, box.top, box.width, box.height], screen: [s.x, s.y],
    crossing: [p.crossing.x, p.crossing.y, p.crossing.z], crossingXY: [cross.x, cross.y], ball: [at.x, at.y, at.z] };
}
// A sweep cell's pitch: `pitch` with its x / y moved so the ball crosses on the cell (`side` +1 / -1 for the `off`
// cells), converted from metres on the level's zone, and its call made again; `target` is the cell's crossing, m,
// and `mToIn` the page's inch for the report.
function sweepPitch(pitch, cell, side) {
  const { TL, L, zoneOf, inCallZone, plateTarget, pitchXY } = proof;
  const mToIn = TL.Units.M_TO_IN, m = 1 / mToIn, zone = zoneOf(L);
  const mid = plateTarget({ x: 0, y: 0 }, L).y;
  const cellAt = cell.zone && plateTarget({ x: cell.zone[0], y: cell.zone[1] }, L);
  const target = cell.zone ? [cellAt.x, cellAt.y]
    : cell.off != null ? [side * (zone.half_width + cell.off * m), mid]
    : [0, cell.below != null ? zone.bottom - cell.below * m : zone.top + cell.above * m];
  const at = pitchXY(TL.Pitch.zone_cell(target[0], target[1], zone));
  return { ...pitch, ...at, inZone: inCallZone(at, L), target, zone: [zone.half_width, zone.bottom, zone.top], mToIn };
}
// What the tap did: the page's own swing (if any), its oval read and failed test, and the pitch played out to review.
function readTap() {
  const { game, TL, LATE_TAP_MS } = proof;
  const p = game.pitch, s = game.swing, ev = window.probe.last;
  const out = { event: ev, swung: !!s };
  if (s) {
    const c = s.contact, at = TL.Contact.at_plate(p.path);
    const window_ms = TL.Contact.MS_PER_S * TL.Contact.foul_window(at.p.x);
    Object.assign(out, { kind: c.kind, contact: c.contact, dt_ms: c.dt_ms, timing_miss: c.timing_miss,
      off: [c.oval.off.x, c.oval.off.y], taper: c.oval.taper, onBarrel: c.oval.onBarrel, sweet: c.oval.sweet,
      slide_m: c.oval.slide_m, timingMs: s.timingMs, aimIn: s.aimIn, point: [s.point.x, s.point.y, s.point.z],
      window_ms, timeFail: Math.abs(c.dt_ms) > window_ms, distFail: !c.oval.hit });
  }
  const end = game.play ? p.releaseAt + 1000 * game.play.t_end * p.stretch + 1
    : p.releaseAt + (p.flightMs + LATE_TAP_MS) * p.stretch + 1;
  kit.step(end);
  out.phase = game.phase;
  out.result = result.textContent;
  return out;
}

function prepareLab(test, baseline, release) {
  const { game, order, seatBatter, inCallZone, throwPitch, screen, THREE, RELEASE, CONTACT_POSE_MS } = proof;
  const { input, pitch, point } = test;
  const controls = document.getElementById('batting-controls');
  controls.value = input.control;
  controls.onchange();
  order.pinned = { ...baseline, contact: input.contact, power: input.power };
  seatBatter();
  if (input.control === 'tap') {
    document.getElementById('approach-pill').click();
    document.querySelector(`#approach-menu [data-swing="${input.swing}"]`).click();
  }
  const p = window.probe.nextPitch();
  Object.assign(p, pitch, { inZone: inCallZone(pitch) });
  kit.step(p.windupAt + 1000 * RELEASE + 0.01);
  if (game.phase !== 'flight') throw Error('No flight for ' + test.id);
  // Keep the same release and landing target in Node and Chrome. The input and play paths still run through the page.
  throwPitch(p, new THREE.Vector3(...release));
  const elapsed = p.flightMs + input.timing - CONTACT_POSE_MS;
  const T = p.releaseAt + elapsed * p.stretch;
  kit.step(T);
  const target = input.control === 'hold' ? p.crossing : new THREE.Vector3(...point);
  const s = screen(target), box = field.getBoundingClientRect();
  const x = box.left + s.x, y = box.top + s.y;
  if (document.elementFromPoint(x, y) !== field) throw Error('Touch does not hit the field: ' + test.id);
  window.probe.last = null;
  return { x, y, T, origin: performance.timeOrigin };
}

function readLab() {
  const { game, TL, FT } = proof;
  const { swing, play } = game, c = swing?.contact;
  const call = !c ? 'take' : !c.contact ? 'miss' : !play || play.ruling === TL.Play.FOUL ? 'foul' : 'fair';
  const scoring = call !== 'fair' ? undefined : play.ruling === TL.Play.ERROR ? 'unresolved' : !play.hit ? 'out'
    : play.scoring === 'home_run' ? 'hr' : [null, 'single', 'double', 'triple'][play.bases];
  const carry = call === 'fair' ? TL.Launch.carry_of_state(c.state) / FT : undefined;
  kit.finish();
  return { call, scoring, carry, contact: c?.contact ?? false, kind: c?.kind ?? null,
    bat_mph: c?.bat_mph ?? null, exit_mph: c?.exit_mph ?? null, launch_deg: c?.launch_deg ?? null,
    spray_deg: c?.spray_deg ?? null, dt_ms: c?.dt_ms ?? null, swing: swing?.choice,
    point: swing && [swing.point.x, swing.point.y, swing.point.z],
    phase: game.phase, pointer: window.probe.last, shown: game.result?.text };
}

async function replayLab(root) {
  let failures = 0;
  const tolerances = { carry: 5, bat_mph: 0.1, exit_mph: 1, launch_deg: 1, spray_deg: 1 };
  for (const test of LAB.cases) {
    await load(`${root}&mode=live&level=mlb&seed=${encodeURIComponent(LAB.seed)}&cam=A`);
    const biases = await calibrate(), bias = biases.reduce((a, b) => a + b) / biases.length;
    const prep = await run(prepareLab, test, LAB.baseline, LAB.release);
    const holding = test.input.control === 'hold';
    const held = holding ? test.heldMs : 40;
    await touch(prep.x, prep.y, prep.T + (holding ? 0 : held), prep.origin, bias, held);
    const got = await run(readLab);
    const wrong = Object.entries(test.expected).filter(([key, want]) => typeof want === 'number'
      ? typeof got[key] !== 'number' || Math.abs(got[key] - want) > tolerances[key]
      : got[key] !== want).map(([key]) => key);
    if (got.phase !== 'review') wrong.push('phase');
    if (got.pointer?.type !== 'touch' || !got.pointer.primary) wrong.push('pointer');
    if (test.expected.call !== 'take' && (got.swing !== test.input.swing || typeof got.dt_ms !== 'number'
      || Math.abs(got.dt_ms - test.input.timing) > 0.3)) wrong.push('swing/timing');
    if (test.expected.call !== 'take' && (!got.point || Math.hypot(...got.point.map((n, i) => n - test.point[i]))
      > (holding ? 1e-6 : 0.01))) wrong.push('aim');
    failures += Number(wrong.length > 0);
    console.log(JSON.stringify({ id: test.id, pass: wrong.length === 0, wrong, expected: test.expected, got }));
  }
  console.log(`${LAB.cases.length - failures}/${LAB.cases.length} lab touches matched; ${pageErrors} page exceptions`);
  if (failures || pageErrors) process.exitCode = 1;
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
// How long each touch is held, ms: a normal swing (page/blocks/hold.js).
const HELD_MS = 300;
// A touch at client (x, y) let go at the page time stamp T (ms after timeOrigin), corrected by the measured bias.
async function touch(x, y, T, origin, biasMs, heldMs = HELD_MS) {
  const timestamp = (origin + T - biasMs) / 1000;
  await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp: timestamp - heldMs / 1000 });
  await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp });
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
    if (!ev) throw Error('Calibration touch reached no pointerup');
    biases.push(ev.stamp - (now + 300));
  }
  return biases;
}

// ---- The probe ----
// A timing offset's row label tail: "+10 ms", "-60 ms".
function msLabel(off) {
  return (off > 0 ? '+' : '') + off + ' ms';
}
function tapRows() {
  if (SWEEP) return SWEEP_CELLS.map(cell => ({ row: 'sweep ' + cell.name, off: 0, dx: 0, dy: 0, follow: false, cell }));
  const rows = [{ row: 'ideal', off: 0, dx: 0, dy: 0, follow: false }];
  for (const off of [...TIMING_MS, ...EDGE_MS].sort((a, b) => a - b))
    rows.push({ row: 'time ' + msLabel(off), off, dx: 0, dy: 0, follow: false });
  for (const n of DIAMETERS) for (const [name, [dx, dy]] of Object.entries(DIRECTIONS))
    rows.push({ row: 'pos ' + n + ' D ' + name, off: 0, dx: dx * n, dy: dy * n, follow: false });
  // Extra (not on the sheet): the tap on the ball where it is drawn at the tap moment, early or late.
  for (const off of TIMING_MS) rows.push({ row: 'follow ' + msLabel(off), off, dx: 0, dy: 0, follow: true });
  return rows;
}
const fmt = (x, n = 1) => x == null ? '-' : (+x).toFixed(n);
const range = (xs, n) => xs.length ? fmt(Math.min(...xs), n) + '..' + fmt(Math.max(...xs), n) : '-';
// The lines both outputs open with: the run, the touch path, the time-stamp calibration and the pointerup targets.
function header(taps, calib, title) {
  const out = [];
  const say = s => out.push(s);
  const pitches = new Set(taps.map(t => t.key)).size;
  say('Count contact probe (SHEET-10 oval)' + title + ', ' + new Date().toISOString());
  say('Levels ' + LEVEL_KEYS.join(',') + ', ' + PER_LEVEL + ' pitches each, camera(s) ' + CAMERAS.join(',') + ', phone ' +
    PHONE.join('x') + ', seed ' + SEED + '; ' + pitches + ' pitch x camera cases, ' + taps.length + ' taps.');
  say('Every tap: CDP Input.dispatchTouchEvent at the computed client point with an explicit time stamp; the pitch clock');
  say('held by shoot.mjs kit. "contact" = Contact.resolve returned contact:true (in play, foul, or foul tip).');
  say('Time-stamp calibration (page event.timeStamp minus requested, ms): ' + calib.map(c => c.map(b => b.toFixed(2)).join(' ')).join(' | '));
  const stampErr = taps.filter(t => t.event).map(t => t.event.stamp - t.prep.T);
  say('Realized stamp error over all taps (ms): min ' + fmt(Math.min(...stampErr), 2) + ' max ' + fmt(Math.max(...stampErr), 2) +
    ' (' + stampErr.length + ' events of ' + taps.length + ' taps)');
  const targets = {};
  for (const t of taps) { const k = t.event ? t.event.target + '/' + t.event.type : 'no event'; targets[k] = (targets[k] || 0) + 1; }
  say('pointerup target/pointerType: ' + JSON.stringify(targets));
  say('');
  return out;
}
// A row's outcome counts: swung, contact by kind, and the swung misses.
function counts(T) {
  const sw = T.filter(t => t.swung), con = T.filter(t => t.contact);
  const k = kind => con.filter(t => t.kind === kind).length;
  return { sw, con, in_play: k('in_play'), foul: k('foul'), tip: k('swinging_strike'), miss: sw.length - con.length };
}
function summarize(taps, calib) {
  const out = header(taps, calib, '');
  const say = s => out.push(s);
  say('Rows: "time" = ideal position, tap off in time; "pos" = ideal time, tap off on screen by n ball diameters (D, the');
  say('ball at the crossing); "follow" (extra) = tap on the ball where it is drawn at the tap moment (past the mitt time');
  say('the ball rests in the mitt). "in area" = pitches whose crossing is inside inTouchArea. "whiff:time" = |dt| past');
  say('the FOUL window at the crossing; "whiff:dist" = the ball outside the slid oval\'s taper (both can hold).');
  say('');
  const rows = [...new Set(taps.map(t => t.row))];
  say(['row', 'taps', 'swung', 'contact', 'rate', 'rate(in area)', 'in_play', 'foul', 'tip', 'whiff:time', 'whiff:dist', 'no swing:off canvas', 'no swing:on canvas', 'dt_ms range', 'aim in range'].join('\t'));
  for (const r of rows) {
    const T = taps.filter(t => t.row === r), area = T.filter(t => t.prep.crossingInTouchArea);
    const { sw, con, in_play, foul, tip } = counts(T);
    say([r, T.length, sw.length, con.length, fmt(100 * con.length / T.length) + '%',
      fmt(100 * area.filter(t => t.contact).length / Math.max(area.length, 1)) + '% of ' + area.length,
      in_play, foul, tip,
      sw.filter(t => !t.contact && t.timeFail).length, sw.filter(t => !t.contact && t.distFail).length,
      T.filter(t => !t.swung && t.event?.target !== 'field').length, T.filter(t => !t.swung && t.event?.target === 'field').length,
      range(sw.map(t => t.dt_ms), 2), range(sw.map(t => t.aimIn), 2)].join('\t'));
  }
  say('');
  say('Ideal taps that did not connect (time test |dt| > the FOUL window at the crossing, oval test: the ball outside the');
  say('slid oval\'s taper; off = the ball from the oval centre in oval radii):');
  const bad = taps.filter(t => t.row === 'ideal' && !t.contact);
  if (!bad.length) say('  none');
  for (const t of bad) say('  ' + t.key + ' ' + JSON.stringify(t.pitch) + ' swung ' + t.swung + (t.swung ? ' dt ' + fmt(t.dt_ms, 3) +
    ' ms (window ' + fmt(t.window_ms, 3) + ' ms), off ' + t.off.map(v => fmt(v, 3)).join(',') + ', taper ' + fmt(t.taper, 3) +
    ', timeFail ' + t.timeFail + ', distFail ' + t.distFail + ', timing_miss ' + t.timing_miss
    : ' (no swing: event ' + JSON.stringify(t.event) + ', crossing in touch area ' + t.prep.crossingInTouchArea + ')'));
  const ideal = taps.filter(t => t.row === 'ideal'), idealSw = ideal.filter(t => t.swung);
  say('');
  say('Ideal taps: worst |dt| ' + fmt(Math.max(...idealSw.map(t => Math.abs(t.dt_ms))), 4) + ' ms, worst aim error ' +
    fmt(Math.max(...idealSw.map(t => t.aimIn)), 4) + ' in, worst |off| ' + fmt(Math.max(...idealSw.map(t => Math.hypot(...t.off))), 4) +
    ' oval radii; FOUL window seen ' + range(taps.filter(t => t.swung).map(t => t.window_ms), 3) + ' ms');
  const Ds = ideal.map(t => t.prep.D);
  say('Ball diameter on screen at the crossing: ' + fmt(Math.min(...Ds), 2) + '..' + fmt(Math.max(...Ds), 2) + ' CSS px');
  say('Field canvas boxes [left, top, width, height] CSS px: ' + [...new Set(ideal.map(t => t.prep.box.map(v => v.toFixed(1)).join(',')))].join(' | '));
  const ys = ideal.map(t => t.prep.screen[1]);
  say('Ideal tap screen y in the field: ' + fmt(Math.min(...ys)) + '..' + fmt(Math.max(...ys)) + ' px');
  const mix = {};
  for (const t of ideal) { const k = t.pitch.level + ' ' + t.pitch.name; mix[k] = (mix[k] || 0) + 1; }
  say('Pitch mix (ideal row, per camera): ' + JSON.stringify(mix));
  say('Ideal crossings outside the touch area: ' + ideal.filter(t => !t.prep.crossingInTouchArea).length + ' of ' + ideal.length);
  say('');
  const swung = row => taps.filter(t => t.row === row && t.swung).length;
  const gateIn = swung(GATE_IN_ROW), gateOut = swung(GATE_OUT_ROW);
  const gate = [gateIn === idealSw.length, gateOut === 0];
  say('LATE GATE +89: swung ' + gateIn + ' of ideal swung ' + idealSw.length + ' ' + (gate[0] ? 'PASS' : 'FAIL'));
  say('LATE GATE +91: swung ' + gateOut + ' ' + (gate[1] ? 'PASS' : 'FAIL'));
  return { text: out.join('\n') + '\n', pass: gate.every(Boolean) };
}
// The sweep's table: per cell the outcomes, the realized crossing against the cell's target, and the plan's
// prediction and Tin League's measured rate beside them.
function summarizeSweep(taps, calib) {
  const out = header(taps, calib, ', location sweep');
  const say = s => out.push(s);
  say('One ideal tap (time 0, on the crossing) per pitch per cell; each pitch\'s x / y forced so it crosses on the cell.');
  say('"realized" = the crossing as thrown, in the cell\'s own terms (in: inches off the plate / under the zone / over it;');
  say('zone: x, y in half widths / half heights, + low); "worst miss" = the farthest crossing from the cell\'s target, in.');
  say('');
  say(['cell', 'taps', 'swung', 'contact', 'in_play', 'foul', 'tip', 'miss', 'realized', 'worst miss in', 'predicted (plan)', 'Tin measured'].join('\t'));
  const far = [];
  for (const cell of SWEEP_CELLS) {
    const T = taps.filter(t => t.row === 'sweep ' + cell.name);
    const { sw, con, in_play, foul, tip, miss } = counts(T);
    const realized = T.map(t => {
      const [x, y] = t.prep.crossing, [hw, bottom, top] = t.pitch.zone;
      return cell.zone ? t.prep.crossingXY
        : [t.pitch.mToIn * (cell.off != null ? Math.abs(x) - hw : cell.below != null ? bottom - y : y - top)];
    });
    const misses = T.map(t => t.pitch.mToIn * (Math.hypot(t.prep.crossing[0] - t.pitch.target[0], t.prep.crossing[1] - t.pitch.target[1])));
    T.forEach((t, i) => { if (misses[i] > SWEEP_TARGET_TOL_IN) far.push(t.key + ' ' + cell.name + ' ' + fmt(misses[i], 3) + ' in'); });
    const shown = cell.zone ? 'x ' + range(realized.map(r => r[0]), 3) + ' y ' + range(realized.map(r => r[1]), 3)
      : range(realized.map(r => r[0]), 3) + ' in';
    say([cell.name, T.length, sw.length, con.length, in_play, foul, tip, miss, shown, fmt(Math.max(...misses), 3),
      cell.predicted, cell.tin].join('\t'));
  }
  say('');
  say('Cells whose realized crossing misses its target by > ' + SWEEP_TARGET_TOL_IN + ' in: ' + (far.length ? '' : 'none'));
  for (const f of far) say('  ' + f);
  return { text: out.join('\n') + '\n', pass: true };
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
if (!LAB) mkdirSync('build-10', { recursive: true });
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
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname !== '/proof/') {
      const file = resolve(decodeURIComponent(pathname).replace(/^\/proof\//, ''));
      if (!file.startsWith(resolve('.') + sep) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end();
      const type = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
      res.setHeader('Content-Type', type[extname(file)] ?? 'application/octet-stream');
      return res.end(readFileSync(file));
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(readFileSync('index.html', 'utf8').replace(HOOK, hook));
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const [w, h, dpr] = PHONE;
  await call('Emulation.setDeviceMetricsOverride', { width: w, height: h, mobile: true, deviceScaleFactor: dpr });
  await call('Emulation.setTouchEmulationEnabled', { enabled: true });
  // The Standard hitting: the probe reads the hit oval, and the lab's rows were made with it. Its taps are aimed by the finger.
  // The --lab hold cases were made when all of a hold's miss counted. Less of it does now, so they no longer match until they are made again.
  const root = 'http://127.0.0.1:' + server.address().port + '/proof/?contact=old&aim=tap';
  if (LAB) await replayLab(root);
  else {
  const taps = [], calib = [], rows = tapRows();
  writeFileSync(jsonl, '');
  for (const lvl of LEVEL_KEYS) {
    await load(root + '&level=' + lvl + '&seed=' + SEED);
    const mix = await evaluate('(' + pitchMix.toString() + ')(' + PER_LEVEL + ')');
    for (const cam of CAMERAS) {
      await load(root + '&level=' + lvl + '&seed=' + SEED + '&cam=' + cam);
      const biases = await calibrate();
      calib.push(biases);
      const bias = biases.reduce((a, b) => a + b, 0) / biases.length;
      for (const [i, pitch] of mix.entries()) {
        for (const r of rows) {
          const p = r.cell ? await run(sweepPitch, pitch, r.cell, i % 2 ? -1 : 1) : pitch;
          const prep = await run(prepareTap, p, r.off, r.dx, r.dy, r.follow);
          await touch(prep.x, prep.y, prep.T, prep.origin, bias);
          const got = await run(readTap);
          if (got.phase !== 'review') throw Error('Pitch did not end: ' + got.phase);
          const tap = { key: lvl + '/' + cam + '/' + i, row: r.row, pitch: { level: lvl, ...p }, prep, ...got };
          taps.push(tap);
          writeFileSync(jsonl, JSON.stringify(tap) + '\n', { flag: 'a' });
        }
        console.log(lvl, cam, 'pitch', i + 1, 'of', mix.length, rows[0].row + ':', taps.find(t => t.key === lvl + '/' + cam + '/' + i && t.row === rows[0].row).kind);
      }
    }
  }
  const { text, pass } = (SWEEP ? summarizeSweep : summarize)(taps, calib);
  const report = text + 'Page exceptions: ' + pageErrors + '\nRaw taps: ' + jsonl + '\n';
  writeFileSync(SWEEP ? 'build-10/sweep-results.txt' : 'build-10/probe-results-oval.txt', report);
  console.log(report);
  if (!pass) process.exitCode = 1;
  }
} finally {
  server?.close();
  if (ws?.readyState === 1) await Promise.race([call('Browser.close').catch(() => {}), sleep(750)]);
  else chrome.kill();
  if (chrome.exitCode == null) await Promise.race([once(chrome, 'exit'), sleep(5000)]);
  ws?.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
}

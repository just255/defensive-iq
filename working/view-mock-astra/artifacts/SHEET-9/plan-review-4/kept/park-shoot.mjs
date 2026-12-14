// SHEET-9 phase 1 preview shooter (the lead's harness, not shipped; phase 2 moves its views into shoot.mjs as the
// `home` shots and deletes this file). Builds the previews (park-preview-build.mjs), then in its OWN headless Chrome:
//   node park-shoot.mjs                 every view
//   node park-shoot.mjs home look       only views whose name starts with one of the words
//   node park-shoot.mjs --no-sandbox    words that start with `--` go to Chrome (Codex's sandbox needs --no-sandbox)
// Chrome: $CHROME if set (inside Codex's sandbox: CHROME=.proof-2/chrome-headless-shell-win64/chrome-headless-shell.exe),
// else the installed Chrome.
// Writes park-astra/<view>.png (the 3D canvas only), park-astra/numbers.json (per view the draw calls and triangles
// with the park-home group and on the baseline page, what the group changes, the H checks of plan-9.md) and, on a
// full run or with the word `geometry`, park-astra/geometry.json (the fixed numbers the design must fit). Exit 1 on any console error.
// Never touches a visible window. Extra views: park-astra/views.json, [{name, level, size: "phone"|"desktop",
// pos: [x,y,z], target: [x,y,z], fov}], in the plate frame (x to first base, y up, z from the plate's back point,
// + behind home).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { buildPreviews } from './park-preview-build.mjs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const OUT = 'park-astra/';
mkdirSync(OUT, { recursive: true });
const pages = buildPreviews();
const PHONE = [390, 844, 2], DESKTOP = [1280, 900, 1];
const words = process.argv.slice(2).filter(w => !w.startsWith('--'));
const chromeFlags = process.argv.slice(2).filter(w => w.startsWith('--'));

// The acceptance numbers of plan-9.md MUST-PLAN 1 (H1-H7), stated before building.
const LIMIT = Object.freeze({
  face: .01,             // H2: the backstop's field face (and which parts form it) and its width, m
  onGround: .05,         // H2: a padding part stands on the ground (its least y), m
  footEdge: .005,        // H1: how far a part may pass the footprint's edges (z = 0, abs(x) = halfWidth), m
  coverage: .99,         // H2: share of the backstop's width covered by the padding's field face
  clearance: 2,          // H3: Look-around default camera to any part, m
  meanChange: 40,        // H4: mean RGB change at the plate (the netting reads as see-through)
  calls: 8, triangles: 40000,          // H6: added in any view
  batCalls: 3, batTriangles: 3000,     // H6: added in the batting views A and B
});
const isBatting = name => /^[AB]-/.test(name);
const isLook = name => /^look-/.test(name);

// The center-field camera: on the line through home, CF_BACK of the wall's radius out, looking at the stand.
const CF_BACK = .78;
const fromCenterField = (y, targetY, targetBack) => ({
  pos: w => [0, y, -CF_BACK * w.wall], target: w => [0, targetY, w.bz + targetBack] });

// Each view: a page preset (A, B, L) or a placed camera, in the plate frame; `w.bz` is the level's backstop
// distance and `w.wall` its wall radius (m), both read from the patched page's own LEVELS (as are the level keys).
function views(levelKeys) {
  const list = [];
  for (const lv of levelKeys) {
    list.push({ name: 'A-' + lv, level: lv, preset: 'A', size: PHONE });
    list.push({ name: 'B-' + lv, level: lv, preset: 'B', size: PHONE });
    list.push({ name: 'look-' + lv, level: lv, preset: 'L', size: PHONE });
    list.push({ name: 'home-backstop-' + lv, level: lv, size: PHONE, fov: 34, ...fromCenterField(9, 7, 12) });
  }
  list.push({ name: 'home-stands', level: '13u', size: DESKTOP, fov: 30, ...fromCenterField(9, 8, 12) });
  list.push({ name: 'home-stands-youth', level: 'youth', size: DESKTOP, fov: 30, ...fromCenterField(9, 8, 12) });
  list.push({ name: 'home-press-box', level: '13u', size: DESKTOP, fov: 34,
    pos: () => [10, 14, -14], target: w => [0, 14, w.bz + 22] });
  list.push({ name: 'home-night', level: 'mlb', size: DESKTOP, fov: 40,
    pos: () => [-30, 3, -45], target: w => [0, 12, w.bz + 14] });
  list.push({ name: 'lookcf-13u', level: '13u', preset: 'L', azimuth: 180, size: PHONE });
  list.push({ name: 'lookcf-mlb', level: 'mlb', preset: 'L', azimuth: 180, size: PHONE });
  list.push({ name: 'lookfirst-13u', level: '13u', preset: 'L', azimuth: 90, size: PHONE });
  list.push({ name: 'looklow-13u', level: '13u', preset: 'L', polar: 'max', size: PHONE });
  list.push({ name: 'looklow-youth', level: 'youth', preset: 'L', polar: 'max', size: PHONE });
  list.push({ name: 'backstop-13u', level: '13u', size: DESKTOP, fov: 50,
    pos: () => [0, 1.7, -12], target: w => [0, 4, w.bz + 3] });
  list.push({ name: 'side-13u', level: '13u', size: DESKTOP, fov: 42,
    pos: () => [42, 16, -8], target: w => [0, 8, w.bz + 12] });
  if (existsSync(OUT + 'views.json')) {
    for (const v of JSON.parse(readFileSync(OUT + 'views.json', 'utf8'))) {
      list.push({ name: v.name, level: v.level, size: v.size === 'desktop' ? DESKTOP : PHONE, fov: v.fov || 40,
        pos: () => v.pos, target: () => v.target });
    }
  }
  return list;
}

// ---- headless Chrome over the DevTools protocol (its own profile folder, removed at the end) ----
const dir = mkdtempSync(resolve('.headless-park-'));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--remote-debugging-port=0', '--user-data-dir=' + dir, '--disable-background-networking', '--disable-breakpad',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-crash-reporter',
  '--disable-crashpad', '--disable-features=Crashpad', '--window-size=500,900', ...chromeFlags, 'about:blank'
], { windowsHide: true, env: { ...process.env, TEMP: dir, TMP: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
let log = '', seq = 0, errors = 0, ws;
chrome.stderr.on('data', c => log += c);
const waiting = new Map();
async function until(test, message) {
  for (let i = 0; i < 400; i++) {
    if (await test()) return;
    if (errors || chrome.exitCode != null) break;
    await sleep(75);
  }
  throw Error(message + '\n' + log.slice(-1200));
}
function call(method, params = {}) {
  return new Promise((accept, reject) => {
    const id = ++seq;
    waiting.set(id, { accept, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || JSON.stringify(r.exceptionDetails));
  return r.result.value;
}
const inPage = (fn, ...args) => evaluate('(' + fn + ')(' + args.map(a => JSON.stringify(a)).join(',') + ')');

// The one set of in-page helpers every check below uses; installed after each page load.
function installLib() {
  const P = window.parkPreview, { THREE, renderer, scene } = P, gl = renderer.getContext();
  const lib = {
    // Render the current view; the canvas pixels and the draw calls / triangles of that render.
    grab() {
      renderer.render(scene, P.camera);
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
      const { calls, triangles } = renderer.info.render;
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return { px, w, h, calls, triangles };
    },
    hash(px) {
      let h = 0;
      for (let i = 0; i < px.length; i += 4) h = (Math.imul(h, 31) + px[i] + px[i + 1] * 7 + px[i + 2] * 13) | 0;
      return h;
    },
    // fn(world matrix, geometry bounding box, object) for every drawn part under root: each instance of an
    // InstancedMesh with its own matrix, any other mesh, points or line once. The matrix is reused: use it at once.
    forEachPart(root, fn) {
      root.updateMatrixWorld(true);
      const m = new THREE.Matrix4();
      root.traverse(o => {
        if (!(o.isMesh || o.isPoints || o.isLine)) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const bb = o.geometry.boundingBox;
        if (o.isInstancedMesh) {
          for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); fn(m.premultiply(o.matrixWorld), bb, o); }
        } else fn(o.matrixWorld, bb, o);
      });
    },
    corners(m, bb) {
      const out = [];
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z])
        out.push(new THREE.Vector3(x, y, z).applyMatrix4(m));
      return out;
    },
    // Each part's axis-aligned box in the frame `toFrame` takes world points to.
    boxesIn(root, toFrame) {
      const boxes = [], mm = new THREE.Matrix4();
      lib.forEachPart(root, (m, bb) => boxes.push(new THREE.Box3().setFromPoints(lib.corners(mm.copy(m).premultiply(toFrame), bb))));
      return boxes;
    },
    // The least distance from world point p to any part's box: exact for a part whose matrix has no shear (the
    // nearest point is clamped in the part's own frame, where its box is axis-aligned).
    clearance(root, p) {
      const inv = new THREE.Matrix4(), q = new THREE.Vector3();
      let best = Infinity;
      lib.forEachPart(root, (m, bb) => {
        q.copy(p).applyMatrix4(inv.copy(m).invert()).clamp(bb.min, bb.max).applyMatrix4(m);
        best = Math.min(best, q.distanceTo(p));
      });
      return best;
    },
  };
  window.parkLib = lib;
  return true;
}

async function open(file, size) {
  const [width, height, dpr] = size;
  await call('Emulation.setDeviceMetricsOverride', { width, height, mobile: width < 600, deviceScaleFactor: dpr });
  const url = pathToFileURL(resolve(file)).href + '?level=13u';
  await call('Page.navigate', { url });
  await until(() => evaluate('document.body?.dataset.loaded==="true" && !!window.parkPreview'), 'not loaded: ' + file);
  await inPage(installLib);
}

// Each level's wall radius and backstop distance (m), from the patched page's own LEVELS.
function levelsM() {
  const P = window.parkPreview, out = {};
  for (const [key, L] of Object.entries(P.LEVELS)) {
    if (!(L.backstopFt > 0)) throw Error('LEVELS.' + key + ' has no backstopFt');
    out[key] = { wall: L.wallFt * P.FT, bz: L.backstopFt * P.FT };
  }
  return out;
}

// In the page: set the level and the view, render, return the numbers (the group, if any, shown).
function setView(spec) {
  const P = window.parkPreview, { THREE, camera, orbit } = P;
  const sel = document.getElementById('level');
  if (sel.value !== spec.level) { sel.value = spec.level; P.selectLevel(); }
  if (P.home) P.home.visible = true;
  if (P.overlay) P.overlay.style.visibility = spec.preset === 'A' || spec.preset === 'B' ? '' : 'hidden';
  if (spec.preset) {
    document.querySelector('[data-cam="' + spec.preset + '"]').click();
    if (spec.preset === 'L' && (spec.azimuth != null || spec.polar)) {
      const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
      const phi = spec.polar === 'max' ? orbit.maxPolarAngle : s.phi;
      const theta = spec.azimuth != null ? spec.azimuth * Math.PI / 180 : s.theta;
      camera.position.copy(orbit.target).add(new THREE.Vector3().setFromSphericalCoords(s.radius, phi, theta));
      orbit.update();
    }
  } else {
    const plate = P.PLATE_DEPTH, p = spec.pos, t = spec.target;
    camera.fov = spec.fov; camera.near = .5;
    camera.position.set(p[0], p[1], p[2] + plate);
    camera.up.set(0, 1, 0);
    camera.lookAt(t[0], t[1], t[2] + plate);
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  const g = parkLib.grab();
  parkLib.last = g.px;
  const c = camera.position;
  return { calls: g.calls, triangles: g.triangles, hash: parkLib.hash(g.px),
    camera: [c.x, c.y, c.z - P.PLATE_DEPTH].map(x => +x.toFixed(2)) };
}

// What the group adds to the last render (parkLib.last): every pixel it changes; the pixel hash with the group
// hidden (patchSame: it must equal the baseline page's); within 4 px of the plate and of a point 1.5 m over it (is
// the plate or the batter covered?) the pixels its SOLID parts change (everything but the mesh named NET) and the
// mean RGB change of the whole group there (the netting is seen through); the least distance from the camera to
// any part.
function homeEffect() {
  const NET = 'backstop-net';
  const P = window.parkPreview, { THREE, camera } = P, before = parkLib.last;
  const nets = [];
  P.home.traverse(o => { if (o.name === NET) nets.push(o); });
  nets.forEach(o => o.visible = false);
  const solid = parkLib.grab().px;
  nets.forEach(o => o.visible = true);
  P.home.visible = false;
  const { px: none, w, h } = parkLib.grab();
  P.home.visible = true;
  const differs = (a, i) => a[i] !== none[i] || a[i + 1] !== none[i + 1] || a[i + 2] !== none[i + 2];
  let n = 0;
  for (let i = 0; i < none.length; i += 4) if (differs(before, i)) n++;
  const near = [[0, 0.02, 0], [0, 1.5, 0]].map(([x, y, z]) => {
    const q = new THREE.Vector3(x, y, z + P.PLATE_DEPTH).project(camera);
    if (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1) return null;
    const cx = Math.round((q.x + 1) / 2 * w), cy = Math.round((q.y + 1) / 2 * h);
    let k = 0, change = 0, count = 0;
    for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const i = (y * w + x) * 4;
      if (differs(solid, i)) k++;
      change += (Math.abs(before[i] - none[i]) + Math.abs(before[i + 1] - none[i + 1]) + Math.abs(before[i + 2] - none[i + 2])) / 3;
      count++;
    }
    return { solid: k, meanChange: +(change / count).toFixed(1) };
  });
  return { pixels: n, hiddenHash: parkLib.hash(none), nets: nets.length, plate: near[0], over15m: near[1],
    cameraClearance: +parkLib.clearance(P.home, camera.position).toFixed(2) };
}

// H1/H2 (plan-9): the group's parts in its own frame. minZ / maxAbsX over every part; over the child group named
// `backstop` only: faceZ (its least z), width (its x extent) and faceCoverage, the share of [-halfWidth, halfWidth]
// covered by its parts that stand on the ground with their field face at z = 0 (the padding), `limit` = LIMIT.
function fit(limit) {
  const P = window.parkPreview, { THREE, home } = P, hw = P.TL.PlayCount.BACKSTOP.halfWidth;
  home.updateMatrixWorld(true);
  const toGroup = new THREE.Matrix4().copy(home.matrixWorld).invert();
  const all = parkLib.boxesIn(home, toGroup);
  const child = home.getObjectByName('backstop');
  const wall = child ? parkLib.boxesIn(child, toGroup) : [];
  const r = (x, d = 4) => +x.toFixed(d);
  const out = { parts: all.length, halfWidth: hw, backstopParts: wall.length,
    minZ: r(Math.min(...all.map(b => b.min.z))), maxAbsX: r(Math.max(...all.map(b => Math.max(-b.min.x, b.max.x)))) };
  if (!wall.length) return { ...out, faceZ: null, width: null, faceCoverage: 0 };
  const spans = wall.filter(b => Math.abs(b.min.z) <= limit.face && b.min.y <= limit.onGround)
    .map(b => [Math.max(-hw, b.min.x), Math.min(hw, b.max.x)]).filter(s => s[1] > s[0]).sort((a, b) => a[0] - b[0]);
  let covered = 0, end = -hw;
  for (const [a, b] of spans) { if (b > end) { covered += b - Math.max(a, end); end = b; } }
  return { ...out, faceZ: r(Math.min(...wall.map(b => b.min.z))),
    width: r(Math.max(...wall.map(b => b.max.x)) - Math.min(...wall.map(b => b.min.x))), faceCoverage: r(covered / (2 * hw)) };
}

// The numbers the design must fit, per level, in the plate frame (see geometry.json's own `notes`).
function geometry() {
  const P = window.parkPreview, { THREE, terraces, ground, orbit, camera } = P, out = {};
  const sel = document.getElementById('level');
  for (const key of Object.keys(P.LEVELS)) {
    sel.value = key; P.selectLevel();
    const L = P.LEVELS[key];
    // The first-base foul-line stands' corners (the color-shaded steelwork), plate frame.
    const pts = [];
    parkLib.forEachPart(terraces, (m, bb, o) => {
      if (!o.isInstancedMesh || !o.geometry.attributes.color) return;
      for (const c of parkLib.corners(m, bb)) {
        const z = c.z - P.PLATE_DEPTH;
        if (c.x > 0 && z >= -60) pts.push([c.x, c.y, z]);
      }
    });
    // Their near end: the least distance along the first-base line; then, within 1 m of it, the perpendicular
    // extent and the height.
    const along = Math.min(...pts.map(([x, , z]) => (x - z) / Math.SQRT2));
    const end = pts.filter(([x, , z]) => (x - z) / Math.SQRT2 <= along + 1);
    const perp = end.map(([x, , z]) => (x + z) / Math.SQRT2);
    ground.geometry.computeBoundingBox();
    const g = ground.geometry.boundingBox.clone().applyMatrix4(ground.matrixWorld);
    document.querySelector('[data-cam="L"]').click();
    const c0 = camera.position.clone();
    const s = new THREE.Spherical().setFromVector3(c0.clone().sub(orbit.target));
    const low = (r) => orbit.target.clone().add(new THREE.Vector3().setFromSphericalCoords(r, orbit.maxPolarAngle, 0));
    const f = v => [v.x, v.y, v.z - P.PLATE_DEPTH].map(x => +x.toFixed(2));
    out[key] = {
      backstopZ: +(L.backstopFt * P.FT).toFixed(4), wall: +(L.wallFt * P.FT).toFixed(3),
      foulStandsNearEndAlongLine: +along.toFixed(2),
      foulStandsPerpAtEnd: [Math.min(...perp), Math.max(...perp)].map(x => +x.toFixed(2)),
      foulStandsTopNearEnd: +Math.max(...end.map(p => p[1])).toFixed(2),
      turfBehindHomeEndsAtZ: +(g.max.z - P.PLATE_DEPTH).toFixed(2),
      lookDefaultCamera: f(c0), lookTarget: f(orbit.target),
      lookLowestAtDefaultDistance: f(low(s.radius)), lookLowestAtMaxDistance: f(low(orbit.maxDistance)),
    };
  }
  out.notes = 'Plate frame: x to first base, y up, z from the plate back point (+ behind home). The first-base foul ' +
    'stands start foulStandsNearEndAlongLine m along the line, i.e. on the line x - z = along*sqrt2 (third base: mirror ' +
    'x). Look-around cameras: default, and the lowest the orbit allows (maxPolar) at the default and the max distance.';
  return out;
}

// H1-H7 of plan-9.md, over the views this run shot: [id, pass, detail].
function checks(numbers, fitRow) {
  const rows = Object.entries(numbers), out = [];
  const each = (id, pick, test, show) => {
    const bad = rows.filter(([n, r]) => pick(n) && !test(r)).map(([n, r]) => n + ' ' + show(r));
    const seen = rows.filter(([n]) => pick(n)).length;
    out.push([id, seen > 0 && !bad.length, seen ? bad.join('; ') || seen + ' views' : 'no view shot']);
  };
  const f = fitRow, hw = f.halfWidth;
  out.push(['H1 footprint', f.minZ >= -LIMIT.footEdge && f.maxAbsX <= hw + LIMIT.footEdge,
    `minZ ${f.minZ} (>= -${LIMIT.footEdge}), maxAbsX ${f.maxAbsX} (<= ${hw} + ${LIMIT.footEdge})`]);
  out.push(['H2 backstop face', f.faceZ != null && Math.abs(f.faceZ) <= LIMIT.face &&
    Math.abs(f.width - 2 * hw) <= LIMIT.face && f.faceCoverage >= LIMIT.coverage,
    `faceZ ${f.faceZ}, width ${f.width} (2 x ${hw}), faceCoverage ${f.faceCoverage} (>= ${LIMIT.coverage})`]);
  each('H3 Look camera clear', isLook, r => r.cameraClearance >= LIMIT.clearance, r => 'clearance ' + r.cameraClearance);
  each('H4 plate seen', isLook, r => r.plate?.solid === 0 && r.over15m?.solid === 0 &&
    r.plate.meanChange <= LIMIT.meanChange, r => 'plate ' + JSON.stringify(r.plate) + ' over ' + JSON.stringify(r.over15m));
  each('H5 batting views', isBatting, r => r.pixels === 0, r => 'pixels ' + r.pixels);
  each('H5 patchSame', () => true, r => r.patchSame, () => 'hidden-group hash differs from the baseline page');
  each('H6 perf', () => true, r => r.added.calls <= (isBatting(r.name) ? LIMIT.batCalls : LIMIT.calls) &&
    r.added.triangles <= (isBatting(r.name) ? LIMIT.batTriangles : LIMIT.triangles),
    r => `added ${r.added.calls} calls ${r.added.triangles} tris`);
  out.push(['H7 console', errors === 0, errors + ' errors']);
  return out;
}

try {
  await until(() => log.includes('DevTools listening'), 'Chrome failed to start');
  const host = log.match(/ws:\/\/([^/]+)\//)[1];
  const targets = await (await fetch('http://' + host + '/json/list')).json();
  ws = new WebSocket(targets.find(x => x.type === 'page').webSocketDebuggerUrl);
  ws.onmessage = event => {
    const { id, result, error, method, params } = JSON.parse(event.data);
    if (id) {
      const p = waiting.get(id); waiting.delete(id);
      if (error) p.reject(Error(error.message)); else p.accept(result);
    } else if (method === 'Runtime.exceptionThrown' || (method === 'Log.entryAdded' && params.entry.level === 'error')
      || (method === 'Runtime.consoleAPICalled' && params.type === 'error')) {
      errors++;
      console.error(JSON.stringify(params).slice(0, 1600));
    }
  };
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable'].map(x => call(x)));
  // The same placed camera on both pages: distances from the patched page.
  await open(pages.preview, PHONE);
  const levels = await inPage(levelsM);
  const wanted = views(Object.keys(levels)).filter(v => !words.length || words.some(w => v.name.startsWith(w)));
  const numbers = {};
  let fitRow = null;
  for (const [label, file] of [['base', pages.base], ['home', pages.preview]]) {
    let size = null;
    for (const v of wanted) {
      if (size !== v.size) { await open(file, v.size); size = v.size; }
      const spec = { level: v.level, preset: v.preset, azimuth: v.azimuth, polar: v.polar, fov: v.fov };
      if (v.pos) { spec.pos = v.pos(levels[v.level]); spec.target = v.target(levels[v.level]); }
      const r = await inPage(setView, spec);
      const row = numbers[v.name] ||= { name: v.name };
      row[label] = { calls: r.calls, triangles: r.triangles, hash: r.hash, camera: r.camera };
      if (label === 'base') continue;
      Object.assign(row, await inPage(homeEffect));
      row.patchSame = row.hiddenHash === row.base.hash;
      row.added = { calls: row.home.calls - row.base.calls, triangles: row.home.triangles - row.base.triangles };
      const rect = await evaluate('(()=>{const r=document.getElementById("field").getBoundingClientRect();' +
        'return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1}})()');
      await evaluate('new Promise(r=>requestAnimationFrame(()=>r(true)))');
      await inPage(setView, spec);
      const { data } = await call('Page.captureScreenshot', { format: 'png', clip: rect, fromSurface: true });
      writeFileSync(OUT + v.name + '.png', Buffer.from(data, 'base64'));
    }
    if (label === 'home') {
      fitRow = await inPage(fit, LIMIT);
      if (!words.length || words.includes('geometry')) writeFileSync(OUT + 'geometry.json', JSON.stringify(await inPage(geometry), null, 1));
    }
  }
  for (const [name, row] of Object.entries(numbers)) {
    console.log(name.padEnd(20), 'calls', row.base.calls, '->', row.home.calls, ' tris', row.base.triangles, '->',
      row.home.triangles, ' pixels', row.pixels, ' same', row.patchSame, ' plate', JSON.stringify(row.plate),
      ' over', JSON.stringify(row.over15m), ' clear', row.cameraClearance);
  }
  const result = checks(numbers, fitRow);
  console.log('fit', JSON.stringify(fitRow));
  for (const [id, pass, detail] of result) console.log((pass ? '[PASS] ' : '[FAIL] ') + id + ': ' + detail);
  console.log('Console errors:', errors);
  writeFileSync(OUT + 'numbers.json', JSON.stringify({ views: numbers, fit: fitRow, levels,
    checks: result.map(([id, pass, detail]) => ({ id, pass, detail })) }, null, 1));
  if (errors) process.exitCode = 1;
} finally {
  if (ws?.readyState === 1) await Promise.race([call('Browser.close').catch(() => {}), sleep(750)]);
  else chrome.kill();
  // Wait for Chrome to exit (it holds its profile folder open), then remove the folder.
  if (chrome.exitCode == null) await Promise.race([new Promise(r => chrome.once('exit', r)), sleep(5000)]);
  for (let i = 0; i < 10; i++) {
    try { rmSync(dir, { recursive: true, force: true }); break; } catch { await sleep(300); }
  }
}

// SHEET-9 phase 1 preview shooter (the lead's harness, not shipped; phase 2 moves its views into shoot.mjs as the
// `home` shots and deletes this file). Builds the previews (park-preview-build.mjs), then in its OWN headless Chrome:
//   node park-shoot.mjs            every view
//   node park-shoot.mjs cf look    only views whose name starts with one of the words
// Writes park-astra/<view>.png (the 3D canvas only), park-astra/numbers.json (draw calls and triangles per view, with
// the park-home group and on the baseline page; pixels each view gains from the group) and park-astra/geometry.json
// (the fixed numbers the design must fit). Exit 1 on any console error. Never touches a visible window.
// Extra views: park-astra/views.json, [{name, level, size: "phone"|"desktop", pos: [x,y,z], target: [x,y,z], fov}],
// in the plate frame (x to first base, y up, z from the plate's back point, + behind home).
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { buildPreviews, BACKSTOP_FT } from './park-preview-build.mjs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const OUT = 'park-astra/';
mkdirSync(OUT, { recursive: true });
const pages = buildPreviews();
const LEVEL_KEYS = ['youth', '13u', 'hs', 'mlb'];
const PHONE = [390, 844, 2], DESKTOP = [1280, 900, 1];

// Each view: a page preset (A, B, L) or a placed camera, in the plate frame; `bz` = the level's backstop distance (m).
function views() {
  const list = [];
  for (const lv of LEVEL_KEYS) {
    list.push({ name: 'A-' + lv, level: lv, preset: 'A', size: PHONE });
    list.push({ name: 'look-' + lv, level: lv, preset: 'L', size: PHONE });
    list.push({ name: 'cf-' + lv, level: lv, size: PHONE, fov: 34,
      pos: w => [0, 9, -0.78 * w.wall], target: w => [0, 7, w.bz + 12] });
  }
  list.push({ name: 'B-13u', level: '13u', preset: 'B', size: PHONE });
  list.push({ name: 'lookcf-13u', level: '13u', preset: 'L', azimuth: 180, size: PHONE });
  list.push({ name: 'lookcf-mlb', level: 'mlb', preset: 'L', azimuth: 180, size: PHONE });
  list.push({ name: 'lookfirst-13u', level: '13u', preset: 'L', azimuth: 90, size: PHONE });
  list.push({ name: 'looklow-13u', level: '13u', preset: 'L', polar: 'max', size: PHONE });
  list.push({ name: 'looklow-youth', level: 'youth', preset: 'L', polar: 'max', size: PHONE });
  list.push({ name: 'wide-cf-13u', level: '13u', size: DESKTOP, fov: 30,
    pos: w => [0, 9, -0.78 * w.wall], target: w => [0, 8, w.bz + 12] });
  list.push({ name: 'wide-cf-youth', level: 'youth', size: DESKTOP, fov: 30,
    pos: w => [0, 9, -0.78 * w.wall], target: w => [0, 8, w.bz + 12] });
  list.push({ name: 'backstop-13u', level: '13u', size: DESKTOP, fov: 50,
    pos: w => [0, 1.7, -12], target: w => [0, 4, w.bz + 3] });
  list.push({ name: 'side-13u', level: '13u', size: DESKTOP, fov: 42,
    pos: w => [42, 16, -8], target: w => [0, 8, w.bz + 12] });
  list.push({ name: 'pressbox-13u', level: '13u', size: DESKTOP, fov: 34,
    pos: w => [10, 14, -14], target: w => [0, 14, w.bz + 22] });
  list.push({ name: 'night-mlb', level: 'mlb', size: DESKTOP, fov: 40,
    pos: w => [-30, 3, -45], target: w => [0, 12, w.bz + 14] });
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
  '--disable-crashpad', '--disable-features=Crashpad', '--window-size=500,900', 'about:blank'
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
async function open(file, size) {
  const [width, height, dpr] = size;
  await call('Emulation.setDeviceMetricsOverride', { width, height, mobile: width < 600, deviceScaleFactor: dpr });
  const url = pathToFileURL(resolve(file)).href + '?level=13u';
  await call('Page.navigate', { url });
  await until(() => evaluate('document.body?.dataset.loaded==="true" && !!window.parkPreview'), 'not loaded: ' + file);
}

// In the page: set the level and the view, render, return the numbers. `withHome` false hides the group.
function setView(spec, withHome) {
  const P = window.parkPreview, { THREE, camera, renderer, scene, orbit } = P;
  const sel = document.getElementById('level');
  if (sel.value !== spec.level) { sel.value = spec.level; P.selectLevel(); }
  if (P.home) P.home.visible = withHome;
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
  renderer.render(scene, camera);
  const info = renderer.info.render;
  const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const px = new Uint8Array(w * h * 4);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  let hash = 0;
  for (let i = 0; i < px.length; i += 4) hash = (Math.imul(hash, 31) + px[i] + px[i + 1] * 7 + px[i + 2] * 13) | 0;
  window.__pixels = px;
  const c = camera.position;
  return { calls: info.calls, triangles: info.triangles, hash, w, h,
    camera: [c.x, c.y, c.z - P.PLATE_DEPTH].map(x => +x.toFixed(2)) };
}
// What the group adds to the last render (window.__pixels): every pixel it changes; within 4 px of the plate and of
// a point 1.5 m over it (is the plate or the batter covered?) the pixels its SOLID parts change (everything but the
// mesh named NET) and the mean RGB change of the whole group there (the netting is seen through); and the least
// distance from the camera to any part (each steelwork box exactly, every other mesh by its bounding box).
function homeEffect() {
  const NET = 'backstop-net';
  const P = window.parkPreview, { THREE, renderer, scene, camera } = P, before = window.__pixels;
  const gl = renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const grab = () => {
    renderer.render(scene, camera);
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  };
  const nets = [];
  P.home.traverse(o => { if (o.name === NET) nets.push(o); });
  nets.forEach(o => o.visible = false);
  const solid = grab();
  nets.forEach(o => o.visible = true);
  P.home.visible = false;
  const none = grab();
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
  renderer.render(scene, camera);
  P.home.updateMatrixWorld(true);
  const cam = camera.position, m = new THREE.Matrix4(), inv = new THREE.Matrix4(), local = new THREE.Vector3();
  const box = new THREE.Box3();
  let clear = Infinity;
  P.home.traverse(o => {
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); m.premultiply(o.matrixWorld);
        local.copy(cam).applyMatrix4(inv.copy(m).invert()).clampScalar(-.5, .5).applyMatrix4(m);
        clear = Math.min(clear, local.distanceTo(cam));
      }
    } else if (o.isMesh || o.isPoints || o.isLine) {
      box.setFromObject(o);
      clear = Math.min(clear, box.distanceToPoint(cam));
    }
  });
  return { pixels: n, nets: nets.length, plate: near[0], over15m: near[1], cameraClearance: +clear.toFixed(2) };
}
// H1/H2 (plan-9): the group's parts in its own frame. H1: the least z of any part (>= -0.005) and the most
// |x| - z of any part (<= the flank constant). H2: of the backstop's width [-halfWidth, halfWidth], the share covered
// by parts whose field face is at z = 0 within 1 cm and that stand on the ground (the padding).
function fit() {
  const P = window.parkPreview, { THREE, home, BACKSTOP } = P;
  home.updateMatrixWorld(true);
  const toGroup = new THREE.Matrix4().copy(home.matrixWorld).invert();
  const m = new THREE.Matrix4(), c = new THREE.Vector3(), boxes = [];
  const add = (mat, bb) => {
    const b = new THREE.Box3();
    for (const sx of [bb.min.x, bb.max.x]) for (const sy of [bb.min.y, bb.max.y]) for (const sz of [bb.min.z, bb.max.z])
      b.expandByPoint(c.set(sx, sy, sz).applyMatrix4(mat));
    boxes.push(b);
  };
  const unit = new THREE.Box3(new THREE.Vector3(-.5, -.5, -.5), new THREE.Vector3(.5, .5, .5));
  home.traverse(o => {
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); add(m.premultiply(o.matrixWorld).premultiply(toGroup), unit); }
    } else if (o.isMesh) {
      o.geometry.computeBoundingBox();
      add(m.copy(o.matrixWorld).premultiply(toGroup), o.geometry.boundingBox);
    }
  });
  let minZ = Infinity, flank = -Infinity;
  for (const b of boxes) {
    minZ = Math.min(minZ, b.min.z);
    for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) flank = Math.max(flank, Math.abs(x) - z);
  }
  const hw = BACKSTOP.halfWidth;
  const spans = boxes.filter(b => Math.abs(b.min.z) <= .01 && b.min.y <= .05)
    .map(b => [Math.max(-hw, b.min.x), Math.min(hw, b.max.x)]).filter(s => s[1] > s[0]).sort((a, b) => a[0] - b[0]);
  let covered = 0, end = -hw;
  for (const [a, b] of spans) { if (b > end) { covered += b - Math.max(a, end); end = b; } }
  return { parts: boxes.length, minZ: +minZ.toFixed(4), flankMax: +flank.toFixed(3), faceCoverage: +(covered / (2 * hw)).toFixed(4) };
}

// The numbers the design must fit, per level, in the plate frame (see geometry.json's own `notes`).
function geometry() {
  const P = window.parkPreview, { THREE, terraces, ground, orbit, camera } = P, out = {};
  const sel = document.getElementById('level');
  for (const key of Object.keys(P.LEVELS)) {
    sel.value = key; P.selectLevel();
    const L = P.LEVELS[key];
    terraces.updateMatrixWorld(true);
    // The foul-line stands' near end: the least distance along the first-base line of any first-base-side corner.
    let along = Infinity, perpAtEnd = [Infinity, -Infinity], top = 0;
    const m = new THREE.Matrix4(), corner = new THREE.Vector3();
    terraces.traverse(o => {
      if (!o.isInstancedMesh || !o.geometry.attributes.color) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); m.premultiply(o.matrixWorld);
        for (const sx of [-.5, .5]) for (const sy of [-.5, .5]) for (const sz of [-.5, .5]) {
          corner.set(sx, sy, sz).applyMatrix4(m);
          const z = corner.z - P.PLATE_DEPTH;
          if (corner.x <= 0 || z < -60) continue;
          const a = (corner.x - z) / Math.SQRT2;
          if (a < along - 1e-6) { along = a; }
        }
      }
    });
    // Second pass: the stands' perpendicular extent and height within 1 m of that end.
    terraces.traverse(o => {
      if (!o.isInstancedMesh || !o.geometry.attributes.color) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); m.premultiply(o.matrixWorld);
        for (const sx of [-.5, .5]) for (const sy of [-.5, .5]) for (const sz of [-.5, .5]) {
          corner.set(sx, sy, sz).applyMatrix4(m);
          const z = corner.z - P.PLATE_DEPTH;
          if (corner.x <= 0 || z < -60) continue;
          if ((corner.x - z) / Math.SQRT2 > along + 1) continue;
          const perp = (corner.x + z) / Math.SQRT2;
          perpAtEnd = [Math.min(perpAtEnd[0], perp), Math.max(perpAtEnd[1], perp)];
          top = Math.max(top, corner.y);
        }
      }
    });
    ground.geometry.computeBoundingBox();
    const g = ground.geometry.boundingBox.clone().applyMatrix4(ground.matrixWorld);
    document.querySelector('[data-cam="L"]').click();
    const c0 = camera.position.clone();
    const s = new THREE.Spherical().setFromVector3(c0.clone().sub(orbit.target));
    const low = (r) => orbit.target.clone().add(new THREE.Vector3().setFromSphericalCoords(r, orbit.maxPolarAngle, 0));
    const f = v => [v.x, v.y, v.z - P.PLATE_DEPTH].map(x => +x.toFixed(2));
    out[key] = {
      backstopZ: +(L.backstopFt * P.FT).toFixed(4), wall: +(L.wallFt * P.FT).toFixed(3),
      foulStandsNearEndAlongLine: +along.toFixed(2), foulStandsPerpAtEnd: perpAtEnd.map(x => +x.toFixed(2)),
      foulStandsTopNearEnd: +top.toFixed(2),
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
  const words = process.argv.slice(2);
  const wanted = views().filter(v => !words.length || words.some(w => v.name.startsWith(w)));
  const numbers = {};
  for (const [label, file, shots] of [['base', pages.base, false], ['home', pages.preview, true]]) {
    let size = null;
    for (const v of wanted) {
      if (size !== v.size) { await open(file, v.size); size = v.size; }
      const spec = { name: v.name, level: v.level, preset: v.preset, azimuth: v.azimuth, polar: v.polar, fov: v.fov };
      if (v.pos) {
        // The same camera on both pages: the baseline page's LEVELS has no backstopFt, so it comes from the harness.
        const [wall, ft] = await evaluate('(()=>{const P=parkPreview;return [P.LEVELS[' + JSON.stringify(v.level) + '].wallFt*P.FT,P.FT]})()');
        const w = { wall, bz: BACKSTOP_FT[v.level] * ft };
        spec.pos = v.pos(w); spec.target = v.target(w);
      }
      const r = await evaluate('(' + setView + ')(' + JSON.stringify(spec) + ',true)');
      const row = numbers[v.name] ||= {};
      row[label] = { calls: r.calls, triangles: r.triangles, camera: r.camera };
      if (!shots) continue;
      Object.assign(row, await evaluate('(' + homeEffect + ')()'));
      const rect = await evaluate('(()=>{const r=document.getElementById("field").getBoundingClientRect();' +
        'return {x:r.x,y:r.y,width:r.width,height:r.height,scale:1}})()');
      await evaluate('new Promise(r=>requestAnimationFrame(()=>r(true)))');
      await evaluate('(' + setView + ')(' + JSON.stringify(spec) + ',true)');
      const { data } = await call('Page.captureScreenshot', { format: 'png', clip: rect, fromSurface: true });
      writeFileSync(OUT + v.name + '.png', Buffer.from(data, 'base64'));
    }
    if (label === 'home') numbers.fit = await evaluate('(' + fit + ')()');
    if (label === 'home' && (!words.length || words.includes('geometry'))) {
      writeFileSync(OUT + 'geometry.json', JSON.stringify(await evaluate('(' + geometry + ')()'), null, 1));
    }
  }
  const fitRow = numbers.fit;
  delete numbers.fit;
  for (const row of Object.values(numbers)) if (row.base && row.home) {
    row.added = { calls: row.home.calls - row.base.calls, triangles: row.home.triangles - row.base.triangles };
  }
  numbers.fit = fitRow;
  writeFileSync(OUT + 'numbers.json', JSON.stringify(numbers, null, 1));
  console.log('fit', JSON.stringify(fitRow));
  delete numbers.fit;
  for (const [name, row] of Object.entries(numbers)) {
    console.log(name.padEnd(16), 'calls', row.base?.calls, '->', row.home?.calls, ' tris', row.base?.triangles, '->',
      row.home?.triangles, ' pixels', row.pixels, ' plate', JSON.stringify(row.plate), ' over', JSON.stringify(row.over15m), ' clear', row.cameraClearance);
  }
  console.log('Console errors:', errors);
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

// SHEET-9 phase 1 harness (the lead's; not shipped). Builds the preview pages from the frozen page copy
// park-astra/base-index.html (index.html at md5 87d0d606..., 2026-12-14T10:31Z):
//   park-home-preview.html        the page + the PHASE-2 PATCH (homeEdits) + the preview hook
//   park-astra/base-preview.html  the page + the preview hook only (the baseline for numbers and pixels)
// homeEdits() IS the drawing half of the phase-2 merge: phase 2 applies the same text edits to index.html by the same
// anchors (each must occur exactly once), then adds the physics edits of plan-9.md MUST-PLAN 3.
// Run: node park-preview-build.mjs   (park-shoot.mjs calls buildPreviews() itself before every run)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
export const BASE = here + 'park-astra/base-index.html';
export const PREVIEW = here + 'park-home-preview.html';
export const BASE_PREVIEW = here + 'park-astra/base-preview.html';
// PARK_HOME: another file in park-home.js's place (the lead's probes of the checks); default park-home.js.
const HOME_JS = process.env.PARK_HOME || here + 'park-home.js';

// SHEET-9 call 2: the plate's back point to the backstop, ft, per LEVELS key. Phase 2 writes it into LEVELS (the one
// table); the harness reads it back from the built page, never from here, except for this one patch.
const BACKSTOP_FT = Object.freeze({ youth: 25, '13u': 60, hs: 60, mlb: 60 });

// Each edit: [anchor text or RegExp, replacement]; the anchor must occur exactly once.
function apply(source, edits, label) {
  let out = source;
  for (const [find, replace] of edits) {
    const n = typeof find === 'string' ? out.split(find).length - 1 : (out.match(new RegExp(find.source, 'gm')) || []).length;
    if (n !== 1) throw Error(label + ': anchor found ' + n + ' times: ' + String(find).slice(0, 90));
    out = out.replace(find, typeof replace === 'string' ? () => replace : replace);
  }
  return out;
}

// The phase-2 patch, drawing half.
function homeEdits(homeJs) {
  // Each LEVELS row is anchored by its own key (`  youth: {`, `  "13u": {`, ...).
  const levels = Object.entries(BACKSTOP_FT).map(([key, ft]) => {
    const name = /^[a-z_]\w*$/.test(key) ? key : JSON.stringify(key);
    return [new RegExp('^(  ' + name + ':\\s*\\{)', 'm'), (m, open) => open + ' backstopFt: ' + ft + ','];
  });
  return [
    ...levels,
    ['const LEVELS = {',
      '// `backstopFt`: the plate\'s back point to the backstop\'s field face (SHEET-9 call 2; research\n' +
      '// docs/research/park-behind-home.md: Youth 25 ft LL drawing Q1-LL1, the others 60 ft OBR 2.01 Q1-M1).\n' +
      'const LEVELS = {'],
    // tl-play: the backstop's one home, just before park_of (phase 2's physics reads it there); PlayCount hands it
    // to the drawing.
    ['\t// ---- The Count\'s park for one level',
      '\t// The backstop the Count draws and plays against (SHEET-9): PARK_JSON\'s "backstop" foul-wall edge (TL\'s 80 ft\n' +
      '\t// segment, centered on the line through home), the padded wall\'s and the net\'s heights.\n' +
      '\tconst BACKSTOP = (function () {\n' +
      '\t\tconst k = PARK_JSON.foul_wall_kind.indexOf(TL_PARK.BACKSTOP);\n' +
      '\t\tconst a = PARK_JSON.foul_wall[k];\n' +
      '\t\tconst b = PARK_JSON.foul_wall[k + 1];\n' +
      '\t\treturn Object.freeze({ halfWidth: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.0, wallH: PARK_JSON.side_wall_h,\n' +
      '\t\t\tnetH: PARK_JSON.net_h });\n' +
      '\t})();\n\n' +
      '\t// ---- The Count\'s park for one level'],
    ['\tconst PlayCount = Object.freeze({\n', '\tconst PlayCount = Object.freeze({\n\t\tBACKSTOP: BACKSTOP,\n'],
    // The stand step's one home.
    ['// Each stepped row carries its own cutout',
      '// The stands\' row step (rise, run), shared by bleachers() and the stand behind home (parkHome).\n' +
      'const STAND_STEP = Object.freeze({rise:.34, run:.81});\n' +
      '// Seated spectators on stepped rows: one quad per row cut from the `spectators` atlas, all rows in one mesh.\n' +
      '// Shared by bleachers() and the stand behind home (parkHome); `rand` is the caller\'s stream.\n' +
      'function crowd(rand) {\n' +
      '  const points=[],uv=[],indices=[];\n' +
      '  // One row seated on a step at height y, d back in the frame `local(x,y,d)`, from x1 to x2.\n' +
      '  function row(local,x1,x2,y,d) {\n' +
      '    const a=points.length/3;\n' +
      '    points.push(...local(x1,y,d+.26),...local(x2,y,d+.26),...local(x2,y+.97,d+.26),...local(x1,y+.97,d+.26));\n' +
      '    const v0=Math.floor(rand()*8)/8,u0=rand()*.33, u1=u0+(x2-x1)/21;\n' +
      '    uv.push(u0,v0,u1,v0,u1,v0+.124,u0,v0+.124);\n' +
      '    indices.push(a,a+1,a+2,a,a+2,a+3);\n' +
      '  }\n' +
      '  function finish(parent) {\n' +
      '    const geo=new THREE.BufferGeometry();\n' +
      '    geo.setAttribute(\'position\',new THREE.Float32BufferAttribute(points,3));\n' +
      '    geo.setAttribute(\'uv\',new THREE.Float32BufferAttribute(uv,2));\n' +
      '    geo.setIndex(indices);\n' +
      '    return mesh(parent,geo,new THREE.MeshBasicMaterial({color:0xabb6bf,map:spectators,alphaTest:.43}));\n' +
      '  }\n' +
      '  return {row,finish};\n' +
      '}\n\n' +
      '// Each stepped row carries its own cutout'],
    ['const step=.34, run=.81, top=base+step*rows', 'const step=STAND_STEP.rise, run=STAND_STEP.run, top=base+step*rows'],
    ['  const points=[],uv=[],indices=[], rand=randomStream(561);', '  const rand=randomStream(561), crowdRows=crowd(rand);'],
    ['      const a=points.length/3, x1=-w/2+.97,x2=w/2-.18;\n' +
      '      points.push(...local(x1,y,d+.26),...local(x2,y,d+.26),...local(x2,y+.97,d+.26),...local(x1,y+.97,d+.26));\n' +
      '      const v0=Math.floor(rand()*8)/8,u0=rand()*.33, u1=u0+(x2-x1)/21;\n' +
      '      uv.push(u0,v0,u1,v0,u1,v0+.124,u0,v0+.124);\n' +
      '      indices.push(a,a+1,a+2,a,a+2,a+3);\n',
      '      crowdRows.row(local,-w/2+.97,w/2-.18,y,d);\n'],
    ['  const geo=new THREE.BufferGeometry();\n' +
      '  geo.setAttribute(\'position\',new THREE.Float32BufferAttribute(points,3));\n' +
      '  geo.setAttribute(\'uv\',new THREE.Float32BufferAttribute(uv,2));\n' +
      '  geo.setIndex(indices);\n' +
      '  mesh(terraces,geo,new THREE.MeshBasicMaterial({color:0xabb6bf,map:spectators,alphaTest:.43}));\n',
      '  crowdRows.finish(terraces);\n'],
    // The lamp flare's one home (the light towers and the stand behind home).
    ["  pool(243,.038,'#fffde4ca');\n});\n",
      "  pool(243,.038,'#fffde4ca');\n});\n" +
      '// One soft flare plane in front of each lamp bank: the light towers and the stand behind home.\n' +
      'const lampGlow=new THREE.MeshBasicMaterial({map:bloom,transparent:true,depthWrite:false});\n' +
      'const lampFlare=new THREE.PlaneGeometry(28,28);\n'],
    ['  const glow=new THREE.MeshBasicMaterial({map:bloom,transparent:true,depthWrite:false});\n' +
      '  const flare=new THREE.PlaneGeometry(28,28);\n', ''],
    ['      mesh(lights,flare,glow,', '      mesh(lights,lampFlare,lampGlow,'],
    // park-home.js verbatim, built once; moved per level in selectLevel.
    ['// A repeatable noise tile supplies everything',
      '// ---- Behind home plate (SHEET-9): park-home.js by Astra, verbatim. ----\n' + homeJs.trimEnd() + '\n' +
      '// sky sits at the plate\'s back point (selectLevel), so home.position.z is the backstop distance.\n' +
      'const home = parkHome({THREE, steelwork, crowd, mesh, lampGlow, lampFlare, paint, randomStream, STAND_STEP,\n' +
      '  BACKSTOP: TL.PlayCount.BACKSTOP});\n' +
      'sky.add(home);\n\n' +
      '// A repeatable noise tile supplies everything'],
    ['  lights.scale.setScalar(parkScale);', '  lights.scale.setScalar(parkScale);\n  home.position.z=L.backstopFt*FT;'],
  ];
}

// Preview only (never merged): the references park-shoot.mjs reads.
function hookEdit(withHome) {
  return ["document.body.dataset.loaded='true';",
    'window.parkPreview={THREE,TL,renderer,scene,camera,sky,terraces,ground,orbit,LEVELS,selectLevel,selectCamera,' +
    'PLATE_DEPTH,FT,overlay,home:' + (withHome ? 'home' : 'null') + '};\n' +
    "document.body.dataset.loaded='true';"];
}

export function buildPreviews() {
  const base = readFileSync(BASE, 'utf8');
  writeFileSync(BASE_PREVIEW, apply(base, [hookEdit(false)], 'base-preview'));
  const homeJs = readFileSync(HOME_JS, 'utf8');
  writeFileSync(PREVIEW, apply(base, [...homeEdits(homeJs), hookEdit(true)], 'park-home-preview'));
  return { preview: PREVIEW, base: BASE_PREVIEW };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(buildPreviews()));
}

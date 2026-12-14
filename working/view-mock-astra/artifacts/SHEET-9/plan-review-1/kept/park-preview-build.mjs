// SHEET-9 phase 1 harness (the lead's; not shipped). Builds the preview pages from the frozen page copy
// park-astra/base-index.html (index.html at md5 87d0d606..., 2026-12-14T10:31Z):
//   park-home-preview.html     the page + the PHASE-2 PATCH below + park-home.js inlined + the preview hook
//   park-astra/base-preview.html  the page + the preview hook only (the baseline for numbers and pixels)
// The phase-2 patch is the merge rehearsed: phase 2 applies the same text edits to index.html (by anchor text).
// Run: node park-preview-build.mjs   (park-shoot.mjs calls buildPreviews() itself before every run)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
export const BASE = here + 'park-astra/base-index.html';
export const PREVIEW = here + 'park-home-preview.html';
export const BASE_PREVIEW = here + 'park-astra/base-preview.html';
// PARK_HOME: another file in park-home.js's place (the lead's probes of the checks); default park-home.js.
const HOME_JS = process.env.PARK_HOME || here + 'park-home.js';

// SHEET-9 call 2: the plate's back point to the backstop, ft, per LEVELS key (the one table; phase 2 puts it in LEVELS).
export const BACKSTOP_FT = Object.freeze({ youth: 25, '13u': 60, hs: 60, mlb: 60 });
const WALL_FT = Object.freeze({ youth: 225, '13u': 300, hs: 380, mlb: 400 });

// Each edit: [anchor text, replacement]; the anchor must occur exactly once.
function apply(source, edits, label) {
  let out = source;
  for (const [find, replace] of edits) {
    const n = out.split(find).length - 1;
    if (n !== 1) throw Error(label + ': anchor found ' + n + ' times: ' + JSON.stringify(find.slice(0, 80)));
    out = out.replace(find, () => replace);
  }
  return out;
}

// The phase-2 patch: the backstop table, the shared stand step, park-home.js and its placement per level.
function homeEdits(homeJs) {
  // The anchor is each LEVELS row's own `wallFt: <n>, curves` text (each occurs once in the page).
  const levels = Object.keys(BACKSTOP_FT).map(key => ['wallFt: ' + WALL_FT[key] + ', curves',
    'wallFt: ' + WALL_FT[key] + ', backstopFt: ' + BACKSTOP_FT[key] + ', curves']);
  return [
    ...levels,
    ['const LEVELS = {',
      '// `backstopFt`: the plate\'s back point to the backstop\'s field face (SHEET-9 call 2; research\n' +
      '// docs/research/park-behind-home.md: Youth 25 ft LL drawing Q1-LL1, the others 60 ft OBR 2.01 Q1-M1).\n' +
      'const LEVELS = {'],
    ['// Each stepped row carries its own cutout',
      '// The stands\' row step (rise, run), shared by bleachers() and the seats behind home (parkHome).\n' +
      'const STAND_STEP = Object.freeze({rise:.34, run:.81});\n' +
      '// Each stepped row carries its own cutout'],
    ['const step=.34, run=.81, top=base+step*rows', 'const step=STAND_STEP.rise, run=STAND_STEP.run, top=base+step*rows'],
    ['// A repeatable noise tile supplies everything',
      '// ---- Behind home plate (SHEET-9): park-home.js by Astra, verbatim. ----\n' + homeJs.trimEnd() + '\n' +
      '// The backstop edge from Tin League\'s park data (PARK_JSON\'s "backstop" foul-wall edge), never retyped.\n' +
      'const BACKSTOP = (() => {\n' +
      '  const p = TL.PlayCount.DATA.park, k = p.foul_wall_kind.indexOf("backstop");\n' +
      '  const [a, b] = [p.foul_wall[k], p.foul_wall[k + 1]];\n' +
      '  return Object.freeze({halfWidth: Math.hypot(b[0]-a[0], b[1]-a[1])/2, wallH: p.side_wall_h, netH: p.net_h});\n' +
      '})();\n' +
      '// sky sits at the plate\'s back point (selectLevel), so home.position.z is the backstop distance.\n' +
      'const home = parkHome({THREE, steelwork, spectators, bloom, paint, randomStream, STAND_STEP, BACKSTOP});\n' +
      'sky.add(home);\n\n' +
      '// A repeatable noise tile supplies everything'],
    ['  lights.scale.setScalar(parkScale);', '  lights.scale.setScalar(parkScale);\n  home.position.z=L.backstopFt*FT;'],
  ];
}

// Preview only (never merged): the references park-shoot.mjs reads.
function hookEdit(withHome) {
  return ["document.body.dataset.loaded='true';",
    'window.parkPreview={THREE,renderer,scene,camera,sky,terraces,ground,orbit,LEVELS,selectLevel,selectCamera,PLATE_DEPTH,FT,' +
    'home:' + (withHome ? 'home,BACKSTOP' : 'null,BACKSTOP:null') + ',overlay:typeof overlay==="undefined"?null:overlay};\n' +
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

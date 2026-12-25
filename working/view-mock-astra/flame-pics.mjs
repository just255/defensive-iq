// With v56.html beside index.html, use the shoot.mjs kit to take the same six frames from both pages.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function startShot(hit) {
  const { game, screen, RELEASE, CONTACT_POSE_MS } = proof;
  proof.startPitch();
  kit.stop();
  const p = game.pitch, release = p.windupAt + 1000 * RELEASE;
  for (let stamp = p.windupAt + 22; stamp < release; stamp += 22) kit.step(stamp);
  kit.step(release + .01);
  if (!hit) return game.phase === 'flight';

  // Same on-time tap as the derby spec, 1.5 inches under the crossing. v56 knows no best moment: its best swing is at the crossing.
  const aim = p.crossing.clone();
  aim.y -= 1.5 * .0254;
  const at = screen(aim), box = field.getBoundingClientRect();
  const tap = new PointerEvent('pointerdown', { isPrimary: true, pointerType: 'touch', button: 0,
    clientX: box.left + at.x, clientY: box.top + at.y, cancelable: true });
  Object.defineProperty(tap, 'timeStamp', { value: p.releaseAt + p.stretch * (p.flightMs + (p.bestMs ?? 0) - CONTACT_POSE_MS) });
  field.dispatchEvent(tap);
  const { play } = game;
  if (play?.scoring !== 'home_run') return false;
  const contact = kit.playStamp(p, play.t_contact, 0);
  for (let stamp = p.releaseAt + 22; stamp < contact; stamp += 22) kit.step(stamp);
  kit.step(contact);
  return true;
}

function advanceShot(hit, from, to) {
  const { pitch, play } = proof.game;
  const stamp = hit ? s => kit.playStamp(pitch, play.t_contact, s) : share => pitch.releaseAt + pitch.stretch * pitch.flightMs * share;
  for (let ms = stamp(from) + 22; ms < stamp(to); ms += 22) kit.step(ms);
  kit.step(stamp(to));
  if (proof.game.phase !== (hit ? 'play' : 'flight')) throw Error('The ball left its flight before the picture');
}

const PITCH = [['pitch-release', 'Pitch at release', 0], ['pitch-third', 'Pitch one-third of the way', 1 / 3], ['pitch-plate', 'Pitch near the plate', .9]];
const HIT = [['homer-030', 'Homer at 0.3 s', .3], ['homer-060', 'Homer at 0.6 s', .6], ['homer-120', 'Homer at 1.2 s', 1.2]];
const FOLDER = 'shots/flame', WIDTH = 412, HEIGHT = 807, DPR = 2;

export async function flamePics({ baseUrl, go, evaluate, changeSize, shot, writeOut }) {
  const versions = ['current', 'v56'];
  await changeSize(WIDTH, HEIGHT, DPR);
  const open = async (version, seed, hit) => {
    await go(`${baseUrl}/proof/flame-${version}/?level=mlb&mode=derby&streak=5&seed=${seed}`);
    const viewport = await evaluate('[innerWidth, innerHeight, devicePixelRatio].join("x")');
    if (viewport !== `${WIDTH}x${HEIGHT}x${DPR}`) throw Error(`Unexpected viewport ${viewport}`);
    return evaluate(`(()=>{proof.order.pinned=null;proof.newGame();proof.nextAtBat(true);return (${startShot})(${hit});})()`);
  };
  // Try the same seed on both pages so each pair shows the same pitch and homer.
  let seed;
  for (const candidate of ['shots', 'derby-game', ...Array.from({ length: 8 }, (_, i) => `flame-pics-${i + 1}`)]) {
    if (await open('current', candidate, true) && await open('v56', candidate, true)) {
      seed = candidate;
      break;
    }
  }
  if (!seed) throw Error('No comparison seed produced a homer on both pages');
  for (const version of versions) {
    for (const [hit, frames] of [[false, PITCH], [true, HIT]]) {
      if (!await open(version, seed, hit)) throw Error(`${version} could not replay the comparison at seed ${seed}`);
      let from = 0;
      for (const [name, , to] of frames) {
        if (to !== from) await evaluate(`(${advanceShot})(${hit},${from},${to})`);
        const file = `${name}-${version}`;
        await shot(file, `${FOLDER}/${file}.png`);
        from = to;
      }
    }
  }
  const rows = [...PITCH, ...HIT].map(([name, label]) => `<tr><th colspan="2">${label}</th></tr>\n<tr>${versions.map(version =>
    `<td><img src="${name}-${version}.png" width="412" height="807" alt="${label}, ${version}"></td>`).join('')}</tr>`);
  writeOut(`${FOLDER}/index.html`, `<!doctype html><html lang="en"><meta charset="utf-8"><title>Derby flame comparison</title>
<style>body{font:16px system-ui;background:#111827;color:white}table{margin:auto}img{display:block}th{padding:8px}</style>
<table><thead><tr><th>Current</th><th>v56</th></tr></thead><tbody>${rows.join('\n')}</tbody></table></html>\n`);
  console.log(`${FOLDER}/index.html (seed ${seed})`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const flags = process.argv.slice(2);
  if (flags.includes('--help')) console.log('Usage: node flame-pics.mjs [Chrome flags]\nPlace v56.html beside index.html. Output: shots/flame/index.html and 12 PNGs.');
  else if (!existsSync(new URL('v56.html', import.meta.url))) {
    console.error('Place the built v56.html beside index.html first.');
    process.exitCode = 1;
  } else {
    const result = spawnSync(process.execPath, ['shoot.mjs', 'flame-pics', ...flags], { cwd: import.meta.dirname, stdio: 'inherit' });
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  }
}

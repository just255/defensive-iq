// The same pitches and taps must give the same results, to the last digit, on two copies of the page. Run it by hand:
//   PAGE=<the other copy>/index.html node shoot.mjs results --out=<its file>
//   node shoot.mjs results --out=<this page's file> --against=<its file>
// --nudge moves the release point 1e-9 m, to see the comparison fail.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { mulberry32 } from './tl-blocks.mjs';

const DIRECT = 200, LOOP = 10;   // swings a level: straight through the physics, and through the page's own pitch loop
const NUDGE_M = 1e-9;
// How far from the ball a swing is aimed, inches, and how early or late it is, ms, either way.
const AIM_IN = 3, TIMING_MS = 40;
// What playSwings takes from the page.
export const RESULT_NAMES = ['LEVELS', 'game', 'delivery', 'RELEASE', 'CONTACT_POSE_MS', 'DISPLAY_HZ', 'TL', 'makePitch', 'throwPitch',
  'judgeSwing', 'swingScales', 'simulatePlay', 'renderer', 'camera', 'screen', 'nextAtBat', 'startPitch'];

// ---- What cost-spec.mjs shares: the options, the check of geom/, and writing and comparing a result.

const sha256 = data => createHash('sha256').update(data).digest('hex');

// The value of `--name=value`, or null when the option is not given.
export function option(name) {
  const start = `--${name}=`, given = process.argv.find(arg => arg.startsWith(start) || arg === `--${name}`);
  if (given === undefined) return null;
  if (given.length <= start.length) throw Error(`Write ${start}<value>`);
  return given.slice(start.length);
}

function geomPrint(folder) {
  const files = readdirSync(join(folder, 'geom')).sort();
  if (!files.length) throw Error(`${folder}/geom is empty`);
  return sha256(files.map(name => name + ' ' + sha256(readFileSync(join(folder, 'geom', name)))).join('\n'));
}

// Before any page opens: where the result goes, the result to compare with (null for none), and the print of geom/. The page's
// geom/ is served from this folder even when PAGE names another copy, so the two must be the same.
export function openRun(pageFile) {
  const out = option('out'), against = option('against'), geom = geomPrint('.');
  if (!out) throw Error('Give --out=<path>, the file for the result');
  if (against && resolve(against) === resolve(out)) throw Error('--out would write over the file to compare with');
  if (geomPrint(dirname(resolve(pageFile))) !== geom) throw Error(`geom/ beside ${pageFile} is not the geom/ of this folder`);
  const theirs = against && readFileSync(against, 'utf8');
  if (against && !theirs.includes(geom)) throw Error(`${against} was made with another geom/`);
  return { out, against, theirs, geom };
}

// Writes `text`, this run's result, and throws when `misses(text, theirs)` names anything.
export function closeRun({ out, against, theirs }, text, misses) {
  writeFileSync(out, text);
  console.log('Written: ' + resolve(out));
  if (!against) {
    console.log('NOT COMPARED: no --against=<file> was given, so this run only measured');
    return;
  }
  const found = misses(text, theirs);
  if (found.length) throw Error(`Against ${against}: ${found.join('; ')}`);
  console.log('PASS against ' + against);
}

export const runInPage = (evaluate, fn, ...args) => evaluate(`(${fn})(${args.map(arg => JSON.stringify(arg)).join()})`);

export async function needNames(evaluate, names) {
  const missing = await runInPage(evaluate, wanted => wanted.filter(name => proof[name] === undefined), names);
  if (missing.length) throw Error('The page does not give out ' + missing.join(', '));
}

// ---- The swings.

// `count` seeded swings: the situation, the kind of swing, and how far off the ball (inches) and the time (ms) it is.
export function swingList(seed, count) {
  const random = mulberry32(seed), below = n => Math.floor(random() * n), within = most => (2 * random() - 1) * most;
  return Array.from({ length: count }, () => ({
    balls: below(4), strikes: below(3), outs: below(3),
    // The man on each base by his place in the order, -1 for nobody. Place 0 is at the plate.
    bases: [1, 2, 3].map(slot => random() < .3 ? slot : -1),
    type: ['CONTACT', 'NORMAL', 'POWER'][below(3)],
    acrossIn: within(AIM_IN), upIn: within(AIM_IN), lateMs: within(TIMING_MS)
  }));
}

// In the page: a line for each pitch, with every number in full. The first `direct` swings go straight through the physics. The rest
// go through the page's own loop, on a clock that stands still, until `loop` of them have swung.
export function playSwings({ level, swings, direct, loop, nudgeM }) {
  const { game, delivery, RELEASE, CONTACT_POSE_MS, DISPLAY_HZ, TL, makePitch, throwPitch, judgeSwing, swingScales, simulatePlay,
    renderer, camera, screen, nextAtBat, startPitch } = proof;
  const INCH = .0254, MOST_FRAMES = 60 * DISPLAY_HZ, lines = [];
  const inHand = delivery.inHand, clock = performance.now;
  delivery.inHand = t => {
    const at = inHand(t);
    at.x += nudgeM;
    return at;
  };
  // JSON writes a number in full, but turns -0 into 0 and what is not finite into null.
  const inFull = (key, value) => typeof value !== 'number' ? value : Object.is(value, -0) ? '-0' : Number.isFinite(value) ? value : String(value);
  const xyz = p => p && [p.x, p.y, p.z];
  const write = (way, n, { type, speed, release, flightMs, crossing }, swing, play, result) => {
    const c = swing?.contact;
    lines.push(JSON.stringify({
      level, way, n, pitch: type.kind, mph: speed, release: xyz(release), flightMs, crossing: xyz(crossing),
      swing: swing && { timingMs: swing.timingMs, aimIn: swing.aimIn, kind: c.kind, contact: c.contact, t: c.t_contact,
        exitMph: c.exit_mph, launchDeg: c.launch_deg, sprayDeg: c.spray_deg,
        velocity: xyz(c.state?.velocity), spin: xyz(c.state?.spin), at: xyz(c.state?.contact_at) },
      play: play && { ruling: play.ruling, fair: play.fair, scoring: play.scoring, bases: play.bases, runs: play.runs, outs: play.outs,
        scored: play.scored, basesAfter: play.bases_after, how: play.out_how, fielder: play.fielder, ballType: play.ball_type,
        ballS: play.t_ball, endS: play.t_end, ballEnds: xyz(play.frames.at(-1).ball) },
      result
    }, inFull));
  };
  const aimAt = ({ crossing }, { acrossIn, upIn }) => {
    const at = crossing.clone();
    at.x += acrossIn * INCH;
    at.y += upIn * INCH;
    return at;
  };
  const tapMs = (pitch, { lateMs }) => pitch.flightMs - CONTACT_POSE_MS + lateMs;

  delivery.pose(RELEASE);
  swings.slice(0, direct).forEach((s, i) => {
    Object.assign(game, { outs: s.outs, bases: s.bases });
    const pitch = throwPitch(makePitch(s.balls, s.strikes, i + 1, [], s.outs, s.bases), delivery.inHand(RELEASE));
    const swing = judgeSwing(pitch, aimAt(pitch, s), tapMs(pitch, s), swingScales, { type: TL.Swing[s.type] });
    write('direct', i + 1, pitch, swing, swing.contact.kind === 'in_play' ? simulatePlay(swing.contact, i + 1) : null);
  });

  // The frames are stepped, not looked at.
  renderer.render = () => camera.updateMatrixWorld();
  performance.now = () => 0;
  let swung = 0;
  try {
    nextAtBat(true);
    for (const s of swings.slice(direct)) {
      if (swung === loop) break;
      if (game.result?.terminal) nextAtBat();
      startPitch();
      kit.stop();
      const { pitch } = game;
      for (let frame = 1, tapped = false; game.phase !== 'review'; frame++) {
        if (frame > MOST_FRAMES) throw Error(`${level}: pitch ${pitch.number} did not end`);
        kit.step(1000 * frame / DISPLAY_HZ);
        if (tapped || game.phase !== 'flight') continue;
        const at = screen(aimAt(pitch, s));
        kit.tap(at.x, at.y, pitch.releaseAt + pitch.stretch * tapMs(pitch, s));
        tapped = true;
      }
      if (game.swing) swung++;
      write('loop', pitch.number, pitch, game.swing, game.play, game.result.text);
    }
  } finally {
    performance.now = clock;
  }
  return { lines, swung };
}

// What differs between two results files, for closeRun.
export function resultMisses(ours, theirs) {
  if (ours === theirs) return [];
  const a = ours.split('\n'), b = theirs.split('\n'), different = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) different.push(i);
  const [first] = different;
  return [`${different.length} lines differ, the first is line ${first + 1}: ${a[first]} | ${b[first]}`];
}

export async function resultsSpec({ testPage, pageFile, go, evaluate }) {
  const run = openRun(pageFile), nudgeM = process.argv.includes('--nudge') ? NUDGE_M : 0, lines = ['geom ' + run.geom];
  if (nudgeM) console.log(`RESULTS the release point is moved ${nudgeM} m`);
  await go(testPage + '?mode=live');
  await needNames(evaluate, RESULT_NAMES);
  const levels = await evaluate('Object.keys(proof.LEVELS)');
  for (const [i, level] of levels.entries()) {
    await go(`${testPage}?mode=live&level=${level}&seed=results-${level}`);
    // A pitch too far outside for a tap is a take, so the loop gets more swings than it needs.
    const swings = swingList(i + 1, DIRECT + 5 * LOOP);
    const played = await runInPage(evaluate, playSwings, { level, swings, direct: DIRECT, loop: LOOP, nudgeM });
    const batted = played.lines.filter(line => JSON.parse(line).play).length;
    console.log(`RESULTS ${level}: ${DIRECT} direct swings, ${played.swung} in the page's loop, ${batted} balls in play`);
    if (played.swung !== LOOP || !batted) throw Error(`${level}: too few swings or no ball in play to compare`);
    lines.push(...played.lines);
  }
  const body = lines.join('\n') + '\n', hash = sha256(body);
  console.log('RESULTS sha256 ' + hash);
  closeRun(run, body + 'sha256 ' + hash + '\n', resultMisses);
}

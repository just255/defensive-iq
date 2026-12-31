// What a frame and the loading of the page cost, with the computer slowed 4 times, against another copy of the page. Run it by hand:
//   PAGE=<the other copy>/index.html node shoot.mjs cost --out=<its file>
//   node shoot.mjs cost --out=<this page's file> --against=<its file>
// --add-ms=2 adds work to every frame and --add-load-ms=1400 holds the page up before it is loaded, to see the comparison fail.
import { closeRun, needNames, openRun, option, runInPage } from './results-spec.mjs';

const SLOWED = 4, RUNS = 3;
// How much more this page may cost than the other one, ms, each as the median of its runs. Drawn by the graphics card, ten runs of one
// page in a row (2026-12-26, other jobs beside them) differed by up to 0.7 ms a frame, 608 ms a bare load and 499 ms a ?mode= load, any
// two of them. Each limit is the next round number clearly above that; both loads scatter alike (192 ms), so they share one.
// Compare only runs of one series on one PC: another day, or other jobs beside it, moves the times themselves.
const MOST_LOAD_MS = 700;
const LIMITS = {
  frameMs: { name: 'the median frame', most: 1 },
  bareMs: { name: 'loading from the bare address', most: MOST_LOAD_MS },
  modeMs: { name: 'loading from a ?mode= address', most: MOST_LOAD_MS }
};
// What timePitch takes from the page.
export const COST_NAMES = ['game', 'CONTACT_POSE_MS', 'DISPLAY_HZ', 'animatePitch', 'screen', 'nextAtBat', 'startPitch'];

const middle = list => {
  if (!Array.isArray(list) || !list.length || !list.every(Number.isFinite)) throw Error('Not a list of times: ' + JSON.stringify(list));
  const sorted = [...list].sort((a, b) => a - b), half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
};

// Runs in every page before its own code. Notes when the page is loaded, and when its menu is open, taps a mode at once and notes how
// long the first pictures take. The harness fills `window.proof` right before the page is loaded, so `addLoadMs` is spent there.
function watchLoad({ addLoadMs }) {
  const times = window.loadTimes = {};
  if (addLoadMs) Object.defineProperty(window, 'proof', { configurable: true, set(value) {
    Object.defineProperty(window, 'proof', { value, writable: true, configurable: true });
    for (const start = performance.now(); performance.now() - start < addLoadMs;);
  } });
  const watch = new MutationObserver(() => {
    if (document.body?.dataset.loaded !== 'true') return;
    watch.disconnect();
    times.loadedMs = performance.now();
    if (!document.body.hasAttribute('data-menu')) return;
    document.querySelector('#main-modes [data-group=swing]').click();
    const practice = document.querySelector('#swing-modes:not([hidden]) [data-mode=live]');
    practice.scrollIntoView({ block: 'nearest' });
    const tapped = performance.now();
    practice.click();
    if (document.body.hasAttribute('data-menu') || document.body.dataset.game !== 'live') throw Error('Batting practice did not open');
    requestAnimationFrame(() => requestAnimationFrame(() => { times.tapMs = performance.now() - tapped; }));
  });
  watch.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-loaded'] });
}

// In the page: the time inside each frame of one pitch, from the windup until the batter is back in his stance. He swings too early
// and misses, so he is at the plate in every frame. One frame is stepped in each of the browser's own, so both pages draw the same ones.
async function timePitch({ addMs }) {
  const { game, CONTACT_POSE_MS, DISPLAY_HZ, animatePitch, screen, nextAtBat, startPitch } = proof;
  const EARLY_MS = 120, MOST_FRAMES = 60 * DISPLAY_HZ, times = [];
  proof.animatePitch = now => {
    const start = performance.now();
    animatePitch(now);
    // After the page's own work: a wait before the drawing wakes the computer up, the drawing gets faster, and 3 ms more show as 2.
    if (addMs) for (const from = performance.now(); performance.now() - from < addMs;);
    times.push(performance.now() - start);
  };
  nextAtBat(true);
  startPitch();
  kit.stop();
  const { pitch } = game;
  Object.assign(pitch, { x: 0, y: 0 });
  let tapped = false;
  // The page leaves no next frame once everybody stands still.
  for (let frame = 1; game.phase !== 'review' || game.frame; frame++) {
    if (frame > MOST_FRAMES) throw Error('The pitch did not end');
    await new Promise(requestAnimationFrame);
    kit.step(pitch.windupAt + 1000 * frame / DISPLAY_HZ);
    if (tapped || game.phase !== 'flight') continue;
    const at = screen(pitch.crossing);
    kit.tap(at.x, at.y, pitch.releaseAt + pitch.stretch * (pitch.flightMs - CONTACT_POSE_MS - EARLY_MS));
    tapped = true;
  }
  if (!game.swing || game.play) throw Error('The timed swing had to miss');
  return times;
}

// What is over its limit, for closeRun. Both are the text of a cost file.
export function costMisses(ours, theirs) {
  const a = JSON.parse(ours), b = JSON.parse(theirs);
  return Object.entries(LIMITS).flatMap(([key, { name, most }]) => {
    const more = middle(a[key]) - middle(b[key]);
    console.log(`COST ${name}: ${middle(a[key]).toFixed(1)} ms, ${more.toFixed(2)} ms more, at most ${most}`);
    return more > most ? [`${name} is ${more.toFixed(2)} ms more, over ${most}`] : [];
  });
}

const added = name => {
  const text = option(name), ms = Number(text ?? 0);
  if (!Number.isFinite(ms) || ms < 0) throw Error(`--${name}=${text} is not a number of ms`);
  if (ms) console.log(`COST --${name}: ${ms} ms added`);
  return ms;
};

export async function costSpec({ testPage, pageFile, go, evaluate, call, until }) {
  const run = process.argv.includes('--tap-only') ? null : openRun(pageFile), addMs = added('add-ms'), addLoadMs = added('add-load-ms');
  const cost = { geom: run?.geom, frameMs: [], bareMs: [], modeMs: [], tapMs: [] };
  const modeAddress = testPage + '?mode=live&level=mlb&seed=cost';
  const { identifier } = await call('Page.addScriptToEvaluateOnNewDocument', { source: `(${watchLoad})(${JSON.stringify({ addLoadMs })})` });
  const load = async url => {
    await go(url);
    return evaluate('loadTimes.loadedMs');
  };
  try {
    await call('Emulation.setCPUThrottlingRate', { rate: SLOWED });
    // Not counted: the first load fetches three.js. It is not the bare address, because the tap there leaves a mode in the tab's
    // history, and the same address loaded again would open that mode and no menu.
    await load(modeAddress);
    for (let i = 0; i < RUNS; i++) {
      cost.bareMs.push(await load(testPage));
      await until(() => evaluate('loadTimes.tapMs !== undefined'), 'No picture after the tap on a mode');
      cost.tapMs.push(await evaluate('loadTimes.tapMs'));
      if (!run) return console.log(`COST PASS Batting practice opened, ${cost.tapMs[0].toFixed(0)} ms from tap to picture`);
      cost.modeMs.push(await load(modeAddress));
      await needNames(evaluate, COST_NAMES);
      const frames = await runInPage(evaluate, timePitch, { addMs });
      cost.frameMs.push(middle(frames));
      console.log(`COST run ${i + 1}: ${frames.length} frames, median ${cost.frameMs[i].toFixed(2)} ms; loaded after ${cost.bareMs[i].toFixed(0)} ms `
        + `bare and ${cost.modeMs[i].toFixed(0)} ms with ?mode=; ${cost.tapMs[i].toFixed(0)} ms from a tap at once to the picture`);
    }
  } finally {
    await call('Emulation.setCPUThrottlingRate', { rate: 1 });
    await call('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }
  console.log(`COST the longest wait after a tap at once: ${Math.max(...cost.tapMs).toFixed(0)} ms, no limit`);
  closeRun(run, JSON.stringify(cost, null, 1) + '\n', costMisses);
}

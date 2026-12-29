// How a browser check drives the plays from above (page/main/plays-from-above.js, play-view.js): the plays' own clock, what each picture draws,
// the warnings that fail a run, and the ways into the full game. Used by plays-from-above-spec.mjs, plays-from-above-live.mjs and the pictures
// of a release (build-75/pictures-spec.mjs). The functions named "page side" are sent into the page as text, so each stands alone.
import { pageCaller } from './page-call.mjs';

// Page side, before the page itself runs: `window.clock`, the plays' own frames. clock.pass(ms) lets them go by; clock.until(test) lets them go by
// until `test` gives true, and says whether it did.
function ownClock() {
  const FRAME_MS = 20, MOST_MS = 60000, ask = window.requestAnimationFrame.bind(window), drop = window.cancelAnimationFrame.bind(window), MINE = -1;
  let now = 0, frame = null;
  window.requestAnimationFrame = call => {
    if (call.name !== 'playFrame') return ask(call);
    frame = call;
    return MINE;
  };
  window.cancelAnimationFrame = id => { if (id === MINE) frame = null; else drop(id); };
  const pass = ms => {
    for (const end = now + ms; now < end;) {
      now += FRAME_MS;
      const call = frame;
      frame = null;
      call?.(now);
    }
  };
  window.clock = { pass, until: test => {
    for (const end = now + MOST_MS; now < end && !test();) pass(FRAME_MS);
    return test();
  } };
}

// Page side, before the page itself runs: every warning that a play or the park is not drawn, shown or taken, and every error of the page, is kept
// with the play that was being drawn, over a refresh too.
function watchFaults() {
  const note = text => sessionStorage.setItem('faults', JSON.stringify([...JSON.parse(sessionStorage.getItem('faults') ?? '[]'), `${window.seen?.playing ?? 'no play'}: ${text}`]));
  const warn = console.warn.bind(console);
  console.warn = (...args) => {
    const text = args.join(' ');
    if (/not drawn|not shown|not taken|Nor is the park/.test(text)) note(text);
    warn(...args);
  };
  addEventListener('error', event => note(`error: ${event.message}`));
  addEventListener('unhandledrejection', event => note(`rejected: ${event.reason?.message ?? event.reason}`));
}

// Page side: `window.seen`. seen.last is what the last playView.draw drew: { t, play, moment, men: each man of playFigure.man with his place,
// labels: { x, y, w, h, alpha, text, px }, balls: { x, y, r } of the ball in the air, texts: every word written on the picture, the tags' too },
// in the picture's CSS px. seen.draw(moment) draws and gives
// it. seen.times gets { ms, first: of its play, what, t } for every draw since these were put on; seen.takes { ms, pieces, size } for every picture
// of the park. seen.playing names the play that is being drawn.
function watchDraws() {
  const sheet = document.querySelector('#plays-from-above canvas'), g = sheet.getContext('2d'), { playView, playFigure, parkFromAbove, renderer } = proof;
  const around = (owner, name, work) => {
    const own = owner[name];
    owner[name] = function (...args) { return work((...given) => own.apply(this, given), args); };
  };
  const seenPlays = new WeakSet();
  let now = null, label = null, oval = null, pieces = null;
  around(playFigure, 'man', (own, args) => {
    const [, { id, runs, slot, who, ball, waits, alpha, at, size, flat, ring }] = args;
    now?.men.push({ id, runs, slot, who, ball, waits, alpha, at: { x: at.x, y: at.y }, size, flat, ring });
    return own(...args);
  });
  around(g, 'roundRect', (own, args) => {
    const [x, y, w, h] = args;
    label = { x, y, w, h, alpha: g.globalAlpha };
    now?.labels.push(label);
    return own(...args);
  });
  around(g, 'fillText', (own, args) => {
    if (label) Object.assign(label, { text: args[0], px: parseFloat(g.font.match(/([\d.]+)px/)[1]) });
    label = null;
    now?.texts.push(args[0]);
    return own(...args);
  });
  around(g, 'ellipse', (own, args) => { oval = args; return own(...args); });
  // The halo round the ball in the air is the one fill of this color.
  around(g, 'fill', (own, args) => {
    if (oval && String(g.fillStyle).startsWith('rgba(255, 243, 209')) now?.balls.push({ x: oval[0], y: oval[1], r: oval[2] });
    return own(...args);
  });
  around(renderer, 'render', (own, args) => {
    if (pieces !== null && args[1] !== proof.camera) pieces++;
    return own(...args);
  });
  around(parkFromAbove, 'take', (own, args) => {
    pieces = 0;
    const begun = performance.now();
    own(...args);
    window.seen.takes.push({ ms: performance.now() - begun, pieces, size: args.map(Math.round) });
    pieces = null;
  });
  around(playView, 'draw', (own, [moment]) => {
    const drawing = now = { men: [], labels: [], balls: [], texts: [], t: moment.t, play: moment.play, moment }, entry = moment.play?.entry;
    seen.playing = entry ? `day ${proof.fullGame.day}, ${entry.words}` : 'no play';
    const first = !!moment.play && !seenPlays.has(moment.play);
    if (first) seenPlays.add(moment.play);
    const begun = performance.now();
    own(moment);
    seen.times.push({ ms: performance.now() - begun, first, what: entry ? seen.playing : null, t: moment.t });
    seen.last = drawing;
    now = null;
  });
  window.seen = { sheet, last: null, playing: null, times: [], takes: [],
    size: () => { const { width, height } = sheet.getBoundingClientRect(); return [width, height]; },
    draw: moment => { playView.draw(moment); return seen.last; } };
}

// Page side: keeps a saved player who goes by `name` (player/src/save.mjs), or with none takes the save away; the page reads it at its next load.
async function keepName(name) {
  const { DEFAULT_LOOK, SAVE_KEY, SAVE_VERSION, toText } = await import(new URL('player/player.mjs', location.href).href);
  if (!name) return localStorage.removeItem(SAVE_KEY);
  localStorage.setItem(SAVE_KEY, JSON.stringify({ version: SAVE_VERSION, active: 'check', players: [{ id: 'check', name, number: '7', bats: 'R', look: toText(DEFAULT_LOOK) }] }));
}

// Page side: picks a park as a player does: the sheet opened, which fills the list, the list changed, the sheet closed.
function pickPark(id) {
  document.getElementById('open-settings').click();
  const list = document.getElementById('pick-park');
  list.value = id;
  list.dispatchEvent(new Event('change'));
  document.getElementById('settings-done').click();
}

// The page driven. `clocked(false)` leaves the plays the browser's own frames, for what is timed; it takes hold at the next load.
export function driver({ go, refresh, evaluate, call, until, untilCity, changeSize, testPage }) {
  const run = pageCaller(evaluate);
  const screenIs = name => document.body.dataset.gameScreen === name && !document.body.hasAttribute('data-menu');
  const press = selector => run(at => document.querySelector(at).click(), selector);
  const scripts = [];
  let clock = null;
  const addScript = async source => (await call('Page.addScriptToEvaluateOnNewDocument', { source })).identifier;
  const removeScript = identifier => call('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  async function clocked(on) {
    if (on && !clock) clock = await addScript(`(${ownClock})()`);
    else if (!on && clock) { await removeScript(clock); clock = null; }
  }
  async function start() {
    scripts.push(await addScript(`(${watchFaults})()`));
    await clocked(true);
  }
  async function stop() {
    await clocked(false);
    while (scripts.length) await removeScript(scripts.pop());
  }
  // The faults kept since the last call, which fail the check named `during`; those `expected` matches are the check's own doing, and do not.
  async function check(during, expected = null) {
    const kept = await run(() => { const all = JSON.parse(sessionStorage.getItem('faults') ?? '[]'); sessionStorage.removeItem('faults'); return all; });
    const faults = kept.filter(fault => !expected?.test(fault));
    if (faults.length) throw Error(`${during}: the page warned or failed: ${faults.slice(0, 5).join(' | ')}`);
  }
  // The game has opened the view: its first frame does. With its own clock it stands at the start of its first step.
  async function opened() {
    await until(() => run(screenIs, 'between'), 'The full game did not open');
    await run(watchDraws);
    if (clock) await run(() => window.clock.pass(40));
    await until(() => run(() => !document.getElementById('plays-from-above').hidden), 'The first frame did not open the view');
  }
  // The full game going by, by the menu's signs: day `day` from its start, or with `goesOn` on with the day as the phone keeps it. Here and below,
  // `page` is the address of another copy of the page, and `park` the pick of a phone that holds none (shoot.mjs, `go`).
  async function between(width, height, { dpr = 2, day = 1, goesOn = false, page = testPage, park } = {}) {
    await changeSize(width, height, dpr);
    await go(page, { park });
    // An unfinished game would be asked about first, and the page has read it by now.
    if (!goesOn && await run(() => { const kept = localStorage.getItem(GameSave.KEY) !== null; localStorage.removeItem(GameSave.KEY); return kept; })) await refresh();
    for (const sign of ['[data-group=count]', '[data-group=days]', `#day-tabs [data-day="${day}"]`, '#day-detail [data-do=play]']) await press(sign);
    await opened();
  }
  // A tab that stands on day `day` of a phone that keeps `game`, or no game, is loaded again. `query`: the address's.
  async function standOn(day, game = null, query = '', { page = testPage, park } = {}) {
    await go(page + query, { park });
    await run((day, game) => {
      localStorage.removeItem(GameSave.KEY);
      if (game) GameSave.open(localStorage).keep(game);
      history.pushState({ mode: 'slow', day }, '');
    }, day, game);
    await refresh();
  }
  const openOn = async ({ day, game }, query, how) => { await standOn(day, game, query, how); await opened(); };
  // Lets the plays' frames go by until the step is `kind`.
  const toStep = async kind => {
    if (!await run(kind => window.clock.until(() => document.body.dataset.playStep === kind), kind)) throw Error(`The step "${kind}" did not come`);
  };
  // A finger on the middle of what `selector` names: what the browser makes of it is the press.
  async function tap(selector) {
    const at = await run(selector => { const { left, top, width, height } = document.querySelector(selector).getBoundingClientRect(); return { x: left + width / 2, y: top + height / 2 }; }, selector);
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await evaluate('new Promise(done => setTimeout(done, 100))');
  }
  const name = own => run(keepName, own);
  // A park is on when it stands, and with it the city of one that has a place in a city.
  const parkIsOn = id => untilCity(() => run(id => proof.parkScene.shown?.id === id && !proof.parkCity?.isMissing, id), `The park ${id} did not come on, with its city`);
  async function park(id) {
    await run(pickPark, id);
    await parkIsOn(id);
  }
  return { run, press, screenIs, start, stop, clocked, check, opened, between, standOn, openOn, toStep, tap, name, park, parkIsOn, addScript, removeScript };
}

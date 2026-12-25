// Browser rows for the Hitting setting (bb-1891): which hitting an address opens with, a change that outlives a refresh, a change with
// the pitch in the air, and a real tap, hold and derby swing with Standard on. `node shoot.mjs check` runs them.
// hitting-check.mjs holds the rest of the setting in node.
import { HOMER_TAPS, chooseSetting, judgedBy } from './derby-rows.mjs';
import { pillPairs } from './field-spot-spec.mjs';
import { middlePitch, swingSeen } from './game-spec.mjs';
import { pageCaller } from './page-call.mjs';

export const SIZES = [[390, 844], [412, 807]];
// The sheet is also measured on the narrowest phone, and a choice keeps this much room to spare, CSS px: a phone's font can be wider.
const SHEET_SIZES = [[360, 844], ...SIZES];
export const SPARE = 8;
// The sheet's three selects with a label beside them: the row that measures each, its label and its choices. Aim comes before Controls,
// whose last choice, Hold, hides the Aim row.
const SELECTS = {
  aim: { id: 'C15c', label: 'Aim', choices: ['auto', 'tap'] },
  hitting: { id: 'C15', label: 'Hitting', choices: ['standard', 'new'] },
  'batting-controls': { id: 'C15b', label: 'Controls', choices: ['tap', 'hold'] }
};
// Under the ball, in: a Standard swing here is hit in the air.
const TOUCH = HOMER_TAPS.standard;
// The three swings of a real finger: the mode, the Controls choice, how long it is down, ms, and the swing it makes.
const SWINGS = {
  'a tap': { mode: 'live', control: 'tap', down: 60, choice: 'normal' },
  'a hold': { mode: 'live', control: 'hold', down: 610, choice: 'power' },
  'a derby swing': { mode: 'derby', control: 'tap', down: 60, choice: 'power' }
};

// Page side: what is in force, what the phone keeps and what the address says.
const settingNow = () => ({ hitting: document.getElementById('hitting').value, aim: document.getElementById('aim').value,
  saved: localStorage.getItem('count.hitting'), address: location.search });

// Page side: the derby round and its pitch.
function roundNow() {
  const { derbyMode: { round: { outs, feet, homers, streak } }, game: { phase, pitch } } = proof;
  return { outs, feet, homers, streak, phase, pitch: pitch.number };
}

// Page side: throws a pitch on the real clock and opens Settings as soon as it is in the air.
const openInFlight = () => new Promise(done => {
  proof.startPitch();
  const look = () => {
    if (proof.game.phase !== 'flight') return requestAnimationFrame(look);
    document.getElementById('open-settings').click();
    done();
  };
  look();
});

// Page side: closes Settings and swings at the pitch that waited, on time. `read` is roundNow and `judge` is judgedBy.
async function closeAndSwing(read, judge) {
  const { game, screen, CONTACT_POSE_MS } = proof, closed = new Promise(done => document.getElementById('settings-sheet').addEventListener('close', done, { once: true }));
  document.getElementById('settings-done').click();
  await closed;
  const before = read(), { pitch } = game, at = screen(pitch.crossing);
  kit.tap(at.x, at.y, pitch.releaseAt + pitch.stretch * (pitch.flightMs + pitch.bestMs - CONTACT_POSE_MS));
  const judged = judge();
  kit.finish();
  proof.derbyMode.cancel();
  return { before, judged, after: read() };
}

// Page side: where on the screen, and when on the page's clock, a finger swings at this pitch: `dx`, `dy` in off the ball, `ms` off its best moment.
export function touchFor({ dx, dy, ms }) {
  const { game: { pitch }, screen, CONTACT_POSE_MS } = proof, aim = pitch.crossing.clone(), box = field.getBoundingClientRect();
  aim.x += dx * .0254; aim.y += dy * .0254;
  const at = screen(aim);
  return { x: box.left + at.x, y: box.top + at.y, epochMs: performance.timeOrigin + pitch.releaseAt + pitch.stretch * (pitch.flightMs + pitch.bestMs + ms - CONTACT_POSE_MS) };
}

// Page side: ends the pitch and reads the result on the screen.
export function resultShown() {
  kit.finish();
  proof.derbyMode.cancel();
  const text = document.getElementById('result');
  return { phase: proof.game.phase, shown: text.getClientRects().length > 0 && text.textContent === proof.game.result?.text, text: text.textContent };
}

// Page side: whether the select `id` keeps to the sheet and shows the whole of its choice. `fits` is choiceFits.
export function selectRow(id, fits) {
  const select = document.getElementById(id), box = select.getBoundingClientRect(), sheet = document.getElementById('settings-sheet').getBoundingClientRect();
  return { choice: select.selectedOptions[0].textContent, ...fits(select), inSheet: box.width > 0 && box.left >= sheet.left && box.right <= sheet.right };
}
// Whether that row, as selectRow saw it, is whole with SPARE to spare.
export const rowFits = ({ inSheet, text, room }) => inSheet && text + SPARE <= room;

// What the spec does to the phone: its Settings, the choices it keeps, and a finger on its glass.
export const phoneHands = ({ evaluate, call, until }) => ({
  openSettings: () => evaluate('document.getElementById("open-settings").click()'),
  async closeSettings() {
    await evaluate('document.getElementById("settings-done").click()');
    await until(() => evaluate('!document.getElementById("settings-sheet").open'), 'Settings stayed open');
  },
  forget: () => evaluate('for (const key of ["count.hitting", "count.batting-controls", "count.aim"]) localStorage.removeItem(key)'),
  // A finger down for `down` ms at the page's own time: a tap swings as it lands, a hold as it lifts.
  async touch({ x, y, epochMs }, { control, down }) {
    const from = control === 'hold' ? epochMs - down : epochMs;
    await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp: from / 1000 });
    await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: (from + down) / 1000 });
  }
});

export async function hittingSpec({ testPage, go, refresh, evaluate, call, until, changeSize, shot, phone, derbyPitch, choiceFits, pageErrors }) {
  const failed = [], row = (name, ok, seen) => {
    console.log('HITTING ' + (ok ? 'PASS ' : 'FAIL ') + name + ' | ' + JSON.stringify(seen));
    if (!ok) failed.push(name);
  };
  const run = pageCaller(evaluate);
  const { openSettings, closeSettings, forget, touch } = phoneHands({ evaluate, call, until });
  // The page as the owner gets it, but for his taps: he aims them himself, since these rows touch the ball on purpose.
  const asOwner = address => go(testPage + address + '&aim=tap', { asOwner: true });
  await changeSize(...phone);

  // ---- Which page `go` opens ----
  const menus = [];
  for (const address of ['', '?v=hitting']) {
    await go(testPage + address);
    menus.push([await evaluate('document.body.hasAttribute("data-menu")'), await evaluate('location.search')]);
  }
  row('T9 an address with no key, or only v, opens the menu', JSON.stringify(menus) === '[[true,""],[true,"?v=hitting"]]', menus);
  await forget();
  const opened = [];
  for (const [address, how] of [['?level=hs'], ['?level=hs&contact=old'], ['?level=hs&aim=auto'], ['?level=hs', { asOwner: true }]]) {
    await go(testPage + address, how);
    const { hitting, aim, address: at } = await run(settingNow);
    opened.push([at, hitting, aim]);
  }
  row('T10 go asks for New and for taps he aims beside another key, each unless it is named, and leaves the owner\'s address alone',
    JSON.stringify(opened) === JSON.stringify([['?level=hs&contact=new&aim=tap', 'new', 'tap'], ['?level=hs&contact=old&aim=tap', 'standard', 'tap'],
      ['?level=hs&aim=auto&contact=new', 'new', 'auto'], ['?level=hs', 'standard', 'auto']]), opened);

  // ---- A change under an address that names the hitting ----
  await go(testPage + '?contact=old&mode=live');
  const steps = { opened: await run(settingNow) };
  await openSettings();
  await run(chooseSetting, 'hitting', 'new');
  await closeSettings();
  steps.done = await run(settingNow);
  await refresh();
  steps.refreshed = await run(settingNow);
  row('C6 New chosen under ?contact=old stays after Done and after a refresh, and only contact leaves the address', steps.opened.hitting === 'standard'
    && [steps.done, steps.refreshed].every(({ hitting, saved, address }) => hitting === 'new' && saved === 'new' && address === '?mode=live&aim=tap'), steps);

  // ---- A change with the pitch in the air, in the middle of a derby round ----
  for (const [from, to] of [['standard', 'new'], ['new', 'standard']]) {
    await evaluate(`localStorage.setItem("count.hitting","${from}")`);
    await asOwner('?mode=derby&level=mlb&seed=shots');
    await evaluate('proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)');
    // An out and then a homer: a round with something of everything in it.
    await run(derbyPitch, { dx: 0, dy: 14, ms: 0 }, null);
    for (let i = 0; i < 8 && !(await run(derbyPitch, HOMER_TAPS[from], null)).homer; i++);
    await run(openInFlight);
    const waiting = await run(roundNow);
    await run(chooseSetting, 'hitting', to);
    const { before, judged, after } = await run(closeAndSwing, roundNow, judgedBy);
    row(`C11b from ${from} to ${to} with the pitch in the air: the round and the pitch go on, and the swing is judged the new way`,
      waiting.phase === 'flight' && waiting.outs > 0 && waiting.feet > 0 && waiting.streak > 0 && JSON.stringify(before) === JSON.stringify(waiting)
      && judged === to && after.phase === 'review' && after.pitch === waiting.pitch && after.outs + after.homers === waiting.outs + waiting.homers + 1,
      { waiting, before, judged, after });
  }
  await forget();

  // ---- Standard, as the owner gets it, at his two sizes ----
  for (const [width, height] of SHEET_SIZES) {
    const size = `${width}x${height}`;
    await changeSize(width, height, 2);
    await asOwner('?mode=live&level=mlb&seed=hitting');
    await openSettings();
    for (const [select, { id, label, choices }] of Object.entries(SELECTS)) for (const value of choices) {
      await run(chooseSetting, select, value);
      const seen = await run(selectRow, select, choiceFits);
      row(`${id} ${size} the ${label} select shows the whole of its choice with ${SPARE} px to spare, ${value}`, rowFits(seen), seen);
    }
    await shot(`settings-${size}`);
    await closeSettings();
    await forget();
  }
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`;
    await changeSize(width, height, 2);
    await asOwner('?mode=live&level=mlb&seed=hitting');
    const faults = await run(pillPairs);
    row(`C15 ${size} every Standard swing's label fits the pill`, !faults.length, faults);
    for (const [name, swing] of Object.entries(SWINGS)) {
      await forget();
      const errors = pageErrors();
      // With this seed the hold's scattered aim meets the ball too, so every picture shows a hit.
      await asOwner(`?mode=${swing.mode}&level=mlb&seed=hitting-6`);
      await openSettings();
      await run(chooseSetting, 'batting-controls', swing.control);
      await closeSettings();
      await run(middlePitch, true);
      await touch(await run(touchFor, TOUCH), swing);
      const { swung, choice, ms } = await run(swingSeen), judged = await run(judgedBy), result = await run(resultShown);
      row(`C15 ${size} ${name} with Standard on swings and shows its result`, swung && judged === 'standard' && choice === swing.choice
        && result.phase === 'review' && result.shown && pageErrors() === errors, { swung, judged, choice, ms, ...result });
      await shot(`hitting-${size}-${name.split(' ')[1]}`);
    }
  }
  await forget();
  await changeSize(...phone);
  if (failed.length) throw Error('hitting failed: ' + failed.join('; '));
}

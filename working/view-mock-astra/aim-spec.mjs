// Browser rows for the Aim setting (bb-1952) as the owner first gets it, Automatic with nothing saved, at his two sizes: a real tap away
// from the ball swings and shows its result, the review marks the page's aim and not his finger, and the Aim row and the pill's
// labels fit. `node shoot.mjs check` runs them. aim-check.mjs holds the rest of the setting in node, and hitting-spec.mjs the
// width of the row's two choices and which aim an address opens with.
import { chooseSetting, judgedBy } from './derby-rows.mjs';
import { pillPairs } from './field-spot-spec.mjs';
import { curvePoints, overlayPaint } from './forgive-proof.mjs';
import { middlePitch, swingSeen } from './game-spec.mjs';
import { SIZES, SPARE, phoneHands, resultShown, rowFits, selectRow, touchFor } from './hitting-spec.mjs';
import { pageCaller } from './page-call.mjs';

const HITTINGS = { standard: '', new: '&contact=new' }, MODES = ['live', 'derby'];
// Where the finger lands, in off the ball: far from any aim of the page's below, inside the touch area, and on the side away from the
// bat's handle, so nothing of the drawn swing is near it. The slugger who bats in every row is right-handed and stands at -x.
const FINGER = { dx: 10, dy: 6 };
// Two pitches in a row on one page: when each is tapped, ms off its arrival, and whether the bat meets the ball.
const TOUCHES = { 'a hit': { ms: 8, hit: true }, 'a miss': { ms: -120, hit: false } };
// The page draws its miss from the seed and the pitch's number. This is the first of aim-1, aim-2, ... with which, under both hittings and
// in both modes, the first pitch is hit fair for a tap 2 to 14 ms late and the second is missed for one 114 to 126 ms early. It was found in
// node: `openPage` of stand-in-page.mjs at the addresses below, the slugger pinned and the practice arm on the mound as `go` does, each
// pitch thrown down the middle, and the taps made with `tapOff`.
const SEED = 'aim-1';
const NEAR_PX = 12, SAME_PX = 1;   // NEAR_PX: a mark this close to the finger's spot would look like it was put there

// Page side: the Aim row in the open Settings. `row` is selectRow and `fits` is choiceFits.
function aimRow(row, fits) {
  const select = document.getElementById('aim');
  return { shown: select.getClientRects().length > 0, disabled: select.disabled, ...row('aim', fits) };
}

// Page side: the review of a swing whose finger was at `touch`: where its marks are, px in the field, and what its tag says. `paint` is
// overlayPaint, `curve` is curvePoints and `spotOf` is touchFor. The ball in play has a mark of its own, which can be anywhere.
function reviewMarks(paint, curve, spotOf, touch, samePx) {
  const { game: { swing, pitch }, baseball, screen, THREE } = proof, log = paint(curve, proof.render);
  const at = point => { const { x, y } = screen(point); return [x, y]; }, gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const box = field.getBoundingClientRect(), { x, y } = spotOf(touch), finger = [x - box.left, y - box.top];
  const { position } = baseball, ballInPlay = [at(position), at(new THREE.Vector3(position.x, 0, position.z))];
  const rounds = log.filter(({ round }) => round).map(({ round: [x, y, r], paint, color }) => ({ spot: [x, y], r, paint, color }));
  const lines = log.filter(({ paint, points }) => paint === 'stroke' && points.length === 2).map(({ points }) => points);
  const color = park.style.getPropertyValue('--tap-color'), aim = at(swing.point), plate = at(pitch.crossing);
  const right = new THREE.Vector3().setFromMatrixColumn(proof.camera.matrixWorld, 0);
  const radius = screen(pitch.crossing.clone().addScaledVector(right, baseball.geometry.parameters.radius)).x - plate[0];
  const crossing = rounds.some(mark => gap(mark.spot, plate) < samePx && Math.abs(mark.r - radius) < .05
    && (swing.contact.contact ? mark.paint === 'stroke' && mark.color === pitch.type.color : mark.paint === 'image'));
  const others = [...rounds.map(({ spot }) => spot), ...lines.flat()].filter(spot => ballInPlay.every(own => gap(spot, own) >= samePx));
  const tag = document.getElementById('tap-tag');
  return { crossing, dotsOff: rounds.filter(({ paint, color: filled }) => paint === 'fill' && filled === color).map(({ spot }) => gap(spot, aim)),
    lineOff: Math.min(...lines.map(([from, to]) => Math.max(gap(from, aim), gap(to, plate)))),
    fingerToMark: Math.min(...others.map(spot => gap(spot, finger))), fingerToAim: gap(finger, aim),
    tag: tag.hidden ? '' : tag.textContent, aimIn: swing.point.distanceTo(pitch.crossing) / .0254 };
}

export async function aimSpec({ testPage, go, evaluate, call, until, changeSize, shot, phone, choiceFits, pageErrors }) {
  const failed = [], row = (name, ok, seen) => {
    console.log('AIM ' + (ok ? 'PASS ' : 'FAIL ') + name + ' | ' + JSON.stringify(seen));
    if (!ok) failed.push(name);
  };
  const run = pageCaller(evaluate), { openSettings, closeSettings, forget, touch } = phoneHands({ evaluate, call, until });
  // The page as the owner gets it with nothing saved; New is asked for by the address, which saves nothing either.
  const openFresh = async (hitting, mode) => {
    await forget();
    await go(`${testPage}?mode=${mode}&level=mlb&seed=${SEED}${HITTINGS[hitting]}`, { asOwner: true });
  };
  for (const [width, height] of SIZES) {
    const size = `${width}x${height}`;
    await changeSize(width, height, 2);

    // ---- The Aim row ----
    await openFresh('standard', 'live');
    await openSettings();
    const underTap = await run(aimRow, selectRow, choiceFits);
    row(`A20 ${size} under Tap the Aim row shows Automatic with ${SPARE} px to spare`,
      underTap.shown && !underTap.disabled && underTap.choice === 'Automatic' && rowFits(underTap), underTap);
    await shot(`aim-${size}-settings-tap`);
    await run(chooseSetting, 'batting-controls', 'hold');
    const underHold = await run(aimRow, selectRow, choiceFits);
    row(`A20 ${size} under Hold the Aim row is gone`, !underHold.shown, underHold);
    await shot(`aim-${size}-settings-hold`);
    await run(chooseSetting, 'batting-controls', 'tap');
    await closeSettings();
    await run(middlePitch, true);
    await openSettings();
    const inFlight = await run(aimRow, selectRow, choiceFits);
    row(`A20 ${size} with a pitch in the air the Aim row is there and greyed`, inFlight.shown && inFlight.disabled && rowFits(inFlight), inFlight);
    await shot(`aim-${size}-settings-pitch`);
    await closeSettings();

    for (const hitting of Object.keys(HITTINGS)) for (const mode of MODES) {
      const name = `${size} ${hitting} ${mode}`, picture = `aim-${size}-${hitting}-${mode}`;
      // ---- The pill ----
      await openFresh(hitting, mode);
      const faults = await run(pillPairs);
      row(`A20 ${name} every label fits the pill`, !faults.length, faults);
      if (hitting === 'standard' && mode === 'live') {
        await evaluate('document.getElementById("approach-pill").click()');
        await shot(`${picture}-pill-menu`);
      }

      // ---- A real tap away from the ball, and its review ----
      const errors = pageErrors();
      await openFresh(hitting, mode);
      for (const [what, { ms, hit }] of Object.entries(TOUCHES)) {
        await run(middlePitch, true);
        await touch(await run(touchFor, { ...FINGER, ms }), { control: 'tap', down: 60 });
        const seen = await run(swingSeen), judged = await run(judgedBy), result = await run(resultShown);
        row(`A20 ${name} a tap away from the ball swings and shows its result, ${what}`, seen.swung && seen.hit === hit && judged === hitting
          && result.phase === 'review' && result.shown && pageErrors() === errors, { swung: seen.swung, hit: seen.hit, ms: seen.ms, judged, ...result });
        if (!seen.swung) continue;   // no swing, so no marks: the row above has failed
        // A hard hit shakes the derby's camera for a moment, and the marks move with it.
        await until(() => evaluate('proof.derbyMode.shake(performance.now()) === null'), 'The camera kept shaking');
        const marks = await run(reviewMarks, overlayPaint, curvePoints, touchFor, { ...FINGER, ms }, SAME_PX);
        row(`A16 ${name} the review marks the page's aim and nothing at the finger, ${what}`, marks.dotsOff.length === 1 && marks.dotsOff[0] < SAME_PX
          && marks.crossing && marks.lineOff < SAME_PX && marks.fingerToMark > NEAR_PX && marks.fingerToAim > NEAR_PX && marks.tag === `Auto aim ${marks.aimIn.toFixed(1)} in`, marks);
        await shot(`${picture}-${what.split(' ')[1]}`);
      }
    }
  }
  await forget();
  await changeSize(...phone);
  if (failed.length) throw Error('aim failed: ' + failed.join('; '));
}

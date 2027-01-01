// Both screens run the park and the view from above on the same play clock.
// The park borrows the step until the fade ends, a skip, or a return to the ordinary play on error.
const playTrot = (() => {
  const sheet = $('plays-from-above').querySelector('canvas'), signBox = $('play-sign');
  let active = null, covered = 0;

  function cover(share) {
    if (share === covered) return;
    sheet.style.opacity = share ? 1 - share : '';
    document.body.toggleAttribute('data-trot', share > 0);
    covered = share;
  }
  function leave(step) {
    if (!active || active.step !== step) return;
    step.dur = active.dur;
    step.trot = null;
    active = null;
    cover(0);
    fullGameScreen.write(signBox, '');
    try {
      homerTrot.leave();
    } catch (error) {
      console.warn(`The field after the home run was not drawn: ${error.message}`);
    }
  }
  function failed(error) {
    console.warn(`The home run trot was not drawn: ${error.message}`);
    leave(active.step);
  }
  function ready(step, repaint) {
    const { play, still } = step;
    if (!play?.entry.play.homer || play.entry.side !== GameRules.HOME || !parkScene.on) return;
    active = { step, repaint, dur: step.dur };
    try {
      step.trot = homerTrot.plan(play, still, trotSign(play));
      step.dur = step.trot.shown.to;
    } catch (error) {
      failed(error);
    }
  }
  // False leaves the ordinary picture and sign to the screen, including after a failed draw.
  function draw(step, board, more, changed) {
    const { trot, t } = step;
    if (!trot) return false;
    try {
      const { sign } = trot, hangs = t >= sign.from && t < sign.to;
      fullGameScreen.write(signBox, hangs ? sign.html : '');
      if (hangs) step.announced = true;
      cover(homerTrot.show(trot, t, changed));
      if (covered < 1) playRunner.draw(step, board, { ...more, shift: homerTrot.joltAt(trot, t) });
      return true;
    } catch (error) {
      failed(error);
      return false;
    }
  }
  // A resize, a city arriving or a lost graphics context can change the picture even when paused.
  function recover(error) {
    const { repaint } = active;
    failed(error);
    repaint();
  }
  canvas.addEventListener('webglcontextlost', () => {
    if (active) recover(new Error('the graphics memory was lost'));
  });
  function redraw() {
    if (!covered) return false;
    const { step } = active;
    try {
      homerTrot.show(step.trot, step.t);
    } catch (error) {
      recover(error);
    }
    return true;
  }
  return { ready, draw, leave, redraw };
})();

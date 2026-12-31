// One view and clock for the plays from above. Each screen chooses its own steps and what follows them.
const playRunner = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const STILL_MS = 1600;
  function open(names) {
    resize();
    playView.open(names);
  }
  function step(kind, dur, glide) {
    const still = calm.matches, from = glide && !still ? playView.viewOf() : null;
    return { kind, dur, still, from, t: 0 };
  }
  function ready(entry) {
    const play = PlayTimeline.make(entry, COUNT_PARK);
    playView.ready(play);
    return play;
  }
  const at = step => step.still && step.play ? step.play.dur : step.t;
  function draw(step, { bases, outs, half }, more) {
    const { play = null, from, still } = step;
    playView.draw({ play, t: at(step), bases, outs, batting: half, from, still, step, ...more });
  }
  function advance(step, ms, end) {
    if (pitchWaiting()) {
      playClock.hold('page');
      return false;
    }
    step.t += ms;
    if (step.t >= step.dur) end();
    return true;
  }
  // Let a press finish on the button it started on, even across a step change.
  function holdOn(part, active) {
    part.addEventListener('pointerdown', () => { if (active()) playClock.hold('finger'); });
  }
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => playClock.release('finger'));
  const pageBack = () => { if (!pitchWaiting()) playClock.release('page'); };
  document.addEventListener('visibilitychange', pageBack);
  $('settings-sheet').addEventListener('close', pageBack);

  return { open, step, ready, at, draw, advance, holdOn, STILL_MS };
})();

// ---- The clock of the plays from above ----
// One loop of frames that can stand still. `start(tick)` asks for one frame; each frame calls tick(ms since the last one: 0 at the first, at most
// LONGEST_MS), and another is asked for only when it gave true and there is no reason to stand still. After a pause the first step is 0 ms again,
// so the time that stood still is never made up for.
const playClock = (() => {
  const LONGEST_MS = 60;   // a slow frame does not jump over what happens
  const reasons = new Set();
  let tick = null, asked = 0, last = null;

  function ask() {
    if (tick && !asked && !reasons.size) asked = requestAnimationFrame(playFrame);
  }
  function pause() {
    cancelAnimationFrame(asked);
    asked = 0;
    last = null;
  }
  function playFrame(now) {
    const ms = last === null ? 0 : Math.min(LONGEST_MS, now - last), mine = tick;
    asked = 0;
    last = now;
    if (mine(ms)) ask();
    // Nothing more to do, and `mine` has not started the clock anew.
    else if (!asked) {
      pause();
      tick = null;
    }
  }
  return {
    start(next) {
      pause();
      tick = next;
      ask();
    },
    // Stands still for `reason` until that reason is let go.
    hold(reason) {
      reasons.add(reason);
      pause();
    },
    release(reason) {
      reasons.delete(reason);
      ask();
    },
    // Over, with every reason to stand still.
    stop() {
      pause();
      tick = null;
      reasons.clear();
    }
  };
})();

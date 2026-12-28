// Saves the look while it is being changed.
const ASK_EVERY_MS = 250;

// textNow() gives the look as text. It is asked again and again, and when the page is hidden or left; write() asks now. Saved are only the choices that are
// not as they were the time before, the first time being this call, so that what another tab saved meanwhile stays: he who changes nothing writes nothing,
// whatever the save has. But with no save there is nothing of another tab's to keep, and what he does not change would be lost: then all he sees is saved.
// saved() is called after each save. stop() ends it.
function saveWhileOpen(textNow, saved = () => {}) {
  const choicesNow = () => choicesOf(lookIn(textNow()));
  let last = choicesNow();
  function write() {
    const now = choicesNow(), changed = Object.entries(now).filter(([name, value]) => value !== last[name]);
    if (!changed.length) return;
    savedPlayers.change({ look: savedPlayers.now().from === 'no save' ? now : Object.fromEntries(changed) });
    last = now;
    saved();
  }
  // Said once, not four times a second. write() can still be tried.
  function ask() {
    try { write(); } catch (error) {
      stop();
      console.error('The player is not saved while he is changed', error);
    }
  }
  function stop() {
    clearInterval(timer);
    removeEventListener('pagehide', ask);
    document.removeEventListener('visibilitychange', ask);
  }
  const timer = setInterval(ask, ASK_EVERY_MS);
  addEventListener('pagehide', ask);
  document.addEventListener('visibilitychange', ask);
  return { write, stop };
}

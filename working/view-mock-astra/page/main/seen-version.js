// ---- Who sees the splash ----
// Once after each update: a device with saved game data, on a newer build than the last one seen on it. The last build seen is kept under
// SEEN_KEY; builds before 66 kept none, so saved game data without it is an update too.
const SEEN_KEY = 'count-seen-version', NONE_SEEN = 0;
// Every key whose value means that somebody has played here. news-check.mjs finds every key the page reads or writes, and fails on one that is
// neither here nor among its stated exceptions.
const SAVED_KEYS = ['count-lineup', 'count-full-game', 'count-swing-daily', 'count-swing-daily-old', 'count-derby', 'count-derby-rounds', 'count-ring-size', LAST_PITCHER_KEY, 'count-players', 'count-players-old', 'count.aim', 'count.hitting', 'count.batting-controls', 'count-parks', 'count-park'];

const hasPlayed = (store, keys) => keys.some(key => store.getItem(key) !== null);

function lastSeen(store) {
  const kept = store.getItem(SEEN_KEY);
  if (kept === null) return null;
  const build = Number(kept);
  if (Number.isInteger(build)) return build;
  console.warn(`The last version seen (${kept}) is no build number, so none counts as seen`);
  return NONE_SEEN;
}

// Keeps `build` as the last one seen on this device. False, with one warning, where nothing can be saved.
function keepSeen(store, build) {
  try {
    store.setItem(SEEN_KEY, String(build));
    return true;
  } catch (error) {
    console.warn(`The version seen was not saved, so What’s New does not open by itself (${error.message})`);
    return false;
  }
}

// Play on the splash makes `build` the last one seen. An older page still open in another tab never puts its smaller number over a larger one.
function markSeen(store, build) {
  keepSeen(store, Math.max(build, lastSeen(store) ?? NONE_SEEN));
}

// Is the splash due? Asked once at every opening, before a game can start: starting one saves by itself. `played` is hasPlayed() at that moment
// and `onMenu` whether the page opens on the main menu. A new player's build counts as seen at once, so what he saves today is no update tomorrow.
function showsSplash({ store, build, played, onMenu }) {
  const seen = lastSeen(store);
  if (!played) {
    if (seen === null) keepSeen(store, build);
    return false;
  }
  if (!onMenu || build <= (seen ?? NONE_SEEN)) return false;
  // Where nothing can be saved it would come back every time. This write leaves what has been seen as it was.
  return keepSeen(store, seen ?? NONE_SEEN);
}

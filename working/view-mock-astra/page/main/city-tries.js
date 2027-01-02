// ---- A phone that cannot hold the city ----
// The browser ends a page that takes more memory than the phone has, and tells nobody. So the phone keeps how often the page ended while a city was
// being made: the count is written as a making begins and taken away as it ends, well or badly. After MOST such endings in a row no city is asked
// for until a new version. The park stays under the night sky. A page that is left in the ordinary way does not count, and neither does a hidden one,
// which a phone ends without telling: hiding the page takes the count away, and it is written again when the page is seen, for the making still runs.
const cityTries = (() => {
  const KEY = 'count-city-tries', MOST = 2, NONE = 0;
  let isUnderWay = false, hasWarned = false;

  // The unfinished makings of this version. `kept`: the text on the phone.
  function read(kept) {
    if (kept === null) return NONE;
    try {
      const { version, count } = JSON.parse(kept);
      if (!Number.isInteger(version) || !Number.isInteger(count)) throw new Error('not a version and a count');
      return version === VERSION ? count : NONE;
    } catch (error) {
      console.warn(`The unfinished makings of the city could not be read, so none counts (${error.message})`);
      return NONE;
    }
  }
  function keep(text) {
    try {
      if (text === null) deviceStore.removeItem(KEY);
      else deviceStore.setItem(KEY, text);
    } catch (error) {
      if (!hasWarned) console.warn(`The making of the city could not be noted (${error.message})`);
      hasWarned = true;
    }
  }
  let before = read(deviceStore.getItem(KEY));
  const write = () => keep(JSON.stringify({ version: VERSION, count: before + 1 }));
  const takeAway = () => keep(null);
  // The count is on the phone only while a making is under way on a page that is seen.
  function note(isHidden) {
    if (!isUnderWay) return;
    if (isHidden) takeAway(); else write();
  }
  addEventListener('pagehide', () => note(true));
  document.addEventListener('visibilitychange', () => note(document.hidden));
  return {
    get mayBegin() { return before < MOST; },
    begin() {
      isUnderWay = true;
      note(document.hidden);
    },
    end() {
      if (!isUnderWay) return;
      isUnderWay = false;
      // A making that ended breaks the row.
      before = NONE;
      takeAway();
    }
  };
})();

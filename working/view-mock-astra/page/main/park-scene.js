// ---- The picked park in the scene ----
// Every park is loaded, the one a new player gets too. `want(id)` says which, and `settle()` puts it on as soon as its file is there and no pitch is on
// its way. Both the making of a park and its first picture, which readies its materials, happen in there. Until the first one stands, every pitch
// and the plays from above wait, also when it cannot be had: park-loading.js covers the field and offers what can be done.
const parkScene = (() => {
  const MOST_LOAD_MS = 10_000;
  const changeListeners = [], waitListeners = [], waiting = [];
  // `wanted` and `shown` are descriptions, `made` is the drawn park; `shown` and `made` are null while none stands yet. `failed`: the number of the
  // failure that keeps the wanted one away, 0 for none, so that a second one in a row is told apart. `held`: none is to stand there for now.
  let makePark = null, wanted = null, shown = null, made = null, failed = 0, failures = 0, held = false;
  // `tries`: how often the parks' file was asked for. `asked`: the try whose error counts, 0 for none. `limit`: the timer of this pick or try.
  let tries = 0, asked = 0, limit = 0;
  const tell = listeners => { for (const listener of listeners) listener(); };

  // A park may stand now, or the file is there: a pitch that waits is let go when one does.
  function tellWait() {
    if (shown) for (const go of waiting.splice(0)) go();
    tell(waitListeners);
  }
  function noMoreWaiting() {
    clearTimeout(limit);
    asked = 0;
  }
  function giveUp(error) {
    console.warn(`The picked park could not be shown (${error.message})`);
    noMoreWaiting();
    failed = ++failures;
    tell(changeListeners);
    tellWait();
  }
  // The same address again would share the answer of the first try, or wait with it for one that never comes. So each later try has its own.
  const ask = () => ++tries === 1 ? import('./park/park.mjs') : import(`./park/park.mjs?v=${VERSION}&try=${tries}`);
  function askAnew() {
    const answer = ask(), mine = asked = tries;
    answer.then(module => {
      // Of several tries the first to come is used, one that was given up too.
      if (shown) return;
      ({ makePark } = module);
      noMoreWaiting();
      failed = 0;
      settle();
      tellWait();
    }, error => {
      if (asked === mine && !shown) giveUp(error);
      else console.warn(`The parks' file did not come, and nothing waits for this try any more (${error.message})`);
    });
  }
  function startLimit() {
    clearTimeout(limit);
    limit = setTimeout(() => giveUp(new Error(`not there after ${MOST_LOAD_MS / 1000} s`)), MOST_LOAD_MS);
  }
  // Every pick has its own time. A file that is still on its way serves the next pick too.
  function load() {
    startLimit();
    if (!asked) askAnew();
  }
  // What he presses when no park came: always a new try, for the one before may never answer.
  function retry() {
    if (shown) return;
    failed = 0;
    startLimit();
    askAnew();
    tellWait();
  }
  function put(park) {
    if (!made) scene.add((made = makePark({ mood: fieldLight.mood, grounds: [ground, farGround], pictures: { skinPicture, noise: tile, turf: turfTile } })).object);
    made.show(park);
    noMoreWaiting();
    fieldLight.use(made.groundLight);
    shown = park;
    drawNow();
  }
  function takeOff() {
    if (made) {
      scene.remove(made.object);
      made.dispose();
    }
    made = shown = null;
    fieldLight.use(null);
  }
  // The park that stood before one that threw: made anew, for that one may have left it half changed. It is his pick again.
  function putBack(park, thrown) {
    try { put(park); } catch (error) {
      console.warn(`Nor could the park from before (${error.message})`);
      return takeOff();
    }
    wanted = park;
    // The speed test wants parks he did not pick.
    if (parkChoice.id === thrown.id) parkChoice.choose(park.id);
  }
  function settle() {
    // One that threw would throw again before every pitch. The same park by its content: he may have changed it in the builder.
    if (held || failed || !makePark || pitchUnderway() || JSON.stringify(wanted) === JSON.stringify(shown)) return;
    const before = shown, park = wanted;
    try { put(park); } catch (error) {
      takeOff();
      if (before) putBack(before, park);
      return giveUp(error);
    }
    tell(changeListeners);
  }
  function want(id) {
    const park = parkChoice.find(id), isSame = !shown && !failed && park.id === wanted?.id;
    wanted = park;
    if (isSame) return;
    failed = 0;
    if (!makePark) load();
    settle();
    tellWait();
  }
  // Keeps the first park off the field until it is let go; its file is loaded meanwhile. One that was given up is tried again then.
  function hold(on) {
    held = on;
    if (!on && !makePark) {
      failed = 0;
      load();
    }
    settle();
    tellWait();
  }
  // The browser may bring the page back as it was left, and he may have been in the builder since.
  addEventListener('pageshow', ({ persisted }) => {
    if (!persisted) return;
    parkChoice.reread();
    want(parkChoice.id);
  });
  fieldLight.layOn(sky);
  want(parkChoice.id);
  return {
    want, settle, hold, retry,
    // Null when the next pitch can be thrown now. While no park stands: a promise that ends when one does.
    coming: () => shown ? null : new Promise(done => { waiting.push(done); }),
    // The name of the park the field waits for, also when it could not be had; null once one stands, and while it is held.
    get loading() { return shown || held ? null : wanted.name; },
    // Whether the parks' file is there: then another park can be had when the wanted one cannot.
    get hasFile() { return !!makePark; },
    // The park that is on, as makePark() gives it, or null while none stands yet; `onChange` is told when that changes or fails.
    get on() { return made; },
    get shown() { return shown; },
    // The picked one, on or not yet.
    get wanted() { return wanted; },
    get failed() { return failed; },
    onChange(listener) { changeListeners.push(listener); },
    // Told when loading begins or ends and when the file comes, and at some other times too.
    onWait(listener) { waitListeners.push(listener); }
  };
})();

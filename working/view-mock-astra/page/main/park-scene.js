// ---- The picked park in the scene ----
// Original park is always built; another one is loaded when it is first wanted, and stands in its place. `want(id)` says which, and `settle()`
// puts it on as soon as it is loaded and no pitch is on its way. Both the making of a park and its first picture, which readies its
// materials, happen in there. While it loads, the next pitch and the plays from above wait for it, and park-loading.js covers the field.
const parkScene = (() => {
  // His stands, trees, poles, dark eye, pads, towers and the stand behind home: another park brings its own.
  const TODAYS = [padding, terraces, lights, home], MOST_LOAD_MS = 10_000;
  const changeListeners = [], waitListeners = [], waiting = [];
  // `wanted` and `shown` are descriptions, null for today's park. `made` is the drawn park, null while today's is on. `failed`: the wanted one was
  // given up, and today's stands in for it. `held`: today's is to stand there for now, whatever is wanted.
  let makePark = null, wanted = null, shown = null, made = null, failed = false, held = false;
  // `tries`: how often the park's file was asked for. `asked`: the try that may still end in time, 0 for none. `limit`: the timer of this pick.
  let tries = 0, asked = 0, limit = 0;
  const tell = listeners => { for (const listener of listeners) listener(); };
  const isLoading = () => !!wanted && !makePark && !failed;

  // Loading has begun or may have ended: a pitch that waits is let go when it has.
  function tellWait() {
    if (!isLoading()) for (const go of waiting.splice(0)) go();
    tell(waitListeners);
  }
  function giveUp(error) {
    console.warn(`The picked park could not be shown (${error.message})`);
    clearTimeout(limit);
    asked = 0;
    failed = true;
    tell(changeListeners);
    tellWait();
  }
  // The same address again would share the answer of the first try, or wait with it for one that never comes. So each later try has its own.
  const ask = () => ++tries === 1 ? import('./park/park.mjs') : import(`./park/park.mjs?v=${VERSION}&try=${tries}`);
  // Every pick has its own time. A file that is still on its way serves the next pick too.
  function load() {
    clearTimeout(limit);
    limit = setTimeout(() => giveUp(new Error(`not there after ${MOST_LOAD_MS / 1000} s`)), MOST_LOAD_MS);
    if (asked) return;
    const answer = ask(), mine = asked = tries;
    answer.then(module => {
      // One that comes late, after it was given up, still goes on when no pitch is on its way.
      makePark ??= module.makePark;
      clearTimeout(limit);
      asked = 0;
      settle();
      tellWait();
    }, error => {
      const isMine = asked === mine;
      if (isMine) asked = 0;
      if (isMine && isLoading()) giveUp(error);
      else console.warn(`The park's file did not come, and nothing waits for it any more (${error.message})`);
    });
  }
  function put(park) {
    if (park) {
      if (!made) scene.add((made = makePark({ mood: fieldLight.mood, grounds: [ground, farGround], pictures: { skinPicture, noise: tile, turf: turfTile } })).object);
      made.show(park);
      failed = false;
    } else if (made) {
      scene.remove(made.object);
      made.dispose();
      made = null;
    }
    for (const part of TODAYS) part.visible = !park;
    fieldLight.use(made?.groundLight);
    shown = park;
    drawNow();
  }
  function settle() {
    const next = held || !makePark ? null : wanted;
    // By its content: he may have changed a park of the same id in the builder.
    if (pitchUnderway() || JSON.stringify(next) === JSON.stringify(shown)) return;
    try { put(next); } catch (error) {
      put(null);
      // It would throw again before every pitch.
      wanted = null;
      return giveUp(error);
    }
    tell(changeListeners);
  }
  function want(id) {
    const park = parkChoice.find(id), isSame = isLoading() && park?.id === wanted.id;
    wanted = park;
    if (isSame) return;
    failed = false;
    if (!park) clearTimeout(limit);
    else if (!makePark) load();
    settle();
    tellWait();
  }
  // Lets today's park stand there, with nothing over it, until it is let go. A park that was given up meanwhile is tried again then.
  function hold(on) {
    held = on;
    if (!on && wanted && !makePark) {
      failed = false;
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
    want, settle, hold,
    // Null when the next pitch can be thrown now. While its park is still loading: a promise that ends when that does, or when it is given up.
    coming: () => isLoading() ? new Promise(done => { waiting.push(done); }) : null,
    // The name of the park the field waits for now, or null. A pitch or a play on its way is never held up: then it is null until that ends.
    get loading() { return isLoading() && !held && !pitchUnderway() ? wanted.name : null; },
    // The park that is on, as makePark() gives it, or null for today's; `onChange` is told when that changes or fails.
    get on() { return made; },
    get shown() { return shown; },
    // The picked one, on or not yet; null for today's.
    get wanted() { return wanted; },
    get failed() { return failed; },
    onChange(listener) { changeListeners.push(listener); },
    // Told when loading begins or ends, and at some other times too.
    onWait(listener) { waitListeners.push(listener); }
  };
})();

// ---- The city round the picked park ----
// A park with a place in a city (placeOf in park/parks.mjs) stands among its streets and houses. The city draws its own sky.
// Once the park's file arrives, the game requests park/city.mjs and the stored shapes in park/city-<id>.bin, even behind the splash.
// build-ahead.js prepares the city's programs and sends the shapes to the graphics chip a little at a time, pausing during a pitch.
// Until the city is ready, or if it fails, the park keeps the whole ground and the same night sky. The cars and people stand still.
// A phone that cannot hold the city twice in a row skips it until a new version (city-tries.js).
const parkCity = (() => {
  const SEES = { today: camera.far, city: 3000 };
  // `madeFor` and `gaveUp` are the JSON of the park the city was made for, and of the one whose city could not be had. `isOn`: the city stands for
  // the park that is on. `isMaking`: one city is made at a time; `begin` is asked again after it.
  const arrivalListeners = [];
  // After more losses of the graphics memory than this on one page, a city that failed is not made again.
  const MOST_LOSSES = 5;
  let losses = 0, city = null, madeFor = null, gaveUp = null, tries = 0, isMaking = false, isOn = false, last = null;
  const mayBuild = () => !pitchUnderway() && !game.toCome;
  const inCity = park => park && placeOf(park.id) ? park : null;
  // The park a city is made for: the picked one, on or not yet.
  const wanted = () => parkScene.failed && !parkScene.shown ? null : inCity(parkScene.wanted);
  function picture() {
    // With no park standing, loading is null only while the splash holds it off, even before the splash opens.
    const park = parkScene.shown ?? (parkScene.loading === null ? parkScene.wanted : null);
    cityPicture.show(isOn ? null : inCity(park)?.id ?? null);
  }

  function change() {
    const park = inCity(parkScene.shown), key = park && JSON.stringify(park), wasOn = isOn, isOther = key !== last;
    last = key;
    isOn = !!park && key === madeFor;
    // The city draws the same sky, so only one sky is visible at a time.
    nightSky.visible = !isOn;
    picture();
    parkScene.on?.layGround(!isOn);
    camera.far = isOn ? SEES.city : SEES.today;
    camera.updateProjectionMatrix();
    if (city) city.object.visible = isOn;
    begin();
    if (isOn !== wasOn || isOther) drawNow();
    if (isOn && !wasOn) for (const listener of arrivalListeners) listener();
  }
  // Asked for at every pick and at-bat: it does something only when a city is wanted that is neither there, nor under way, nor given up.
  function begin() {
    const park = wanted(), key = park && JSON.stringify(park);
    // With another park picked and then this one again, it is asked for again; the next at-bat does not ask.
    if (key !== gaveUp) gaveUp = null;
    // The park's own file goes first on the line, and the city's after it.
    if (isMaking || !parkScene.hasFile || !park || key === madeFor || key === gaveUp) return;
    if (!cityTries.mayBegin) return;
    isMaking = true;
    cityTries.begin();
    const lossesBefore = losses;
    make(park, key).then(() => { isMaking = false; cityTries.end(); }, error => {
      isMaking = false;
      cityTries.end();
      tries++;
      console.warn(`The city round the park could not be shown (${error.message})`);
      // A phone drops the graphics memory when another app is opened. That is no fault of the city: once the memory is back, it is made again.
      if (losses === lossesBefore || losses > MOST_LOSSES || renderer.getContext().isContextLost()) gaveUp = key;
    }).then(change);
  }
  canvas.addEventListener('webglcontextlost', () => { losses++; });
  canvas.addEventListener('webglcontextrestored', () => { if (losses <= MOST_LOSSES) { gaveUp = null; begin(); } });
  // The same address again would share the answer of the first try (see park-scene.js, `ask`).
  const again = () => tries ? `&try=${tries + 1}` : '';
  const kit = () => tries ? import(`./park/city.mjs?v=${VERSION}${again()}`) : import('./park/city.mjs');
  async function make(park, key) {
    const isWanted = () => JSON.stringify(wanted()) === key;
    // A pitch can have waited for the park.
    await buildAhead.turn(mayBuild);
    if (!isWanted()) return;
    // Asked for before anything is built. When it fails, the next look at `mayGoOn` ends the building too: a city without shapes needs no programs.
    let failure = null;
    const shapes = unpackedBlock(`./park/city-${park.id}.bin?v=${VERSION}${again()}`);
    shapes.catch(error => { failure = error; });
    const mayGoOn = () => {
      if (failure) throw failure;
      return mayBuild();
    };
    if (!city) {
      const { makeCity } = await kit();
      await buildAhead.turn(mayGoOn);
      city = makeCity({ noise: tile });
      city.object.visible = false;
      scene.add(city.object);
    }
    // Each time, for a try that failed may have ended it halfway; what is painted already is not painted again.
    await buildAhead.inSlices(city.painting(), mayGoOn);
    const samples = city.samples();
    try { await buildAhead.run(samples, mayGoOn); } finally { for (const { geometry } of samples) geometry.dispose(); }
    const block = await shapes;
    // The city of the park that is still on stays until that park goes.
    await buildAhead.turn(() => mayBuild() && !(isOn && isWanted()));
    // Another park was picked meanwhile: nothing is taken in for one that nobody looks at.
    if (!isWanted()) return;
    madeFor = null;
    city.show(block, key);
    await buildAhead.run(city.meshes(), mayBuild);
    madeFor = key;
  }
  // three calls it before it sorts what it draws. Another camera than the game's own is that of the plays from above: no seats hide the rest from it.
  scene.onBeforeRender = (_, __, lens) => {
    cityPicture.see(lens === camera && (menu.open || preset !== 'L'));
    if (isOn) city.showRest(lens !== camera || !menu.open && (preset === 'L' || follow.on));
  };
  parkScene.onChange(change);
  parkScene.onWait(picture);
  parkScene.onWait(begin);
  begin();
  // The speed test (speed-test.js) asks `isMaking`, to wait for the city being made, and `isMissing`, to say that the park that is on was measured
  // without its own; that is true while it is still being made, too.
  return {
    settle: change,
    // How far a camera has to see for the city that stands round the park that is on, m; null while none does.
    get reach() { return isOn ? SEES.city : null; },
    // Told when a city has come to stand round the park that is on. That it goes, parkScene.onChange tells: only another park takes it away.
    onArrival(listener) { arrivalListeners.push(listener); },
    get isMaking() { return isMaking; },
    get isMissing() { return !!inCity(parkScene.shown) && !isOn; }
  };
})();

// ---- The city round the picked park ----
// A park that has a place in a city (`placeOf`, park/parks.mjs) stands in it: streets, houses and a sky of its own, in the place of the painted
// skyline. The city was made at the desk: park/city.mjs is what it is drawn with, park/city-<id>.bin its shapes. Both are asked for once such a park
// is picked and its own file has come, also behind the splash. Meanwhile the programs of its houses are built (build-ahead.js), then all of it is
// taken in by the graphics chip, a little for each picture and nothing while a pitch is on its way. Until that is done, and when it cannot be had,
// the skyline and the whole ground stay. It is never stepped: its cars and its people stand still in this first look.
const parkCity = (() => {
  const SEES = { today: camera.far, city: 3000 };
  // `madeFor` and `gaveUp` are the JSON of the park the city was made for, and of the one whose city could not be had. `isOn`: the city stands for
  // the park that is on. `isMaking`: one city is made at a time; `begin` is asked again after it. `isGame`: the last picture was taken with the game's own camera, and not from above.
  let city = null, madeFor = null, gaveUp = null, tries = 0, isMaking = false, isOn = false, isGame = true, last = null;
  const mayBuild = () => !pitchUnderway() && !game.toCome;
  const inCity = park => park && placeOf(park.id) ? park : null;
  // The park a city is made for: the picked one, on or not yet.
  const wanted = () => parkScene.failed ? null : inCity(parkScene.wanted);

  function change() {
    const park = inCity(parkScene.shown), key = park && JSON.stringify(park), wasOn = isOn, isOther = key !== last;
    last = key;
    isOn = !!park && key === madeFor;
    backdrop.visible = !isOn;
    parkScene.on?.layGround(!isOn);
    camera.far = isOn ? SEES.city : SEES.today;
    camera.updateProjectionMatrix();
    if (city) city.object.visible = isOn;
    begin();
    if (isOn !== wasOn || isOther) drawNow();
    if (park && isOther) readyLand();
  }
  // A park in a city has a second light map, that of the park without its land, for the picture from above (park-from-above.js). It takes long to
  // paint, so that happens here: after the park's first picture, and while no pitch is on its way. A picture from above that comes first paints it itself.
  async function readyLand() {
    // The first of these turns comes before the browser has shown the picture.
    await buildAhead.turn(mayBuild);
    await buildAhead.turn(mayBuild);
    parkScene.on?.readyLand();
  }
  // Asked for at every pick and at-bat: it does something only when a city is wanted that is neither there, nor under way, nor given up.
  function begin() {
    const park = wanted(), key = park && JSON.stringify(park);
    // With another park picked and then this one again, it is asked for again; the next at-bat does not ask.
    if (key !== gaveUp) gaveUp = null;
    if (isMaking || !park || key === madeFor || key === gaveUp) return;
    isMaking = true;
    make(park, key).then(() => { isMaking = false; }, error => {
      isMaking = false;
      tries++;
      console.warn(`The city round the park could not be shown (${error.message})`);
      gaveUp = key;
    }).then(change);
  }
  // The same address again would share the answer of the first try (see park-scene.js, `ask`).
  const again = () => tries ? `&try=${tries + 1}` : '';
  const kit = () => tries ? import(`./park/city.mjs?v=${VERSION}${again()}`) : import('./park/city.mjs');
  async function make(park, key) {
    const isWanted = () => JSON.stringify(wanted()) === key;
    // The park's own file goes first on the line, and the city's after it.
    await parkScene.coming();
    // A pitch can have waited for the park as well.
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
  // three calls it before it sorts what it draws. The plays from above have a camera of their own, and no city.
  scene.onBeforeRender = (_, __, lens) => {
    if (!isOn) return;
    const now = lens === camera;
    if (now !== isGame) {
      isGame = now;
      city.object.visible = now;
      backdrop.visible = !now;
      parkScene.on.layGround(!now);
    }
    city.showRest(!menu.open && (preset === 'L' || follow.on));
  };
  parkScene.onChange(change);
  parkScene.onWait(begin);
  begin();
  // The speed test (speed-test.js) asks `isMaking`, to wait for the city being made, and `isMissing`, to say that the park that is on was measured
  // without its own; that is true while it is still being made, too.
  return {
    settle: change,
    get isMaking() { return isMaking; },
    get isMissing() { return !!inCity(parkScene.shown) && !isOn; }
  };
})();

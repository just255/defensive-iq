// ---- While the picked park loads ----
// A cover over the field with the park's name, so that today's park is never seen first and then changes under him. When the park is given up,
// one line says so on whatever screen he is on. `parkScene` knows when; this only shows it, and lets the plays from above go on.
const parkLoading = (() => {
  const LEAST_MS = 6000;   // the line stays at least this long, and in a game until the next pitch: at the menu none comes
  const cover = $('park-cover'), words = cover.querySelector('p'), line = $('park-failed');
  // `told`: this failure has its line, or had it. `hasTime`: LEAST_MS have not passed. `pitchThen`: the pitch there was as it was given up; `isPitched`: another
  // was thrown since.
  let told = false, hasTime = false, pitchThen = null, isPitched = false, timer = 0;
  // Read by Settings too.
  const FAILED = 'That park could not be loaded. Original park is on.';
  line.textContent = FAILED;

  function begin() {
    told = hasTime = true;
    isPitched = false;
    pitchThen = game.pitch;
    line.hidden = false;
    timer = setTimeout(() => {
      hasTime = false;
      paint();
    }, LEAST_MS);
  }
  function end() {
    clearTimeout(timer);
    told = false;
    line.hidden = true;
  }
  function paint() {
    const name = parkScene.loading;
    cover.hidden = !name;
    if (name) words.textContent = `Loading ${name}`;
    if (!parkScene.failed) return end();
    if (!told) begin();
    isPitched ||= !!game.pitch && game.pitch !== pitchThen;
    if ((isPitched || menu.open) && !hasTime) line.hidden = true;
  }
  parkScene.onWait(() => {
    paint();
    if (!parkScene.loading) playClock.release('park');
  });
  paint();
  return { paint, FAILED };
})();

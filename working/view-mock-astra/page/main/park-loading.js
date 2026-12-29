// ---- While the picked park loads ----
// A cover over the field with the park's name, so that the field is never seen without a park. When the park cannot be had, the cover stays, and
// what can be done stands over it: try again, or another park when the parks' file is there. When another park stands already, that one stays on,
// and one line says so on whatever screen he is on. `parkScene` knows when; this only shows it, and lets the plays from above go on.
const parkLoading = (() => {
  const LEAST_MS = 6000;   // the line stays at least this long, and in a game until the next pitch: at the menu none comes
  const cover = $('park-cover'), words = cover.querySelector('p'), box = $('park-failed'), line = box.querySelector('p');
  const again = $('park-again'), other = $('park-other');
  // `told`: the failure that has its line, or had it; 0 for none. `hasTime`: LEAST_MS have not passed. `pitchThen`: the pitch there was as the park was
  // given up; `isPitched`: another was thrown since.
  let told = 0, hasTime = false, pitchThen = null, isPitched = false, timer = 0;
  // Read by Settings too.
  const says = () => parkScene.shown ? `That park could not be loaded. ${parkScene.shown.name} is on.` : `${parkScene.wanted.name} could not be loaded.`;

  function begin() {
    clearTimeout(timer);
    told = parkScene.failed;
    hasTime = true;
    isPitched = false;
    pitchThen = game.pitch;
    line.textContent = says();
    box.hidden = false;
    timer = setTimeout(() => {
      hasTime = false;
      paint();
    }, LEAST_MS);
  }
  function end() {
    clearTimeout(timer);
    told = 0;
    box.hidden = true;
  }
  function paint() {
    const name = parkScene.loading, isStuck = !!name && !!parkScene.failed;
    cover.hidden = !name;
    cover.toggleAttribute('data-failed', isStuck);
    if (name) words.textContent = `Loading ${name}`;
    box.toggleAttribute('data-stuck', isStuck);
    again.hidden = !isStuck;
    other.hidden = !isStuck || !parkScene.hasFile;
    if (!parkScene.failed) return end();
    if (told !== parkScene.failed) begin();
    isPitched ||= !!game.pitch && game.pitch !== pitchThen;
    if (!isStuck && (isPitched || menu.open) && !hasTime) box.hidden = true;
  }
  again.onclick = () => parkScene.retry();
  other.onclick = () => showParkRow();
  // Whether no park stood when this was last told.
  let waited = !!parkScene.loading;
  parkScene.onWait(() => {
    const waits = !!parkScene.loading;
    // What is offered of a pitch changes with it, and updateUI() paints this too.
    if (waits !== waited) {
      waited = waits;
      updateUI();
    } else paint();
    if (!waits) playClock.release('park');
  });
  paint();
  return { paint, says };
})();

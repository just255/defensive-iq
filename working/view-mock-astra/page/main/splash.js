// ---- The splash, once after an update ----
// It lies over the main menu, with the scoreboard alone on the field behind it, before the painted sky, and says what the newest release changed. While it is open the menu
// loop, a turn of the phone and a graphics context that comes back all draw it through menuCamera(). Only Play closes it for good, and only
// Play makes the version seen: Escape does nothing here, and a reload brings it back.
const splash = (() => {
  const screenOf = $('splash'), spot = screenOf.querySelector('.spot'), play = screenOf.querySelector('[data-do=play]');
  const behind = [document.querySelector('.menu'), document.querySelector('main')];
  function draw() {
    splashBoard.frame(spot.getBoundingClientRect());
    renderer.render(scene, camera);
  }
  function setOpen(open) {
    screenOf.hidden = !open;
    document.body.toggleAttribute('data-splash', open);
    for (const part of behind) part.inert = open;
  }
  function show() {
    const [newest] = RELEASES, { build, title } = newest, version = versionName(build);
    screenOf.querySelector('.kicker').textContent = `Updated to ${version}`;
    screenOf.querySelector('h2').textContent = title;
    screenOf.querySelector('ul').innerHTML = splashWords(newest).map(line => `<li>${line}</li>`).join('');
    parkScene.hold(true);
    setOpen(true);
    splashBoard.show({ version, title });
    draw();
    // A browser rings a button that a script gives the focus. Here that waits for a key.
    play.dataset.quiet = '';
    play.focus({ preventScroll: true });
  }
  screenOf.addEventListener('keydown', () => { delete play.dataset.quiet; });
  play.onclick = () => {
    markSeen(deviceStore, VERSION);
    splashBoard.hide();
    setOpen(false);
    // The park he picked comes on in front of him, or its cover does.
    parkScene.hold(false);
    menuCamera(performance.now());
  };
  return { show, draw, get open() { return !screenOf.hidden; } };
})();

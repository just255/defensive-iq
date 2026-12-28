// ---- A newer version is waiting ----
// It starts in two places only, where nothing can be lost: the main menu, and the card that ends a derby round. In a game the button says that it
// waits, and a tap there says where it starts. During a pitch the button is out of sight, its place kept (header.css).
const updates = (() => {
  const button = $('update'), says = $('update-says'), bar = $('update-bar');
  // The newest build number the site serves: one waits while it is not this page's.
  let newest = VERSION, saidAt = '', stepping = false;
  const moment = () => [mode, menu.open, game.phase].join();
  function setSaying(open) {
    says.hidden = !open;
    button.setAttribute('aria-expanded', open);
    saidAt = moment();
  }
  // A new address, so a cached copy of this page is not served again.
  function open() {
    const address = new URL(location.href);
    address.searchParams.set('v', newest);
    location.replace(address);
  }
  // It replaces this page's first step in the tab's history: a game, and Swing Away's pair of modes, each lie a step above it. So Back never
  // finds the old version.
  function start() {
    if (stepping) return;
    // The step of the player's screen, while it loads, is taken back as a group's is.
    if (!history.state?.mode && !history.state?.group && !history.state?.player) return open();
    stepping = true;
    addEventListener('popstate', () => { stepping = false; start(); }, { once: true });
    if (!returning && !playerScreen.stepping) history.back();   // else the logo, or that screen, has already asked for that step
  }
  function paint() {
    const waits = newest !== VERSION, finished = derbyMode.finished && !menu.open;
    button.hidden = !waits || finished;
    bar.hidden = !waits || !finished;
    button.textContent = menu.open ? 'Update now' : 'Update ready';
    document.body.toggleAttribute('data-update', !button.hidden);
    if (!says.hidden && (button.hidden || moment() !== saidAt)) setSaying(false);
  }
  async function check() {
    if (document.hidden) return;
    try {
      const reply = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!reply.ok) throw new Error(`HTTP ${reply.status}`);
      const { version } = await reply.json();
      if (!Number.isInteger(version)) throw new Error(`version is ${version}`);
      newest = version;
      for (const place of [says, bar]) place.querySelector('b').textContent = `Version ${versionName(newest)} is ready`;
      paint();
    } catch (error) {
      console.warn(`The newest version is unknown: ${error.message}`);
    }
  }
  button.onclick = ({ detail }) => {
    // After a mouse or a finger, Space is for the pitch again.
    if (detail > 0) button.blur();
    if (menu.open) return start();
    says.querySelector('span').textContent = mode === 'derby' ? 'Finish your round first. The Update button appears after your last out.' : 'Finish your game first. Then tap the logo and Update now.';
    setSaying(says.hidden);
  };
  bar.querySelector('button').onclick = start;
  // Any tap closes the message. One on the message itself waits for the click: gone sooner, it would let that click through to what is under it.
  says.onclick = () => setSaying(false);
  addEventListener('pointerdown', ({ target }) => { if (!says.hidden && !button.contains(target) && !says.contains(target)) setSaying(false); }, true);
  addEventListener('keydown', ({ key }) => { if (key === 'Escape' && !says.hidden) setSaying(false); });
  return {
    paint,
    get open() { return !says.hidden; },
    watch() {
      // A page opened from a file has no site to ask.
      if (!location.protocol.startsWith('http')) return;
      // Work the Count had its own page until v39. Back shows a tab's saved copy of it, so save the page that leads here.
      for (const { url } of window.navigation?.entries() ?? []) {
        if (url?.includes('/slow.html')) fetch(url, { cache: 'reload' }).catch(error => console.warn(`The old page stays saved: ${error.message}`));
      }
      check();
      setInterval(check, VERSION_CHECK_MS);
      document.addEventListener('visibilitychange', check);
    },
  };
})();
for (const place of document.querySelectorAll('[data-version]')) place.textContent = versionName(VERSION);

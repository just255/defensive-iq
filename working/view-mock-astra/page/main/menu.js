// ---- The main menu (bb-1583, bb-1586) ----
// A plain link opens it; an address that asks for a mode, a level or a set-up pitch goes straight to the game. The
// park fills the window behind it and the camera drifts slowly from side to side.
// A game started from it is a step in the tab's history, so the phone's Back button comes back to the menu.
const MENU_VIEW = { fov: 58, near: .5, height: 4.8, back: 4, sway: 1.8, periodMs: 56_000, frameMs: 33 };
const menuMotion = matchMedia('(prefers-reduced-motion: reduce)');
const menu = { open: !history.state?.mode && [...query.keys()].every(key => key === 'v'), frame: 0, drawnAt: 0, openedAt: 0 };
function menuCamera(now) {
  if (splash.open) return splash.draw();
  const phase = 2 * PI * (now - menu.openedAt) / MENU_VIEW.periodMs;
  camera.position.set(menuMotion.matches ? 0 : MENU_VIEW.sway * sin(phase), MENU_VIEW.height, MENU_VIEW.back);
  camera.fov = MENU_VIEW.fov;
  camera.near = MENU_VIEW.near;
  camera.lookAt(0, MENU_VIEW.height + wall * .054, -wall);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  if (settings.open) drawOverlay();
}
function driftMenu(now) {
  menu.frame = requestAnimationFrame(driftMenu);
  if (now-menu.drawnAt < MENU_VIEW.frameMs) return;
  menu.drawnAt = now;
  menuCamera(now);
}
menuMotion.addEventListener('change', () => {
  if (!menu.open) return;
  cancelAnimationFrame(menu.frame);
  menu.openedAt = performance.now();
  menuCamera(menu.openedAt);
  if (!menuMotion.matches) menu.frame = requestAnimationFrame(driftMenu);
});
function showMenu(open) {
  menu.open = open;
  // From here on he is seen: what he still waits for is painted before the first picture.
  if (!open) finishPaint();
  if (open) menu.openedAt = performance.now();
  document.body.toggleAttribute('data-menu', open);
  // The version and the header controls follow the player into and out of the menu.
  (open ? $('menu-top') : document.querySelector('.brand')).append($('build'));
  (open ? $('menu-top') : document.querySelector('header')).append($('header-tools'));
  frame.visible = !open;
  cancelAnimationFrame(menu.frame);
  nextAtBat(true);
  resize();
  if (!open) selectCamera(preset);
  else if (!menuMotion.matches) menu.frame = requestAnimationFrame(driftMenu);
}
// Swing Away's sign opens a pair of its own, and the phone's Back closes it.
function showGroup(name) {
  $('main-modes').hidden = name === 'swing';
  $('swing-modes').hidden = name !== 'swing';
}
showGroup(history.state?.group);
// The logo takes the same step back as the Back button; the browser finishes it a moment later.
let returning = false;
$('to-menu').onclick = () => {
  if (history.state?.mode && !returning) {
    returning = true;
    history.back();
  }
  showMenu(true);
};
addEventListener('popstate', ({ state }) => {
  // What's New first: Settings takes every step that has it, the one of What's New over it too.
  if (whatsNew.onHistory(state) && (!settings.open || state?.settings)) return;
  if (settings.onHistory(state)) return;
  if (playerCards.open) return playerCards.close();
  if (derbyMode.board.open) return derbyMode.board.close();
  if (!returning && stepOut.onHistory(state)) return;
  // A step between a game and its own card or board changes nothing in the game.
  if (state?.mode === mode && !menu.open && !returning) return;
  if (returning) {
    returning = false;
    if (menu.open) showGroup(state?.group);
    else history.pushState({ mode }, '');
    return;
  }
  if (state?.mode) {
    setMode(state.mode);
    newGame();
  }
  showGroup(state?.group);
  showMenu(!state?.mode);
});
document.querySelector('.menu [data-group]').onclick = () => {
  if (!returning) history.pushState({ group: 'swing' }, '');
  showGroup('swing');
};
document.querySelector('.menu [data-back]').onclick = () => history.state?.group ? history.back() : showGroup(null);
for (const sign of document.querySelectorAll('.menu .mode[data-mode]')) sign.onclick = () => {
  setMode(sign.dataset.mode);
  newGame();
  if (!returning) history.pushState({ mode }, '');
  // An address that names a mode names this one now, so a refresh or an update comes back to it.
  const address = new URL(location.href);
  if (address.searchParams.has('mode')) {
    address.searchParams.set('mode', mode);
    history.replaceState(history.state, '', address);
  }
  showMenu(false);
  // The derby starts with its hitter: that screen is this step, so Back from it is the menu.
  if (mode === 'derby') stepOut.show('before');
};

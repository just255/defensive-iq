// ---- The main menu (bb-1583, bb-1586) ----
// A plain link opens it, and so does one with the speed test's switch; an address that asks for a mode, a level or a set-up pitch goes straight to the game. The
// park fills the window behind it and the camera drifts slowly from side to side.
// A game started from it is a step in the tab's history, so the phone's Back button comes back to the menu.
const MENU_VIEW = { fov: 58, near: .5, height: 4.8, back: 4, sway: 1.8, periodMs: 56_000, frameMs: 33 };
const menuMotion = matchMedia('(prefers-reduced-motion: reduce)');
// A step on a group of its signs is the menu's, whatever the address asks for.
const menu = { open: !history.state?.mode && (!!history.state?.group || [...query.keys()].every(key => ['v', 'speed'].includes(key))), frame: 0, drawnAt: 0, openedAt: 0 };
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
  paintHitting();
  if (open) fullGame.set();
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
  dayBoard.follow(open);
  fullGameScreen.follow();
  // That screen decides whether he is at the plate.
  placeRunners();
  if (!open) selectCamera(preset);
  else if (!menuMotion.matches) menu.frame = requestAnimationFrame(driftMenu);
}
// A sign with a `data-group` opens that group, `#<group>-modes`, and the phone's Back closes it. With no group, the first signs.
function showGroup(name = 'main') {
  for (const group of document.querySelectorAll('.menu .modes')) group.hidden = group.id !== `${name}-modes`;
  dayBoard.follow(name === 'days');
}
showGroup(history.state?.group);
// A refresh in a full game opens on its screen.
fullGameScreen.follow();
// The logo takes the same step back as the Back button; the browser finishes it a moment later.
let returning = false;
function toMenu() {
  if (history.state?.mode && !returning) {
    returning = true;
    history.back();
  }
  showMenu(true);
}
$('to-menu').onclick = toMenu;
$('leave-game').onclick = () => settings.leave(toMenu);
// A day that did not start: he sees the day board as the phone has it now. The question about an unfinished day is a step of its own over it.
function toDays() {
  if (history.state?.asking) history.back();
  else toMenu();
}
// The one way a mode starts: `day` is the full game's, and only Work the Count has one. False when that day did not start (fullGame.set).
function startMode(name, day) {
  setMode(name);
  if (!fullGame.set(name === 'slow' ? day : undefined)) return false;
  newGame();
  return true;
}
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
    else history.pushState({ mode, day: fullGame.day }, '');
    return;
  }
  if (state?.mode && !startMode(state.mode, state.day)) return toDays();
  showGroup(state?.group);
  showMenu(!state?.mode);
});
for (const sign of document.querySelectorAll('.menu [data-group]')) sign.onclick = () => {
  const { group } = sign.dataset;
  if (!returning) history.pushState({ group }, '');
  showGroup(group);
};
for (const button of document.querySelectorAll('.menu [data-back]')) button.onclick = () => history.state?.group ? history.back() : showGroup();
function enterGame(name, day) {
  if (!startMode(name, day)) return toDays();
  // The question about an unfinished day is answered: the game takes its step.
  if (!returning) history[history.state?.asking ? 'replaceState' : 'pushState']({ mode, day }, '');
  // An address that names a mode names this one now, so a refresh or an update comes back to it.
  const address = new URL(location.href);
  if (address.searchParams.has('mode')) {
    address.searchParams.set('mode', mode);
    history.replaceState(history.state, '', address);
  }
  showMenu(false);
  // The derby starts with its hitter: that screen is this step, so Back from it is the menu.
  if (mode === 'derby') stepOut.show('before');
}
for (const sign of document.querySelectorAll('.menu [data-mode]')) sign.onclick = () => enterGame(sign.dataset.mode);

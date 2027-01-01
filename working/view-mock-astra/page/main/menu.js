// ---- The main menu (bb-1583, bb-1586) ----
// A plain link opens it, and so does one with the speed test's switch; an address that asks for a mode, a level or a set-up pitch goes straight to the game. The
// park fills the window behind it and the camera drifts slowly from side to side.
// A game started from it is a step in the tab's history, so the phone's Back button comes back to the menu.
const MENU_VIEW = { fov: 58, near: .5, height: 4.8, back: 4, sway: 1.8, periodMs: 56_000, frameMs: 33 };
const menuMotion = matchMedia('(prefers-reduced-motion: reduce)');
// A step on a group of its signs, or with the player's screen, is the menu's, whatever the address asks for. `covered`: a screen lies over all of it.
const menu = { open: !history.state?.mode && (!!history.state?.group || !!history.state?.player || [...query.keys()].every(key => ['v', 'speed'].includes(key))), covered: false, frame: 0, drawnAt: 0, openedAt: 0 };
function menuCamera(now) {
  if (menu.covered) return;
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
// A covered menu takes no press and draws nothing. Uncovered, it is drawn at once: with less motion asked for, nothing else would draw it.
function coverMenu(covered) {
  menu.covered = covered;
  $('menu').inert = covered;
  if (!covered) menuCamera(performance.now());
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
  if (open && game.counted) SwingDaily.leave();
  if (!$('swing-end').hidden) swingScreen.close();
  menu.open = open;
  paintHitting();
  if (open) fullGame.set();
  // From here on he is seen: what he still waits for is painted before the first picture.
  if (!open) finishPaint();
  if (open) menu.openedAt = performance.now();
  document.body.toggleAttribute('data-menu', open);
  // The header's controls, the version among them, follow the player into and out of the menu.
  (open ? $('menu-top') : document.querySelector('header')).append($('header-tools'));
  frame.visible = !open;
  cancelAnimationFrame(menu.frame);
  nextAtBat(true);
  resize();
  dayBoard.follow(open);
  // The plate's face, also where the board shows no card of him.
  if (open) playerPlate.ask();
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
  if (name === 'swing') swingScreen.show(history.state);
}
// Swing Away can open on a closed result. Wait for the park before drawing it.
if (history.state?.group !== 'swing') showGroup(history.state?.group);
// A refresh in a full game opens on its screen.
fullGameScreen.follow();
// The logo takes the same step back as the Back button; the browser finishes it a moment later.
let returning = false;
function toMenu() {
  if (history.state?.mode && !returning) {
    returning = true;
    if (history.state.counted) {
      // End this sitting before the picker reads the book again.
      showMenu(true);
      return history.state.replay || history.state.card || history.state.settings ? history.go(-2) : history.back();
    }
    history.back();
  }
  showMenu(true);
}
$('to-menu').onclick = toMenu;
$('leave-game').onclick = () => settings.leave(toMenu);
// The one step a control of the menu takes. An opening of the player's screen that is under way is dropped, and this step takes the place of its
// step. With a step back of that screen's still under way there is none to stand on. `replace`: in the place of the step there is, loading or not.
function menuStep(state, replace = false) {
  const { player, box, ...kept } = state;
  replace ||= playerScreen.loading;
  playerScreen.cancel();
  if (!playerScreen.stepping) history[replace ? 'replaceState' : 'pushState'](kept, '');
}
// A game that started while a step back was under way takes its step now.
function gameStep(day) {
  return game.counted ? swingScreen.step(SwingDaily.record) : { mode, day };
}
function keepGame() {
  history.pushState(gameStep(fullGame.day), '');
}
// A day that did not start: he sees the day board as the phone has it now. The question about an unfinished day is a step of its own over it, and
// an opening of the player's screen one more.
function toDays() {
  const asking = !!history.state?.asking, opening = playerScreen.loading;
  playerScreen.cancel();
  if (asking && opening) history.go(-2);
  else if (asking || opening) history.back();
  if (!asking) toMenu();
}
// The one way a mode starts: `day` is the full game's, and only Work the Count has one. False when that day did not start (fullGame.set).
function startMode(name, day) {
  setMode(name);
  if (!fullGame.set(name === 'slow' ? day : undefined)) return false;
  newGame();
  return true;
}
addEventListener('popstate', ({ state }) => {
  // The player's screen first: its steps are its own.
  if (playerScreen.onHistory(state)) return;
  // One Escape can close both dialogs. Both need the step back even if neither is open anymore.
  const news = whatsNew.onHistory(state);
  if (settings.onHistory(state) || news) return;
  if (playerCards.open) return playerCards.close();
  if (derbyMode.board.open) return derbyMode.board.close();
  if (!returning && stepOut.onHistory(state)) return;
  if (swingScreen.onHistory(state)) return;
  // A step between a game and its own card or board changes nothing in the game.
  const same = game.counted ? state?.counted && state.date === SwingDaily.record.date && state.length === SwingDaily.record.length : !state?.counted;
  if (state?.mode === mode && same && !menu.open && !returning) return;
  if (returning) {
    returning = false;
    if (menu.open) showGroup(state?.group);
    else keepGame();
    return;
  }
  if (game.counted) SwingDaily.leave();
  if (state?.mode === 'live' && state.counted) {
    const { saved, games } = SwingDaily.resume(state.date, state.length);
    if (!game.counted) {
      showMenu(true);
      if (saved) return swingScreen.result(saved, games);
      menuStep({ group: 'swing' }, true);
      return showGroup('swing');
    }
  }
  if (state?.mode && !startMode(state.mode, state.day)) return toDays();
  if (state?.group !== 'swing') showGroup(state?.group);
  showMenu(!state?.mode);
  if (state?.group === 'swing') showGroup('swing');
});
for (const sign of document.querySelectorAll('.menu [data-group]')) sign.onclick = () => {
  const { group } = sign.dataset;
  if (!returning) menuStep({ group });
  showGroup(group);
};
for (const button of document.querySelectorAll('.menu [data-back]')) button.onclick = () => {
  if (playerScreen.stepping) return;
  if (!history.state?.group) return showGroup();
  if (!playerScreen.loading) return history.back();
  // The opening's step lies over the group's: both go.
  playerScreen.cancel();
  showGroup();
  playerScreen.back(2);
};
function enterGame(name, day) {
  if (!startMode(name, day)) return toDays();
  // The question about an unfinished day is answered: the game takes its step.
  if (!returning) menuStep(gameStep(day), !!(history.state?.asking || history.state?.preview));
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

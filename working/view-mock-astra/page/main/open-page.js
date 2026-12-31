// ?speed=1 is the only way to the speed test, and from the menu alone: with a mode in the address too it does nothing.
const speedDue=menu.open && query.get('speed')==='1';
// Asked before a game can start: starting one saves by itself. The speed test takes the screen, so then the splash waits for the next plain visit.
function playedHere() {
  try { return hasPlayed(deviceStore,SAVED_KEYS); }
  catch { return false; }   // A blocked daily read is reported by its book when the picker opens.
}
const played=playedHere(), splashDue=!speedDue && showsSplash({store:deviceStore,build:VERSION,played,onMenu:menu.open});
const fastballMs=placeField();
dressPlayer();
const openingSwing=history.state?.mode==='live' && history.state.counted;
const attempt=openingSwing && SwingDaily.resume(history.state.date,history.state.length);
if(openingSwing && !game.counted) {
  menu.open=true;
  if(!attempt.saved) menuStep({group:'swing'},true);
}
// Behind the menu nobody has the ball yet: picking a mode starts the game. Nobody sees him there either, so his paint comes after the page has loaded.
if(menu.open) putOnMound(PRACTICE_ARM);
else {
  finishPaint();
  newGame();
}
selectCamera(preset);
selectLevel();
if(!openingSwing && query.has('ball')) {
  // Keep the static flight preview for camera comparisons.
  const f=clamp(Number(query.get('ball'))||0);
  delivery.pose(RELEASE);
  const pitch=throwPitch({type:PITCH_TYPES[0],x:.28,y:-.15,speed:FASTBALL_MPH},delivery.inHand(RELEASE));
  delivery.pose(RELEASE+f*pitch.flightMs/1000);
  poseBatter(RELEASE+f*pitch.flightMs/1000);
  baseball.position.copy(pitchAt(pitch,f*pitch.flightMs));
}
if(menu.open) showMenu(true);
else resize();
if(history.state?.group==='swing') showGroup('swing');
if(openingSwing && attempt.saved && !game.counted) {
  if(history.state.replay) history.back();
  else swingScreen.result(attempt.saved,attempt.games);
}
else if(splashDue) {
  // The splash comes first: a sheet that was open before a reload stays closed, as do the player's screen and its box, and the tab goes back from their steps.
  const sheets=['settings','news','player','box'].filter(sheet=>history.state?.[sheet]).length;
  if(sheets) history.go(-sheets);
  splash.show();
} else {
  if(openingSwing && history.state.card) history.back();
  if(history.state?.settings) settings.onHistory(history.state);
  whatsNew.onHistory(history.state);
  if(history.state?.player) playerScreen.onHistory(history.state);
}
new ResizeObserver(resize).observe(canvas);
updates.watch();
document.body.dataset.loaded='true';
if(speedDue) {
  // The step under the test's own is a plain menu: leaving the test or loading the page again comes back to that.
  const address=new URL(location.href);
  address.searchParams.delete('speed');
  history.replaceState(history.state,'',address);
  speedTest.run();
}

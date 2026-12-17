const fastballMs=placeField();
// Behind the menu nobody has the ball yet: picking a mode starts the game.
if(menu.open) putOnMound(PRACTICE_ARM);
else newGame();
selectCamera(preset);
selectLevel();
if(query.has('ball')) {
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
if(history.state?.settings) settings.onHistory(history.state);
new ResizeObserver(resize).observe(canvas);
watchVersion();
document.body.dataset.loaded='true';

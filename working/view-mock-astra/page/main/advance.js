function advance() {
  if(pitchWaiting() || parkScene.loading) return;
  if (mode === 'slow') return slowMode.step();
  if (mode === 'derby' && derbyMode.over) {
    newGame();
    return nextAtBat(true);
  }
  if (preset === "L") return;
  if (game.phase === "ready") startPitch();
  else if (game.phase === "review") {
    if (stepOut.asked) return;
    if (game.result.terminal) nextAtBat();
    else startPitch();
  }
}

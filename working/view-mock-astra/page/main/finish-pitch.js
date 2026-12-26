function ballInPlay(play, label) {
  // A sacrifice fly is not an at-bat.
  if (play.scoring !== "sacrifice_fly") count("atBats");
  if (play.hit) count("hits");
  if (play.scoring === "home_run") count("homers");
  count("runs", play.runs);
  game.scored = play.scored;
  game.bases = play.bases_after;
  addOuts(play.outs);
  return { text: playText(play), quality: label, terminal: true };
}
function foulBall(label = "") {
  game.strikes = Math.min(STRIKES_FOR_STRIKEOUT - 1, game.strikes + 1);
  return { text: "Foul ball", quality: label };
}

function finishPitch() {
  if (mode === 'derby') return derbyMode.finish();
  const { pitch, swing, play, balls, strikes } = game, before = { balls, strikes };
  game.scored = [];
  if (!swing) game.result = takeResult(pitch);
  else {
    const c = swing.contact;
    if (c.kind === "swinging_strike" && c.contact) {
      // A foul tip is a strike, and strike three with two strikes (contact.gd:37-39).
      game.result = strikeResult("Foul tip", "Strikeout swinging", " (foul tip)");
    } else if (c.kind === "swinging_strike") {
      const reason = isPastReach(pitch.crossing) ? "out of reach" : c.geometry ? "" : c.timing_miss ? timingPhrase(swing.timingMs) : "off target";
      game.result = strikeResult("Swinging strike", "Strikeout swinging", reason ? ` — ${reason}` : "");
    } else if (c.kind === "foul") {
      game.result = foulBall("Foul straight back");
    } else if (play.ruling === "foul") {
      game.result = foulBall(contactLabel(c));
    } else {
      game.result = ballInPlay(play, contactLabel(c));
    }
  }
  game.phase = "review";
  const landed = play && play.ruling !== "foul" ? (play.hit ? play.bases : 0) : null;
  habits.add({ kind: pitch.type.kind, stage: Staff.stageOf(before), region: Staff.regionOf(plateTarget(pitch), ZONE), swung: !!swing,
    worth: Staff.worthOf(before, { balls: game.balls, strikes: game.strikes }, landed) });
  creditAtBat();
  placeRunners();
  if (mode === 'slow') slowMode.finish();
  updateUI();
}

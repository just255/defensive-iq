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

// The page gave up on the play: nobody knows what it came to.
function playUndecided() {
  return game.play?.ruling === 'error';
}

const UNDECIDED = 'Play not decided. Same count, new pitch.';
function reviewUndecided() {
  game.kinds.pop();
  Object.assign(game, { phase: 'review', result: { text: UNDECIDED } });
}

// Every field settlePitch writes. Only the tally changes in place, so settle on a private copy.
const SETTLED = ['balls', 'strikes', 'outs', 'bases', 'scored', 'result', 'phase', 'tally'];
function projectPitch(read) {
  if (playUndecided()) return null;
  const kept = Object.fromEntries(SETTLED.map(field => [field, game[field]]));
  try {
    game.tally = { ...kept.tally };
    return read(settlePitch());
  } finally {
    Object.assign(game, kept);
  }
}

// Settle on the field and give the pitcher's memory row without adding it.
function settlePitch() {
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
  return { kind: pitch.type.kind, stage: Staff.stageOf(before), region: Staff.regionOf(plateTarget(pitch), ZONE), swung: !!swing,
    worth: Staff.worthOf(before, { balls: game.balls, strikes: game.strikes }, landed) };
}

function finishPitch() {
  if (mode === 'derby') return derbyMode.finish();
  if (fullGame.on && playUndecided()) return fullGame.throwAgain();
  if (game.counted && playUndecided()) {
    reviewUndecided();
    return updateUI();
  }
  const row = settlePitch();
  memoryInForce().add(row);
  creditAtBat();
  placeRunners();
  if (mode === 'slow') slowMode.finish();
  updateUI();
}

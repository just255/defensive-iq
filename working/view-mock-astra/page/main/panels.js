const swingInning = inning => GameWords.inning({ inning, half: GameRules.HOME }).split(' ').at(-1) + ' inning';
const swingTotal = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
function updateUI() {
  const { phase, pitch, swing, result, balls, strikes, outs, bases, tally } = game;
  const review = phase === "review", { finished } = derbyMode;
  // During a play the camera can change, Look around included, so the play can be watched from anywhere.
  const pitching = phase === "windup" || phase === "flight", underway = pitching || phase === "play";
  if (!review && phase !== "play") homerSign.clear();
  ui.park.dataset.phase = phase;
  ui.count.textContent = `${balls}–${strikes}`;
  ui.outs.textContent = `${outs} ${outs === 1 ? "out" : "outs"}`;
  const held = TL.Bases.occupied(bases), on = held.map(base => ["first", "second", "third"][base - 1]).join(" and ");
  ui.bases.forEach((base, index) => base.classList.toggle("on", held.includes(index + 1)));
  const inning = game.counted ? `${swingInning(SwingDaily.inning)} of ${SwingDaily.record.length}` : '';
  $('swing-score').hidden = !game.counted;
  $('swing-score').textContent = inning;
  const score = game.counted ? `${swingTotal(tally.runs, 'run')}, ${inning}, ` : mode === "live" ? `${tally.runs} runs, ` : "";
  ui.scoreboard.setAttribute("aria-label", `${score}${swingTotal(balls, 'ball')}, ${swingTotal(strikes, 'strike')}, ${ui.outs.textContent}, ${on ? `${held.length > 1 ? "runners" : "runner"} on ${on}` : "bases empty"}`);
  ui.ballLights.forEach((light, index) => light.classList.toggle("on", index < balls));
  ui.strikeLights.forEach((light, index) => light.classList.toggle("on", index < strikes));
  ui.runs.textContent = tally.runs;
  playerCards.strip(underway);
  const look = preset === "L";
  ui.slow.disabled = underway;
  ui.lookButton.disabled = pitching;
  const leaving = review && stepOut.asked;
  // No park stands: no pitch can be thrown, and nothing of one is offered.
  const waits = !!parkScene.loading;
  const final = game.counted && SwingDaily.finished;
  ui.action.disabled = underway || (look && !final) || leaving || waits || !$('swing-end').hidden;
  ui.actionLabel.textContent = final ? "See results" : leaving ? "Stepping out" : review ? (mode === "derby" ? (finished ? "Play again" : "Next pitch") : inningOver() ? "Next inning" : result.terminal ? "Next at-bat" : "Next pitch") : pitching ? "Pitch in progress" : phase === "play" ? "Ball in play" : "Ready";
  ui.fieldLabel.textContent = document.querySelector('[data-cam][aria-pressed="true"]').textContent;
  const [swingGuide, battingGuide] = holdControls() ? ["Hold to load, let go to swing", "Release as the ball arrives. Aim is automatic."]
    : aimChoice.isAutomatic ? ["Tap to swing", "Tap as the ball arrives. Aim is automatic."]
    : ["Tap to aim and swing", "Tap once after release to place the bat."];
  const ready = phase === "ready", showGuide = ready && mode !== 'slow' && (look || battingHint);
  const showResult = review && mode !== 'slow' && !finished;
  $('field-header').hidden = finished;
  ui.strip.hidden = mode === 'slow' || !(pitching || (ready && !showGuide));
  paintResultCard(showResult && !waits, showGuide && !waits, look, swingGuide);
  reviewTags.paint(showResult ? pitch : null, swing);
  canvas.setAttribute('aria-label', `Night game from behind the plate. ${mode === 'slow'
    ? slowMode.tip + '.' : swingGuide + '. ' + battingGuide}`);
  battingOptions.paint(underway);
  paintAimRow(underway);
  if (mode === 'slow') slowMode.paint();
  if (mode === 'derby') derbyMode.paint();
  stepOut.paint();
  updates.paint();
  paintSlowKey(mode === 'slow' && review, pitch, swing);
  // The one writer: the derby's card or the hitter's sheet covers the field, the full game's title lies over it, and a low homer shot looks up past the zone.
  zone.visible = !finished && !stepOut.open && fullGameScreen.name !== 'final' && !(follow.on && follow.low);
  parkBoard.paint();
  parkLoading.paint();
}

function updateUI() {
  const { phase, pitch, swing, result, balls, strikes, outs, bases, tally } = game;
  const review = phase === "review", { finished } = derbyMode;
  // During a play the camera can change, Look around included, so the play can be watched from anywhere.
  const pitching = phase === "windup" || phase === "flight", underway = pitching || phase === "play";
  ui.park.dataset.phase = phase;
  ui.count.textContent = `${balls}–${strikes}`;
  ui.outs.textContent = `${outs} ${outs === 1 ? "out" : "outs"}`;
  const held = TL.Bases.occupied(bases), on = held.map(base => ["first", "second", "third"][base - 1]).join(" and ");
  ui.bases.forEach((base, index) => base.classList.toggle("on", held.includes(index + 1)));
  ui.scoreboard.setAttribute("aria-label", `${mode === "live" ? `${tally.runs} runs, ` : ""}${balls} balls, ${strikes} strikes, ${ui.outs.textContent}, ${on ? `${held.length > 1 ? "runners" : "runner"} on ${on}` : "bases empty"}`);
  ui.ballLights.forEach((light, index) => light.classList.toggle("on", index < balls));
  ui.strikeLights.forEach((light, index) => light.classList.toggle("on", index < strikes));
  ui.runs.textContent = tally.runs;
  playerCards.strip(underway);
  const look = preset === "L";
  ui.slow.disabled = underway;
  ui.lookButton.disabled = pitching;
  ui.action.disabled = underway || look;
  ui.actionLabel.textContent = review ? (mode === "derby" ? (finished ? "Play again" : "Next pitch") : inningOver() ? "Next inning" : result.terminal ? "Next at-bat" : "Next pitch") : pitching ? "Pitch in progress" : phase === "play" ? "Ball in play" : "Ready";
  ui.fieldLabel.textContent = document.querySelector('[data-cam][aria-pressed="true"]').textContent;
  ui.result.textContent = review ? result.text : phase === "play" ? "Ball in play" : look ? "Explore the park" : mode === "derby" ? "Tap to aim and swing" : "Hold to load, let go to swing";
  ui.guide.hidden = review;
  if (pitching) ui.guide.textContent = mode === "derby" ? "Tap once after release to place the bat." : "Let go as it arrives, where you want the bat.";
  if (phase === "play") ui.guide.textContent = contactLabel(swing.contact);
  if (look && phase === 'ready') {
    ui.guide.innerHTML = 'Drag to look around <span>·</span> pinch or wheel to zoom <span>·</span> A or B to bat';
  } else if (phase === 'ready') {
    ui.guide.innerHTML=fastballGuide(mound,pitchStretch(L,slow));
  }
  ui.pitchDetails.hidden = !review;
  ui.timing.hidden = !review;
  if (mode === 'slow') slowMode.paint();
  if (mode === 'derby') derbyMode.paint();
  ui.legend.hidden = !review || finished;
  ui.aim.hidden = !review || !swing || finished;
  zone.visible = !finished && !(follow.on && follow.low);   // the one writer: the card covers the field, a low homer shot looks up past it
  if (!review) return;
  ui.swingKeys.forEach((key) => { key.hidden = !swing; });
  ui.park.style.setProperty("--pitch-color", pitch.type.color);
  ui.pitchDetails.style.setProperty("--pitch-color", pitch.type.color);
  ui.pitchInfo.textContent = `${pitch.type.name}, ${seenMph(pitch.speed, pitch.haste)} mph`;
  ui.quality.textContent = result.quality ?? "";
  ui.timingMarker.hidden = !swing;
  ui.timingError.textContent = "No swing";
  if (swing) {
    const ms = Math.round(Math.abs(swing.timingMs));
    ui.aim.textContent = `Aim ${swing.aimIn.toFixed(1)} in`;
    ui.timingError.textContent = ms === 0 ? "0 ms" : `${ms} ms ${swing.timingMs < 0 ? "early" : "late"}`;
    const position = clamp(0.5 + swing.timingMs / (2 * TIMING_BAR_RANGE_MS));
    ui.timingMarker.style.left = `${position * 100}%`;
  }
}

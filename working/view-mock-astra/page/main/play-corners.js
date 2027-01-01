// Only a change of man replaces a face or a panel. The last line can change while he stands there.
function playCorners(batter, log, told) {
  const bat = $('play-batter'), arm = $('play-pitcher'), { write } = fullGameScreen;
  if (!batter) {
    write(bat, '');
    write(arm, '');
    return;
  }
  const { side, slot, play, runs } = batter, { HOME } = GameRules, home = side === HOME;
  const today = GameWords.today(log, side, slot), good = told && (runs > 0 || play.bases.includes(slot));
  const { right, photo } = cornerCards.place(batter);
  $('plays-from-above').classList.toggle('bat-right', right);
  if (photo) {
    write(bat, `<div class="corner-stats"></div>${cornerCards.portrait(slot, cornerCards.tab)}`);
    bat.querySelector('.corner-stats').innerHTML = cornerCards.stats(today, good);
  } else {
    const name = PlayNames.batter(side, slot, dayBoard.ownName), tag = PlayNames.position(side, slot);
    if (write(bat, cornerCards.facing({ tag, name, badge: cornerCards.tab, kit: home ? CARD_KITS.bat : CARD_KITS.pit })) && home) {
      const band = bat.querySelector('.arm b'), text = band.querySelector('span');
      if (text.offsetWidth > band.clientWidth) text.style.transform = `scaleX(${band.clientWidth / text.offsetWidth})`;
    }
    const line = bat.querySelector('.arm > span');
    line.textContent = `${today.h}-${today.ab} today`;
    line.classList.toggle('good', good);
  }
  if (home) write(arm, cornerCards.pitcher(fullGame.pitcher()));
  else {
    const tag = GameDays.TEAMS[HOME].throws + 'HP', name = PlayNames.fielder(HOME, 'P');
    write(arm, cornerCards.facing({ tag, name, kit: CARD_KITS.bat }));
    arm.querySelector('.arm > span').textContent = `${GameWords.strikeouts(log, side)} K today`;
  }
}

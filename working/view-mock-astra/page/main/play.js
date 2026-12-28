// ==== The play (Tin League's play layer: TL.PlayCount in the tl-play section) ====
// Simulate the batted ball from contact to the end of the play, with the inning's runners and outs and the Count's
// seeded random for the reactions and the runners' decisions. `frames` keeps the ball every 1/60 s for the drawn trail. `from`: the seed.
function simulatePlay(contact, number, from = seed) {
  const play = withBattedFlight(contact, () =>
    TL.PlayCount.simulate({ launch: contact.state, t_contact: contact.t_contact, bases: game.bases, outs: game.outs,
      batter: batterSlot(), men: menInPlay(), rng: seededRandom(`${from}|play|${number}`) }));
  play.t_contact = contact.t_contact;
  play.frames = [];
  for (let n = 0, t = play.t_contact; t <= play.t_end + 1e-9; t = play.t_contact + ++n / 60) {
    const s = play.sample(t);
    play.frames.push({ t, ball: fromTL(s.ball), holder: s.holder });
  }
  return play;
}

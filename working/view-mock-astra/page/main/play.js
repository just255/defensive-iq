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

// A play ends as a homer clears the wall; here it flies on, down to the seats.
function flyOn(play, spin) {
  const PAST_WALL_S = 1.5, SEATS_Y = 4;
  const inside = play.sample, wall = play.t_end, at = inside(wall), step = TL.Flight.STEP, air = TL.Air.still(), path = [[at.ball, at.vel]];
  while (path.length * step < PAST_WALL_S && path.at(-1)[0].y > SEATS_Y) path.push(TL.Flight.step(...path.at(-1), step, spin, air.density, air.wind));
  play.sample = t => {
    if (t <= wall) return inside(t);
    const [ball, vel] = path[Math.min(path.length - 1, Math.round((t - wall) / step))];
    return { ...at, ball, vel };
  };
  play.t_end = wall + (path.length - 1) * step;
  path.slice(1).forEach(([ball], i) => play.frames.push({ t: wall + (i + 1) * step, ball: fromTL(ball), holder: '' }));
}

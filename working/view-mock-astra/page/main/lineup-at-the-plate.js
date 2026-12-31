// ---- The lineup at the plate, and the players' cards (bb-1619 to bb-1627) ----
// The nine bat in turn in Swing Away. Work the Count has one batter, the slugger; in its full game he bats ninth, and the first eight of
// the lineup are his teammates. `pinned` is a proof's own batter.
const SLUGGER = { ...BATTER };
const order = { up: 0, done: false, pinned: null };
let battingHint = true;
const savedStats = Lineup.book(deviceStore);
// The man in slot `slot` of the bases: a hitter's place in the order, in Swing Away and in the full game.
function manIn(slot) {
  if (game.counted) {
    const man = Lineup.PLAYERS[slot], original = { ...man };
    for (const rating of [...Object.keys(Lineup.RATINGS), 'speed', 'aggressive']) original[rating] = Lineup.own(man, rating);
    return original;
  }
  return order.pinned ?? (mode !== 'slow' ? Lineup.PLAYERS[slot]
    : fullGame.on && slot !== GameDays.HIM ? GameDays.TEAMS[GameRules.HOME].men[slot] : SLUGGER);
}
const batterSlot = () => mode !== 'slow' ? order.up : fullGame.on ? GameDays.HIM : TL.PlayCount.RUNNER;
function seatBatter() {
  const { contact, timing, power, speed, aggressive } = manIn(batterSlot());
  Object.assign(BATTER, { contact, timing, power, speed, aggressive });
}
// The one writer of a rating, for both cards. It counts from the next swing, for the man up now too, and until the page is refreshed (bb-1575).
function rateHitter(slot, rating, value) {
  if (game.counted) return;
  Lineup.PLAYERS[slot][rating] = value;
  tested.tap = tested.slide = null;
  seatBatter();
}
// The men in a play, by the name it knows them by: the batter and whoever is on each base.
function menInPlay() {
  const men = { batter: manIn(batterSlot()) };
  for (const base of TL.Bases.occupied(game.bases)) men[TL.Regulation.WHO[base]] = manIn(game.bases[base - 1]);
  return men;
}
// A finished at-bat goes into the batter's line, and each run into the line of the man who scored it.
function creditAtBat() {
  const { result, play, scored } = game;
  if (mode !== 'live' || !result.terminal) return;
  order.done = true;
  if (!game.counted) return;
  savedStats.add(Lineup.PLAYERS[order.up].id, Lineup.credit({ ...result, play, runs: scored.length }));
  for (const slot of scored) savedStats.add(Lineup.PLAYERS[slot].id, { r: 1 });
}

// What he throws at each of `counts`, `n` pitches in all, by pitch type.
function scout(counts, n, key, kinds = [], outs = 0, bases = TL.Regulation.EMPTY_BASES) {
  const thrown = counts.flatMap(([balls, strikes]) => Array.from({ length: Math.round(n / counts.length) }, (_, i) =>
    makePitch(balls, strikes, `${key}${balls}${strikes}-${i}`, kinds, outs, bases, leverageInForce(outs, bases, balls, strikes), memoryInForce())));
  return mound.arm.types.map(type => {
    const pitches = thrown.filter(pitch => pitch.type === type);
    return { type, pitches, share: pitches.length / thrown.length };
  });
}

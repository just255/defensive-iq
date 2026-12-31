// The Count's pitch frame (x in plate half-widths, + toward first base; y in zone half-heights, + low) and Tin
// League's zone cell (x in half widths, y 0 at the zone's bottom to 1 at its top), each from the other.
function cellOf({ x, y }) {
  return [x, (1 - y) / 2];
}
function pitchXY([ax, ay]) {
  return { x: ax, y: 1 - 2 * ay };
}
// Where the pitch crosses the plate plane, metres.
function plateTarget(pitch) {
  return new TL.Vec2(...TL.Pitch.zone_point(...cellOf(pitch), ZONE));
}
// Tin League's call: any part of the ball over any part of the drawn zone (pitch.gd:318-327, SHEET-8 call C1).
function inCallZone(pitch) {
  return TL.Pitch.in_zone(plateTarget(pitch), ZONE);
}

// The Leverage Index of the Count's pitch with `bases`, `outs` and `balls`-`strikes` (the Count's form of Tin League's
// session.gd:439-447 `leverage_now` / `_leverage_at`), in the situation `S`: inning, half, home score difference. Without
// one it is the Count's own (TL.Leverage.SITUATION).
function pitchLeverage(outs, bases, balls, strikes, S = TL.Leverage.SITUATION) {
  return TL.Leverage.li(S.inning, S.half, outs, TL.Leverage.bases_mask(bases), S.diff, balls, strikes);
}

// Pitch `number` of the at-bat at `balls`-`strikes` after `kinds` (the at-bat's pitches so far): the man on
// the mound picks the kind and his spot (Staff's choose), then throws it as Tin League's rated
// computer pitcher does (TL.ComputerPitch.throw, SHEET-12): his card, fresh, at the Leverage Index `li`, with his
// rated speed for the kind; the landing moves the pitch off its aim (`miss`, metres) and his
// effort sets its speed. One seeded stream per pitch, drawn in choose's order and then the throw's; nothing given is
// changed. `li` and `known`, the pitcher's memory of this batter, default to the Count's own; the page's callers pass those in force.
// `arm` and `from`, the seed, are the game's own unless a pitch must be the same on every page.
function makePitch(balls, strikes, number, kinds = [], outs = 0, bases = TL.Regulation.EMPTY_BASES,
  li = pitchLeverage(outs, bases, balls, strikes), known = habits, { arm = mound.arm, from = seed } = {}) {
  const rng = TL.PlayCount.Rng(seededRandom(`${from}|pitch|${number}`));
  const zone = ZONE;
  const plan = arm.choose({ count: { balls, strikes }, kinds, zone, bases, outs, bats_right: BATTER.bats === TL.Field.RIGHT,
    power: BATTER.power, known }, rng);
  const type = arm.types.find(t => t.kind === plan.kind);
  const thrown = (arm.throw ?? TL.ComputerPitch.throw)(arm.card, plan.kind, PITCHER_TIREDNESS, li, strikes, bases,
    arm.fastball * type.speedRatio, METER_DIALS, rng.randf);
  const miss = thrown.shift;
  const aimM = TL.Pitch.zone_point(plan.aim.x, plan.aim.y, zone);
  const { x, y } = pitchXY(TL.Pitch.zone_cell(aimM[0] + miss[0], aimM[1] + miss[1], zone));
  const pitch = { type, x, y, speed: thrown.mph, haste: arm.haste, effort: thrown.effort, number,
    situation: plan.situation, band: plan.band, role: plan.role, aim: plan.aim, miss };
  pitch.inZone = inCallZone(pitch);
  return pitch;
}

// The pressure and the memory a pitch is thrown with now: only a full game changes the pressure.
const leverageInForce = (outs, bases, balls, strikes) => (fullGame.on ? fullGame.leverage : pitchLeverage)(outs, bases, balls, strikes);
const memoryInForce = () => game.counted ? SwingDaily.memory : fullGame.on ? fullGame.memory : habits;

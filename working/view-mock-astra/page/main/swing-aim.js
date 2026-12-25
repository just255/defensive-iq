// ---- Where a swing is aimed ----
// Tin League's CPU aim scatter (batter_ai.gd): independent misses, drawn x then y, in meters.
function autoAim(crossing,batter,share,rng) {
  const sigma=(4.5-2.0*TL.Teams.rating(batter,'contact'))*IN;
  return v(crossing.x+rng.randfn(0,sigma)*share,crossing.y+rng.randfn(0,sigma)*share,crossing.z);
}
// How much of its random miss the page's aim has, for a swing `timingMs` off its time: evenly more up to all of it where the page calls a
// swing way early or way late. On time New has none of it, and Standard AUTO_AIM.onTimeCounts of it, so his contact rating decides there.
function missForTiming(timingMs) {
  const onTime = hittingChoice.isNew ? 0 : AUTO_AIM.onTimeCounts;
  return onTime + (1 - onTime) * Math.min(1, abs(timingMs) / WAY_OFF_MS);
}
// The share of its miss that counts when the page aims at the Standard bat, for a batter whose tap counts `tap` of its own.
const autoAimShare = tap => tap + AUTO_AIM.restCounts * (1 - tap);
// How much of its miss counts for a swing aimed at `point`, the same in every mode: Swing Away, the derby and Work the Count all ask here.
// It holds what he aims, and under New what the page aims too: one oval for both. `typeShare` is the share of a miss his type of swing
// counts, and 1 for an aim of the page's, whose miss has it in its size already. Under New nothing counts in the sweet spot, and past it
// only the distance beyond its edge does.
// Standard has no sweet spot, and there only Work the Count takes the swing's own share, as before.
function countedShare({ crossing }, point, typeShare) {
  const { tap } = swingScales, whole = tap * typeShare;
  if (!hittingChoice.isNew) return mode === 'slow' ? whole : tap;
  const sweet = sweetSpotOf(swingReachOval(crossing)), off = distanceInOval(sweet, crossing, point);
  return off > sweet.rx ? whole * (1 - sweet.rx / off) : 0;
}
// The aim of a swing of type `choice` for the hit `hit`, made `tapMs` after the release
// and tapped at `touch`; a hold has no touch, and the page aims it.
// `point` is that aim itself, the touch or the page's: his miss is measured from it. `aim` is where the New bat is sent, `point`
// moved to the hit's spot on the ball. `share` is how much of `point`'s miss counts; the hit's move always counts whole.
// The page's miss is drawn from the pitch's own number, so a tap and a hold at one pitch get the same one.
function swingAim(pitch, choice, hit, tapMs, touch) {
  const pageAimed = !touch || aimChoice.isAutomatic, typeShare = Hold.SWINGS[choice].share;
  const point = pageAimed ? autoAim(pitch.crossing, BATTER, typeShare * missForTiming(timingOf(pitch, tapMs)),
    TL.PlayCount.Rng(seededRandom(`${seed}|aim|${pitch.number}`))) : touch;
  const aim = hittingChoice.isNew ? v(point.x, point.y + hit.aimUpIn * IN, point.z) : point;
  return { point, aim, pageAimed, share: pageAimed && !hittingChoice.isNew ? autoAimShare(swingScales.tap) : countedShare(pitch, point, pageAimed ? 1 : typeShare) };
}

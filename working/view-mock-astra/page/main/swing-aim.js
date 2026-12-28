// ---- Where a swing is aimed ----
// Tin League's CPU aim scatter (batter_ai.gd): independent misses, drawn x then y, in meters.
function autoAim(crossing,batter,share,rng) {
  const sigma=(4.5-2.0*TL.Teams.rating(batter,'contact'))*IN;
  return v(crossing.x+rng.randfn(0,sigma)*share,crossing.y+rng.randfn(0,sigma)*share,crossing.z);
}
// How much of its random miss the page's aim has, for a swing `timingMs` off its time: evenly more up to all of it where the page calls a
// swing way early or way late. On time it has AUTO_AIM.onTimeCounts of it, so his contact rating decides there.
function missForTiming(timingMs) {
  const { onTimeCounts: onTime } = AUTO_AIM;
  return onTime + (1 - onTime) * Math.min(1, abs(timingMs) / WAY_OFF_MS);
}
// The share of its miss that counts when the page aims, for a batter whose tap counts `tap` of its own. New's sweet spot is no part of it: it is for his own aim.
const autoAimShare = tap => tap + AUTO_AIM.restCounts * (1 - tap);
// How much of its miss counts for a swing he aims at `point`, the same in every mode: Swing Away, the derby and Work the Count all ask here.
// `typeShare` is the share of a miss his type of swing counts. Under New nothing counts in the sweet spot, and past it only the distance
// beyond its edge does.
function countedShare({ crossing }, point, typeShare, reach) {
  const { tap } = swingScales;
  if (!hittingChoice.isNew) return { share: tap };
  const sweet = sweetSpotOf(reach ?? swingReachOval(crossing)), off = distanceInOval(sweet, crossing, point);
  const outside = off > sweet.rx ? 1 - sweet.rx / off : 0;
  return { share: tap * typeShare * outside, outside };
}

// Work the Count. Keep the lean at the aim and fit the longest radius needed by any drawn corner.
// A single pick may already enlarge his reach. Only growth beyond that adds scatter.
function fittedReach(point, selected) {
  const own = swingReachOval(point);
  let single = own.rx, rx = own.rx;
  for (const { center, outline } of selected) {
    for (const corner of outline) {
      single = Math.max(single, distanceInOval(own, center, corner));
      rx = Math.max(rx, distanceInOval(own, point, corner));
    }
  }
  const growth = rx / own.rx, shrink = growth ** COUNT_PICKS.shrink;
  const sweet = sweetSpotOf(own);
  return { ...own, rx, ry: own.ry * growth,
    sweet: { ...sweet, rx: sweet.rx / shrink, ry: sweet.ry / shrink },
    spread: COUNT_PICKS.spreadIn * IN * Math.log2(rx / single) };
}

// Supply the whole residual miss here. With tap zero the judge moves the base point onto the crossing,
// keeping this offset and the separately chosen spot on the ball. Use an independent draw for this pitch.
function pickedAim(pitch, point, typeShare, rise, reach) {
  const { share, outside } = countedShare(pitch, point, typeShare, reach);
  if (!reach) return { tap: share, aim: rise ? v(point.x, point.y + rise, point.z) : point };
  const draw = seededRandom(`${seed}|${pitch.number}|group`)() * 2 - 1;
  const jitter = reach.spread * draw * outside;
  const dx = (point.x - pitch.crossing.x) * share - sin(reach.tilt) * jitter;
  const dy = (point.y - pitch.crossing.y) * share + cos(reach.tilt) * jitter;
  const ratio = distanceInOval(reach, { x: dx, y: dy }, { x: 0, y: 0 }) / (COUNT_PICKS.limitIn * IN);
  const keep = ratio ? Math.tanh(ratio) / ratio : 1;
  return { tap: 0, aim: v(point.x + dx * keep, point.y + dy * keep + rise, point.z) };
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
  return { point, aim, pageAimed, share: pageAimed ? autoAimShare(swingScales.tap) : countedShare(pitch, point, typeShare).share };
}

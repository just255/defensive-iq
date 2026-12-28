// ---- Where the coaches and the umpires stand ----
// In Tin League's frame, m: from the plate's back point, x toward first base's side, z below zero toward center field. The coach's box is that of the
// Official Baseball Rules (Appendix 1: 20 ft long, 15 ft outside the line). The umpires' places are the umpire manuals', in feet as they give them.
const crewPlaces = (() => {
  const BASE_FT = TL.Field.BASE_FT, SECOND_FT = BASE_FT * Math.SQRT2, MOUND_FT = TL.Arsenal.MOUND_FT;
  const BOX = { off: 15, long: 20, deep: 8, line: 3 * IN / FT };                 // `deep`: how far back its end lines go; the back stays open
  const COACH = { inside: 4, short: 8 };                                        // of the box's front line, and of the base
  const LINE_UMPIRE = { off: 2.5, behindFielder: 11, leastPastBase: 15, pastHeldRunner: 9 };
  // The second base umpire is on first base's side: the pitchers throw with the right hand, which is on the other side as the batter sees it.
  const BEHIND_SECOND = { side: 18, past: 40 }, INSIDE = { side: 14, between: .5 };
  const PLATE_UMPIRE = { back: 6.5, side: .7 };                                  // a step behind the catcher's back, over the plate's inside edge
  const HOME = { x: 0, z: 0 }, onLine = (way, along, off) => ({ x: way * (along + off) / Math.SQRT2 * FT, z: (off - along) / Math.SQRT2 * FT });

  // Everyone's place, { x, z, faces: { x, z } }, before a pitch. `situation`: Tin League's, as Defense.place takes it. `plate` comes last.
  function places(situation) {
    const spots = TL.Defense.place(situation), [first, second] = situation.bases.map(base => base !== TL.Regulation.EMPTY);
    const along = ({ x, z }, way) => (way * x - z) / Math.SQRT2 / FT, past = BASE_FT + LINE_UMPIRE.leastPastBase;
    const atLine = (way, name) => onLine(way, Math.max(past, along(spots[name], way) + LINE_UMPIRE.behindFielder), LINE_UMPIRE.off);
    const inside = first || second;
    const place = {
      coachFirst: onLine(1, BASE_FT - COACH.short, BOX.off + COACH.inside),
      coachThird: onLine(-1, BASE_FT - COACH.short, BOX.off + COACH.inside),
      first: first && !second ? onLine(1, BASE_FT + LINE_UMPIRE.pastHeldRunner, LINE_UMPIRE.off) : atLine(1, '1B'),
      third: atLine(-1, '3B'),
      second: inside ? { x: INSIDE.side * FT, z: -mix(MOUND_FT, SECOND_FT, INSIDE.between) * FT } : { x: BEHIND_SECOND.side * FT, z: -(SECOND_FT + BEHIND_SECOND.past) * FT }
    };
    for (const one of Object.values(place)) one.faces = HOME;
    // He looks over the catcher's shoulder on the batter's side.
    place.plate = { x: (situation.bats === 'R' ? -1 : 1) * PLATE_UMPIRE.side * FT, z: PLATE_UMPIRE.back * FT, faces: { x: 0, z: -MOUND_FT * FT } };
    return place;
  }

  // The chalk of the coach's boxes, as strips of four corners [x, z].
  function chalk() {
    const { off, long, deep, line } = BOX, strip = (way, a0, a1, o0, o1) => [[a0, o0], [a1, o0], [a1, o1], [a0, o1]].map(([a, o]) => { const { x, z } = onLine(way, a, o); return [x, z]; });
    return [1, -1].flatMap(way => [strip(way, BASE_FT - long, BASE_FT, off, off + line), ...[BASE_FT - long, BASE_FT - line].map(from => strip(way, from, from + line, off + line, off + deep))]);
  }
  return { places, chalk };
})();

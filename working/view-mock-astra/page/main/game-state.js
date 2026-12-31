// ?seed= replays the same pitches and plays (the proof runs use it).
let seed = query.get('seed') ?? String(Math.random());
const game = {
  // `outs` and `bases` are the inning's: they last from one at-bat to the next.
  counted: false, phase: "ready", balls: 0, strikes: 0, outs: 0, bases: TL.Regulation.EMPTY_BASES, pitchNumber: 0, kinds: [],
  pitch: null, swing: null, result: null, frame: 0,
  // The slots that scored on the pitch just finished.
  scored: [],
  tally: SwingDay.blank()
};

// ?seed= replays the same pitches and plays (the proof runs use it).
const seed = query.get('seed') ?? String(Math.random());
const game = {
  // `outs` and `bases` are the inning's: they last from one at-bat to the next.
  phase: "ready", balls: 0, strikes: 0, outs: 0, bases: TL.Regulation.EMPTY_BASES, pitchNumber: 0, kinds: [],
  pitch: null, swing: null, result: null, frame: 0,
  // The slots that scored on the pitch just finished.
  scored: [],
  tally: { atBats: 0, hits: 0, homers: 0, runs: 0, walks: 0, strikeouts: 0, outs: 0 }
};

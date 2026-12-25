// ---- Who aims a tap (bb-1952) ----
// Automatic: the page aims it, as it aims every hold, so where he taps does not count: his timing and his ratings do. Where I tap: the spot he touches is the aim.
// Ask `aimChoice` as a swing is made; a swing already made carries its own answer (`pageAimed`). Holds and Work the Count never ask.
// His choice is kept on the phone. ?aim=auto and ?aim=tap decide this load only and are never kept.
const aimChoice = (() => {
  const AUTOMATIC = 'auto', WHERE_HE_TAPS = 'tap';
  const kept = keptChoice({ key: 'count.aim', name: 'Aim', values: [AUTOMATIC, WHERE_HE_TAPS],
    address: { name: 'aim', values: { auto: AUTOMATIC, tap: WHERE_HE_TAPS } } });
  return {
    // The value the settings sheet's select shows.
    get value() { return kept.value; },
    get isAutomatic() { return kept.value === AUTOMATIC; },
    choose: kept.choose
  };
})();

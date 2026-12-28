// ---- Which hitting is in force (bb-1891) ----
// Standard judges a swing by the hit oval (`swingAt`). New finds where the bat and the ball meet (`geometricBatting`).
// The menu keeps the previous mode behind it. Only a game in progress can override the player's choice.
// His choice is kept on the phone. ?contact=new and ?contact=old decide this load only and are never kept.
const hittingChoice = (() => {
  const NEW = 'new', STANDARD = 'standard';
  const kept = keptChoice({ key: 'count.hitting', name: 'Hitting', values: [STANDARD, NEW],
    address: { name: 'contact', values: { new: NEW, old: STANDARD } } });
  return {
    // A full game can finish saving on reload before the menu exists.
    workTheCount: NEW,
    get locked() { return mode === 'slow' && !menu.open; },
    get value() { return this.locked ? this.workTheCount : kept.value; },
    get isNew() { return this.value === NEW; },
    choose(value) {
      if (this.locked) return false;
      kept.choose(value);
      return true;
    }
  };
})();

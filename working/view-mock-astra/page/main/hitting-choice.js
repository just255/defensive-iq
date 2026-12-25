// ---- Which hitting is in force (bb-1891) ----
// Standard judges a swing by the hit oval (`swingAt`). New finds where the bat and the ball meet (`geometricBatting`), and is
// off until it is ironed out. Ask `hittingChoice` at the time of use: the player can change it at any moment.
// His choice is kept on the phone. ?contact=new and ?contact=old decide this load only and are never kept.
const hittingChoice = (() => {
  const NEW = 'new', STANDARD = 'standard';
  const kept = keptChoice({ key: 'count.hitting', name: 'Hitting', values: [STANDARD, NEW],
    address: { name: 'contact', values: { new: NEW, old: STANDARD } } });
  return {
    // The value the settings sheet's select shows.
    get value() { return kept.value; },
    get isNew() { return kept.value === NEW; },
    choose: kept.choose
  };
})();

// ---- What the page gives the player's screen ----
// The host of the screen's start(host): { look, name, number, change({ name, number }), step(box), back() }, his name and number as text.
// `screen` is told the "will not save" words, by change() here and by tell() after a save of the look; '' takes them away.
function playerHost(screen, { step, back }) {
  const tell = () => screen.notSaved(savedPlayers.problem);
  // His name and number as they stand. Before his first save he is still the new player.
  function named() {
    const { name, number, from } = savedPlayers.now();
    if (from !== 'save' && from !== 'memory') return { name: NEW_NAME, number: String(NEW_NUMBER) };
    return { name, number: number ?? '' };
  }
  // The card is told of a name or number at Done (wearSaved), where nobody is dressed for them.
  function change(typed) {
    savedPlayers.change(typed);
    tell();
    return named();
  }
  return { tell, host: { look: toText(savedPlayers.now().look), ...named(), change, step, back } };
}

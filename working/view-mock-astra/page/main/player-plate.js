// ---- The plate in the menu's corner: his name, number and face, cut from the Pick a day picture ----
const playerPlate = (() => {
  const FACE = { x: 145, y: 34, size: 300 };   // the square of dayPortrait's 640 x 1280 picture that holds his head
  const button = $('my-player'), plate = button.querySelector('canvas');
  function label() {
    const player = savedPlayers.now(), made = hasPlayer(player);
    const name = made ? player.name || 'My Player' : 'Create player';
    const number = made && player.number ? `No. ${player.number}` : '';
    button.querySelector('.nm').textContent = name;
    button.querySelector('.no').textContent = number;
    button.setAttribute('aria-label', made ? `My player: ${name}${number && ', ' + number}` : name);
    button.toggleAttribute('data-create', !made);
    return made;
  }
  label();
  dayPortrait.onReady(picture => {
    // The day card can also send a picture of the ready-made batter.
    if (button.hasAttribute('data-create')) return;
    try {
      const g = plate.getContext('2d', { willReadFrequently: true });   // kept in the page's own memory: a phone drops the graphics memory in the background
      // 'copy': the old face goes only with the new one, and a picture that cannot be drawn leaves it. The picture's rows run from the bottom up.
      g.globalCompositeOperation = 'copy';
      g.imageSmoothingQuality = 'high';
      g.setTransform(1, 0, 0, -1, 0, plate.height);
      g.drawImage(picture, FACE.x, picture.height - FACE.y - FACE.size, FACE.size, FACE.size, 0, 0, plate.width, plate.height);
      plate.dataset.drawn = '';
    } catch (error) {
      console.warn(`The plate keeps what it had: ${error.message}`);
    }
  });
  // Asks for a picture of him as he is now: the card's own, so one picture serves both.
  return { ask() { if (label()) dayPortrait.prepare(); } };
})();

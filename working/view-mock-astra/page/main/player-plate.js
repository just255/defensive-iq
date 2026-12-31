// ---- The plate in the menu's corner: his face, cut from the Pick a day picture ----
// Until the first picture is done the cap drawing of page.html shows. After that the face he has stays until a new picture is drawn over it.
const playerPlate = (() => {
  const FACE = { x: 145, y: 34, size: 300 };   // the square of dayPortrait's 640 x 1280 picture that holds his head
  const plate = $('my-player').querySelector('canvas');
  dayPortrait.onReady(picture => {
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
  return { ask() { dayPortrait.prepare(); } };
})();

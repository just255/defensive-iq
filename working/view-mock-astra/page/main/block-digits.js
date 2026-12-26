// ---- Block digits ----
// The ten digits and the point in the cut-corner letters of the menu's signs: each one's width and its outline, DIGIT_HEIGHT high.
const BLOCK_DIGITS = {
  0: [22, 'M5 0H17L22 5V27L17 32H5L0 27V5ZM7 7V25H15V7Z'],
  1: [17, 'M0 6L6 0H12V25H17V32H0V25H5V9H0Z'],
  2: [22, 'M5 0H17L22 5V14L10 25H22V32H0V24L15 11.500V7H7V11H0V5Z'],
  3: [22, 'M5 0H17L22 5V13L19 16L22 19V27L17 32H5L0 27V21H7V25H15V19H8V13H15V7H7V11H0V5Z'],
  4: [23, 'M0 0H7V13H13V0H20V13H23V20H20V32H13V20H0Z'],
  5: [22, 'M0 0H21V7H7V12H17L22 17V27L17 32H5L0 27V21H7V25H15V19H0Z'],
  6: [22, 'M5 0H17L22 5V11H15V7H7V13H17L22 18V27L17 32H5L0 27V5ZM7 19V25H15V19Z'],
  7: [21, 'M0 0H21V8L12 32H4L13 7H0Z'],
  8: [22, 'M5 0H17L22 5V13L19 16L22 19V27L17 32H5L0 27V19L3 16L0 13V5ZM7 7V13H15V7ZM7 19V25H15V19Z'],
  9: [22, 'M5 0H17L22 5V27L17 32H5L0 27V21H7V25H15V19H5L0 14V5ZM7 7V13H15V7Z'],
  '.': [7, 'M0 25H7V32H0Z'],
};
const DIGIT_GAP = 4, DIGIT_HEIGHT = 32;
// Calls draw(path) for each digit and point of `text`, `height` px high, the row's middle at (x, y). A sign with no outline is left out, with a warning.
function eachBlockDigit(g, text, x, y, height, draw) {
  const signs = [...text].filter(sign => {
    const known = Object.hasOwn(BLOCK_DIGITS, sign);
    if (!known) console.warn(`"${sign}" of "${text}" has no block digit`);
    return known;
  });
  const size = height / DIGIT_HEIGHT, width = signs.reduce((sum, sign) => sum + BLOCK_DIGITS[sign][0] + DIGIT_GAP, -DIGIT_GAP);
  g.save();
  g.translate(x - width * size / 2, y - height / 2);
  g.scale(size, size);
  for (const sign of signs) {
    const [across, outline] = BLOCK_DIGITS[sign];
    draw(new Path2D(outline));
    g.translate(across + DIGIT_GAP, 0);
  }
  g.restore();
}

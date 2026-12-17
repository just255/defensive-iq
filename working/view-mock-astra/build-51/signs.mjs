// The two signs under Swing Away, cut from its own sign: the same plate with new letters, and the derby's in red with its ball alight.
const GLYPHS = {
  A: [24, 'M0 32L7 0H17L24 32H17L15.8 25H8.2L7 32ZM9.5 19H14.5L12 6Z'],
  B: [21, 'M0 0H16L21 5V12L18 16L21 20V27L16 32H0ZM7 6.5V13H14V6.5ZM7 19V25.5H14V19Z'],
  D: [22, 'M0 0H15L22 7V25L15 32H0ZM7 7V25H12.5L15 22.5V9.5L12.5 7Z'],
  E: [19, 'M0 0H19V7H7V13H17V19H7V25H19V32H0Z'],
  H: [22, 'M0 0H7V12H15V0H22V32H15V19H7V32H0Z'],
  I: [12, 'M0 0H12V5H9V27H12V32H0V27H3V5H0Z'],
  M: [28, 'M0 0H8L14 13L20 0H28V32H21V14.5L16.5 24H11.5L7 14.5V32H0Z'],
  N: [22, 'M0 0H7L15 18V0H22V32H15L7 14V32H0Z'],
  O: [22, 'M5 0H17L22 5V27L17 32H5L0 27V5ZM7 7V25H15V7Z'],
  R: [23, 'M0 0H16L21 5V15L17 19L23 32H15L10 21H7V32H0ZM7 7V14H14V7Z'],
  T: [22, 'M0 0H22V7H14.5V32H7.5V7H0Z'],
  U: [22, 'M0 0H7V25H15V0H22V27L17 32H5L0 27Z'],
  X: [24, 'M0 0H8L12 9.5L16 0H24L16 16L24 32H16L12 22.5L8 32H0L8 16Z'],
  Y: [23, 'M0 0H7.5L11.5 11.5L15.5 0H23L15 20V32H8V20Z']
};
const GAP = 3, WORD = 12, PLATE = 354, ROOM = 296, HEIGHT = 32;
function lettering(words) {
  let x = 0, paths = '';
  for (const c of words) {
    if (c === ' ') { x += WORD - GAP; continue; }
    paths += `<path d="${GLYPHS[c][1]}" fill="inherit" transform="translate(${x} 0)"/>`;
    x += GLYPHS[c][0] + GAP;
  }
  return { paths, width: x - GAP };
}
// The derby's plate: the gold sign's colors turned to oxblood, and cream letters on it.
const RED = { '#ffdfa1': '#8f3a3c', '#f5cf88': '#7a2b32', '#dfa95f': '#571c26', '#362a23': '#2b1216', '#75512f': '#4a1a21' };
const FLAME = '<path d="M-9 7Q-17 -3 -9 -13Q-9 -7 -5 -8Q-8 -19 3 -24Q0 -17 6 -13Q8 -16 7 -19Q16 -10 11 3Q8 12 0 12Q-6 12 -9 7Z" fill="#e2572b" stroke="#6d1f1c" stroke-width="1.2"/><path d="M-7 5Q-12 -2 -6 -8Q-5 -4 -2 -5Q-4 -12 3 -16Q2 -10 6 -7Q11 0 7 6Q0 12 -7 5Z" fill="#ffc04d"/>';
export function sign(source, { words, id, red = false }) {
  const { paths, width } = lettering(words), scale = Math.min(1.06, ROOM / width), x = (PLATE - width * scale) / 2, y = 50.3 + (1.06 - scale) * HEIGHT / 2;
  let out = source.replaceAll('swing-', id + '-')
    .replace(/(<g id="[a-z]+-letters-0" fill-rule="evenodd">)[\s\S]*?<\/g>/, (_, open) => open + paths + '</g>');
  let n = 0;
  out = out.replace(/(<use xlink:href="#[a-z]+-letters-0" fill=")(#\w+)(" transform=")[^"]+"/g, (_, a, color, b) => {
    const under = n++ === 0;
    return `${a}${red ? (under ? '#2b0d12' : '#fff1cd') : color}${b}translate(${x.toFixed(1)} ${(y + (under ? 1.2 : 0)).toFixed(1)}) scale(${scale.toFixed(4)})"`;
  });
  if (n !== 2) throw Error('the sign has ' + n + ' lines of lettering');
  if (!red) return out;
  for (const [from, to] of Object.entries(RED)) out = out.replaceAll(`"${from}"`, `"${to}"`);
  const ball = /<g transform="translate\(321 24\)[^>]*><circle cy="\.6" r="11\.6"/;
  if (!ball.test(out)) throw Error('the sign has no ball');
  return out.replace(ball, found => `<g transform="translate(321 24) rotate(24)">${FLAME}</g>` + found);
}

// One frame for the teams, the inning plate and the controls. The sign and cards share its paints.
const scorebug = (() => {
  const { HOME, AWAY } = GameRules;
  const CUT = 9, ROW = 48;
  const team = side => GameDays.TEAMS[side].name.toUpperCase();
  const GLYPHS = {
    ...BLOCK_DIGITS,
    A: [24, 'M0 32L7 0H17L24 32H17L15.8 25H8.2L7 32ZM9.5 19H14.5L12 6Z'], B: [21, 'M0 0H16L21 5V12L18 16L21 20V27L16 32H0ZM7 6.5V13H14V6.5ZM7 19V25.5H14V19Z'],
    C: [21, 'M5 0H16L21 5V11H14V7H7V25H14V21H21V27L16 32H5L0 27V5Z'], D: [22, 'M0 0H15L22 7V25L15 32H0ZM7 7V25H12.5L15 22.5V9.5L12.5 7Z'],
    E: [19, 'M0 0H19V7H7V13H17V19H7V25H19V32H0Z'], F: [19, 'M0 0H19V7H7V13H17V19H7V32H0Z'], G: [22, 'M5 0H17L22 5V10H15V7H7V25H15V20H11V14H22V27L17 32H5L0 27V5Z'],
    H: [22, 'M0 0H7V12H15V0H22V32H15V19H7V32H0Z'], I: [12, 'M0 0H12V5H9V27H12V32H0V27H3V5H0Z'], K: [23, 'M0 0H7V14L15 0H23L14 15L23 32H15L10 21L7 25V32H0Z'],
    L: [19, 'M0 0H7V25H19V32H0Z'], M: [28, 'M0 0H8L14 13L20 0H28V32H21V14.5L16.5 24H11.5L7 14.5V32H0Z'], N: [22, 'M0 0H7L15 18V0H22V32H15L7 14V32H0Z'],
    O: [22, 'M5 0H17L22 5V27L17 32H5L0 27V5ZM7 7V25H15V7Z'], P: [21, 'M0 0H16L21 5V16L16 21H7V32H0ZM7 7V14H14V7Z'], R: [23, 'M0 0H16L21 5V15L17 19L23 32H15L10 21H7V32H0ZM7 7V14H14V7Z'],
    S: [21, 'M5 0H16L21 5V10H14V7H7V12L17 15L21 19V27L16 32H5L0 27V22H7V25H14V20L4 17L0 13V5Z'], T: [22, 'M0 0H22V7H14.5V32H7.5V7H0Z'],
    U: [22, 'M0 0H7V25H15V0H22V27L17 32H5L0 27Z'], V: [24, 'M0 0H7L12 22L17 0H24L16 32H8Z'], W: [31, 'M0 0H7L9 21L12 6H19L22 21L24 0H31L26 32H18.5L15.5 16.5L12.5 32H5Z'],
    Y: [23, 'M0 0H7.5L11.5 11.5L15.5 0H23L15 20V32H8V20Z'], '–': [13, 'M0 12.5H13V19.5H0Z'], '-': [11, 'M0 12.5H11V19.5H0Z'], '+': [20, 'M6.5 6H13.5V12.5H20V19.5H13.5V26H6.5V19.5H0V12.5H6.5Z'], ' ': [9, ''],
    Q: [25, 'M5 0H17L22 5V24.5L25 29.5L20.5 33L18.5 31L17 32H5L0 27V5ZM7 7V25H13.5L11.5 21L15 19V7Z'],
    J: [20, 'M13 0H20V27L15 32H5L0 27V20H7V25H13Z'], X: [24, 'M0 0H8L12 9L16 0H24L16.5 16L24 32H16L12 23L8 32H0L7.5 16Z'], Z: [20, 'M0 0H20V7L9 25H20V32H0V25L11 7H0Z'],
    "'": [7, 'M0 0H7V6L4 12H.5L2 6H0Z'], ',': [7, 'M0 25H7V31L4 37H.5L2 32H0Z'], '·': [8, 'M0 12.5H8V20H0Z'], '!': [8, 'M0 0H8L6.8 20.5H1.2ZM.5 25H7.5V32H.5Z'], ':': [8, 'M.5 7H7.5V14H.5ZM.5 21H7.5V28H.5Z'], '.': [7, 'M0 25H7V32H0Z']
  };
  const TALL = DIGIT_HEIGHT, LETTER_GAP = 4;
  const ramp = (id, stops, x2 = 0) => `<linearGradient id="sb-${id}" x2="${x2}" y2="1">${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join('')}</linearGradient>`;
  const DEFS = `<defs>${
    ramp('rim', [[0, '#fff0c8'], [.17, '#ffdfa2'], [.48, '#ab783e'], [.8, '#75512f'], [1, '#ffdfa2']], .35)}${
    ramp('brass', [[0, '#fff4c7'], [.34, '#f8d996'], [.62, '#dca75d'], [1, '#a8733c']])}${
    ramp('cream', [[0, '#fffdf6'], [.5, '#fdf0d0'], [1, '#efc987']])}${
    ramp('gold', [[0, '#ffe7b4'], [.55, '#f5c478'], [1, '#d99c50']])}${
    ramp('mint', [[0, '#f2fff7'], [.5, '#b9efcf'], [1, '#74c498']])}${
    ramp('deep', [[0, '#1b3b38'], [1, '#0f2526']])}${
    ramp('navy', [[0, '#2b4672'], [.5, '#1b3358'], [1, '#11233f']])}${
    ramp('away', [[0, '#37a597'], [.5, '#23796f'], [1, '#124b49']])}${
    ramp('home', [[0, '#cf4b5e'], [.5, '#a93244'], [1, '#701d2d']])}${
    ramp('glass', [[0, '#fff3c0'], [.5, '#ffc56e'], [1, '#e8873a']])}${
    ramp('lampOn', [[0, '#ffd9c8'], [.45, '#ff8a6e'], [1, '#d8452f']])}
    <radialGradient id="sb-halo"><stop offset="0" stop-color="#c9ffdf" stop-opacity=".95"/><stop offset=".45" stop-color="#9edcb7" stop-opacity=".5"/><stop offset="1" stop-color="#9edcb7" stop-opacity="0"/></radialGradient>
    <radialGradient id="sb-warm"><stop offset="0" stop-color="#ffd58a" stop-opacity=".85"/><stop offset="1" stop-color="#ffc56e" stop-opacity="0"/></radialGradient>
    <filter id="sb-drop" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="2.5" stdDeviation="2" flood-color="#020b12" flood-opacity=".7"/></filter></defs>`;
  const paint = name => `url(#sb-${name})`;
  $('play-paints').innerHTML = DEFS;

  // ---- Pieces ----
  // A plate with cut corners: each corner's cut, from the upper left one on, clockwise.
  function plate(x, y, w, h, [a, b, c, d]) {
    return `M${x + a} ${y}H${x + w - b}L${x + w} ${y + b}V${y + h - c}L${x + w - c} ${y + h}H${x + d}L${x} ${y + h - d}V${y + a}Z`;
  }
  const all = cut => [cut, cut, cut, cut];
  // Home plate, its point down. `shoulder`: where the sides turn in, as a share of its height.
  const home = (x, y, w, h, shoulder = .56) => `M${x} ${y}H${x + w}V${y + h * shoulder}L${x + w / 2} ${y + h}L${x} ${y + h * shoulder}Z`;
  const fill = (d, color, more = '') => `<path d="${d}" fill="${color}" ${more}/>`;
  const wide = (text, high) => ([...text].reduce((sum, sign) => sum + GLYPHS[sign][0] + LETTER_GAP, -LETTER_GAP)) * high / TALL;
  // Cut letters `high` px high, their top at `y`. `anchor`: 0 from x on, .5 around it, 1 up to it. `deep`: how thick they stand, px. `face`: their color.
  function letters(text, x, y, high, { anchor = 0, face = 'cream', deep = high * .07, side = '#8a5d30', edge = '#1c1208', lit = '#ffffff' } = {}) {
    const size = high / TALL;
    let at = 0;
    const shapes = [...text].map(sign => { const [across, d] = GLYPHS[sign], out = d && `<path d="${d}" transform="translate(${at} 0)"/>`; at += across + LETTER_GAP; return out; }).join('');
    const layer = (down, attributes) => `<g transform="translate(0 ${down / size})" ${attributes}>${shapes}</g>`;
    return `<g transform="translate(${x - anchor * wide(text, high)} ${y}) scale(${size})" fill-rule="evenodd" stroke-linejoin="round">${
      edge ? layer(deep * .7, `fill="${edge}" stroke="${edge}" stroke-width="${(high > 20 ? 2.6 : 1.7) / size}"`) : ''}${
      deep ? layer(deep, `fill="${side}"`) : ''}${deep ? layer(-.35, `fill="${lit}"`) : ''}${layer(0, `fill="${face[0] === '#' ? face : paint(face)}"`)}</g>`;
  }
  const words = (text, x, y, { size = 12, color = '#f5f5eb', anchor = 'start', weight = 750, more = '' } = {}) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" ${more}>${text}</text>`;
  const rivet = (x, y, r = 2.4) => `<circle cx="${x}" cy="${y + .5}" r="${r + .5}" fill="#1a120a" opacity=".65"/><circle cx="${x}" cy="${y}" r="${r}" fill="#8a5d34"/><circle cx="${x - r * .12}" cy="${y - r * .18}" r="${r * .74}" fill="#f0cf90"/><circle cx="${x - r * .25}" cy="${y - r * .35}" r="${r * .3}" fill="#fffbe6"/>`;
  const arrow = (x, y, size, half, color = '#ffc56e') => `<path d="${half === AWAY ? `M${x} ${y - size * .5}L${x + size * .62} ${y + size * .45}H${x - size * .62}Z` : `M${x} ${y + size * .5}L${x - size * .62} ${y - size * .45}H${x + size * .62}Z`}" fill="${color}" stroke="#1c1208" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/>`;

  // The teams' own marks, 32 square: a brakeman's lantern, and a heron's head and neck looking at the other team.
  const OUTLINE = '#0b1a24';
  const LANTERN = [
    ['M9.6 11C8.6-.4 23.4-.4 22.4 11', null, '#f8d996', 2.2], ['M8.6 12.4V10.2L12.6 6.4H19.4L23.4 10.2V12.4Z', '#fff2d5'], ['M10.2 12.4H21.8L23.4 24H8.6Z', paint('glass')],
    ['M16 13.6C19.4 17 20 18.800 19 21A3.300 3.300 0 0 1 13 21C12.200 18.800 14.800 17.600 16 13.600Z', '#fffdf0'], ['M12.9 12.4L11.9 24M19.1 12.4L20.1 24', null, '#fff2d5', 1.3],
    ['M7.4 24H24.6V27L22.4 30H9.600L7.400 27Z', '#fff2d5'], ['M8 27.200H24L22.400 30H9.600Z', '#d3b98a']];
  const HERON = [
    ['M12.4 8.6C14 5.2 17.400 3.600 20.600 4.600C24 5.600 25.400 8.800 24.400 12C23.500 14.800 21 16.400 20.900 18.700C20.800 21.200 25.200 22.600 26.300 26.300C26.900 28.400 26.700 30 26.200 31H12.200C15 29.600 16.800 28 16.200 25.800C15.500 23.400 13.200 22 13.600 18.300C13.800 16.300 15 15 15 13.400Z', '#fff6e2'],
    ['M26.2 31C26.700 30 26.900 28.400 26.300 26.300C25.200 22.600 20.800 21.200 20.900 18.700C20.950 17.600 21.500 16.700 22.200 15.700C23 19.400 30.400 22 30.600 31Z', '#3d6191'],
    ['M.8 13.800L12.700 8.200L15.200 13.400Z', '#ffc56e'], ['M.8 13.800L15.200 13.400L14.200 11.300Z', '#d98f3c'],
    ['M13.600 7.100C16 3 21.600 2.200 24.800 5.200C26.900 7.200 29 7.600 31.400 10.600C27.600 11 25.400 10.400 23.200 8.800C20.400 6.800 17 7 15.200 9.200Z', '#1b3358'],
    ['M18.300 9.900A1.250 1.250 0 1 1 18.290 9.900Z', '#1b1208']];
  function mark(side, x, y, size) {
    const parts = side === AWAY ? LANTERN : HERON, draw = (more) => parts.map(([d, color, line, thick]) => more
      ? `<path d="${d}" fill="${color ? OUTLINE : 'none'}" stroke="${OUTLINE}" stroke-width="${(thick ?? 0) + 3.4}"/>`
      : `<path d="${d}" fill="${color ?? 'none'}" ${line ? `stroke="${line}" stroke-width="${thick}"` : ''}/>`).join('');
    return `<g transform="translate(${x} ${y}) scale(${size / 32})" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(0 .6)">${draw(true)}</g>${draw(false)}</g>`;
  }

  const CROWN = { high: 18, half: 30, cut: 6, r: 5.4, step: 16 };   // px over the plate's edge; half its width
  const SIZE = {
    pbp: { w: 100, h: 92, point: 34, second: 36.8, r: 16.2, inning: { x: 0, y: 6.7, high: 9.5, room: 46 }, crown: CROWN },
    replay: { w: 96, h: 82, point: 31, second: 34.1, r: 13.7, inning: { x: 0, y: 6.7, high: 9.5, room: 46 }, crown: CROWN }
  };
  const NARROW = .9, GAP = 2.3;   // on a narrow phone; the even gap between two bases, px
  const scaleOf = W => W < 350 ? NARROW : 1, sizeOf = (kind, W) => SIZE[kind].w * scaleOf(W);
  // A square on its corner. Empty: a quiet pad a little lighter than the plate. With a runner: the gold cushion.
  function base(x, y, r, on) {
    const d = (k, dy = 0) => `M${x} ${y - k + dy}L${x + k} ${y + dy}L${x} ${y + k + dy}L${x - k} ${y + dy}Z`, lower = `M${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`;
    if (!on) return fill(d(r), '#6e8bb8') + fill(lower, '#4a6796') + fill(d(r - 1.5), '#2f4b78');
    return fill(d(r, 1.2), '#4a2f15') + fill(d(r), '#fff6d8') + fill(lower, '#b87a38') + fill(d(r - 2.1), '#ffc659');
  }
  // An out. To come: a small dark place with a thin ring. Made: a lit red lamp that fills its ring.
  const lamp = (x, y, r, on) => on ? `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe3b4"/><circle cx="${x}" cy="${y}" r="${r - 1}" fill="${paint('lampOn')}"/><circle cx="${x - r * .28}" cy="${y - r * .34}" r="${r * .22}" fill="#fff" opacity=".9"/>`
    : `<circle cx="${x}" cy="${y}" r="${r - .5}" fill="#101f3a" stroke="#5f7ba8" stroke-width="1"/>`;
  // The crown's outline, `by` px in from its edge; it goes on behind the plate.
  const crownOf = ({ high, half, cut }, by) => { const x = half - by, y = by - high, c = cut - by * .4; return `M${-x} 4V${y + c}L${c - x} ${y}H${x - c}L${x} ${y + c}V4Z`; };
  // On a bar `W` wide and `foot` high: the plate's tip stands on `foot`.
  function draw(kind, W, foot, { inning, half, outs, bases }) {
    const p = SIZE[kind], k = scaleOf(W), { w, h, r } = p, n = p.inning, q = p.crown, name = swingInning(inning).split(' ')[0].toUpperCase(), ARROW = 9;
    const face = by => home(by - w / 2, by, w - 2 * by, h - by * 2.3, 1 - p.point / h);
    const apart = r + GAP / Math.SQRT2;   // as far down from second as to the side: the diamond is a square on its corner
    const before = ARROW * 1.24 + 3.5, high = Math.min(n.high, (n.room - (before - 8)) / wide(name, 1)), nameWide = wide(name, high), left = n.x - (nameWide + before) / 2;
    return `<g transform="translate(${W / 2} ${foot - h * k}) scale(${k})"><g filter="url(#sb-drop)"><g transform="translate(0 2.5)">${fill(face(0), '#3a2819')}</g>${fill(crownOf(q, 0), paint('rim')) + fill(crownOf(q, 2.3), '#0a1626') + fill(crownOf(q, 3.2), paint('navy'))}${fill(face(0), paint('rim'))}</g>${fill(face(2.3), '#0a1626')}${fill(face(3.2), paint('navy'))}<path d="M${5 - w / 2} 4.4H${w / 2 - 5}" stroke="#a9c4ee" stroke-opacity=".7"/>`
      + arrow(left + ARROW * .62, n.y + high / 2 + .2, ARROW, half) + letters(name, left + before, n.y, high, { deep: .9 })
      + [[0, 0, 1], [-apart, apart, 2], [apart, apart, 0]].map(([x, y, i]) => base(x, p.second + y, r, bases[i] !== TL.Regulation.EMPTY)).join('')
      + [0, 1, 2].map(i => lamp((i - 1) * q.step, -(q.high - 3.2) / 2, q.r, i < outs)).join('') + '</g>';
  }

  function bothTeams(W, s) {
    const H = 72, PW = sizeOf('pbp', W), px = (W - PW) / 2, band = 50, big = W < 350 ? 32 : 37;
    const faceOf = side => side === AWAY ? `M4 ${CUT + 2}L${CUT + 2} 4H${W / 2}V${band}H4Z` : `M${W - 4} ${CUT + 2}L${W - CUT - 2} 4H${W / 2}V${band}H${W - 4}Z`;
    const stripOf = side => plate(side === AWAY ? 4 : W / 2, band + 1.5, W / 2 - 4, H - band - 5.5, all(0));
    const size = W < 350 ? 34 : 38;
    const wing = side => {
      const more = s.runs[side] - s.since[side], rose = more > 0, digits = String(s.runs[side]), bats = s.half === side;
      const inner = side === AWAY ? px - 9 : px + PW + 9, out = side === AWAY ? 11 : W - 11 - size;
      const center = inner + (side === AWAY ? -1 : 1) * Math.max(wide(digits, big), 48) / 2, high = rose ? big + 4 : big, name = team(side), nx = side === AWAY ? 13 : W - 13;
      const token = rose && W >= 350 && digits.length === 1 ? (() => { const tx = side === AWAY ? out + size - 4 : out - 24; return `<g filter="url(#sb-drop)">${fill(home(tx, 12, 28, 31, .6), paint('rim'))}${fill(home(tx + 1.8, 13.800, 24.400, 26.800, .6), paint('mint'))}</g>${letters('+' + more, tx + 14, 18, 12, { anchor: .5, face: '#0c2a20', deep: 0, edge: '' })}`; })() : '';
      return fill(faceOf(side), paint(side === AWAY ? 'away' : 'home')) + `<path d="${side === AWAY ? `M${CUT + 3} 5H${px}` : `M${px + PW} 5H${W - CUT - 3}`}" stroke="#fff" stroke-opacity=".5" stroke-width="1"/>`
        + fill(stripOf(side), paint(bats ? 'gold' : 'deep')) + (rose ? `<ellipse cx="${center}" cy="27" rx="36" ry="25" fill="${paint('halo')}"/>` : '')
        + mark(side, out, 27 - size / 2, size) + token + letters(digits, center, 27 - high / 2 - 1, high, { anchor: .5, deep: 2.600, face: rose ? 'mint' : 'cream', side: rose ? '#2c6b4c' : '#8a5d30' })
        + letters(name, nx, band + 5.500, 10, { anchor: side, ...(bats ? { face: '#1d2a2e', deep: 0, edge: '' } : { deep: .7 }) })
        + (side === HOME ? words('Your team', nx - wide(name, 10) - (W < 350 ? 4 : 8), band + 14.4, { size: 11, color: bats ? '#4a3314' : '#f8d996', anchor: 'end' }) : '');
    };
    return wing(AWAY) + wing(HOME);
  }

  function oneTeam(W, s) {
    const H = 48, scored = s.runs[HOME] > s.since[HOME];
    const slim = W < 350, PW = sizeOf('replay', W), px = (W - PW) / 2, cx = W / 2, right = px + PW, end = W - 4, split = right + (end - right) * .53;
    const size = slim ? 31 : 35, nameHigh = slim ? 13.5 : 17, nx = 9 + size + (slim ? 4 : 6);
    const left = fill(`M4 ${CUT + 2}L${CUT + 2} 4H${cx}V${H - 4}H4Z`, paint('home')) + `<path d="M${CUT + 3} 5H${px}" stroke="#fff" stroke-opacity=".5"/>`
      + mark(HOME, 9, (H - size) / 2, size) + letters(team(HOME), nx, (H - nameHigh) / 2 - .8, nameHigh, { deep: 1.2 });
    const cell = (x0, x1, label, n, high, more) => { const mid = (x0 + x1) / 2; return letters(label, mid, 7.5, 8.5, { anchor: .5, deep: .7 }) + letters(String(n), mid, 19, high, { anchor: .5, deep: 1.8, ...more }); };
    const numbers = fill(`M${cx} 4H${split}V${H - 4}H${cx}Z`, paint('home')) + fill(`M${split + 1.5} 4H${W - CUT - 2}L${end} ${CUT + 2}V${H - 4}H${split + 1.5}Z`, paint('deep'))
      + `<path d="M${right} 5H${split}" stroke="#fff" stroke-opacity=".5"/>` + (scored ? `<ellipse cx="${(right + split) / 2}" cy="30" rx="30" ry="18" fill="${paint('halo')}"/>` : '')
      + cell(right + 1, split, 'RUNS', s.runs[HOME], 22, scored ? { face: 'mint', side: '#2c6b4c' } : {}) + cell(split + 1, end - 1, 'HITS', s.hits, 22);
    return left + numbers;
  }

  const page = `<g transform="translate(-10 -13)">${fill('M1 2H19V27H1Z', '#2b1d10')}${fill('M0 0H18V25H0Z', '#f7f1e1')}${fill('M0 0H18V5H0Z', '#a93244')}${[9, 13, 17, 21].map(y => `<path d="M2.500 ${y}H7M9 ${y}H15.500" stroke="#3b4c55" stroke-width="1.700"/>`).join('')}</g>`;
  const path = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="square" stroke-linejoin="miter"/>`;
  const ICON = {
    done: (x, y, c) => path(`M${x - 5.5} ${y + .5}L${x - 1.5} ${y + 4.5}L${x + 6} ${y - 4}`, c, 3.2),
    back: (x, y, c, k = 1) => path(`M${x + 3 * k} ${y - 6 * k}L${x - 3 * k} ${y}L${x + 3 * k} ${y + 6 * k}`, c, 3.4),
    next: (x, y, c, k = 1) => path(`M${x - 3 * k} ${y - 6 * k}L${x + 3 * k} ${y}L${x - 3 * k} ${y + 6 * k}`, c, 3.4),
    pause: (x, y, c) => fill(`M${x - 6} ${y - 6.5}H${x - 1.7}V${y + 6.5}H${x - 6}ZM${x + 1.7} ${y - 6.5}H${x + 6}V${y + 6.5}H${x + 1.7}Z`, c),
    play: (x, y, c) => fill(`M${x - 5} ${y - 7}L${x + 7} ${y}L${x - 5} ${y + 7}Z`, c),
    // To the end of this play; and on, play after play.
    step: (x, y, c) => fill(`M${x - 7} ${y - 6.5}L${x + 3} ${y}L${x - 7} ${y + 6.5}ZM${x + 3.8} ${y - 6.5}H${x + 7.2}V${y + 6.5}H${x + 3.8}Z`, c),
    skip: (x, y, c) => fill(`M${x - 8} ${y - 6}L${x} ${y}L${x - 8} ${y + 6}ZM${x} ${y - 6}L${x + 8} ${y}L${x} ${y + 6}Z`, c),
    plays: (x, y, c, k = .72) => `<g transform="translate(${x} ${y}) scale(${k})">${page}</g>`
  };
  function button(action, icon, label, disabled = false, name = label) {
    const picture = icon ? `<svg width="18" height="20" aria-hidden="true">${ICON[icon](9, 10, 'currentColor', label ? undefined : 1.15)}</svg>` : '';
    return `<button data-do="${action}" aria-label="${name}"${disabled ? ' disabled' : ''}>${picture}${label}</button>`;
  }
  function replayBar(index, total, paused) {
    return button('leave', 'done', 'Done') + button('previous', 'back', '', !index, 'One back')
      + `<span class="at-bat"><small>At-bat</small>${index + 1} of ${total}</span>`
      + button('next', 'next', '', index === total - 1, 'One on') + button('pause', paused ? 'play' : 'pause', paused ? 'Play' : 'Pause');
  }
  function gameBar(kind, any, held) {
    if (kind === 'stuck') return button('step', '', 'Back to the days', held);
    const list = button('list', 'plays', 'Plays', !any || held, 'The game so far');
    if (kind === 'up') return list + '<span></span>' + button('step', 'play', 'Go bat', held);
    return list + button('skip', 'skip', 'Skip to my at-bat', held) + button('step', 'step', 'Skip play', held);
  }

  // Sideways the buttons share the frame's height, to the right of the plate.
  function layout(width, sideways, replay) {
    const W = sideways ? Math.min(387, width - 330) : width;
    return { W, H: replay ? 48 : 72, kind: replay ? 'replay' : 'pbp' };
  }
  // The part of the plate and crown that stands above the frame.
  function above(width, sideways, replay) {
    const { W, H, kind } = layout(width, sideways, replay), p = SIZE[kind], w = sizeOf(kind, W);
    return { x: (W - w) / 2, w, h: (p.h + p.crown.high) * scaleOf(W) - H };
  }
  function board(s, width, sideways) {
    const replay = s.hits !== undefined, { W, H, kind } = layout(width, sideways, replay), h = sideways ? H : H + ROW;
    const rim = by => plate(by, by, width - 2 * by, h - 2 * by, all(CUT - by * .3));
    const rail = sideways ? `M${W - 3.5} 2V${h - 2}` : `M2 ${H - 2.3}H${W - 2}`;
    const frame = `<g filter="url(#sb-drop)"><g transform="translate(0 3)">${fill(rim(0), '#3a2819')}</g>${fill(rim(0), paint('rim'))}</g>`
      + fill(rim(2.2), '#0a1a1c') + `<path d="${rail}" stroke="#dca75d" stroke-width="1.8"/>`;
    const names = replay ? oneTeam(W, s) : bothTeams(W, s);
    const score = replay ? `Runs ${s.runs[HOME]}, Hits ${s.hits}` : GameWords.score(s);
    return `<svg width="${width}" height="${h}" role="img" aria-label="${GameWords.moment(s)}, ${score}">${frame}${names}${draw(kind, W, H, s)}</svg>`;
  }
  return { board, above, replayBar, gameBar, paint, plate, all, fill, wide, letters, rivet };
})();

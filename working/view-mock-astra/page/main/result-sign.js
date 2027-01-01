// The same hanging plate for a call, the change of inning and the player's turn.
function resultSign(head, detail = '', homer = false, stakes = '') {
  const { wide, letters, plate, all, paint, fill, rivet } = scorebug;
  const caps = text => text.toUpperCase().replace(/\u00a0/g, ' ').replace(/’/g, "'");
  const big = caps(head), small = caps(detail), last = caps(stakes);
  const top = 9, first = 25 + (small ? 12.5 : 0) + (last ? 13 : 0);
  const w = Math.max(128, wide(big, 11) + 46, wide(small, 8.5) + 30, wide(last, 8.5) + 30), cx = w / 2;
  const body = by => plate(by, top + by, w - 2 * by, first - 2 * by, all(7 - by * .4));
  const strap = sx => `<path d="M${sx - 3.6} -6H${sx + 3.6}V${top + 8}H${sx - 3.6}Z" fill="#1a120a"/><path d="M${sx - 2.4} -6H${sx + 2.4}V${top + 7}H${sx - 2.4}Z" fill="${paint('brass')}"/>${rivet(sx, top + 4.5, 2)}`;
  const line = (text, y) => text && letters(text, cx, y, 8.5, { anchor: .5, deep: .75, face: '#c9d8cf', side: '#5d6f68', lit: '#00000000' });
  const glow = homer ? `<ellipse cx="${cx}" cy="21.5" rx="${w * .4}" ry="9.35" fill="${paint('warm')}" opacity=".5"/>` : '';
  return `<svg class="result-sign" role="img" width="${w}" height="${top + first}" viewBox="0 0 ${w} ${top + first}" preserveAspectRatio="none">
    <title>${[head, detail, stakes].filter(Boolean).join(' · ')}</title>
    <g filter="url(#sb-drop)"><g transform="translate(0 2.5)">${fill(body(0), '#3a2819')}</g>${fill(body(0), paint('rim'))}</g>
    ${fill(body(1.6), '#0a1a1c')}${fill(body(2.5), paint('deep'))}<path d="M10 12.1H${w - 10}" stroke="#fff" stroke-opacity=".18"/>
    ${glow}${strap(13)}${strap(w - 13)}${letters(big, cx, 16, 11, { anchor: .5, deep: .9 })}${line(small, 31.5)}${line(last, 44.5)}
  </svg>`;
}

// The trot tells the result once, as soon as the ball clears the wall. Measure the hanging sign in its own box before planning the rockets.
function trotSign({ entry, ball }) {
  const { side, before, after, runs } = entry, lead = game => game.runs[side] - game.runs[1 - side];
  const { score } = GameWords.runSign(entry), feet = Math.round(Math.hypot(...ball.find(({ kind }) => kind === 'fly').to) * TL.Units.M_TO_FT);
  // With one team at bat there is nobody to tie or to lead.
  const fact = entry.solo ? `${feet} ft` : lead(after) === 0 ? `Ties it ${score}` : lead(before) <= 0 && lead(after) > 0 ? `Takes the lead ${score}` : `${feet} ft`;
  const html = resultSign(HOMER_NAMES[runs], fact, true), box = $('play-sign');
  fullGameScreen.write(box, html);
  try {
    const sign = box.querySelector('.result-sign');
    return { html, height: parseFloat(getComputedStyle(sign).top) + sign.getBoundingClientRect().height };
  } finally {
    fullGameScreen.write(box, '');
  }
}

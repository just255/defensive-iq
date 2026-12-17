// The players as baseball cards you flip, a tappable mock: node build-49/make-ball-cards.mjs  writes build-49/ball-cards.html
// Starts from build-48/cards.html (the same made-up lineup and the same scouting odds). The photos are the game's own
// pitcher and batter: shoot.mjs card-photos, shrunk by build-49/shrink.py.
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('build-48/cards.html', 'utf8');
const put = (a, b) => { if (s.split(a).length !== 2) throw Error('not once: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
const photo = n => `data:image/jpeg;base64,${readFileSync(`build-49/small-${n}.jpg`).toString('base64')}`;
const logo = s.match(/<header>[\s\S]*?(<svg[\s\S]*?<\/svg>)/)[1].replace(/id="[^"]*"/, '');

// The score takes the count's place in the score bug; the lights keep the count.
put('aria-label="0 balls, 0 strikes, 0 outs, bases empty"', 'aria-label="10 runs, 0 balls, 0 strikes, 1 out, runner on first"');
put('<div class="count"><strong id="count">0–0</strong></div>', '<div class="count score"><strong>10</strong><span class="micro">Runs</span></div>');
put('    <div class="runs"><strong>10</strong>Runs</div>\n', '');
put('Mock: tap either name below to open his card', 'Mock: tap a name below, then tap his card to flip it');
put('player cards (mock)', 'baseball cards (mock)');

put('</style></head>', `
  .score { gap: 7px; }
  .score .micro { color: #c9d8cf; }
  .strip { grid-template-columns: 1fr 1fr; gap: 8px; border: 0; background: none; box-shadow: none; overflow: visible; }
  .strip button { border: 1px solid var(--trim); border-radius: 7px; background: var(--enamel); box-shadow: var(--panel-line); }
  .sheet { align-content: center; gap: 10px; }
  /* One card: 2.5 by 3.5, a photo on the front and the numbers on the back. */
  .flip { position: relative; width: min(100vw - 24px, 400px, (100dvh - 92px) * 5 / 7); aspect-ratio: 5 / 7; perspective: 1400px; animation: card-in .22s ease-out; }
  .turn { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .5s cubic-bezier(.3, .1, .2, 1); cursor: pointer; }
  .flip.back .turn { transform: rotateY(180deg); }
  .face { position: absolute; inset: 0; border-radius: 12px; backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 18px 40px #000a; overflow: hidden; transition: visibility 0s .25s; }
  .flip:not(.back) .rear, .flip.back .front { visibility: hidden; }
  .rear { transform: rotateY(180deg); }
  .front { display: grid; padding: 3.2%; background: #f7f1e1; }
  .shot { position: relative; min-height: 0; border-radius: 6px; background: center / cover; overflow: hidden; box-shadow: 0 0 0 1px #0003; }
  .shot::after { content: ''; position: absolute; inset: 45% 0 0; background: linear-gradient(#0000, #07121bd9); }
  .shot .mark { position: absolute; top: 2.5%; left: 3%; width: 29%; height: auto; filter: drop-shadow(0 1px 2px #000a); }
  .shot .no { position: absolute; top: 2%; right: 4%; color: #fff; font-size: 2.1rem; font-weight: 850; line-height: 1.1; text-shadow: 0 2px 4px #000b; }
  .plate { position: absolute; z-index: 1; inset: auto 0 0; }
  .plate .role { display: inline-block; margin-left: 4%; padding: 4px 11px; border-radius: 4px 4px 0 0; background: #f5c069; color: #14212b; font-size: .7rem; font-weight: 800; letter-spacing: .07em; text-transform: uppercase; }
  .plate h2 { margin: 0; padding: 7px 4% 6px; background: var(--kit); color: #fff; border-top: 3px solid #f5c069; font-size: 1.62rem; font-weight: 850; line-height: 1.1; letter-spacing: .01em; }
  .key { display: grid; grid-template-columns: repeat(4, 1fr); background: #f7f1e1; color: #14212b; text-align: center; font-size: .66rem; font-weight: 700; padding: 5px 0 3px; }
  .key strong { display: block; font-size: 1.22rem; font-weight: 850; line-height: 1.1; }
  .key div + div { border-left: 1px solid #14212b2e; }
  /* The back: card stock and dark ink. */
  .rear { display: flex; flex-direction: column; justify-content: space-between; gap: 5px; padding: 3.4%; background: #efe6cf; color: #17242e; }
  .rear .top { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 10px; padding: 6px 9px; border-radius: 6px; background: var(--kit); color: #fff; }
  .rear .top span { font-size: 1.5rem; font-weight: 850; color: #ffd694; }
  .rear .top h2 { margin: 0; font-size: 1.05rem; line-height: 1.15; } .rear .top p { margin: 0; color: #fffd; font-size: .72rem; }
  .rear table { width: 100%; border-collapse: collapse; text-align: center; font-size: .76rem; }
  .rear th { padding: 3px 0; background: #17242e; color: #f7f1e1; font-size: .6rem; font-weight: 750; } .rear td { padding: 4px 0; border-bottom: 1px solid #17242e33; font-weight: 750; }
  .rear tr > :first-child { padding-left: 6px; text-align: left; } .rear td:first-child { font-weight: 600; }
  .rear h3 { margin: 0; color: var(--kit); font-size: .64rem; font-weight: 850; letter-spacing: .1em; text-transform: uppercase; }
  .rear .rate { grid-template-columns: 78px 1fr 24px; min-height: 25px; font-size: .78rem; font-weight: 650; }
  .rear .rate.set { min-height: 34px; cursor: default; }
  .rear .rate i { background: linear-gradient(90deg, var(--kit) var(--v), #17242e26 0); }
  .rear .rate :is(output, strong) { color: #17242e; } .rear .rate input { accent-color: var(--kit); }
  .rear .tabs button { min-height: 44px; border-color: #17242e55; background: #f7f1e1; color: #17242e; font-size: .7rem; }
  .rear .tabs [aria-pressed=true] { border-color: var(--kit); background: var(--kit); color: #fff; }
  .rear .arsenal { padding: 0; } .rear .arsenal b { display: block; font-size: .74rem; } .rear .arsenal strong { font-size: .95rem; color: #17242e; }
  .rear .arsenal svg { width: 100%; max-width: 92px; height: clamp(50px, 10.5vh, 84px); }
  .rear .notes { font-size: .76rem; line-height: 1.4; } .rear .notes li::marker { color: var(--kit); }
  .sheet .order { width: min(100vw - 24px, 400px); }
  .sheet .done { width: min(100vw - 24px, 400px); min-height: 44px; border: 1px solid var(--trim); border-radius: 7px; background: #10202b; color: var(--ink); font-size: .86rem; font-weight: 700; cursor: pointer; }
  @media (prefers-reduced-motion: reduce) { .flip { animation: none; } .turn { transition: none; } }
  @media (max-height: 700px) { .rear { gap: 3px; } .rear .rate { min-height: 22px; } .rear .rate.set { min-height: 30px; } .rear .notes { font-size: .7rem; line-height: 1.3; } .rear td { padding: 2px 0; } .rear .top { padding: 4px 9px; } }
</style></head>`);
put('<div class="pcard" id="card" role="dialog" aria-modal="true"></div>', '');

const from = s.indexOf('const sheet = document.getElementById'), to = s.indexOf('</script></body>');
s = s.slice(0, from) + `const PHOTO = ${JSON.stringify({ stance: photo('bat-stance'), load: photo('bat-load'), finish: photo('bat-finish'), portrait: photo('bat-portrait'), pitcher: photo('pit-lift') })};
const POSE = ['load', 'finish', 'stance', 'portrait', 'load', 'stance', 'finish', 'portrait', 'stance'], POS = { CF: 'Center field', '2B': 'Second base', '1B': 'First base', RF: 'Right field', '3B': 'Third base', LF: 'Left field', DH: 'Designated hitter', C: 'Catcher', SS: 'Shortstop' };
const MARK = ${JSON.stringify(logo.replace('<svg', '<svg data-mark'))}.replace(/class="[^"]*"/, '').replace('data-mark', 'class="mark"');
const sheet = document.getElementById('sheet'), avg = x => x.toFixed(3).replace(/^0/, ''), cells = rows => rows.map(([v, l]) => '<div><strong>' + v + '</strong>' + l + '</div>').join('');
const table = rows => '<table>' + rows.map(([head, ...lines]) => '<tr>' + head.map(x => '<th>' + x + '</th>').join('') + '</tr>' + lines.map(l => '<tr>' + l.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('')).join('</table><table>') + '</table>';
const face = (kit, img, no, role, name, key, vitals, rear, below) => '<div class="flip" style="--kit:' + kit + '"><div class="turn" role="button" tabindex="0" aria-label="Flip the card"><div class="face front"><div class="shot" style="background-image:url(' + PHOTO[img] + ')">' + MARK + '<span class="no">' + no + '</span><div class="plate"><span class="role">' + role + '</span><h2>' + name + '</h2><div class="key">' + cells(key) + '</div></div></div></div><div class="face rear"><div class="top"><span>' + no + '</span><div><h2>' + name + '</h2><p>' + vitals + '</p></div></div>' + rear + '</div></div></div>' + below + '<button class="done">Back to the game</button>';
let side = false;
const show = html => { sheet.innerHTML = html; sheet.querySelector('.flip').classList.toggle('back', side); };
function bat(i) {
  const [name, pos, ab, h, d2, d3, hr, bb, so, r, rbi, sb, con, tim, pow, spd, agg] = LINEUP[i], slg = (h + d2 + 2 * d3 + 3 * hr) / ab, obp = (h + bb) / (ab + bb);
  const set = (l, v) => '<label class="rate set">' + l + '<input type="range" min="0" max="99" value="' + v + '"><output>' + v + '</output></label>', bar = (l, v) => '<div class="rate">' + l + '<i style="--v:' + v + '%"></i><strong>' + v + '</strong></div>';
  const today = i === 2 ? [4, 2, 0, 0, 1, 2, 2, 0, 1] : [3, 1, 0, 0, 0, 0, 1, 0, 1];
  show(face('#6f2030', POSE[i], NUM[i], POS[pos], name, [[avg(h / ab), 'AVG'], [hr, 'HR'], [rbi, 'RBI'], [avg(obp + slg), 'OPS']], POS[pos] + ' · Bats right · Batting ' + ORD[i],
    table([[['', 'AVG', 'OBP', 'SLG', 'OPS', 'SB'], ['Season', avg(h / ab), avg(obp), avg(slg), avg(obp + slg), sb]], [['', 'AB', 'H', '2B', '3B', 'HR', 'RBI', 'R', 'BB', 'SO'], ['Season', ab, h, d2, d3, hr, rbi, r, bb, so], ['Today', today[0], today[1], today[2], today[3], today[4], today[5], today[6], today[7], today[8]]]]) +
    '<div><h3>Ratings</h3>' + set('Contact', con) + set('Timing', tim) + bar('Power', pow) + bar('Speed', spd) + bar('Aggressive', agg) + '</div>',
    '<div class="order">' + LINEUP.map((p, n) => '<button data-n="' + n + '" aria-pressed="' + (n === i) + '" aria-label="' + p[0] + '">' + (n + 1) + '<small>' + p[1] + '</small></button>').join('') + '</div>'));
}
function pit(tab) {
  const b = BOOK[tab];
  show(face('#175443', 'pitcher', 48, 'Pitcher', 'Wade Holloway', [['3.21', 'ERA'], ['205', 'SO'], ['1.14', 'WHIP'], ['97', 'Top mph']], 'Power pitcher · Throws right',
    table([[['', 'IP', 'ERA', 'WHIP', 'SO', 'BB', 'Opp AVG'], ['Season', 171, '3.21', '1.14', 205, 55, '.221'], ['Today', '5.1', '16.88', '2.06', 0, 0, '.524']]]) + '<h3>Scouting report</h3><div class="tabs">' +
    Object.keys(BOOK).map(k => '<button data-tab="' + k.replace("'", '&#39;') + '" aria-pressed="' + (k === tab) + '">' + k + '</button>').join('') + '</div><div class="arsenal">' + b.kinds.map((k, n) =>
    '<div><b>' + k.name + '</b><svg viewBox="-1.7 -1.6 3.4 3.2"><rect x="-.82" y="-1" width="1.64" height="2" fill="#fff8" stroke="#17242e" stroke-width=".05"/>' + k.dots.map(([x, y]) => '<circle cx="' + x * .82 + '" cy="' + y + '" r=".11" fill="' + ['#b3261e', '#1d7a4f', '#1f5fae'][n] + '" opacity=".72"/>').join('') + '</svg><strong>' + k.share + '%</strong></div>').join('') +
    '</div><ul class="notes"><li>' + tab + ': ' + b.strikes + '% in the strike zone</li><li>His fastball misses high two times out of three</li><li>His curveball stays low four times out of five</li></ul>', ''));
}
const open = f => { side = false; f(); sheet.hidden = false; history.pushState({ card: 1 }, ''); };
document.querySelector('[data-open=bat]').onclick = () => open(() => bat(2)); document.querySelector('[data-open=pit]').onclick = () => open(() => pit('First pitch'));
const flip = () => { side = !side; sheet.querySelector('.flip').classList.toggle('back', side); };
sheet.onclick = e => { const t = e.target.closest('button'); if (e.target === sheet || t?.className === 'done') history.back(); else if (t?.dataset.n) bat(+t.dataset.n); else if (t?.dataset.tab) pit(t.dataset.tab); else if (e.target.closest('.turn') && !e.target.closest('.set')) flip(); };
sheet.onkeydown = e => { if (e.target.className === 'turn' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); flip(); } };
sheet.oninput = e => { e.target.nextElementSibling.value = e.target.value; };
addEventListener('popstate', () => { sheet.hidden = true; });
` + s.slice(to);
writeFileSync('build-49/ball-cards.html', s);
console.log('build-49/ball-cards.html', Math.round(s.length / 1024) + ' KB');

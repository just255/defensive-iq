// The player cards, a tappable mock in the game's own styles: node build-48/make-cards.mjs  writes build-48/cards.html
// The players and their season lines are made up; the pitcher's mix and spots are v48's own pitcher's.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadPage, pageDecl } from '../tl-blocks.mjs';
const P = 'index.html', { TL } = loadPage(['tl-physics', 'tl-play', 'tl-pitching'], P), d = (n, s) => pageDecl(P, n, s);
const IN = d('IN'), ZONE_WIDTH_IN = d('ZONE_WIDTH_IN'), PLATE_W = d('PLATE_W', { ZONE_WIDTH_IN, IN }), ZONE = d('ZONE', { PLATE_W }), PITCH_TYPES = d('PITCH_TYPES');
const cellOf = d('cellOf'), plateTarget = d('plateTarget', { TL, cellOf, ZONE }), inCallZone = d('inCallZone', { TL, plateTarget, ZONE });
const makePitch = d('makePitch', { TL, seed: 'cards', seededRandom: d('seededRandom'), ZONE, FASTBALL_MPH: d('FASTBALL_MPH'),
  PITCHER_CARD: d('PITCHER_CARD', { TL, PITCH_TYPES, PITCHER_CONTROL: d('PITCHER_CONTROL') }), PITCHER_TIREDNESS: d('PITCHER_TIREDNESS'), METER_DIALS: d('METER_DIALS', { TL }),
  BATTER: d('BATTER'), PITCH_TYPES, pitchXY: d('pitchXY'), inCallZone, pitchLeverage: d('pitchLeverage', { TL }) });
const SPOTS = { 'First pitch': ['0-0'], 'He\'s ahead': ['0-1', '0-2', '1-2'], 'He\'s behind': ['1-0', '2-0', '2-1', '3-0', '3-1'], 'Full count': ['3-2'] }, N = 1200, book = {};
for (const [name, counts] of Object.entries(SPOTS)) {
  const all = counts.flatMap(c => { const [b, s] = c.split('-').map(Number); return Array.from({ length: N / counts.length }, (_, i) => makePitch(b, s, `${c}${i}`)); });
  book[name] = { strikes: Math.round(100 * all.filter(p => p.inZone).length / all.length), kinds: PITCH_TYPES.map(t => { const k = all.filter(p => p.type === t);
    return { name: t.name, color: t.color, share: Math.round(100 * k.length / all.length), dots: k.filter((_, i) => i % Math.ceil(k.length / 34) === 0).map(p => [+Math.max(-1.6, Math.min(1.6, p.x)).toFixed(2), +Math.max(-1.5, Math.min(1.5, p.y)).toFixed(2)]) }; }) };
}
const html = readFileSync(P, 'utf8').replace(/\r/g, '');
const style = html.match(/<style>[\s\S]*?<\/style>/)[0], logo = html.match(/<svg class="art"[\s\S]*?\n<\/svg>/)[0], grab = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)) + b.length);
const header = grab('  <header>', '</header>').replace('id="version">', 'id="version">mock').replace('value="mlb"', 'value="mlb" selected'), board = grab('  <section class="scoreboard', '</section>').replace('d="M34 12.5', 'class="on" d="M34 12.5').replace('0 outs</strong>', '1 out</strong>');
const park = readFileSync('build-48/field.jpg').toString('base64');

// name, position, at-bats, hits, doubles, triples, homers, walks, strikeouts, runs, RBI, steals, then contact, timing, power, speed, aggressiveness
const LINEUP = [
  ['Marcus Bell', 'CF', 588, 171, 31, 7, 12, 61, 98, 102, 58, 41, 68, 60, 41, 93, 82],
  ['Theo Lindgren', '2B', 571, 169, 34, 3, 9, 58, 71, 88, 61, 17, 84, 72, 34, 66, 55],
  ['Dante Rivers', '1B', 540, 151, 29, 1, 47, 92, 171, 104, 118, 4, 35, 50, 99, 38, 45],
  ['Owen Castellano', 'RF', 552, 152, 33, 2, 28, 66, 139, 87, 94, 11, 52, 55, 78, 61, 60],
  ['Ray Okafor', '3B', 533, 138, 28, 1, 24, 49, 128, 71, 83, 5, 50, 52, 72, 47, 38],
  ['Nico Vargas', 'LF', 498, 131, 25, 4, 15, 44, 111, 66, 62, 19, 55, 48, 57, 77, 88],
  ['Sam Whitlock', 'DH', 471, 116, 22, 0, 21, 57, 142, 58, 70, 1, 40, 45, 75, 25, 22],
  ['Jonah Pruitt', 'C', 412, 98, 19, 1, 11, 38, 104, 43, 47, 2, 45, 50, 52, 31, 30],
  ['Eli Navarro', 'SS', 466, 115, 20, 5, 6, 35, 92, 59, 41, 26, 62, 54, 28, 85, 71],
];
writeFileSync('build-48/cards.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>The Count: player cards (mock)</title>
${style}
<style>
  .park { background: url(data:image/jpeg;base64,${park}) center / cover; }
  /* The strip: who is up, the runs, who is throwing. Either side opens his card. */
  .strip { display: grid; grid-template-columns: 1fr auto 1fr; margin-top: 8px; border: 1px solid var(--trim); border-radius: 7px; background: var(--enamel); box-shadow: var(--panel-line); overflow: hidden; }
  .strip button { min-width: 0; min-height: 54px; padding: 6px 10px; border: 0; background: none; color: #c9d8cf; text-align: left; cursor: pointer; }
  .strip button:last-child { text-align: right; }
  .strip b { display: block; overflow: hidden; color: var(--ink); font-size: .86rem; text-overflow: ellipsis; white-space: nowrap; }
  .strip small { display: block; color: #ffd694; font-size: .74rem; font-weight: 700; white-space: nowrap; }
  .strip .micro { color: var(--muted); font-size: .55rem; }
  .strip .runs { align-self: center; padding: 2px 13px; border-inline: 1px solid #c99a5866; text-align: center; font-size: .62rem; color: #c9d8cf; }
  .strip .runs strong { display: block; color: #ffd694; font-size: 1.2rem; line-height: 1.1; }
  .sheet { position: fixed; inset: 0; z-index: 9; display: grid; place-items: center; padding: max(10px, env(safe-area-inset-top)) 10px max(10px, env(safe-area-inset-bottom)); background: #050d14d9; }
  .pcard { display: flex; flex-direction: column; gap: 9px; width: min(100%, 440px); max-height: 100%; overflow: auto; padding: 12px; border: 1px solid var(--trim); border-radius: 10px; background: linear-gradient(#1a2d38, #0e1c26); box-shadow: var(--panel-line), 0 14px 40px #000a; animation: card-in .22s ease-out; }
  @keyframes card-in { from { opacity: 0; transform: translateY(14px) scale(.98); } }
  @media (prefers-reduced-motion: reduce) { .pcard { animation: none; } }
  .who { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 11px; }
  .who .num { display: grid; place-items: center; width: 50px; height: 50px; border: 1px solid var(--trim); border-radius: 7px; background: var(--enamel); box-shadow: var(--panel-line); color: #ffd694; font-size: 1.5rem; font-weight: 800; }
  .who h2 { margin: 0; font-size: 1.22rem; line-height: 1.15; }
  .who p { color: var(--muted); font-size: .8rem; }
  .close { width: 44px; height: 44px; border: 0; background: none; color: var(--muted); font-size: 1.5rem; cursor: pointer; }
  .line { display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid var(--trim); border-radius: 7px; background: var(--enamel); box-shadow: var(--panel-line); text-align: center; font-size: .66rem; color: #c9d8cf; padding: 6px 0; }
  .line div + div { border-left: 1px solid #c99a5866; }
  .line strong { display: block; color: #ffd694; font-size: 1.28rem; line-height: 1.1; }
  .more { display: grid; grid-template-columns: repeat(var(--n, 7), 1fr); text-align: center; font-size: .64rem; color: var(--muted); }
  .more strong { display: block; color: var(--ink); font-size: .95rem; }
  .today { display: flex; justify-content: space-between; padding: 7px 10px; border-radius: 6px; background: #0b1721; font-size: .82rem; }
  .today span { color: var(--muted); }
  .pcard h3 { margin: 2px 0 0; color: var(--amber); font-size: .66rem; font-weight: 760; letter-spacing: .12em; text-transform: uppercase; }
  .rate { display: grid; grid-template-columns: 104px 1fr 30px; align-items: center; gap: 10px; min-height: 27px; font-size: .84rem; }
  .rate.set { min-height: 36px; }
  .rate i { display: block; height: 7px; border-radius: 4px; background: linear-gradient(90deg, #c99a58 var(--v), #0b1721 0); }
  .rate output, .rate strong { color: var(--ink); font-weight: 750; text-align: right; }
  .rate.set output { color: var(--mint); }
  .order { display: grid; grid-template-columns: repeat(9, 1fr); gap: 4px; }
  .order button, .tabs button { min-height: 44px; padding: 0; border: 1px solid #c99a5855; border-radius: 6px; background: #10202b; color: #c9d8cf; font-size: .72rem; font-weight: 700; line-height: 1.15; cursor: pointer; }
  .order small { display: block; color: var(--muted); font-size: .58rem; }
  :is(.order, .tabs) [aria-pressed=true] { border-color: var(--amber); background: var(--enamel); color: #ffd694; }
  .tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
  .notes { margin: 0; padding-left: 17px; font-size: .84rem; line-height: 1.5; }
  .notes li::marker { color: var(--amber); }
  .arsenal svg { max-width: 98px; height: 74px; }
</style></head><body data-game="live">
${logo}
<main>
${header}
${board}
  <section class="park"></section>
  <section class="feedback"><div><p class="result">Home run to center field</p><p class="guide digits">Mock: tap either name below to open his card</p></div></section>
  <button class="action"><span>Next at-bat</span></button>
  <section class="strip digits">
    <button data-open="bat"><span class="micro">Batting 3rd</span><b>Dante Rivers</b><small>.280 · 47 HR · 118 RBI</small></button>
    <div class="runs"><strong>10</strong>Runs</div>
    <button data-open="pit"><span class="micro">Power righty</span><b>Wade Holloway</b><small>3.21 ERA · 97 mph</small></button>
  </section>
</main>
<div class="sheet digits" id="sheet" hidden><div class="pcard" id="card" role="dialog" aria-modal="true"></div></div>
<script>
const LINEUP = ${JSON.stringify(LINEUP)}, BOOK = ${JSON.stringify(book)}, ORD = ['1st','2nd','3rd','4th','5th','6th','7th','8th','9th'], NUM = [7, 12, 34, 21, 5, 18, 44, 27, 2];
const sheet = document.getElementById('sheet'), card = document.getElementById('card'), avg = x => x.toFixed(3).replace(/^0/, ''), cells = rows => rows.map(([v, l]) => '<div><strong>' + v + '</strong>' + l + '</div>').join('');
const head = (n, name, sub) => '<div class="who"><span class="num">' + n + '</span><div><h2>' + name + '</h2><p>' + sub + '</p></div><button class="close" aria-label="Close">×</button></div>';
function bat(i) {
  const [name, pos, ab, h, d2, d3, hr, bb, so, r, rbi, sb, con, tim, pow, spd, agg] = LINEUP[i], slg = (h + d2 + 2 * d3 + 3 * hr) / ab, obp = (h + bb) / (ab + bb);
  const set = (l, v) => '<label class="rate set">' + l + '<input type="range" min="0" max="99" value="' + v + '"><output>' + v + '</output></label>', bar = (l, v) => '<div class="rate">' + l + '<i style="--v:' + v + '%"></i><strong>' + v + '</strong></div>';
  card.innerHTML = head(NUM[i], name, pos + ' · Bats right · Batting ' + ORD[i]) + '<div class="line">' + cells([[avg(h / ab), 'AVG'], [avg(obp), 'OBP'], [avg(slg), 'SLG'], [avg(obp + slg), 'OPS']]) + '</div><div class="more">' +
    cells([[hr, 'HR'], [rbi, 'RBI'], [r, 'R'], [h, 'H'], [bb, 'BB'], [so, 'SO'], [sb, 'SB']]) + '</div>' + (i === 2 ? '<div class="today"><span>Today</span><b>2 for 4 · HR · 2 RBI</b></div>' : '<div class="today"><span>Today</span><b>1 for 3</b></div>') +
    '<h3>Ratings</h3><div>' + set('Contact', con) + set('Timing', tim) + bar('Power', pow) + bar('Speed', spd) + bar('Aggressive', agg) + '</div><h3>Lineup</h3><div class="order">' +
    LINEUP.map((p, n) => '<button data-n="' + n + '" aria-pressed="' + (n === i) + '" aria-label="' + p[0] + '">' + (n + 1) + '<small>' + p[1] + '</small></button>').join('') + '</div>';
}
function pit(tab) {
  const b = BOOK[tab];
  card.innerHTML = head(48, 'Wade Holloway', 'Throws right · Power pitcher') + '<div class="line">' + cells([['3.21', 'ERA'], ['1.14', 'WHIP'], ['.221', 'Opp AVG'], ['97', 'Top mph']]) + '</div><div class="more" style="--n:5">' +
    cells([['171', 'IP'], ['205', 'SO'], ['55', 'BB'], ['10.8', 'SO/9'], ['2.9', 'BB/9']]) + '</div><div class="today"><span>Against your lineup today</span><b>11 for 21 · 5 HR</b></div><h3>Scouting report</h3><div class="tabs">' +
    Object.keys(BOOK).map(k => '<button data-tab="' + k.replace("'", '&#39;') + '" aria-pressed="' + (k === tab) + '">' + k + '</button>').join('') + '</div><div class="arsenal">' + b.kinds.map(k =>
    '<div><b style="color:' + k.color + '">' + k.name + '</b><svg viewBox="-1.7 -1.6 3.4 3.2"><rect x="-1" y="-1" width="2" height="2" fill="none" stroke="#f5f5eb" stroke-width=".05"/>' + k.dots.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r=".11" fill="' + k.color + '" opacity=".55"/>').join('') + '</svg><strong>' + k.share + '%</strong></div>').join('') +
    '</div><div class="today"><span>' + tab + ': in the strike zone</span><b>' + b.strikes + '%</b></div><ul class="notes"><li>His fastball misses high two times out of three</li><li>His curveball stays low four times out of five</li><li>At 0–2 only one pitch in three is a strike</li></ul>';
}
const open = f => { f(); sheet.hidden = false; card.scrollTop = 0; history.pushState({ card: 1 }, ''); };
document.querySelector('[data-open=bat]').onclick = () => open(() => bat(2)); document.querySelector('[data-open=pit]').onclick = () => open(() => pit('First pitch'));
sheet.onclick = e => { const t = e.target.closest('button'); if (e.target === sheet || t?.className === 'close') history.back(); else if (t?.dataset.n) bat(+t.dataset.n); else if (t?.dataset.tab) pit(t.dataset.tab); };
card.oninput = e => { e.target.nextElementSibling.value = e.target.value; };
addEventListener('popstate', () => { sheet.hidden = true; });
</script></body></html>`);
console.log(Object.entries(book).map(([k, b]) => k + ' strikes ' + b.strikes + '% ' + b.kinds.map(x => x.name + ' ' + x.share).join(', ')).join('\n'));

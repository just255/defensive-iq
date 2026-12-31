const $ = id => document.getElementById(id);
const canvas = $('field');
const query = new URLSearchParams(location.search);
$('level').value = Object.hasOwn(LEVELS, query.get('level')) ? query.get('level') : START_LEVEL;
// How far off a swing aimed at the ball is a complete miss, ms, for trying a looser or tighter arc from the address
// (?miss=40, bb-1612); without it, TL.HitOval.ARC_MISS stands.
const DEFAULT_ARC_MISS = TL.HitOval.ARC_MISS;
const MISS_MS = { min: 25, max: 80 };
if (query.has('miss')) {
  const ms = Number(query.get('miss'));
  if (ms >= MISS_MS.min && ms <= MISS_MS.max) TL.HitOval.ARC_MISS = ms / 1000;
  else console.warn(`?miss=${query.get('miss')} is not a number from ${MISS_MS.min} to ${MISS_MS.max}; using the page's own`);
}
// The mode being played: "live" is Swing Away, "derby" Home Run Derby, "slow" Work the Count. The menu
// picks it, or the address (?mode=).
const MODES = ['live', 'derby', 'slow'];
let mode;
function setMode(name) {
  mode = name;
  document.body.dataset.game = name;
}
setMode(MODES.find(name => name === (history.state?.mode ?? query.get('mode'))) ?? 'live');
let L = LEVELS[$('level').value], preset = query.get('cam') === 'B' ? 'B' : 'A';

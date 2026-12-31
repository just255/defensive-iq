// Only Work the Count's Practice draws a pitcher and remembers him for next time.
const LAST_PITCHER_KEY='count-last-pitcher';
function newGame() {
  if(mode==='derby') {
    putOnMound(DERBY_ARM);
    return derbyMode.start();
  }
  if(fullGame.on) return putOnMound(Staff.arm(fullGame.pitcher()));
  if(game.counted) return putOnMound(Staff.arm(SwingDaily.pitcher()));
  for(const stat of Object.keys(game.tally)) game.tally[stat]=0;
  Object.assign(order,{up:0,done:false});
  if(mode==='live') return putOnMound(PRACTICE_ARM);
  const pool=SwingPlan.practice(SwingDaily.today());
  const asked=pool.find(man=>man.id===query.get('pitcher'));
  const man=asked ?? Staff.next(deviceStore.getItem(LAST_PITCHER_KEY),query.has('seed') ? seededRandom(seed+'|pitcher')() : Math.random(),pool);
  try { deviceStore.setItem(LAST_PITCHER_KEY,man.id); } catch (error) { console.warn(`The last pitcher was not saved (${error.message})`); }
  putOnMound(Staff.arm(man));
}

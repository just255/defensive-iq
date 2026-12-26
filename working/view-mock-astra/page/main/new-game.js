// A new game: a pitcher other than the last one (or the address's, ?pitcher=), nothing on the board, the top of the order.
const LAST_PITCHER_KEY='count-last-pitcher';
function newGame() {
  if(mode==='derby') {
    putOnMound(DERBY_ARM);
    return derbyMode.start();
  }
  // The full game's pitcher is the day's, and not the one Exhibition and Practice remember.
  if(fullGame.on) return putOnMound(Staff.arm(fullGame.pitcher()));
  const asked=Staff.PITCHERS.find(man=>man.id===query.get('pitcher'));
  const man=asked ?? Staff.next(deviceStore.getItem(LAST_PITCHER_KEY),query.has('seed') ? seededRandom(seed+'|pitcher')() : Math.random());
  try { deviceStore.setItem(LAST_PITCHER_KEY,man.id); } catch (error) { console.warn(`The last pitcher was not saved (${error.message})`); }
  putOnMound(Staff.arm(man));
  for(const stat of Object.keys(game.tally)) game.tally[stat]=0;
  Object.assign(order,{up:0,done:false});
}

// Adds `shoot.mjs fuzz`: Work the Count played at random against each pitcher until something throws.
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('shoot.mjs', 'utf8');
const once = (a, b) => { if (s.split(a).length !== 2) throw Error('not once: ' + a); s = s.replace(a, () => b); };
once(`async function slowSpec(testPage) {`, `// Work the Count played at random, pitch after pitch, against one of the five: every error, with what led to it.
function slowFuzz(id,seedNumber,pitches) {
  const {game}=proof, bad=[], seen={}; let x=seedNumber, now, last='';
  const u=()=>(x=(x*48271)%2147483647)/2147483647, any=list=>list[Math.floor(u()*list.length)];
  const note=(where,e)=>bad.push({where,count:game.balls+'-'+game.strikes,outs:game.outs,phase:game.phase,last,said:String(e?.stack??e).slice(0,700)});
  addEventListener('error',e=>note('page',e.error??e.message));
  proof.renderer.render=()=>proof.camera.updateMatrixWorld();
  proof.putOnMound(proof.Staff.arm(proof.Staff.PITCHERS.find(man=>man.id===id))); proof.nextAtBat(true);
  const run=done=>{ for(let i=0;i<4000;i++) { if(done()) return true; kit.step(now+=33); } return false; };
  for(let n=0;n<pitches && !bad.length;n++) {
    try {
      if(!deck.querySelector('[data-do=step]')) { note('no step button',deck.innerText.slice(0,200)); break; }
      deck.querySelector('[data-do=step]').click(); kit.stop();
      if(!deck.querySelector('.picks')) continue;
      now=game.pitch.windupAt;
      const at=game.balls+'-'+game.strikes; seen[at]=(seen[at]??0)+1;
      if(!run(()=>deck.querySelector('[data-do=swing]')?.disabled===false)) { note('never slowed',''); break; }
      last='';
      for(const group of ['type','timing','swing']) if(u()<.7) { const b=any([...deck.querySelectorAll('[data-pick='+group+']')]); last+=b.dataset.value+' '; b.click(); }
      for(let i=Math.floor(u()*9)-4, key=i<0?'ArrowDown':'ArrowUp';i;i-=Math.sign(i)) deck.querySelector('.big-ball').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
      const act=game.balls<2&&game.strikes<2?.35:.6, swing=u()<act; last+=swing?'swing':'take';
      deck.querySelector(swing?'[data-do=swing]':'[data-do=take]').click();
      if(!run(()=>game.phase==='review')) { note('never ended',''); break; }
      last+=' | '+game.result.text;
      run(()=>game.frame===0);
    } catch(e) { note('play',e); }
  }
  return {bad,seen};
}
async function fuzzSpec(testPage) {
  let failed=0;
  for(const id of ['brannigan','mercer','dufresne','holloway','serrano']) for(const level of ['mlb','youth']) {
    await go(testPage+'?mode=slow&level='+level+'&seed=fuzz-'+id+level);
    const r=await evaluate('('+slowFuzz.toString()+')('+JSON.stringify(id)+','+(level==='mlb'?7:1234)+',160)');
    console.log('FUZZ '+id+' '+level+' '+JSON.stringify(r.seen)+(r.bad.length?' BAD '+JSON.stringify(r.bad[0],null,1):' clean')); failed+=r.bad.length;
  }
  if(failed) throw Error('fuzz: '+failed+' errors');
}
async function slowSpec(testPage) {`);
once(`  if(spec==='slow') { await slowSpec(testPage); return; }`, `  if(spec==='slow') { await slowSpec(testPage); return; }
  if(spec==='fuzz') { await fuzzSpec(testPage); return; }`);
writeFileSync('shoot.mjs', s);

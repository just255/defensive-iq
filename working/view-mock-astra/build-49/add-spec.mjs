// Adds the `cards` spec to shoot.mjs: the lineup bats in turn, the numbers are kept, and the cards open, flip, close and fit.
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('shoot.mjs', 'utf8');
const put = (a, b) => { if (s.split(a).length !== 2) throw Error('not once: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
put('// The card photos: [name', `async function cardsSpec(testPage) {
  const row=(name,ok,seen)=>{ if(!ok) throw Error('CARDS FAIL '+name+': '+JSON.stringify(seen)); console.log('CARDS PASS '+name); };
  const tap=async selector=>{ await evaluate('document.querySelector('+JSON.stringify(selector)+').click()'); await sleep(60); };
  const state=()=>evaluate('({open:proof.playerCards.open,menu:document.body.hasAttribute("data-menu"),back:!!document.querySelector("#cards .back"),up:proof.order.up,name:document.querySelector("#batter-card b").textContent,line:document.querySelector("#batter-card small").textContent,runs:runs.textContent,contact:proof.BATTER.contact,outs:proof.game.outs,phase:proof.game.phase,stats:proof.savedStats.line("bell")})');
  // A finished at-bat without the animation: the last pitch is taken, or put in play as the given play.
  const finish=play=>evaluate('(()=>{const {game}=proof;cancelAnimationFrame(game.frame);proof.startPitch();cancelAnimationFrame(game.frame);proof.throwPitch(game.pitch,proof.delivery.inHand(proof.RELEASE));const play='+JSON.stringify(play)+';'+
    'if(play){game.play={sample:()=>({ball:new proof.TL.Vec3(0,0,-60)}),t_ball:1,...play};game.swing={timingMs:0,aimIn:0,point:game.pitch.crossing,contact:{kind:"in_play",contact:true,exit_mph:100,launch_deg:25}};}else{game.balls=3;game.pitch.inZone=false;}proof.finishPitch();cancelAnimationFrame(game.frame);return game.result.text})()');
  await changeSize(...PHONE);
  await go(testPage+'?level=mlb&mode=live');
  await evaluate('localStorage.removeItem("count-lineup");proof.order.pinned=null;proof.seatBatter();proof.nextAtBat(true)');
  let now=await state();
  row('the leadoff man is up with his own ratings',now.name==='Marcus Bell'&&now.contact===68&&now.line==='.000 · 0 HR · 0 RBI',now);
  await finish(null);
  await evaluate('document.getElementById("action").click()');
  now=await state();
  row('a walk goes in his line and the next man bats',now.up===1&&now.name==='Theo Lindgren'&&now.contact===84&&now.stats.bb===1&&now.stats.ab===0,now);
  row('he is on first as himself',await evaluate('proof.game.bases.join()')==='0,-1,-1',await evaluate('proof.game.bases.join()'));
  const homer=await finish({ruling:'home_run',scoring:'home_run',hit:true,bases:4,runs:2,scored:[0,1],outs:0,out_how:'',bases_after:[-1,-1,-1]});
  now=await state();
  row('a two-run homer: the score, his line, and a run for the man on base',now.runs==='2'&&now.line==='1.000 · 1 HR · 2 RBI'&&now.stats.r===1,[homer,now]);
  await tap('#batter-card');
  now=await state();
  row('his card opens on the photo',now.open&&!now.back,now);
  await tap('#cards .shot'); now=await state();
  row('a tap turns it over',now.back,now);
  await evaluate('(()=>{const s=document.querySelector("#cards [data-rating=contact]");s.value=20;s.dispatchEvent(new Event("input",{bubbles:true}));s.click()})()');
  now=await state();
  row('his contact slider sets the man at the plate and does not turn the card',now.contact===20&&now.back,now);
  await tap('#cards [data-n="0"]'); await tap('#cards [data-do=reset]'); now=await state();
  row('one tap on reset only asks',now.stats.bb===1,now.stats);
  await tap('#cards [data-do=reset]'); now=await state();
  row('the second clears him and nobody else',now.stats.bb===0&&await evaluate('proof.savedStats.line("lindgren").hr')===1,now.stats);
  await evaluate('history.back()'); await sleep(250); now=await state();
  row('Back closes the card and the game goes on',!now.open&&!now.menu&&now.phase==='review'&&now.runs==='2',now);
  await tap('#pitcher-card'); await tap('#cards .shot');
  await tap('#cards [data-tab="Full count"]'); now=await state();
  row('the pitcher\\'s tabs change the report and keep the side',now.open&&now.back&&await evaluate('document.querySelector("#cards [data-tab=\\\\"Full count\\\\"]").getAttribute("aria-pressed")')==='true',now);
  await tap('#cards [data-do=close]'); await sleep(250); now=await state();
  row('his close button does the same',!now.open&&!now.menu,now);
  await evaluate('proof.startPitch()');
  row('the cards stay shut during a pitch',await evaluate('document.getElementById("batter-card").disabled'),'');
  await evaluate('proof.nextAtBat(true)');
  for(const [w,h] of [[412,807],[412,694],[360,640]]) {
    await changeSize(w,h,2,true);
    await go(testPage+'?level=mlb&mode=live');
    await sleep(250);
    await shot('cards-'+w+'x'+h+'-game');
    const cut=await evaluate('[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight+1,[...document.querySelectorAll(".strip b,.strip small")].some(e=>e.scrollWidth>e.clientWidth+1),Math.round(park.getBoundingClientRect().height)]');
    row(w+'x'+h+' the game fits, field '+cut[3]+' px high',!cut.slice(0,3).some(Boolean),cut);
    for(const who of ['batter','pitcher']) {
      await tap('#'+who+'-card'); await sleep(250); await shot('cards-'+w+'x'+h+'-'+who+'-front');
      await tap('#cards .shot'); await sleep(650); await shot('cards-'+w+'x'+h+'-'+who+'-back');
      const fit=await evaluate('(()=>{const r=document.querySelector("#cards .rear"),d=document.getElementById("cards");return [r.scrollHeight-r.clientHeight,r.scrollWidth-r.clientWidth,d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth]})()');
      row(w+'x'+h+' the '+who+'\\'s card fits',fit.every(n=>n<=1),fit);
      await tap('#cards [data-do=close]'); await sleep(250);
    }
  }
}
// The card photos: [name`);
put("  if(spec==='slow') { await slowSpec(testPage); return; }", "  if(spec==='slow') { await slowSpec(testPage); return; }\n  if(spec==='cards') { await cardsSpec(testPage); return; }");
put("'physics','follow','wall','oval','forgive','slow'].includes", "'physics','follow','wall','oval','forgive','slow','cards'].includes");
put("'look-test','batter','slow','test'];", "'look-test','batter','slow','cards','test'];");
writeFileSync('shoot.mjs', s);

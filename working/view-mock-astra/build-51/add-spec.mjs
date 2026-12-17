// v51, once: the `derby` browser spec. node build-51/add-spec.mjs
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('shoot.mjs', 'utf8');
function swap(old, now) { const n = s.split(old).length - 1; if (n !== 1) throw Error(n + ' matches: ' + old.slice(0, 80)); s = s.replace(old, () => now); }
swap("  if(spec==='cards') { await cardsSpec(testPage); return; }\n", "  if(spec==='cards') { await cardsSpec(testPage); return; }\n  if(spec==='derby') { await derbySpec(page,testPage); return; }\n");
swap("'look-test','batter','slow','cards','test'];", "'look-test','batter','slow','cards','derby','test'];");
swap("'oval','forgive','slow','cards'].includes(spec)", "'oval','forgive','slow','cards','derby'].includes(spec)");
swap("window.proof={Staff,", "window.proof={derbyMode,Staff,");
swap('// The card photos: [name, who,', `// One derby pitch on the kit's clock: tapped \`dx\`, \`dy\` in off where it crosses and \`ms\` off its arrival, or let go by.
// Returns the round after it.
function derbyPitch(tap,stopAt=null) {
  const {game,RELEASE,screen,derbyMode}=proof;
  proof.startPitch(); kit.stop();
  const p=game.pitch;
  kit.step(p.windupAt+1000*RELEASE+.01);
  if(tap) {
    const aim=p.crossing.clone(); aim.x+=tap.dx*.0254; aim.y+=tap.dy*.0254;
    const pos=screen(aim), box=field.getBoundingClientRect();
    const e=new PointerEvent('pointerdown',{isPrimary:true,pointerType:'touch',button:0,clientX:box.left+pos.x,clientY:box.top+pos.y,cancelable:true});
    Object.defineProperty(e,'timeStamp',{value:p.releaseAt+p.stretch*(p.flightMs+tap.ms-proof.CONTACT_POSE_MS)});
    field.dispatchEvent(e);
  }
  const play=game.play, end=play ? kit.playStamp(p,play.t_contact,play.t_end-play.t_contact) : p.releaseAt+p.stretch*(p.flightMs+200);
  if(stopAt!==null) { for(let f=0;f<=stopAt;f+=.05) kit.step(play ? kit.playStamp(p,play.t_contact,(play.t_end-play.t_contact)*f) : p.releaseAt+p.stretch*p.flightMs*f); return null; }
  kit.step(end+1);
  derbyMode.cancel();
  const {round}=derbyMode;
  return {outs:round.outs,feet:round.feet,homers:round.homers,streak:round.streak,text:result.textContent,mph:p.speed,exit:game.swing?.contact.exit_mph??null,
    homer:play?.scoring==='home_run',phase:game.phase,shown:play ? play.t_end-play.t_contact : 0};
}
async function derbySpec(page,testPage) {
  const row=(name,ok,seen)=>{ if(!ok) throw Error('DERBY FAIL '+name+': '+JSON.stringify(seen)); console.log('DERBY PASS '+name+(seen===undefined?'':' '+JSON.stringify(seen))); };
  const at=()=>evaluate('({menu:document.body.hasAttribute("data-menu"),main:!document.getElementById("main-modes").hidden,swing:!document.getElementById("swing-modes").hidden,game:document.body.dataset.game})');
  const click=async selector=>{ await evaluate('document.querySelector('+JSON.stringify(selector)+').click()'); await sleep(120); };
  const pitch=(tap,stop)=>evaluate('('+derbyPitch+')('+JSON.stringify(tap)+','+JSON.stringify(stop??null)+')');
  // The menu's two levels, and the way back through both.
  await changeSize(...PHONE);
  await go(page);
  let a=await at();
  row('the menu opens on its two groups',a.menu&&a.main&&!a.swing,a);
  await click('[data-group=swing]'); a=await at(); await shot('derby-menu');
  row('Swing Away opens its own pair',a.menu&&!a.main&&a.swing,a);
  await evaluate('history.back()'); await sleep(200); a=await at();
  row('Back closes the pair',a.menu&&a.main&&!a.swing,a);
  await click('[data-group=swing]'); await click('#swing-modes [data-mode=derby]'); a=await at();
  row('its sign starts the derby',!a.menu&&a.game==='derby',a);
  await evaluate('history.back()'); await sleep(200); a=await at();
  row('Back from the derby is the pair again',a.menu&&a.swing,a);
  await click('#swing-modes [data-mode=live]'); a=await at();
  row('Exhibition starts the game',!a.menu&&a.game==='live',a);
  await click('#to-menu'); await sleep(200); a=await at();
  row('so does the logo',a.menu&&a.swing,a);
  await click('[data-back]'); await sleep(200); a=await at();
  row('the menu\\'s own Back closes the pair',a.menu&&a.main,a);
  // The round's rules on real pitches.
  const open=async(q='')=>{ await go(testPage+'?level=mlb&mode=derby&seed=shots'+q); await evaluate('localStorage.removeItem("count-derby");proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)'); };
  await open();
  const take=await pitch(null);
  row('a pitch let go costs nothing',take.outs===0&&take.phase==='review',take);
  const miss=await pitch({dx:0,dy:14,ms:0});
  row('a miss is an out',miss.outs===1&&miss.feet===0,miss);
  const good=[];
  for(let i=0;i<8;i++) good.push(await pitch({dx:0,dy:-.6,ms:0}));
  const gone=good.find(g=>g.homer);
  row('a homer scores its feet',!!gone&&/^Gone! \\d{3} feet/.test(gone.text),good.map(g=>[g.text,Math.round(g.exit)]));
  row('he throws it softly',take.mph>60&&take.mph<75,take.mph);
  // How often a man who taps this well goes deep, and how long his streaks run.
  for(const [name,sd,ms] of [['perfect',0,0],['sharp',.8,8],['good',1.6,16],['loose',2.6,26]]) {
    await open();
    const out=await evaluate('(()=>{let x=9;const u=()=>(x=(x*16807)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());const one='+derbyPitch+';let n=0,hr=0,run=0;const runs=[];while(n<150){if(proof.derbyMode.over){proof.newGame();proof.nextAtBat(true);}const r=one({dx:g()*'+sd+',dy:g()*'+sd+'-.6,ms:g()*'+ms+'});n++;if(r.homer){hr++;run++;}else{if(run)runs.push(run);run=0;}}if(run)runs.push(run);return {share:hr/n,longest:Math.max(0,...runs),tens:runs.filter(r=>r>=10).length}})()');
    console.log('DERBY SEEN '+name+' taps (sd '+sd+' in, '+ms+' ms): '+Math.round(100*out.share)+'% homers, longest streak '+out.longest+', streaks of 10: '+out.tens+' in 150 swings');
  }
  // The fire, the final, and every size.
  for(const [w,h] of [[412,807],[412,694],[360,640]]) {
    await changeSize(w,h,2,true);
    await open('&streak=10');
    await shot('derby-'+w+'x'+h+'-ready');
    const fits=()=>evaluate('[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight+1,[...document.querySelectorAll("#derby-board *,.strip *,#derby-end *")].some(e=>e.scrollWidth>Math.ceil(e.getBoundingClientRect().width)+1)]');
    let cut=await fits(); row(w+'x'+h+' it fits',!cut.some(Boolean),cut);
    row(w+'x'+h+' the board burns',await evaluate('document.getElementById("derby-board").classList.contains("hot")'));
    await pitch(null,.8); await shot('derby-'+w+'x'+h+'-fire');
    await pitch({dx:0,dy:-.6,ms:0},.5); await shot('derby-'+w+'x'+h+'-flight');
    for(let i=0;i<10;i++) await pitch({dx:0,dy:14,ms:0});
    cut=await fits(); row(w+'x'+h+' the final shows and fits',!cut.some(Boolean)&&!await evaluate('document.getElementById("derby-end").hidden'),cut);
    await shot('derby-'+w+'x'+h+'-final');
    await evaluate('action.click()');
    row(w+'x'+h+' Swing again starts over',await evaluate('proof.derbyMode.round.outs===0&&document.getElementById("derby-end").hidden'));
  }
}
// The card photos: [name, who,`);
writeFileSync('shoot.mjs', s); console.log('spec added');

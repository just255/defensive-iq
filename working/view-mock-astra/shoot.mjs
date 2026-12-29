// node shoot.mjs [home physics strategy A-13u B-13u A-mlb B-mlb A-youth camera delivery-sheet glove-closeup swing
//   swing-rig check owner sweep hit follow wall forgive look look-test batter full-game test]
// Node 22+ and Chrome. CHROME can point to a Chrome Headless Shell executable.
// Only the new, private headless process is controlled here.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { createServer } from 'node:http';
import * as CASES from './strategy-cases.mjs';
import { tally } from './input-tally.mjs';
import { BACKSTOP_SHEET_FT } from './backstop-sheet.mjs';
import { testTapTiming } from './tap-timing-proof.mjs';
import { COLLISION, MIDDLE_LEAN, curvePoints, forgiveSpec, overlayPaint } from './forgive-proof.mjs';
import { gameSpec } from './game-spec.mjs';
import { hittingSpec } from './hitting-spec.mjs';
import { aimSpec } from './aim-spec.mjs';
import { pageCaller } from './page-call.mjs';
import { pageModules } from './build-page.mjs';
import { DERBY_HOMER_TAP, RING_COLORS, SWEET_SHARE, derbyRows, pastSweet } from './derby-rows.mjs';
import { GOOD, derbyTaps, rivalsSpec } from './leaderboard/rivals.mjs';
import { leaderboardSpec } from './leaderboard/spec.mjs';
import { SEEN_KEY, newsSpec } from './news-spec.mjs';
import { setRingSize, underFinger } from './ring-finger.mjs';
import { chipWatch, graphicsProcessAt } from './drawing-chip.mjs';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
// Every output file goes through here, so its folder exists on a fresh checkout.
function writeOut(path,buf) {
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(path,buf);
}
// A value the kept v7 page (index-v7.html) defines and the page no longer has (SHEET-8): its `const NAME = ` literal,
// up to the first line that starts with `};` or `];`, evaluated.
function keptV7(name) {
  const m=readFileSync('index-v7.html','utf8').match(new RegExp('^const '+name+' = ([\\s\\S]*?^[}\\]]);','m'));
  if(!m) throw Error('index-v7.html has no const '+name);
  return Function('return '+m[1])();
}
// The page every spec loads: index.html, or a mutant copy for the checks' own tests.
const PAGE_FILE=process.env.PAGE||'index.html';
// The page /proof/ answers with: that one, but while a spec compares it with another copy.
let provedPage=PAGE_FILE;
// The version /site/version.json answers with, when a spec sets one.
let siteVersion;
// The address of a page that judges every swing at the player's real miss and Tin's own timing, half the slider
// (SHEET-17, bb-q1289): the specs whose fixed taps are chosen for what they do there.
const REAL_SCALES='&tap=1&slide=0.5';
// COUNT_DRAW=card draws on the graphics card; left out or cpu: in software. runs.sh sets it (which-chip.mjs). The flags stand below, read as text (contact-probe.mjs).
const chip = chipWatch({kind:process.env.COUNT_DRAW||'cpu',call,graphicsProcess:()=>graphicsProcessAt(debugHost)});
const dir = mkdtempSync(resolve('.headless-'));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  ...process.argv.slice(2).filter(s=>s.startsWith('--')),
  '--headless=new', ...(process.env?.COUNT_DRAW==='card' ? ['--use-angle=d3d11', '--enable-gpu']
    : ['--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']),
  '--remote-debugging-port=0', '--user-data-dir='+dir, '--disable-background-networking', '--disable-breakpad',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars','--disable-crash-reporter',
  '--disable-crashpad','--disable-features=Crashpad','--window-size=500,900', 'about:blank'
], {windowsHide:true,env:{...process.env,TEMP:dir,TMP:dir},stdio:['ignore','ignore','pipe']});
let log = '', seq = 0, errors = 0, ws, server, debugHost;
chrome.stderr.on('data', chunk => log+=chunk);
const waiting = new Map();
async function until(test, message) {
  for (let i=0; i<200; i++) {
    if (await test()) return;
    if (errors || chrome.exitCode!=null) break;
    await sleep(75);
  }
  throw Error(message+'\n'+log.slice(-1200));
}
function call(method, params={}) {
  return new Promise((accept,reject) => {
    const id = ++seq;
    waiting.set(id, {accept,reject});
    ws.send(JSON.stringify({id,method,params}));
  });
}
async function evaluate(expression) {
  const r = await call('Runtime.evaluate', {expression, awaitPromise:true,returnByValue:true});
  if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description);
  return r.result.value;
}
// The specs were written for the New hitting and for taps aimed by the finger, so an address that plays opens with each of the two unless it
// names that one itself (?contact=, ?aim=). One with no key but `v` opens the menu (menu.js) and stays as it is.
function withSpecChoices(url) {
  const {searchParams}=new URL(url);
  if([...searchParams.keys()].every(key=>key==='v')) return url;
  return url+(searchParams.has('contact') ? '' : '&contact=new')+(searchParams.has('aim') ? '' : '&aim=tap');
}
// `asOwner` leaves the address alone: the page as the owner gets it, with Standard hitting and Automatic aim unless his phone has saved others.
async function go(address,{asOwner=false}={}) {
  const url=asOwner ? address : withSpecChoices(address);
  await call('Page.navigate',{url});
  // The address the page was opened at: the page takes the sliders' scales out of its own.
  await until(()=>evaluate('performance.getEntriesByType("navigation")[0]?.name==='+JSON.stringify(url)+' && document.body?.dataset.loaded==="true"'), 'Scene did not load at '+url);
  // The proofs were written for one slugger, so he bats every time; the `cards` spec lets the nine bat.
  if(url.includes('/proof/')) await evaluate(KIT_INSTALL+';proof.order.pinned=proof.SLUGGER;proof.seatBatter();proof.putOnMound(proof.PRACTICE_ARM)');
}
// Page side: presses the first sign on the screen that fits, and says whether there was one.
function clickShown(selector) {
  const sign=[...document.querySelectorAll('.menu '+selector)].find(each=>each.getClientRects().length>0);
  sign?.click();
  return !!sign;
}
const clickSign=selector=>evaluate('('+clickShown.toString()+')('+JSON.stringify(selector)+')');
// Presses a sign of the open menu as a player finds it: one that is not on the screen stands in a group, which its own sign on
// the first screen opens. A menu with no groups shows every sign at once.
async function pressSign(sign) {
  const openGroup=()=>evaluate('document.querySelector(".menu .modes:not([hidden])")?.id');
  await until(()=>evaluate('!history.state?.mode'),'The step back to the menu did not end');
  if(await clickSign(sign)) return;
  for(let open=await openGroup();await clickSign('[data-back]');open=await openGroup())
    await until(async()=>await openGroup()!==open,'Back did not close '+open);
  const group=await evaluate('document.querySelector('+JSON.stringify('.menu '+sign)+')?.closest(".modes")?.id.replace(/-modes$/,"")');
  if(!group) throw Error('The menu has no sign '+sign);
  if(!await clickSign('[data-group='+group+']')) throw Error('No sign on the screen opens the group '+group);
  if(!await clickSign(sign)) throw Error('The sign '+sign+' is not on the screen after the sign of its group, '+group);
}
// Every sign on every published menu opens its game, from the files as the site serves them.
async function menuModes(baseUrl) {
  const at=()=>evaluate('({file:location.pathname.split("/").pop(),menu:document.body?.hasAttribute("data-menu"),loaded:document.body?.dataset.loaded==="true",game:document.body?.dataset.game})');
  for(const menu of ['index.html','menu-6.html','menu-7.html']) for(const [mode,lands] of [['live',menu],['slow','index.html']]) {
    // The same address twice is a refresh, which keeps a game going.
    await call('Page.navigate',{url:'about:blank'});
    await go(baseUrl+'/site/'+menu);
    if(!(await at()).menu) throw Error(menu+' did not open its menu');
    await pressSign('[data-mode='+mode+']');
    await until(async()=>{const a=await at();return a.file===lands && a.loaded && !a.menu && (lands!=='index.html' || a.game===mode);},menu+': the '+mode+' sign did not open '+lands);
    console.log('MODES PASS '+menu+' '+mode+' opens '+lands);
  }
  await go(baseUrl+'/site/index.html');
  for(const mode of ['slow','live','slow']) {
    await pressSign('[data-mode='+mode+']');
    const a=await at();
    if(a.menu || a.game!==mode) throw Error('The menu did not start '+mode);
    await evaluate('document.getElementById("to-menu").click()');
    if(!(await at()).menu) throw Error('The logo did not go back to the menu from '+mode);
  }
  // The phone's Back button goes from a game to the menu.
  for(const mode of ['slow','live']) {
    await pressSign('[data-mode='+mode+']');
    await evaluate('history.back()');
    await until(async()=>(await at()).menu,'Back did not open the menu from '+mode);
    console.log('MODES PASS Back from '+mode+' opens the menu');
  }
  // A strikeout in Work the Count stays out of Swing Away's tally.
  await go(baseUrl+'/proof/?mode=slow&level=mlb');
  const out=await evaluate('(()=>{const {game}=proof;deck.querySelector("[data-do=step]").click();kit.stop();game.strikes=2;game.pitch.inZone=true;proof.throwPitch(game.pitch,game.pitch.release??proof.delivery.inHand(proof.RELEASE));proof.finishPitch();const out=game.result.text;document.getElementById("to-menu").click();return out})()');
  await pressSign('[data-mode=live]');
  const tally=out+','+await evaluate('[proof.game.tally.strikeouts,proof.game.tally.atBats,new URLSearchParams(location.search).get("mode")].join()');
  if(tally!=='Strikeout looking,0,0,live') throw Error('Leaving Work the Count after a strikeout: '+tally);
  console.log('MODES PASS Work the Count keeps out of the tally, and the address follows the mode');
  console.log('MODES PASS the logo goes back to the menu, and either mode starts from there');
}
// Work the Count, played on a stepped clock. Returns [row, passed, what it saw]. `pastSweet` is that function of derby-rows.mjs.
function slowCase(level,pastSweet,sweetShare) {
  const {game,SLOW,L,PITCH_TYPES}=proof, rows=[], row=(name,ok,saw)=>rows.push([level+' '+name,!!ok,String(saw)]);
  const find=s=>deck.querySelector(s), seen=s=>document.querySelector(s).getClientRects().length>0;
  const clickOn=s=>find(s).click(), score=()=>deck.querySelectorAll('.score b')[2].textContent;
  // The frames are stepped, not looked at: without this each is drawn in software (NOTES-tests.md).
  proof.renderer.render=()=>proof.camera.updateMatrixWorld();
  let now;
  // Frames of 16 ms until `done`, at most `most` ms.
  const run=(done,most=60000)=>{ for(let ms=0;ms<most;ms+=16) { if(done()) return ms; kit.step(now+=16); } return -1; };
  const stepIn=()=>{ clickOn('[data-do=step]'); kit.stop(); now=game.pitch.windupAt; };
  const open=()=>find('[data-do=swing]')?.disabled===false, over=()=>game.phase==='review';
  const toSlow=()=>run(open);

  row('scouting shows his pitches and not the live panels',find('.arsenal') && !['.feedback','#action','.strip','.score'].some(seen) && seen('.scoreboard') && seen('.bases'),deck.innerText.slice(0,40));
  stepIn();
  run(()=>game.phase==='windup' && now-game.pitch.windupAt>300);
  clickOn('[data-pick=type]');
  const box=field.getBoundingClientRect(), target=proof.screen(new proof.THREE.Vector3(0,(proof.ZONE.top+proof.ZONE.bottom)/2,0));
  const press=type=>field.dispatchEvent(new PointerEvent(type,{isPrimary:true,button:0,buttons:1,pointerId:1,bubbles:true,clientX:box.left+target.x,clientY:box.top+target.y}));
  field.setPointerCapture=()=>{};
  press('pointerdown'); press('pointerup');
  row('Swing waits for the pitch to slow',!open() && game.phase==='windup',game.phase);
  run(()=>game.phase==='flight');
  const p=game.pitch, share=SLOW.seen[level], took=toSlow(), want=p.flightMs/L.speedShare*share-SLOW.easeMs;
  row('is seen at the level\'s speed',Math.abs(took-want)<40,took+' ms to the slowdown, want '+Math.round(want));
  run(()=>false,400);
  const slow=p.progress;
  row('slows at its share of the flight',Math.abs(slow-share)<.05,slow.toFixed(3)+' of the flight, set '+share);
  row('keeps a pick made in the windup',find('[data-pick=type]').getAttribute('aria-pressed')==='true' && !game.swing,find('[data-pick=type]').innerText);
  run(()=>false,2000);
  row('nearly stops',p.progress-slow<.02 && p.progress>slow,(p.progress-slow).toFixed(4)+' of the flight in 2 s');
  clickOn('[data-pick=swing][data-value=contact]');
  clickOn('[data-do=swing]');
  row('swings with the picks',game.swing && Math.abs(game.swing.point.x)<1e-9 && Math.abs(game.swing.point.y-(proof.ZONE.top+proof.ZONE.bottom)/2)<1e-9,JSON.stringify(game.swing?.point));
  run(over);
  row('scores the pitch',over() && /\/ 100/.test(find('.total strong').textContent) && score().endsWith('/30'),deck.innerText.replace(/\s+/g,' ').slice(0,150));
  const ended=run(()=>game.frame===0,8000);
  row('puts the batter back in his stance',ended>=0,ended+' ms after the result');

  // Back to a new pitch, whatever the last one did; thrown at `place` (the Count's x and y) when one is given.
  const again=place=>{
    clickOn('[data-do=step]'); stepIn();
    if(place) Object.assign(game.pitch,place,{inZone:proof.inCallZone(place)});
    toSlow();
  };
  again();
  clickOn('[data-do=take]'); run(over);
  row('takes',over() && !game.swing && /Took a/.test(deck.innerText),game.result.text);
  again();
  const waited=run(()=>!open());
  row('the time runs out: no pick is a take',Math.abs(waited-SLOW.limitMs[level])<40 && !game.swing,waited+' ms, set '+SLOW.limitMs[level]);
  run(over); again();
  clickOn('[data-pick=timing][data-value=early]');
  run(()=>!open());
  row('the time runs out: a pick is a swing',!!game.swing,game.swing?.timingMs);
  // The picks reach the swing: the named pitch's error, the timing meant, the swing's own bat and the spot on the ball.
  const swung=picks=>{
    run(over); again(picks.place);
    const kind=picks.right ? game.pitch.type.kind : PITCH_TYPES.find(t=>t!==game.pitch.type).kind;
    clickOn('[data-value='+kind+']'); clickOn('[data-value='+picks.timing+']'); clickOn('[data-value='+picks.swing+']');
    for(let i=0;i<(picks.up||0);i++) find('.big-ball').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));
    clickOn('[data-do=swing]');
    return game.swing;
  };
  // Half way to the plate's edge New still reaches the pitch from the middle, so the time he means counts as a miss does: .41 of it, typed here.
  const NEW_COUNTS=.41, meant=swung({right:true,timing:'early',swing:'normal',place:{x:.5,y:0}});
  const moved=meant.contact.geometry.plannedTime*1000-game.pitch.meetMs;
  row('the right pitch, early on purpose',meant.error===0 && Math.abs(meant.timingMs-SLOW.timingMs.early)<1e-6 &&
    Math.abs(moved-NEW_COUNTS*SLOW.timingMs.early)<1e-6,meant.timingMs+' ms, planned '+moved+' ms');
  const fooled=swung({right:false,timing:'middle',swing:'normal'});
  const planned=fooled.contact.geometry.plannedTime*1000-game.pitch.meetMs;
  const timingCounts=fooled.effectiveAim
    ? Math.sign(planned)===Math.sign(fooled.error) && Math.abs(planned)<Math.abs(fooled.error)
    : Math.abs(planned-fooled.error)<1e-6;
  row('the wrong pitch is mistimed',Math.abs(fooled.error)>10 && Math.abs(fooled.timingMs-fooled.error)<1e-6 &&
    timingCounts,fooled.error+' ms, planned '+planned+' ms');
  // At a pitch away from the middle, where he aims: within his reach and past the sweet spot, so that the share of the miss shows.
  const chop=swung({right:true,timing:'middle',swing:'power',up:4,place:{x:.45,y:0}}), {aim,targetMph}=chop.contact.geometry;
  const {TL}=proof, {HitOval,Swing}=TL, expectedLift=SLOW.ballReach*HitOval.of_hitter(HitOval.hitter_of(proof.BATTER)).ry;
  const {crossing}=game.pitch, {point}=chop;
  // Of his miss only the part past the sweet spot counts, by his contact rating's share and Power's.
  const inReach=!!chop.effectiveAim, past=pastSweet(TL,crossing,point,chop.reach,sweetShare);
  const forgivenShare=1-HitOval.aim_share(proof.BATTER)*Hold.SWINGS.power.share*past;
  const forgivenX=point.x+(crossing.x-point.x)*forgivenShare;
  const forgivenY=point.y+(crossing.y-point.y)*forgivenShare;
  const lift=aim.y-forgivenY;
  row('the top of the ball raises the geometric aim',inReach && past>0 && Math.abs(lift-expectedLift)<1e-6 &&
    Math.abs(aim.x-forgivenX)<1e-9,(inReach?'within':'OUT OF')+' reach, '+past.toFixed(3)+' of the miss past the sweet spot; '+
    lift+' m up, '+aim.x+' m to the side, want '+expectedLift+' and '+forgivenX);
  row('Power sets the geometric swing speed',targetMph===Swing.bat_speed_mph(Swing.POWER,proof.BATTER,0) &&
    targetMph>meant.contact.geometry.targetMph,targetMph+' mph');
  run(over); again();
  kit.step(now+=3600000);
  row('an hour in the background uses no time',open(),open());
  return rows;
}
// Work the Count played at random, pitch after pitch, against one of the five: every error, with what led to it.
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
async function slowSpec(testPage) {
  const failed=[];
  for(const level of ['youth','13u','hs','mlb']) {
    await go(testPage+'?mode=slow&level='+level+'&seed=slow-'+level);
    for(const [name,ok,saw] of await evaluate('('+slowCase+')('+JSON.stringify(level)+','+pastSweet+','+SWEET_SHARE+')')) {
      console.log('SLOW '+(ok?'PASS ':'FAIL ')+name+' | '+saw);
      if(!ok) failed.push(name);
    }
  }
  if(failed.length) throw Error('slow failed: '+failed.join('; '));
}
// Every page the tab opens from now on finds this build seen on its phone, so no splash lies over it; `false` stops that. The `news` spec alone
// sees the splash, and sets what has been seen itself.
let seenScript=null;
async function keepBuildSeen(on) {
  if(on===(seenScript!==null)) return;
  if(!on) { await call('Page.removeScriptToEvaluateOnNewDocument',{identifier:seenScript}); seenScript=null; return; }
  const {version}=JSON.parse(readFileSync('version.json','utf8'));
  const source=`if(location.protocol==='http:') localStorage.setItem('${SEEN_KEY}','${version}')`;
  seenScript=(await call('Page.addScriptToEvaluateOnNewDocument',{source})).identifier;
}
// On the main menu the Update button shows only when the site serves a newer version than the page, and opens that version.
async function updateButton(baseUrl) {
  const now=JSON.parse(readFileSync('version.json','utf8')).version;
  const shown=()=>evaluate('document.querySelector("#update").getClientRects().length>0');
  const name='index.html', url=baseUrl+'/site/'+name;
  siteVersion=now;
  await go(url);
  await until(()=>evaluate('performance.getEntriesByType("resource").some(e=>e.name.startsWith('+JSON.stringify(baseUrl+'/site/version.json')+') && e.responseEnd>0)'),name+' did not ask the site for its version');
  await sleep(300);
  if(await shown()) throw Error(name+': Update shows on the newest version');
  siteVersion=now+1;
  await go(url);
  await until(shown,name+': Update does not show when version '+siteVersion+' is out');
  await evaluate('document.querySelector("#update").click()');
  await until(()=>evaluate('location.pathname==="/site/'+name+'" && location.search==="?v='+siteVersion+'"'),name+': Update did not open version '+siteVersion);
  console.log('UPDATE PASS '+name);
  siteVersion=undefined;
}
// The page asks for each of its modules once, at the address with its own version, as the site serves it and from a folder's root.
async function moduleAddresses(baseUrl) {
  const WHEN_PICKED=['park/park.mjs','park/city.mjs'];
  const {version}=JSON.parse(readFileSync('version.json','utf8'));
  for(const root of ['/site/','/proof/']) {
    await go(baseUrl+root+(root==='/site/'?PAGE_FILE:''));
    const asked=await evaluate('performance.getEntriesByType("resource").map(e=>e.name)'), own=baseUrl+root;
    const seen=asked.filter(url=>/^(?:geom|park|player)\//.test(url.slice(own.length)) && url.startsWith(own)).sort();
    const wanted=pageModules('.').filter(file=>!WHEN_PICKED.includes(file)).map(file=>own+file+'?v='+version).sort();
    if(!wanted.length || JSON.stringify(seen)!==JSON.stringify(wanted)) throw Error('Modules at '+root+': '+JSON.stringify({seen,wanted}));
    console.log('MODULES PASS '+root+' '+seen.length+' at v'+version);
  }
}
// Chrome finds nothing that would stop a phone from installing the game.
async function installable(baseUrl) {
  await go(baseUrl+'/site/index.html');
  const {url,errors:bad}=await call('Page.getAppManifest');
  const {installabilityErrors:blocked}=await call('Page.getInstallabilityErrors');
  if(!url.endsWith('/site/app.webmanifest') || bad.length || blocked.length) throw Error('Install: '+JSON.stringify({url,bad,blocked}));
  console.log('INSTALL PASS');
}
async function changeSize(width,height,dpr=2) {
  await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:dpr});
  await call('Emulation.setTouchEmulationEnabled',{enabled:width<600});
}
// A panel that opens or closes gives the field a new height at once, and the page draws it at that height on its next frame. A tap aimed by
// `screen` in between lands inches off, so a check waits for this after such a change.
async function fieldDrawn() {
  await until(()=>evaluate('(()=>{const {box,drawn}=kit.fieldHeights();return Math.abs(box-drawn)<.05})()'),
    'The field was not drawn at its new height (kit.fieldHeights: box and drawn differ)');
}
async function enableSlowX4() {
  const enabled=await evaluate(`(()=>{
    document.getElementById('open-settings').click();
    const button=document.querySelector('#settings-sheet[open] #slow:enabled');
    if (!button || !button.getClientRects().length) return false;
    button.click();
    document.getElementById('settings-done').click();
    return button.getAttribute('aria-pressed')==='true';
  })()`);
  if (!enabled) throw Error('Slow x4 did not turn on in Settings');
  await until(()=>evaluate('!document.getElementById("settings-sheet").open'),'Slow x4 Settings stayed open');
}

// Page side: the width of a select's chosen name, and the room the select has for it, CSS px.
function choiceFits(select) {
  const style=getComputedStyle(select), measure=document.createElement('canvas').getContext('2d');
  measure.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
  return {text:measure.measureText(select.selectedOptions[0].textContent).width,
    room:select.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)};
}
// The page loaded again, as the phone's refresh does.
async function refresh() {
  const before=await evaluate('performance.timeOrigin');
  await call('Page.reload');
  await until(()=>evaluate(`performance.timeOrigin!==${before} && document.body?.dataset.loaded==='true'`),'The refresh did not finish');
}
async function settingsRows(testPage) {
  const open = () => evaluate('document.getElementById("settings-sheet").open');
  const click = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()');
  const gear = () => click('#open-settings');
  const closed = () => until(async () => !await open(), 'Settings stayed open');
  const row = (name, ok, seen) => {
    if (!ok) throw Error('SETTINGS FAIL ' + name + ' | ' + JSON.stringify(seen));
    console.log('SETTINGS PASS ' + name);
  };
  const size = value => evaluate(setRingSize(value));
  const paintedWidth = () => evaluate(`(()=>{
    const canvas=document.getElementById('overlay'),{width,height}=canvas;
    const {data}=canvas.getContext('2d').getImageData(0,0,width,height);
    let left=width,right=-1;
    for(let i=0;i<data.length;i+=4) if(data[i]>250 && data[i+1]>230 && data[i+2]>195 && data[i+3]>210) {
      const x=(i/4)%width;
      left=Math.min(left,x); right=Math.max(right,x);
    }
    return Math.max(0,right-left+1)*canvas.clientWidth/width;
  })()`);
  const value = () => evaluate('document.getElementById("power-ring-percent").textContent');
  // The header has the version, or Update, and then the gear. Level is a row of the open sheet, and no row in a full game.
  const layout = () => evaluate(`(()=>{
    const gear=document.getElementById('open-settings');
    const top=gear.closest('header,.menu-top'), rect=top.getBoundingClientRect();
    const boxes=['#build','#open-settings'].map(s=>document.querySelector(s).getBoundingClientRect());
    if(top.matches('header')) boxes.unshift(document.getElementById('to-menu').getBoundingClientRect());
    return gear.getAttribute('aria-label')==='Settings' && boxes.at(-1).width>=44 && boxes.at(-1).height>=44 &&
      boxes.every((b,i)=>b.width>0 && b.left>=rect.left && b.right<=rect.right+1 &&
        Math.abs((b.top+b.bottom-rect.top-rect.bottom)/2)<1 && (!i || b.left>=boxes[i-1].right-1)) &&
      rect.right<=innerWidth;
  })()`);
  const levelRow = () => evaluate(`(()=>{
    const select=document.getElementById('level'), row=select.parentElement.getBoundingClientRect();
    if(document.body.hasAttribute('data-full-game')) return row.height===0;
    const sheet=document.getElementById('settings-sheet').getBoundingClientRect(), label=select.previousElementSibling.getBoundingClientRect();
    const {text,room}=(${choiceFits})(select);
    return label.width>0 && row.left>=sheet.left && row.right<=sheet.right+1 && row.top>=sheet.top && row.bottom<=sheet.bottom+1 && room>=text;
  })()`);
  const settled = () => evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  const widestLevel = () => evaluate('level.value="hs";level.dispatchEvent(new Event("change"))');
  const fit = async name => {
    await widestLevel();
    const fits = [], levels = [];
    for (const width of [412,375,360]) {
      await changeSize(width,844);
      await settled();
      fits.push(await layout());
      await gear();
      await settled();
      levels.push(await levelRow());
      await click('#settings-done');
      await closed();
    }
    row(name+' header fits at 412, 375 and 360 px',fits.every(Boolean),fits);
    row(name+' Settings has the Level row whole at 412, 375 and 360 px',levels.every(Boolean),levels);
  };

  const menuUrl=testPage+'?v=settings';
  await changeSize(412,844);
  await go(menuUrl);
  await evaluate('localStorage.removeItem("count-ring-size")');
  await go(testPage+'?v=settings-clean');
  await fit('main menu');
  await evaluate('level.value="mlb";level.dispatchEvent(new Event("change"))');
  await changeSize(412,844);
  await settled();
  const heldWidth = () => underFinger({evaluate,call},paintedWidth);   // the ring is whole under a finger on its slider
  await gear();
  const resting=await paintedWidth();
  row('at rest on this phone no ring is painted: it does not fit whole over the sheet',await open() && resting===0,resting);
  const at100=await heldWidth();
  row('opens from the main menu with the full power ring over the park while a finger is on the slider',at100>140 && await evaluate('document.body.hasAttribute("data-menu")'),at100);
  await size(125);
  const at125=await heldWidth();
  row('the slider changes the drawn ring',await value()==='125%' && at125>at100*1.19 && at125<at100*1.31,[at100,at125]);
  await shot('settings-menu');
  await click('#settings-done');
  await closed();
  await refresh();
  await gear();
  row('the size and ring drawing survive reload',await value()==='125%' && Math.abs(await heldWidth()-at125)<3);
  await click('#settings-reset');
  row('Reset restores 100 percent and the original drawing',await value()==='100%' && Math.abs(await heldWidth()-at100)<3);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await closed();
  row('Escape closes the sheet over the main menu',await evaluate('document.body.hasAttribute("data-menu")'));

  for (const mode of ['live','slow','derby']) {
    await go(testPage+'?mode='+mode);
    await fit(mode);
    await gear();
    row('opens in '+mode,await open() && await evaluate('document.getElementById("open-settings").closest("header")!==null'));
    if (mode==='derby') {
      await click('#settings-done'); await closed();
      await evaluate('proof.startPitch();kit.step(proof.game.pitch.windupAt+1000*proof.RELEASE+.01);kit.finish();proof.settingsPitch=proof.game.pitch');
      await gear();
      await sleep(1800);
      row('an automatic derby pitch waits for the sheet to close',await evaluate('proof.game.phase==="review" && proof.game.pitch===proof.settingsPitch'));
    }
    await evaluate('history.back()');
    await closed();
    row('phone Back closes only the sheet in '+mode,await evaluate(`document.body.dataset.game===${JSON.stringify(mode)} && !document.body.hasAttribute('data-menu')`));
    if (mode==='derby') {
      await until(()=>evaluate('proof.game.pitch!==proof.settingsPitch'),'The derby did not resume after closing Settings');
      row('the derby resumes its automatic pitching after Back',await evaluate('proof.game.pitchNumber===2'));
    }
  }

  await changeSize(412,844);
  await go(testPage+'?mode=live&seed=settings');
  await gear();
  await click('#action');
  row('Ready cannot start a pitch while Settings is up',await evaluate('proof.game.phase==="ready" && !proof.game.pitch'));
  const tapField = async () => {
    const point=await evaluate(`(()=>{const b=field.getBoundingClientRect(),s=document.getElementById('settings-sheet').getBoundingClientRect();
      return {x:b.left+b.width/2,y:(b.top+Math.min(b.bottom,s.top))/2}})()`);
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await tapField(); await closed();
  row('a tap on the park closes the sheet',!await open());
  await evaluate(`new Promise(done=>{
    proof.startPitch();
    const flight=()=>{
      const {game}=proof;
      if(game.phase!=='flight') return requestAnimationFrame(flight);
      document.getElementById('open-settings').click();
      const p=proof.settingsPitch=game.pitch, at=proof.screen(p.crossing);
      kit.tap(at.x,at.y,p.releaseAt+p.stretch*(p.flightMs-proof.CONTACT_POSE_MS));
      done(proof.settingsFrame=p.frameAt);
    };
    requestAnimationFrame(flight);
  })`);
  await size(125);
  await shot('settings-in-flight');
  await sleep(700);
  row('a pitch in flight waits in place and a tap cannot swing',await evaluate(`(()=>{
    const g=proof.game; return g.phase==='flight' && g.pitch===proof.settingsPitch && g.pitch.frameAt===proof.settingsFrame && !g.swing;
  })()`));
  await click('#settings-done');
  await closed();
  await until(()=>evaluate('proof.game.phase==="review"'),'The paused pitch did not finish after closing Settings');
  row('the same pitch finishes after closing Settings',await evaluate('proof.game.pitch===proof.settingsPitch'));
  await evaluate('localStorage.removeItem("count-ring-size")');
  await changeSize(...PHONE);
}
// The two emulated screens every spec uses: a phone (CSS px, DPR 2) and the desktop.
const PHONE=[390,844,2], DESKTOP=[1280,900,1];
// Fixed taps, [in across, in up, ms off] from where the ball crosses and its best moment, picked by the kind of swing: each misses past the sweet spot and
// within reach, and a tap .2 in or 5 ms beside it gives the same kind of ball.
// Under the ball, a little early: a fly to an outfielder.
const FLY_TAP=[.5,-3.2,-12], FOLLOW_FLY_TAP=FLY_TAP;
// Under the ball near the rim of the reach, early: a popup.
const POPUP_TAP=[-1,-3.2,-8];
// Over the ball, early: a grounder to an infielder. The `hit` spec's goes to the third baseman, who throws to first, the `follow` spec's to the shortstop.
const GROUNDER_TAP=[-2.5,4,-33], FOLLOW_GROUNDER_TAP=[-2,4,-16];
async function shot(name,file='shots/'+name+'.png') {
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  console.log(name,await evaluate('JSON.stringify({viewport:[innerWidth,innerHeight],frame:[field.clientWidth,field.clientHeight],scroll:document.documentElement.scrollWidth,settings:[...document.querySelectorAll("output")].map(x=>x.textContent),readout:document.querySelector("#readout").innerText})'));
  const {data} = await call('Page.captureScreenshot',{format:'png',fromSurface:true});
  writeOut(file,Buffer.from(data,'base64'));
}
// A plain preset shot: camera A or B, level, ball, from the spec's name. `query`: more of the page's address.
// `setUp`: a page expression run before the picture.
async function presetShot(spec,page,{query='',setUp}={}) {
  const [cam,level,ball] = spec.replace('desktop-','').split('-');
  const url = page+'?cam='+(cam==='B'?'B':'A')+'&level='+(level||'13u')+(ball?'&ball='+ball:'')+query;
  await go(url);
  if (spec==='camera') await evaluate('document.querySelector("#camera-toggle").click()');
  if (setUp) await evaluate(setUp);
  await shot(spec);
}
async function deliverySheet(detail=false) {
  const {THREE,delivery,renderer,scene,camera,baseball,RELEASE,pitchAt,throwPitch,PITCH_TYPES,FASTBALL_MPH,rubber}=window.proof;
  const field=renderer.domElement;
  const draw=document.createElement('canvas'), g=draw.getContext('2d');
  const cols=detail?4:8, rows=detail?3:2;
  const w=detail?504:288, h=detail?510:302, gap=detail?4:18, pad=detail?4:22, band=detail?0:49, top=detail?4:78;
  const samples=detail?[1,37,68,81,88,94,95,96,101,108,119,144]:[1,37,63,80,89,95,96,111];
  const labels=['Set','Leg lift','Stride','Arm up','Drive','Release','Separation','Follow-through'];
  draw.width=pad*2+cols*w+(cols-1)*gap;
  draw.height=top+rows*(h+band)+pad;
  g.fillStyle='#0b141e';g.fillRect(0,0,draw.width,draw.height);
  function text(s,x,y,font,color='#f5f5eb',align='left') {
    g.fillStyle=color;g.textAlign=align;g.font=font;g.fillText(s,x,y);
  }
  if(!detail) {
    text('Count',pad,49,'900 40px Segoe UI','#ffc56e');
    text('Pitching delivery',pad+148,49,'700 36px Segoe UI');
    text('MLB     /     Right-handed stretch     /     60 fps',draw.width-pad,48,'600 24px Segoe UI','#afc1c7','right');
    for(let i=0;i<cols;i++){
      const x=pad+i*(w+gap);
      text(labels[i],x,105,'700 23px Segoe UI',i===5?'#ffc56e':'#f5f5eb');
      text('F'+String(samples[i]).padStart(3,'0'),x+w-6,105,'bold 19px Consolas',i===5?'#ffc56e':'#afc1c7','right');
    }
  }
  const crop=camera.clone(), fw=field.getBoundingClientRect().width, fh=field.getBoundingClientRect().height;
  const cropHeight=80, cropWidth=cropHeight*w/h;
  crop.setViewOffset(fw,fh,(fw-cropWidth)/2,171-cropHeight/2,cropWidth,cropHeight);
  const side=new THREE.PerspectiveCamera(21.5,w/h,.05,400);
  side.position.set(-6.35,1.15,-rubber+1.22);
  side.lookAt(0,1.15,-rubber+.59);
  const rear=side.clone();
  rear.position.set(5,1.42,-rubber-3.12);
  rear.lookAt(0,1.15,-rubber+.44);
  delivery.pose(RELEASE);
  const pitch=throwPitch({type:PITCH_TYPES[0],x:0,y:0,speed:FASTBALL_MPH},delivery.inHand(RELEASE));
  renderer.setDrawingBufferSize(w,h,2);
  g.imageSmoothingQuality='high';
  for(let i=0;i<rows*cols;i++) {
    const row=Math.floor(i/cols), col=i%cols, frame=samples[i%samples.length];
    const seconds=frame/60;
    const x=pad+(w+gap)*col,y=top+band+row*(h+band);
    delivery.pose(seconds);
    baseball.visible=true;
    baseball.position.copy(seconds<=RELEASE?delivery.inHand(seconds):pitchAt(pitch,1000*(seconds-RELEASE)));
    renderer.render(scene,detail?[crop,side,rear][detail-1]:(row?side:crop));
    g.drawImage(field,x,y,w,h);
    if(!detail && col===5) {
      g.lineWidth=3;g.strokeStyle='#ffc56e';g.strokeRect(x+1.5,y+1.5,w-3,h-3);
    }
    if(detail) text('F'+frame,x+12,y+32,'bold 24px Consolas','#fff');
    else if(!col) {
      g.fillStyle='#0b141ee0';g.fillRect(x+5,y+5,132,30);
      text(row?'SIDE VIEW':'CAMERA A',x+16,y+27,'bold 18px Segoe UI');
    }
  }
  return draw.toDataURL().split(',')[1];
}
async function cardsSpec(testPage) {
  const row=(name,ok,seen)=>{ if(!ok) throw Error('CARDS FAIL '+name+': '+JSON.stringify(seen)); console.log('CARDS PASS '+name); };
  const tap=async selector=>{ await evaluate('document.querySelector('+JSON.stringify(selector)+').click()'); await sleep(60); };
  const state=()=>evaluate('({open:proof.playerCards.open,menu:document.body.hasAttribute("data-menu"),back:!!document.querySelector("#cards .back"),up:proof.order.up,name:document.querySelector("#batter-card b").textContent,line:document.querySelector("#batter-card small").textContent,runs:runs.textContent,contact:proof.BATTER.contact,outs:proof.game.outs,phase:proof.game.phase,stats:proof.savedStats.line("bell")})');
  // A finished at-bat without the animation: the last pitch is taken, or put in play as the given play.
  function finishCardPitch(play) {
    const {game,THREE,startPitch,throwPitch,delivery,RELEASE,toTL,finishPitch}=proof;
    startPitch();
    kit.stop();
    const pitch=throwPitch(game.pitch,delivery.inHand(RELEASE));
    if (play) {
      const point=pitch.crossing, end=new THREE.Vector3(0,0,-60);
      const t_contact=pitch.flightMs/1000, t_ball=t_contact+1;
      // Supply the trail and contact pose that the review draws.
      const frames=[{t:t_contact,ball:point},{t:t_ball,ball:end}];
      game.play={...play,t_contact,t_ball,frames,sample:t=>({ball:toTL(point.clone().lerp(end,t-t_contact))})};
      game.swing={timingMs:0,bestMs:0,aimIn:0,point,contact:{kind:'in_play',contact:true,exit_mph:100,launch_deg:25,
        oval:{shape:{tilt:0}},u:{x:0},off_y:0}};
    } else {
      game.balls=3;
      pitch.inZone=false;
    }
    finishPitch();
    kit.stop();
    return game.result.text;
  }
  const finish=play=>evaluate(`(${finishCardPitch})(${JSON.stringify(play)})`);
  await changeSize(...PHONE);
  await go(testPage+'?level=mlb&mode=live');
  await evaluate('localStorage.removeItem("count-lineup");proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)');
  let now=await state();
  row('the leadoff man is up with his own ratings',now.name==='Marcus Bell'&&now.contact===68&&now.line==='.000 · 0 HR · 0 RBI',now);
  await finish(null);
  await evaluate('document.getElementById("action").click()');
  now=await state();
  row('a walk goes in his line and the next man bats',now.up===1&&now.name==='Theo Lindgren'&&now.contact===84&&now.stats.bb===1&&now.stats.ab===0,now);
  row('he is on first as himself',await evaluate('proof.game.bases.join()')==='0,-1,-1',await evaluate('proof.game.bases.join()'));
  await tap('#batter-card');
  now=await state();
  row('his card opens on the photo',now.open&&!now.back,now);
  await tap('#cards .shot'); now=await state();
  row('a tap turns it over',now.back,now);
  await evaluate('(()=>{const s=document.querySelector("#cards [data-rating=contact]");s.value=20;s.dispatchEvent(new Event("input",{bubbles:true}));s.click()})()');
  now=await state();
  row('his contact slider sets the man at the plate and does not turn the card',now.contact===20&&now.back,now);
  await tap('#cards [data-do=close]');
  await until(()=>evaluate('!proof.playerCards.open'),'The batter card stayed open');
  const homer=await finish({ruling:'home_run',scoring:'home_run',hit:true,bases:4,runs:2,scored:[0,1],outs:0,out_how:'',bases_after:[-1,-1,-1]});
  now=await state();
  row('a two-run homer: the score, his line, and a run for the man on base',now.runs==='2'&&now.line==='1.000 · 1 HR · 2 RBI'&&now.stats.r===1,[homer,now]);
  await evaluate('document.getElementById("action").click()');
  await tap('#batter-card'); await tap('#cards .shot');
  await tap('#cards [data-n="0"]'); await tap('#cards [data-do=reset]'); now=await state();
  row('one tap on reset only asks',now.stats.bb===1,now.stats);
  await tap('#cards [data-do=reset]'); now=await state();
  row('the second clears him and nobody else',now.stats.bb===0&&await evaluate('proof.savedStats.line("lindgren").hr')===1,now.stats);
  await evaluate('history.back()'); await sleep(250); now=await state();
  row('Back closes the card and the game goes on',!now.open&&!now.menu&&now.phase==='ready'&&now.runs==='2',now);
  await tap('#pitcher-card'); await tap('#cards .shot');
  await tap('#cards [data-tab="Full count"]'); now=await state();
  row('the pitcher\'s tabs change the report and keep the side',now.open&&now.back&&await evaluate('document.querySelector("#cards [data-tab=\\"Full count\\"]").getAttribute("aria-pressed")')==='true',now);
  await tap('#cards [data-do=close]'); await sleep(250); now=await state();
  row('his close button does the same',!now.open&&!now.menu,now);
  await evaluate('proof.startPitch()');
  row('the cards stay shut during a pitch',await evaluate('document.getElementById("batter-card").disabled'),'');
  await evaluate('proof.nextAtBat(true)');
  // A new game from the menu: somebody else on the mound, nothing on the board, the leadoff man up. What he saw stays known.
  const before=await evaluate('({man:proof.mound.arm.man.id,seen:proof.habits.seen.length})');
  row('each finished pitch is something he has seen',before.seen===2,before);
  await tap('#to-menu'); await sleep(300); await tap('.menu .mode[data-mode=live]'); await sleep(100);
  await evaluate('proof.showHint()');
  const after=await evaluate('({man:proof.mound.arm.man.id,seen:proof.habits.seen.length,runs:runs.textContent,up:proof.order.up,name:document.querySelector("#pitcher-card b").textContent,want:proof.mound.arm.man.name,guide:guide.getClientRects().length?guide.textContent:"",mph:proof.mound.arm.fastball})');
  row('a new game brings another pitcher and a clean board',after.man!==before.man&&after.seen===before.seen&&after.runs==='0'&&after.up===0&&after.name===after.want&&after.guide.includes(after.mph+' mph'),{before,after});
  for(const [w,h] of [[412,807],[412,694],[360,640]]) {
    await changeSize(w,h,2,true);
    await go(testPage+'?level=mlb&mode=live');
    await evaluate('proof.showReadyCards()');
    await sleep(250);
    await shot('cards-'+w+'x'+h+'-game');
    const cut=await evaluate('[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight+1,[...document.querySelectorAll(".strip b,.strip small")].some(e=>e.scrollWidth>e.clientWidth+1),Math.round(park.getBoundingClientRect().height)]');
    row(w+'x'+h+' the game fits, field '+cut[3]+' px high',!cut.slice(0,3).some(Boolean),cut);
    // The batter, then every pitcher, with a batter he has something to say about.
    const ids=await evaluate('for(let i=0;i<24;i++)proof.habits.add({kind:"slider",stage:"even",region:"side",swung:true,worth:-.03});proof.Staff.PITCHERS.map(man=>man.id)');
    for(const who of ['batter',...ids]) {
      const button=who==='batter'?who:'pitcher';
      if(who!=='batter') {
        await evaluate('proof.putOnMound(proof.Staff.arm(proof.Staff.PITCHERS.find(man=>man.id==="'+who+'")));proof.nextAtBat(true)');
        row(w+'x'+h+' his name and type fit on the field',!await evaluate('[...document.querySelectorAll("#pitcher-card *")].some(e=>e.scrollWidth>e.clientWidth+1)'),who);
      }
      await tap('#'+button+'-card'); await sleep(250); await shot('cards-'+w+'x'+h+'-'+who+'-front');
      await tap('#cards .shot'); await sleep(650); await shot('cards-'+w+'x'+h+'-'+who+'-back');
      const fit=await evaluate('(()=>{const r=document.querySelector("#cards .rear"),d=document.getElementById("cards");return [...[...r.querySelectorAll(".arsenal *,.notes *")].map(e=>e.scrollWidth-Math.max(e.clientWidth,e.getBoundingClientRect().width)),r.scrollHeight-r.clientHeight,r.scrollWidth-r.clientWidth,d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth]})()');
      row(w+'x'+h+' the '+who+'\'s card fits',fit.every(n=>n<=1),fit);
      await tap('#cards [data-do=close]'); await sleep(250);
    }
    // Work the Count asks about his own four or five pitches.
    for(const who of ids) {
      await go(testPage+'?level=mlb&mode=slow');
      await evaluate('proof.putOnMound(proof.Staff.arm(proof.Staff.PITCHERS.find(man=>man.id==="'+who+'")));proof.nextAtBat(true)');
      const clipped='[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight+1,[...deck.querySelectorAll(".chip,.arsenal *,.micro")].some(e=>e.scrollWidth>Math.ceil(e.getBoundingClientRect().width)+1)]';
      const before=await evaluate(clipped); await shot('cards-'+w+'x'+h+'-'+who+'-scout');
      await evaluate('cancelAnimationFrame(proof.game.frame);document.querySelector("#deck [data-do=step]").click();cancelAnimationFrame(proof.game.frame)');
      const chips=await evaluate('[[...deck.querySelectorAll("[data-pick=type]")].map(b=>b.dataset.value).join(),proof.mound.arm.types.map(t=>t.kind).join(),...'+clipped+']'); await shot('cards-'+w+'x'+h+'-'+who+'-picks');
      row(w+'x'+h+' Work the Count offers his pitches and fits: '+who,!before.some(Boolean)&&chips[0]===chips[1]&&!chips.slice(2).some(Boolean),[before,chips]);
    }
  }
}
// One derby pitch on the kit's clock: tapped `dx`, `dy` in off where it crosses and `ms` off its best moment, or let go by.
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
    Object.defineProperty(e,'timeStamp',{value:p.releaseAt+p.stretch*(p.flightMs+p.bestMs+tap.ms-proof.CONTACT_POSE_MS)});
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
  row('the menu\'s own Back closes the pair',a.menu&&a.main,a);
  // The round's rules on real pitches.
  const open=async(q='',how)=>{ await go(testPage+'?level=mlb&mode=derby&seed=shots'+q,how); await evaluate('localStorage.removeItem("count-derby");proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)'); };
  await open();
  const take=await pitch(null);
  row('a pitch let go costs nothing',take.outs===0&&take.phase==='review',take);
  const miss=await pitch({dx:0,dy:14,ms:0});
  row('a miss is an out',miss.outs===1&&miss.feet===0,miss);
  const good=[];
  for(let i=0;i<8;i++) good.push(await pitch(DERBY_HOMER_TAP));
  const gone=good.find(g=>g.homer);
  row('a homer scores its feet',!!gone&&/^Gone! \d{3} feet/.test(gone.text),good.map(g=>[g.text,Math.round(g.exit)]));
  row('he throws it softly',take.mph>60&&take.mph<75,take.mph);
  const FIRE=1.06;
  const fireSpeed=async extra=>{
    await open(extra);
    // A ball on fire flies farther, so its swing is turned a little differently (bat-turn.js) and hits a hair harder or softer. The cold ball's
    // swing is turned as for a ball on fire too, so the two swings are the same and only the fire is between them.
    await evaluate('proof.game.pitchNumber=9;Object.defineProperty(proof.derbyMode,"exitShare",{value:'+FIRE+'})');
    return (await pitch(DERBY_HOMER_TAP)).exit;
  };
  const coldExit=await fireSpeed(''), hotExit=await fireSpeed('&streak=5');
  row('fire boosts the same geometric exit speed by 6%',coldExit>0&&Math.abs(hotExit-FIRE*coldExit)<1e-9,{coldExit,hotExit});
  await open();
  let flown=null, shortHomer=null;
  for(let i=0;i<8 && !flown;i++) {
    await pitch(DERBY_HOMER_TAP,0);
    flown=await evaluate(`(() => {
      const {game,TL,baseball,screen,derbyMode,toTL}=proof, {pitch,play}=game;
      if(play?.scoring!=="home_run") { kit.finish(); derbyMode.cancel(); return null; }
      let off=0,n=0;
      for(let t=0;t<=play.t_end-play.t_contact;t+=1/30) {
        kit.step(kit.playStamp(pitch,play.t_contact,t));
        const at=screen(baseball.position);
        n++;
        if(t>.3&&(at.x<0||at.y<0||at.x>field.clientWidth||at.y>field.clientHeight)) off++;
      }
      const b=toTL(baseball.position);
      const wall=TL.PlayCount.COUNT_PARK.radius_at(TL.Field.bearing_of(b));
      const far=TL.Field.ground_distance(b);
      // A homer that only just clears cannot show the flight going on past the wall: try the next pitch.
      if(far<=wall+4) { kit.finish(); derbyMode.cancel(); return {short:true,off,n,far,wall}; }
      return {off,n,far,wall};
    })()`);
    if(flown?.short) { shortHomer=flown; flown=null; }
  }
  if(!flown) flown=shortHomer;
  row('a homer stays in view and flies on past the wall',!!flown&&flown.off===0&&flown.far>flown.wall+4,flown);
  // How often a man who taps this well goes deep, and how long his streaks run.
  for(const [name,sd,ms] of [['perfect',0,0],['sharp',.8,8],['good',GOOD.inches,GOOD.ms],['loose',2.6,26]]) {
    await open();
    const out=await evaluate('(()=>{const taps=('+derbyTaps+')('+sd+','+ms+',9),one='+derbyPitch+';let n=0,hr=0,run=0;const runs=[];while(n<150){if(proof.derbyMode.over){proof.newGame();proof.nextAtBat(true);}const r=one(taps());n++;if(r.homer){hr++;run++;}else{if(run)runs.push(run);run=0;}}if(run)runs.push(run);return {share:hr/n,longest:Math.max(0,...runs),fires:runs.filter(r=>r>=Derby.FIRE_AT).length}})()');
    console.log('DERBY SEEN '+name+' taps (sd '+sd+' in, '+ms+' ms): '+Math.round(100*out.share)+'% homers, longest streak '+out.longest+', times the ball lit: '+out.fires+' in 150 swings');
  }
  const ms=await evaluate('(()=>{proof.newGame();const a=proof.mound.fastballMs;proof.delivery.move({x:3,z:16},1);proof.newGame();return [a,proof.mound.fastballMs]})()');
  row('a new game after a play that moved the pitcher measures him from the rubber',Math.abs(ms[0]-ms[1])<1e-6,ms);
  // The four fixes of bb-1652: the groove, the camera, the first touch, the card over a bare field.
  await derbyRows({evaluate,open,pitch,row,shot,changeSize,click});
  // The fire, the final, and every size.
  for(const [w,h] of [[412,807],[412,694],[360,640]]) {
    await changeSize(w,h,2,true);
    await open('&streak=5');
    await evaluate('proof.showReadyCards()');
    await shot('derby-'+w+'x'+h+'-ready');
    const fits=()=>evaluate('[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight+1,[...document.querySelectorAll("#derby-board *,.strip *,#derby-end *")].some(e=>e.scrollWidth>Math.ceil(e.getBoundingClientRect().width)+1)]');
    let cut=await fits(); row(w+'x'+h+' it fits',!cut.some(Boolean),cut);
    row(w+'x'+h+' the board burns',await evaluate('document.getElementById("derby-board").classList.contains("hot")'));
    await pitch(null,.8); await shot('derby-'+w+'x'+h+'-fire');
    await pitch(DERBY_HOMER_TAP,.5); await shot('derby-'+w+'x'+h+'-flight');
    for(let i=0;i<14 && !await evaluate('proof.derbyMode.over');i++) await pitch({dx:0,dy:0,ms:-90});
    cut=await fits(); row(w+'x'+h+' the final shows and fits',!cut.some(Boolean)&&!await evaluate('document.getElementById("derby-end").hidden'),cut);
    await shot('derby-'+w+'x'+h+'-final');
    await evaluate('action.click()');
    row(w+'x'+h+' Play again starts over',await evaluate('proof.derbyMode.round.outs===0&&document.getElementById("derby-end").hidden'));
  }
  const { derbyHitterSpec } = await import('./derby-hitter-spec.mjs');
  await derbyHitterSpec({evaluate,go,sleep,changeSize,call,shot,pitch,row,homerTap:DERBY_HOMER_TAP,testPage});
}
// The card photos: [name, who, his clip time, how far the camera sits to his side and toward the pitcher, its height,
// the height it looks at, lens].
const CARD_PHOTOS=[
  ['bat-stance','bat',0,4.2,-1.5,1.1,1.25,30],['bat-load','bat',-1,4,-.6,1,1.2,32],
  ['bat-contact','bat',-2,4.2,-.9,1,1.15,34],['bat-finish','bat',99,4.2,-.9,1,1.25,34],
  ['bat-follow','bat',-3,4.2,-.5,1,1.2,36],['bat-portrait','bat',0,2.8,-.8,1.5,1.5,22],
  ['pit-set','pit',0,-1.6,2.6,1.6,1.5,22],['pit-lift','pit',37/60,-3.2,1.8,1.1,1.15,30],
  ['pit-drive','pit',89/60,-2.6,3.4,1.2,1.15,32],['pit-release','pit',95/60,-2.2,4,1.2,1.1,32],
  ['pit-finish','pit',108/60,-2.4,3.6,1.1,1,32]];
function cardPhoto([name,who,clip,side,ahead,height,look,lens]) {
  const {THREE,renderer,scene,delivery,hitter,baseball,RELEASE,rubber,SWING_LOAD,SWING_CONTACT,game}=window.proof;
  const W=600,H=840,cam=new THREE.PerspectiveCamera(lens,W/H,.05,400);
  const bones=who==='bat'?hitter.bones:null;
  let at;
  if(who==='bat'){
    hitter.pose(clip===-1?SWING_LOAD:clip===-2?SWING_CONTACT:clip===-3?SWING_CONTACT+.12:Math.min(clip,hitter.duration));
    hitter.body.updateMatrixWorld(true);at=bones.Hips?bones.Hips.getWorldPosition(new THREE.Vector3()):hitter.body.position.clone();
    cam.position.set(at.x+side,height,at.z-ahead);
  } else {
    delivery.pose(clip);baseball.visible=clip<=RELEASE;if(baseball.visible)baseball.position.copy(delivery.inHand(clip));
    at=new THREE.Vector3(0,0,-rubber+(clip>.9?.9:0));
    cam.position.set(at.x+side,height+.25,at.z+ahead);
  }
  cam.lookAt(at.x,look+(who==='pit'?.25:0),at.z);
  // Lines (the zone, its corners) and see-through planes over the plate are the batter's aids, not part of a photo.
  const hidden=[];
  scene.traverse(o=>{if(o.visible&&(o.isLine||(o.isMesh&&o.material.transparent&&Math.abs(o.getWorldPosition(new THREE.Vector3()).z)<.6&&Math.abs(o.getWorldPosition(new THREE.Vector3()).x)<.6&&o.getWorldPosition(new THREE.Vector3()).y>.3))){o.visible=false;hidden.push(o);}});
  renderer.setDrawingBufferSize(W,H,2);renderer.render(scene,cam);
  hidden.forEach(o=>{o.visible=true;});
  return renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];
}
function gloveCloseup() {
  const {renderer,scene,camera,delivery}=window.proof;
  delivery.pose(0);
  const rect=renderer.domElement.getBoundingClientRect();
  const crop=camera.clone();
  crop.setViewOffset(rect.width,rect.height,rect.width/2-15,142,32,48);
  renderer.setDrawingBufferSize(32,48,26);
  renderer.render(scene,crop);
  return renderer.domElement.toDataURL().split(',')[1];
}


async function runTests(spec,page,baseUrl) {
  const testPage=baseUrl+'/proof/';
  if(spec==='home') { await homeSpec(page,testPage); return; }
  if(spec==='slow') { await slowSpec(testPage); return; }
  if(spec==='fuzz') { await fuzzSpec(testPage); return; }
  if(spec==='game') { await gameSpec({page,testPage,go,evaluate,changeSize,sleep,shot,phone:PHONE}); return; }
  if(spec==='field-spot') {
    const { fieldSpotSpec } = await import('./field-spot-spec.mjs');
    await fieldSpotSpec({ go, evaluate, changeSize, shot, call, until, testPage });
    return;
  }
  if(spec==='news') {
    await newsSpec({testPage,baseUrl,pageFile:PAGE_FILE,go,refresh,evaluate,call,changeSize,derbyPitch,setSite:version=>{ siteVersion=version; }});
    return;
  }
  if(spec==='full-game') {
    const { fullGameSpec } = await import('./full-game-spec.mjs');
    await fullGameSpec({ go, refresh, evaluate, call, until, changeSize, shot, testPage, phone: PHONE, pageFile: PAGE_FILE, kitInstall: KIT_INSTALL, pageErrors: ()=>errors });
    return;
  }
  if(spec==='plays-from-above') {
    const { playsFromAboveSpec } = await import('./plays-from-above-spec.mjs');
    await playsFromAboveSpec({ go, refresh, evaluate, call, until, changeSize, shot, testPage, pageFile: PAGE_FILE, baseFile: process.env.BASE, setPage: file=>{ provedPage=file; } });
    return;
  }
  if(spec==='drawn-batter') { const { drawnBatterSpec } = await import('./drawn-batter-spec.mjs'); await drawnBatterSpec({ go, evaluate, changeSize, shot, testPage }); return; }
  // Both compare this page with another copy of it, so they run by hand, never by default (NOTES-tests.md).
  if(spec==='results') { const { resultsSpec } = await import('./results-spec.mjs'); await resultsSpec({ testPage, pageFile: PAGE_FILE, go, evaluate }); return; }
  if(spec==='cost') { const { costSpec } = await import('./cost-spec.mjs'); await costSpec({ testPage, pageFile: PAGE_FILE, go, evaluate, call, until }); return; }
  if(spec==='park') { const { parkSpec } = await import('./park-spec.mjs'); await parkSpec({ testPage, baseUrl, pageFile: PAGE_FILE, go, refresh, evaluate, call, until, changeSize, writeOut, pageErrors: ()=>errors }); return; }
  if(spec==='cards') { await cardsSpec(testPage); return; }
  if(spec==='derby') { await derbySpec(page,testPage); return; }
  if(spec==='leaderboard') { await leaderboardSpec({go,evaluate,testPage,derbyPitch,changeSize,shot,sleep,call,phone:PHONE}); return; }
  if(spec==='rivals') { await rivalsSpec({go,evaluate,testPage,derbyPitch}); return; }
  if(spec==='wall') {
    await changeSize(...DESKTOP);
    await go(testPage+'?level=mlb');
    const {summary,errors}=await evaluate('('+wallFit.toString()+')()');
    console.log('W6 '+summary);
    if(errors.length) throw Error('W6 '+errors.join('; '));
    const png=await evaluate('('+wallPicture.toString()+')()');
    writeOut('build-25/wall.png',Buffer.from(png,'base64'));
    console.log('W6 PASS | build-25/wall.png');
    return;
  }
  if(spec==='swing') {
    await go(testPage+'?level=13u&seed=atbats');
    await evaluate(RIG_INSTALL);
    // Two live at-bats with real-time rAF and pointer events. Measure the
    // feedback from the page after each pitch, including the first take.
    // The second at-bat's contact taps sit 1.2 in under the ball, to lift it.
    const failed=[];
    for (let ab=0;ab<2;ab++) {
      let done=false;
      // The taps that ran, by playPitch's kind: before SHEET-8 every at-bat ran a miss, a late tap and a contact.
      const ran={miss:0,late:0,contact:0};
      for (let n=0;n<8 && !done;n++) {
        const log=await evaluate('('+playPitch.toString()+')('+n+','+ab+','+MISS_EARLY_MS+')');
        console.log('At-bat '+(ab+1),JSON.stringify(log));
        if(log.tapped) ran[log.tapped]++;
        // R16 (plan-7): every swing, whatever its kind, whips the batter to the contact frame.
        if(log.r16) {
          printRow(log.r16);
          if(!log.r16.pass) failed.push(log.r16.id);
        }
        if(!ab && log.result.startsWith('Swinging strike')) await shot('swing-miss');
        if(!ab && n===2) await shot('swing-late');
        if(!ab && log.exitSpeed) await shot('swing-live-contact');
        if(log.done) {
          done=true;
          await evaluate('action.click()');
          if(await evaluate('park.dataset.phase!=="ready" || count.textContent!=="0–0"')) throw Error('Reset');
        }
      }
      const taps={id:'TAPS',pass:Object.values(ran).every(k=>k>0),text:'at-bat '+(ab+1)+': taps that ran '+
        JSON.stringify(ran)+' (each at least once)'};
      printRow(taps);
      if(!taps.pass) failed.push(taps.id);
      if(!done) throw Error('Incomplete at-bat '+(ab+1));
    }
    if(failed.length) throw Error('swing failed: '+failed.join(' '));
    return;
  }
  if(spec==='swing-rig') {
    await swingRig(testPage);
    return;
  }
  if(spec==='forgive') {
    await forgiveSpec({go,evaluate,shot,printRows,hitCase,rigInstall:RIG_INSTALL},testPage,page);
    return;
  }
  if(spec==='strategy') {
    await strategySpec(testPage);
    return;
  }
  if(spec==='physics') {
    // Tin League's baseline CSVs and ported test cases against the physics section of index.html (the checks
    // read the page's tl-physics, tl-play and tl-pitching script blocks, so they test the code the page runs).
    for(const script of ['physics-check.mjs','play-check.mjs','pitch-check.mjs','backstop-check.mjs']) {
      const run=spawnSync(process.execPath,[script],{encoding:'utf8'});
      process.stdout.write(run.stdout.split('\n').filter(l=>/worst|PASS|FAIL|rows|passed|failed|CONTACT|PLAY|LEVEL|Sweep|\|/.test(l)).join('\n')+'\n');
      if(run.status!==0) throw Error(script+' failed:\n'+run.stdout.slice(-2000)+run.stderr.slice(-2000));
    }
    return;
  }
  if(spec==='sweep') {
    // "Low pops up, top grounds out": a fastball down the middle, the tap on time and straight above or below
    // the ball's center, every half inch.
    for(const lvl of ['mlb']) {
      for(let dy=4;dy>=-4.5;dy-=.5) {
        await go(testPage+'?level=13u&seed=sweep');
        const row=await evaluate(`(${hitCase.toString()})('${lvl}','A',0,0,0,0,${dy},0)`);
        row.result=await evaluate('proof.hitEnd()');
        row.label=await evaluate('document.getElementById("result-numbers").hidden ? "" : document.getElementById("exit-speed").textContent + " · " + document.getElementById("launch-angle").textContent');
        console.log('Sweep',JSON.stringify(row));
      }
    }
    return;
  }
  if(spec==='hit') {
    // The batted-ball shots, 13U, camera B (wide), a seeded at-bat. Each case is a tap on the Count's middle
    // fastball, `ms` off; the frame is the first one 40% into the play where the ball is on screen. The grounder goes
    // to the third baseman, who throws to first: one back up the middle gets past the pitcher.
    const cases=[['hit-flight',FLY_TAP,0.45],['hit-popup',POPUP_TAP,0.2],['hit-grounder',GROUNDER_TAP,0.3]];
    for(const [name,[dx,dy,ms],share] of cases) {
      await go(testPage+'?level=13u&seed=shots'+REAL_SCALES);
      const row=await evaluate(`(${hitCase.toString()})('13u','B',0,0,0,${dx},${dy},${ms})`);
      let shown=false;
      for(let s=share*row.play_s;s<row.play_s && !shown;s+=.05) shown=await evaluate(`proof.hitAt(${s})`);
      console.log(name,JSON.stringify(row),'ball on screen:',shown);
      await shot(name);
      if(name==='hit-grounder') {
        const evidence=await evaluate(`(${throwPicture})(${overlayPaint},${curvePoints})`);
        console.log('F2',JSON.stringify(evidence));
        if(!evidence.pass) throw Error('F2: 13U throw midpoint needs the ball, with no ring, on a line above its visible ground dot');
        await shot('hit-throw');
      }
    }
    // A hit, then its review: the result, the pitch path and the batted ball's trail.
    await go(testPage+'?level=13u&seed=shots'+REAL_SCALES);
    const row=await evaluate(`(${hitCase.toString()})('13u','B',0,0,0,0,0,0)`);
    console.log('hit-result',JSON.stringify(row),await evaluate('proof.hitEnd()'),await evaluate('document.getElementById("result-numbers").textContent.trim()'));
    await shot('hit-result');
    return;
  }
  if(spec==='oval') {
    // The ready rings and the solid and dashed rings after a late tap on a low inside pitch.
    await go(testPage+'?level=hs&seed=shots&oval=1&contact=old');
    const marks=(fixture)=>evaluate(`(${ovalMarks})(${overlayPaint},${curvePoints},${JSON.stringify(fixture)})`);
    const verify=async(fixture)=>{
      const row=await marks(fixture);
      console.log('L6 oval',JSON.stringify(row));
      if(!row.pass) throw Error('L6: the drawn oval axes or debug text differ from the typed lean and upswing');
    };
    await verify({lean:MIDDLE_LEAN,attack:12,slide:0});
    await shot('oval-ready');
    await evaluate("document.querySelector('#camera-toggle').click()");
    await shot('oval-switch');
    await evaluate("document.querySelector('#camera-toggle').click()");
    // One swing of `hitCase`, up to its review, after the panel was closed.
    const swingToReview=async(...swing)=>{
      await fieldDrawn();
      const row=await pageCaller(evaluate)(hitCase,...swing);
      if(row.kind==='no swing') throw Error('The tap made no swing: '+JSON.stringify({...row,field:await evaluate('kit.fieldHeights()')}));
      await evaluate('proof.hitEnd()');
    };
    const dx=-.6, dy=-.4, lateMs=20;
    await swingToReview('hs','A',0,-.5,.5,dx,dy,lateMs);
    // Stage 65A introduced separate low-zone slopes. Compute both angles independently from the actual crossing.
    const angles=await evaluate(`(() => {
      const {game,ZONE,BATTER} = proof, {x,y}=game.pitch.crossing;
      const low = 2 * (y - ZONE.bottom) / (ZONE.top - ZONE.bottom) - 1;
      if (BATTER.contact !== 50) throw Error('L6 expected the average contact fixture');
      const inside = x / (.0254 * 8.5), adapt = .8;
      return {lean: -32.2 + (low * 3.8 + inside * 1.5) * adapt,
        attack: 12 - (low * 7 + inside * 3) * adapt};
    })()`);
    // Slid that far, the orange ring and the solid yellow one pass the ends of his reach off the plate, 6 and 2 in, and are cut there (bb-2137).
    await verify({...angles,dx:dx*.0254/3,dy:dy*.0254/3,slide:-1.75*COLLISION.slide30*(lateMs/52.5)**2,cut:true});
    await shot('oval-review');

    for(const [width,height,dpr] of [PHONE,[412,807,2]]) {
      const size=width+'x'+height;
      await changeSize(width,height,dpr);
      await go(testPage+'?level=hs&seed=shots&reach=8.5');
      const ready=await evaluate(`(() => {
        document.getElementById('camera-toggle').click();
        document.getElementById('show-oval').click();
        const input=document.getElementById('reach');
        return [input.min,input.max,input.step,input.value,input.nextElementSibling.textContent,location.search].join('|');
      })()`);
      if(ready!=='2|14|0.5|8.5|8.5 in|?level=hs&seed=shots&contact=new&aim=tap') throw Error('Reach slider on load, '+size+': '+ready);
      const reach=async inches=>{
        const seen=await pageCaller(evaluate)(reachMarks,overlayPaint,curvePoints,inches,SWEET_SHARE,RING_COLORS);
        if(!seen.pass) throw Error('Reach overlay, '+size+': '+JSON.stringify(seen));
        console.log('Reach overlay '+size+' '+inches+' in',JSON.stringify(seen));
      };
      await reach(8.5);
      if(width===PHONE[0]) await shot('reach-switch','build-63/reach-switch.png');
      await evaluate(`(() => {
        const input=document.getElementById('reach');
        input.value=6;
        input.dispatchEvent(new Event('input',{bubbles:true}));
        document.getElementById('camera-toggle').click();
      })()`);
      await reach(6);
      await swingToReview('hs','A',0,0,0,2,-1,0);
      await reach(6);
    }
    await changeSize(...PHONE);

    // The level the page opens at: MLB, unless the address names one it has (bb-1555).
    for(const [address,want] of [['','mlb,MLB'],['?level=nope','mlb,MLB'],['?level=hs','hs,HS']]) {
      await go(testPage+address);
      const at=await evaluate('[level.value,proof.L.label].join()');
      console.log('"'+address+'" opens at '+at);
      if(at!==want) throw Error('"'+address+'" opens at '+at+', not '+want);
    }
    return;
  }
  if(spec==='follow') {
    // SHEET-6's ball follow, 13U, camera B, seeded. Expected values are the source's (at_bat_camera.gd), typed here
    // as literals: 22.5 deg down, 21 m out, at most 8 m past the wall. "Settled": the ball's ground point has moved
    // under 0.02 m a frame (1.2 m/s) for the last 60 frames.
    const check=(ok,msg)=>{if(!ok)throw Error('Follow: '+msg)};
    const fmt=x=>+x.toFixed(2), span=xs=>xs.length?fmt(Math.min(...xs))+'..'+fmt(Math.max(...xs)):'none';
    const trace=async([dx,dy,ms],until)=>{
      await go(testPage+'?level=13u&seed=follow'+REAL_SCALES);
      await evaluate(`document.querySelector('[data-cam="B"]').click()`);
      const presetB=await evaluate('('+presetSnapshot.toString()+')()');
      const row=await evaluate(`(${hitCase.toString()})('13u','B',0,0,0,${dx},${dy},${ms})`);
      const tr=await evaluate(`(${followTrace.toString()})(${until})`);
      return {row,tr,presetB};
    };
    for(const [name,tap,shotAt] of [['fly',FOLLOW_FLY_TAP,1.5],['popup',POPUP_TAP,null],['grounder',FOLLOW_GROUNDER_TAP,2]]) {
      const {row,tr,presetB}=await trace(tap,Infinity);
      const F=tr.frames;
      check(row.kind==='in_play' && F.length>30,name+': no ball in play');
      // Starts from where the camera was: no cut on the contact frame.
      check(F[0].moved<1e-6,name+': cut at contact ('+F[0].moved+' m)');
      // Aims at the ground under the ball, every frame.
      const aim=Math.max(...F.map(f=>f.aimErr));
      check(aim<0.5,name+': not aimed at the ground point (worst '+aim+' deg)');
      // The camera keeps the launch direction latched. Its eased position can trail the moving orbit target sideways
      // as the geometric flight curves, so compare the viewing angle with the eased orbit until the ball is picked up.
      check(F.every(f=>f.latchError<1e-9),name+': camera did not latch the flight launch direction');
      const head=Math.max(...F.filter(f=>f.s>=0.25 && f.s<row.hang_or_pickup_s).map(f=>f.heading));
      check(head<3,name+': off the eased launch-heading orbit (worst '+head+' deg)');
      // Never more than 8 m past the wall.
      const pastWall=Math.max(...F.map(f=>f.camR-f.wallR));
      check(pastWall<=8+1e-6,name+': '+pastWall+' m past the wall');
      // Settled frames: 22.5 deg down within 2, 21 m from the ground point within 1.
      const settled=F.filter((f,i)=>i>=60 && F.slice(i-60,i+1).every((g,j,a)=>!j || Math.hypot(g.gx-a[j-1].gx,g.gz-a[j-1].gz)<0.02));
      // Only a hit ends with the ball held still; an out ends while it moves (reported, SHEET-6). The orbit itself is
      // checked exactly below.
      check(!/^(Single|Double|Triple)/.test(tr.result) || settled.length>=30,name+': only '+settled.length+' settled frames');
      for(const f of settled) {
        check(Math.abs(f.down-22.5)<2,name+': look-down '+f.down+' at '+f.s+' s');
        check(Math.abs(f.dist-21)<1,name+': range '+f.dist+' at '+f.s+' s');
      }
      // The ring: shown in the air before the first landing; a grounder's only at the very start.
      const ring=F.filter(f=>f.ring).length;
      check(name==='grounder' ? ring<F.length/10 : ring===F.length,name+': ring frames '+ring+' of '+F.length);
      // Back on the chosen view (B) after the play, before the result card.
      check(tr.phase==='review',name+': play did not end');
      check(await evaluate('('+presetSnapshot.toString()+')()')===presetB,name+': not back on view B');
      const flying=F.filter(f=>f.s>=0.5);
      console.log('Follow '+name,JSON.stringify(row),'|',tr.result,'| frames',F.length,'settled',settled.length,
        '| settled down',span(settled.map(f=>f.down)),'range',span(settled.map(f=>f.dist)),
        '| from 0.5 s: down',span(flying.map(f=>f.down)),'range',span(flying.map(f=>f.dist)),
        '| aim worst',fmt(aim),'eased heading worst',fmt(head),'| camera minus wall max',fmt(pastWall),'m | ring',ring);
      if(name==='fly') await shot('follow-return');
      if(shotAt!==null) {
        await trace(tap,shotAt);
        await shot('follow-'+name);
      }
    }
    // The wall hold, on the function itself (no tap reaches a wall in the Count): a ground point 40 m past the
    // wall at bearing 20 deg is held at wall + 8 m on that bearing, 21 sin 22.5 = 8.03635 m up; one 30 m out
    // straight away sits 21 cos 22.5 = 19.40147 m behind it.
    const hold=await evaluate(`(()=>{const {TL,followWant}=proof;
      const bearing=20, R=TL.PlayCount.COUNT_PARK.radius_at(bearing), dir=TL.Field.ground_point(bearing,1);
      const far=followWant(dir.mul(R+40),dir), near=followWant(new TL.Vec3(0,0,-30),new TL.Vec3(0,0,-1));
      return {R,farR:Math.hypot(far.x,far.z),farY:far.y,farBearing:Math.atan2(far.x,-far.z)*180/Math.PI,near:[near.x,near.y,near.z]}})()`);
    console.log('Follow wall hold',JSON.stringify(hold));
    check(Math.abs(hold.farR-hold.R-8)<1e-6 && Math.abs(hold.farY-8.03635)<1e-4 && Math.abs(hold.farBearing-20)<1e-6,'wall hold');
    check(Math.abs(hold.near[0])<1e-9 && Math.abs(hold.near[1]-8.03635)<1e-4 && Math.abs(hold.near[2]+30-19.40147)<1e-4,'orbit');
    console.log('Follow: PASS');
    return;
  }
  if(spec==='check') {
    await menuModes(baseUrl);
    await settingsRows(testPage);
    await hittingSpec({testPage,go,refresh,evaluate,call,until,changeSize,shot,phone:PHONE,derbyPitch,choiceFits,pageErrors:()=>errors});
    await aimSpec({testPage,go,evaluate,call,until,changeSize,shot,phone:PHONE,choiceFits,pageErrors:()=>errors});
    await moduleAddresses(baseUrl);
    await updateButton(baseUrl);
    await installable(baseUrl);
    // T1 on its own load, first, so testRules' seeded pitches and tally are untouched.
    await go(testPage+'?level=13u&seed=check-94'+REAL_SCALES);
    await evaluate(RIG_INSTALL);
    console.log('Tap timing',JSON.stringify(await evaluate('('+testTapTiming.toString()+')()')));
    // testRules taps 2 in to +x of pitches 1-4 (one per level) and 6 in vertically toward
    // the zone's middle on pitch 17 (slow).
    // This seed puts every tap inside the drawn zone (.proof-8/lead_probe5.txt); `check` put the hs tap outside.
    await go(testPage+'?level=13u&seed=check-94'+REAL_SCALES);
    const rules=await evaluate(`(${testRules})()`);
    await enableSlowX4();
    const slow=await evaluate(`(${testSlowClock})()`);
    const farMiss=await evaluate(`(${testOutOfReach})()`);
    console.log('Rules & geometry',JSON.stringify({...rules,slow,farMiss}));
    await go(testPage+'?level=13u&seed=check-94'+REAL_SCALES);
    await evaluate(`(${hitCase})('13u','A',0,0,0,0,0,0)`);
    const failed=[];
    for(const [w,h] of [[360,640],[390,844]]) {
      await changeSize(w,h,2);
      const {all,...lines}=await evaluate(`(${resultLines})()`);
      if(w===360) console.log('Result phrases',all.join(' | '));
      printRows([{id:'W1 '+w,pass:lines.width===w&&lines.phrases>50&&!lines.unused.length&&!lines.wrapped.length,
        text:'every result fits one line of the card beside the widest numbers '+JSON.stringify(lines)}],failed);
    }
    if(failed.length) throw Error('check failed: '+failed.join(', '));
    return;
  }
  if(spec==='owner') {
    await go(testPage+'?level=13u');
    console.log('Owner swing',JSON.stringify(await evaluate('('+ownerSwing.toString()+')()'),null,1));
    return;
  }
  if(spec==='look') {
    for(const [name,az] of [['home',0],['first',90],['center',180],['third',-90]]) {
      await go(testPage+'?level=13u');
      console.log('look-'+name,await evaluate('('+lookSide.toString()+')('+az+')'));
      await shot('look-'+name);
    }
    return;
  }
  if(spec==='look-test') {
    await go(testPage+'?level=13u');
    const state=()=>evaluate('('+lookState.toString()+')()');
    const snap=()=>evaluate('('+presetSnapshot.toString()+')()');
    const touch=async(type,points)=>call('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    const presetA=await snap();
    await evaluate(`document.querySelector('[data-cam="B"]').click()`);
    const presetB=await snap();
    await evaluate(`document.querySelector('[data-cam="L"]').click()`);
    const start=await state();
    console.log('Look start',JSON.stringify(start));
    check(!start.ready,'Ready enabled in look');
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});
    await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
    await evaluate('action.disabled=false;action.click();action.disabled=true');
    check((await state()).phase==='ready','Pitch started in look');
    // One-finger drag sideways orbits.
    await touch('touchStart',[[120,300]]);
    for(let x=140;x<=300;x+=20) await touch('touchMove',[[x,300]]);
    await touch('touchEnd',[]);
    const dragged=await state();
    console.log('After drag',JSON.stringify(dragged));
    check(Math.abs(dragged.azimuth-start.azimuth)>10&&Math.abs(dragged.distance-start.distance)<.01,'Drag orbit');
    // Pinch out zooms in.
    await touch('touchStart',[[170,300],[220,300]]);
    for(let d=40;d<=150;d+=10) await touch('touchMove',[[195-d,300],[195+d,300]]);
    await touch('touchEnd',[]);
    const pinched=await state();
    console.log('After pinch',JSON.stringify(pinched));
    check(pinched.distance<dragged.distance-1,'Pinch zoom');
    // Drag far down and up: the camera never goes under the ground or past the top limit.
    const [top,bottom]=await evaluate('[field.getBoundingClientRect().top+8,field.getBoundingClientRect().bottom-8]');
    for(const [y0,y1] of [[top,bottom],[bottom,top],[top,bottom],[bottom,top],[bottom,top]]) {
      await touch('touchStart',[[195,y0]]);
      for(let i=1;i<=10;i++) await touch('touchMove',[[195,y0+(y1-y0)*i/10]]);
      await touch('touchEnd',[]);
      const s=await state();
      console.log('Vertical drag',JSON.stringify(s));
      check(s.y>1&&s.polar>=5.9&&s.polar<=84.1,'Ground or top limit');
    }
    // The wheel zooms, within the limits.
    await changeSize(1280,900,1);
    for(const delta of [4000,-9000]) {
      for(let i=0;i<40;i++) await call('Input.dispatchMouseEvent',{type:'mouseWheel',x:640,y:420,deltaX:0,deltaY:delta/14});
      const s=await state();
      console.log('Wheel '+delta,JSON.stringify(s));
      check(s.distance<=s.max+.01&&s.distance>=s.min-.01,'Wheel limits');
      check(delta>0?s.distance>s.max-1:s.distance<s.min+1,'Wheel reaches limit');
    }
    // A tap on the view in look mode never swings.
    await call('Input.dispatchMouseEvent',{type:'mousePressed',x:640,y:420,button:'left',buttons:1,clickCount:1});
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:640,y:420,button:'left',buttons:0,clickCount:1});
    check(!(await state()).swing,'Look tap swung');
    await changeSize(390,844,2);
    await evaluate(`document.querySelector('[data-cam="A"]').click()`);
    const backA=await snap();
    if(backA!==presetA) console.log('A before',presetA,'\nA after ',backA);
    check(backA===presetA,'Preset A not restored');
    await evaluate(`document.querySelector('[data-cam="L"]').click();document.querySelector('[data-cam="B"]').click()`);
    check(await snap()===presetB,'Preset B not restored');
    await evaluate(`document.querySelector('[data-cam="A"]').click();action.click()`);
    check(await evaluate(`document.querySelector('[data-cam="L"]').disabled`),'Look enabled during a pitch');
    console.log('Look test: ok (A and B restored exactly, no pitch or swing in look, Look disabled during a pitch)');
    return;
  }
  if(spec==='batter') {
    // 390x844 and 412x915 as asked; the shorter heights are the same phones with
    // the browser's toolbars showing (assumed heights, not measured on a device).
    for(const [w,h] of [[390,844],[412,915],[390,750],[390,664],[412,780]]) {
      await changeSize(w,h,2);
      for(const key of ['youth','13u','hs','mlb']) {
        await go(testPage+'?level=13u');
        await evaluate(`level.value='${key}';level.dispatchEvent(new Event('change'))`);
        await evaluate(PIX_INSTALL);
        console.log('Batter',w+'x'+h,JSON.stringify(await evaluate('('+batterCheck.toString()+')()')));
        if(key==='mlb') await shot(h===844||h===915?'batter-'+w:'batter-'+w+'x'+h);
      }
    }
    return;
  }
  await go(page+'?level=13u');
  console.log('File',await evaluate('('+testCameras.toString()+')()'));
  // Real taps come after the camera checks, and software drawing is slow at both: the page gets no frame until it has drawn
  // what the checks left (2 s, longer than a windup), and a tap can come .8 s late, longer than a fastball flies. At x4 it flies over 2 s.
  async function readyForTaps() {
    await enableSlowX4();
    await evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))');
  }
  await readyForTaps();
  async function touch(x,y) {
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }
  await touch(195,375);
  if(await evaluate('park.dataset.phase!=="ready"')) throw Error('Ready field tap');
  await evaluate(`document.querySelector('[data-cam="B"]').click();action.click()`);
  await touch(195,375);
  await until(()=>evaluate('park.dataset.phase==="flight"'),'Touch release');
  await touch(195,375);
  await until(()=>evaluate('park.dataset.phase==="review"'),'Touch review');
  await touch(195,375);
  if(await evaluate('park.dataset.phase!=="review" || document.getElementById("tap-tag").hidden')) throw Error('Phone touch');
  console.log('Touch B',await evaluate('result.innerText'));
  // The real-time clock is measured on the proof page, which can read the pitch's physics flight time.
  await go(testPage+'?level=13u');
  for(const rate of [1,4]) {
    if(rate===4) await enableSlowX4();
    const times=await evaluate('('+realClock.toString()+')('+rate+')');
    console.log('File x'+rate,times);
  }
  await changeSize(1280,900,1);
  await go(page+'?level=13u');
  console.log('HTTP desktop',await evaluate('('+testCameras.toString()+')()'));
  await readyForTaps();
  async function mouseClick(x,y) {
    await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});
  }
  for (const selector of ['#camera-pill','#camera-menu [data-cam="A"]']) {
    const center=await evaluate(`(()=>{
      const box=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return box.width && box.height ? [box.left+box.width/2,box.top+box.height/2] : null;
    })()`);
    if (!center) throw Error('Desktop Camera: '+selector+' is hidden');
    await mouseClick(...center);
  }
  if (!await evaluate('document.getElementById("camera-menu").hidden')) throw Error('Desktop Camera did not close');
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
  await until(()=>evaluate('park.dataset.phase==="flight"'),'Desktop Space');
  await mouseClick(640,423);
  await until(()=>evaluate('park.dataset.phase==="review"'),'Desktop review');
  console.log('Desktop swing',await evaluate('result.innerText'));
  if(await evaluate('document.getElementById("tap-tag").hidden')) throw Error('Desktop mouse');
}
async function playPitch(number,ab,missEarlyMs) {
  const {game,screen,SWING_CONTACT,CONTACT_POSE_MS}=proof, $=id=>document.getElementById(id);
  const {tap,waitPhase:wait,logPoses,peakAfter}=rig;
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const before=count.innerText;
  tap(188,280);
  check(!['windup','flight'].includes(game.phase),'View tap advanced pitch');
  const poses=logPoses();
  const started=performance.now();
  action.click();
  tap(188,280);
  check(!game.swing && game.phase==='windup' && action.disabled,'Windup');
  const p=game.pitch;
  // 1: a miss, missEarlyMs early. 2: a late swing, lateMs after the plate (inside TL's window, LATE_TAP_MS). Later:
  // contact at the pitch's best moment. Each is the judged contact; the tap goes CONTACT_POSE_MS before it.
  const lateMs=48, miss=number===1, late=number===2, kind=number?miss?'miss':late?'late':'contact':null;
  // Tin League's miss can carry a pitch out of the batter's reach (SHEET-8). A pitch to be tapped is held in the drawn
  // zone before its release, as hitCase forces its pitch (x and y clamped to the zone's edges, the call made again),
  // so every tap lands in the touch area: the zone and a margin around it.
  if(kind) {
    // The late tap's pitch is held on the batter's outside edge (SHEET-15): there, from 50 ms late (bb-2101), the ball
    // is foul until the bat misses it, and a timer only runs later. Both are a strike, so at-bat 1 keeps its 4 pitches.
    const x=late?-proof.TL.Field.batter_side(proof.BATTER.bats):proof.clamp(p.x,-1,1), y=proof.clamp(p.y,-1,1);
    Object.assign(p,{x,y,inZone:proof.inCallZone({x,y} )});
  }
  // The take (pitch 0, no tap) is held out of the call zone, a ball, centered one zone half-width past the edge on
  // its own side (SHEET-12 ruling 11): at-bat 1 must last 4 pitches (take, miss, late, contact). With the accurate
  // pitcher a first-pitch strike, the whiffed miss and a whiffed late tap ended it at 0-3 before the contact tap.
  else if(!number) {
    const x=p.x<0?-2:2;
    Object.assign(p,{x,inZone:proof.inCallZone({x,y:p.y} )});
    check(!p.inZone,'Take held out of the zone');
  }
  await wait('flight');
  const end=wait('review');
  let tapAt=null, reach=null;
  if(kind) {
    const aim=p.crossing.clone();
    if(miss || late) aim.x+=(aim.x<0?1:-1)*11.7*.0254;
    if(ab && !miss && !late) aim.y-=.25*.0254;
    // A tap outside the touch area would do nothing, so the pitch is then taken (and TAPS counts no tap).
    reach=proof.inTouchArea(aim);
    if(reach) {
      const pos=screen(aim);
      const when=p.releaseAt+p.stretch*(p.flightMs+(miss?-missEarlyMs:late?lateMs:p.bestMs)-CONTACT_POSE_MS);
      await new Promise(resolve=>setTimeout(resolve,Math.max(0,when-performance.now())));
      tapAt=tap(pos.x,pos.y,when);
      const swing=game.swing;
      check(swing,'Tap missed flight');
      tap(180,240);
      check(game.swing===swing,'Second tap replaced swing');
    }
  }
  const review=await end;
  const ball=screen(proof.baseball.position), box=field.getBoundingClientRect();
  const output={ballInMittOnScreen:ball.x>0&&ball.x<box.width&&ball.y>0&&ball.y<box.height,number:number+1,reach,tapped:tapAt===null?null:kind,before,pitch:$('pitch-tag').textContent,inZone:p.inZone,
    releaseAfter:Math.round(p.releaseAt-started),flight:(p.flightMs*p.stretch).toFixed(2),reviewAfter:Math.round(review-p.releaseAt),
    result:result.textContent,exitSpeed:$('result-numbers').hidden?'':$('exit-speed').textContent,aim:game.swing?$('tap-tag').textContent:'–',
    contact:game.swing?game.swing.contact.kind+(game.swing.contact.contact?' '+game.swing.contact.exit_mph.toFixed(1)+' mph '+game.swing.contact.launch_deg.toFixed(1)+'° spray '+
      game.swing.contact.spray_deg.toFixed(1)+'°':''):'–',
    play:game.play?{ruling:game.play.ruling,seconds:+(game.play.t_end-game.play.t_contact).toFixed(2)}:null,
    timing:$('timing-error').textContent,count:count.textContent,done:!!game.result.terminal,tally:game.tally,r16:null};
  // R16: the batter's largest clip time after the tap (a late tap's whip ends after review opens: wait for it).
  if(tapAt!==null) {
    const most=await peakAfter(poses.log,tapAt);
    output.r16={id:'R16live',pass:most>=SWING_CONTACT,text:'pitch '+(number+1)+' ('+game.swing.contact.kind+
      '): largest clip t after the tap '+most.toFixed(4)+' s, SWING_CONTACT '+SWING_CONTACT.toFixed(4)+' s'};
  }
  poses.restore();
  tap(180,240);
  check(game.phase==='review','Review tap advanced pitch');
  return output;
}
async function realClock(rate) {
  const $=id=>document.getElementById(id), phase=()=>park.dataset.phase;
  const sleep=()=>new Promise(requestAnimationFrame);
  level.value=rate===4?'mlb':'13u';
  level.dispatchEvent(new Event('change'));
  document.querySelector('[data-cam="'+(rate===4?'B':'A')+'"]').click();
  // Software drawing works through what loading and these two clicks left before the page gets its second frame.
  await sleep();
  await sleep();
  const t=performance.now();
  action.click();
  if(phase()!=='windup'||!action.disabled)throw Error('Ready');
  let start,end;
  while(!end && performance.now()<t+14500) {
    await sleep();
    if(phase()==='flight')start??=performance.now();
    if(phase()==='review')end=performance.now();
  }
  // Review opens once the late-tap window (Tin's foul window) after the plate has passed; the flight time is the
  // physics path's, read from the pitch.
  const {game,LATE_TAP_MS}=proof;
  if(game.pitch.stretch!==rate/proof.L.speedShare) throw Error('Pitch did not use x'+rate+' speed');
  const expected=(game.pitch.flightMs+LATE_TAP_MS)*game.pitch.stretch;
  if(game.swing) throw Error('Swing on an untouched pitch');
  if(!end || !start || Math.abs(start-t-1000*proof.RELEASE)>300 || Math.abs(end-start-expected)>260 ||
    !$('timing').hidden || !$('result-numbers').hidden || !$('tap-tag').hidden || $('pitch-tag').hidden) throw Error(JSON.stringify({t,start,end,expected}));
  return {releaseMs:Math.round(start-t),type:$('pitch-tag').textContent,ms:Math.round(end-start),expected:Math.round(expected),result:result.textContent};
}
function testCameras() {
  const $=id=>document.getElementById(id);
  const check=(cond,msg)=>{if(!cond)throw Error(msg)};
  const camera=key=>document.querySelector('[data-cam="'+key+'"]').click();
  const settings=()=>[...document.querySelectorAll('output')].map(x=>x.textContent).join(', ');
  $('camera-toggle').click();
  const initial=settings(), horizon=$('horizon').textContent;
  for (const [id,value] of Object.entries({height:1.025,tilt:-10,fill:39.5})) {
    $(id).value=value;
    $(id).dispatchEvent(new Event('input'));
  }
  check($('dimensions').textContent.includes('39.5%')&&$('horizon').textContent!==horizon,'Sliders');
  camera('A');
  check(initial===settings(),'Camera reset');
  const frames={};
  for (const key of ['13u','hs','mlb','youth']) {
    level.value=key;
    level.dispatchEvent(new Event('change'));
    // The physics fastball's time from the hand to the plate (v4's formula gave 582 / 460 / 391 / 517 ms).
    const ms=+($('guide').textContent.match(/(\d+) ms/)||[])[1];
    check(ms>300&&ms<800,'Fastball time '+key);
    frames['fastball-'+key]=ms+' ms';
    for(const cam of ['A','B']) {
      camera(cam);
      check(parseFloat($('ratio').textContent)<1,'Zone ratio '+key+cam);
      check(parseFloat($('pitcher').textContent)>0,'Pitcher '+key+cam);
      frames[cam+'-'+key]=['dimensions','ratio','pitcher','horizon'].map(id=>$(id).textContent).join(' / ');
    }
  }
  $('camera-toggle').click();
  action.click();
  level.value='13u';
  level.dispatchEvent(new Event('change'));
  camera('A');
  check(!action.disabled&&park.dataset.phase==='ready','Level switch during pitch');
  check(document.documentElement.scrollWidth<=innerWidth,'Overflow');
  return frames;
}
function testRules() {
  const {game,makePitch,LEVELS,delivery,RELEASE,baseball,screen,pitchAt,CATCH_DEPTH,LATE_TAP_MS,plateTarget,FASTBALL_MPH,fastballMs,
    CONTACT_POSE_MS}=proof;
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const tol=(a,b)=>Math.abs(a-b)<.0001;
  // 90 = Tin's WINDOW_FOUL (contact.gd:75), the bare FOUL window (SHEET-10).
  check(LATE_TAP_MS===90,'Late gate 90 ms');
  const choose=key=>{level.value=key;level.dispatchEvent(new Event('change'))};
  const setCamera=cam=>document.querySelector('[data-cam="'+cam+'"]').click();
  const {tap,madeSwing:contact}=kit;
  const data=[], types=new Set(), guide=document.getElementById('guide');
  for(let n=1;n<=500;n++)types.add(makePitch(1,2,n).type.name);
  check(types.size===3&&types.has('Fastball')&&types.has('Changeup')&&types.has('Curveball'),'Pitch types');
  for(const key of Object.keys(LEVELS)) {
    choose(key);
    // Only the first pitch's hint shows the guide.
    proof.showHint();
    const shown=Number(guide.textContent.match(/(\d+) ms/)?.[1]);
    check(guide.getClientRects().length>0&&Math.abs(shown-fastballMs/LEVELS[key].speedShare)<=1&&guide.textContent.includes('94.2 mph'),key+' guide');
    action.click();
    const p=game.pitch;
    kit.step(p.windupAt+1000*RELEASE-1);
    check(game.phase==='windup','Early release');
    kit.step(p.windupAt+1000*RELEASE+.01);
    check(game.phase==='flight'&&baseball.position.distanceTo(delivery.inHand(RELEASE))<1e-6,'Hand release');
    check(tol(p.crossing.z,0)&&p.release.x<0,'Plate plane or handedness');
    // Tin League's solve aims the pitch at the Count's target; it must arrive there (1 mm).
    const atPlate=pitchAt(p,p.flightMs), mm=(a,b)=>Math.abs(a-b)<.001;
    const target=plateTarget(p);
    check(tol(atPlate.z,0)&&mm(atPlate.x,target.x)&&mm(atPlate.y,Math.max(3*.0254,target.y)),'Plate target');
    // Past the plate the ball carries on toward the camera and stops in the mitt.
    const past=pitchAt(p,p.flightMs+5), caught=pitchAt(p,p.caughtMs);
    check(past.z>0&&past.z<CATCH_DEPTH&&Math.abs(caught.z-CATCH_DEPTH)<1e-6&&Math.abs(pitchAt(p,9e5).z-CATCH_DEPTH)<1e-6,'Past the plate');
    const row=[key,p.type.name+' '+p.speed.toFixed(1)+' mph, '+(p.flightMs*p.stretch).toFixed(1)+' ms to the plate'];
    for(const cam of ['A','B']) {
      setCamera(cam);
      game.swing=null;
      const aim=p.crossing.clone();aim.x+=.0254*2;
      const pos=screen(aim);
      tap(pos.x,pos.y,p.releaseAt-1);
      tap(pos.x,pos.y,p.releaseAt+p.stretch*(p.flightMs+LATE_TAP_MS));
      tap(1,1,p.releaseAt+50);
      check(!game.swing,'Outside flight/zone/late window');
      tap(pos.x,pos.y,p.releaseAt+p.stretch*(p.flightMs+p.bestMs-14-CONTACT_POSE_MS));
      check(game.swing&&tol(game.swing.aimIn,2)&&tol(game.swing.timingMs,-14),key+cam+' aim');
      row.push(cam+' '+game.swing.aimIn.toFixed(4)+' in');
      game.swing=null;
      tap(pos.x,pos.y,p.releaseAt+p.stretch*(p.flightMs+LATE_TAP_MS-CONTACT_POSE_MS-1));
      check(game.swing&&tol(game.swing.aimIn,2)&&tol(game.swing.timingMs,LATE_TAP_MS-1-p.bestMs),key+cam+' late tap');
    }
    data.push(row);
  }
  choose('13u');
  // The count rules, fed Tin League contact results of each kind (contact.gd:61-81). A miss's reason reads
  // `timing_miss` (SHEET-10 call 8 Q4) of a pitch he can reach, so both of those are thrown down the middle.
  const MIDDLE={x:0,y:0};
  for(let i=0;i<4;i++)kit.sim(false);
  check(game.result.text==='Walk'&&game.tally.walks===1&&game.tally.atBats===0,'Walk');
  action.click();
  kit.sim(true);kit.sim(true);kit.sim(true,contact('foul',true));
  check(game.strikes===2&&game.result.text==='Foul ball','Two-strike foul');
  kit.sim(true);
  check(game.result.text==='Strikeout looking'&&game.tally.strikeouts===1&&game.outs===1,'Called K');
  action.click();
  kit.sim(false,contact('swinging_strike'),MIDDLE);
  check(game.result.text==='Swinging strike — off target','Miss reason off target');
  kit.sim(false,contact('swinging_strike',false,-40,true),MIDDLE);
  check(game.result.text==='Swinging strike — early','Miss reason');
  kit.sim(false,contact('swinging_strike',true));
  check(game.result.text.includes('Strikeout swinging (foul tip)')&&game.tally.strikeouts===2,'Foul tip K');
  // Geometric contact on a fastball down the middle. The tap sets the swing's aim and the clock sets its phase.
  action.click();action.click();
  const q=game.pitch;
  Object.assign(q,{type:proof.PITCH_TYPES[0],speed:FASTBALL_MPH,x:0,y:0});
  kit.step(q.windupAt+1000*RELEASE+.01);
  const at=(dy,dx=0,ms=0)=>{const pt=q.crossing.clone();pt.x+=dx*.0254;pt.y+=dy*.0254;
    return proof.judgeSwing(q,pt,q.flightMs+ms-CONTACT_POSE_MS,proof.swingScales).contact};
  const low=at(-1), mid=at(0), high=at(1);
  check(low.kind==='in_play'&&mid.kind==='in_play'&&high.kind==='in_play','Contact at the plate');
  check(low.launch_deg>mid.launch_deg&&mid.launch_deg>high.launch_deg,'Low tap lifts, high tap tops');
  check(!at(8).contact&&!at(-8).contact,'Aimed eight inches away misses');
  const left=at(0,-1), right=at(0,1);
  check(left.along_m>mid.along_m&&mid.along_m>right.along_m,'Aim left to right moves contact from tip toward knob');
  const tooLate=at(0,0,q.caughtMs-q.flightMs+CONTACT_POSE_MS+1);
  check(tooLate.kind==='swinging_strike'&&!tooLate.contact,'A swing begun after the catch misses');
  check(mid.launch_deg>=10&&mid.launch_deg<25,'Direct aim gives a line drive');
  const contactRows={low:[low.exit_mph,low.launch_deg].map(x=>+x.toFixed(1)),mid:[mid.exit_mph,mid.launch_deg].map(x=>+x.toFixed(1)),high:[high.exit_mph,high.launch_deg].map(x=>+x.toFixed(1))};
  kit.step(q.releaseAt+q.stretch*(q.flightMs+LATE_TAP_MS+1));
  choose('13u');
  return {aimInches:data,contactMphDeg:contactRows,walkAndKs:'ok',foul:'ok'};
}

// The same early miss as in testRules, at a pitch 7 in off the plate: past his reach the game says that, not the timing (bb-2137). It throws a
// pitch of its own, so it comes after the seeded ones.
function testOutOfReach() {
  const {game}=proof;
  kit.sim(false,kit.madeSwing('swinging_strike',false,-40,true),{x:(8.5+7)/8.5,y:0});
  if(game.result.text!=='Swinging strike — out of reach') throw Error('Miss reason past the reach: '+game.result.text);
  return game.result.text;
}
function testSlowClock() {
  const {game,RELEASE,screen,plateTarget,baseball,LATE_TAP_MS,CONTACT_POSE_MS}=proof;
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  action.click();
  const p=game.pitch;
  kit.step(p.windupAt+1000*RELEASE-1);
  check(game.phase==='windup','Slow windup');
  kit.step(p.windupAt+1000*RELEASE+.01);
  document.querySelector('[data-cam="B"]').click();
  // 6 in toward the zone's middle height: off the oval whatever the timing, so the pitch flies on to the mitt.
  const mid13=plateTarget({x:0,y:0}).y;
  const wide=p.crossing.clone();wide.y+=(wide.y<mid13?1:-1)*6*.0254;
  const pos=screen(wide);
  kit.tap(pos.x,pos.y,p.releaseAt+p.stretch*(p.flightMs+p.bestMs+11-CONTACT_POSE_MS));
  check(Math.abs(game.swing.timingMs-11)<.0001&&Math.abs(game.swing.aimIn-6)<.001&&!game.swing.contact.contact,'Slow clock');
  kit.step(p.releaseAt+p.stretch*(p.flightMs+p.caughtMs)/2);
  check(game.phase==='flight'&&baseball.visible&&baseball.position.z>0,'Slow flight past the plate');
  kit.step(p.releaseAt+p.stretch*(p.flightMs+LATE_TAP_MS)-1);
  check(game.phase==='flight'&&!baseball.visible,'Hidden in the mitt');
  kit.step(p.releaseAt+p.stretch*(p.flightMs+LATE_TAP_MS)+1);
  check(game.phase==='review','Review');
  return 'ok';
}

// Every result playText and derbyText can give, from the page's own tables, on the card in a review: the ones that take
// more than one line, or push the numbers off theirs. A pitch the bat never met shows no numbers.
function resultLines() {
  const {game,TL,playText,derbyText,HIT_NAMES,HOMER_NAMES,MULTI_OUTS,CATCH_NAMES,BALL_TYPE_NAMES}=proof;
  const men=[...TL.Defense.POSITIONS,''], named=table=>Object.keys(table).filter(key=>table[key]);
  const landing=(bearing,m=60)=>({t_ball:0,t_end:0,sample:()=>({ball:TL.Field.ground_point(bearing,m)})});
  // Each result is tried only with launch angles its play can have: the widest of each ball type it can be, by the game's own
  // limits (BallType.of). Only a ball on the ground leaves at -50; homers, ground-rule doubles and flies are in the air.
  const {GROUND_BALL,of}=TL.BallType, any=named(BALL_TYPE_NAMES), air=any.filter(type=>type!==GROUND_BALL);
  const plays=[[{ruling:'error'},any],[{scoring:'fielders_choice'},any],[{scoring:'ground_rule_double',hit:true},air],
    [{out_how:'thrown out at second'},any],
    ...named(HOMER_NAMES).map(runs=>[{scoring:'home_run',runs},air]),
    ...named(HIT_NAMES).flatMap(bases=>[-30,0,30].map(bearing=>[{hit:true,bases,...landing(bearing)},any])),
    ...named(MULTI_OUTS).map(outs=>[{outs},any]),
    ...men.flatMap(fielder=>[[{scoring:'sacrifice_fly',fielder},air],[{out_how:'thrown out at first',fielder},[GROUND_BALL]],
      ...named(CATCH_NAMES).map(ball_type=>[{out_how:'caught',ball_type,fielder},[ball_type]])])];
  // Three figures of each digit, so the widest one is among them.
  const feet=Array.from({length:9},(_,i)=>111*(i+1)), swing={contact:{contact:true}}, pitch={inZone:true};
  const results=[...plays.map(([play,types])=>[playText(play),types]),...feet.map(n=>[derbyText({pitch,swing},n),air]),
    [derbyText({pitch,swing},0),any],
    ...any.flatMap(ball_type=>feet.map(n=>[derbyText({pitch,swing,play:{ball_type,...landing(0,n*.3048)}},0),[ball_type]]))];
  const met=results.map(([text])=>text);
  const missed=[derbyText({pitch,swing:{contact:{contact:false}}},0),derbyText({pitch},0),derbyText({pitch:{inZone:false}},0)];
  const unused=[HIT_NAMES,HOMER_NAMES,MULTI_OUTS,CATCH_NAMES,BALL_TYPE_NAMES].flatMap(table=>Object.values(table))
    .filter(word=>!met.some(text=>text.startsWith(word)));
  const title=document.getElementById('result'), numbers=document.getElementById('result-numbers');
  const wrapped=[], seen=new Set(), {contact}=game.swing;
  if(game.phase!=='review') proof.hitEnd();
  const read=(text,exit_mph,launch_deg)=>{
    Object.assign(contact,{contact:exit_mph!==undefined,exit_mph,launch_deg});
    game.result={text};
    proof.updateUI();
    const range=document.createRange();range.selectNodeContents(title);
    const lines=new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size;
    const words=title.getBoundingClientRect(), n=numbers.getBoundingClientRect();
    const beside=numbers.hidden ? !contact.contact : n.top<words.bottom&&n.bottom>words.top&&n.left>=words.right;
    if(title.textContent!==text||lines!==1||!beside||/undefined|NaN/.test(text)) wrapped.push([text,exit_mph,launch_deg,lines]);
    seen.add(text);
  };
  const EXIT_MPH=111.5, widest={};
  for(let deg=-50;deg<=90;deg++) {
    Object.assign(contact,{contact:true,exit_mph:EXIT_MPH,launch_deg:deg});
    proof.updateUI();
    const wide=numbers.getBoundingClientRect().width, type=of(deg);
    if(!(wide<=widest[type]?.wide)) widest[type]={deg,wide};
  }
  for(const [text,types] of results) for(const type of types) read(text,EXIT_MPH,widest[type].deg);
  for(const text of missed) read(text);
  return {width:innerWidth,phrases:seen.size,widest,unused,wrapped,all:[...seen]};
}

// The four axis endpoints of each painted path are the projections of the rotated ellipse. With `cut`, the orange ring and the solid yellow one are
// that ellipse only as far as 6 and 2 in off the plate and the zone: each of its 72 places nearer than that and on the canvas is drawn, no point is past it, and
// every point is on the ellipse or on that end.
function ovalMarks(overlayPaint,curvePoints,{lean,attack,dx=0,dy=0,slide,cut=false}) {
  const {game,screen,camera,THREE,ZONE,render}=proof;
  const review=game.phase==='review';
  const at=review?game.pitch.crossing:{x:0,y:(ZONE.bottom+ZONE.top)/2};
  const log=overlayPaint(curvePoints,render);
  const a=lean*Math.PI/180, cs=Math.cos(a), sn=Math.sin(a);
  const rings=[['#ff9d7a',.1685*1.75,.1685*.58,false,6],['#ffe27a',.1685,.1685*.58,false,2],
    ['#7dffb2',.082215,.082215*.58,false]];
  if(review) rings.push(['#ffe27a',.1685,.1685*.58,true]);
  const IN=.0254, HALF_PLATE=8.5*IN, view=document.getElementById('overlay').getBoundingClientRect();
  // How far off the plate and the zone a place on the plate's plane is, in; and the place there that is drawn at a point of the screen.
  const offIn=(x,y)=>Math.hypot(Math.max(Math.abs(x)-HALF_PLATE,0),Math.max(y-ZONE.top,ZONE.bottom-y,0))/IN;
  const placeAt=([x,y])=>{
    const eye=camera.position, ray=new THREE.Vector3(2*x/view.width-1,1-2*y/view.height,.5).unproject(camera).sub(eye);
    return ray.multiplyScalar(-eye.z/ray.z).add(eye);
  };
  // A cut ring, in as many strokes as the canvas's edges leave of it: how many places of the whole ellipse are past the end and how many nearer ones on the canvas are not drawn; and of its points, how far the
  // farthest is, in off, and how far one is from both the ellipse and the end, in. Chords stand in for the curves, so a point may be .02 in from them.
  const cutRing=([color,rx,ry,,endIn])=>{
    const points=log.filter(p=>p.paint==='stroke'&&p.color===color&&!p.dash.length&&p.points.length>1).flatMap(p=>p.points);
    if(!points.length) return null;
    const ellipse=Array.from({length:72},(_,i)=>{
      const along=slide+rx*Math.cos(i*Math.PI/36), across=ry*Math.sin(i*Math.PI/36);
      return [at.x+dx+along*cs-across*sn,at.y+dy+along*sn+across*cs];
    });
    const near=ellipse.filter(([x,y])=>offIn(x,y)<=endIn);
    const shown=near.map(([x,y])=>screen(new THREE.Vector3(x,y,0))).filter(p=>p.x>=0&&p.x<=view.width&&p.y>=0&&p.y<=view.height);
    const missing=shown.filter(p=>!points.some(q=>Math.hypot(q[0]-p.x,q[1]-p.y)<.05)).length;
    const places=points.map(placeAt), offs=places.map(({x,y})=>offIn(x,y));
    const toSide=([ax,ay],[bx,by],{x,y})=>{
      const sx=bx-ax, sy=by-ay, f=Math.min(Math.max(((x-ax)*sx+(y-ay)*sy)/(sx*sx+sy*sy),0),1);
      return Math.hypot(ax+f*sx-x,ay+f*sy-y)/IN;
    };
    const stray=Math.max(...places.map((p,i)=>Math.min(Math.abs(offs[i]-endIn),...ellipse.map((a,j)=>toSide(a,ellipse[(j+1)%72],p)))));
    const farthest=Math.max(...offs), past=72-near.length;
    return {color,points:points.length,past,missing,farthest,stray,pass:past>0&&shown.length>0&&!missing&&farthest<=endIn+.001&&stray<.02};
  };
  const cuts=cut ? rings.filter(ring=>ring[4]).map(cutRing) : [];
  const errors=rings.filter(ring=>!cut||!ring[4]).map(([color,rx,ry,dashed])=>{
    const trace=log.find(p=>p.paint==='stroke'&&p.color===color&&Boolean(p.dash.length)===dashed&&p.points.length===73);
    if(!trace) return null;
    return Math.max(...[0,18,36,54,72].map(i=>{
      const angle=i*Math.PI/36, along=(dashed?0:slide)+rx*Math.cos(angle);
      const across=ry*Math.sin(angle);
      const p=screen(new THREE.Vector3(at.x+dx+along*cs-across*sn,at.y+dy+along*sn+across*cs,0));
      const [x,y]=trace.points[i];
      return Math.hypot(x-p.x,y-p.y);
    }));
  });
  const labels=log.filter(p=>p.text&&p.at[0]===10).map(p=>p.text);
  const expected=`Bat lean ${Math.abs(lean).toFixed(1)}°, upswing ${attack.toFixed(1)}°`;
  return {pass:errors.every(e=>e!==null&&e<.05)&&cuts.every(ring=>ring?.pass)&&labels.length===4&&labels[0].startsWith('Sweet core')&&
    labels.at(-1)===expected,lean,errors,cuts,labels};
}

// The debug view of a New swing: the ring of his reach, `inches` along its long side, the sweet spot's ring in it, `sweetShare` of that size,
// each in its own color and within .05 px at its four axis points, and the words of both.
function reachMarks(overlayPaint,curvePoints,inches,sweetShare,colors) {
  const {game,screen,THREE,ZONE,render}=proof, {swing}=game;
  const at=swing?.point ?? {x:0,y:(ZONE.bottom+ZONE.top)/2};
  const log=overlayPaint(curvePoints,render), aimColor='#7dffb2';
  const tilt=swing?.reach?.tilt ?? -32.2*Math.PI/180;
  const pos=(x,y)=>screen(new THREE.Vector3(at.x+x*Math.cos(tilt)-y*Math.sin(tilt),at.y+x*Math.sin(tilt)+y*Math.cos(tilt),0));
  // How far the ring of this color is from an oval this long, px at its four axis points; none when it is not drawn.
  const ringErrors=(color,longIn)=>{
    const ring=log.find(p=>p.paint==='stroke'&&p.color===color&&p.points.length===73), rx=longIn*.0254, ry=rx*.58;
    return ring ? [[rx,0],[0,ry],[-rx,0],[0,-ry]].map(([x,y],i)=>{
      const p=pos(x,y), [px,py]=ring.points[18*i];
      return Math.hypot(px-p.x,py-p.y);
    }) : [];
  };
  const sweetIn=inches*sweetShare, errors=ringErrors(colors.reach,inches), sweetErrors=ringErrors(colors.sweet,sweetIn);
  const fits=list=>list.length===4&&list.every(e=>e<.05), says=words=>log.some(p=>p.text===words);
  const reachLabel=says(`Contact oval ${inches.toFixed(1)} in`), sweetLabel=says(`Sweet spot ${sweetIn.toFixed(1)} in`);
  const aim=swing?.effectiveAim && screen(swing.effectiveAim);
  const dot=aim && log.some(p=>p.paint==='fill'&&p.color===aimColor&&p.round?.[2]===2.5&&
    Math.hypot(p.round[0]-aim.x,p.round[1]-aim.y)<.05);
  const bat=log.some(p=>p.text?.startsWith('First touch · Bat lean'));
  return {pass:fits(errors)&&fits(sweetErrors)&&reachLabel&&sweetLabel&&(!swing||dot&&bat),errors,sweetErrors,reachLabel,sweetLabel,dot,bat};
}

function throwPicture(overlayPaint,curvePoints) {
  const {game,baseball,screen,render}=proof, play=game.play;
  const th=play?.throws[0];
  if(!th) return {pass:false,reason:'The grounder produced no throw'};
  const t=(th.release_t+th.arrive_t)/2;
  proof.hitAt(0);
  const shown=proof.hitAt(t-play.t_contact);
  const ball=screen(baseball.position), ground=screen(baseball.position.clone().setY(0));
  const log=overlayPaint(curvePoints,render), box=document.getElementById('overlay').getBoundingClientRect();
  const mark=(point,paint,radius)=>log.some(p=>p.paint===paint&&p.round&&radius(p.round[2])&&
    Math.hypot(p.round[0]-point.x,p.round[1]-point.y)<.05);
  const dot=ground.x>=3.2&&ground.x<=box.width-3.2&&ground.y>=1.4&&ground.y<=box.height-1.4&&
    mark(ground,'fill',r=>r===3.2);
  // The line up from the dot is what ties it to the ball; the white ring round the ball is gone (bb-1718).
  const line=log.some(p=>p.paint==='stroke'&&p.points.length===2&&[ground,ball].every(({x,y},i)=>
    Math.hypot(p.points[i][0]-x,p.points[i][1]-y)<.05));
  const ring=mark(ball,'stroke',()=>true);
  return {pass:shown&&baseball.visible&&dot&&line&&!ring&&ball.y<ground.y&&play.sample(t).phase==='throw',
    t,y:baseball.position.y,ball,ground,dot,line,ring};
}
// Worked check: the owner's phone swing. MLB fastball at 94.2 mph, tap about
// 2.3 in from the crossing, about 8 ms before the ball reaches the plate.
// The owner did not say which way his tap was off, so every direction is run. Each row is a full pitch through
// the page: the physics fastball from the hand, the tap event, Tin League's contact and the simulated play.
function ownerSwing() {
  const {game,RELEASE,screen,PITCH_TYPES,TL,toTL}=proof;
  const $=id=>document.getElementById(id);
  const rows=[], r=2.3*.0254, d=r*Math.SQRT1_2;
  const offsets=[['up-right (v4 check)',d,d],['up',0,r],['down',0,-r],['left',-r,0],['right',r,0],['down-right',d,-d],['none',0,0]];
  for(const [cam,dir,dx,dy] of [['B',...offsets[0]],...offsets.map(o=>['A',...o])]) {
    level.value='mlb';level.dispatchEvent(new Event('change'));
    document.querySelector('[data-cam="'+cam+'"]').click();
    action.click();
    const p=game.pitch;
    // The owner's pitch: a 94.2 mph fastball in the zone (v4's worked check used x .3, y -.2).
    Object.assign(p,{type:PITCH_TYPES[0],speed:94.2,inZone:true,x:.3,y:-.2});
    kit.step(p.windupAt+1000*RELEASE+.01);
    const aim=p.crossing.clone();aim.x+=dx;aim.y+=dy;
    const pos=screen(aim);
    kit.tap(pos.x,pos.y,p.releaseAt+p.flightMs+p.bestMs-8-proof.CONTACT_POSE_MS);
    const c=game.swing.contact, play=game.play;
    kit.finish();
    let carry='';
    if(c.kind==='in_play') {
      const s=c.state, f=TL.Flight.predict(s.contact_at,s.velocity,12,s.spin);
      carry=(f.distance/.3048).toFixed(0)+' ft in the air, hang '+f.hang.toFixed(2)+' s';
    }
    rows.push({camera:cam,tap:dir+' 2.3 in, 8 ms early',aim:$('tap-tag').textContent,timing:$('timing-error').textContent,
      kind:c.kind,exit_mph:+c.exit_mph.toFixed(1),launch_deg:+c.launch_deg.toFixed(1),spray_deg:+c.spray_deg.toFixed(1),
      carry,result:result.textContent,label:$('exit-speed').textContent,playSeconds:play?+(play.t_end-play.t_contact).toFixed(2):null});
  }
  return rows;
}
// One pitch through the page with the clock under control: `level`, camera `cam`, a pitch of PITCH_TYPES[`type`]
// at the Count's (x, y), a tap `dx`, `dy` inches from the crossing, `ms` from its best moment. Stops after the tap and
// returns a summary; `proof.hitAt(s)` then shows the play `s` seconds after contact, `proof.hitEnd()` the review.
function hitCase(level,cam,type,x,y,dx,dy,ms) {
  const {game,RELEASE,screen,PITCH_TYPES,TL,FASTBALL_MPH}=proof;
  window.level.value=level;window.level.dispatchEvent(new Event('change'));
  document.querySelector('[data-cam="'+cam+'"]').click();
  action.click();
  const p=game.pitch;
  Object.assign(p,{type:PITCH_TYPES[type],speed:FASTBALL_MPH*PITCH_TYPES[type].speedRatio,x,y,inZone:proof.inCallZone({x,y})});
  kit.step(p.windupAt+1000*RELEASE+.01);
  const aim=p.crossing.clone();aim.x+=dx*.0254;aim.y+=dy*.0254;
  const pos=screen(aim);
  kit.tap(pos.x,pos.y,p.releaseAt+p.stretch*(p.flightMs+p.bestMs+ms-proof.CONTACT_POSE_MS));
  const c=game.swing?.contact, play=game.play;
  // A New swing that misses has no exit speed: say where its tap landed.
  if(c && c.exit_mph===undefined) {
    const {point}=game.swing, inches=m=>+(m/.0254).toFixed(2);
    throw Error('hitCase: '+c.kind+', no contact. The tap was meant '+dx+', '+dy+' in from the crossing and landed '+
      inches(point.x-p.crossing.x)+', '+inches(point.y-p.crossing.y)+' in from it; field '+JSON.stringify(kit.fieldHeights()));
  }
  proof.hitAt=s=>{kit.step(kit.playStamp(p,c.t_contact,s));return proof.onScreen()};
  proof.hitEnd=()=>{kit.step((play?kit.playStamp(p,play.t_contact,play.t_end-play.t_contact):p.releaseAt+p.stretch*(p.flightMs+100))+1);return result.textContent};
  proof.onScreen=()=>{const q=screen(proof.baseball.position),b=field.getBoundingClientRect();return q.x>4&&q.x<b.width-4&&q.y>4&&q.y<b.height-4};
  let carry=null;
  if(c?.kind==='in_play') {
    const f=proof.withBattedFlight(c,()=>TL.Flight.predict(c.state.contact_at,c.state.velocity,12,c.state.spin));
    carry=+(f.distance/.3048).toFixed(0);
  }
  return {level,cam,pitch:p.type.name+' '+p.speed.toFixed(1),tap:{dx,dy,ms},kind:c?.kind??'no swing',
    exit_mph:c?+c.exit_mph.toFixed(1):null,launch_deg:c?+c.launch_deg.toFixed(1):null,spray_deg:c?+c.spray_deg.toFixed(1):null,
    carry_ft:carry,ruling:play?.ruling??null,play_s:play?+(play.t_end-play.t_contact).toFixed(2):null,
    hang_or_pickup_s:play?+(play.t_ball-play.t_contact).toFixed(2):null};
}
// After `hitCase`: play the batted ball frame by frame at 60 fps of play time, up to `untilS` s after contact or the
// play's end, and measure the camera each frame against the ball's ground point (the Count's frame; TL's frame for
// distances from home). The initial flight sample supplies the expected horizontal launch direction.
function followTrace(untilS=Infinity) {
  const {game,camera,baseball,toTL,fromTL,THREE,TL,landingRing,follow,followWant}=proof;
  const p=game.pitch, c=game.swing.contact;
  const deg=r=>r*180/Math.PI, flatR=q=>{const t=toTL(q);return Math.hypot(t.x,t.z)};
  const {vel}=game.play.sample(c.t_contact);
  const dir=new TL.Vec3(vel.x,0,vel.z).normalized();
  const frames=[], before=camera.position.clone(), expected=before.clone();
  for(let n=0;n/60<=untilS;n++) {
    const s=n/60;
    kit.step(kit.playStamp(p,c.t_contact,s));
    if(game.phase==='review') break;
    if(game.phase!=='play') continue;
    camera.updateMatrixWorld();
    const f=camera.getWorldDirection(new THREE.Vector3());
    const g=new THREE.Vector3(baseball.position.x,0,baseball.position.z);
    const toG=g.clone().sub(camera.position);
    const ground=toTL(g);
    // The orbit target is behind the current sample on the original heading. At 60 fps the camera travels 6/60 of
    // the way to that target on each frame after contact, so its angle to the ball need not equal the latched heading.
    if(n) expected.lerp(fromTL(followWant(ground,dir)),6/60);
    const heading=deg(toG.clone().setY(0).angleTo(g.clone().sub(expected).setY(0)));
    const at=toTL(camera.position);
    const wallR=TL.PlayCount.COUNT_PARK.radius_at(TL.Field.bearing_of(at));
    frames.push({s,down:deg(Math.asin(-f.y)),dist:camera.position.distanceTo(g),aimErr:deg(f.angleTo(toG)),
      heading,latchError:follow.dir?.distance_to(dir),camR:Math.hypot(at.x,at.z),wallR,ballR:flatR(g),ballY:baseball.position.y,
      gx:g.x,gz:g.z,ring:landingRing.visible,moved:camera.position.distanceTo(before)});
  }
  return {frames,phase:game.phase,result:result.textContent};
}
// W6 measures the inside face of each pad from the instanced boxes' world matrices.
// The wall as it is drawn against the wall the ball meets: rays from the plate to the pads, over and under the letters, and to the letters themselves.
function wallFit() {
  const {THREE,TL,padding}=proof, {COUNT_PARK}=TL.PlayCount, DEG=Math.PI/180, plate=17*.0254;
  padding.updateWorldMatrix(true,true);
  const [built,...more]=padding.children;
  if(!built?.isMesh || more.length) return {summary:'padding',errors:['expected one mesh of the wall']};
  const ray=new THREE.Raycaster(), fmt=x=>(100*x).toFixed(2)+' cm', errors=[];
  // how far before the wall the first thing at bearing b and height h is
  const before=(b,h)=>{
    ray.set(new THREE.Vector3(0,h,plate),new THREE.Vector3(Math.sin(b*DEG),0,-Math.cos(b*DEG)));
    const [hit]=ray.intersectObject(built);
    return hit ? COUNT_PARK.solve(b)-hit.distance : NaN;
  };
  let measured=0, worst=0;
  for(let b=-43.5;b<=43.5;b+=.5) for(const h of [.5,2.5]) {
    const gap=Math.abs(before(b,h));
    measured++;
    worst=Math.max(worst,gap);
    if(!(gap<=.12)) errors.push('pad at '+b.toFixed(2)+' degrees, '+h+' m up, is '+fmt(gap)+' from the wall');
  }
  const letters=[-1,1].map(side=>{
    let most=0, count=0;
    for(let b=-2.2;b<=2.2;b+=.05) { const gap=before(side*.216/DEG+b,1.46); most=Math.max(most,gap); if(gap>=.1) count++; }
    if(!(most<=.25 && count>=20)) errors.push('the letters at side '+side+' stand '+fmt(most)+' out, met by '+count+' rays');
    return fmt(most);
  });
  return {summary:measured+' rays on pads, worst '+fmt(worst)+' | letters stand out '+letters.join(' / '),errors};
}

function wallPicture() {
  const {camera,renderer,scene}=proof;
  camera.fov=60;
  camera.position.set(0,75,35);
  camera.lookAt(0,0,-55);
  camera.updateProjectionMatrix();
  renderer.render(scene,camera);
  return renderer.domElement.toDataURL('image/png').split(',')[1];
}

// The four look-around sides, from the default start distance and height.
function lookSide(az) {
  const {orbit,camera,THREE}=proof;
  document.querySelector('[data-cam="L"]').click();
  const r=camera.position.distanceTo(orbit.target);
  const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
  camera.position.copy(orbit.target).add(new THREE.Vector3().setFromSphericalCoords(r,s.phi,az*Math.PI/180));
  orbit.update();
  const p=camera.position;
  return 'camera at x '+p.x.toFixed(1)+' y '+p.y.toFixed(1)+' z '+p.z.toFixed(1)+' m, '+r.toFixed(1)+' m from the target';
}
function lookState() {
  const {orbit,camera,game}=proof;
  const s=camera.position.clone().sub(orbit.target);
  return {distance:+s.length().toFixed(2),y:+camera.position.y.toFixed(2),
    polar:+(Math.acos(s.y/s.length())*180/Math.PI).toFixed(1),azimuth:+(Math.atan2(s.x,s.z)*180/Math.PI).toFixed(1),
    min:orbit.minDistance,max:+orbit.maxDistance.toFixed(2),phase:game.phase,ready:!action.disabled,swing:!!game.swing};
}
async function presetSnapshot() {
  const {camera}=proof;
  for(let i=0;i<3;i++) await new Promise(requestAnimationFrame);
  camera.updateMatrixWorld();
  return JSON.stringify([camera.matrixWorld.elements.map(x=>+x.toFixed(9)),camera.fov.toFixed(9),camera.near,camera.aspect,
    [...document.querySelectorAll('output')].map(x=>x.textContent)]);
}
// Is any part of the batter inside camera A? Count his pixels in a render with
// everything else hidden, and find how wide the view would have to be to show him.
function batterCheck() {
  const {renderer,scene,camera,hitter,THREE}=proof;
  scene.overrideMaterial=new THREE.MeshBasicMaterial({color:0xffffff});
  const lit=pix.lit([hitter.body],8,false).count;
  scene.overrideMaterial=null;
  renderer.render(scene,camera);
  // In view when |x/-z| <= tan(vfov/2) * aspect and |y/-z| <= tan(vfov/2).
  const tanV=Math.tan(camera.fov*Math.PI/360), p=new THREE.Vector3();
  let need=Infinity;
  hitter.body.updateMatrixWorld(true);
  hitter.body.traverse(o=>{
    if(!o.isMesh) return;
    const pos=o.geometry.attributes.position;
    for(let i=0;i<pos.count;i++) {
      // Mesh.getVertexPosition is the attribute for a plain mesh and the bone-posed vertex for a skinned one.
      o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      if(p.z>=0 || Math.abs(p.y/-p.z)>tanV) continue;
      need=Math.min(need,Math.abs(p.x/-p.z)/tanV);
    }
  });
  const view=field.getBoundingClientRect();
  return {level:level.value,view:[Math.round(view.width),Math.round(view.height)],batterPixels:lit,
    aspect:+camera.aspect.toFixed(3),aspectWhereHeEnters:+need.toFixed(3),
    nearestPointOutsideLeftEdgePx:+((need/camera.aspect-1)*view.width/2).toFixed(1),
    viewHeightWhereHeEntersPx:Math.round(view.width/need)};
}

// ==== swing-rig: plan-7's case table for the batter's motion-captured swing (SHEET-7) ====
// playPitch's miss, and R16's swinging strike: a tap this long before the ball reaches the plate.
const MISS_EARLY_MS=115;
// R12i/R12r pose frame n right after frame (n + U_OFFSET_FRAMES) mod N, so three's mixer rewrites both arm bones
// from the clip before the frame is read (the check's own offset).
const U_OFFSET_FRAMES=60;
// R14: one source for the clip's frame times and the bat's length, counted in index.html's code and comments (the
// text before the embedded clips), with the count each must have: each pattern's matches in that text are counted.
const R14_COUNTS=[[/81\s*\/\s*(?:120|SWING_HZ)/g,1],[/92\s*\/\s*(?:120|SWING_HZ)/g,1],[/(?<!\d)\.675/g,0],[/\.7667/g,0],
  [/\.842/g,1],[/1\.2667/g,0]];
function printRow({id,pass,text}) {
  console.log('['+(pass?'PASS':'FAIL')+'] '+id+' '+text);
}
// Prints each row; a failed row's id, with `suffix`, goes into `failed`.
function printRows(rows,failed,suffix='') {
  for(const r of rows) {printRow(r);if(!r.pass)failed.push(r.id+suffix)}
}
async function swingRig(testPage) {
  const url=testPage+'?level=hs&seed=rig', failed=[];
  const report=rows=>printRows(rows,failed);
  // One page function per group of rows; a group that throws fails each of its rows with the message.
  const group=async(ids,expression)=>{
    let rows;
    try { rows=await evaluate(expression); }
    catch(e) { rows=ids.map(id=>({id,pass:false,text:'group threw: '+e.message.split('\n')[0]})); }
    report(rows);
    return rows;
  };
  const open=async(width,height)=>{
    await changeSize(width,height,2);
    await go(url);
    await evaluate(RIG_INSTALL);
  };
  await open(390,844);
  await group(['R1','R2','R3','R4','R5','R8','R12u-a','R12u-b','R12u-c'],'('+rigPure.toString()+')()');
  await group(['R1live','R5live','R17','R6','R3live','R7','R16pre','R16'],'('+rigLive.toString()+')('+MISS_EARLY_MS+')');
  await open(390,844);
  await group(['R9','R9g','R10','R11','R12','R12i','R12r','R12p','R15'],'('+rigLevels.toString()+')('+U_OFFSET_FRAMES+')');
  await group(['C4','C22'],'('+rigBodies.toString()+')()');
  // R13corner's worst frame for the shot: HS at 390x844, the shots' size. R13 keeps v7's pitch box (call C4).
  let cornerWorst=null;
  const box=keptV7('TARGET');
  for(const [width,height] of [[390,844],[412,915]]) {
    await open(width,height);
    const rows=await group(['R13','R13corner','R13whip'],'('+rigView.toString()+')('+JSON.stringify({maxX:box.maxX,maxY:box.maxY})+')');
    if(width===390) cornerWorst=rows.find(r=>r.id==='R13corner'&&r.level==='mlb')?.worst??null;
  }
  const parts=readFileSync(PAGE_FILE,'utf8').split('<script id="pitching-alt"');
  const counts=R14_COUNTS.map(([re])=>(parts[0].match(re)||[]).length), expected=R14_COUNTS.map(([,n])=>n);
  report([{id:'R14',pass:parts.length===2&&counts.join()===expected.join(),
    text:'counts '+counts.join(', ')+' (expected '+expected.join(', ')+'; pitching-alt found '+(parts.length-1)+' time(s))'}]);
  // The shots: HS, 390x844, view B unless named. The composed frames are plan-7's "Readings stated".
  await open(390,844);
  await evaluate('proof.selectCamera("B");proof.nextAtBat()');
  await shot('swing-stance');
  await evaluate('rig.startMiddle();kit.step(proof.game.pitch.windupAt+1000*proof.RELEASE+.01)');
  await shot('swing-load');
  const compose=(view,whip,ball,clip,at)=>evaluate('('+rigCompose.toString()+')("'+view+'",'+whip+','+ball+','+clip+
    ','+JSON.stringify(at)+')');
  // The hands' close crops, per group of [clip, file, ball shown] frames: the first of rig's directions from which
  // both hands are visible on every frame of the group (one direction per group, so its frames compare).
  const crops=async(name,frames)=>{
    const sight=[];
    for(const [clip,,ball] of frames) {
      await compose('B',null,ball,clip);
      sight.push(await evaluate('rig.handsSight()'));
    }
    const seen=s=>'dir ('+s.dir.join(', ')+'), right '+(s.Right?'visible':'hidden')+', left '+(s.Left?'visible':'hidden');
    const i=sight[0].findIndex((_,d)=>sight.every(s=>s[d].Right&&s[d].Left));
    if(i<0) {
      frames.forEach(([clip],n)=>sight[n].forEach(s=>console.log('crop '+name+' (clip '+clip+'): '+seen(s))));
      console.log('[FAIL] crops '+name);
      failed.push('crops-'+name);
      return;
    }
    for(const [n,[clip,file,ball]] of frames.entries()) {
      console.log('crop '+name+' (clip '+clip+'): '+seen(sight[n][i]));
      await compose('B',null,ball,clip);
      writeOut(file,Buffer.from(await evaluate('rig.handsCrop('+i+')'),'base64'));
      console.log(file);
    }
  };
  await compose('B',null,true,'proof.SWING_CONTACT');
  await shot('swing-contact');
  await compose('B',null,false,'1');
  await shot('swing-follow');
  await compose('B',null,true,null);
  await shot('swing-hold');
  await compose('A',null,true,'proof.SWING_CONTACT');
  await shot('swing-contact-a');
  for(const share of [.5,1]) {
    await compose('A',share,true,null);
    await shot('b2_whip-a-'+100*share,'.proof-7/b2_whip-a-'+100*share+'.png');
  }
  await crops('tophand',[['proof.SWING_CONTACT','.proof-7/b2_swing-tophand.png',true]]);
  await crops('snap',[97,98].map(n=>[n+'/proof.SWING_HZ','.proof-7/b2_snap-'+n+'.png',false]));
  await crops('follow',[['1','.proof-7/b2_follow-hands.png',false]]);
  if(cornerWorst) {
    await compose('A',null,true,null,cornerWorst);
    await shot('b2_r13-corner','.proof-7/b2_r13-corner.png');
  } else console.log('R13corner: no corner frame hides the ball at HS 390x844, no shot');
  if(failed.length) throw Error('swing-rig failed: '+failed.join(' '));
}
// The page's pixel reader (`window.pix`: `frame`, one render read back, and `lit`, the lit-pixel counter), installed
// once per page load, for batterCheck, rig and the home spec.
function installPix() {
  if(window.pix) return;
  const {THREE,renderer,scene,camera}=proof;
  // One render of `scene` from `camera`, read back: its RGBA px (w x h, origin bottom left) and that render's draw
  // calls and triangles.
  const frame=()=>{
    renderer.render(scene,camera);
    const gl=renderer.getContext(), w=gl.drawingBufferWidth, h=gl.drawingBufferHeight, px=new Uint8Array(w*h*4);
    const {calls,triangles}=renderer.info.render;
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
    return {px,w,h,calls,triangles};
  };
  // A render of `shown` alone (each with its ancestors, its own subtree as it was) on black: the px whose red is above
  // `threshold`, and with `withBox` their box in drawing-buffer px (origin bottom left; else null). Every visible
  // flag and the background are put back afterwards.
  const lit=(shown,threshold,withBox)=>{
    const saved=new Map();
    scene.traverse(o=>{saved.set(o,o.visible);o.visible=false});
    for(const o of shown) {
      o.traverse(c=>c.visible=saved.get(c));
      for(let a=o;a;a=a.parent) a.visible=true;
    }
    const background=scene.background;
    scene.background=new THREE.Color(0);
    const {px,w}=frame();
    saved.forEach((v,o)=>o.visible=v);
    scene.background=background;
    let count=0, box=null;
    for(let i=0;i<px.length;i+=4) {
      if(px[i]<=threshold) continue;
      count++;
      if(!withBox) continue;
      const x=i/4%w, y=Math.floor(i/4/w);
      box??={x0:x,x1:x,y0:y,y1:y};
      box.x0=Math.min(box.x0,x);box.x1=Math.max(box.x1,x);box.y0=Math.min(box.y0,y);box.y1=Math.max(box.y1,y);
    }
    return {count,box};
  };
  window.pix={lit,frame};
}
// Page helpers for the swing checks (`window.rig`), installed after each page load: the field tap (a player's
// finger), the batter's pose-call log, the middle-of-the-zone pitch, the knuckles and the bat axis, the masked
// pixel counts (window.pix, installed first by RIG_INSTALL), the hands' close crop, a check's rows, the exact
// tolerance and the level switch.
function rigHelpers() {
  const {THREE,game,hitter,renderer,scene,delivery,throwPitch,startPitch,PITCH_TYPES,RELEASE,SWING_CONTACT}=proof;
  const W=o=>o.getWorldPosition(new THREE.Vector3());
  // A check's rows, and `row` that adds one.
  const table=()=>{
    const rows=[], row=(id,pass,text)=>rows.push({id,pass,text});
    return {rows,row};
  };
  const EXACT=1e-9, near=(a,b)=>Math.abs(a-b)<=EXACT;
  // The level select set to `key`, as a player's change.
  const setLevel=key=>{level.value=key;level.dispatchEvent(new Event('change'))};
  // Resolves with performance.now() when the game enters `phase`.
  const waitPhase=(phase,ms=30000)=>new Promise((resolve,reject)=>{
    const observer=new MutationObserver(()=>{
      if(game.phase===phase) {observer.disconnect();clearTimeout(timer);resolve(performance.now())}
    });
    const timer=setTimeout(()=>{observer.disconnect();reject(Error('No '+phase+' phase'))},ms);
    observer.observe(park,{attributes:true,attributeFilter:['data-phase']});
  });
  // Every hitter.pose call (the one animatePitch makes in its frame) as [performance.now(), clip t], until restore().
  // Each call goes on whole: without the ease he would jump to his stance, and R17 would never see him on his way back.
  const logPoses=()=>{
    const log=[], pose=hitter.pose;
    hitter.pose=(t,...ease)=>{log.push([performance.now(),t]);pose(t,...ease)};
    return {log,restore:()=>{hitter.pose=pose}};
  };
  // Waits on display frames, at most `ms`, for a logged pose at clip t >= `t` at or after `from`; returns it or null.
  const untilPose=async(log,from,t,ms)=>{
    const end=performance.now()+ms, find=()=>log.find(([at,c])=>at>=from&&c>=t);
    while(!find() && performance.now()<end) await new Promise(requestAnimationFrame);
    return find()??null;
  };
  // The largest clip t posed at or after `from`, once the contact pose has shown (or a second has passed).
  const peakAfter=async(log,from)=>{
    await untilPose(log,from,SWING_CONTACT,1000);
    return Math.max(...log.filter(([at])=>at>=from).map(([,t])=>t));
  };
  // A pitch from startPitch, made the level's fastball down the middle before its release.
  const startMiddle=()=>{
    startPitch();
    return Object.assign(game.pitch,{type:PITCH_TYPES[0],speed:proof.FASTBALL_MPH,x:0,y:0,inZone:true});
  };
  // The check's own pitch of `type` at the Count's (x, y), from the hand at the release frame (as selectLevel throws).
  const throwAt=(x,y,type=PITCH_TYPES[0])=>{
    delivery.pose(RELEASE);
    return throwPitch({type,x,y,speed:proof.FASTBALL_MPH*type.speedRatio},delivery.inHand(RELEASE));
  };
  // The distance from `at` to the axis of a bat, as a batLine() gives it.
  const offLine=(at,{knob,dir})=>{
    const d=at.clone().sub(knob);
    return d.addScaledVector(dir,-d.dot(dir)).length();
  };
  // On the hidden skeleton: a hand's knuckles, and how far they are off its bat (batLine first brings the world
  // matrices up to date).
  const knuckles=side=>W(hitter.bones[side+'HandPinky1']).add(W(hitter.bones[side+'HandIndex1'])).multiplyScalar(.5);
  const offAxis=side=>{
    const line=hitter.batLine();
    return offLine(knuckles(side),line);
  };
  // On the figure that is seen: how far a palm is off the drawn bat, and the most it may be up to contact (A4 of the
  // new batter's sheet), m.
  const palmOff=side=>offLine(hitter.drawn.palms()[side],hitter.drawn.batLine());
  const PALM_OFF_MAX_M=.005;
  // Every mesh under `root` drawn with `material`; returns the undo.
  const paint=(root,material)=>{
    const old=new Map();
    root.traverse(o=>{if(o.isMesh){old.set(o,o.material);o.material=material}});
    return ()=>old.forEach((m,o)=>o.material=m);
  };
  // The px lit red above LIT_RED in a render of `shown` alone, and their box (pix.lit).
  const LIT_RED=60;
  const lit=shown=>pix.lit(shown,LIT_RED,true);
  // The hands' close camera from CROP_DIRS[i] (tried in this order): at the drawn palms' midpoint plus the direction,
  // CLOSE_M body-scaled meters out, looking at the midpoint, its `up` as listed (-Z for the one from above).
  const CROP_PX=80, CROP_RATIO=8, CLOSE_M=.9;
  const CROP_DIRS=[{dir:[1,.3,0],up:[0,1,0]},{dir:[0,.3,-1],up:[0,1,0]},{dir:[-1,.3,0],up:[0,1,0]},
    {dir:[0,1,.2],up:[0,0,-1]}];
  const cropCamera=i=>{
    const {Left,Right}=hitter.drawn.palms(), at=Left.add(Right).multiplyScalar(.5), crop=new THREE.PerspectiveCamera(35,1,.01,20);
    crop.position.copy(at).addScaledVector(new THREE.Vector3(...CROP_DIRS[i].dir).normalize(),CLOSE_M*hitter.body.scale.x);
    crop.up.set(...CROP_DIRS[i].up);
    crop.lookAt(at);
    crop.updateMatrixWorld();
    return crop;
  };
  // A ray meets a mesh that is switched off too: whether `o` and all it hangs in are on.
  const switchedOn=o=>{
    for(;o;o=o.parent) if(!o.visible) return false;
    return true;
  };
  // Per direction, whether each drawn hand is visible: the first thing seen of him that a ray from the close camera to
  // the hand's palm meets is carried by that hand's wrist or by a finger of it.
  const HAND_JOINT=/^(?:wrist|(?:thumb|index|middle|ring|pinky)\d)\.([LR])$/;
  const handsSight=()=>{
    hitter.body.updateMatrixWorld(true);
    const ray=new THREE.Raycaster(), palms=hitter.drawn.palms();
    return CROP_DIRS.map(({dir},i)=>{
      const {position}=cropCamera(i), seen={dir};
      for(const side of ['Right','Left']) {
        ray.set(position,palms[side].clone().sub(position).normalize());
        const hit=ray.intersectObject(hitter.body,true).find(h=>switchedOn(h.object));
        // jointOf gives null for the bat.
        const joint=hit?hitter.drawn.jointOf(hit):null;
        seen[side]=joint?.match(HAND_JOINT)?.[1]===side[0];
      }
      return seen;
    });
  };
  // The close crop from CROP_DIRS[i], CROP_PX * CROP_RATIO px square, as a PNG's base64; the buffer is put back.
  const handsCrop=i=>{
    const rect=renderer.domElement.getBoundingClientRect(), ratio=renderer.getPixelRatio(), crop=cropCamera(i);
    renderer.setDrawingBufferSize(CROP_PX,CROP_PX,CROP_RATIO);
    renderer.render(scene,crop);
    const data=renderer.domElement.toDataURL().split(',')[1];
    renderer.setDrawingBufferSize(rect.width,rect.height,ratio);
    return data;
  };
  window.rig={tap:kit.tap,waitPhase,logPoses,untilPose,peakAfter,startMiddle,throwAt,knuckles,offAxis,palmOff,
    PALM_OFF_MAX_M,paint,lit,handsSight,handsCrop,W,table,EXACT,near,setLevel};
}
// The page expressions that install `window.pix`, and `window.pix` (when absent) then `window.rig`.
const PIX_INSTALL='('+installPix.toString()+')()', RIG_INSTALL=PIX_INSTALL+';('+rigHelpers.toString()+')()';
// The pitch clock under the check's control (`window.kit`), installed by `go` on every proof page: `stop` cancels the
// page's frame loop, `step` runs one frame at pitch clock `ms` and stops again, and `sim` plays the next pitch with
// no flight: the call (`inZone`) and the swing given, then the page's own result, thrown at `place` (the Count's x and y) when one is
// given; `madeSwing` makes such a swing, a Tin League contact result of one kind. `finish` steps the clock past the
// current pitch's end (the play's end, or 200 ms past the plate), on the slow clock too. `tap` is the one way a check swings.
function pageKit() {
  const stop=()=>cancelAnimationFrame(proof.game.frame);
  // A page from before v59 (flame-pics.mjs's v56) has no controls setting: it only taps.
  const holding=()=>document.getElementById('batting-controls')?.value==='hold';
  const step=ms=>{
    const {game}=proof, winding=game.phase==='windup';
    stop(); proof.animatePitch(ms); stop();
    // Keep a stepped release on the same clock as its windup so a long synthetic hold can start there.
    if(winding && game.phase==='flight' && (document.body.dataset.game==='live' || holding())) game.pitch.releaseAt=game.pitch.frameAt=ms;
  };
  const sim=(inZone,swing=null,place=null)=>{
    const {game,throwPitch,delivery,RELEASE,finishPitch}=proof;
    action.click();stop();
    const pitch=throwPitch(Object.assign(game.pitch,place),delivery.inHand(RELEASE));
    pitch.inZone=inZone;
    game.swing=swing ? {point:pitch.crossing,aimIn:0,...swing} : null;
    game.play=null;
    finishPitch();
  };
  const madeSwing=(kind,hit=false,dt_ms=-12,timing_miss=false)=>
    ({timingMs:dt_ms,bestMs:0,aimIn:0,contact:{kind,contact:hit,dt_ms,timing_miss,oval:{shape:{tilt:0}},u:{x:0},off_y:0}});
  // The pitch clock past the current pitch's end: its play's end, or 200 ms past the plate with no play.
  // The 1e-6 ms keeps contact itself (s 0) from rounding to just before it when the pitch is slowed.
  const playStamp=(p,contact,s)=>p.releaseAt+1000*(contact*p.stretch+s)+1e-6;
  const finish=()=>{
    const p=proof.game.pitch, play=proof.game.play;
    step((play?playStamp(p,play.t_contact,play.t_end-play.t_contact):p.releaseAt+p.stretch*(p.flightMs+200))+1);
  };
  // One finger's event in the field: `type` at (x, y) CSS px, at page time `stamp`.
  const finger=(type,x,y,stamp)=>{
    const box=field.getBoundingClientRect();
    const e=new PointerEvent(type,{isPrimary:true,pointerType:'touch',button:0,clientX:box.left+x,clientY:box.top+y,bubbles:true,cancelable:true});
    Object.defineProperty(e,'timeStamp',{value:stamp});
    field.setPointerCapture=()=>{};   // the browser captures only a pointer it made itself
    field.dispatchEvent(e);
  };
  // A player's swing at page time `stamp`. With Hold and release the press starts `held` ms earlier at `from`.
  const tap=(x,y,stamp=performance.now(),held=300,from=[x,y])=>{
    const hold=holding();
    finger('pointerdown',...(hold?from:[x,y]),hold?stamp-held:stamp);
    if(hold && (from[0]!==x || from[1]!==y)) finger('pointermove',x,y,stamp);
    finger('pointerup',x,y,hold?stamp:stamp+held);
    return stamp;
  };
  // The height of the field's box on the page and the height it was last drawn at, CSS px. `screen` gives places in the drawn one.
  const fieldHeights=()=>{
    const {THREE,camera,screen}=proof, point=new THREE.Vector3(0,1,0), {y}=point.clone().project(camera);
    return {box:field.getBoundingClientRect().height,drawn:2*screen(point).y/(1-y)};
  };
  window.kit={stop,step,sim,madeSwing,finish,playStamp,finger,tap,fieldHeights};
}
const KIT_INSTALL='('+pageKit.toString()+')()';
// swing-rig pure rows: R1-R5 and R8 on the page's swingClipTime `f`, and R12u on the arm IK's elbowTarget.
function rigPure() {
  const {THREE,swingClipTime:f,elbowTarget,delivery,fastballMs,RELEASE,LOAD_START,LOAD_LEAD_S,SWING_LOAD,SWING_CONTACT,WHIP_S,
    CONTACT_POSE_MS,DISPLAY_HZ,LATE_TAP_MS}=proof;
  const {EXACT,near}=rig, {rows,row}=rig.table(), s=x=>x.toFixed(6);
  const margin=1000*(RELEASE-LOAD_START-SWING_LOAD);
  row('R1',margin>0&&near(f(RELEASE),SWING_LOAD),'load margin '+margin.toFixed(3)+' ms (LOAD_LEAD_S '+
    (1000*LOAD_LEAD_S).toFixed(1)+' ms); f(RELEASE) '+s(f(RELEASE))+', SWING_LOAD '+s(SWING_LOAD));
  row('R2',near(f(LOAD_START-.001),0)&&near(f(LOAD_START+.3),.3),
    'f(LOAD_START-.001) '+s(f(LOAD_START-.001))+', f(LOAD_START+.3) '+s(f(LOAD_START+.3)));
  // The taps of R3, R4 and R8: the release, 0.2 s after it, the middle fastball on time, the latest tap, one in the load.
  const taps=[['release',RELEASE],['release+0.2',RELEASE+.2],['on time',RELEASE+fastballMs/1000],
    ['latest',RELEASE+(fastballMs+LATE_TAP_MS-CONTACT_POSE_MS)/1000],['in the load',LOAD_START+.3]];
  // R3: on a DISPLAY_HZ frame grid at PHASES phases, the first frame that shows the contact pose after each tap
  // (searched for at most 10 s of frames).
  const PHASES=10, frame=1/DISPLAY_HZ;
  let worst=-Infinity, worstAt='';
  for(const [name,tap] of taps) for(let k=0;k<PHASES;k++) {
    const first=Math.ceil(tap/frame-k/PHASES);
    let n=first;
    while(n<first+10*DISPLAY_HZ && f((n+k/PHASES)*frame,tap)<SWING_CONTACT) n++;
    const ms=1000*((n+k/PHASES)*frame-tap);
    if(ms>worst) {worst=ms;worstAt=name+', phase '+k}
  }
  row('R3',worst<=CONTACT_POSE_MS+1e-6,'worst tap to the contact pose '+worst.toFixed(3)+' ms ('+worstAt+
    '; gate '+CONTACT_POSE_MS+' ms)');
  let off=0;
  for(const [,tap] of taps) off=Math.max(off,Math.abs(f(tap+WHIP_S+.2,tap)-f(tap+WHIP_S,tap)-.2));
  row('R4',off<=EXACT,'f(tap+WHIP_S+0.2)-f(tap+WHIP_S) is off 0.2 s by at most '+off.toExponential(2)+' over '+
    taps.length+' taps');
  row('R5',near(f(RELEASE+2),SWING_LOAD),'f(RELEASE+2) '+s(f(RELEASE+2)));
  // R8: f on a 1 ms grid from 0 to the pitcher's clip end, for every tap: never down, never up faster than the whip.
  const most=SWING_CONTACT/WHIP_S*.001;
  let steps=0, violations=0, firstBad='';
  for(const [name,tap] of taps) {
    let last=f(0,tap);
    for(let i=1;i<=Math.ceil(1000*delivery.duration);i++) {
      const now=f(i/1000,tap), step=now-last;
      steps++;
      if(step<-EXACT || step>most+EXACT) {violations++;firstBad||=name+' at '+i+' ms: '+step.toExponential(3)}
      last=now;
    }
  }
  row('R8',violations===0,violations+' violations in '+steps+' steps (largest step allowed '+most.toExponential(3)+
    ' s)'+(firstBad?'; first '+firstBad:''));
  // R12u: arm_ik.gd elbow_target's fallbacks and early return (shoulder at the origin, upper arm .3, forearm .25).
  const V=(x,y,z)=>new THREE.Vector3(x,y,z), O=V(0,0,0), show=e=>'('+e.toArray().map(x=>x.toFixed(4)).join(', ')+')';
  const a=elbowTarget(O,V(0,0,-.4),V(0,0,-1),.3,.25);
  row('R12u-a',a.x>.05&&Math.abs(a.y)<EXACT,'pole along the arm, the dir x UP fallback: elbow '+show(a));
  const b=elbowTarget(O,V(0,.4,0),V(0,1,0),.3,.25);
  row('R12u-b',b.z<-.05&&Math.abs(b.x)<EXACT,'arm and pole straight up, the dir x RIGHT fallback: elbow '+show(b));
  const c=elbowTarget(O,O,V(0,0,-1),.3,.25);
  row('R12u-c',c.distanceTo(V(0,-.3,0))<EXACT,'target on the shoulder: elbow '+show(c)+', expected (0, -0.3, 0)');
  return rows;
}
// swing-rig live rows: real pitches (startPitch and the page's rAF loop), taps as a player's finger, every batter
// pose call logged as [performance.now(), clip t].
async function rigLive(missEarlyMs) {
  const {game,hitter,nextAtBat,screen,SWING_LOAD,SWING_CONTACT,CONTACT_POSE_MS}=proof;
  const {tap,waitPhase,logPoses,untilPose,peakAfter,startMiddle,near}=rig, {rows,row}=rig.table();
  const ms=x=>x.toFixed(1), clipT=e=>e?e[1].toFixed(6):'none';
  const SLOW=4;  // the Slow x4 button
  const {log,restore}=logPoses();
  // A tap whose judged contact (the tap plus CONTACT_POSE_MS) is `early` ms of pitch clock before the pitch's plate
  // crossing; returns the tap's time.
  const tapAhead=async(p,early)=>{
    await new Promise(resolve=>setTimeout(resolve,
      Math.max(0,p.releaseAt+p.stretch*(p.flightMs-early-CONTACT_POSE_MS)-performance.now())));
    const pos=screen(p.crossing);
    return tap(pos.x,pos.y);
  };
  // Wall ms from the tap to the first pose at the contact frame, and the gaps between the pose calls from the last
  // one before the tap to the one after that pose.
  const whipped=async tapAt=>{
    const hit=await untilPose(log,tapAt,SWING_CONTACT,3000);
    if(!hit) return null;
    await untilPose(log,hit[0]+1e-6,0,1000);
    const i=log.indexOf(hit), j=Math.max(0,log.findLastIndex(([at])=>at<tapAt));
    const gaps=log.slice(j,i+2).map(([at],k,a)=>k?at-a[k-1][0]:0).slice(1);
    return {ms:hit[0]-tapAt,gaps,text:ms(hit[0]-tapAt)+' wall ms (pose-call gaps '+gaps.map(ms).join(', ')+' ms)'};
  };
  // R17: once the page stops drawing, the batter stands as the next at-bat poses him (which this starts), within .01 rad.
  // Each frame of the stance leaves the top arm's quaternions a little shorter, and angleTo reads a short one as a turn
  // (NOTES-tests.md): so they are compared at length 1.
  const backInStance=async what=>{
    for(const stop=performance.now()+6000; game.frame && performance.now()<stop;) await new Promise(requestAnimationFrame);
    const turns=()=>hitter.snapshot().map(bone=>bone.quaternion.normalize());
    const stopped=!game.frame, left=turns();
    nextAtBat();
    const off=Math.max(...turns().map((turn,i)=>turn.angleTo(left[i])));
    row('R17',stopped&&off<.01,what+': '+(stopped?'worst bone '+off.toExponential(2)+' rad off the stance':
      'still drawing after 6 s'));
  };
  try {
    // R1live, R5live: an untouched pitch.
    let p=startMiddle();
    await waitPhase('review');
    const released=log.find(([at])=>at>=p.releaseAt);
    // The last pose of the hold: the clip goes to 0 when he starts back to the stance.
    const last=log.findLast(([,clip])=>clip>0);
    row('R1live',!!released&&near(released[1],SWING_LOAD),'first pose call after the release: clip t '+clipT(released));
    row('R5live',near(last[1],SWING_LOAD),'last pose call before he relaxes: clip t '+clipT(last));
    await backInStance('a take');
    // R6: nextAtBat poses the stance, and so does the next pitch's first frame.
    let from=log.length;
    nextAtBat();
    const reset=log[from];
    row('R6',!!reset&&near(reset[1],0),'nextAtBat: pose call clip t '+clipT(reset));
    from=log.length;
    p=startMiddle();
    const first=log[from];
    row('R6',!!first&&near(first[1],0),'startPitch: first frame pose call clip t '+clipT(first));
    // R3live: that pitch tapped on time at 1x (reported).
    await waitPhase('flight');
    let tapAt=await tapAhead(p,0), swung=!!game.swing, w=await whipped(tapAt);
    nextAtBat();
    row('R3live',swung&&!!w,!swung?'the tap missed the pitch':w?'tap to the first contact pose '+w.text+', reported':
      'no contact pose within 3 s');
    // R7: Slow x4 through the Slow button, tapped on time: the bat reaches the contact pose as it meets the ball
    // (the New hitting, which `go` opens), so the wall time is the pitch's stretch times the tap to that moment.
    const slowButton=document.getElementById('slow');
    slowButton.click();
    p=startMiddle();
    await waitPhase('flight');
    tapAt=await tapAhead(p,0);
    const {swing}=game;
    swung=!!swing?.contact.contact;
    w=await whipped(tapAt);
    nextAtBat();
    slowButton.click();
    const want=swung?p.stretch*(1000*swing.contact.t_contact-swing.tapMs):NaN, gap=w?Math.max(...w.gaps):NaN;
    row('R7',p.stretch===SLOW/proof.L.speedShare&&swung&&!!w&&Math.abs(w.ms-want)<=gap,'stretch '+p.stretch+', '+(swung?'':'tap missed, ')+
      (w?'tap to the first contact pose '+w.text+'; expected '+ms(want)+' +- '+ms(gap)+' ms':'no contact pose within 3 s')+
      '; Slow back off: '+slowButton.getAttribute('aria-pressed'));
    // R16: a swinging strike (playPitch's miss, missEarlyMs early) whips the same.
    p=startMiddle();
    await waitPhase('flight');
    const review=waitPhase('review');
    tapAt=await tapAhead(p,missEarlyMs);
    const kind=game.swing?.contact.kind;
    row('R16pre',kind==='swinging_strike','tapped '+missEarlyMs+' ms early: contact kind '+kind);
    await review;
    const most=await peakAfter(log,tapAt);
    row('R16',most>=SWING_CONTACT,'largest pose-call clip t after the tap '+most.toFixed(4)+' s (SWING_CONTACT '+
      SWING_CONTACT.toFixed(4)+' s)');
    await backInStance('a swing');
  } finally {
    restore();
  }
  return rows;
}
// swing-rig rows per level. On the figure that is seen: R9 and R9g (the sweet spot to the ball), R10 (the bat's
// angle), R11 (the bottom palm) and R12 (the top palm). On the hidden skeleton that turns it: R12i, R12r and R12p (the
// top arm) and R15 (the swing ends before the pitcher's clip).
function rigLevels(U_OFFSET_FRAMES) {
  const {TL,hitter,delivery,pitchAt,RELEASE,SWING_HZ,SWING_LOAD,SWING_CONTACT,WHIP_S,
    LATE_TAP_MS,TOP_HAND_MAX_REACH,CONTACT_POSE_MS}=proof;
  const {throwAt,knuckles,offAxis,palmOff,PALM_OFF_MAX_M,W,setLevel}=rig, B=hitter.bones, {rows,row}=rig.table();
  const N=Math.round(hitter.duration*SWING_HZ), CONTACT_N=Math.round(SWING_CONTACT*SWING_HZ);
  // Frame n's clip time t, and the time u posed before it.
  const at=n=>[n/SWING_HZ,((n+U_OFFSET_FRAMES)%N)/SWING_HZ];
  const armQ=()=>[B.RightArm.quaternion.clone(),B.RightForeArm.quaternion.clone()];
  const apart=(a,b)=>Math.max(a[0].angleTo(b[0]),a[1].angleTo(b[1]));
  const VBA_BAND_DEG=15, CELL=2/3, cells=[-CELL,0,CELL];
  for(const key of ['mlb']) {
    setLevel(key);
    // R9, R9g: the batter at the contact frame of his middle placement; each ball where the check's own pitch crosses.
    const balls=cells.map(y=>cells.map(x=>{const p=throwAt(x,y);return pitchAt(p,p.flightMs)}));
    hitter.pose(SWING_CONTACT);
    const line=hitter.drawn.batLine(), cm=balls.map(r=>r.map(ball=>100*line.sweet.distanceTo(ball)));
    row('R9',cm[1][1]<=10,key+': sweet spot to the middle ball '+(cm[1][1]/100).toFixed(3)+' m');
    row('R9g',true,key+' cm, rows y -2/3, 0, +2/3, columns x -2/3, 0, +2/3: '+
      cm.map(r=>r.map(d=>d.toFixed(1)).join(' ')).join(' | ')+' (reported)');
    const vba=Math.asin(line.dir.y)*180/Math.PI;
    row('R10',Math.abs(vba-TL.Launch.VBA_LEAGUE)<=VBA_BAND_DEG,key+': bat '+vba.toFixed(1)+' deg (VBA_LEAGUE '+
      TL.Launch.VBA_LEAGUE+' +- '+VBA_BAND_DEG+')');
    // R11: the bottom palm on the bat's axis.
    const times=[0,.3,SWING_LOAD,(SWING_LOAD+SWING_CONTACT)/2,SWING_CONTACT,1,hitter.duration];
    const bottom=times.map(t=>{hitter.pose(t);return palmOff('Left')});
    row('R11',Math.max(...bottom)<=PALM_OFF_MAX_M,key+': bottom palm to the bat axis at clip t '+
      times.map(t=>t.toFixed(4)).join(' / ')+': '+bottom.map(d=>d.toFixed(4)).join(' ')+' m');
    // R12: every frame in order; the top palm to the axis up to the contact frame, and, reported, in the later frames
    // where the hidden top hand lets go.
    let worst=0, worstN=0, reach=0, letGo=0, letGoWorst=0;
    for(let n=0;n<=N;n++) {
      hitter.pose(n/SWING_HZ);
      const d=palmOff('Right');
      if(n<=CONTACT_N) {
        if(d>worst) {worst=d;worstN=n}
        reach=Math.max(reach,hitter.topHand.frac);
      }
      if(hitter.topHand.released) {letGo++;letGoWorst=Math.max(letGoWorst,d)}
    }
    row('R12',worst<=PALM_OFF_MAX_M,key+': top palm to the bat axis, frames 0-'+CONTACT_N+', worst '+worst.toFixed(4)+
      ' m at '+worstN+' (hidden arm\'s largest reach '+reach.toFixed(3)+', TOP_HAND_MAX_REACH '+TOP_HAND_MAX_REACH+
      '); in the '+letGo+' frames where the hidden hand lets go, worst '+letGoWorst.toFixed(4)+' m');
    // R12i: a pose repeated at the same clip time (the live hold) does not move the top arm.
    let drift=0, driftN=0;
    for(const n of [0,81,97,110,130]) {
      const [t,u]=at(n);
      hitter.pose(u);
      hitter.pose(t);
      const once=armQ();
      hitter.pose(t);
      const d=apart(once,armQ());
      if(d>=drift) {drift=d;driftN=n}
    }
    row('R12i',drift<=.002,key+': a repeated pose turns the top arm at most '+drift.toExponential(2)+' rad (frame '+
      driftN+')');
    // R12r, R12p: every frame after another time, the clip's arm first (clipPose), then the IK'd one (pose).
    // R12p's target is the capture's top grip along the bat, read on the clip at the load frame.
    hitter.clipPose(SWING_CONTACT);
    hitter.clipPose(SWING_LOAD);
    const loadBat=hitter.batLine(), grip=knuckles('Right').sub(loadBat.knob).dot(loadBat.dir);
    let releasedCount=0, drivenCount=0, worstReleased=0, worstDriven=0, hipMin=Infinity;
    const bad=[], wrongSide=[];
    for(let n=0;n<=N;n++) {
      const [t,u]=at(n);
      hitter.clipPose(u);
      hitter.clipPose(t);
      const clip=armQ();
      hitter.pose(u);
      hitter.pose(t);
      if(hitter.topHand.released) {
        releasedCount++;
        const a=apart(clip,armQ());
        worstReleased=Math.max(worstReleased,a);
        if(a>.002) bad.push(n+' released arm '+a.toExponential(2)+' rad');
        continue;
      }
      drivenCount++;
      const d=offAxis('Right');
      worstDriven=Math.max(worstDriven,d);
      if(d>.001) bad.push(n+' driven '+d.toExponential(2)+' m');
      // R12p: the elbow on the hip's side of the shoulder-to-target line.
      const {knob,dir}=hitter.batLine(), shoulder=W(B.RightArm), elbow=W(B.RightForeArm);
      const along=knob.addScaledVector(dir,grip).sub(shoulder).normalize();
      const proj=shoulder.clone().addScaledVector(along,elbow.clone().sub(shoulder).dot(along));
      const hips=W(B.Hips).sub(proj);
      const side=elbow.sub(proj).dot(hips.addScaledVector(along,-hips.dot(along)));
      hipMin=Math.min(hipMin,side);
      if(side<=0) wrongSide.push(n);
    }
    row('R12r',!bad.length&&releasedCount>0,key+': '+releasedCount+' released, worst released vs clip '+
      worstReleased.toExponential(2)+' rad; '+drivenCount+' driven, worst off the axis '+worstDriven.toExponential(2)+
      ' m; violations '+bad.length+(bad.length?' ('+bad.slice(0,6).join(', ')+')':''));
    row('R12p',!wrongSide.length&&drivenCount>0,key+': elbow on the hip side on '+(drivenCount-wrongSide.length)+' of '+
      drivenCount+' driven frames, min '+hipMin.toExponential(3)+' m^2'+
      (wrongSide.length?'; wrong side at '+wrongSide.slice(0,10).join(' '):''));
    // R15: the latest tap on the level's slowest pitch; the swing's clip ends before the pitcher's.
    const slowest=proof.PITCH_TYPES.reduce((a,b)=>b.speedRatio<a.speedRatio?b:a);
    const q=throwAt(0,0,slowest),
      end=RELEASE+(q.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)/1000+WHIP_S+hitter.duration-SWING_CONTACT;
    row('R15',end<delivery.duration,key+': '+slowest.name+' '+q.speed.toFixed(1)+' mph tapped last, the swing ends at '+
      end.toFixed(3)+' s of pitch clock, the pitcher\'s clip at '+delivery.duration.toFixed(3)+' s (margin '+
      (delivery.duration-end).toFixed(3)+' s)');
  }
  setLevel('hs');
  return rows;
}
// swing-rig rows on every ready-made body, each saved as the player's own and put on: C4 (both palms on the drawn bat
// from the stance to contact, and its sweet spot at contact as high as the hidden bat's, which no body moves) and, on
// the tallest and the shortest, C22 (the turf's shadow of each foot lies in the middle of the shoe drawn there).
async function rigBodies() {
  const {THREE,hitter,turf,dressPlayer,poseBatter,SWING_HZ,SWING_CONTACT}=proof;
  const {palmOff,PALM_OFF_MAX_M}=rig, {rows,row}=rig.table(), mm=m=>(1000*m).toFixed(1);
  const {PRESETS,DEFAULT_LOOK,SAVE_KEY,SAVE_VERSION,toText}=await import(new URL('player/player.mjs',document.baseURI).href);
  const SWEET_OFF_MAX_M=.01, CONTACT_N=Math.round(SWING_CONTACT*SWING_HZ);
  const dress=preset=>{
    const look=toText({...DEFAULT_LOOK,preset,sizes:{}});
    localStorage.setItem(SAVE_KEY,JSON.stringify({version:SAVE_VERSION,active:preset,
      players:[{id:preset,name:preset,number:1,bats:'R',look}]}));
    dressPlayer();
    if(document.body.dataset.playerFrom!=='save') throw Error(preset+' is not worn: '+document.body.dataset.playerFrom);
  };
  const c4=preset=>{
    let worst=0;
    for(let n=0;n<=CONTACT_N;n++) {
      hitter.pose(n/SWING_HZ);
      worst=Math.max(worst,palmOff('Left'),palmOff('Right'));
    }
    hitter.pose(SWING_CONTACT);
    const high=hitter.drawn.batLine().sweet.y-hitter.batLine().sweet.y;
    row('C4',worst<=PALM_OFF_MAX_M&&Math.abs(high)<=SWEET_OFF_MAX_M,preset+': palms to the drawn bat, frames 0-'+
      CONTACT_N+', worst '+mm(worst)+' mm; sweet spot at contact '+mm(high)+' mm above its height (short by '+
      mm(hitter.drawn.short)+' mm)');
  };
  // Both feet are flat in the stance: what a shoe draws lower than SHOE_M is its outline.
  const SHOE_M=.06, SHADOW_OFF_MAX_M=.03;
  const c22=preset=>{
    poseBatter(0);
    hitter.body.updateMatrixWorld(true);
    let mesh=null;
    hitter.drawn.group.traverse(o=>{if(o.isSkinnedMesh) mesh=o});
    const shoes={L:[],R:[]};
    for(let a=0;a<mesh.geometry.attributes.position.count;a+=3) {
      const side=hitter.drawn.jointOf({object:mesh,face:{a,b:a+1,c:a+2}})?.match(/^(?:ankle|toe)\.([LR])$/)?.[1];
      if(!side) continue;
      for(const n of [a,a+1,a+2]) {
        const p=mesh.getVertexPosition(n,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
        if(p.y<SHOE_M) shoes[side].push(p);
      }
    }
    for(const [side,foot] of [['L','leadFoot'],['R','rearFoot']]) {
      const {x,y,z:cos,w:sin}=turf.uniforms[foot].value, middle=a=>(Math.min(...a)+Math.max(...a))/2;
      const along=middle(shoes[side].map(p=>(p.x-x)*cos+(-p.z-y)*sin)), across=middle(shoes[side].map(p=>(-p.z-y)*cos-(p.x-x)*sin));
      row('C22',Math.hypot(along,across)<=SHADOW_OFF_MAX_M,preset+': the middle of the '+foot+' shoe ('+shoes[side].length+
        ' corners) is '+mm(along)+' mm ahead of its shadow and '+mm(across)+' mm beside it');
    }
  };
  const kept=localStorage.getItem(SAVE_KEY);
  try {
    for(const {value:preset} of PRESETS) {
      dress(preset);
      c4(preset);
      if(preset==='tall'||preset==='short') c22(preset);
    }
  } finally {
    if(kept===null) localStorage.removeItem(SAVE_KEY);
    else localStorage.setItem(SAVE_KEY,kept);
    dressPlayer();
  }
  return rows;
}
// swing-rig R13 at this window size: view A, every level, the 3 types over two pitch sets (plan-7 R13), every
// DISPLAY_HZ frame from the release to the last tap. The batter (posed at f(td), no tap) drawn black must hide none
// of a GATED pitch's ball (white) and none of the zone frame (its own shader) on either set; the high-inside
// corner's hidden ball px are reported (R13corner, with its worst frame for the shot). Also the whip frames of an
// on-time middle tap, reported. `pitchBox`: v7's largest |x| and |y| of a pitch ({maxX, maxY}, Count units; call C4).
function rigView(pitchBox) {
  const {THREE,hitter,baseball,frame,camera,renderer,selectCamera,nextAtBat,swingClipTime:f,pitchAt,
    PITCH_TYPES,RELEASE,LATE_TAP_MS,DISPLAY_HZ,WHIP_S}=proof;
  const {throwAt,paint,lit,setLevel}=rig, {rows,row}=rig.table(), size=innerWidth+'x'+innerHeight;
  const black=new THREE.MeshBasicMaterial({color:0}), white=new THREE.MeshBasicMaterial({color:0xffffff});
  const radius=baseball.geometry.parameters.radius*baseball.scale.x, EDGE_PX=2;
  const boxText=b=>b?'x '+b.x0+'-'+b.x1+', y '+b.y0+'-'+b.y1:'none';
  // The R13 ruling (OVERNIGHT-CALLS.md "Swing: batter's hands in the catcher's view (R13)"): every pitch at or inside
  // |y| R13_GATE_Y is gated; the high-inside chase corner is reported (-maxX is the inside edge, negative y high).
  const R13_GATE_Y=1;
  const sets=[{gated:true,xs:[-pitchBox.maxX,-1.2,-1,-.8,0,1,pitchBox.maxX],ys:[-R13_GATE_Y,-.8,0,R13_GATE_Y]},
    {gated:false,xs:[-pitchBox.maxX,-1.2,-1,-.8],ys:[-1.1,-1.2,-1.4,-pitchBox.maxY]}];
  for(const key of ['mlb']) {
    setLevel(key);
    selectCamera('A');
    camera.updateMatrixWorld();
    const gl=renderer.getContext(), w=gl.drawingBufferWidth, h=gl.drawingBufferHeight;
    const focal=h/2/Math.tan(camera.fov*Math.PI/360);
    const undoBall=paint(baseball,white);
    // The batter at clip t: his mask's box (white, alone), the zone frame's lit px alone and with him black.
    const masks=new Map();
    let posed=null;
    const poseAt=t=>{
      if(t!==posed) {hitter.pose(t);posed=t}
      if(!masks.has(t)) {
        let undo=paint(hitter.body,white);
        const {box}=lit([hitter.body]);
        undo();
        undo=paint(hitter.body,black);
        const alone=lit([frame]).count, zone=alone-lit([frame,hitter.body]).count;
        undo();
        masks.set(t,{box,alone,zone});
      }
      return masks.get(t);
    };
    // The ball px he hides: lit px of the ball alone minus with him; null (0, no render) when the ball's screen
    // circle misses his box or the ball is behind the camera, unless `always`.
    const hidden=(m,always)=>{
      const c=baseball.position.clone().applyMatrix4(camera.matrixWorldInverse);
      if(!always) {
        if(!m.box || c.z>=0) return null;
        const ndc=baseball.position.clone().project(camera), r=radius*focal/-c.z+EDGE_PX;
        const x=(ndc.x+1)/2*w, y=(ndc.y+1)/2*h;
        if(x+r<m.box.x0 || x-r>m.box.x1 || y+r<m.box.y0 || y-r>m.box.y1) return null;
      }
      const undo=paint(hitter.body,black);
      const alone=lit([baseball]).count, covered=alone-lit([baseball,hitter.body]).count;
      undo();
      return covered;
    };
    let pitches=0, gatedPitches=0, frames=0, rendered=0, ballWorst=0, zoneWorst=0, cornerWorst=null;
    const errors=[], corner=new Map();
    for(const {gated,xs,ys} of sets) for(const type of PITCH_TYPES) for(const x of xs) for(const y of ys) {
      const p=throwAt(x,y,type);
      pitches++;
      if(gated) gatedPitches++;
      for(let n=0;1000*n/DISPLAY_HZ<=p.flightMs+LATE_TAP_MS;n++) {
        const ms=1000*n/DISPLAY_HZ, m=poseAt(f(RELEASE+ms/1000));
        baseball.position.copy(pitchAt(p,ms));
        frames++;
        const covered=hidden(m,false);
        if(covered!==null) rendered++;
        zoneWorst=Math.max(zoneWorst,m.zone);
        if(!covered) continue;
        if(gated) {ballWorst=Math.max(ballWorst,covered);continue}
        // A corner target's worst px (and its type) and its first and last hidden frame over the 3 types.
        const target=x+','+y, at=ms-p.flightMs, c=corner.get(target);
        if(!c) corner.set(target,{px:covered,type:type.name,first:at,last:at});
        else {
          if(covered>c.px) Object.assign(c,{px:covered,type:type.name});
          c.first=Math.min(c.first,at);c.last=Math.max(c.last,at);
        }
        if(covered>(cornerWorst?.px??0)) cornerWorst={px:covered,type:PITCH_TYPES.indexOf(type),x,y,ms};
      }
      // The ball alone lights px at the plate: the visibility walk did not hide it.
      baseball.position.copy(pitchAt(p,p.flightMs));
      if(!lit([baseball]).count) errors.push(type.name+' at '+x+', '+y+': the ball alone lit 0 px');
    }
    const flight=poseAt(f(RELEASE));
    // The whip after an on-time tap on the middle fastball, at 25/50/75/100 % (reported).
    const mid=throwAt(0,0), tapTd=RELEASE+mid.flightMs/1000, whip=[];
    for(const share of [.25,.5,.75,1]) {
      const m=poseAt(f(tapTd+share*WHIP_S,tapTd));
      baseball.position.copy(pitchAt(mid,mid.flightMs+1000*share*WHIP_S));
      whip.push(100*share+'%: ball '+hidden(m,true)+' px, zone '+m.zone+' px');
    }
    undoBall();
    const frameLit=[...new Set([...masks.values()].map(m=>m.alone))];
    if(frameLit.length!==1 || !frameLit[0]) errors.push('the zone frame alone lit '+frameLit.join(' / ')+' px');
    row('R13',!ballWorst&&!zoneWorst&&!errors.length,size+' '+key+': '+pitches+' pitches ('+gatedPitches+' gated |y| <= '+
      R13_GATE_Y+'), '+frames+' frames ('+rendered+' rendered; batter box '+boxText(flight.box)+
      '): gated ball px hidden worst '+ballWorst+', zone px hidden worst '+zoneWorst+' of '+frameLit.join(' / ')+
      (errors.length?'; '+errors.join('; '):''));
    const cornerText=[...corner].map(([target,c])=>target+': worst '+c.px+' px ('+c.type+'), hidden frames '+
      c.first.toFixed(1)+'..'+c.last.toFixed(1)+' ms from the plate');
    rows.push({id:'R13corner',pass:true,level:key,worst:cornerWorst,
      text:size+' '+key+', reported: '+(cornerText.join('; ')||'none')});
    row('R13whip',true,size+' '+key+', reported: '+whip.join('; '));
  }
  nextAtBat();
  return rows;
}
// A composed frame (plan-7 "Readings stated"): the pitcher and the ball on a middle fastball's clock at its plate
// crossing, the batter at f(td) (no tap); with `whip`, that share of the whip of an on-time tap later. `clip` poses
// the batter at that clip time instead; `showBall` false hides the ball. `at` ({type, x, y, ms}: R13corner's worst
// frame) composes that pitch of PITCH_TYPES[type] at `ms` after its release instead of the middle fastball's crossing.
function rigCompose(view,whip,showBall,clip,at) {
  const {hitter,baseball,pitchAt,swingClipTime:f,poseBatter,delivery,selectCamera,nextAtBat,render,PITCH_TYPES,RELEASE,
    WHIP_S}=proof;
  nextAtBat();
  selectCamera(view);
  const p=at?rig.throwAt(at.x,at.y,PITCH_TYPES[at.type]):rig.throwAt(0,0), tapTd=RELEASE+p.flightMs/1000;
  const td=at?RELEASE+at.ms/1000:tapTd+(whip??0)*WHIP_S;
  delivery.pose(td);
  poseBatter(td);
  if(whip!==null) hitter.pose(f(td,tapTd));
  if(clip!==null) hitter.pose(clip);
  baseball.visible=showBall;
  baseball.position.copy(pitchAt(p,1000*(td-RELEASE)));
  render();
}

// ==== strategy: plan-8's browser rows S1-S11 (S2 retired by v48), Tin League's pitcher in the page (SHEET-8); S14,
// his throw (SHEET-12; S12 and S13 retired by v48: they held tallies thrown at the old fixed target) ====
// Every expected value comes from strategy-cases.mjs (CASES), passed into the page as JSON; the page functions below
// run in the page and read only `proof`, `rig`, `kit` and their arguments.
// S8: pitch numbers made twice, on a 1-1 count after this history (plan-8 S8).
const S8_PITCHES=200, S8_KINDS=['four-seam'];
// S9: how far inside and outside each grown edge a point lies, Count units (plan-8 S9).
const S9_STEP=1e-6;
// S11: the balls taken before the walk (plan-8 S11: three, then a fourth walks).
const S11_BALLS=3;
// The shots (call C3): [balls, strikes, the band he throws for], and how many pitch numbers a shot may search.
const STRATEGY_SHOTS=[[0,2,'waste'],[1,2,'chase'],[3,0,'heart']], SHOT_SEARCH_MAX=1000;
// strategyRun's argument at level `key`, as JSON: every cell (a count and one of its histories, with the situation
// it must give) and the expected tables. kindShares is a node function, so its per-situation results go in.
function strategyCases(key) {
  const cells=CASES.COUNTS.flatMap((count,ci)=>{
    const [b,s]=count.split('-').map(Number);
    return CASES.histories(count).map(({name,kinds},h)=>({count,b,s,ci,h,history:name,kinds,
      situation:CASES.situationAfter(count,kinds)}));
  });
  const situations=[...new Set(Object.values(CASES.SITUATION).flat())];
  return JSON.stringify({cells,n:CASES.N_PER_CELL,kinds:CASES.PITCH_LIST[key],
    shares:Object.fromEntries(situations.map(s=>[s,CASES.kindShares(key,s)])),bands:CASES.BANDS,bandShares:CASES.BAND_SHARES,
    points:CASES.POINTS});
}
// S11 at level `key` from strategyAtBat's record: game.kinds holds the pitches' kinds in order, each pitch's situation
// is SITUATION's for its count (i balls) after the kinds before it, and the next at-bat's first pitch starts afresh.
function atBatRow(key,ab) {
  const kinds=ab.pitches.map(p=>p.kind), want=kinds.map((_,i)=>CASES.situationAfter(i+'-0',kinds.slice(0,i)));
  const first=CASES.situationAfter(CASES.COUNTS[0],[]);
  const pass=ab.pitches.length===S11_BALLS&&JSON.stringify(ab.kinds)===JSON.stringify(kinds)&&
    ab.pitches.every((p,i)=>p.situation===want[i])&&ab.next.situation===first&&ab.next.kinds===1;
  return {id:'S11',pass,text:key+': pitches '+ab.pitches.map((p,i)=>p.kind+' '+p.situation+' (want '+want[i]+')').join(', ')+
    '; game.kinds ['+ab.kinds.join(', ')+']; then '+ab.walk+'; the next at-bat\'s first pitch '+ab.next.situation+
    ' (want '+first+'), game.kinds length '+ab.next.kinds+' (want 1)'};
}
// One line of the strategy table: v7's mix row for the count (kind %, then the chance of aiming in the zone) beside
// the new kind % and in-call-zone %, pooled over the count's histories.
function tableLine(key,count,v7,now,kindOrder) {
  const pct=x=>(100*x/now.total).toFixed(1);
  return key.padEnd(5)+' '+count+' | v7 '+kindOrder.map((_,i)=>v7[i]).join(' / ')+', zone '+Math.round(100*v7.at(-1))+
    ' | new '+kindOrder.map(k=>pct(now.kinds[k]??0)).join(' / ')+', in call zone '+pct(now.inZone)+' ('+now.total+' pitches)';
}
// The `strategy` spec: per level (PITCH_LIST's order) S1-S9 and S11, printed; the table beside v7's mix, printed and
// written; S14 once; then the three shots at 13U, camera B. Throws at the end
// when any row failed.
async function strategySpec(testPage) {
  const failed=[], mix=keptV7('COUNT_MIX'), lines=[];
  // The row tally goes into the page as its source: one home, shared with pitch-check.mjs.
  const tallySource=tally.toString();
  let kindOrder=[];
  for(const key of ['mlb']) {
    await go(testPage+'?level='+key+'&seed=strategy');
    // rig's row table and its EXACT tolerance (S6).
    await evaluate(RIG_INSTALL);
    const level=JSON.stringify(key);
    const run=await evaluate('('+strategyRun.toString()+')('+strategyCases(key)+','+level+','+tallySource+','+pitchPlace.toString()+')');
    printRows(run.rows,failed,' '+key);
    console.log('Strategy tallies '+key,JSON.stringify(run.tallies));
    printRows([await evaluate('('+strategyRepeat.toString()+')('+level+','+S8_PITCHES+','+JSON.stringify(S8_KINDS)+','+
      tallySource+')')],failed,' '+key);
    printRows([await evaluate('('+strategyEdges.toString()+')('+level+','+CASES.BALL_R_M+','+S9_STEP+','+tallySource+')')],
      failed,' '+key);
    printRows([atBatRow(key,await evaluate('('+strategyAtBat.toString()+')('+S11_BALLS+')'))],failed,' '+key);
    kindOrder=run.kindOrder;
    lines.push(...CASES.COUNTS.map(count=>tableLine(key,count,mix[count],run.table[count],kindOrder)));
  }
  lines.unshift('level count | v7 mix % '+kindOrder.join(' / ')+', zone (its chance of aiming in the zone, %) | new % '+
    kindOrder.join(' / ')+', in call zone % (pooled over the count\'s histories)');
  console.log(lines.join('\n'));
  writeOut('.proof-8/strategy-table.txt',lines.join('\n')+'\n');
  await go(testPage+'?level=mlb&seed='+CASES.PITCHER_SEED);
  await evaluate(RIG_INSTALL);
  printRows(await evaluate('('+strategyPitcher.toString()+')('+CASES.PITCHER_AT_BATS+','+CASES.PITCHER_MEASURE_LI+')'),failed);
  for(const [b,s,band] of STRATEGY_SHOTS) {
    const name='strategy-'+b+'-'+s+'-'+band;
    await go(testPage+'?level=13u&cam=B&seed=strategy');
    const info=await evaluate('('+strategyShot.toString()+')('+b+','+s+','+JSON.stringify(band)+','+SHOT_SEARCH_MAX+
      ','+pitchPlace.toString()+')');
    await shot(name);
    console.log(name,JSON.stringify(info));
  }
  if(failed.length) throw Error('strategy failed: '+failed.join(', '));
}
// Where pitch `p` at level `L` goes on `zone`: its landing (the plate target), its aim as a zone point, and the
// page's band_of of each. One home for strategyRun (S4-S7) and strategyShot; it runs in the page, sent as source.
function pitchPlace(p,zone) {
  const {TL,plateTarget}=proof, {AttackZones:Z,Pitch,Vec2}=TL;
  const land=plateTarget(p), aim=new Vec2(...Pitch.zone_point(p.aim.x,p.aim.y,zone));
  return {land,aim,landBand:Z.band_of(land,zone),aimBand:Z.band_of(aim,zone)};
}
// S1, S3-S7 at level `key` (the page loaded at that level, seed `strategy`): every cell of `cases.cells`, pitches
// i = 1..cases.n of each, made by the page's makePitch at number (countIndex * 2 + h) * cases.n + i, tallied per
// cell, situation, band and count. Returns the rows, the per-count tallies for the table, the kinds in PITCH_TYPES
// order and the tallies. `tally` (input-tally.mjs) and `pitchPlace` arrive as functions.
function strategyRun(cases,key,tally,pitchPlace) {
  const {TL,PITCH_TYPES,makePitch,ZONE:zone}=proof;
  const {AttackZones:Z,Pitch,Units,Bat}=TL;
  const {EXACT}=rig, {rows,row}=rig.table();
  const N=cases.n;
  const said=(t,extra)=>key+': '+t.detail(extra);
  const bump=(counts,name)=>{counts[name]=(counts[name]??0)+1};
  const S1=tally(), S4=tally(), S7=tally();
  const bySituation={}, byBand={}, byCount={}, roles={};
  let missIn=0, pitches=0, residual=0;
  for(const cell of cases.cells) {
    const where=cell.count+' '+cell.history;
    for(let i=1;i<=N;i++) {
      const n=(cell.ci*2+cell.h)*N+i, p=makePitch(cell.b,cell.s,n,cell.kinds,0), kind=p.type.kind;
      const at=where+' #'+n;
      S1.expect(p.situation===cell.situation,at+' '+p.situation+', want '+cell.situation);
      const sit=bySituation[cell.situation]??={total:0,kinds:{}};
      sit.total++;bump(sit.kinds,kind);
      bump(roles[where]??={},p.role);
      // S4: the aim lies in the band he threw for (a spot stopped at the ground may lie nearer).
      const {land,aim,aimBand}=pitchPlace(p,zone);
      S4.expect(aimBand===p.band||aim.y<=Bat.BALL_R+EXACT,at+' '+kind+' threw for '+cases.bands[p.band]+', aimed at '+
        cases.bands[aimBand]+' ['+Z.to_rings(aim,zone).join(', ')+']');
      (byBand[cell.count]??=cases.bands.map(()=>0))[p.band]++;
      S7.expect(p.inZone===Pitch.in_zone(land,zone),at+' inZone '+p.inZone);
      const dx=land.x-aim.x, dy=land.y-aim.y;
      missIn+=Math.hypot(dx,dy)*Units.M_TO_IN;
      pitches++;
      residual=Math.max(residual,Math.hypot(dx-p.miss[0],dy-p.miss[1]));
      const c=byCount[cell.count]??={total:0,inZone:0,kinds:{}};
      c.total++;c.inZone+=p.inZone;bump(c.kinds,kind);
    }
  }
  row('S1',S1.ok(),said(S1,cases.cells.length+' cells x '+N+' pitches'));
  // S3: per situation, each kind's share within POINTS of kindShares, and no kind off the level's list.
  let worst=0;
  const offList=[], shares=[];
  for(const [sit,{total,kinds}] of Object.entries(bySituation)) {
    for(const k of cases.kinds) {
      const got=100*(kinds[k]??0)/total, want=100*cases.shares[sit][k];
      worst=Math.max(worst,Math.abs(got-want));
      shares.push(sit+' '+k+' '+got.toFixed(1)+' ('+want.toFixed(1)+')');
    }
    for(const k of Object.keys(kinds)) if(!cases.kinds.includes(k)) offList.push(sit+' '+k+' '+kinds[k]);
  }
  const situations=Object.keys(bySituation).length;
  row('S3',situations===Object.keys(cases.shares).length&&worst<=cases.points&&!offList.length,key+': '+situations+
    ' situations, worst kind share off by '+worst.toFixed(2)+' points (POINTS '+cases.points+'); thrown off the list ['+
    cases.kinds.join(', ')+']: '+(offList.join(', ')||'none')+'; % (expected): '+shares.join(', '));
  row('S4',S4.ok(),said(S4));
  // S5: per count, how often he threw for each band, within POINTS of MLB's shares.
  const off=Object.entries(cases.bandShares).map(([count,want])=>{
    const got=byBand[count]??[], n=got.reduce((a,x)=>a+x,0), whole=want.reduce((a,x)=>a+x,0);
    return {count,got:got.map(x=>(100*x/n).toFixed(1)).join('/'),worst:n?Math.max(...want.map((w,i)=>Math.abs(100*got[i]/n-100*w/whole))):Infinity};
  });
  row('S5',off.every(o=>o.worst<=cases.points),key+': % thrown for '+cases.bands.join('/')+': '+
    off.map(o=>o.count+' '+o.got+' (off '+o.worst.toFixed(2)+')').join(', ')+' (POINTS '+cases.points+')');
  // S6: the landing is the aim moved by the pitch's own miss, EXACT; the mean miss is printed (SHEET-12 retired the
  // league mean it was compared with).
  row('S6',pitches>0&&residual<=EXACT,key+': worst |landing - aim - miss| '+residual.toExponential(2)+' m (EXACT '+
    EXACT+') over '+pitches+' pitches; mean |landing - aim| '+(missIn/pitches).toFixed(3)+' in (printed, not compared)');
  row('S7',S7.ok(),said(S7));
  return {rows,table:byCount,kindOrder:PITCH_TYPES.map(t=>t.kind),tallies:{bySituation,byBand,roles}};
}
// S14: `atBats` never-swing at-bats at LI `li` and as many at the page's own LI, pitch n from 1 in each half with the
// at-bat's kinds so far, a strike iff p.inZone. Every pitch's speed is Tin's effort speed off the rated speed for the
// kind (fresh: now = rated), the effort in its range, and some effort over 1. The strikes and walks are printed.
function strategyPitcher(atBats,li) {
  const {TL,FASTBALL_MPH,makePitch}=proof, {Count,MeterLaw}=TL, {rows,row}=rig.table(), d=MeterLaw.dials();
  const speeds={}, wrong=[], halves=[];
  let over1=0, thrown=0;
  for(const extra of [[li],[]]) {
    let number=0, inZone=0, walks=0;
    for(let pa=0;pa<atBats;pa++) {
      let balls=0, strikes=0;
      const kinds=[];
      while(balls<Count.BALLS_FOR_WALK&&strikes<Count.STRIKES_FOR_OUT) {
        const p=makePitch(balls,strikes,++number,kinds,0,undefined,...extra);
        const R=FASTBALL_MPH*p.type.speedRatio, s=speeds[p.type.kind]??={rated:R,min:Infinity,max:-Infinity,sum:0,n:0};
        const inRange=p.effort>=MeterLaw.EFFORT_FLOOR&&p.effort<=MeterLaw.EFFORT_END;
        if(p.speed!==MeterLaw.mph(R,R,p.effort,d)||!inRange) {
          wrong.push(p.type.kind+' #'+number+' speed '+p.speed+' effort '+p.effort);
        }
        thrown++;
        over1+=p.effort>1;
        Object.assign(s,{min:Math.min(s.min,p.speed),max:Math.max(s.max,p.speed),sum:s.sum+p.speed,n:s.n+1});
        kinds.push(p.type.kind);
        if(p.inZone) {inZone++;strikes++} else balls++;
      }
      walks+=balls===Count.BALLS_FOR_WALK;
    }
    halves.push((extra.length?'LI '+li:"the page's LI")+' '+(100*inZone/number).toFixed(1)+'% strikes, '+(100*walks/atBats).toFixed(1)+'% walks');
  }
  row('S14',thrown>0&&!wrong.length&&over1>0,'mlb: '+thrown+' pitches: speed = MeterLaw.mph(R, R, '+
    'effort) and effort in ['+MeterLaw.EFFORT_FLOOR+', '+MeterLaw.EFFORT_END+'] '+(wrong.length?'FAILS on '+
    wrong.length+', first '+wrong.slice(0,3).join('; '):'on every one')+'; efforts over 1: '+over1+
    '; a batter who never swings: '+halves.join('; ')+'; mph min/mean/max per kind: '+Object.entries(speeds).map(([k,s])=>k+' '+
    [s.min,s.sum/s.n,s.max].map(x=>x.toFixed(2)).join('/')+' (rated '+s.rated+')').join(', '));
  return rows;
}
// S8 at level `key`: makePitch on a 1-1 count after `kinds`, made twice for each number 1..`count`, gives the same
// pitch (JSON). `tally` is input-tally.mjs's.
function strategyRepeat(key,count,kinds,tally) {
  const {makePitch}=proof, t=tally();
  for(let n=1;n<=count;n++) {
    const a=JSON.stringify(makePitch(1,1,n,kinds,0)), b=JSON.stringify(makePitch(1,1,n,kinds,0));
    t.expect(a===b,'number '+n+', '+a.slice(0,160)+' then '+b.slice(0,160));
  }
  return {id:'S8',pass:t.ok(),text:key+': pitch numbers made twice: '+t.detail()};
}
// S9 at level `key`: the page's inCallZone on Tin League's call zone written out in Count units (x in plate half
// widths, y in zone half heights): the drawn zone grown by `ballR` m on every side. Each edge's middle and both
// corners, `step` inside it (a strike) and `step` outside it (a ball); a corner point lies `step` inside the other
// edge. `tally` is input-tally.mjs's.
function strategyEdges(key,ballR,step,tally) {
  const {TL,ZONE,inCallZone}=proof, t=tally();
  const edge={x:1+ballR/TL.Field.PLATE_HALF,y:1+2*ballR/(ZONE.top-ZONE.bottom)};
  for(const [axis,other] of [['x','y'],['y','x']]) for(const sign of [-1,1]) for(const along of [-1,0,1]) {
    for(const [off,strike] of [[-step,true],[step,false]]) {
      const pt={[axis]:sign*(edge[axis]+off),[other]:along*(edge[other]-step)};
      t.expect(inCallZone(pt)===strike,'('+pt.x+', '+pt.y+') called '+(strike?'a ball':'a strike'));
    }
  }
  return {id:'S9',pass:t.ok(),text:key+': grown edges x '+edge.x.toFixed(6)+', y '+edge.y.toFixed(6)+
    ' (Count units), points: '+t.detail()};
}
// S11's record: `balls` pitches through the page's own path (kit.sim, each a ball) with each one's kind and
// situation and game.kinds after them; then the walk, the next at-bat (action twice) and its first pitch.
function strategyAtBat(balls) {
  const {game}=proof, pitches=[];
  for(let i=0;i<balls;i++) {
    kit.sim(false);
    pitches.push({kind:game.pitch.type.kind,situation:game.pitch.situation});
  }
  const kinds=[...game.kinds];
  kit.sim(false);
  const walk=game.result.text;
  action.click();
  action.click();
  kit.stop();
  return {pitches,kinds,walk,next:{situation:game.pitch.situation,kinds:game.kinds.length}};
}
// A strategy shot at `b`-`s` (call C3): the first pitch number thrown for `band` that also lands in it; that pitch thrown through the page (an empty at-bat, game.pitchNumber one short of it), shown.
// `pitchPlace` arrives as a function.
function strategyShot(b,s,band,searchMax,pitchPlace) {
  const {game,TL,RELEASE,makePitch,ZONE:zone}=proof;
  const {AttackZones:Z}=TL, landed=p=>Z.band_name(pitchPlace(p,zone).landBand);
  let n=0, found=null;
  while(!found && ++n<=searchMax) {
    const q=makePitch(b,s,n,[],0);
    if(Z.band_name(q.band)===band&&landed(q)===band) found=q;
  }
  if(!found) throw Error('strategy shot '+b+'-'+s+': no pitch for the '+band+' in '+searchMax+' pitches');
  Object.assign(game,{balls:b,strikes:s,kinds:[],pitchNumber:n-1});
  action.click();
  const p=game.pitch;
  // Release first (throwPitch sets flightMs and releaseAt there), then the ball at the plate.
  kit.step(p.windupAt+1000*RELEASE+.01);
  kit.step(p.releaseAt+p.stretch*p.flightMs);
  return {number:n,situation:p.situation,role:p.role,kind:p.type.kind,x:p.x,y:p.y,band:landed(p)};
}

// ==== home: the park behind home plate (SHEET-9) ====
// The bounds of the home rows (plan-9 MUST-PLAN 1 and 4), stated before building.
const HOME_LIMIT=Object.freeze({
  face:.01,                       // H-B1: the backstop's field face (and which parts form it) and its width, m
  onGround:.05,                   // H-B1: a padding part stands on the ground (its least y), m
  coverage:.99,                   // H-B1: share of the backstop's width covered by the padding's field face
  height:.01,                     // H-B2: drawn padding and net tops against the sheet's 4 ft and 24 ft, m (1 cm,
                                  // the sheet's own drawn-vs-physics bound; a wrong height is feet off)
  calls:8, triangles:40000,       // H-perf: added in any view
  batCalls:3, batTriangles:3000,  // H-perf: added in the batting views A and B
  refDelta:1,                     // H-ref: launch noise passed, any px count: each channel off by at most 1 (both
                                  // kinds seen are delta 1, 1-3 px or ~107k px; mutant M11 moves 148-225)
});
// The stored pictures H-ref compares with: drawn by the graphics card (the same page on the CPU is far off them), from the
// version in the folder's name. After a wanted change of the look: NOTES-tests.md, "New pictures for home".
const HOME_REFS='shots-v66/';
// The page draws its pitcher and pitch by chance (since version 50) and writes the pitch's speed on the field. The seed fixes the
// pitch, and the pitcher too once the page has forgotten the last one: he never starts twice in a row (Staff.next).
const HOME_SEED='&seed=home';
const forgetSaved=page=>call('Storage.clearDataForOrigin',{origin:new URL(page).origin,storageTypes:'local_storage'});
// The card now and then draws one frame a little off, and the next one right again: measured 2026-12-25, 3 of 720 pictures (up to
// 121,000 px, 9 of them more than 1 off, by up to 10) and, seen once, 3 px of an H-AB frame. So what differs is taken again, up to this
// many times in all, and one equal take passes: a real change is in every take. The row tells when it took more than one.
const HOME_TAKES=3;
// In the page: its version number is not drawn, so a new version alone does not make the stored pictures stale.
const HIDE_VERSION='document.querySelectorAll("[data-version]").forEach(e=>{e.style.visibility="hidden"})';
const isBatting=name=>/^[AB]-/.test(name);
// The center-field camera: on the line through home, CF_BACK of the wall's radius out, looking at the stand.
const CF_BACK=.78;
const fromCenterField=(y,targetY,targetBack)=>({
  pos:w=>[0,y,-CF_BACK*w.wall], target:w=>[0,targetY,w.bz+targetBack]});
// Each view: a page preset (A, B, L) or a placed camera, in the plate frame; `w.bz` is the level's backstop
// distance and `w.wall` its center-field radius (m), both read from the Count's park.
function homeViews(levelKeys) {
  const list=[];
  for(const lv of levelKeys) {
    list.push({name:'A-'+lv,level:lv,preset:'A',size:PHONE});
    list.push({name:'B-'+lv,level:lv,preset:'B',size:PHONE});
    list.push({name:'home-look-'+lv,level:lv,preset:'L',size:PHONE});
    list.push({name:'home-backstop-'+lv,level:lv,size:PHONE,fov:34,...fromCenterField(9,7,12)});
  }
  list.push({name:'home-stands',level:'13u',size:DESKTOP,fov:30,...fromCenterField(9,8,12)});
  list.push({name:'home-press-box',level:'13u',size:DESKTOP,fov:34,
    pos:()=>[10,14,-14],target:w=>[0,14,w.bz+22]});
  list.push({name:'home-night',level:'mlb',size:DESKTOP,fov:40,
    pos:()=>[-30,3,-45],target:w=>[0,12,w.bz+14]});
  return list;
}
// In the page: the Count's wall radius and backstop distance, in meters.
function homeField() {
  const {TL}=proof, {COUNT_PARK}=TL.PlayCount;
  return {wall:COUNT_PARK.radius_at(0),bz:COUNT_PARK.FOUL_WALL[0].y};
}

// In the page (homeKit.view): set the level and the view (a preset's button, or the placed camera of `spec`,
// plate frame), render it through pix.frame(); that render's draw calls and triangles. The view stays set.
function homeView(spec) {
  const {camera,PLATE_DEPTH}=proof;
  const sel=document.getElementById('level');
  if(sel.value!==spec.level) { sel.value=spec.level; proof.selectLevel(); }
  if(spec.preset) document.querySelector('[data-cam="'+spec.preset+'"]').click();
  else {
    const p=spec.pos, t=spec.target;
    camera.fov=spec.fov; camera.near=.5;
    camera.position.set(p[0],p[1],p[2]+PLATE_DEPTH);
    camera.up.set(0,1,0);
    camera.lookAt(t[0],t[1],t[2]+PLATE_DEPTH);
    camera.updateProjectionMatrix();
  }
  camera.updateMatrixWorld();
  const {calls,triangles}=pix.frame();
  return {calls,triangles};
}
// In the page (homeKit.numbers), the view set: one render with `home` hidden and one with it shown, their draw
// calls and triangles, and in a batting view the px whose RGB differ between the two, one number a take: it takes both
// again while they differ, up to `takes` times (`diff` = pixelDiff; else null).
function homeNumbers(isBatting,takes,diff) {
  const {home}=proof, pixels=[];
  let a,b;
  do {
    home.visible=false;
    a=pix.frame();
    home.visible=true;
    b=pix.frame();
    if(isBatting) pixels.push(diff(a.px,b.px,a.w).pixels);
  } while(pixels.at(-1)>0 && pixels.length<takes);
  return {before:{calls:a.calls,triangles:a.triangles},after:{calls:b.calls,triangles:b.triangles},
    pixels:isBatting?pixels:null};
}
// In the page (homeKit.face), at the current level (proof.L): the child group `backstop` of `home` in the plate
// frame (x to first base, y up, z from the plate's back point, + behind home). faceZ (its parts' least z), width
// (their x extent) and faceCoverage, the share of [-hw, hw] covered by its padding: the parts whose field face is
// within limit.face of faceZ and that stand on the ground (abs(least y) <= limit.onGround). hw is half PARK_JSON's
// backstop edge, measured here (not the Count's BACKSTOP). Beside them the table's distance (tableZ) and the
// physics park's backstop z (physicsZ), m. H-B2's heights: padTop, the highest top of the padding parts above, and
// netTop, the highest top of any part of `backstop` (the net's posts and caps reach it; so it also catches any part
// drawn higher than the net), against the heights `sheetFt` gives in feet (padWant, netWant), m.
function backstopFace(limit,sheetFt) {
  const {THREE,TL,home,scene,PLATE_DEPTH,FT}=proof;
  // fn(world matrix, geometry bounding box, object) for every drawn part under root: each instance of an
  // InstancedMesh with its own matrix, any other mesh, points or line once. The matrix is reused: use it at once.
  function forEachPart(root, fn) {
    root.updateMatrixWorld(true);
    const m = new THREE.Matrix4();
    root.traverse(o => {
      if (!(o.isMesh || o.isPoints || o.isLine)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); fn(m.premultiply(o.matrixWorld), bb, o); }
      } else fn(o.matrixWorld, bb, o);
    });
  }
  function corners(m, bb) {
    const out = [];
    for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z])
      out.push(new THREE.Vector3(x, y, z).applyMatrix4(m));
    return out;
  }
  // Each part's axis-aligned box in the frame `toFrame` takes world points to.
  function boxesIn(root, toFrame) {
    const boxes = [], mm = new THREE.Matrix4();
    forEachPart(root, (m, bb) =>
      boxes.push(new THREE.Box3().setFromPoints(corners(mm.copy(m).premultiply(toFrame), bb))));
    return boxes;
  }
  scene.updateMatrixWorld();
  const park=TL.PlayCount.DATA.park, k=park.foul_wall_kind.indexOf(TL.PlayCount.TL_PARK.BACKSTOP);
  const [p,q]=[park.foul_wall[k],park.foul_wall[k+1]], hw=Math.hypot(q[0]-p[0],q[1]-p[1])/2;
  const boxes=boxesIn(home.getObjectByName('backstop'),new THREE.Matrix4().makeTranslation(0,0,-PLATE_DEPTH));
  const faceZ=Math.min(...boxes.map(b=>b.min.z));
  const width=Math.max(...boxes.map(b=>b.max.x))-Math.min(...boxes.map(b=>b.min.x));
  const pads=boxes.filter(b=>Math.abs(b.min.z-faceZ)<=limit.face && Math.abs(b.min.y)<=limit.onGround);
  const spans=pads.map(b=>[Math.max(-hw,b.min.x),Math.min(hw,b.max.x)]).filter(s=>s[1]>s[0]).sort((a,b)=>a[0]-b[0]);
  let covered = 0, end = -hw;
  for (const [a, b] of spans) { if (b > end) { covered += b - Math.max(a, end); end = b; } }
  return {faceZ,width,faceCoverage:covered/(2*hw),tableZ:TL.PlayCount.BACKSTOP.distanceFt*FT,
    physicsZ:TL.PlayCount.COUNT_PARK.FOUL_WALL[0].y,hw,
    padTop:Math.max(...pads.map(b=>b.max.y)),netTop:Math.max(...boxes.map(b=>b.max.y)),
    padWant:sheetFt.padding*FT,netWant:sheetFt.net*FT};
}
// The px whose R, G or B differ between the RGBA arrays a and b (rows `w` px wide), their box (else null) and the
// largest channel difference (maxDelta). Runs in the page, passed in as source.
function pixelDiff(a,b,w) {
  let pixels=0, box=null, maxDelta=0;
  for(let i=0;i<a.length;i+=4) {
    const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
    if(d===0) continue;
    pixels++; maxDelta=Math.max(maxDelta,d);
    const x=i/4%w, y=Math.floor(i/4/w);
    box??={x0:x,x1:x,y0:y,y1:y};
    box.x0=Math.min(box.x0,x);box.x1=Math.max(box.x1,x);box.y0=Math.min(box.y0,y);box.y1=Math.max(box.y1,y);
  }
  return {pixels,box,maxDelta};
}
// The page expression that installs `window.homeKit` (after PIX_INSTALL, once per page load).
const HOME_INSTALL='window.homeKit={view:'+homeView.toString()+',numbers:isBatting=>('+homeNumbers.toString()+
  ')(isBatting,'+HOME_TAKES+','+pixelDiff.toString()+'),face:'+backstopFace.toString()+'}';
// In the page: the two PNGs (data URLs) drawn in turn to one canvas and read back, compared by `diff` (pixelDiff).
async function pngPixels(diff,a,b) {
  const load=src=>new Promise((ok,fail)=>{
    const img=new Image();
    img.onload=()=>ok(img);
    img.onerror=()=>fail(Error('a PNG did not load'));
    img.src=src;
  });
  const [ia,ib]=await Promise.all([load(a),load(b)]);
  const c=document.createElement('canvas'), w=Math.max(ia.width,ib.width), h=Math.max(ia.height,ib.height);
  c.width=w; c.height=h;
  const g=c.getContext('2d',{willReadFrequently:true});
  const read=img=>{g.clearRect(0,0,w,h);g.drawImage(img,0,0);return g.getImageData(0,0,w,h).data;};
  return diff(read(ia),read(ib),w);
}
// Two PNG files' buffers: 0 px when the bytes are equal, else the px whose RGB differ and their box (in the page).
async function pngDiff(a,b) {
  if(a.equals(b)) return {pixels:0,box:null,maxDelta:0};
  const url=buf=>JSON.stringify('data:image/png;base64,'+buf.toString('base64'));
  return evaluate('('+pngPixels.toString()+')('+pixelDiff.toString()+','+url(a)+','+url(b)+')');
}
// H-ref: the picture just taken, shots/<name>.png, against the stored one; taken again while it differs (HOME_TAKES).
async function sameAsStored(name) {
  const id='H-ref '+name, stored=HOME_REFS+name+'.png';
  if(!existsSync(stored)) return {id,pass:false,text:'no stored picture '+stored};
  const compare=()=>pngDiff(readFileSync('shots/'+name+'.png'),readFileSync(stored)), takes=[await compare()];
  while(takes.at(-1).maxDelta>HOME_LIMIT.refDelta && takes.length<HOME_TAKES) {
    await shot(name);
    takes.push(await compare());
  }
  return {id,pass:takes.at(-1).maxDelta<=HOME_LIMIT.refDelta,text:takes.map(d=>d.pixels+' px, max delta '+d.maxDelta+
    (d.box?' box '+JSON.stringify(d.box):'')).join('; taken again: ')+' (pass: delta <= '+HOME_LIMIT.refDelta+')'};
}
// The `home` spec (plan-9-p2 "The checks"): H-ref first (the five plain A/B shots, taken as the plain specs take
// them, against HOME_REFS), then on the proof page H-B1 and H-B2 per level, every view's numbers (H-perf, H-AB) and the
// home- shots, each with its own H-ref row. Throws at the end when any row failed.
async function homeSpec(page,testPage) {
  const failed=[];
  // Some Chrome launches (SwiftShader) draw part of an A/B shot 1 off in one channel, on the base page too: 1-3 px
  // on the COUNT sign (artifacts/SHEET-9/p2/base-rerun-vs-v8.txt A-13u; v8-probe/), or ~107k px over the whole frame
  // (B4-home-1.txt, B4-home-2.txt). H-ref passes a max delta within HOME_LIMIT.refDelta whatever the px count, and
  // prints count, delta and box; the stand itself is held to 0 px by H-AB.
  for(const name of ['A-13u','B-13u','A-mlb','B-mlb','A-youth']) {
    await changeSize(...PHONE);
    await forgetSaved(page);
    await presetShot(name,page,{query:HOME_SEED,setUp:HIDE_VERSION});
    printRows([await sameAsStored(name)],failed);
  }
  let size=PHONE;
  const open=async()=>{
    await forgetSaved(testPage);
    await go(testPage+'?level=13u'+HOME_SEED);
    await evaluate(PIX_INSTALL);
    await evaluate(HOME_INSTALL);
    await evaluate(HIDE_VERSION);
  };
  await changeSize(...size);
  await open();
  const levels={mlb:await evaluate('('+homeField.toString()+')()')};
  const r=x=>+x.toFixed(4), near=(x,want,tol=HOME_LIMIT.face)=>Math.abs(x-want)<=tol;
  for(const lv of Object.keys(levels)) {
    let rows;
    try {
      await evaluate('homeKit.view('+JSON.stringify({level:lv,preset:'A'})+')');
      const f=await evaluate('homeKit.face('+JSON.stringify(HOME_LIMIT)+','+JSON.stringify(BACKSTOP_SHEET_FT)+')');
      rows=[{id:'H-B1 '+lv,pass:near(f.faceZ,f.tableZ) && near(f.faceZ,f.physicsZ) && near(f.width,2*f.hw) &&
        f.faceCoverage>=HOME_LIMIT.coverage, text:'faceZ '+r(f.faceZ)+' (table '+r(f.tableZ)+', physics '+
        r(f.physicsZ)+', within '+HOME_LIMIT.face+') width '+r(f.width)+' (2 x '+r(f.hw)+') faceCoverage '+
        r(f.faceCoverage)+' (>= '+HOME_LIMIT.coverage+')'},
      {id:'H-B2 '+lv,pass:near(f.padTop,f.padWant,HOME_LIMIT.height) && near(f.netTop,f.netWant,HOME_LIMIT.height),
        text:'padding top '+r(f.padTop)+' (sheet '+BACKSTOP_SHEET_FT.padding+' ft = '+r(f.padWant)+') net top '+
          r(f.netTop)+' (sheet '+BACKSTOP_SHEET_FT.net+' ft = '+r(f.netWant)+'), within '+HOME_LIMIT.height}];
    } catch(e) { rows=['H-B1 '+lv,'H-B2 '+lv].map(id=>({id,pass:false,text:'threw: '+e.message.split('\n')[0]})); }
    printRows(rows,failed);
  }
  const views=homeViews(Object.keys(levels)), numbers=[];
  for(const v of views) {
    if(v.size!==size) {
      size=v.size;
      await changeSize(...size);
      await open();
    }
    const spec={level:v.level,preset:v.preset,fov:v.fov};
    if(v.pos) { spec.pos=v.pos(levels.mlb); spec.target=v.target(levels.mlb); }
    const view='homeKit.view('+JSON.stringify(spec)+')';
    await evaluate(view);
    const n=await evaluate('homeKit.numbers('+isBatting(v.name)+')');
    numbers.push({name:v.name,...n});
    console.log(v.name+' calls '+n.before.calls+' -> '+n.after.calls+' tris '+n.before.triangles+' -> '+
      n.after.triangles+' pixels '+n.pixels);
    // The shot right after its view is set again (no render loop runs while the page is idle).
    if(v.name.startsWith('home-')) {
      await evaluate(view);
      await shot(v.name);
      printRows([await sameAsStored(v.name)],failed);
    }
  }
  const added=n=>({calls:n.after.calls-n.before.calls,triangles:n.after.triangles-n.before.triangles});
  const bound=name=>isBatting(name) ? {calls:HOME_LIMIT.batCalls,triangles:HOME_LIMIT.batTriangles}
    : {calls:HOME_LIMIT.calls,triangles:HOME_LIMIT.triangles};
  const show=n=>n.name+' +'+added(n).calls+' calls +'+added(n).triangles+' tris';
  const over=numbers.filter(n=>added(n).calls>bound(n.name).calls || added(n).triangles>bound(n.name).triangles);
  const most=key=>numbers.reduce((m,n)=>added(n)[key]>added(m)[key]?n:m);
  printRows([{id:'H-perf',pass:!over.length,text:numbers.length+' views; most calls '+show(most('calls'))+
    '; most tris '+show(most('triangles'))+(over.length?'; over the bound: '+over.map(show).join(', '):'')}],failed);
  const ab=numbers.filter(n=>isBatting(n.name)), abChanged=ab.filter(n=>n.pixels.at(-1)!==0), abAgain=ab.filter(n=>n.pixels.length>1);
  printRows([{id:'H-AB',pass:ab.length===2*Object.keys(levels).length && !abChanged.length,text:ab.length+
    ' A/B views'+(abChanged.length?'; changed: '+abChanged.map(n=>n.name+' '+n.pixels+' px').join(', '):', 0 px')+
    (abAgain.length?'; taken again: '+abAgain.map(n=>n.name+' '+n.pixels.join(' then ')+' px').join(', '):'')}],
    failed);
  if(failed.length) throw Error('home failed: '+failed.join(' '));
}


try {
  await until(()=>log.includes('DevTools listening'), 'Chrome failed to start');
  const base = debugHost = log.match(/ws:\/\/([^/]+)\//)[1];
  const targets = await (await fetch('http://'+base+'/json/list')).json();
  ws = new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);
  ws.onmessage = event => {
    const {id,result,error,method,params} = JSON.parse(event.data);
    chip.message(method,params);
    if (id) {
      const p = waiting.get(id);
      waiting.delete(id);
      if(error) p.reject(Error(error.message)); else p.accept(result);
    } else if (method==='Runtime.exceptionThrown' || (method==='Log.entryAdded' && params.entry.level==='error')
             || (method==='Runtime.consoleAPICalled' && params.type==='error')) {
      errors++;
      console.error(JSON.stringify(params).slice(0,1600));
    } else if (method==='Runtime.consoleAPICalled') console.log(params.args.map(x=>x.value));
  };
  await once(ws,'open');
  await Promise.all(['Page.enable','Runtime.enable','Log.enable'].map(x=>call(x)));
  await chip.install();
  // Local test harness only. Expose scene references for the proof cameras
  // without adding a side camera, debug APIs or a separate asset to the game.
  server=createServer((req,res)=>{
    // /site/ serves the folder as GitHub Pages does: real files, and a 404 for what is not there. So does /proof/, but
    // its bare address is the page with the scene exposed.
    const [path]=req.url.split('?');
    const [,root,requestedFile]=path.match(/^\/(site|proof)\/(.*)$/)||[];
    const [,flamePage,flameAsset]=path.match(/^\/proof\/(flame-current|flame-v56)\/(.*)$/)||[];
    const file=flameAsset??requestedFile;
    if(root==='site' || file) {
      if(file==='version.json' && flamePage==='flame-v56') { res.end(JSON.stringify({version:56})); return; }
      if(file==='version.json' && siteVersion) { res.end(JSON.stringify({version:siteVersion})); return; }
      if(!existsSync(file)) { res.writeHead(404).end(); return; }
      res.setHeader('Content-Type',{html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',webmanifest:'application/manifest+json',svg:'image/svg+xml',png:'image/png'}[file.split('.').pop()]||'application/octet-stream');
      res.end(readFileSync(file));
      return;
    }
    res.setHeader('Content-Type','text/html; charset=utf-8');
    const source=readFileSync(flamePage==='flame-v56' ? 'v56.html' : provedPage,'utf8');
    if(flamePage) return res.end(source.replace("document.body.dataset.loaded=",
      "window.proof={game,order,SLUGGER,seatBatter,putOnMound,PRACTICE_ARM,newGame,nextAtBat,startPitch,animatePitch,screen,RELEASE,CONTACT_POSE_MS};document.body.dataset.loaded="));
    res.end(path==='/proof/' ? source.replace("document.body.dataset.loaded=",
      "window.proof={updateUI,playText,derbyText,HIT_NAMES,HOMER_NAMES,MULTI_OUTS,CATCH_NAMES,BALL_TYPE_NAMES,showReadyCards(){battingHint=false;updateUI()},showHint(){battingHint=true;updateUI()},autoAim,seededRandom,battingOptions,derbyMode,stepOut,Staff,mound,habits,putOnMound,newGame,PRACTICE_ARM,order,SLUGGER,seatBatter,savedStats,playerCards,SLOW,START_SCALES,timingShare,THREE,TL,BATTER,home,padding,selectLevel,FT,ZONE,zone,FASTBALL_MPH,fastballMs,PLATE_DEPTH,renderer,scene,camera,delivery,baseball,RELEASE,game,pitchAt,throwPitch,judgeSwing,swingScales,simulatePlay,withBattedFlight,toTL,fromTL,makePitch,screen,LEVELS,animatePitch,finishPitch,CATCH_DEPTH,LATE_TAP_MS,PITCH_TYPES,fielders,runners,dressPlayer:typeof dressPlayer==='undefined'?null:dressPlayer,fullGame:typeof fullGame==='undefined'?null:fullGame,levelInForce:typeof levelInForce==='undefined'?null:levelInForce,parkScene:typeof parkScene==='undefined'?null:parkScene,speedTest:typeof speedTest==='undefined'?null:speedTest,terraces,lights,orbit,hitter,selectCamera,landingRing,followWant,follow,frame,swingClipTime,poseBatter,turf,SWING_LOAD,SWING_CONTACT,LOAD_START,LOAD_LEAD_S,WHIP_S,CONTACT_POSE_MS,DISPLAY_HZ,TOP_HAND_MAX_REACH,inCallZone,plateTarget,pitchXY,inTouchArea,startPitch,nextAtBat,SWING_HZ,elbowTarget,aimBone,render,playView:typeof playView==='undefined'?null:playView,playMen:typeof playMen==='undefined'?null:playMen,playFigure:typeof playFigure==='undefined'?null:playFigure,parkFromAbove:typeof parkFromAbove==='undefined'?null:parkFromAbove,playCards:typeof playCards==='undefined'?null:playCards,playClock:typeof playClock==='undefined'?null:playClock,fullGameScreen,clamp,get L(){return L},get rubber(){return rubber}};document.body.dataset.loaded=") : source);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  const baseUrl='http://127.0.0.1:'+server.address().port, page=baseUrl+'/site/'+PAGE_FILE;
  const requested = process.argv.slice(2).filter(s=>!s.startsWith('--'));
  const specs = requested.length ? requested : ['home','physics','strategy','A-13u','B-13u','A-mlb','B-mlb','A-youth',
    'camera','glove-closeup','delivery-sheet','swing','swing-rig','check','owner','sweep','hit','follow','forgive','look',
    'look-test','batter','slow','cards','derby','leaderboard','fuzz','game','full-game','plays-from-above','test'];
  for (const spec of specs) {
    if (!/^[\w.-]+$/.test(spec)) throw Error('Invalid shot name');
    if(spec==='swing65-play') {
      const { swing65Play } = await import('./build-63/swing65-play.mjs');
      await swing65Play({baseUrl,go,evaluate,changeSize,shot});
      continue;
    }
    if(spec==='flame-pics') {
      const { flamePics } = await import('./flame-pics.mjs');
      await flamePics({baseUrl,go,evaluate,changeSize,shot,writeOut});
      continue;
    }
    await keepBuildSeen(spec!=='news');
    const desktop = spec.startsWith('desktop');
    await changeSize(...(desktop?DESKTOP:PHONE));
    if(spec==='delivery-sheet' || spec==='glove-closeup' || spec.startsWith('detail')) {
      await go(baseUrl+'/proof/?level=13u');
      const detail=spec.startsWith('detail') ? Number(spec.slice(-1)):0;
      const fn=spec==='glove-closeup'?gloveCloseup:deliverySheet;
      const data=await evaluate('('+fn.toString()+')('+detail+')');
      const file=(detail?'.proof-3/':'shots/')+spec+'.png';
      writeOut(file,Buffer.from(data,'base64'));
      console.log(file);
      continue;
    }
    if(spec==='bones') {
      // The batter's joints in the stance: every bone's length from its parent, in meters, and where each one is.
      await go(baseUrl+'/proof/?level=mlb');
      console.log(await evaluate('(()=>{const {hitter,THREE}=proof;hitter.pose(0);hitter.body.updateMatrixWorld(true);const at=b=>b.getWorldPosition(new THREE.Vector3()),r={};for(const [n,b] of Object.entries(hitter.bones)){if(/Hand(Thumb|Index|Middle|Ring|Pinky)[234]/.test(n))continue;r[n]={parent:b.parent.name,length:+at(b).distanceTo(at(b.parent)).toFixed(4)};}return JSON.stringify(r)})()'));
      continue;
    }
    if(spec==='card-photos') {
      await go(baseUrl+'/proof/?level=mlb');
      for(const p of CARD_PHOTOS) writeOut('build-49/photo-'+p[0]+'.jpg',Buffer.from(await evaluate('('+cardPhoto.toString()+')('+JSON.stringify(p)+')'),'base64'));
      console.log('build-49/photo-*.jpg');
      continue;
    }
    if (['home','test','swing','swing-rig','strategy','check','owner','look','look-test','batter','sweep','hit',
      'physics','follow','wall','oval','forgive','slow','cards','derby','leaderboard','rivals','fuzz','game','field-spot','full-game','plays-from-above','drawn-batter','news','park','results','cost'].includes(spec)) {
      await runTests(spec,page,baseUrl);
      continue;
    }
    await presetShot(spec,page);
  }
  console.log('Console errors:',errors);
  if (errors) process.exitCode=1;
} finally {
  if (!await chip.verdict()) process.exitCode=1;
  server?.close();
  // Some headless builds exit before returning a reply to Browser.close.
  if (ws?.readyState===1) await Promise.race([call('Browser.close').catch(()=>{}),sleep(750)]);
  else chrome.kill();
  // Up to 5 s: after `check`, Chrome took 1992 ms to exit (SHEET-8), and its profile folder stays locked until then.
  if (chrome.exitCode==null) await Promise.race([once(chrome,'exit'),sleep(5000)]);
  ws?.close();
  // A locked profile folder is reported, never thrown: a throw here would hide the spec's own error.
  try { rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:250}); }
  catch(e) { console.error('left behind: '+dir+' ('+e.code+')'); }
}

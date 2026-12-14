// node shoot.mjs [A-13u B-13u A-mlb B-mlb A-youth camera delivery-sheet glove-closeup swing check owner look look-test batter test]
// Node 22+ and Chrome. CHROME can point to a Chrome Headless Shell executable.
// Only the new, private headless process is controlled here.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { createServer } from 'node:http';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
mkdirSync('shots', {recursive:true});
const dir = mkdtempSync(resolve('.headless-'));
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  ...process.argv.slice(2).filter(s=>s.startsWith('--')),
  '--headless=new', '--disable-gpu-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--remote-debugging-port=0', '--user-data-dir='+dir, '--disable-background-networking', '--disable-breakpad',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars','--disable-crash-reporter',
  '--disable-crashpad','--disable-features=Crashpad','--window-size=500,900', 'about:blank'
], {windowsHide:true,env:{...process.env,TEMP:dir,TMP:dir},stdio:['ignore','ignore','pipe']});
let log = '', seq = 0, errors = 0, ws, server;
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
async function go(url) {
  await call('Page.navigate',{url});
  await until(()=>evaluate('location.href==='+JSON.stringify(url)+' && document.body?.dataset.loaded==="true"'), 'Scene did not load at '+url);
}
async function changeSize(width,height,dpr=2) {
  await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:dpr});
  await call('Emulation.setTouchEmulationEnabled',{enabled:width<600});
}
async function shot(name) {
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  console.log(name,await evaluate('JSON.stringify({viewport:[innerWidth,innerHeight],frame:[field.clientWidth,field.clientHeight],scroll:document.documentElement.scrollWidth,settings:[...document.querySelectorAll("output")].map(x=>x.textContent),readout:document.querySelector("#readout").innerText})'));
  const {data} = await call('Page.captureScreenshot',{format:'png',fromSurface:true});
  writeFileSync('shots/'+name+'.png',Buffer.from(data,'base64'));
}
async function deliverySheet(detail=false) {
  const {THREE,delivery,renderer,scene,camera,baseball,RELEASE,pitchPoint,makePitch,L,rubber}=window.proof;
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
    text('13U     /     Right-handed stretch     /     60 fps',draw.width-pad,48,'600 24px Segoe UI','#afc1c7','right');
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
  const pitch=makePitch(L,0,0,1);
  delivery.pose(RELEASE);
  pitch.release=delivery.inHand(RELEASE);
  pitch.type={break:0}; pitch.x=pitch.y=0;
  renderer.setDrawingBufferSize(w,h,2);
  g.imageSmoothingQuality='high';
  for(let i=0;i<rows*cols;i++) {
    const row=Math.floor(i/cols), col=i%cols, frame=samples[i%samples.length];
    const seconds=frame/60;
    const x=pad+(w+gap)*col,y=top+band+row*(h+band);
    delivery.pose(seconds);
    baseball.visible=true;
    baseball.position.copy(seconds<=RELEASE?delivery.inHand(seconds):pitchPoint(pitch,1000*(seconds-RELEASE)/pitch.flightMs));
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
  if(spec==='swing') {
    await go(testPage);
    // A live at-bat with real-time rAF and pointer events. Measure the
    // feedback from the page after each pitch, including the first take.
    for (let n=0;n<8;n++) {
      const log=await evaluate('('+playPitch.toString()+')('+n+')');
      console.log(JSON.stringify(log));
      if(log.result.startsWith('Swinging strike')) await shot('swing-miss');
      if(n===2) await shot('swing-late');
      if(log.quality) await shot('swing-contact');
      if(log.done) {
        if(!log.quality) throw Error('At-bat ended without a fair ball');
        await evaluate('action.click()');
        if(await evaluate('park.dataset.phase!=="ready" || count.textContent!=="0–0"')) throw Error('Reset');
        return;
      }
    }
    throw Error('Incomplete at-bat');
  }
  if(spec==='check') {
    await go(testPage);
    console.log('Rules & geometry',JSON.stringify(await evaluate('('+testRules.toString()+')()')));
    return;
  }
  if(spec==='owner') {
    await go(testPage);
    console.log('Owner swing',JSON.stringify(await evaluate('('+ownerSwing.toString()+')()'),null,1));
    return;
  }
  if(spec==='look') {
    for(const [name,az] of [['home',0],['first',90],['center',180],['third',-90]]) {
      await go(testPage);
      console.log('look-'+name,await evaluate('('+lookSide.toString()+')('+az+')'));
      await shot('look-'+name);
    }
    return;
  }
  if(spec==='look-test') {
    await go(testPage);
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
        await go(testPage);
        await evaluate(`level.value='${key}';level.dispatchEvent(new Event('change'))`);
        console.log('Batter',w+'x'+h,JSON.stringify(await evaluate('('+batterCheck.toString()+')()')));
        if(key==='mlb') await shot(h===844||h===915?'batter-'+w:'batter-'+w+'x'+h);
      }
    }
    return;
  }
  await go(page);
  console.log('File',await evaluate('('+testCameras.toString()+')()'));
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
  if(await evaluate('park.dataset.phase!=="review" || document.getElementById("aim-readout").hidden')) throw Error('Phone touch');
  console.log('Touch B',await evaluate('result.innerText'));
  for(const rate of [1,4]) {
    if(rate===4) await evaluate('slow.click()');
    const times=await evaluate('('+realClock.toString()+')('+rate+')');
    console.log('File x'+rate,times);
  }
  await changeSize(1280,900,1);
  await go(baseUrl+'/demo/');
  console.log('HTTP desktop',await evaluate('('+testCameras.toString()+')()'));
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});
  await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
  await until(()=>evaluate('park.dataset.phase==="flight"'),'Desktop Space');
  await call('Input.dispatchMouseEvent',{type:'mousePressed',x:640,y:423,button:'left',buttons:1,clickCount:1});
  await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:640,y:423,button:'left',buttons:0,clickCount:1});
  await until(()=>evaluate('park.dataset.phase==="review"'),'Desktop review');
  console.log('Desktop swing',await evaluate('result.innerText'));
  if(await evaluate('document.getElementById("aim-readout").hidden')) throw Error('Desktop mouse');
}
async function playPitch(number) {
  const {game,screen}=proof, $=id=>document.getElementById(id);
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const tap=(x,y)=>{
    const rect=field.getBoundingClientRect();
    field.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true,pointerType:'touch',button:0,
      clientX:rect.left+x,clientY:rect.top+y,bubbles:true,cancelable:true}));
  };
  const wait=phase=>new Promise(resolve=>{
    const observer=new MutationObserver(()=>{
      if(game.phase===phase) {observer.disconnect();resolve(performance.now())}
    });
    observer.observe(park,{attributes:true,attributeFilter:['data-phase']});
  });
  const before=count.innerText;
  tap(188,280);
  check(!['windup','flight'].includes(game.phase),'View tap advanced pitch');
  const started=performance.now();
  action.click();
  tap(188,280);
  check(!game.swing && game.phase==='windup' && action.disabled,'Windup');
  const p=game.pitch;
  await wait('flight');
  const end=wait('review');
  if(number) {
    // 1: a miss, 115 ms early. 2: a late tap, 70 ms after the plate, always
    // a foul even on a chase. Later: contact, 21 ms early.
    const aim=p.crossing.clone();
    const miss=number===1, late=number===2;
    aim.x+=(aim.x<0?1:-1)*(miss?11.7:late?.5:2.35)*.0254;
    const pos=screen(aim);
    const when=p.releaseAt+p.flightMs+(miss?-115:late?70:-21);
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,when-performance.now())));
    tap(pos.x,pos.y);
    const swing=game.swing;
    check(swing,'Tap missed flight');
    tap(180,240);
    check(game.swing===swing,'Second tap replaced swing');
  }
  const review=await end;
  const ball=screen(proof.baseball.position), box=field.getBoundingClientRect();
  const output={ballInMittOnScreen:ball.x>0&&ball.x<box.width&&ball.y>0&&ball.y<box.height,number:number+1,before,pitch:$('pitch-info').textContent,inZone:p.inZone,
    releaseAfter:Math.round(p.releaseAt-started),flight:p.flightMs.toFixed(2),reviewAfter:Math.round(review-p.releaseAt),
    result:result.textContent,quality:quality.textContent,aim:game.swing?$('aim-readout').textContent:'–',
    timing:$('timing-error').textContent,count:count.textContent,done:!!game.result.terminal,tally:game.tally};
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
  const t=performance.now();
  action.click();
  if(phase()!=='windup'||!action.disabled)throw Error('Ready');
  let start,end;
  while(!end && performance.now()<t+14500) {
    await sleep();
    if(phase()==='flight')start??=performance.now();
    if(phase()==='review')end=performance.now();
  }
  const speed={'Fastball':1,'Changeup':.88,'Curveball':.82}[$('pitch-info').textContent.split(',')[0]];
  // Review opens once the late-tap window (100 ms) after the plate has passed.
  const expected=((rate===4?391.28:582.17)/speed+100)*rate;
  if(!end || !start || Math.abs(start-t-1000*95/60*rate)>300 || Math.abs(end-start-expected)>260 ||
    $('timing-error').textContent!=='No swing') throw Error(JSON.stringify({t,start,end,expected}));
  return {releaseMs:Math.round(start-t),type:$('pitch-info').textContent,ms:Math.round(end-start),expected:Math.round(expected),result:result.textContent};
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
  for (const [key,ms] of Object.entries({'13u':582,hs:460,mlb:391,youth:517})) {
    level.value=key;
    level.dispatchEvent(new Event('change'));
    check($('guide').textContent.includes(ms+' ms'),'Fastball time '+key);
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
  const {game,makePitch,LEVELS,delivery,RELEASE,baseball,screen,pitchPoint,animatePitch,finishPitch,contactQuality,
    CATCH_DEPTH,LATE_TAP_MS}=proof;
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  const tol=(a,b)=>Math.abs(a-b)<.0001;
  const choose=key=>{level.value=key;level.dispatchEvent(new Event('change'))};
  const setCamera=cam=>document.querySelector('[data-cam="'+cam+'"]').click();
  const stop=()=>cancelAnimationFrame(game.frame);
  const step=ms=>{stop();animatePitch(ms);stop()};
  const tap=(x,y,stamp)=>{
    const box=field.getBoundingClientRect();
    const e=new PointerEvent('pointerdown',{isPrimary:true,pointerType:'touch',button:0,
      clientX:box.left+x,clientY:box.top+y,cancelable:true});
    Object.defineProperty(e,'timeStamp',{value:stamp});
    field.dispatchEvent(e);
  };
  const data=[];
  for(const key of Object.keys(LEVELS)) {
    choose(key);
    const levelData=LEVELS[key],types=new Set();
    for(let n=1;n<=500;n++)types.add(makePitch(levelData,1,2,n).type.name);
    check(types.size===(key==='youth'?2:3)&&types.has('Fastball')&&types.has('Changeup'),'Pitch types');
    action.click();
    const p=game.pitch;
    step(p.windupAt+1000*RELEASE-1);
    check(game.phase==='windup','Early release');
    step(p.windupAt+1000*RELEASE+.01);
    check(game.phase==='flight'&&baseball.position.distanceTo(delivery.inHand(RELEASE))<1e-6,'Hand release');
    check(tol(p.crossing.z,0)&&p.release.x<0,'Plate plane or handedness');
    const atPlate=pitchPoint(p,1);
    check(tol(atPlate.z,0)&&tol(atPlate.x,p.x*17*.0254/2)&&tol(atPlate.y,
      levelData.zone[0]+(1-p.y)*(levelData.zone[1]-levelData.zone[0])/2),'Plate target');
    // Past the plate the ball carries on toward the camera and stops in the mitt.
    const past=pitchPoint(p,1.01), caught=pitchPoint(p,3);
    check(past.z>0&&past.z<CATCH_DEPTH&&tol(caught.z,CATCH_DEPTH)&&tol(pitchPoint(p,5).z,CATCH_DEPTH),'Past the plate');
    const row=[key,'mitt after '+(p.flightMs*(caught.z/(past.z/.01))).toFixed(1)+' ms',
      'hand vs nominal release depth '+((p.release.z+(levelData.rubberFt-levelData.extFt)*.3048)*100).toFixed(1)+' cm'];
    for(const cam of ['A','B']) {
      setCamera(cam);
      game.swing=null;
      const aim=p.crossing.clone();aim.x+=.0254*2;
      const pos=screen(aim);
      tap(pos.x,pos.y,p.releaseAt-1);
      tap(pos.x,pos.y,p.releaseAt+p.flightMs+LATE_TAP_MS);
      tap(1,1,p.releaseAt+50);
      check(!game.swing,'Outside flight/zone/late window');
      tap(pos.x,pos.y,p.releaseAt+p.flightMs-14);
      check(game.swing&&tol(game.swing.aimIn,2)&&tol(game.swing.timingMs,-14),key+cam+' aim');
      row.push(cam+' '+game.swing.aimIn.toFixed(4)+' in');
      game.swing=null;
      tap(pos.x,pos.y,p.releaseAt+p.flightMs+LATE_TAP_MS-1);
      check(game.swing&&tol(game.swing.aimIn,2)&&tol(game.swing.timingMs,LATE_TAP_MS-1),key+cam+' late tap');
    }
    data.push(row);
  }
  choose('13u');
  const sim=(inZone,swing=null)=>{
    action.click();stop();
    Object.assign(game.pitch,{inZone,edge:inZone?.6:1.3});
    game.swing=swing;
    finishPitch();
  };
  for(let i=0;i<4;i++)sim(false);
  check(game.result.text==='Walk'&&game.tally.walks===1&&game.tally.atBats===0,'Walk');
  action.click();
  sim(true);sim(true);sim(true,{aimIn:0,timingMs:-84});
  check(game.strikes===2&&game.result.text==='Foul ball','Two-strike foul');
  sim(true);
  check(game.result.text==='Strikeout looking'&&game.tally.strikeouts===1&&game.outs===1,'Called K');
  action.click();
  for(let i=0;i<3;i++)sim(false,{aimIn:11,timingMs:-12});
  check(game.result.text.includes('Strikeout swinging')&&game.tally.strikeouts===2,'Swinging K');
  const cases=[[0,0,'barrel'],[2.9,0,'solid'],[4,0,'weak'],[0,85,'foul'],[6.41,0,'miss']];
  for(const [aimIn,timingMs,kind] of cases)check(contactQuality({inZone:true},{aimIn,timingMs})===kind,kind);
  check(contactQuality({inZone:false,edge:1.3},{aimIn:2,timingMs:0})==='solid','Chase penalty');
  action.click();
  slow.click();
  action.click();
  const p=game.pitch;
  step(p.windupAt+4000*RELEASE-1);
  check(game.phase==='windup','Slow clip');
  step(p.windupAt+4000*RELEASE+.01);
  setCamera('B');
  const pos=screen(p.crossing);
  tap(pos.x,pos.y,p.releaseAt+4*(p.flightMs+11));
  check(tol(game.swing.timingMs,11)&&game.swing.aimIn<.0001,'Slow clock');
  step(p.releaseAt+4*(p.flightMs+LATE_TAP_MS)-1);
  check(game.phase==='flight'&&baseball.visible&&baseball.position.z>0,'Slow flight past the plate');
  step(p.releaseAt+4*(p.flightMs+LATE_TAP_MS)+1);
  check(game.phase==='review','Review');
  return {aimInches:data,cases,slow:'ok',walkAndKs:'ok',foul:'ok'};
}
// Worked check: the owner's phone swing. MLB fastball at 94.2 mph, tap about
// 2.3 in from the crossing, about 8 ms before the ball reaches the plate.
function ownerSwing() {
  const {game,RELEASE,screen,animatePitch,PITCH_TYPES}=proof;
  const stop=()=>cancelAnimationFrame(game.frame);
  const step=ms=>{stop();animatePitch(ms);stop()};
  const $=id=>document.getElementById(id);
  const rows=[];
  for(const [cam,inZone,edge,x,y] of [['A',true,.6,.3,-.2],['B',true,.6,.3,-.2],['A',false,1.3,1.3,.2],['A',false,1.67,.2,1.67]]) {
    level.value='mlb';level.dispatchEvent(new Event('change'));
    document.querySelector('[data-cam="'+cam+'"]').click();
    action.click();
    const p=game.pitch;
    Object.assign(p,{type:PITCH_TYPES[0],speed:94.2,flightMs:1000*(60.5-6.44)/(94.2*5280/3600),inZone,edge,x,y});
    step(p.windupAt+1000*RELEASE+.01);
    const aim=p.crossing.clone();aim.x+=2.3*.0254*Math.SQRT1_2;aim.y+=2.3*.0254*Math.SQRT1_2;
    const pos=screen(aim), box=field.getBoundingClientRect();
    const e=new PointerEvent('pointerdown',{isPrimary:true,pointerType:'touch',button:0,
      clientX:box.left+pos.x,clientY:box.top+pos.y,cancelable:true});
    Object.defineProperty(e,'timeStamp',{value:p.releaseAt+p.flightMs-8});
    field.dispatchEvent(e);
    step(p.releaseAt+p.flightMs+200);
    rows.push({camera:cam,pitch:inZone?'in zone':'chase, edge '+edge,aim:$('aim-readout').textContent,
      timing:$('timing-error').textContent,result:result.textContent,quality:quality.textContent});
  }
  return rows;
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
  const hidden=scene.children.filter(o=>o!==hitter.body&&o.visible);
  const background=scene.background;
  hidden.forEach(o=>o.visible=false);
  scene.background=new THREE.Color(0);
  scene.overrideMaterial=new THREE.MeshBasicMaterial({color:0xffffff});
  renderer.render(scene,camera);
  const gl=renderer.getContext(), w=gl.drawingBufferWidth, h=gl.drawingBufferHeight;
  const pixels=new Uint8Array(w*h*4);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  let lit=0;
  for(let i=0;i<pixels.length;i+=4) if(pixels[i]>8) lit++;
  hidden.forEach(o=>o.visible=true);
  scene.background=background;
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
      p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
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


try {
  await until(()=>log.includes('DevTools listening'), 'Chrome failed to start');
  const base = log.match(/ws:\/\/([^/]+)\//)[1];
  const targets = await (await fetch('http://'+base+'/json/list')).json();
  ws = new WebSocket(targets.find(x=>x.type==='page').webSocketDebuggerUrl);
  ws.onmessage = event => {
    const {id,result,error,method,params} = JSON.parse(event.data);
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
  const page = new URL('index.html',import.meta.url).href;
  // Local test harness only. Expose scene references for the proof cameras
  // without adding a side camera, debug APIs or a separate asset to the game.
  server=createServer((req,res)=>{
    res.setHeader('Content-Type','text/html; charset=utf-8');
    const source=readFileSync('index.html','utf8');
    res.end(req.url==='/proof/' ? source.replace("document.body.dataset.loaded=",
      "window.proof={THREE,renderer,scene,camera,delivery,baseball,RELEASE,game,pitchPoint,makePitch,screen,LEVELS,contactQuality,animatePitch,finishPitch,CATCH_DEPTH,LATE_TAP_MS,PITCH_TYPES,orbit,hitter,get L(){return L},get rubber(){return rubber}};document.body.dataset.loaded=") : source);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  const baseUrl='http://127.0.0.1:'+server.address().port;
  const requested = process.argv.slice(2).filter(s=>!s.startsWith('--'));
  const specs = requested.length ? requested : ['A-13u','B-13u','A-mlb','B-mlb','A-youth','camera','glove-closeup','delivery-sheet','swing','check','owner','look','look-test','batter','test'];
  for (const spec of specs) {
    if (!/^[\w.-]+$/.test(spec)) throw Error('Invalid shot name');
    const desktop = spec.startsWith('desktop');
    await changeSize(...(desktop?[1280,900,1]:[390,844,2]));
    const [cam,level,ball] = spec.replace('desktop-','').split('-');
    if(spec==='delivery-sheet' || spec==='glove-closeup' || spec.startsWith('detail')) {
      await go(baseUrl+'/proof/');
      const detail=spec.startsWith('detail') ? Number(spec.slice(-1)):0;
      const fn=spec==='glove-closeup'?gloveCloseup:deliverySheet;
      const data=await evaluate('('+fn.toString()+')('+detail+')');
      const file=(detail?'.proof-3/':'shots/')+spec+'.png';
      writeFileSync(file,Buffer.from(data,'base64'));
      console.log(file);
      continue;
    }
    if (['test','swing','check','owner','look','look-test','batter'].includes(spec)) {
      await runTests(spec,page,baseUrl);
      continue;
    }
    const url = page+'?cam='+(cam==='B'?'B':'A')+'&level='+(level||'13u')+(ball?'&ball='+ball:'');
    await go(url);
    if (spec==='camera') await evaluate('document.querySelector("#camera-toggle").click()');
    await shot(spec);
  }
  console.log('Console errors:',errors);
  if (errors) process.exitCode=1;
} finally {
  server?.close();
  // Some headless builds exit before returning a reply to Browser.close.
  if (ws?.readyState===1) await Promise.race([call('Browser.close').catch(()=>{}),sleep(750)]);
  else chrome.kill();
  if (chrome.exitCode==null) await Promise.race([once(chrome,'exit'),sleep(1200)]);
  ws?.close();
  rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:250});
}

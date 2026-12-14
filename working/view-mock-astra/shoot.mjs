// node shoot.mjs [A-13u B-13u A-mlb B-mlb A-youth camera delivery-sheet glove-closeup swing check test]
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
      console.log(log);
      if(log.result.startsWith('Swinging strike')) await shot('swing-miss');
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
    console.log('Rules & geometry',await evaluate('('+testRules.toString()+')()'));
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
    const aim=p.contact.clone();
    const miss=number===1;
    aim.x+=(aim.x<0?1:-1)*(miss?11.7:2.35)*.0254;
    const pos=screen(aim);
    const when=p.releaseAt+p.contactMs-(miss?115:21);
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,when-performance.now())));
    tap(pos.x,pos.y);
    const swing=game.swing;
    check(swing,'Tap missed flight');
    tap(180,240);
    check(game.swing===swing,'Second tap replaced swing');
  }
  const review=await end;
  const output={number:number+1,before,pitch:$('pitch-info').textContent,inZone:p.inZone,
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
  const expected=(rate===4?391.28:582.17)/speed*rate;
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
  const {game,makePitch,LEVELS,delivery,RELEASE,baseball,screen,pitchPoint,animatePitch,finishPitch,contactQuality}=proof;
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
    check(tol(p.contact.z,-5.5*.3048)&&p.release.x<0,'Depth or handedness');
    const atPlate=pitchPoint(p,1);
    check(tol(atPlate.z,0)&&tol(atPlate.x,p.x*17*.0254/2)&&tol(atPlate.y,
      levelData.zone[0]+(1-p.y)*(levelData.zone[1]-levelData.zone[0])/2),'Plate target');
    const row=[key];
    for(const cam of ['A','B']) {
      setCamera(cam);
      game.swing=null;
      const aim=p.contact.clone();aim.x+=.0254*2;
      const pos=screen(aim);
      tap(pos.x,pos.y,p.releaseAt-1);
      tap(pos.x,pos.y,p.releaseAt+p.flightMs);
      tap(1,1,p.releaseAt+50);
      check(!game.swing,'Outside flight/zone');
      tap(pos.x,pos.y,p.releaseAt+p.contactMs-14);
      check(game.swing&&tol(game.swing.aimIn,2)&&tol(game.swing.timingMs,-14),key+cam+' aim');
      row.push(game.swing.aimIn.toFixed(4));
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
  const pos=screen(p.contact);
  tap(pos.x,pos.y,p.releaseAt+4*(p.contactMs-11));
  check(tol(game.swing.timingMs,-11)&&game.swing.aimIn<.0001,'Slow clock');
  step(p.releaseAt+4*p.flightMs-1);
  check(game.phase==='flight','Slow flight');
  step(p.releaseAt+4*p.flightMs+1);
  check(game.phase==='review','Review');
  return {aimInches:data,cases,slow:'ok',walkAndKs:'ok',foul:'ok'};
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
      "window.proof={THREE,renderer,scene,camera,delivery,baseball,RELEASE,game,pitchPoint,makePitch,screen,LEVELS,contactQuality,animatePitch,finishPitch,get L(){return L},get rubber(){return rubber}};document.body.dataset.loaded=") : source);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  const baseUrl='http://127.0.0.1:'+server.address().port;
  const requested = process.argv.slice(2).filter(s=>!s.startsWith('--'));
  const specs = requested.length ? requested : ['A-13u','B-13u','A-mlb','B-mlb','A-youth','camera','glove-closeup','delivery-sheet','swing','check','test'];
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
    if (spec==='test' || spec==='swing' || spec==='check') {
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

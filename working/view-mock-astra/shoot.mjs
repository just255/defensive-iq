// node shoot.mjs [physics A-13u B-13u A-mlb B-mlb A-youth camera delivery-sheet glove-closeup swing swing-rig check owner sweep hit follow look look-test batter test]
// Node 22+ and Chrome. CHROME can point to a Chrome Headless Shell executable.
// Only the new, private headless process is controlled here.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { createServer } from 'node:http';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
// Every output file goes through here, so its folder exists on a fresh checkout.
function writeOut(path,buf) {
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(path,buf);
}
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
async function shot(name,file='shots/'+name+'.png') {
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
  console.log(name,await evaluate('JSON.stringify({viewport:[innerWidth,innerHeight],frame:[field.clientWidth,field.clientHeight],scroll:document.documentElement.scrollWidth,settings:[...document.querySelectorAll("output")].map(x=>x.textContent),readout:document.querySelector("#readout").innerText})'));
  const {data} = await call('Page.captureScreenshot',{format:'png',fromSurface:true});
  writeOut(file,Buffer.from(data,'base64'));
}
async function deliverySheet(detail=false) {
  const {THREE,delivery,renderer,scene,camera,baseball,RELEASE,pitchAt,throwPitch,PITCH_TYPES,L,rubber}=window.proof;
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
  delivery.pose(RELEASE);
  const pitch=throwPitch({type:PITCH_TYPES[0],x:0,y:0,speed:L.mph},delivery.inHand(RELEASE));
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
    await go(testPage+'?level=13u&seed=atbats');
    await evaluate(RIG_INSTALL);
    // Two live at-bats with real-time rAF and pointer events. Measure the
    // feedback from the page after each pitch, including the first take.
    // The second at-bat's contact taps sit 1.2 in under the ball, to lift it.
    const failed=[];
    for (let ab=0;ab<2;ab++) {
      let done=false;
      for (let n=0;n<8 && !done;n++) {
        const log=await evaluate('('+playPitch.toString()+')('+n+','+ab+','+MISS_EARLY_MS+')');
        console.log('At-bat '+(ab+1),JSON.stringify(log));
        // R16 (plan-7): every swing, whatever its kind, whips the batter to the contact frame.
        if(log.r16) {
          printRow(log.r16);
          if(!log.r16.pass) failed.push(log.r16.id);
        }
        if(!ab && log.result.startsWith('Swinging strike')) await shot('swing-miss');
        if(!ab && n===2) await shot('swing-late');
        if(!ab && log.quality) await shot('swing-live-contact');
        if(log.done) {
          done=true;
          await evaluate('action.click()');
          if(await evaluate('park.dataset.phase!=="ready" || count.textContent!=="0–0"')) throw Error('Reset');
        }
      }
      if(!done) throw Error('Incomplete at-bat '+(ab+1));
    }
    if(failed.length) throw Error('swing failed: '+failed.join(' '));
    return;
  }
  if(spec==='swing-rig') {
    await swingRig(testPage);
    return;
  }
  if(spec==='physics') {
    // Tin League's baseline CSVs and ported test cases against the physics section of index.html (the checks
    // read the page's tl-physics and tl-play script blocks, so they test the code the page runs).
    for(const script of ['physics-check.mjs','play-check.mjs']) {
      const run=spawnSync(process.execPath,[script],{encoding:'utf8'});
      process.stdout.write(run.stdout.split('\n').filter(l=>/worst|PASS|FAIL|rows|passed|failed|CONTACT|PLAY|LEVEL|Sweep|\|/.test(l)).join('\n')+'\n');
      if(run.status!==0) throw Error(script+' failed:\n'+run.stdout.slice(-2000)+run.stderr.slice(-2000));
    }
    return;
  }
  if(spec==='sweep') {
    // "Low pops up, top grounds out": a fastball down the middle, the tap on time and straight above or below
    // the ball's center, every half inch.
    for(const lvl of ['13u','mlb']) {
      for(let dy=4;dy>=-4.5;dy-=.5) {
        await go(testPage+'?level=13u&seed=sweep');
        const row=await evaluate(`(${hitCase.toString()})('${lvl}','A',0,0,0,0,${dy},0)`);
        row.result=await evaluate('proof.hitEnd()');
        row.label=await evaluate('quality.textContent');
        console.log('Sweep',JSON.stringify(row));
      }
    }
    return;
  }
  if(spec==='hit') {
    // The batted-ball shots, 13U, camera B (wide), a seeded at-bat. Each case is a tap on the Count's middle
    // fastball; the frame is the first one 40% into the play where the ball is on screen.
    const cases=[['hit-flight',-1.5,0.45],['hit-popup',-4,0.2],['hit-grounder',2,0.3]];
    for(const [name,dy,share] of cases) {
      await go(testPage+'?level=13u&seed=shots');
      const row=await evaluate(`(${hitCase.toString()})('13u','B',0,0,0,0,${dy},-5)`);
      let shown=false;
      for(let s=share*row.play_s;s<row.play_s && !shown;s+=.05) shown=await evaluate(`proof.hitAt(${s})`);
      console.log(name,JSON.stringify(row),'ball on screen:',shown);
      await shot(name);
    }
    // A hit, then its review: the result, the pitch path and the batted ball's trail.
    await go(testPage+'?level=13u&seed=shots');
    const row=await evaluate(`(${hitCase.toString()})('13u','B',0,0,0,-1.6,-1,-12)`);
    console.log('hit-result',JSON.stringify(row),await evaluate('proof.hitEnd()'),await evaluate('quality.textContent'));
    await shot('hit-result');
    return;
  }
  if(spec==='follow') {
    // SHEET-6's ball follow, 13U, camera B, seeded. Expected values are the source's (at_bat_camera.gd), typed here
    // as literals: 22.5 deg down, 21 m out, at most 8 m past the wall. "Settled": the ball's ground point has moved
    // under 0.02 m a frame (1.2 m/s) for the last 60 frames.
    const check=(ok,msg)=>{if(!ok)throw Error('Follow: '+msg)};
    const fmt=x=>+x.toFixed(2), span=xs=>xs.length?fmt(Math.min(...xs))+'..'+fmt(Math.max(...xs)):'none';
    const trace=async(name,lvl,dy,until)=>{
      await go(testPage+'?level=13u&seed=follow');
      await evaluate(`document.querySelector('[data-cam="B"]').click()`);
      const presetB=await evaluate('('+presetSnapshot.toString()+')()');
      const row=await evaluate(`(${hitCase.toString()})('${lvl}','B',0,0,0,0,${dy},-5)`);
      const tr=await evaluate(`(${followTrace.toString()})(${until})`);
      return {row,tr,presetB,R:(await evaluate(`proof.LEVELS['${lvl}'].wallFt`))*.3048};
    };
    for(const [name,dy,shotAt] of [['fly',-1.5,1.5],['popup',-4,null],['grounder',2,2]]) {
      const {row,tr,presetB,R}=await trace(name,'13u',dy,Infinity);
      const F=tr.frames;
      check(row.kind==='in_play' && F.length>30,name+': no ball in play');
      // Starts from where the camera was: no cut on the contact frame.
      check(F[0].moved<1e-6,name+': cut at contact ('+F[0].moved+' m)');
      // Aims at the ground under the ball, every frame.
      const aim=Math.max(...F.map(f=>f.aimErr));
      check(aim<0.5,name+': not aimed at the ground point (worst '+aim+' deg)');
      // The latched heading: from 0.25 s on, the camera stays behind the ground point along the launch heading.
      const head=Math.max(...F.filter(f=>f.s>=0.25).map(f=>f.heading));
      check(head<3,name+': off the launch heading (worst '+head+' deg)');
      // Never more than 8 m past the wall.
      const camR=Math.max(...F.map(f=>f.camR));
      check(camR<=R+8+1e-6,name+': past the wall hold ('+camR+' m, wall '+R+' m)');
      // Settled frames: 22.5 deg down within 2, 21 m from the ground point within 1.
      const settled=F.filter((f,i)=>i>=60 && F.slice(i-60,i+1).every((g,j,a)=>!j || Math.hypot(g.gx-a[j-1].gx,g.gz-a[j-1].gz)<0.02));
      // A fly or popup is caught while still moving, so the play ends before it settles (reported, SHEET-6).
      check(name!=='grounder' || settled.length>=30,name+': only '+settled.length+' settled frames');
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
        '| aim worst',fmt(aim),'heading worst',fmt(head),'| cam max',fmt(camR),'m, wall+8',fmt(R+8),'| ring',ring);
      if(name==='fly') await shot('follow-return');
      if(shotAt!==null) {
        await trace(name,'13u',dy,shotAt);
        await shot('follow-'+name);
      }
    }
    // The wall hold, on the function itself (no tap reaches a wall in the Count): a ground point 40 m past the
    // 13U wall at bearing 20 deg is held at wall + 8 m on that bearing, 21 sin 22.5 = 8.03635 m up; one 30 m out
    // straight away sits 21 cos 22.5 = 19.40147 m behind it.
    const hold=await evaluate(`(()=>{const {TL,followWant,LEVELS}=proof, L=LEVELS['13u'];
      const park=TL.PlayCount.park_of({baseFt:L.baseFt,wallFt:L.wallFt,fenceH:3,tlSpots:false}), b=20*Math.PI/180;
      const R=L.wallFt*.3048, dir=new TL.Vec3(Math.sin(b),0,-Math.cos(b));
      const far=followWant(dir.mul(R+40),dir,park), near=followWant(new TL.Vec3(0,0,-30),new TL.Vec3(0,0,-1),park);
      return {R,farR:Math.hypot(far.x,far.z),farY:far.y,farBearing:Math.atan2(far.x,-far.z)*180/Math.PI,near:[near.x,near.y,near.z]}})()`);
    console.log('Follow wall hold',JSON.stringify(hold));
    check(Math.abs(hold.farR-hold.R-8)<1e-6 && Math.abs(hold.farY-8.03635)<1e-4 && Math.abs(hold.farBearing-20)<1e-6,'wall hold');
    check(Math.abs(hold.near[0])<1e-9 && Math.abs(hold.near[1]-8.03635)<1e-4 && Math.abs(hold.near[2]+30-19.40147)<1e-4,'orbit');
    console.log('Follow: PASS');
    return;
  }
  if(spec==='check') {
    await go(testPage+'?level=13u');
    console.log('Rules & geometry',JSON.stringify(await evaluate('('+testRules.toString()+')()')));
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
  // The real-time clock is measured on the proof page, which can read the pitch's physics flight time.
  await go(testPage+'?level=13u');
  for(const rate of [1,4]) {
    if(rate===4) await evaluate('slow.click()');
    const times=await evaluate('('+realClock.toString()+')('+rate+')');
    console.log('File x'+rate,times);
  }
  await changeSize(1280,900,1);
  await go(baseUrl+'/demo/?level=13u');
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
async function playPitch(number,ab,missEarlyMs) {
  const {game,screen,SWING_CONTACT}=proof, $=id=>document.getElementById(id);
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
  await wait('flight');
  const end=wait('review');
  let tapAt=null;
  if(number) {
    // 1: a miss, missEarlyMs early. 2: a late tap, 40 ms after the plate (TL's
    // window is 60 ms). Later: contact, 21 ms early, 2.35 in to the side.
    const aim=p.crossing.clone();
    const miss=number===1, late=number===2;
    aim.x+=(aim.x<0?1:-1)*(miss?11.7:late?.5:2.35)*.0254;
    if(ab && !miss && !late) aim.y-=1.2*.0254;
    const pos=screen(aim);
    const when=p.releaseAt+p.flightMs+(miss?-missEarlyMs:late?40:-21);
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,when-performance.now())));
    tapAt=tap(pos.x,pos.y);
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
    contact:game.swing?game.swing.contact.kind+(game.swing.contact.contact?' '+game.swing.contact.exit_mph.toFixed(1)+' mph '+game.swing.contact.launch_deg.toFixed(1)+'°':''):'–',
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
  const t=performance.now();
  action.click();
  if(phase()!=='windup'||!action.disabled)throw Error('Ready');
  let start,end;
  while(!end && performance.now()<t+14500) {
    await sleep();
    if(phase()==='flight')start??=performance.now();
    if(phase()==='review')end=performance.now();
  }
  // Review opens once the late-tap window (TL's 60 ms) after the plate has passed; the flight time is the
  // physics path's, read from the pitch.
  const {game,LATE_TAP_MS}=proof;
  const expected=(game.pitch.flightMs+LATE_TAP_MS)*rate;
  if(game.swing) throw Error('Swing on an untouched pitch');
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
  const {game,makePitch,LEVELS,delivery,RELEASE,baseball,screen,pitchAt,animatePitch,finishPitch,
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
    // Tin League's solve aims the pitch at the Count's target; it must arrive there (1 mm).
    const atPlate=pitchAt(p,p.flightMs), mm=(a,b)=>Math.abs(a-b)<.001;
    check(tol(atPlate.z,0)&&mm(atPlate.x,p.x*17*.0254/2)&&mm(atPlate.y,Math.max(3*.0254,
      levelData.zone[0]+(1-p.y)*(levelData.zone[1]-levelData.zone[0])/2)),'Plate target');
    // Past the plate the ball carries on toward the camera and stops in the mitt.
    const past=pitchAt(p,p.flightMs+5), caught=pitchAt(p,p.caughtMs);
    check(past.z>0&&past.z<CATCH_DEPTH&&Math.abs(caught.z-CATCH_DEPTH)<1e-6&&Math.abs(pitchAt(p,9e5).z-CATCH_DEPTH)<1e-6,'Past the plate');
    const row=[key,p.type.name+' '+p.speed.toFixed(1)+' mph, '+p.flightMs.toFixed(1)+' ms to the plate, mitt after '+p.caughtMs.toFixed(1)+' ms',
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
  // The count rules, fed Tin League contact results of each kind (contact.gd:61-81).
  const contact=(kind,hit=false,dt_ms=-12)=>({point:null,timingMs:dt_ms,aimIn:0,contact:{kind,contact:hit,dt_ms}});
  const sim=(inZone,swing=null)=>{
    action.click();stop();
    Object.assign(game.pitch,{inZone});
    game.swing=swing;game.play=null;
    finishPitch();
  };
  for(let i=0;i<4;i++)sim(false);
  check(game.result.text==='Walk'&&game.tally.walks===1&&game.tally.atBats===0,'Walk');
  action.click();
  sim(true);sim(true);sim(true,contact('foul',true));
  check(game.strikes===2&&game.result.text==='Foul ball','Two-strike foul');
  sim(true);
  check(game.result.text==='Strikeout looking'&&game.tally.strikeouts===1&&game.outs===1,'Called K');
  action.click();
  sim(false,contact('swinging_strike'));sim(false,contact('swinging_strike',false,-90));
  check(game.result.text==='Swinging strike — way early','Miss reason');
  sim(false,contact('swinging_strike',true));
  check(game.result.text.includes('Strikeout swinging (foul tip)')&&game.tally.strikeouts===2,'Foul tip K');
  // Tin League's contact on a real 13U fastball down the middle: the tap's height decides the launch.
  action.click();action.click();
  const q=game.pitch;
  Object.assign(q,{type:proof.PITCH_TYPES[0],speed:LEVELS['13u'].mph,x:0,y:0});
  step(q.windupAt+1000*RELEASE+.01);
  const at=(dy,dx=0,ms=0)=>{const pt=q.crossing.clone();pt.x+=dx*.0254;pt.y+=dy*.0254;return proof.swingAt(q,pt,q.flightMs+ms).contact};
  const low=at(-2), mid=at(0), high=at(2);
  check(low.kind==='in_play'&&mid.kind==='in_play'&&high.kind==='in_play','Contact at the plate');
  check(low.launch_deg>mid.launch_deg&&mid.launch_deg>high.launch_deg,'Low tap lifts, high tap tops');
  check(at(0,7).kind==='swinging_strike'&&!at(0,7).contact,'Off the disc misses');
  check(at(0,0,61).kind==='swinging_strike'&&!at(0,0,61).contact,'61 ms late misses');
  const contactRows={low:[low.exit_mph,low.launch_deg].map(x=>+x.toFixed(1)),mid:[mid.exit_mph,mid.launch_deg].map(x=>+x.toFixed(1)),high:[high.exit_mph,high.launch_deg].map(x=>+x.toFixed(1))};
  step(q.releaseAt+q.flightMs+LATE_TAP_MS+1);
  choose('13u');
  slow.click();
  action.click();
  const p=game.pitch;
  step(p.windupAt+4000*RELEASE-1);
  check(game.phase==='windup','Slow clip');
  step(p.windupAt+4000*RELEASE+.01);
  setCamera('B');
  // 7 in wide: a miss, so the pitch flies on to the mitt.
  const wide=p.crossing.clone();wide.x+=(wide.x<0?1:-1)*7*.0254;
  const pos=screen(wide);
  tap(pos.x,pos.y,p.releaseAt+4*(p.flightMs+11));
  check(tol(game.swing.timingMs,11)&&Math.abs(game.swing.aimIn-7)<.001&&!game.swing.contact.contact,'Slow clock');
  step(p.releaseAt+4*(p.flightMs+p.caughtMs)/2);
  check(game.phase==='flight'&&baseball.visible&&baseball.position.z>0,'Slow flight past the plate');
  step(p.releaseAt+4*(p.flightMs+LATE_TAP_MS)-1);
  check(game.phase==='flight'&&!baseball.visible,'Hidden in the mitt');
  step(p.releaseAt+4*(p.flightMs+LATE_TAP_MS)+1);
  check(game.phase==='review','Review');
  return {aimInches:data,contact13uMphDeg:contactRows,slow:'ok',walkAndKs:'ok',foul:'ok'};
}
// Worked check: the owner's phone swing. MLB fastball at 94.2 mph, tap about
// 2.3 in from the crossing, about 8 ms before the ball reaches the plate.
// The owner did not say which way his tap was off, so every direction is run. Each row is a full pitch through
// the page: the physics fastball from the hand, the tap event, Tin League's contact and the simulated play.
function ownerSwing() {
  const {game,RELEASE,screen,animatePitch,PITCH_TYPES,TL,toTL}=proof;
  const stop=()=>cancelAnimationFrame(game.frame);
  const step=ms=>{stop();animatePitch(ms);stop()};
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
    step(p.windupAt+1000*RELEASE+.01);
    const aim=p.crossing.clone();aim.x+=dx;aim.y+=dy;
    const pos=screen(aim), box=field.getBoundingClientRect();
    const e=new PointerEvent('pointerdown',{isPrimary:true,pointerType:'touch',button:0,
      clientX:box.left+pos.x,clientY:box.top+pos.y,cancelable:true});
    Object.defineProperty(e,'timeStamp',{value:p.releaseAt+p.flightMs-8});
    field.dispatchEvent(e);
    const c=game.swing.contact, play=game.play;
    step(p.releaseAt+1000*(play?play.t_end:p.flightMs/1000+.2)+1);
    let carry='';
    if(c.kind==='in_play') {
      const s=c.state, f=TL.Flight.predict(s.contact_at,s.velocity,12,s.spin);
      carry=(f.distance/.3048).toFixed(0)+' ft in the air, hang '+f.hang.toFixed(2)+' s';
    }
    rows.push({camera:cam,tap:dir+' 2.3 in, 8 ms early',aim:$('aim-readout').textContent,timing:$('timing-error').textContent,
      kind:c.kind,exit_mph:+c.exit_mph.toFixed(1),launch_deg:+c.launch_deg.toFixed(1),spray_deg:+c.spray_deg.toFixed(1),
      carry,result:result.textContent,label:quality.textContent,playSeconds:play?+(play.t_end-play.t_contact).toFixed(2):null});
  }
  return rows;
}
// One pitch through the page with the clock under control: `level`, camera `cam`, a pitch of PITCH_TYPES[`type`]
// at the Count's (x, y), a tap `dx`, `dy` inches from the crossing, `ms` from plate arrival. Stops after the tap and
// returns a summary; `proof.hitAt(s)` then shows the play `s` seconds after contact, `proof.hitEnd()` the review.
function hitCase(level,cam,type,x,y,dx,dy,ms) {
  const {game,RELEASE,screen,animatePitch,PITCH_TYPES,TL,LEVELS}=proof;
  const stop=()=>cancelAnimationFrame(game.frame);
  const step=t=>{stop();animatePitch(t);stop()};
  window.level.value=level;window.level.dispatchEvent(new Event('change'));
  document.querySelector('[data-cam="'+cam+'"]').click();
  action.click();
  const p=game.pitch;
  Object.assign(p,{type:PITCH_TYPES[type],speed:LEVELS[level].mph*PITCH_TYPES[type].speedRatio,x,y,inZone:Math.max(Math.abs(x),Math.abs(y))<=1});
  step(p.windupAt+1000*RELEASE+.01);
  const aim=p.crossing.clone();aim.x+=dx*.0254;aim.y+=dy*.0254;
  const pos=screen(aim), box=field.getBoundingClientRect();
  const e=new PointerEvent('pointerdown',{isPrimary:true,pointerType:'touch',button:0,
    clientX:box.left+pos.x,clientY:box.top+pos.y,cancelable:true});
  Object.defineProperty(e,'timeStamp',{value:p.releaseAt+p.flightMs+ms});
  field.dispatchEvent(e);
  const c=game.swing?.contact, play=game.play;
  proof.hitAt=s=>{step(p.releaseAt+1000*(c.t_contact+s));return proof.onScreen()};
  proof.hitEnd=()=>{step(p.releaseAt+1000*(play?play.t_end:p.flightMs/1000+.1)+1);return result.textContent};
  proof.onScreen=()=>{const q=screen(proof.baseball.position),b=field.getBoundingClientRect();return q.x>4&&q.x<b.width-4&&q.y>4&&q.y<b.height-4};
  let carry=null;
  if(c?.kind==='in_play') {
    const f=TL.Flight.predict(c.state.contact_at,c.state.velocity,12,c.state.spin);
    carry=+(f.distance/.3048).toFixed(0);
  }
  return {level,cam,pitch:p.type.name+' '+p.speed.toFixed(1),tap:{dx,dy,ms},kind:c?.kind??'no swing',
    exit_mph:c?+c.exit_mph.toFixed(1):null,launch_deg:c?+c.launch_deg.toFixed(1):null,spray_deg:c?+c.spray_deg.toFixed(1):null,
    carry_ft:carry,ruling:play?.ruling??null,play_s:play?+(play.t_end-play.t_contact).toFixed(2):null,
    hang_or_pickup_s:play?+(play.t_ball-play.t_contact).toFixed(2):null};
}
// After `hitCase`: play the batted ball frame by frame at 60 fps of play time, up to `untilS` s after contact or the
// play's end, and measure the camera each frame against the ball's ground point (the Count's frame; TL's frame for
// distances from home). `dir`: the launch's horizontal heading, the one the follow must latch.
function followTrace(untilS=Infinity) {
  const {game,camera,baseball,toTL,THREE,animatePitch,landingRing}=proof;
  const p=game.pitch, c=game.swing.contact;
  const stop=()=>cancelAnimationFrame(game.frame);
  const step=t=>{stop();animatePitch(t);stop()};
  const deg=r=>r*180/Math.PI, flatR=q=>{const t=toTL(q);return Math.hypot(t.x,t.z)};
  const dir=new THREE.Vector3(c.state.velocity.x,0,c.state.velocity.z).normalize();
  const frames=[], before=camera.position.clone();
  for(let n=0;n/60<=untilS;n++) {
    step(p.releaseAt+1000*(c.t_contact+n/60));
    if(game.phase==='review') break;
    if(game.phase!=='play') continue;
    camera.updateMatrixWorld();
    const f=camera.getWorldDirection(new THREE.Vector3());
    const g=new THREE.Vector3(baseball.position.x,0,baseball.position.z);
    const toG=g.clone().sub(camera.position);
    const off=toG.clone().setY(0).normalize();
    frames.push({s:n/60,down:deg(Math.asin(-f.y)),dist:camera.position.distanceTo(g),aimErr:deg(f.angleTo(toG)),
      heading:deg(off.angleTo(dir)),camR:flatR(camera.position),ballR:flatR(g),ballY:baseball.position.y,
      gx:g.x,gz:g.z,ring:landingRing.visible,moved:camera.position.distanceTo(before)});
  }
  return {frames,phase:game.phase,result:result.textContent};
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
const R14_COUNTS=[[/81\s*\/\s*(?:120|SWING_HZ)/g,1],[/92\s*\/\s*(?:120|SWING_HZ)/g,1],[/\.675/g,0],[/\.7667/g,0],
  [/\.842/g,1],[/1\.2667/g,0]];
function printRow({id,pass,text}) {
  console.log('['+(pass?'PASS':'FAIL')+'] '+id+' '+text);
}
async function swingRig(testPage) {
  const url=testPage+'?level=hs&seed=rig', failed=[];
  const report=rows=>rows.forEach(r=>{printRow(r);if(!r.pass)failed.push(r.id)});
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
  await group(['R1live','R5live','R6','R3live','R7','R16pre','R16'],'('+rigLive.toString()+')('+MISS_EARLY_MS+')');
  await open(390,844);
  await group(['R9','R9g','R10','R11','R12','R12i','R12r','R12p','R15'],'('+rigLevels.toString()+')('+U_OFFSET_FRAMES+')');
  // R13corner's worst frame for the shot: HS at 390x844, the shots' size.
  let cornerWorst=null;
  for(const [width,height] of [[390,844],[412,915]]) {
    await open(width,height);
    const rows=await group(['R13','R13corner','R13whip'],'('+rigView.toString()+')()');
    if(width===390) cornerWorst=rows.find(r=>r.id==='R13corner'&&r.level==='hs')?.worst??null;
  }
  const parts=readFileSync('index.html','utf8').split('<script id="pitching-alt"');
  const counts=R14_COUNTS.map(([re])=>(parts[0].match(re)||[]).length), expected=R14_COUNTS.map(([,n])=>n);
  report([{id:'R14',pass:parts.length===2&&counts.join()===expected.join(),
    text:'counts '+counts.join(', ')+' (expected '+expected.join(', ')+'; pitching-alt found '+(parts.length-1)+' time(s))'}]);
  // The shots: HS, 390x844, view B unless named. The composed frames are plan-7's "Readings stated".
  await open(390,844);
  await evaluate('proof.selectCamera("B");proof.nextAtBat()');
  await shot('swing-stance');
  await evaluate('rig.startMiddle();proof.animatePitch(proof.game.pitch.windupAt+1000*proof.RELEASE+.01);cancelAnimationFrame(proof.game.frame)');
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
// The page's lit-pixel counter (`window.pix`), installed once per page load, for batterCheck and rig.
function installPix() {
  if(window.pix) return;
  const {THREE,renderer,scene,camera}=proof;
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
    renderer.render(scene,camera);
    const gl=renderer.getContext(), w=gl.drawingBufferWidth, h=gl.drawingBufferHeight, px=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);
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
  window.pix={lit};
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
  // A touch at (x, y) CSS px in the field; returns the event's time stamp (the page's tap time).
  const tap=(x,y)=>{
    const rect=field.getBoundingClientRect();
    const e=new PointerEvent('pointerdown',{isPrimary:true,pointerType:'touch',button:0,
      clientX:rect.left+x,clientY:rect.top+y,bubbles:true,cancelable:true});
    field.dispatchEvent(e);
    return e.timeStamp;
  };
  // Resolves with performance.now() when the game enters `phase`.
  const waitPhase=(phase,ms=30000)=>new Promise((resolve,reject)=>{
    const observer=new MutationObserver(()=>{
      if(game.phase===phase) {observer.disconnect();clearTimeout(timer);resolve(performance.now())}
    });
    const timer=setTimeout(()=>{observer.disconnect();reject(Error('No '+phase+' phase'))},ms);
    observer.observe(park,{attributes:true,attributeFilter:['data-phase']});
  });
  // Every hitter.pose call (the one animatePitch makes in its frame) as [performance.now(), clip t], until restore().
  const logPoses=()=>{
    const log=[], pose=hitter.pose;
    hitter.pose=t=>{log.push([performance.now(),t]);pose(t)};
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
    return Object.assign(game.pitch,{type:PITCH_TYPES[0],speed:proof.L.mph,x:0,y:0,inZone:true});
  };
  // The check's own pitch of `type` at the Count's (x, y), from the hand at the release frame (as selectLevel throws).
  const throwAt=(x,y,type=PITCH_TYPES[0])=>{
    delivery.pose(RELEASE);
    return throwPitch({type,x,y,speed:proof.L.mph*type.speedRatio},delivery.inHand(RELEASE));
  };
  const knuckles=side=>W(hitter.bones[side+'HandPinky1']).add(W(hitter.bones[side+'HandIndex1'])).multiplyScalar(.5);
  // A hand's knuckles to the bat's axis (batLine first brings the world matrices up to date).
  const offAxis=side=>{
    const {knob,dir}=hitter.batLine(), d=knuckles(side).sub(knob);
    return d.addScaledVector(dir,-d.dot(dir)).length();
  };
  // Every mesh under `root` drawn with `material`; returns the undo.
  const paint=(root,material)=>{
    const old=new Map();
    root.traverse(o=>{if(o.isMesh){old.set(o,o.material);o.material=material}});
    return ()=>old.forEach((m,o)=>o.material=m);
  };
  // The px lit red above LIT_RED in a render of `shown` alone, and their box (pix.lit).
  const LIT_RED=60;
  const lit=shown=>pix.lit(shown,LIT_RED,true);
  // The hands' close camera from CROP_DIRS[i] (tried in this order): at the hands' midpoint plus the direction,
  // CLOSE_M body-scaled meters out, looking at the midpoint, its `up` as listed (-Z for the one from above).
  const CROP_PX=80, CROP_RATIO=8, CLOSE_M=.9;
  const CROP_DIRS=[{dir:[1,.3,0],up:[0,1,0]},{dir:[0,.3,-1],up:[0,1,0]},{dir:[-1,.3,0],up:[0,1,0]},
    {dir:[0,1,.2],up:[0,0,-1]}];
  const cropCamera=i=>{
    hitter.body.updateMatrixWorld(true);
    const at=knuckles('Left').add(knuckles('Right')).multiplyScalar(.5), crop=new THREE.PerspectiveCamera(35,1,.01,20);
    crop.position.copy(at).addScaledVector(new THREE.Vector3(...CROP_DIRS[i].dir).normalize(),CLOSE_M*hitter.body.scale.x);
    crop.up.set(...CROP_DIRS[i].up);
    crop.lookAt(at);
    crop.updateMatrixWorld();
    return crop;
  };
  // Per direction, whether each hand is visible: the first mesh under hitter.body that a ray from the close camera to
  // the hand's knuckles meets lies under that hand's bone. The skinned meshes are hit in the current pose (their
  // bone matrices and bounds brought up to date; the bounds are put back).
  const handsSight=()=>{
    hitter.body.updateMatrixWorld(true);
    const skinned=[];
    hitter.body.traverse(o=>{
      if(!o.isSkinnedMesh) return;
      skinned.push([o,o.boundingSphere?.clone()??null,o.boundingBox?.clone()??null]);
      o.skeleton.update();
      o.computeBoundingSphere();
      o.computeBoundingBox();
    });
    const ray=new THREE.Raycaster();
    const sight=CROP_DIRS.map(({dir},i)=>{
      const crop=cropCamera(i), seen={dir};
      ray.camera=crop;
      for(const side of ['Right','Left']) {
        ray.set(crop.position,knuckles(side).sub(crop.position).normalize());
        let o=ray.intersectObject(hitter.body,true).find(h=>h.object.isMesh)?.object;
        while(o && o!==hitter.bones[side+'Hand']) o=o.parent;
        seen[side]=!!o;
      }
      return seen;
    });
    skinned.forEach(([o,sphere,box])=>{o.boundingSphere=sphere;o.boundingBox=box});
    return sight;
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
  window.rig={tap,waitPhase,logPoses,untilPose,peakAfter,startMiddle,throwAt,knuckles,offAxis,paint,lit,handsSight,
    handsCrop,W,table,EXACT,near,setLevel};
}
// The page expressions that install `window.pix`, and `window.pix` (when absent) then `window.rig`.
const PIX_INSTALL='('+installPix.toString()+')()', RIG_INSTALL=PIX_INSTALL+';('+rigHelpers.toString()+')()';
// swing-rig pure rows: R1-R5 and R8 on the page's swingClipTime `f`, and R12u on the arm IK's elbowTarget.
function rigPure() {
  const {THREE,swingClipTime:f,elbowTarget,delivery,L,RELEASE,LOAD_START,LOAD_LEAD_S,SWING_LOAD,SWING_CONTACT,WHIP_S,
    CONTACT_POSE_MS,DISPLAY_HZ,LATE_TAP_MS}=proof;
  const {EXACT,near}=rig, {rows,row}=rig.table(), s=x=>x.toFixed(6);
  const margin=1000*(RELEASE-LOAD_START-SWING_LOAD);
  row('R1',margin>0&&near(f(RELEASE),SWING_LOAD),'load margin '+margin.toFixed(3)+' ms (LOAD_LEAD_S '+
    (1000*LOAD_LEAD_S).toFixed(1)+' ms); f(RELEASE) '+s(f(RELEASE))+', SWING_LOAD '+s(SWING_LOAD));
  row('R2',near(f(LOAD_START-.001),0)&&near(f(LOAD_START+.3),.3),
    'f(LOAD_START-.001) '+s(f(LOAD_START-.001))+', f(LOAD_START+.3) '+s(f(LOAD_START+.3)));
  // The taps of R3, R4 and R8: the release, 0.2 s after it, the middle fastball on time, the latest tap, one in the load.
  const taps=[['release',RELEASE],['release+0.2',RELEASE+.2],['on time',RELEASE+L.fastballMs/1000],
    ['latest',RELEASE+(L.fastballMs+LATE_TAP_MS)/1000],['in the load',LOAD_START+.3]];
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
  const {game,nextAtBat,screen,SWING_LOAD,SWING_CONTACT,WHIP_S}=proof;
  const {tap,waitPhase,logPoses,untilPose,peakAfter,startMiddle,near}=rig, {rows,row}=rig.table();
  const ms=x=>x.toFixed(1), clipT=e=>e?e[1].toFixed(6):'none';
  const SLOW=4;  // the Slow x4 button
  const {log,restore}=logPoses();
  // A tap on the pitch's plate crossing `early` ms of pitch clock before it gets there; returns the tap's time.
  const tapAhead=async(p,early)=>{
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,p.releaseAt+p.stretch*(p.flightMs-early)-performance.now())));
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
  try {
    // R1live, R5live: an untouched pitch.
    let p=startMiddle();
    await waitPhase('review');
    const released=log.find(([at])=>at>=p.releaseAt), last=log.at(-1);
    row('R1live',!!released&&near(released[1],SWING_LOAD),'first pose call after the release: clip t '+clipT(released));
    row('R5live',near(last[1],SWING_LOAD),'last pose call when review opens: clip t '+clipT(last));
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
    // R7: Slow x4 through the Slow button, tapped on time: the whip takes SLOW * WHIP_S of wall time.
    const slowButton=document.getElementById('slow');
    slowButton.click();
    p=startMiddle();
    await waitPhase('flight');
    tapAt=await tapAhead(p,0);
    swung=!!game.swing;
    w=await whipped(tapAt);
    nextAtBat();
    slowButton.click();
    const want=SLOW*WHIP_S*1000, gap=w?Math.max(...w.gaps):NaN;
    row('R7',p.stretch===SLOW&&swung&&!!w&&Math.abs(w.ms-want)<=gap,'stretch '+p.stretch+', '+(swung?'':'tap missed, ')+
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
    nextAtBat();
  } finally {
    restore();
  }
  return rows;
}
// swing-rig rows per level on the rig: R9 and R9g (the sweet spot to the ball), R10 (the bat's angle), R11 (the
// bottom hand), R12, R12i, R12r, R12p (the top arm) and R15 (the swing ends before the pitcher's clip).
function rigLevels(U_OFFSET_FRAMES) {
  const {TL,hitter,delivery,pitchAt,LEVELS,PITCH_TYPES,RELEASE,SWING_HZ,SWING_LOAD,SWING_CONTACT,WHIP_S,
    LATE_TAP_MS,TOP_HAND_MAX_REACH}=proof;
  const {throwAt,knuckles,offAxis,W,setLevel}=rig, B=hitter.bones, {rows,row}=rig.table();
  const N=Math.round(hitter.duration*SWING_HZ), CONTACT_N=Math.round(SWING_CONTACT*SWING_HZ);
  // Frame n's clip time t, and the time u posed before it.
  const at=n=>[n/SWING_HZ,((n+U_OFFSET_FRAMES)%N)/SWING_HZ];
  const armQ=()=>[B.RightArm.quaternion.clone(),B.RightForeArm.quaternion.clone()];
  const apart=(a,b)=>Math.max(a[0].angleTo(b[0]),a[1].angleTo(b[1]));
  const VBA_BAND_DEG=15, CELL=2/3, cells=[-CELL,0,CELL];
  for(const key of Object.keys(LEVELS)) {
    setLevel(key);
    const L=proof.L;
    // R9, R9g: the batter at the contact frame of his middle placement; each ball where the check's own pitch crosses.
    const balls=cells.map(y=>cells.map(x=>{const p=throwAt(x,y);return pitchAt(p,p.flightMs)}));
    hitter.pose(SWING_CONTACT);
    const line=hitter.batLine(), cm=balls.map(r=>r.map(ball=>100*line.sweet.distanceTo(ball)));
    row('R9',cm[1][1]<=10,key+': sweet spot to the middle ball '+(cm[1][1]/100).toFixed(3)+' m');
    row('R9g',true,key+' cm, rows y -2/3, 0, +2/3, columns x -2/3, 0, +2/3: '+
      cm.map(r=>r.map(d=>d.toFixed(1)).join(' ')).join(' | ')+' (reported)');
    const vba=Math.asin(line.dir.y)*180/Math.PI;
    row('R10',Math.abs(vba-TL.Launch.VBA_LEAGUE)<=VBA_BAND_DEG,key+': bat '+vba.toFixed(1)+' deg (VBA_LEAGUE '+
      TL.Launch.VBA_LEAGUE+' +- '+VBA_BAND_DEG+')');
    // R11: the bottom knuckles on the bat's axis.
    const times=[0,.3,SWING_LOAD,(SWING_LOAD+SWING_CONTACT)/2,SWING_CONTACT,1,hitter.duration];
    const bottom=times.map(t=>{hitter.pose(t);return offAxis('Left')});
    row('R11',Math.max(...bottom)<=.005,key+': bottom knuckles to the bat axis at clip t '+
      times.map(t=>t.toFixed(4)).join(' / ')+': '+bottom.map(d=>d.toFixed(4)).join(' ')+' m');
    // R12: every frame in order; the top knuckles to the axis up to the contact frame, and the released frames.
    let worst=0, worstN=0, reach=0;
    const released=[];
    for(let n=0;n<=N;n++) {
      hitter.pose(n/SWING_HZ);
      const d=offAxis('Right');
      if(n<=CONTACT_N) {
        if(d>worst) {worst=d;worstN=n}
        reach=Math.max(reach,hitter.topHand.frac);
      }
      if(hitter.topHand.released) released.push(n+':'+d.toFixed(3));
    }
    row('R12',worst<=.05,key+': top knuckles to the bat axis, frames 0-'+CONTACT_N+', worst '+worst.toFixed(4)+
      ' m at '+worstN+' (largest reach '+reach.toFixed(3)+', TOP_HAND_MAX_REACH '+TOP_HAND_MAX_REACH+
      '); released frame:m '+(released.join(' ')||'none'));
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
    const slowest=PITCH_TYPES.filter(t=>L.curves||t.kind!=='curveball').reduce((a,b)=>b.speedRatio<a.speedRatio?b:a);
    const q=throwAt(0,0,slowest), end=RELEASE+(q.flightMs+LATE_TAP_MS)/1000+WHIP_S+hitter.duration-SWING_CONTACT;
    row('R15',end<delivery.duration,key+': '+slowest.name+' '+q.speed.toFixed(1)+' mph tapped last, the swing ends at '+
      end.toFixed(3)+' s of pitch clock, the pitcher\'s clip at '+delivery.duration.toFixed(3)+' s (margin '+
      (delivery.duration-end).toFixed(3)+' s)');
  }
  setLevel('hs');
  return rows;
}
// swing-rig R13 at this window size: view A, every level, the 3 types over two pitch sets (plan-7 R13), every
// DISPLAY_HZ frame from the release to the last tap. The batter (posed at f(td), no tap) drawn black must hide none
// of a GATED pitch's ball (white) and none of the zone frame (its own shader) on either set; the high-inside
// corner's hidden ball px are reported (R13corner, with its worst frame for the shot). Also the whip frames of an
// on-time middle tap, reported.
function rigView() {
  const {THREE,hitter,baseball,frame,camera,renderer,selectCamera,nextAtBat,swingClipTime:f,pitchAt,LEVELS,
    PITCH_TYPES,TARGET,RELEASE,LATE_TAP_MS,DISPLAY_HZ,WHIP_S}=proof;
  const {throwAt,paint,lit,setLevel}=rig, {rows,row}=rig.table(), size=innerWidth+'x'+innerHeight;
  const black=new THREE.MeshBasicMaterial({color:0}), white=new THREE.MeshBasicMaterial({color:0xffffff});
  const radius=baseball.geometry.parameters.radius*baseball.scale.x, EDGE_PX=2;
  const boxText=b=>b?'x '+b.x0+'-'+b.x1+', y '+b.y0+'-'+b.y1:'none';
  // The R13 ruling (OVERNIGHT-CALLS.md "Swing: batter's hands in the catcher's view (R13)"): every pitch at or inside
  // |y| R13_GATE_Y is gated; the high-inside chase corner is reported (-maxX is the inside edge, negative y high).
  const R13_GATE_Y=1;
  const sets=[{gated:true,xs:[-TARGET.maxX,-1.2,-1,-.8,0,1,TARGET.maxX],ys:[-R13_GATE_Y,-.8,0,R13_GATE_Y]},
    {gated:false,xs:[-TARGET.maxX,-1.2,-1,-.8],ys:[-1.1,-1.2,-1.4,-TARGET.maxY]}];
  for(const key of Object.keys(LEVELS)) {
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
    res.end(req.url.split('?')[0]==='/proof/' ? source.replace("document.body.dataset.loaded=",
      "window.proof={THREE,TL,renderer,scene,camera,delivery,baseball,RELEASE,game,pitchAt,throwPitch,swingAt,simulatePlay,toTL,fromTL,makePitch,screen,LEVELS,animatePitch,finishPitch,CATCH_DEPTH,LATE_TAP_MS,PITCH_TYPES,fielders,orbit,hitter,selectCamera,landingRing,followWant,follow,frame,swingClipTime,poseBatter,turf,SWING_LOAD,SWING_CONTACT,LOAD_START,LOAD_LEAD_S,WHIP_S,CONTACT_POSE_MS,DISPLAY_HZ,TOP_HAND_MAX_REACH,TARGET,startPitch,nextAtBat,SWING_HZ,elbowTarget,aimBone,render,get L(){return L},get rubber(){return rubber}};document.body.dataset.loaded=") : source);
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  const baseUrl='http://127.0.0.1:'+server.address().port;
  const requested = process.argv.slice(2).filter(s=>!s.startsWith('--'));
  const specs = requested.length ? requested : ['physics','A-13u','B-13u','A-mlb','B-mlb','A-youth','camera','glove-closeup','delivery-sheet','swing','swing-rig','check','owner','sweep','hit','follow','look','look-test','batter','test'];
  for (const spec of specs) {
    if (!/^[\w.-]+$/.test(spec)) throw Error('Invalid shot name');
    const desktop = spec.startsWith('desktop');
    await changeSize(...(desktop?[1280,900,1]:[390,844,2]));
    const [cam,level,ball] = spec.replace('desktop-','').split('-');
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
    if (['test','swing','swing-rig','check','owner','look','look-test','batter','sweep','hit','physics','follow'].includes(spec)) {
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

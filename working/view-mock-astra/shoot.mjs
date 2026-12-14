// node shoot.mjs [A-13u B-13u A-mlb B-mlb A-youth camera desktop ...]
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
async function smokeTest() {
  const get=id=>document.getElementById(id);
  const check=(cond,msg)=>{if(!cond) throw Error(msg)};
  const choose=level=>{
    get('level').value=level;
    get('level').dispatchEvent(new Event('change'));
  };
  const camera=key=>document.querySelector('[data-cam="'+key+'"]').click();
  const settings=()=>[...document.querySelectorAll('output')].map(x=>x.textContent).join(', ');
  const next=()=>new Promise(requestAnimationFrame);
  get('camera-toggle').click();
  const initial=settings(), horizon=get('horizon').textContent;
  for (const [id,value] of Object.entries({height:1.025,tilt:-10,fill:39.5})) {
    get(id).value=value;
    get(id).dispatchEvent(new Event('input'));
    await next();
  }
  check(get('dimensions').textContent.includes('39.5%')&&get('horizon').textContent!==horizon,'Sliders');
  camera('A');
  check(initial===settings(),'Camera reset');
  const frames={};
  for(const [key,ms] of Object.entries({'13u':582,hs:460,mlb:391,youth:517})) {
    choose(key);
    check(get('guide').textContent.includes(ms+' ms'),'Fastball time '+key);
    for(const cam of ['A','B']) {
      camera(cam);
      await next();
      check(parseFloat(get('ratio').textContent)<1,'Zone ratio '+key+cam);
      check(parseFloat(get('pitcher').textContent)>0,'Pitcher '+key+cam);
      frames[cam+'-'+key]=get('dimensions').textContent+' / '+get('ratio').textContent;
    }
  }
  get('camera-toggle').click();
  const pitches=[];
  for (const [level,cam,ms] of [['13u','A',582],['mlb','B',391],['13u','B',582*4]]) {
    choose(level);camera(cam);
    if (ms>1000) get('slow').click();
    const phase=()=>get('park').dataset.phase;
    let at,plate,last,prev,n=0;
    get('action').click();
    check(phase()==='windup' && get('action').disabled,'Ready');
    const deadline=performance.now()+10000;
    while(phase()!=='ready' && performance.now()<deadline) {
      const t=await next();
      if(phase()==='flight') {
        at??=t;
        prev=t;
        n++;
      }
      if (phase()==='plate') plate??=t;
      last=t;
    }
    check(plate-at>=ms-2 && prev-at<ms+2 && last>plate && phase()==='ready','Flight '+level+' '+ms);
    pitches.push({level,cam,ms,frames:n,firstFrameAtPlateMs:Math.round(plate-at)});
  }
  get('action').click();choose('youth');
  check(!get('action').disabled&&get('park').dataset.phase==='ready','Level change during pitch');
  return {frames,pitches};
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
  const requested = process.argv.slice(2).filter(s=>!s.startsWith('--'));
  const specs = requested.length ? requested : ['A-13u','B-13u','A-mlb','B-mlb','A-youth','camera','test'];
  for (const spec of specs) {
    if (!/^[\w.-]+$/.test(spec)) throw Error('Invalid shot name');
    const desktop = spec.startsWith('desktop');
    await changeSize(...(desktop?[1280,900,1]:[390,844,2]));
    const [cam,level,ball] = spec.replace('desktop-','').split('-');
    if (spec==='test') {
      server = createServer((req,res)=>{
        res.setHeader('Content-Type','text/html; charset=utf-8');
        res.end(readFileSync('index.html'));
      }).listen(0,'127.0.0.1');
      await once(server,'listening');
      await go('http://127.0.0.1:'+server.address().port+'/demo/');
      console.log('HTTP OK',await evaluate('('+smokeTest.toString()+')()'));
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
  if (ws?.readyState===1) await call('Browser.close').catch(()=>{});
  else chrome.kill();
  if (chrome.exitCode==null) await Promise.race([once(chrome,'exit'),sleep(1200)]);
  ws?.close();
  rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:250});
}

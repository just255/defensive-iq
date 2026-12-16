// The hit oval's debug view: the rings as the judge had them, and SHEET-18's rows: S1 the green area holds exactly the
// taps the page judges a line drive; S2 what a slider moves; S3 where nothing is drawn; S5 the level the page opens at.
// `ovalSpec` drives them for shoot.mjs's `oval` spec, which hands it its own tools; the functions it passes to `inPage`
// run IN THE PAGE from their source text, so they close over nothing and take their helpers as arguments.

import { moveScale } from './forgive-proof.mjs';
import { overlayMarks } from './overlay-marks.mjs';

// S1's swings: [shot name, address, level, the pitch's x and y (half-zones, negative y is high), the tap's dx, dy (in off
// the crossing) and ms, the scales it is judged at]. The taps are off the ball, so the bat's center is too.
const START=[1/3,1/2];
const SWINGS=[
  ['oval-mlb-middle','','mlb',0,0,2,-1.5,0,START],
  ['oval-mlb-high-outside','','mlb',.9,-.9,1,1.5,-49,START],
  ['oval-mlb-late','','mlb',0,0,-2,-2,75,START],
  ['oval-youth-low-inside','','youth',-.9,.9,4,-6,0,START],
  ['oval-mlb-full-scales','&tap=1&slide=1','mlb',0,0,1,-.5,0,[1,1]]
];
// S2's label while waiting at MLB (in): the tallest column at "Tap miss" 33% and at 100%, from the sheet's 0.02 in scan.
const TALL={start:2.7,full:.9,within:.1};

// The line-drive area in a log of the overlay: its fills' outlines (CSS px) and its lines in the corner text.
function greenIn(log) {
  return {areas:log.filter(e=>e.paint==='fill'&&!e.round&&String(e.color).startsWith('rgba(125, 255, 178,')).map(e=>e.points),
    lines:log.filter(e=>e.paint==='text'&&/line drive/.test(e.text)).map(e=>e.text)};
}
// The area one redraw draws, with the game's phase.
function greenNow(overlayMarks,greenIn) {
  return {phase:proof.game.phase,swung:!!proof.game.swing,...greenIn(overlayMarks().record())};
}

// S1 on the swing in review: every tap of a grid over the touch area and 2 in around it, inside the drawn area exactly
// when the page judges it a line drive (in play, 10 up to 25 deg) and it is a swing at all. `ms` and `scales` are the
// swing's, typed by the caller.
function judgedTaps(overlayMarks,greenIn,ms,scales) {
  const {THREE,camera,game,swingAt,inTouchArea,screen,CONTACT_POSE_MS}=proof, IN=.0254, NEAR_IN=.1;
  const {outlineEdge,record}=overlayMarks(), {areas,lines}=greenIn(record());
  const field=document.getElementById('field'), {pitch,swing}=game;
  // A drawn point back on the plate plane, in.
  const onPlate=([x,y])=>{
    const far=new THREE.Vector3(2*x/field.clientWidth-1,1-2*y/field.clientHeight,.5).unproject(camera).sub(camera.position);
    return [camera.position.x-far.x*camera.position.z/far.z,camera.position.y-far.y*camera.position.z/far.z].map(m=>m/IN);
  };
  const [tap,scaled]=[pitch.flightMs+ms-CONTACT_POSE_MS,{tap:scales[0],slide:scales[1]}];
  const lineDrive=at=>{
    const c=swingAt(pitch,at,tap,scaled).contact;
    return inTouchArea(at) && c.kind==='in_play' && c.launch_deg>=10 && c.launch_deg<25;
  };
  const outline=(areas[0]??[]).map(onPlate), count={inside:0,outside:0,skipped:0,wrong:0}, wrong=[];
  // Off the round inches and half inches, so the grid is not the page's own scan.
  for(let x=-19.07;x<19.1;x+=.29) for(let y=-3.03;y<55;y+=.23) {
    const {inside,gap}=outlineEdge(outline,[x,y]);
    if(gap<NEAR_IN) { count.skipped++; continue; }
    count[inside?'inside':'outside']++;
    if(lineDrive(new THREE.Vector3(x*IN,y*IN,pitch.crossing.z))===inside) continue;
    count.wrong++;
    wrong.push([+(x-pitch.crossing.x/IN).toFixed(2),+(y-pitch.crossing.y/IN).toFixed(2),inside]);
  }
  const dot=screen(swing.point), dotIn=areas.length>0&&outlineEdge(areas[0],[dot.x,dot.y]).inside;
  return {phase:game.phase,fills:areas.length,lines,count,wrong:wrong.slice(0,3),dotIn,dotDrive:lineDrive(swing.point)};
}

// S2: the slider `id` moved to `value` with nothing else touched: the labels (moveScale) and what the overlay drew by
// itself in the next two frames.
async function moveAndWatch(moveScale,overlayMarks,greenIn,id,value) {
  const {log,stop}=overlayMarks().listen();
  try {
    const moved=moveScale(id,value);
    for(let i=0;i<2;i++) await new Promise(requestAnimationFrame);
    return {moved,...greenIn(log)};
  } finally { stop(); }
}

// The next pitch in review with a swing judged `ms` off the plate, tapped `dx`, `dy` m off the crossing, past the page's
// late gate too (it refuses a tap past the window).
function reviewSwing(dx,dy,ms) {
  const p=proof, g=p.game;
  p.startPitch(); cancelAnimationFrame(g.frame);
  p.delivery.pose(p.RELEASE); p.throwPitch(g.pitch,p.delivery.inHand(p.RELEASE));
  const at=g.pitch.crossing.clone(); at.x+=dx; at.y+=dy;
  g.swing=p.swingAt(g.pitch,at,g.pitch.flightMs-p.CONTACT_POSE_MS+ms,p.swingScales); g.play=null;
  p.baseball.position.copy(g.pitch.crossing); g.result={text:'Oval check',terminal:false};
  g.phase='review'; p.render();
}
// The ball read against the DRAWN center and tilt of the swing in review must give the read's own offset.
function drawnOval() {
  const {contact}=proof.game.swing, o=contact.oval, b=proof.game.pitch.crossing;
  const s=o.shape, c=Math.cos(s.tilt), n=Math.sin(s.tilt), x=b.x-o.centre.x, y=b.y-o.centre.y;
  return {off:[o.off.x,o.off.y],drawn:[(x*c+y*n)/s.rx,(y*c-x*n)/s.ry],slide_in:o.slide_m/.0254,hit:o.hit,
    tilt_deg:s.tilt*180/Math.PI,attack_deg:contact.attack_deg,
    inches:[2*s.rx/.0254,2*s.ry/.0254,2*s.core_rx/.0254,2*s.core_ry/.0254]};
}

export async function ovalSpec({go,evaluate,inPage,shot,printRows,hitCase,rigInstall},testPage) {
  const failed=[], report=rows=>printRows(rows,failed);
  const green=()=>inPage(greenNow,overlayMarks,greenIn);
  const said=g=>'phase '+g.phase+', swung '+g.swung+', '+g.areas.length+' green fill(s), lines '+JSON.stringify(g.lines);

  // Waiting at the middle of the zone, then in review after a late tap below the ball.
  await go(testPage+'?level=hs&seed=shots&oval=1');
  await shot('oval-ready');
  await evaluate("document.querySelector('#camera-toggle').click()");
  await shot('oval-switch');
  await evaluate("document.querySelector('#camera-toggle').click()");
  await inPage(reviewSwing,-.05,-.06,20);
  const row=await inPage(drawnOval);
  console.log('oval',JSON.stringify(row));
  report([{id:'oval read',pass:[0,1].every(i=>Math.abs(row.off[i]-row.drawn[i])<=1e-9),
    text:'the drawn oval reads the ball at '+row.drawn+', the judge at '+row.off}]);
  await shot('oval-review');
  await inPage(reviewSwing,0,0,100);
  const late=await green();
  report([{id:'S3 late',pass:late.phase==='review'&&late.swung&&!late.areas.length&&
    late.lines.join()==='No tap gives a line drive here',text:'100 ms late: '+said(late)}]);
  await shot('oval-none');

  for(const [name,address,level,x,y,dx,dy,ms,scales] of SWINGS) {
    await go(testPage+'?level=mlb&seed=oval&oval=1'+address);
    console.log(name,JSON.stringify(await inPage(hitCase,level,'A',0,x,y,dx,dy,ms)));
    const flight=await green();
    report([{id:'S3 flight',pass:flight.phase==='flight'&&flight.swung&&!flight.areas.length&&!flight.lines.length,
      text:name+': '+said(flight)}]);
    await evaluate('proof.hitEnd()');
    const r=await inPage(judgedTaps,overlayMarks,greenIn,ms,scales), {count}=r;
    report([{id:'S1',pass:r.phase==='review'&&r.fills===1&&!count.wrong&&count.inside>0&&count.outside>0&&r.dotIn===r.dotDrive,
      text:name+': '+r.fills+' fill, '+JSON.stringify(r.lines)+', taps inside '+count.inside+', outside '+count.outside+
        ', skipped '+count.skipped+', judged otherwise '+count.wrong+' (in off the ball, inside?) '+JSON.stringify(r.wrong)+
        '; the swing\'s dot inside '+r.dotIn+', a line drive '+r.dotDrive}]);
    await shot(name);
  }

  await go(testPage+'?level=mlb&seed=oval&oval=1');
  await evaluate(rigInstall);
  await evaluate('rig.startMiddle();kit.step(proof.game.pitch.windupAt+1000*proof.RELEASE+.01);kit.finish()');
  const take=await green();
  report([{id:'S3 take',pass:take.phase==='review'&&!take.swung&&!take.areas.length&&!take.lines.length,text:said(take)}]);

  // S2 in review: both sliders moved. Then waiting: what one move draws by itself.
  await go(testPage+'?level=mlb&seed=oval&oval=1');
  await inPage(hitCase,'mlb','A',0,0,0,2,-1.5,0);
  await evaluate('proof.hitEnd()');
  const judged=await green();
  await inPage(moveAndWatch,moveScale,overlayMarks,greenIn,'tap-scale','0.9');
  const {moved}=await inPage(moveAndWatch,moveScale,overlayMarks,greenIn,'slide-scale','0.9');
  const kept=await green();
  report([{id:'S2 review',pass:judged.phase==='review'&&judged.areas.length===1&&moved.after.join()==='90%,90%'&&
    JSON.stringify(kept)===JSON.stringify(judged),text:'sliders to '+moved.after+': before '+said(judged)+', after '+
      said(kept)+', same outline '+(JSON.stringify(kept.areas)===JSON.stringify(judged.areas))}]);
  await go(testPage+'?level=mlb&seed=oval&oval=1');
  const tall=lines=>Number(lines.at(-1)?.match(/, ([\d.]+) in tall$/)?.[1]);
  const near=(lines,want)=>Math.abs(tall(lines)-want)<=TALL.within+1e-9;
  const waiting=await green(), full=await inPage(moveAndWatch,moveScale,overlayMarks,greenIn,'tap-scale','1');
  report([{id:'S2 waiting',pass:waiting.phase==='ready'&&waiting.areas.length===1&&near(waiting.lines,TALL.start)&&
    full.areas.length===1&&near(full.lines,TALL.full),text:'"Tap miss" '+full.moved.before[0]+' to '+full.moved.after[0]+
      ': '+said(waiting)+', then by itself '+full.areas.length+' green fill(s), '+JSON.stringify(full.lines)}]);
  await shot('oval-waiting-full');

  for(const [address,key,label] of [['','mlb','MLB'],['?level=nope','mlb','MLB'],['?level=hs','hs','HS']]) {
    await go(testPage+address);
    const at=await evaluate('[level.value,proof.L.label]');
    report([{id:'S5',pass:at.join()===key+','+label,text:'"'+address+'" opens at '+at.join(', ')}]);
  }
  if(failed.length) throw Error('oval failed: '+failed.join(', '));
}

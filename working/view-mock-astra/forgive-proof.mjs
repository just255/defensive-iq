// SHEET-17's browser rows: T9 the bat drawn where the collision had it, over the ball; T10 a miss, a take and the flight
// draw no bat; T12 the two sliders. `forgiveSpec` drives them for shoot.mjs's `forgive` spec, which hands it its own
// tools; the functions it passes to `inPage` run IN THE PAGE from their source text, so they close over nothing and take
// their helpers as arguments. physics-check.mjs reads the bats and the outline's geometry from here.

// Every level swings Tin League's reference bat, 0.864 m (bb-1585): its length, and from the sweet spot to the tip (in;
// artifacts/SHEET-17/scripts/a.txt).
export const BAT={lengthIn:34.0157,tipIn:7.7953};
// The sheet's numbers for the collision (m): Tin's barrel reach, bat and ball radii (contact.gd, bat.gd:38-43), and the
// slide of a bat 30 ms off at Tin's own timing, 50% on the slider (hit_oval.gd:194).
export const COLLISION={reach:.10,batR:.033,ballR:.037,slide30:.1685};
export const MIDDLE_LEAN=-32.2;
// SHEET-19's average hitter. Zone and plate coordinates are in half-widths.
export function sheetLean(zoneY,plateX) {
  return MIDDLE_LEAN+.8*(3.5*zoneY+1.5*plateX);
}
// [shot name, level, camera, the tap's dx, dy (in off the crossing) and ms, the contact it makes (null: a miss)].
const SWINGS=[
  ['forgive-low','hs','A',2,-1.5,0,'in_play'],
  ['forgive-early','hs','A',-7,0,-40,'in_play'],
  ['forgive-youth-low','youth','B',-1.825389,-9.335842,0,'foul'],
  ['forgive-youth-early','youth','A',-7,0,-40,'in_play'],
  ['forgive-miss','hs','A',2,-1.5,-115,null]
];

// Points along the cubic curve from `from` with bezierCurveTo's arguments, its end included.
export function curvePoints([x0,y0],[a,b,c,d,x,y]) {
  return Array.from({length:40},(_,i)=>{
    const t=(i+1)/40, s=1-t;
    return [s*s*s*x0+3*s*s*t*a+3*s*t*t*c+t*t*t*x,s*s*s*y0+3*s*s*t*b+3*s*t*t*d+t*t*t*y];
  });
}
// How far `at` is from the closed outline `points`: 0 inside it.
export function outlineGap(points,at) {
  let inside=false, gap=Infinity;
  points.forEach((p,i)=>{
    const q=points.at(i-1), dx=q[0]-p[0], dy=q[1]-p[1], long=dx*dx+dy*dy;
    if((p[1]>at[1])!==(q[1]>at[1]) && at[0]<dx*(at[1]-p[1])/dy+p[0]) inside=!inside;
    const f=long?Math.min(Math.max(((at[0]-p[0])*dx+(at[1]-p[1])*dy)/long,0),1):0;
    gap=Math.min(gap,Math.hypot(p[0]+f*dx-at[0],p[1]+f*dy-at[1]));
  });
  return inside?0:gap;
}

// Paint calls from one overlay draw, in CSS pixels.
export function overlayPaint(curvePoints,draw) {
  const ctx=document.getElementById('overlay').getContext('2d');
  const log=[], RealPath=window.Path2D, base=ctx.getTransform();
  const put=p=>{const q=ctx.getTransform().transformPoint(new DOMPoint(...p));return [q.x/base.a,q.y/base.d]};
  const tracker=path=>({
    moveTo:(x,y)=>path.points.push([x,y]),
    lineTo:(x,y)=>path.points.push([x,y]),
    bezierCurveTo:(...xs)=>path.points.push(...curvePoints(path.points.at(-1),xs)),
    ellipse:(x,y,r)=>{path.round=[x,y,r]}
  });
  window.Path2D=class extends RealPath {
    constructor(...args) {
      super(...args);
      this.points=[];
      for(const [key,note] of Object.entries(tracker(this))) {
        this[key]=(...xs)=>{note(...xs);super[key](...xs)};
      }
    }
  };
  let now={points:[]};
  const keep=paint=>path=>{
    const p=path??now;
    log.push({points:p.points.map(put),round:p.round&&[...put(p.round),p.round[2]],art:!!path,paint,
      color:paint==='fill'?ctx.fillStyle:ctx.strokeStyle,dash:ctx.getLineDash()});
  };
  const notes={beginPath:()=>{now={points:[]}},fill:keep('fill'),stroke:keep('stroke'),
    fillText:(text,x,y)=>log.push({text,at:put([x,y]),points:[]})};
  for(const key of ['moveTo','lineTo','bezierCurveTo','ellipse']) notes[key]=(...xs)=>tracker(now)[key](...xs);
  for(const [key,note] of Object.entries(notes)) {
    ctx[key]=(...xs)=>{note(...xs);CanvasRenderingContext2D.prototype[key].apply(ctx,xs)};
  }
  try { draw(); }
  finally {
    window.Path2D=RealPath;
    for(const key of Object.keys(notes)) delete ctx[key];
  }
  return log;
}

// What a swing or take draws in flight and in review.
function swingMarks(hitCase,overlayPaint,curvePoints,outlineGap,COLLISION,lean,name,level,cam,swing,makes,bat) {
  const {game,screen,THREE,RELEASE}=proof, IN=.0254;
  const {reach,batR,ballR}=COLLISION, NEAR_PX=.05, TOUCH_PX=.1;
  const rows=[], row=(id,pass,text)=>rows.push({id,pass,text:name+': '+text});
  const apart=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const onScreen=(x,y)=>{const p=screen(new THREE.Vector3(x,y,0));return [p.x,p.y]};
  const record=()=>overlayPaint(curvePoints,proof.render);
  // Where each mark sits in a log (-1: not drawn).
  const marksOf=log=>{
    const plate=screen(game.pitch.crossing), at=[plate.x,plate.y];
    const tap=game.swing&&screen(game.swing.point), rim=screen(game.pitch.crossing.clone().setX(game.pitch.crossing.x+ballR));
    const disc=(centre,fits)=>log.findIndex(e=>e.paint==='fill'&&e.round&&apart(e.round,centre)<NEAR_PX&&fits(e.round[2]));
    const ballPx=rim.x-plate.x;
    return {ballPx,at,
      ball:disc(at,r=>Math.abs(r-ballPx)<NEAR_PX),
      marker:disc(at,r=>r===6.5),
      bat:log.findIndex(e=>e.art),
      batEnd:log.findLastIndex(e=>e.art),
      line:tap?log.findIndex(e=>e.paint==='stroke'&&e.points.length===2&&apart(e.points[0],[tap.x,tap.y])<NEAR_PX&&
        apart(e.points[1],at)<NEAR_PX):-1,
      dot:tap?disc([tap.x,tap.y],r=>r<6):-1,
      loose:log.filter(e=>e.paint==='fill'&&!e.art&&!e.round).length};
  };
  const order=m=>['ball','marker','bat','line','dot'].filter(k=>m[k]>=0).sort((a,b)=>m[a]-m[b]).join(' ');

  let hit=null;
  if(swing) hit=hitCase(level,cam,0,0,0,...swing);
  else {
    rig.setLevel(level);
    proof.selectCamera(cam);
    rig.startMiddle();
    kit.step(game.pitch.windupAt+1000*RELEASE+.01);
  }
  const c=game.swing?.contact;
  if(swing) {
    const m=marksOf(record()), made=c.contact?c.kind:null;
    row('T10 flight',game.phase==='flight'&&made===makes&&order(m)==='dot'&&m.loose===0,
      'phase '+game.phase+', contact '+made+', draws ['+order(m)+']');
    proof.hitEnd();
  }
  else kit.finish();
  const log=record(), m=marksOf(log), drawn=order(m);
  const review=game.phase==='review';
  if(!swing) {
    row('T10 take',review&&!c&&drawn==='marker','phase '+game.phase+', draws ['+drawn+']');
    return {rows};
  }
  if(!makes) {
    row('T10 miss',review&&!c.contact&&drawn==='line dot marker'&&m.loose===0,'phase '+game.phase+', contact '+c.contact+
      ', draws ['+drawn+']');
    return {rows,hit};
  }
  // The bat as the collision had it: the ball is `along` from the sweet spot toward the tip and `across` above the
  // bat's line, turned by the expected lean.
  const b=game.pitch.crossing, turn=lean*Math.PI/180, cs=Math.cos(turn), sn=Math.sin(turn);
  const turned=(x,y)=>[x*cs-y*sn,x*sn+y*cs];
  const along=Math.min(Math.max(c.oval.off.x,-1),1)*reach, across=c.oval.off.y*(batR+ballR);
  const back=turned(along,across), sweet=[b.x-back[0],b.y-back[1]];
  const onBat=(x,y)=>{const d=turned(x,y);return onScreen(sweet[0]+d[0],sweet[1]+d[1])};
  const outline=m.bat<0?[]:log[m.bat].points;
  const nearest=p=>Math.min(Infinity,...outline.map(q=>apart(p,q)));
  // The knob and the tip, the outline's two points on the bat's own line.
  const ends=[nearest(onBat((bat.tipIn-bat.lengthIn)*IN,0)),nearest(onBat(bat.tipIn*IN,0))];
  row('T9 place',review&&Math.max(...ends)<NEAR_PX,'knob '+ends[0].toFixed(4)+' px and tip '+ends[1].toFixed(4)+
    ' px off at '+lean.toFixed(2)+' deg, off.x '+c.oval.off.x.toFixed(3)+', off.y '+c.oval.off.y.toFixed(3));
  const gap=outlineGap(outline,m.at)-m.ballPx;
  row('T9 touch',gap<TOUCH_PX,'ball '+m.ballPx.toFixed(2)+' px in radius, gap to the bat '+gap.toFixed(2)+' px');
  const last=Math.max(m.ball,m.marker), first=Math.min(m.line,m.dot);
  row('T9 order',drawn==='ball marker bat line dot'&&last<m.bat&&m.batEnd<first,'draws ['+drawn+']');
  return {rows,hit};
}

// On the card of the man at the plate: his two ratings, then the slider of `rating` moved to `value`; the labels and the
// address after it.
function moveRating(rating,value) {
  document.getElementById('batter-card').click();
  const card=document.getElementById('cards'), slider=of=>card.querySelector('[data-rating='+of+']');
  const labels=()=>['contact','timing'].map(of=>slider(of).nextElementSibling.textContent);
  const before=labels(), moved=slider(rating);
  moved.value=value;
  moved.dispatchEvent(new Event('input',{bubbles:true}));
  const after=labels();
  card.close();
  return {before,after,search:location.search};
}

// T12 on the swing in review: a man rated 50 and 50 moved to contact 23 and timing 37 leaves it as judged and drawn; the next swing at the same tap uses them.
function nextSwing(hitCase,moveRating) {
  Object.assign(Lineup.PLAYERS[0],proof.SLUGGER);
  proof.order.pinned=null;
  proof.seatBatter();
  const IN=.0254, {game}=proof, tap=['hs','A',0,0,0,2,-1.5,20];
  const judged=()=>{
    const c=game.swing.contact, at=game.pitch.crossing;
    return {aimIn:[(c.oval.aimed.x-at.x)/IN,(c.oval.aimed.y-at.y)/IN],slideM:c.oval.slide_m,exit:c.exit_mph};
  };
  hitCase(...tap);
  proof.hitEnd();
  const swing=game.swing, first=judged();
  moveRating('contact','23');
  const moved=moveRating('timing','37'), kept=judged(), same=game.swing===swing;
  // The hit ended his at-bat; he bats again, not the next man.
  proof.order.done=false;
  hitCase(...tap);
  return {first,kept,same,next:judged(),moved};
}

export async function forgiveSpec({go,evaluate,shot,printRows,hitCase,rigInstall},testPage,page) {
  const failed=[], inPage=(fn,...args)=>evaluate('('+fn+')('+args.map(a=>typeof a==='function'?a.toString():JSON.stringify(a)).join(',')+')');
  const report=rows=>printRows(rows,failed);
  const open=async search=>{await go(testPage+search);await evaluate(rigInstall)};
  await open('?level=hs&seed=forgive');
  for(const [name,level,cam,dx,dy,ms,makes] of SWINGS) {
    const {rows,hit}=await inPage(swingMarks,hitCase,overlayPaint,curvePoints,outlineGap,COLLISION,MIDDLE_LEAN,
      name,level,cam,[dx,dy,ms],makes,BAT);
    console.log(name,JSON.stringify(hit));
    report(rows);
    await shot(name);
  }
  report((await inPage(swingMarks,hitCase,overlayPaint,curvePoints,outlineGap,COLLISION,MIDDLE_LEAN,
    'take','hs','A',null,null,BAT)).rows);

  // T12: 1/3 and 1/2 of the same tap (2 in right, 1.5 in low, 20 ms late: at 50% the arc is (20 / 52.5) squared of 1.75 radii, toward the batter; bb-1612).
  await open('?level=hs&seed=forgive');
  const s=await inPage(nextSwing,hitCase,moveRating), near=(a,b)=>Math.abs(a-b)<1e-3, arc=slide=>-1.75*COLLISION.slide30*(2*slide*20/52.5)**2;
  const uses=(j,tap,slide)=>near(j.aimIn[0],2*tap)&&near(j.aimIn[1],-1.5*tap)&&near(j.slideM,arc(slide));
  report([
    {id:'T12 last',pass:s.same&&uses(s.first,1/3,1/2)&&JSON.stringify(s.first)===JSON.stringify(s.kept),
      text:'the judged swing '+JSON.stringify(s.first)+' after the move '+JSON.stringify(s.kept)},
    {id:'T12 next',pass:uses(s.next,9**-.23,.5**(37/50)),text:'the next swing '+JSON.stringify(s.next)},
    {id:'T12 address',pass:s.moved.search==='?level=hs&seed=forgive'&&s.moved.after.join()==='23,37',
      text:s.moved.search+' '+s.moved.after}
  ]);
  // The labels on load, and the address as the owner opens the page: from a file.
  for(const [search,labels,after] of [['?cam=B','68,60','?cam=B'],['?tap=0.42&oval=1','68,60','?oval=1']]) {
    await go(page+search);
    const r=await inPage(moveRating,'timing','75');
    report([{id:'T12 load',pass:r.before.join()===labels&&r.search===after,text:'file '+search+': '+r.before+', then '+r.search}]);
  }
  if(failed.length) throw Error('forgive failed: '+failed.join(', '));
}

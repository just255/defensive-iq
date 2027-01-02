// SHEET-17's browser rows: T9 the bat drawn where the collision had it, over the ball it hides, the grip as wide as the handle; T10 a miss, a take and the flight
// draw no bat; T12 the two sliders. `forgiveSpec` drives them for shoot.mjs's `forgive` spec, which hands it its own
// tools; the functions it passes to `inPage` run IN THE PAGE from their source text, so they close over nothing and take
// their helpers as arguments. physics-check.mjs reads the bats and the outline's geometry from here.
import {pageCaller} from './page-call.mjs';

// Every level swings Tin League's reference bat, 0.864 m (bb-1585): its length, and from the sweet spot to the tip (in;
// artifacts/SHEET-17/scripts/a.txt).
export const BAT={lengthIn:34.0157,tipIn:7.7953};
// The sheet's numbers for the collision (m): Tin's barrel reach, bat and ball radii (contact.gd, bat.gd:38-43), and the
// slide of a bat 30 ms off at Tin's own timing, 50% on the slider (hit_oval.gd:194).
export const COLLISION={reach:.10,batR:.033,ballR:.037,slide30:.1685};
export const MIDDLE_LEAN=-32.2;
// The average hitter's lean for bb-1706. Zone and plate coordinates are in half-widths.
export function sheetLean(zoneY,plateX) {
  return MIDDLE_LEAN+.8*((zoneY<0?3.8:9.7)*zoneY+1.5*plateX);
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
    log.push({points:(p.points??[]).map(put),round:p.round&&[...put(p.round),p.round[2]],art:!!path,paint,
      color:paint==='fill'?ctx.fillStyle:ctx.strokeStyle,dash:ctx.getLineDash()});
  };
  const notes={beginPath:()=>{now={points:[]}},fill:keep('fill'),stroke:keep('stroke'),
    fillText:(text,x,y)=>log.push({text,at:put([x,y]),points:[]}),
    drawImage:(image,x,y,w,h)=>{
      const source=image.getContext?.('2d');
      const pixels=source?.getImageData(0,0,image.width,image.height).data??[];
      let seam=0, dark=0, light=0;
      for(let i=0;i<pixels.length;i+=4) if(pixels[i+3]===255) {
        const r=pixels[i], g=pixels[i+1], b=pixels[i+2];
        if(r>1.5*g && g<100) seam++;
        if(r<185&&r-g<35) dark++;
        if(r>230&&r-g<35&&g>b) light++;
      }
      log.push({round:[...put([x+w/2,y+h/2]),w/2],paint:'image',seam,dark,light,points:[]});
    }};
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
  const onScreen=(x,y,z)=>{const p=screen(new THREE.Vector3(x,y,z));return [p.x,p.y]};
  const record=()=>overlayPaint(curvePoints,proof.render);
  // Where each mark sits in a log (-1: not drawn).
  const marksOf=log=>{
    const plate=screen(game.pitch.crossing), at=[plate.x,plate.y];
    const tap=game.swing&&screen(game.swing.point), right=new THREE.Vector3().setFromMatrixColumn(proof.camera.matrixWorld,0);
    const radius=r=>screen(game.pitch.crossing.clone().addScaledVector(right,r)).x-plate.x;
    const ballPx=radius(ballR), pitchPx=radius(proof.baseball.geometry.parameters.radius);
    const imagePx=game.swing?.contact?.contact?ballPx:pitchPx;
    const disc=(centre,fits)=>log.findIndex(e=>e.paint==='fill'&&e.round&&apart(e.round,centre)<NEAR_PX&&fits(e.round[2],e.color));
    return {ballPx,at,
      ball:log.findIndex(e=>e.paint==='image'&&apart(e.round,at)<NEAR_PX&&Math.abs(e.round[2]-imagePx)<NEAR_PX),
      plainBall:disc(at,(r,color)=>!color.startsWith('rgba(')&&Math.abs(r-imagePx)<NEAR_PX),
      marker:log.findIndex(e=>e.paint==='stroke'&&e.color===game.pitch.type.color&&e.round&&apart(e.round,at)<NEAR_PX&&Math.abs(e.round[2]-pitchPx)<NEAR_PX),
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
    row('T10 take',review&&!c&&drawn==='ball'&&m.plainBall<0,'phase '+game.phase+', draws ['+drawn+']');
    return {rows};
  }
  if(!makes) {
    row('T10 miss',review&&!c.contact&&drawn==='line dot ball'&&m.loose===0&&m.plainBall<0,'phase '+game.phase+', contact '+c.contact+
      ', draws ['+drawn+']');
    return {rows,hit};
  }
  // The bat as the collision had it: the ball is `along` from the sweet spot toward the tip and `across` above the
  // bat's line, turned by the expected lean; then the whole bat turned about the vertical through the ball, square to the way the ball leaves.
  // A foul or foul tip called at contact leaves it unturned.
  const b=game.pitch.crossing, turn=lean*Math.PI/180, cs=Math.cos(turn), sn=Math.sin(turn);
  const turned=(x,y)=>[x*cs-y*sn,x*sn+y*cs];
  const along=Math.min(Math.max(c.oval.off.x,-1),1)*reach, across=c.oval.off.y*(batR+ballR);
  const back=turned(along,across), sweet=[b.x-back[0],b.y-back[1]];
  const way=c.kind==='in_play'?c.spray_deg*Math.PI/180:0;
  const onBat=(x,y)=>{const d=turned(x,y), aside=sweet[0]+d[0]-b.x;return onScreen(b.x+aside*Math.cos(way),sweet[1]+d[1],aside*Math.sin(way))};
  const outline=m.bat<0?[]:log[m.bat].points;
  const nearest=p=>Math.min(Infinity,...outline.map(q=>apart(p,q)));
  // The knob and the tip, the outline's two points on the bat's own line.
  const ends=[nearest(onBat((bat.tipIn-bat.lengthIn)*IN,0)),nearest(onBat(bat.tipIn*IN,0))];
  row('T9 place',review&&Math.max(...ends)<NEAR_PX,'knob '+ends[0].toFixed(4)+' px and tip '+ends[1].toFixed(4)+
    ' px off at '+lean.toFixed(2)+' deg, off.x '+c.oval.off.x.toFixed(3)+', off.y '+c.oval.off.y.toFixed(3));
  const gap=outlineGap(outline,m.at)-m.ballPx;
  row('T9 touch',gap<TOUCH_PX,'ball '+m.ballPx.toFixed(2)+' px in radius, gap to the bat '+gap.toFixed(2)+' px');
  row('T9 order',drawn==='marker ball bat line dot'&&m.batEnd<m.line,'draws ['+drawn+']');
  const image=log[m.ball];
  row('T9 leather',image?.seam>20&&image.dark>100&&image.light>100&&m.plainBall<0,
    'the drawn ball has the leather, red seam and shading at the projected radius');
  return {rows,hit};
}

// The overlay's pixels after `draw`: at(x, y) is the color at a point in CSS px, null off the canvas.
function overlayPixels(draw) {
  const canvas = document.getElementById('overlay'), { width, height } = canvas, scale = width / canvas.clientWidth;
  draw();
  const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
  return { step: 1 / scale, at(x, y) {
    const px = Math.floor(x * scale), py = Math.floor(y * scale);
    return px < 0 || py < 0 || px >= width || py >= height ? null : [...data.slice(4 * (py * width + px), 4 * (py * width + px) + 4)];
  } };
}

// Where the review ball shows: of its disc's pixels over the bat and clear of it, how many the ball changes. The pixels
// on the bat's edge, on the ball's own and within `r` of a mark (a line of two points) are left out.
function ballShows(overlayPixels, outlineGap, outline, ball, marks) {
  const ctx = document.getElementById('overlay').getContext('2d'), { render } = proof, CHANGED = 24;
  const drawn = overlayPixels(render);
  ctx.drawImage = () => {};
  let bare;
  try { bare = overlayPixels(render); } finally { delete ctx.drawImage; }
  render();
  const seen = { over: 0, overShown: 0, clear: 0, clearShown: 0 };
  const ink = ([r, g, b, a]) => [r, g, b].map(c => c * a / 255).concat(a);
  for (let y = ball.y - ball.r; y < ball.y + ball.r; y += drawn.step) for (let x = ball.x - ball.r; x < ball.x + ball.r; x += drawn.step) {
    const on = drawn.at(x, y), off = bare.at(x, y);
    if (!on || Math.hypot(x - ball.x, y - ball.y) > ball.r - 1 || marks.some(({ line, r }) => outlineGap(line, [x, y]) < r)) continue;
    const gaps = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => outlineGap(outline, [x + dx, y + dy]));
    const where = gaps.every(gap => gap === 0) ? 'over' : gaps[0] >= 1 ? 'clear' : null;
    if (!where) continue;
    seen[where]++;
    const was = ink(off);
    if (ink(on).reduce((sum, n, i) => sum + Math.abs(n - was[i]), 0) >= CHANGED) seen[where + 'Shown']++;
  }
  return seen;
}

// The grip and the gold band painted flat blue, read across the bat from edge to edge at stations along each: the pixels
// read, and those that are not blue. `edges(share)` is the two edge points at that share of the bat's length.
function bareHandle(overlayPixels, edges) {
  const ctx = document.getElementById('overlay').getContext('2d'), made = new Map();
  // Each wrap's paint is known by its first color.
  const wraps = { '#28394a': [.045, .368], '#e6b971': [.407, .418] };
  ctx.createLinearGradient = (...line) => {
    const paint = CanvasRenderingContext2D.prototype.createLinearGradient.apply(ctx, line), { addColorStop } = paint;
    paint.addColorStop = (offset, color) => {
      if (!made.has(paint)) made.set(paint, color);
      addColorStop.call(paint, offset, color);
    };
    return paint;
  };
  ctx.fill = (...args) => {
    if (made.get(ctx.fillStyle) in wraps) ctx.fillStyle = '#00f';
    CanvasRenderingContext2D.prototype.fill.apply(ctx, args);
  };
  let picture;
  try { picture = overlayPixels(proof.render); } finally {
    delete ctx.createLinearGradient;
    delete ctx.fill;
  }
  proof.render();
  return Object.values(wraps).map(([from, to]) => {
    const seen = { read: 0, bare: 0 };
    for (let i = 0; i <= 40; i++) {
      const [a, b] = edges(from + (to - from) * i / 40), wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let d = 1; d <= wide - 1; d += picture.step) {
        const pixel = picture.at(a[0] + (b[0] - a[0]) * d / wide, a[1] + (b[1] - a[1]) * d / wide);
        if (!pixel) continue;
        seen.read++;
        if (!(pixel[2] > 150 && pixel[0] < 40)) seen.bare++;
      }
    }
    return seen;
  });
}

function geometricReview(hitCase, overlayPaint, curvePoints, outlineGap, overlayPixels, ballShows, bareHandle) {
  const { game, screen, camera, THREE, TL, fromTL } = proof;
  const rows = [], row = (id, pass, text) => rows.push({ id, pass, text });
  const oval = document.getElementById('show-oval');
  oval.checked = false;
  hitCase('mlb','A',0,.8,0,0,0,0);   // an outside pitch, so that the close camera shows the grip too
  const contact = game.swing?.contact;
  if (!contact?.contact || !contact.geometry) return [{ id: 'T9 geometric contact', pass: false, text: 'the centered swing missed' }];
  const { knob, tip, bat, surface } = contact.geometry, world = p => new THREE.Vector3(p.x, p.y, -p.z);
  const start = world(knob), end = world(tip), axis = end.clone().sub(start).normalize();
  const up = new THREE.Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize();
  const side = new THREE.Vector3().crossVectors(axis,up);
  const ball = fromTL(contact.state.contact_at);
  // In 3D, in the page's own frame: the point the bat is drawn through is one ball radius from where the ball is drawn.
  const off = ball.distanceTo(world(surface)) - TL.Bat.BALL_R;
  row('T9 contact in 3D', Math.abs(off) < 1e-6, 'the ball sits ' + (off * 1000).toFixed(4) + ' mm off the bat');
  const draws = [
    ['Strike-zone close', () => kit.finish()],
    ['Catcher wide', () => proof.selectCamera('B')],
    ...[['Look around', 3, 2.1, 3], ['Look around from the mound', .4, 1.6, -3]].map(([name, ...from]) => [name, proof.render, () => {
      proof.selectCamera('L');
      camera.position.set(...from);
      camera.lookAt(ball);
      camera.updateMatrixWorld();
    }])
  ];
  // The two edges of the bat on the screen, `share` of its length from the knob, square to its line there.
  const ring = (along, count) => Array.from({ length: count }, (_, i) => {
    const angle = 2 * Math.PI * i / count, radius = bat.radius_at(along);
    return screen(start.clone().addScaledVector(axis,along)
      .addScaledVector(up,radius*Math.cos(angle)).addScaledVector(side,radius*Math.sin(angle)));
  });
  const edges = share => {
    const along = share * bat.length, a = screen(start.clone().addScaledVector(axis,along)), b = screen(start.clone().addScaledVector(axis,along+.01));
    const off = p => (p.y - a.y) * (b.x - a.x) - (p.x - a.x) * (b.y - a.y), rim = ring(along, 96).sort((p, q) => off(p) - off(q));
    return [rim[0], rim.at(-1)].map(p => [p.x, p.y]);
  };
  // Look around stands far off: a longer lens makes the bat and the ball big enough to read. It draws nothing itself: the
  // page keeps a view's outline from its first drawing, which has to be a recorded one.
  const lens = zoom => {
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  };
  for (const [name, draw, aim] of draws) {
    aim?.();   // before the recording, which holds one camera's picture only
    const log = overlayPaint(curvePoints, draw), wood = log.findIndex(p => p.art), lastWood = log.findLastIndex(p => p.art);
    const picture = log.findLastIndex(p => p.paint === 'image');
    const paints = log[picture], at = screen(ball), right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);
    const r = screen(ball.clone().addScaledVector(right,TL.Bat.BALL_R)).x - at.x;
    // The whole bat is laid first; the grain, the grip and the knob's light go over it.
    const outline = log[wood]?.points ?? [], touch = screen(world(surface));
    // Independently sample the collision's surface and compare its support in the screen's four directions.
    const expected = [];
    for (let station = 0; station <= 24; station++) expected.push(...ring(bat.length * station / 24, 96));
    const span = (points, i) => [Math.min(...points.map(p => p[i])), Math.max(...points.map(p => p[i]))];
    const fits = outline.length > 0 && [0,1].every(i => {
      const want = span(expected.map(p => [p.x,p.y]),i);
      return span(outline,i).every((n,j) => Math.abs(n-want[j]) < .65);
    });
    const flat = log.some(p => p.paint === 'fill' && !p.art && !p.round && p.points.length > 6);
    const touchGap = outlineGap(outline,[touch.x,touch.y]), ballGap = outlineGap(outline,[at.x,at.y])-r;
    row('T9 wood ' + name, fits && log[wood].color instanceof CanvasGradient && !flat && touchGap < .35,
      'the wood outline fits the collision and reaches its contact surface, gap ' + touchGap.toFixed(3) + ' px');
    const whiteDisc = log.some(p => p.paint === 'fill' && p.round && !p.color.startsWith('rgba(') && Math.abs(p.round[2]-r)<.05
      && Math.hypot(p.round[0]-at.x,p.round[1]-at.y)<.05);
    // The plane between them, where they touch: whichever is on the camera's side of it is drawn last.
    const ballNear = ball.clone().sub(world(surface)).dot(camera.position.clone().sub(world(surface))) > 0;
    row('T9 order ' + name, ballNear === (name === 'Look around from the mound') && wood >= 0 && picture >= 0
      && (ballNear ? picture > lastWood : picture < wood), (ballNear ? 'the ball' : 'the bat') + ' is nearer the camera and drawn last');
    if (aim) lens(6);
    const near = overlayPaint(curvePoints, proof.render), xy = p => { const { x, y } = screen(p); return [x, y]; };
    const shownBall = near.findLast(p => p.paint === 'image'), [x, y, ballR] = shownBall.round;
    const marks = [{ line: [xy(game.swing.point), xy(game.pitch.crossing)], r: 3 }, { line: [xy(game.swing.point), xy(game.swing.point)], r: 6 },
      { line: [xy(world(surface)), xy(world(surface))], r: 4.5 }];
    const seen = ballShows(overlayPixels, outlineGap, near.find(p => p.art).points, { x, y, r: ballR }, marks);
    row('T9 cover ' + name, seen.over > 20 && seen.clearShown > .95 * seen.clear
      && (ballNear ? seen.overShown > .95 * seen.over : seen.clear > 20 && seen.overShown === 0), 'ball pixels ' + JSON.stringify(seen));
    if (aim) lens(2);
    const handle = bareHandle(overlayPixels, edges);
    if (aim) lens(1);
    row('T9 grip ' + name, handle.every(wrap => wrap.read > 20 && wrap.bare === 0),
      'pixels read across the grip and the band, and those of bare wood ' + JSON.stringify(handle));
    row('T9 leather ' + name, !whiteDisc && paints.seam > 20 && paints.dark > 100
      && paints.light > 100 && Math.abs(paints.round[2]-r)<.05 && Math.hypot(paints.round[0]-at.x,paints.round[1]-at.y)<.05
      && ballGap<.35, 'the stitched and shaded ball draws at its projected size, gap to it ' + ballGap.toFixed(3) + ' px');
  }
  proof.selectCamera('B');
  oval.checked = true;
  const ovalLog = overlayPaint(curvePoints, proof.render);
  row('T9 oval replaces the bat', !ovalLog.some(p => p.art) && ovalLog.some(p => p.paint === 'image'), 'the baseball stays visible');
  oval.checked = false;
  return rows;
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
  const failed=[], inPage=pageCaller(evaluate);
  const report=rows=>printRows(rows,failed);
  const open=async search=>{await go(testPage+search+'&contact=old');await evaluate(rigInstall)};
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
  await go(testPage+'?level=mlb&seed=forgive');
  await evaluate(rigInstall);
  report(await inPage(geometricReview,hitCase,overlayPaint,curvePoints,outlineGap,overlayPixels,ballShows,bareHandle));

  // T12: 1/3 and 1/2 of the same tap (2 in right, 1.5 in low, 20 ms late: at 50% the arc is (20 / 52.5) squared of 1.75 radii, toward the batter; bb-1612).
  await open('?level=hs&seed=forgive');
  const s=await inPage(nextSwing,hitCase,moveRating), near=(a,b)=>Math.abs(a-b)<1e-3, arc=slide=>-1.75*COLLISION.slide30*(2*slide*20/52.5)**2;
  const uses=(j,tap,slide)=>near(j.aimIn[0],2*tap)&&near(j.aimIn[1],-1.5*tap)&&near(j.slideM,arc(slide));
  report([
    {id:'T12 last',pass:s.same&&uses(s.first,1/3,1/2)&&JSON.stringify(s.first)===JSON.stringify(s.kept),
      text:'the judged swing '+JSON.stringify(s.first)+' after the move '+JSON.stringify(s.kept)},
    {id:'T12 next',pass:uses(s.next,9**-.23,.5**(37/50)),text:'the next swing '+JSON.stringify(s.next)},
    {id:'T12 address',pass:s.moved.search==='?level=hs&seed=forgive&contact=old&aim=tap'&&s.moved.after.join()==='23,37',
      text:s.moved.search+' '+s.moved.after}
  ]);
  // The labels on load, and the address as the owner opens the page: from a file.
  for(const [search,labels,after] of [['&cam=B','68,60','&cam=B'],['&tap=0.42&oval=1','68,60','&oval=1']]) {
    await go(page+'?contact=old'+search);
    const r=await inPage(moveRating,'timing','75');
    report([{id:'T12 load',pass:r.before.join()===labels&&r.search==='?contact=old'+after+'&aim=tap',text:'file '+search+': '+r.before+', then '+r.search}]);
  }
  if(failed.length) throw Error('forgive failed: '+failed.join(', '));
}

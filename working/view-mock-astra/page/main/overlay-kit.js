const overlay=$('overlay'), ctx=overlay.getContext('2d');
function screen(point) {
  const ndc=point.clone().project(camera);
  return {x:(ndc.x+1)*viewWidth/2,y:(1-ndc.y)*viewHeight/2};
}
// The drawn radius, px, of a ball `r` m in radius at `point`, measured along the camera's right axis: above 0 for any
// point ahead of the camera.
function screenRadius(point,r) {
  const right=v().setFromMatrixColumn(camera.matrixWorld,0);
  return screen(point.clone().addScaledVector(right,r)).x-screen(point).x;
}
// Is the point in front of the camera? (project() mirrors points behind it.)
function ahead(point) {
  return point.clone().applyMatrix4(camera.matrixWorldInverse).z<0;
}
// Which part of the line from `a` to `b` is on the canvas, or at most EDGE_PX outside it: [from, to] as shares of its length, or null.
const EDGE_PX=8;
function partInView([ax,ay],[bx,by]) {
  let from=0, to=1;
  for(const [at,step,size] of [[ax,bx-ax,viewWidth],[ay,by-ay,viewHeight]]) {
    const low=-EDGE_PX-at, high=size+EDGE_PX-at;
    if(step===0) {
      if(low>0 || high<0) return null;
      continue;
    }
    from=Math.max(from,Math.min(low/step,high/step));
    to=Math.min(to,Math.max(low/step,high/step));
  }
  return from<to ? [from,to] : null;
}
// Strokes only what shows of a screen line, its dashes where the whole line would have them. A point just ahead of the camera lands millions of
// pixels away, and a dashed line out to there stops the picture for up to a quarter second while the browser lays out every dash.
function strokeInView(run,color,width) {
  const pattern=ctx.getLineDash().reduce((sum,part)=>sum+part,0);
  let shown=[], start=0, gone=0;
  const flush=()=>{
    ctx.lineDashOffset=pattern && start%pattern;
    if(shown.length>1) shape(ctx,shown,null,color,width);
    shown=[];
  };
  for(let i=1;i<run.length;i++) {
    const a=run[i-1], b=run[i], length=Math.hypot(b[0]-a[0],b[1]-a[1]), part=partInView(a,b);
    const at=share=>[mix(a[0],b[0],share),mix(a[1],b[1],share)];
    if(part) {
      const [from,to]=part;
      if(!shown.length) {
        start=gone+from*length;
        shown.push(at(from));
      }
      shown.push(at(to));
      if(to<1) flush();
    }
    gone+=length;
  }
  flush();
  ctx.lineDashOffset=0;
}
// A screen line through 3D points in the canvas's dashes, broken where a point is behind the camera.
function trail(points,color,width) {
  let run=[];
  const flush=()=>{strokeInView(run,color,width);run=[];};
  for(const p of points) {
    if(!ahead(p)) {flush();continue;}
    const {x,y}=screen(p);
    run.push([x,y]);
  }
  flush();
}
// The batted ball's flight on screen, from contact until a fielder first holds it or the play decides it.
function battedTrail(play,until=Infinity) {
  const points=[];
  for(const s of play.frames) {
    if(s.t>until || s.holder) break;
    points.push(s.ball);
  }
  return points;
}
// The ball's shadow dot on the ground below it, and the line up to the ball.
function markBall(position) {
  if(!ahead(position)) return;
  const point=screen(position);
  const ground=v(position.x,0,position.z);
  if(position.y>.05 && ahead(ground)) {
    const g=screen(ground);
    ctx.save();ctx.globalAlpha=.55;
    shape(ctx,[[g.x,g.y],[point.x,point.y]],null,'#fff3d855',1);
    ellipse(ctx,g.x,g.y,3.2,1.4,'#08191d99');
    ctx.restore();
  }
  // No ring around the ball itself any more (bb-1718); only its shadow line and dot.
}

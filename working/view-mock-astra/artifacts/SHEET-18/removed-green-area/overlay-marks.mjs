// What the page's overlay draws, read as points on their way to the canvas, and the geometry of those points: one home
// for forgive-proof.mjs, oval-proof.mjs and physics-check.mjs. `overlayMarks` closes over nothing, so a spec also hands
// its source to functions that run IN THE PAGE; only `listen` and `record` need the page (its canvas and `proof`).

export function overlayMarks() {
  // Points along the cubic curve from `from` with bezierCurveTo's arguments, its end included.
  const curvePoints=([x0,y0],[a,b,c,d,x,y])=>Array.from({length:40},(_,i)=>{
    const t=(i+1)/40, s=1-t;
    return [s*s*s*x0+3*s*s*t*a+3*s*t*t*c+t*t*t*x,s*s*s*y0+3*s*s*t*b+3*s*t*t*d+t*t*t*y];
  });
  // Is `at` inside the closed outline `points`, and how far is it from the outline's edge, inside or out?
  const outlineEdge=(points,at)=>{
    let inside=false, gap=Infinity;
    points.forEach((p,i)=>{
      const q=points.at(i-1), dx=q[0]-p[0], dy=q[1]-p[1], long=dx*dx+dy*dy;
      if((p[1]>at[1])!==(q[1]>at[1]) && at[0]<dx*(at[1]-p[1])/dy+p[0]) inside=!inside;
      const f=long?Math.min(Math.max(((at[0]-p[0])*dx+(at[1]-p[1])*dy)/long,0),1):0;
      gap=Math.min(gap,Math.hypot(p[0]+f*dx-at[0],p[1]+f*dy-at[1]));
    });
    return {inside,gap};
  };
  // How far `at` is from the closed outline `points`: 0 inside it.
  const outlineGap=(points,at)=>{
    const {inside,gap}=outlineEdge(points,at);
    return inside?0:gap;
  };
  // Notes every fill, stroke and filled text the overlay draws from now until `stop()`, in order, in `log`: {paint,
  // color} and, for a path, {points, round (an ellipse's [x, y, r]), art (a Path2D?)} in CSS px with the canvas's
  // transform at that moment applied, or for text {text}.
  const listen=()=>{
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
        color:ctx[paint+'Style']});
    };
    const notes={beginPath:()=>{now={points:[]}},fill:keep('fill'),stroke:keep('stroke'),
      fillText:text=>log.push({paint:'text',text,color:ctx.fillStyle})};
    for(const key of ['moveTo','lineTo','bezierCurveTo','ellipse']) notes[key]=(...xs)=>tracker(now)[key](...xs);
    for(const [key,note] of Object.entries(notes)) {
      ctx[key]=(...xs)=>{note(...xs);CanvasRenderingContext2D.prototype[key].apply(ctx,xs)};
    }
    const stop=()=>{
      window.Path2D=RealPath;
      for(const key of Object.keys(notes)) delete ctx[key];
    };
    return {log,stop};
  };
  // The log of one redraw.
  const record=()=>{
    const {log,stop}=listen();
    try { proof.render(); }
    finally { stop(); }
    return log;
  };
  return {curvePoints,outlineEdge,outlineGap,listen,record};
}

import { shin as uniformShin } from './shin.mjs';
import { backedPatch, panel, panels, paddedSurface, sidedPiece } from './shapes.mjs';

// The inside skin follows the same tooling as the face. The returns are
// especially visible at the open back and along the scalloped ends.
function shell(rows,inset) {
  const faces=rows.slice(1).flatMap((r,i)=>panels(rows[i],r));
  return [...faces,...backedPatch(faces,inset)];
}

function legScale(b) {
  return .6*b.calfGirth+.4*b.thighGirth;
}

// Transverse sections through the knee's sliding shells. Each station
// specifies its polar angle about the hinge, distance from it and half-width.
function arc(b,stations,origin=0,crown=false) {
  const g=legScale(b);
  const rows=stations.map(([angle,radius,width,endSweep])=>
    (origin===0 ? [-1,-.79,.79,1] : [-1,-.53,.53,1]).map(u=>{
      const edge=Math.abs(u)===1;
      const a=(angle+(edge?endSweep:0))*Math.PI/180;
      const r=radius*g;
      const x=Math.max(u*width*g,-b.hipWidth/2+.002);
      const capEdge=edge && origin===0;
      const yRadius=capEdge ? r*.63 : r;
      const depth = origin===0 ? .68 : 1;
      const zRadius=r*depth*(edge ? (capEdge ? .16 : .54) : 1);
      return [x,origin+yRadius*Math.sin(a),zRadius*Math.cos(a)];
    }));
  const inset=([x,y,z])=>[x*.95,origin+(y-origin)*.965,z*.955];
  if (!crown) return shell(rows,inset);
  const [bottom,middle,top]=rows;
  // Only the face of the cup rolls over the brow. Both wings retain
  // one broad plane from the hinge to the rim.
  const brow=middle.slice(1,3).map(([x])=>[x*.97,.105*g,.110*g]);
  const faces=[...panels(bottom,middle),
    ...panels(middle.slice(1,3),brow),...panels(brow,top.slice(1,3)),
    [middle[0],middle[1],brow[0]],...panel(middle[0],brow[0],top[1],top[0]),
    [middle[2],middle[3],brow[1]],...panel(brow[1],middle[3],top[3],top[2])];
  return [...faces,...backedPatch(faces,inset)];
}

function thigh(b) {
  // The narrow distal tongue disappears under the cap at rest and rolls
  // into view between calf and thigh in a squat.
  const length=b.thigh, g=legScale(b);
  const high=Math.atan2(.56*length,.117*g);
  return [['navy',arc(b,[
    [-66,.140,.050,4],[-24,.113,.064,3],
    [38,.125,.078,-2],
    [high*180/Math.PI,Math.hypot(.56*length/g,.117),.073,-2],
  ],-length)]];
}

function knee(b) {
  const upper=arc(b,[[-25,.171,.088,6],
    [9,.167,.095,0],[54,.206,.088,6]],0,true);
  const lower=arc(b,[[-61,.167,.078,4],[-18,.154,.078,-2]]);
  return [['navy',[...upper,...lower]]];
}

function shin(b) {
  const g=b.calfGirth;
  // A shallow central keel opens into wide facets at the calf; the two
  // outer planes turn back to the sides of the sock.
  const row=(h,w,front,side,sweep)=>[-1,-.71,0,.71,1].map(u=>{
    const k=Math.abs(u);
    return [u*w*g,h*b.shin+sweep*k, k===1 ? side*g : front*g*(1-.32*k)];
  });
  const rows=[row(-1+.064/b.shin,.052,.052,-.008,.001),
    row(-.46,.078,.081,-.011,-.003),row(-.130*legScale(b)/b.shin,.076,.067,-.005,-.005)];
  const plate=shell(rows,([x,y,z])=>[x*.925,y,z-.005]);
  const bands=[];
  // Read the two back corners at each sock station. Interpolating both
  // edges of each band lets it follow the taper on short and tall shins.
  const [sock]=uniformShin('L').build(b,{at:{'knee.L':[0,0,0]}});
  const stations=[...new Set(sock.points.map(p=>p[1]))].sort((a,b)=>a-b).map(y=>{
    const ring=sock.points.filter(p=>p[1]===y);
    const back=Math.min(...ring.map(p=>p[2]));
    return ring.filter(p=>p[2]===back).sort((a,b)=>a[0]-b[0]);
  });
  for(const h of [-1+.079/b.shin,-.728,-.615]) {
    const outline=hOffset=>{
      const y=h*b.shin+hOffset;
      const a=rows[0][4], upper=rows[1][4], t=(y-a[1])/(upper[1]-a[1]);
      const w=.974*(a[0]+t*(upper[0]-a[0]));
      const z=a[2]+t*(upper[2]-a[2])-.001;
      const i=stations.findIndex(r=>r[0][1]>=y);
      const lo=stations[i-1], hi=stations[i];
      const f=(y-lo[0][1])/(hi[0][1]-lo[0][1]);
      const rear=lo.map((p,j)=>[p[0]+f*(hi[j][0]-p[0])+(j? .002:-.002),
        y,p[2]+f*(hi[j][2]-p[2])-.004]);
      const frontCorner=([x,y,z])=>[x,y,z+.003];
      return [[-w,y,z],...rear,[w,y,z],frontCorner(rear[1]),frontCorner(rear[0]),[-w,y,z]];
    };
    const low=outline(-.012), high=outline(.012);
    const lid=r=>[[r[0],r[1],r[5]],[r[1],r[2],r[4],r[5]],[r[2],r[3],r[4]]];
    bands.push(...panels(high,low),...lid(low),...lid(high).map(f=>f.reverse()));
  }
  return [['navy',plate],['steel',bands]];
}

function foot(b) {
  const w=.059*b.footWidth*Math.sqrt(b.foot/.285);
  const rows=[
    [.59,-.004,.068,.50,-.014], [.42,.030,.068,.32,.008],
    [.421,.054,.078,.075,.050],
  ].map(([front,height,width,side,sideHeight])=>[-1,-.53,.53,1].map(u=>{
    const edge=Math.abs(u)===1;
    return [u*width*(edge ? Math.max(w/.059,b.calfGirth) : w/.059),
      edge ? sideHeight : height,b.foot*(edge ? side : front)];
  }));
  return [['navy',paddedSurface([...panels(rows[0],rows[1]),...panels(rows[1],rows[2])],.005)]];
}

export function legguard(side) {
  return [['thigh','hip',thigh],['knee','knee',knee],['shin','knee',shin],['foot','ankle',foot]]
    .map(([name,joint,model])=>({...sidedPiece('guard_'+name,joint,side,'legguard',model),group:'catcher'}));
}


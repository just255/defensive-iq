import { shin as uniformShin } from './shin.mjs';
import { thigh as uniformThigh } from './thigh.mjs';
import { cleat } from './shoe.mjs';
import { toeward } from './shoe_last.mjs';
import { middleOf, wrapped } from './laid.mjs';
import { backedPatch, panel, panels, sidedPiece } from './shapes.mjs';
import { grown } from './muscles.mjs';

// The inside skin follows the same tooling as the face. The returns are
// especially visible at the open back and along the scalloped ends.
function shell(rows,inset) {
  const faces=rows.slice(1).flatMap((r,i)=>panels(rows[i],r));
  return [...faces,...backedPatch(faces,inset)];
}

// Transverse sections through the knee's sliding shells. Each station
// specifies its polar angle about the hinge, distance from it, half-width, how far its ends sweep and how far forward they stand.
// They are drawn on the leg at 1 and grow with the thigh behind them, or below the knee with the shin.
function arc(b,stations,origin=0,crown=false) {
  const rows=stations.map(([angle,radius,width,endSweep,wrap=.72])=>
    (origin===0 ? [-1,-.79,.79,1] : [-1,-.53,.53,1]).map(u=>{
      const edge=Math.abs(u)===1;
      const a=(angle+(edge?endSweep:0))*Math.PI/180;
      const r=radius;
      const x=u*width;
      const capEdge=edge && origin===0;
      const yRadius=capEdge ? r*.63 : r;
      const depth = origin===0 ? .68 : 1;
      const zRadius=r*depth*(edge ? (capEdge ? .16 : wrap) : 1);
      return worn(b,[x,origin+yRadius*Math.sin(a),zRadius*Math.cos(a)],origin);
    }));
  const inset=([x,y,z])=>[x*.95,origin+(y-origin)*.965,z*.955];
  if (!crown) return shell(rows,inset);
  const [bottom,middle,top]=rows;
  // Only the face of the cup rolls over the brow. Both wings retain
  // one broad plane from the hinge to the rim.
  const brow=middle.slice(1,3).map(([x])=>[x*.97,.105,middle[1][2]*.9807]);
  const faces=[...panels(bottom,middle),
    ...panels(middle.slice(1,3),brow),...panels(brow,top.slice(1,3)),
    [middle[0],middle[1],brow[0]],...panel(middle[0],brow[0],top[1],top[0]),
    [middle[2],middle[3],brow[1]],...panel(brow[1],middle[3],top[3],top[2])];
  return [...faces,...backedPatch(faces,inset)];
}

function worn(b,p,origin) {
  const above=p[1]-origin, down=origin ? -p[1]/b.thigh : 1-above/b.thigh;
  const [x,y,z]=above >= 0 ? grown(b,'thigh',p,down) : grown(b,'shin',p,-above/b.shin);
  return [Math.max(x,-b.hipWidth/2+.002),y,z];
}

// A piece of his left leg as polygons about the joint it is drawn from.
const polygonsOf = (piece, b, at) => piece.build(b,{at}).flatMap(({ points, faces }) => faces.map(face => face.map(i => points[i])));

function thigh(b) {
  // The narrow distal tongue disappears under the cap at rest and rolls
  // into view between calf and thigh in a squat.
  const length=b.thigh;
  const tongue=arc(b,[[-66,.140,.050,4],[-24,.113,.064,3],[38,.130,.070,-2,.74]],-length);
  // The plate bends around the front of the trousers, short of their sides, so that it is never wider than the leg.
  const trousers=polygonsOf(uniformThigh('L'),b,{'hip.L':[0,0,0]});
  const sections=[.070,.70*.14+.30*.56*length,.42*length,.56*length].map(up=>({ center: middleOf(trousers,[0,up-length,0]), front: [0,0,1] }));
  return [['navy',[...tongue,...wrapped(trousers,sections,[-53,-36,-13,13,36,53],.010)]]];
}

function knee(b) {
  const upper=arc(b,[[-25,.171,.088,6],
    [9,.167,.095,0],[46,.195,.090,6]],0,true);
  const lower=arc(b,[[-58.5,.1725,.078,4],[-18,.154,.078,-2]]);
  return [['navy',[...upper,...lower]]];
}

function shin(b) {
  // A shallow central keel opens into wide facets at the calf; the two
  // outer planes turn back to the sides of the sock.
  const row=(h,w,front,side,sweep)=>[-1,-.71,0,.71,1].map(u=>{
    const k=Math.abs(u);
    return grown(b,'shin',[u*w,h*b.shin+sweep*k, k===1 ? side : front*(1-.32*k)],-h);
  });
  const rows=[row(-1+.064/b.shin,.052,.052,-.008,.001),
    row(-.46,.078,.081,-.011,-.003),row(-.130/b.shin,.078,.073,-.004,-.005)];
  const plate=shell(rows,([x,y,z])=>[x*.925,y,z-.005]);
  const bands=[];
  // Read the two back corners at each sock station. Interpolating both
  // edges of each band lets it follow the taper on short and tall shins.
  const [sock]=uniformShin('L').build(b,{at:{'knee.L':[0,0,0]}});
  const stations=[...new Set(sock.points.map(p=>p[1]))].sort((a,b)=>a-b).map(y=>{
    const ring=sock.points.filter(p=>p[1]===y);
    return ring.sort((a,b)=>a[2]-b[2]).slice(0,2).sort((a,b)=>a[0]-b[0]);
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
  // It bends over the instep from the ball of the foot, where the toes turn, up to the tongue of the shoe, and lies on both.
  const [shoe,toe]=cleat('L'), at={'ankle.L':[0,b.ankle,0]};
  at['toe.L']=toe.joints(b,{at})['toe.L'].at;
  const worn=[shoe,toe].flatMap(piece=>polygonsOf(piece,b,at)).map(face=>face.map(([x,y,z])=>[x,y-b.ankle,z]));
  const lean=22*Math.PI/180, front=[0,Math.cos(lean),Math.sin(lean)];
  const sections=[.375,.27,.15,.03].map(z=>({ center: [0,.4*b.ankle-b.ankle,z*toeward(b)], front }));
  return [['navy',wrapped(worn,sections,[-74,-48,-18,18,48,74],.010)]];
}

export function legguard(side) {
  return [['thigh','hip',thigh],['knee','knee',knee],['shin','knee',shin],['foot','ankle',foot]]
    .map(([name,joint,model])=>({...sidedPiece('guard_'+name,joint,side,'legguard',model),group:'catcher'}));
}

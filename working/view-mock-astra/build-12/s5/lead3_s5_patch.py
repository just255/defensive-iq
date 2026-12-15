"""SHEET-12 ruling 8: the new S5 (each intent lands most in its own band; the heart share falls and the waste share
does not fall along BAND_ORDER; sameAims unchanged) and BAND_STEP_MIN retired. Exact-text edits, each must match once.
Usage: python -B lead3_s5_patch.py <J folder>
"""
import os
import sys

J = sys.argv[1]

OLD_S5 = """  // S5: along BAND_ORDER the first band's share falls and the last band's rises, each step by at least bandStepMin
  // points; the intents that aim alike (sameAims) land in the first band alike, within POINTS.
  const share=(intent,band)=>{const b=byIntent[intent];return b?100*b[band]/b.reduce((a,x)=>a+x,0):NaN};
  const H=0, W=cases.bands.length-1, f1=x=>x.toFixed(1);
  const heart=cases.bandOrder.map(i=>share(i,H)), waste=cases.bandOrder.map(i=>share(i,W));
  const steps=heart.slice(1).map((x,j)=>heart[j]-x).concat(waste.slice(1).map((x,j)=>x-waste[j]));
  const same=cases.sameAims.map(i=>share(i,H)), spread=Math.max(...same)-Math.min(...same);
  row('S5',same.length>1&&Math.min(...steps)>=cases.bandStepMin&&spread<=cases.points,key+': along '+
    cases.bandOrder.join(' > ')+', '+cases.bands[H]+' band % '+heart.map(f1).join(' > ')+', '+cases.bands[W]+' band % '+
    waste.map(f1).join(' < ')+'; smallest step '+Math.min(...steps).toFixed(2)+' (BAND_STEP_MIN '+cases.bandStepMin+'); '+
    cases.sameAims.join(' vs ')+' '+cases.bands[H]+' band % '+same.map(f1).join(' vs ')+' (POINTS '+cases.points+')');
"""
NEW_S5 = """  // S5 (SHEET-12 ruling 8): each intent of BAND_ORDER lands most often in its own band (the band at its index), and
  // along BAND_ORDER the first band's share falls and the last band's share does not fall; the intents that aim alike
  // (sameAims) land in the first band alike, within POINTS. (SHEET-8's 3-point step retired with the wide miss.)
  const share=(intent,band)=>{const b=byIntent[intent];return b?100*b[band]/b.reduce((a,x)=>a+x,0):NaN};
  const H=0, W=cases.bands.length-1, f1=x=>x.toFixed(1);
  const pct=cases.bandOrder.map(i=>cases.bands.map((_,k)=>share(i,k)));
  const own=pct.every((p,k)=>p[k]===Math.max(...p));
  const heart=pct.map(p=>p[H]), waste=pct.map(p=>p[W]);
  const falls=heart.slice(1).every((x,j)=>x<heart[j]), holds=waste.slice(1).every((x,j)=>x>=waste[j]);
  const same=cases.sameAims.map(i=>share(i,H)), spread=Math.max(...same)-Math.min(...same);
  row('S5',same.length>1&&own&&falls&&holds&&spread<=cases.points,key+': % in '+cases.bands.join('/')+' by intent '+
    cases.bandOrder.map((i,k)=>i+' '+pct[k].map(f1).join('/')).join(', ')+'; own band most '+own+'; '+cases.bands[H]+
    ' band % '+heart.map(f1).join(' > ')+' falls '+falls+'; '+cases.bands[W]+' band % '+waste.map(f1).join(' <= ')+
    ' does not fall '+holds+'; '+cases.sameAims.join(' vs ')+' '+cases.bands[H]+' band % '+same.map(f1).join(' vs ')+
    ' (POINTS '+cases.points+')');
"""
OLD_CASES = "bandOrder:CASES.BAND_ORDER,bandStepMin:CASES.BAND_STEP_MIN,sameAims,"
NEW_CASES = "bandOrder:CASES.BAND_ORDER,sameAims,"
OLD_SC = """// The landing band order per intent (S5): the heart share falls and the waste share rises along this order, each step
// by at least BAND_STEP_MIN points. lead_probe1.txt's smallest step is 5.30 points (MLB heart share, EXPAND to WASTE;
// .proof-8/lead_gaps.txt). HEART and ATTACK share their aims, so their heart shares agree within POINTS.
export const BAND_ORDER = ["heart", "edge", "expand", "waste"];
export const BAND_STEP_MIN = 3;
"""
NEW_SC = """// The landing band order per intent (S5, SHEET-12 ruling 8): each intent lands most often in its own band (the band
// at its index in BAND_MIDDLES), the heart share falls and the waste share does not fall along this order. HEART and
// ATTACK share their aims, so their heart shares agree within POINTS. (SHEET-8's BAND_STEP_MIN, 3 points per step,
// retired: it held only with the retired league-mean miss; build-12/B2-strategy.txt.)
export const BAND_ORDER = ["heart", "edge", "expand", "waste"];
"""


def edit(name, pairs):
    path = os.path.join(J, name)
    text = open(path, encoding="utf8").read()
    for old, new in pairs:
        n = text.count(old)
        if n != 1:
            raise SystemExit(f"{name}: pattern matches {n} times: {old[:60]!r}")
        text = text.replace(old, new)
    open(path, "w", encoding="utf8", newline="").write(text)
    print(f"{name}: {len(pairs)} edits")


edit("shoot.mjs", [(OLD_S5, NEW_S5), (OLD_CASES, NEW_CASES)])
edit("strategy-cases.mjs", [(OLD_SC, NEW_SC)])

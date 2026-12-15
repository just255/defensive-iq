"""Lead probe (not a deliverable): add a print-only row S5k to the strategy spec giving, per intent and kind, the
landing band shares and the band its AIM_RING row aims at. Reverted by copying build-12/s5/shoot.s5-r1.mjs back.
Usage: python -B lead3_probe_r2.py <J folder>
"""
import os
import sys

path = os.path.join(sys.argv[1], "shoot.mjs")
s = open(path, encoding="utf8").read()
A = "      (byIntent[cell.intent]??=cases.bands.map(()=>0))[Z.band_of(land,zone)]++;\n"
B = "    ' (POINTS '+cases.points+')');\n"
assert s.count(A) == 1 and s.count(B) == 1
s = s.replace(A, A + "      (globalThis.__k??={},globalThis.__k[cell.intent+' '+kind]??=cases.bands.map(()=>0))[Z.band_of(land,zone)]++;\n")
probe = (
    "  { const mids=Object.values(cases.bandMiddles); const out=[];\n"
    "    for (const [ik,b] of Object.entries(globalThis.__k)) { const [i,k]=ik.split(' '); const w=cases.aimRing[i]?.[k];\n"
    "      const aimed=w?mids.findIndex(m=>Math.abs(Math.abs(w[1])-m)<1e-9):-1; const t=b.reduce((a,x)=>a+x,0);\n"
    "      const most=b.indexOf(Math.max(...b));\n"
    "      out.push(ik+' n'+t+' '+b.map(x=>(100*x/t).toFixed(1)).join('/')+' aimed '+cases.bands[aimed]+' most '+cases.bands[most]+(aimed===most?'':' MISMATCH')); }\n"
    "    row('S5k',true,key+': '+out.join('; ')); globalThis.__k={}; }\n"
)
s = s.replace(B, B + probe)
C = "bandOrder:CASES.BAND_ORDER,sameAims,"
assert s.count(C) == 1
s = s.replace(C, C + "bandMiddles:CASES.BAND_MIDDLES,")
open(path, "w", encoding="utf8", newline="").write(s)
print("probe applied")

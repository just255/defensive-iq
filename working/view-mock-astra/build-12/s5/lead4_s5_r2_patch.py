"""Lead 4 patch (SHEET-12 rulings 8-10, reading 2): S5 checks each (intent, kind, aimed band) group against the band
its own aim is in (the page's aim through band_of), keeps the heart fall, the waste hold and the heart/attack half.
One home for a pitch's landing, aim and their bands: pitchPlace, shared by strategyRun and strategyShot.
Applies to shoot.mjs at sha a5546179 (reading 1). Usage: python -B lead4_s5_r2_patch.py <J folder>
"""
import hashlib
import os
import sys

path = os.path.join(sys.argv[1], "shoot.mjs")
raw = open(path, "rb").read()
assert hashlib.sha256(raw).hexdigest().startswith("a5546179"), "shoot.mjs is not the reading-1 file"
s = raw.decode("utf8")

EDITS = []


def edit(old, new):
    EDITS.append((old, new))


# 1. pitchPlace before strategyRun's header comment; strategyRun takes it as a function argument.
edit(
    "// S1-S7 at level `key` (the page loaded at that level, seed `strategy`): every cell of `cases.cells`, pitches\n",
    "// Where pitch `p` at level `L` goes on `zone`: its landing (the plate target), its aim as a zone point, and the\n"
    "// page's band_of of each. One home for strategyRun (S4-S7) and strategyShot; it runs in the page, sent as source.\n"
    "function pitchPlace(p,L,zone) {\n"
    "  const {TL,plateTarget}=proof, {AttackZones:Z,Pitch,Vec2}=TL;\n"
    "  const land=plateTarget(p,L), aim=new Vec2(...Pitch.zone_point(p.aim.x,p.aim.y,zone));\n"
    "  return {land,aim,landBand:Z.band_of(land,zone),aimBand:Z.band_of(aim,zone)};\n"
    "}\n"
    "// S1-S7 at level `key` (the page loaded at that level, seed `strategy`): every cell of `cases.cells`, pitches\n",
)
edit(
    "// order and the tallies. `tally` (input-tally.mjs) and `aimRingError` (strategy-cases.mjs) arrive as functions.\n"
    "function strategyRun(cases,key,tally,aimRingError) {\n"
    "  const {TL,LEVELS,PITCH_TYPES,makePitch,plateTarget,zoneOf}=proof;\n"
    "  const {AttackZones:Z,Pitch,PitchingPlans:P,Units,Vec2}=TL;\n",
    "// order and the tallies. `tally` (input-tally.mjs), `aimRingError` (strategy-cases.mjs) and `pitchPlace` arrive as\n"
    "// functions.\n"
    "function strategyRun(cases,key,tally,aimRingError,pitchPlace) {\n"
    "  const {TL,LEVELS,PITCH_TYPES,makePitch,zoneOf}=proof;\n"
    "  const {AttackZones:Z,Pitch,PitchingPlans:P,Units}=TL;\n",
)
edit(
    "  const bySituation={}, byIntent={}, byCount={}, roles={};\n",
    "  const bySituation={}, byIntent={}, byAimed={}, byCount={}, roles={};\n",
)
edit(
    "      const aimM=Pitch.zone_point(p.aim.x,p.aim.y,zone), r=Z.to_rings(new Vec2(...aimM),zone);\n",
    "      const {land,aim,landBand,aimBand}=pitchPlace(p,L,zone), r=Z.to_rings(aim,zone);\n",
)
edit(
    "      // S5-S7: the landing (the plate target), its band, its call, and the miss from the aim measured on it.\n"
    "      const land=plateTarget(p,L);\n"
    "      (byIntent[cell.intent]??=cases.bands.map(()=>0))[Z.band_of(land,zone)]++;\n",
    "      // S5-S7: the landing's band per intent and per (intent, kind, aimed band), its call, and the miss from the aim.\n"
    "      (byIntent[cell.intent]??=cases.bands.map(()=>0))[landBand]++;\n"
    "      const group=cell.intent+' '+kind+' aimed '+cases.bands[aimBand];\n"
    "      (byAimed[group]??={aim:aimBand,n:cases.bands.map(()=>0)}).n[landBand]++;\n",
)
edit(
    "      const dx=land.x-aimM[0], dy=land.y-aimM[1];\n",
    "      const dx=land.x-aim.x, dy=land.y-aim.y;\n",
)
# 2. The S5 row.
OLD_S5_START = "  // S5 (SHEET-12 ruling 8): each intent of BAND_ORDER lands most often in its own band"
OLD_S5_END = "    ' (POINTS '+cases.points+')');\n"
i = s.index(OLD_S5_START)
j = s.index(OLD_S5_END, i) + len(OLD_S5_END)
old_s5 = s[i:j]
new_s5 = (
    "  // S5 (SHEET-12 rulings 8-10): each (intent, kind, aimed band) group lands most often in the band its own aim is in\n"
    "  // (the page's aim through band_of, never retyped); along BAND_ORDER the first band's share falls and the last\n"
    "  // band's share does not fall; the intents that aim alike (sameAims) land in the first band alike, within POINTS.\n"
    "  // SHEET-8's 3-point step between intents (BAND_STEP_MIN) retired with the wide miss.\n"
    "  const sum=b=>b.reduce((a,x)=>a+x,0), f1=x=>x.toFixed(1);\n"
    "  const share=(intent,band)=>{const b=byIntent[intent];return b?100*b[band]/sum(b):NaN};\n"
    "  const H=0, W=cases.bands.length-1;\n"
    "  const groups=Object.entries(byAimed).map(([g,{aim,n}])=>({g,n,own:100*n[aim]/sum(n),most:n[aim]===Math.max(...n)}));\n"
    "  const astray=groups.filter(x=>!x.most), least=groups.reduce((a,x)=>!a||x.own<a.own?x:a,null);\n"
    "  const pct=cases.bandOrder.map(i=>cases.bands.map((_,k)=>share(i,k)));\n"
    "  const heart=pct.map(p=>p[H]), waste=pct.map(p=>p[W]);\n"
    "  const falls=heart.slice(1).every((x,j)=>x<heart[j]), holds=waste.slice(1).every((x,j)=>x>=waste[j]);\n"
    "  const same=cases.sameAims.map(i=>share(i,H)), spread=Math.max(...same)-Math.min(...same);\n"
    "  const strays=astray.map(x=>x.g+' '+x.n.map(c=>f1(100*c/sum(x.n))).join('/')).join(', ')||'none';\n"
    "  row('S5',!!least&&!astray.length&&same.length>1&&falls&&holds&&spread<=cases.points,key+': '+groups.length+\n"
    "    ' (intent, kind, aimed band) groups; not most in the aimed band: '+strays+'; smallest aimed-band share '+\n"
    "    (least?f1(least.own)+' ('+least.g+')':'none')+'; % in '+cases.bands.join('/')+' by intent '+\n"
    "    cases.bandOrder.map((i,k)=>i+' '+pct[k].map(f1).join('/')).join(', ')+'; '+cases.bands[H]+' band % '+\n"
    "    heart.map(f1).join(' > ')+' falls '+falls+'; '+cases.bands[W]+' band % '+waste.map(f1).join(' <= ')+\n"
    "    ' does not fall '+holds+'; '+cases.sameAims.join(' vs ')+' '+cases.bands[H]+' band % '+same.map(f1).join(' vs ')+\n"
    "    ' (POINTS '+cases.points+')');\n"
)
# 3. The calls send pitchPlace's source; strategyShot uses it.
edit(
    "      CASES.aimRingError.toString()+')');\n",
    "      CASES.aimRingError.toString()+','+pitchPlace.toString()+')');\n",
)
edit(
    "    const info=await evaluate('('+strategyShot.toString()+')('+b+','+s+','+JSON.stringify(intent)+','+SHOT_SEARCH_MAX+')');\n",
    "    const info=await evaluate('('+strategyShot.toString()+')('+b+','+s+','+JSON.stringify(intent)+','+SHOT_SEARCH_MAX+\n"
    "      ','+pitchPlace.toString()+')');\n",
)
edit(
    "// must be `intent`; that pitch thrown through the page (an empty at-bat, game.pitchNumber one short of it), shown.\n"
    "function strategyShot(b,s,intent,searchMax) {\n"
    "  const {game,TL,L,RELEASE,makePitch,plateTarget,zoneOf}=proof;\n"
    "  const {AttackZones:Z,Pitch,PitchingPlans:P,Vec2}=TL, zone=zoneOf(L);\n"
    "  const bands=p=>[Z.band_of(plateTarget(p,L),zone),Z.band_of(new Vec2(...Pitch.zone_point(p.aim.x,p.aim.y,zone)),zone)];\n",
    "// must be `intent`; that pitch thrown through the page (an empty at-bat, game.pitchNumber one short of it), shown.\n"
    "// `pitchPlace` arrives as a function.\n"
    "function strategyShot(b,s,intent,searchMax,pitchPlace) {\n"
    "  const {game,TL,L,RELEASE,makePitch,zoneOf}=proof;\n"
    "  const {AttackZones:Z,PitchingPlans:P}=TL, zone=zoneOf(L);\n"
    "  const bands=p=>{const {landBand,aimBand}=pitchPlace(p,L,zone);return [landBand,aimBand]};\n",
)

for old, new in EDITS:
    assert s.count(old) == 1, "not exactly once: " + old[:70]
for old, new in EDITS:
    s = s.replace(old, new)
assert s.count(old_s5) == 1
s = s.replace(old_s5, new_s5)
# The rule covers the lines this patch writes (shoot.mjs holds 45 longer lines from before SHEET-12).
long = [line for new in [n for _, n in EDITS] + [new_s5] for line in new.split("\n") if len(line) > 120]
assert not long, "new lines over 120: %s" % long
open(path, "w", encoding="utf8", newline="").write(s)
print("patched", hashlib.sha256(s.encode("utf8")).hexdigest()[:8])

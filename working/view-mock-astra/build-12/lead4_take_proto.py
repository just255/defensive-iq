"""Lead 4 prototype of option A for the swing spec's TAPS stop (not applied to shoot.mjs): the first pitch of each
at-bat (taken, no tap) is held out of the call zone, as the tapped pitches are held in it, so each at-bat runs the
miss, the late and the contact taps whatever the pitcher's first pitch would have been.
Writes <J>/lead4-shoot-proto.mjs (a copy of shoot.mjs with the edit) for one capped `swing` run; deleted after.
Usage: python -B lead4_take_proto.py <J folder>
"""
import os
import sys

j = sys.argv[1]
s = open(os.path.join(j, "shoot.mjs"), encoding="utf8").read()
old = (
    "  if(kind) {\n"
    "    const x=proof.clamp(p.x,-1,1), y=proof.clamp(p.y,-1,1);\n"
    "    Object.assign(p,{x,y,inZone:proof.inCallZone({x,y},proof.L)});\n"
    "  }\n"
)
new = old + (
    "  // The take (pitch 0, no tap) is held a zone half-width outside the zone on its own side, a ball, so the at-bat\n"
    "  // has room for all three taps (an accurate first-pitch strike plus a whiffed late tap ended at-bat 1 at 0-3).\n"
    "  else if(!number) {\n"
    "    const x=p.x<0?-2:2;\n"
    "    Object.assign(p,{x,inZone:proof.inCallZone({x,y:p.y},proof.L)});\n"
    "    check(!p.inZone,'Take held out of the zone');\n"
    "  }\n"
)
assert s.count(old) == 1
open(os.path.join(j, "lead4-shoot-proto.mjs"), "w", encoding="utf8", newline="").write(s.replace(old, new))
print("prototype written")

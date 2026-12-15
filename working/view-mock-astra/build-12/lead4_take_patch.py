"""SHEET-12 ruling 11 (option A), applied by builder B2r2: in shoot.mjs `playPitch`, the take (pitch 0 of an at-bat,
no tap) is held out of the call zone, as the tapped pitches are held in it. Same edit as the prototype
build-12/lead4_take_proto.py (proof build-12/lead4-proto-swing.txt: 8 PASS, 0 FAIL), applied in place.
Usage: python -B lead4_take_patch.py <J folder>
"""
import hashlib
import os
import sys

path = os.path.join(sys.argv[1], "shoot.mjs")
raw = open(path, "rb").read()
assert hashlib.sha256(raw).hexdigest().startswith("732b9af4"), "shoot.mjs is not 732b9af4"
s = raw.decode("utf8")
old = (
    "  if(kind) {\n"
    "    const x=proof.clamp(p.x,-1,1), y=proof.clamp(p.y,-1,1);\n"
    "    Object.assign(p,{x,y,inZone:proof.inCallZone({x,y},proof.L)});\n"
    "  }\n"
)
new = old + (
    "  // The take (pitch 0, no tap) is held out of the call zone, a ball, centered one zone half-width past the edge on\n"
    "  // its own side (SHEET-12 ruling 11): at-bat 1 must last 4 pitches (take, miss, late, contact). With the accurate\n"
    "  // pitcher a first-pitch strike, the whiffed miss and a whiffed late tap ended it at 0-3 before the contact tap.\n"
    "  else if(!number) {\n"
    "    const x=p.x<0?-2:2;\n"
    "    Object.assign(p,{x,inZone:proof.inCallZone({x,y:p.y},proof.L)});\n"
    "    check(!p.inZone,'Take held out of the zone');\n"
    "  }\n"
)
assert s.count(old) == 1
long = [line for line in new.split("\n") if len(line) > 120]
assert not long, long
s = s.replace(old, new)
open(path, "w", encoding="utf8", newline="").write(s)
print("patched", hashlib.sha256(s.encode("utf8")).hexdigest())

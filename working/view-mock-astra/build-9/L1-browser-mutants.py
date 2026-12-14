"""SHEET-9 phase 2, L1: the browser mutants (plan-9-p2 MUST-PLAN 5), each a copy of index.html with ONE exact-text
edit under .proof-9/mut/<id>/index.html. Prints each copy's md5; the lead runs `PAGE=<copy> node shoot.mjs home`."""
import hashlib, os, sys

J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUTANTS = {
    "M1": ("backstopFt: level.backstopFt };", "backstopFt: level === LEVELS.youth ? 60 : level.backstopFt };"),
    "M4": ("  home.position.z=L.backstopFt*FT;", "  home.position.z=L.backstopFt*FT+.05;"),
    "M6": ("halfWidth: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.0,", "halfWidth: 12.0,"),
    "M11": ("  home.position.z=L.backstopFt*FT;", "  home.position.z=-L.backstopFt*FT;"),
    "M12": ("sky.add(home);\n",
            "sky.add(home);\nfor(let i=0;i<20;i++) mesh(home,new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),0,5,10+i);\n"),
}
page = open(os.path.join(J, "index.html"), encoding="utf-8", newline="").read()
before = hashlib.md5(page.encode()).hexdigest()
for mid, (old, new) in MUTANTS.items():
    n = page.count(old)
    if n != 1:
        sys.exit(f"{mid}: old text found {n} times, want 1: {old!r}")
    out = os.path.join(J, ".proof-9", "mut", mid, "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    text = page.replace(old, new)
    open(out, "w", encoding="utf-8", newline="").write(text)
    print(mid, hashlib.md5(text.encode()).hexdigest(), out)
print("index.html md5", before)

import pathlib
d = pathlib.Path(__file__).resolve().parent
def sub(path, old, new):
    b = path.read_bytes().decode("utf-8")
    assert b.count(old) == 1, (path, old, b.count(old))
    path.write_bytes(b.replace(old, new).encode("utf-8"))
sub(d / "mut" / "index.html", "    if(contact.contact) {", "    if(contact.kind==='in_play') {")
sub(d / "probe" / "index.html", "function drawSwungBat(at,contact) {", "window.__b={batAt,bat:()=>TL.Bat.of_batter(batterFor(L)),screenRadius:(p,r)=>screenRadius(p,r)};\nfunction drawSwungBat(at,contact) {")
sub(d / "probe" / "shoot.mjs", "await forgiveSpec({go,", "await forgiveSpec({call,go,")

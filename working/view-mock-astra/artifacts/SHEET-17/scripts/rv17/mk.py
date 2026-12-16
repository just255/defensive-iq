import pathlib, subprocess
d = pathlib.Path(__file__).resolve().parent
head = subprocess.run(["git", "-C", "E:/dev/defensive-iq", "show", "HEAD:working/view-mock-astra/index.html"], capture_output=True, check=True).stdout.decode("utf-8")
def put(path, text, old, new):
    assert text.count(old) == 1, (path, text.count(old))
    path.write_text(text.replace(old, new), encoding="utf-8", newline="\n")
put(d / "mH" / "index.html", head, "const BATTER = {", "const swingScales = {};\nconst BATTER = {")
p = d / "mH" / "forgive-proof.mjs"
t = p.read_text(encoding="utf-8")
a, b = t.index("  const R = '?level"), t.index("  await drag(t, 'rv-orbit');")
p.write_text(t[:a] + "  await one(t, '?level=hs&seed=forgive', ['hs', 'A', 0, 0, 0, 1, -0.5, 0], 'rv-head');\n" + t[b:], encoding="utf-8", newline="\n")
page = (d / "r1" / "index.html").read_text(encoding="utf-8")
put(d / "mB" / "m-inplay.html", page, "    if(contact.contact) {\n", "    if(contact.kind==='in_play') {\n")
put(d / "mB" / "m-timingmiss.html", page, "out.timing_miss = HitOval.read(oval, aimed, ball).hit;", "out.timing_miss = HitOval.read(oval, HitOval.clamp_to_reach(swing.aim, swing.zone), ball).hit;")
put(d / "mB" / "m-aimscaled.html", page, "aimIn: point.distanceTo(pitch.crossing) / IN, contact", "aimIn: scales.tap * point.distanceTo(pitch.crossing) / IN, contact")
put(d / "mB" / "m-swap.html", page, "tap_scale: scales.tap, slide_scale: scales.slide", "tap_scale: scales.slide, slide_scale: scales.tap")
put(d / "mB" / "m-start.html", page, "const START_SCALES = { tap: 1 / 3, slide: 1 / 2 };", "const START_SCALES = { tap: 1, slide: 1 };")
put(d / "mB" / "m-handler.html", page, "game.swing=swingAt(pitch,point,elapsed,swingScales);", "game.swing=swingAt(pitch,point,elapsed,START_SCALES);")

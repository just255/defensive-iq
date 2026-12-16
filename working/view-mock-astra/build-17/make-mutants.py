# SHEET-17's wrong versions of index.html, one page each, written beside copies of the stats files stats-check.mjs reads.
# Run: python -B build-17/make-mutants.py <out folder>. Every replaced text must occur exactly once.
import pathlib
import shutil
import sys

HOME = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1])
AIM = "HitOval.clamp_to_reach(ball.add(swing.aim.sub(ball).mul(swing.tap_scale)), swing.zone);"
SLIDE = "HitOval.slide(dt) * swing.slide_scale;"
KEYS = '["zone", "tap_scale", "slide_scale"]'
SWEET = """const sweet = new TL.Vec2(ball.x, ball.y).sub(
    new TL.Vec2(contact.u.x * reach, contact.off_y * (TL.Bat.BAT_R + TL.Bat.BALL_R)).rotated(tilt));"""
BALL = """      if(ahead(at)) {
        const r=screenRadius(at,TL.Bat.BALL_R);
        ellipse(ctx,plate.x,plate.y,r,r,'#fffdf5','#0c172a',1.6);
      }
      drawPitchMark(pitch);
"""
IF_CONTACT = "    if(contact.contact) {\n"
SWUNG = "      drawSwungBat(at,contact);\n"
MUTANTS = {
    "t1-slide-halved": [(SLIDE, "HitOval.slide(dt) * 0.5;")],
    "t3-clamp-first": [(AIM, "ball.add(HitOval.clamp_to_reach(swing.aim, swing.zone).sub(ball).mul(swing.tap_scale));")],
    "t2-zone-middle": [(AIM, "(() => { const m = new Vec2(0.0, (swing.zone.bottom + swing.zone.top) / 2.0); return "
                             "HitOval.clamp_to_reach(m.add(swing.aim.sub(m).mul(swing.tap_scale)), swing.zone); })();")],
    "t2-one-axis": [(AIM, "HitOval.clamp_to_reach(new Vec2(ball.x + (swing.aim.x - ball.x) * swing.tap_scale, "
                          "swing.aim.y), swing.zone);")],
    "t4-dt-scaled": [("const dt = t_contact - Number(at.t);", "const dt = (t_contact - Number(at.t)) * swing.slide_scale;"),
                     (SLIDE, "HitOval.slide(dt);")],
    "t4-slide-full": [(SLIDE, "HitOval.slide(dt);")],
    "t5-default-1": [(KEYS, '["zone"]'), (AIM, AIM.replace("swing.tap_scale", "(swing.tap_scale ?? 1.0)")),
                     (SLIDE, "HitOval.slide(dt) * (swing.slide_scale ?? 1.0);")],
    "t6-not-passed": [("tap_scale: scales.tap, slide_scale: scales.slide", "tap_scale: 1, slide_scale: 1")],
    "t7-unclamped": [("contact.u.x * reach", "contact.oval.off.x * reach")],
    "t7-centre": [(SWEET, "const sweet = contact.oval.centre;")],
    "t8-fixed-34": [("const lengthIn = bat.length / IN;", "const lengthIn = 34;")],
    "t9-at-tap": [(SWUNG, SWUNG.replace("at,contact", "point,{...contact,u:{x:0},off_y:0}"))],
    "t9-untilted": [("const tilt = contact.oval.shape.tilt, reach", "const tilt = 0, reach")],
    "t9-ball-over": [(BALL + SWUNG, SWUNG + BALL)],
    "t9-in-play-only": [(IF_CONTACT, "    if(contact.kind==='in_play') {\n")],
    "t10-bat-on-miss": [(IF_CONTACT, "    if(true) {\n")],
    "t10-bat-in-flight": [("if(swing) drawSwing(swing);", "if(swing) drawSwing(swing,pitch);")],
}
page = (HOME / "index.html").read_text(encoding="utf-8")
OUT.mkdir(parents=True, exist_ok=True)
for script in HOME.glob("stats-*.js"):
    shutil.copy(script, OUT)
for name, edits in MUTANTS.items():
    text = page
    for old, new in edits:
        if text.count(old) != 1:
            sys.exit(f"{name}: {text.count(old)} x {old[:70]!r}")
        text = text.replace(old, new)
    (OUT / f"{name}.html").write_text(text, encoding="utf-8", newline="\n")
print(len(MUTANTS), "mutants")

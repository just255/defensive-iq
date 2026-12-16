import pathlib
d = pathlib.Path(__file__).resolve().parent
p = d / "forgive-proof.mjs"; t = p.read_text(encoding="utf-8")
def sub(old, new):
    global t
    assert t.count(old) == 1, (old, t.count(old)); t = t.replace(old, new)
sub("import {sweep,radii} from './sweep.mjs';", "import {sweep,radii} from './sweep.mjs';\nimport {rim} from './rim.mjs';")
sub("const CASES=[['hs','A',0,0,0,2,-1.5,0],", "const CASES=[")
sub("console.log('sweep',", "await evaluate('proof.renderer.render=(s,c)=>c.updateMatrixWorld();0');\n    console.log('sweep',")
sub("  for(const c of CASES) {\n", "  for(const l of ['youth','13u','hs','mlb']) for(const k of ['A','B']) {\n    await start([l,k,0,0,0,2,-1.5,0]);\n    console.log('radii',JSON.stringify(await evaluate('('+radii+')(\"'+l+'\",\"'+k+'\")')));\n    await evaluate('proof.renderer.render=(s,c)=>c.updateMatrixWorld();0');\n    console.log('rim',JSON.stringify(await evaluate('('+rim+')()')));\n  }\n  for(const c of CASES) {\n")
p.write_text(t, encoding="utf-8", newline="\n")

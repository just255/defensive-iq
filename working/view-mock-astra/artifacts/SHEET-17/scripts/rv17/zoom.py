import pathlib
p = pathlib.Path(__file__).resolve().parent / "forgive-proof.mjs"
t = p.read_text(encoding="utf-8")
a = t.index("  const R = '?level")
p.write_text(t[:a] + """  await one(t, '?level=hs&seed=forgive', ['hs', 'A', 0, 0, 0, 1, -0.5, 0], 'rv-z');
  await t.evaluate("document.querySelector('[data-cam=\\\\"L\\\\"]').click()");
  for (const d of [52, 49, 47, 40]) {
    await t.evaluate(`(()=>{const o=proof.orbit;proof.camera.position.sub(o.target).setLength(${d}).add(o.target);o.update();return proof.camera.position.toArray()})()`).then(x => console.log(d, JSON.stringify(x)));
    await t.shot('rv-zoom-' + d);
  }
}
""", encoding="utf-8", newline="\n")

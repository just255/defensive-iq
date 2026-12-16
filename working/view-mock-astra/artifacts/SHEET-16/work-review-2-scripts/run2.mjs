import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const S = process.argv[2], src = readFileSync(S + "/index.html", "utf8");
const M = [...JSON.parse(readFileSync(S + "/m1.json", "utf8")), ...JSON.parse(readFileSync(S + "/x.json", "utf8"))];
const run = (c, p) => {
  const r = spawnSync(process.execPath, [S + "/" + c, p], { encoding: "utf8" });
  return { rc: r.status, bad: (r.stdout + r.stderr).split("\n").filter((l) => /^ +FAIL|Error/.test(l)) };
};
const b1 = run("old-check.mjs", S + "/index.html"), b2 = run("physics-check.mjs", S + "/index.html");
console.log("BASE old", b1.rc, b1.bad.length, "new", b2.rc, b2.bad.length);
for (const [id, old, neu] of M) {
  const n = src.split(old).length - 1;
  if (n !== 1) { console.log(id, "OLD COUNT", n); continue; }
  writeFileSync(S + "/m.html", src.replace(old, () => neu));
  const a = run("old-check.mjs", S + "/m.html"), b = run("physics-check.mjs", S + "/m.html");
  const rest = b.bad.filter((l) => !/FAIL O(19|20) /.test(l));
  const same = JSON.stringify(rest) === JSON.stringify(a.bad);
  const nw = b.bad.filter((l) => /FAIL O(19|20) /.test(l)).map((l) => l.trim().slice(5, 8));
  console.log(id, "| old rc", a.rc, a.bad.length, "| new rc", b.rc, b.bad.length, "| new rows", nw.join(",") || "-", "| older rows same:", same);
}

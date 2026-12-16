import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const S = process.argv[2], src = readFileSync(S + "/index.html", "utf8");
const M = JSON.parse(readFileSync(S + "/" + process.argv[3], "utf8"));
const run = (p) => {
  const r = spawnSync("node", [S + "/physics-check.mjs", p], { encoding: "utf8" });
  const out = r.stdout + r.stderr;
  const bad = out.split("\n").filter((l) => /FAIL|Error/.test(l));
  return { rc: r.status, bad };
};
const base = run(S + "/index.html");
console.log("BASE rc", base.rc, "fail lines", base.bad.length);
for (const [id, old, neu] of M) {
  const n = src.split(old).length - 1;
  if (n !== 1) { console.log(id, "OLD COUNT", n); continue; }
  writeFileSync(S + "/m.html", src.replace(old, () => neu));
  const r = run(S + "/m.html");
  console.log(id, r.rc === 0 ? "SURVIVED" : "KILLED", "rc", r.rc, "lines", r.bad.length, "|", r.bad.slice(0, 2).join(" || ").slice(0, 230));
}

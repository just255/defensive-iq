// Turns q5_output.txt (line 2 = JSON rows) into a markdown table fragment: q5_table.md
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const lines = fs.readFileSync(path.join(here, "q5_output.txt"), "utf8").split("\n");
const rows = JSON.parse(lines[1]);
const levels = ["Youth", "13U", "HS", "MLB"];
let md = "| power | candidate | " + levels.map((l) => l).join(" | ") + " |\n|---|---|---|---|---|---|\n";
for (const power of [50, 99]) {
  const names = [...new Set(rows.filter((r) => r.power === power).map((r) => r.cand))];
  for (const n of names) {
    const cells = levels.map((l) => {
      const r = rows.find((x) => x.power === power && x.cand === n && x.level === l);
      return `${Math.round(r.carry)} ft; y ${r.yWall}${r.clearBest ? " CLEARS" : ""}; ${r.hrFb} / ${r.hrBip} / ${r.hrContact}`;
    });
    md += `| ${power} | ${n} | ${cells.join(" | ")} |\n`;
  }
}
const r0 = rows[0];
md += `\nSample per cell: ${r0.contacts} contacts, ${r0.bip} fair balls in play, ${r0.fb} fly balls (candidate 1) of 20000 draws.\n`;
fs.writeFileSync(path.join(here, "q5_table.md"), md);
console.log(md);

import { readFileSync, writeFileSync } from "node:fs";
const path = process.argv[2] + "/shoot.mjs"; let t = readFileSync(path, "utf8");
for (const [a, b] of [
[`  await until(()=>evaluate('location.href==='+JSON.stringify(url)+' && `, `  // The address the page was opened at: the page takes the sliders' scales out of its own.
  await until(()=>evaluate('performance.getEntriesByType("navigation")[0]?.name==='+JSON.stringify(url)+' && `],
[`    res.setHeader('Content-Type','text/html; charset=utf-8');
    const source=readFileSync(PAGE_FILE,'utf8');`, `    if(req.url.split('?')[0]==='/proof/version.json') {
      res.setHeader('Content-Type','application/json');
      res.end(readFileSync('version.json'));
      return;
    }
    res.setHeader('Content-Type','text/html; charset=utf-8');
    const source=readFileSync(PAGE_FILE,'utf8');`]]) { if (t.split(a).length !== 2) throw Error("match: " + a); t = t.replace(a, () => b); }
writeFileSync(path, t);

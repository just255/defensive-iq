// Builds slow.html, the slow mode mock, from the live page: node build-26/make.mjs (run in view-mock-astra).
import fs from "node:fs";
let s = fs.readFileSync("index.html", "utf8");
const read = f => fs.readFileSync(new URL(f, import.meta.url), "utf8");
const edit = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${n} matches: ${a.slice(0, 70)}`); s = s.replace(a, () => b); };
edit("</style>\n<script type=\"importmap\">", read("slow.css") + "</style>\n<script type=\"importmap\">");
edit("  <section aria-label=\"Camera\">", "  <section class=\"deck\" id=\"deck\" aria-label=\"Your at-bat\"></section>\n\n  <section aria-label=\"Camera\">");
edit("    const elapsed=Math.max(0,now-pitch.releaseAt)/pitch.stretch;\n    const clipTime", "    const elapsed=slowMode.clock(pitch,now);\n    const clipTime");
edit("canvas.addEventListener('pointerdown',handlePointer);\n", "");
edit("  renderer.render(scene,camera);\n  drawOverlay();\n}", "  renderer.render(scene,camera);\n  drawOverlay();\n  slowMode.draw();\n}");
edit("\nselectLevel();\nif(query.has('ball'))", "\n" + read("slow.js") + "selectLevel();\nif(query.has('ball'))");
edit("watchVersion();\ndocument.body", "document.body");
edit("open: [...query.keys()].every(key => key === 'v')", "open: false");
edit("onclick = () => showMenu(true);", "onclick = () => { location.href = `index.html?v=${VERSION}`; };");
s = s.replace(/<title>[^<]*<\/title>/, "<title>The Count: Work the Count</title>");
s = s.replace('<span class="version digits" id="version"></span>', '<span class="version digits">Work the Count</span><span id="version" hidden></span>');
edit('</i>Tap</span>', '</i>Your aim</span>');
fs.writeFileSync("slow.html", s);
console.log("slow.html", s.length);

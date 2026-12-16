// The version number and the out-of-date bar: node apply-version.mjs <folder>
import { readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2];
const EDITS = {
"index.html": [
[`  .level { gap: 7px; color: var(--muted); }`,
`  .version { align-self: end; color: var(--muted); font-size: .72rem; }
  .outdated {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 9px;
    padding: 6px 6px 6px 12px;
    border: 1px solid var(--amber);
    border-radius: 10px;
    background: #2b2416;
  }
  .outdated button {
    min-height: 44px;
    padding: 0 18px;
    border: 0;
    border-radius: 8px;
    background: var(--amber);
    color: var(--night);
    font-weight: 750;
    cursor: pointer;
  }
  .level { gap: 7px; color: var(--muted); }`],
[`  <header>
    <div class="brand"><span class="brand-ball" aria-hidden="true"></span><h1>Count</h1></div>`,
`  <div class="outdated digits" id="outdated" role="status" hidden><span id="outdated-text"></span><button id="update">Update</button></div>
  <header>
    <div class="brand"><span class="brand-ball" aria-hidden="true"></span><h1>Count</h1><span class="version digits" id="version"></span></div>`],
[`const $ = id => document.getElementById(id);`,
`// This page's build number, stamped with version.json by \`node version.mjs stamp\` at every publish; and how often an
// open page looks for a newer one.
const VERSION = 0;
const VERSION_CHECK_MS = 120_000;

const $ = id => document.getElementById(id);`],
[`function updateUI() {
  const { phase, pitch, swing, result, balls, strikes, outs, tally } = game;`,
`// The out-of-date bar. \`newest\` is the build number the site serves. The bar first appears between pitches, because it
// moves the field down; once shown it stays.
let newest = VERSION;
function showOutdated(underway) {
  if (newest === VERSION || underway) return;
  $("outdated-text").textContent = \`Version \${newest} is out. You're on \${VERSION}.\`;
  $("outdated").hidden = false;
}
async function checkVersion() {
  if (document.hidden) return;
  try {
    const reply = await fetch(\`version.json?t=\${Date.now()}\`, { cache: "no-store" });
    if (!reply.ok) throw new Error(\`HTTP \${reply.status}\`);
    const { version } = await reply.json();
    if (!Number.isInteger(version)) throw new Error(\`version is \${version}\`);
    newest = version;
    updateUI();
  } catch (error) {
    console.warn(\`The newest version is unknown: \${error.message}\`);
  }
}
function watchVersion() {
  $("version").textContent = \`v\${VERSION}\`;
  // A new address, so a cached copy of this page is not served again; the sliders' settings in it stay.
  $("update").onclick = () => {
    const address = new URL(location.href);
    address.searchParams.set("v", newest);
    location.replace(address);
  };
  // A page opened from a file has no site to ask.
  if (!location.protocol.startsWith("http")) return;
  checkVersion();
  setInterval(checkVersion, VERSION_CHECK_MS);
  document.addEventListener("visibilitychange", checkVersion);
}

function updateUI() {
  const { phase, pitch, swing, result, balls, strikes, outs, tally } = game;`],
[`  ui.park.dataset.phase = phase;
`, `  showOutdated(underway);
  ui.park.dataset.phase = phase;
`],
[`document.body.dataset.loaded='true';
</script>`, `watchVersion();
document.body.dataset.loaded='true';
</script>`],
],
"forgive-proof.mjs": [
[`// slide of a bat 30 ms off at full scale (hit_oval.gd:194).`, `// slide of a bat 30 ms off at Tin's own timing, 50% on the slider (hit_oval.gd:194).`],
[`(2 in right, 1.5 in low, 20 ms late: 20 / 30 of the 30 ms slide at full scale).`, `(2 in right, 1.5 in low, 20 ms late: 20 / 30 of the 30 ms slide at 50%, so twice that at 100%).`],
[`full=COLLISION.slide30*20/30;`, `full=2*COLLISION.slide30*20/30;`],
],
};
for (const [file, edits] of Object.entries(EDITS)) {
	const path = `${dir}/${file}`;
	let text = readFileSync(path, "utf8");
	for (const [from, to] of edits) {
		const n = text.split(from).length - 1;
		if (n !== 1) throw new Error(`${path}: ${n} matches for ${from.slice(0, 80)}`);
		text = text.replace(from, () => to);
	}
	writeFileSync(path, text);
	console.log(path, edits.length);
}

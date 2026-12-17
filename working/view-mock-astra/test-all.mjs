// Runs every test of the Count, and gates publishing on the result.
//   node test-all.mjs <prefix>        the node tests (every *-check.mjs, then coverage.mjs), then the browser specs through build-18/runs.sh (prefix names the logs)
//   node test-all.mjs --from <prefix> the node tests, plus the .rc files of a browser run that already happened under that prefix
//   node test-all.mjs --passed        exit 0 only if build-18/passed.json matches the page and covers every test now
// Only a run with no failure writes build-18/passed.json. Run it from any folder: it works in its own.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// The browser specs: `node shoot.mjs <spec>`, one Chrome at a time. The one list of them.
export const BROWSER_SPECS = ["derby", "leaderboard", "cards", "slow", "strategy", "check", "test", "batter", "hit", "follow", "swing",
  "look", "look-test", "forgive", "oval", "fuzz", "game", "wall"];
const NEEDS_A_CARD = ["gpu-lost-check.mjs"]; // needs a real graphics card and an output folder
// Node tests not named *-check.mjs. coverage.mjs (bb-1646) fails when no check runs one of the page's functions; it
// runs every check again, so it takes 4 to 7 minutes.
const EXTRA_NODE_TESTS = ["coverage.mjs"];
const PAGE = "index.html", RUNS = "build-18/runs.sh", PASSED = "build-18/passed.json";

export const checkFiles = () => readdirSync(".").filter(f => f.endsWith("-check.mjs") && !NEEDS_A_CARD.includes(f)).sort();
const nodeTests = () => [...checkFiles(), ...EXTRA_NODE_TESTS];
export const specName = spec => `shoot.mjs ${spec}`;
export const allTests = () => [...nodeTests(), ...BROWSER_SPECS.map(specName)];
const pageHash = () => createHash("sha256").update(readFileSync(PAGE, "utf8").replace(/\r/g, "")).digest("hex");
const rcFile = (prefix, spec) => `build-18/${prefix}-shoot-${spec}.rc`;

// Runs one node test; returns { name, rc, tail } with the last lines of its output kept for a failure.
function runCheck(name) {
  const r = spawnSync("node", [name], { encoding: "utf8", maxBuffer: 1 << 28 });
  const rc = r.status ?? `signal ${r.signal}`;
  return { name, rc, tail: `${r.stdout}${r.stderr}`.trim().split("\n").slice(-12).join("\n") };
}

// Reads the .rc file of each spec; a missing file, or one not newer than the page, counts as a failure.
function readSpecResults(prefix) {
  const pageTime = statSync(PAGE).mtimeMs;
  return BROWSER_SPECS.map(spec => {
    const file = rcFile(prefix, spec), name = specName(spec);
    if (!existsSync(file)) return { name, rc: "missing", tail: `no ${file}` };
    if (statSync(file).mtimeMs <= pageTime) return { name, rc: "stale", tail: `${file} is not newer than ${PAGE}` };
    return { name, rc: readFileSync(file, "utf8").replace(/\r/g, "").trim(), tail: "" };
  });
}

// Runs the browser specs through runs.sh; returns the runs.sh failure as a result, or nothing.
function runBrowser(prefix) {
  const r = spawnSync("bash", [RUNS, prefix, ...BROWSER_SPECS.map(specName)], { stdio: "inherit" });
  return r.status === 0 ? [] : [{ name: RUNS, rc: r.status ?? "none", tail: "runs.sh stopped early" }];
}

const passes = r => String(r.rc) === "0";

function writePassed(hash, results) {
  const version = JSON.parse(readFileSync("version.json", "utf8")).version;
  const record = { version, sha256: hash, tests: results.map(r => r.name), finished: new Date().toISOString() };
  writeFileSync(PASSED, `${JSON.stringify(record, null, 2)}\n`);
  console.log(`wrote ${PASSED} (version ${version}, ${record.tests.length} tests)`);
}

// Runs the node tests and gets the browser results, prints one line per test, and returns the exit code.
function runAll(prefix, fromLogs) {
  const hash = pageHash();
  const results = nodeTests().map(runCheck);
  results.forEach(r => console.log(`${passes(r) ? "PASS" : "FAIL"} ${r.name} rc ${r.rc}`));
  const runFailures = fromLogs ? [] : runBrowser(prefix);
  const specs = readSpecResults(prefix);
  specs.forEach(r => console.log(`${passes(r) ? "PASS" : "FAIL"} ${r.name} rc ${r.rc}`));
  results.push(...specs, ...runFailures);
  const failures = results.filter(r => !passes(r));
  failures.forEach(r => console.log(`FAILED ${r.name} rc ${r.rc}\n${r.tail}`));
  if (failures.length) return 1;
  if (pageHash() !== hash) { console.log(`${PAGE} changed during the run, so ${PASSED} was not written.`); return 1; }
  writePassed(hash, results);
  return 0;
}

// Says what is missing from passed.json, or "" when it matches the page and covers every test.
export function whatIsMissing() {
  if (!existsSync(PASSED)) return `${PASSED} does not exist: run node test-all.mjs <prefix>.`;
  const record = JSON.parse(readFileSync(PASSED, "utf8"));
  if (record.sha256 !== pageHash()) return `${PAGE} changed since the tests passed (version ${record.version}): run them again.`;
  const absent = allTests().filter(t => !record.tests.includes(t));
  return absent.length ? `${PASSED} does not cover ${absent.join(", ")}: run them again.` : "";
}

function main(args) {
  const [first, second] = args;
  if (first === "--passed") {
    const missing = whatIsMissing();
    console.log(missing || `${PASSED} matches ${PAGE} and covers all ${allTests().length} tests.`);
    return missing ? 1 : 0;
  }
  const fromLogs = first === "--from", prefix = fromLogs ? second : first;
  if (!prefix || !/^[A-Za-z0-9_]+$/.test(prefix)) {
    console.log("usage: node test-all.mjs <prefix> | --from <prefix> | --passed");
    return 1;
  }
  return runAll(prefix, fromLogs);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.chdir(dirname(fileURLToPath(import.meta.url)));
  process.exitCode = main(process.argv.slice(2));
}

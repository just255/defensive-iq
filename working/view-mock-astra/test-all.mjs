// Runs the tests of the Count, and gates publishing on the result. The node tests all run every time; a browser spec runs when
// a file that reaches it changed since the pass it was last run in, and otherwise keeps that pass (test-record.mjs).
//   node test-all.mjs <prefix>        the node tests (every *-check.mjs once, side by side, and coverage.mjs judging those same runs), then the
//                                     browser specs the changes call for, one at a time, through build-18/runs.sh (prefix names the logs)
//   node test-all.mjs --all <prefix>  the same, with every browser spec
//   node test-all.mjs --from <prefix> the node tests, plus the .rc files of a browser run that already happened under that prefix, of
//                                     the specs the changes call for
//   node test-all.mjs --passed        exit 0 only if build-18/passed.json matches the page and covers every test now, no watched file has
//                                     changed since the passes it relies on, and the page is still what its source files build
//   node test-all.mjs --counts        one line from build-18/passed.json: what ran in its run, and what it carried from which version
// Only a run with no failure writes build-18/passed.json. Run it from any folder: it works in its own.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PAGE } from "./build-page.mjs";
import { runCovered } from "./coverage.mjs";
import { checkFiles, passes, runCheck } from "./run-checks.mjs";
import { BROWSER_SPECS } from "./spec-table.mjs";
import { changesBetween, hashOf, PASSED, readRecord, reasons, recordOf, specsCalled, summary, watchedFiles, writeRecord } from "./test-record.mjs";

const COVERAGE = "coverage.mjs";         // fails when no check runs one of the page's functions (bb-1646)
const RUNS = "build-18/runs.sh";
const PAGE_CHECK = "page-check.mjs";   // the page is what its source files build

export const specName = spec => `shoot.mjs ${spec}`;
const rcFile = (prefix, spec) => `build-18/${prefix}-shoot-${spec}.rc`;

// Runs every check once, under coverage; returns their results, then the coverage verdict made from those runs.
async function runNodeTests() {
  const { results, lines, rc } = await runCovered(checkFiles());
  return [...results, { name: COVERAGE, rc, tail: lines.join("\n") }];
}

// Reads the .rc file of each spec of `called`. A missing file counts as a failure, and so does one not newer than the page and
// the changed files that call for the spec: it is the result of something else.
function readSpecResults(prefix, called) {
  return called.map(({ spec, because }) => {
    const file = rcFile(prefix, spec), name = specName(spec);
    if (!existsSync(file)) return { name, rc: "missing", tail: `no ${file}` };
    const time = statSync(file).mtimeMs, newer = [PAGE, ...because.keys()].find(path => existsSync(path) && statSync(path).mtimeMs >= time);
    if (newer) return { name, rc: "stale", tail: `${file} is not newer than ${newer}` };
    return { name, rc: readFileSync(file, "utf8").replace(/\r/g, "").trim(), tail: "" };
  });
}

// Runs the browser specs through runs.sh; returns the runs.sh failure as a result, or nothing.
function runBrowser(prefix, specs) {
  if (!specs.length) return [];
  const r = spawnSync("bash", [RUNS, prefix, ...specs.map(specName)], { stdio: "inherit" });
  return r.status === 0 ? [] : [{ name: RUNS, rc: r.status ?? "none", tail: "runs.sh stopped early" }];
}

// Prints what changed since the specs' passes (`due`: what specsCalled gives) and which specs will run.
export function printPlan(due, called) {
  console.log(due.length ? `Changed since the last passes, and the browser specs that calls for:\n  ${reasons(due).join("\n  ")}`
    : "No browser spec is called for: nothing they test changed since they last passed.");
  const names = called.map(({ spec }) => spec).join(", "), asked = called.length > due.length ? " (--all)" : "";
  console.log(`Browser specs to run: ${called.length} of ${BROWSER_SPECS.length}${asked}${names && `: ${names}`}`);
}

// Runs the node tests and gets the browser results, prints one line per test, and returns the exit code.
async function runAll(prefix, { fromLogs, all }) {
  const hash = hashOf(PAGE), files = watchedFiles(), previous = readRecord();
  const due = specsCalled(previous, files);
  const called = all ? BROWSER_SPECS.map(spec => due.find(d => d.spec === spec) ?? { spec, because: new Map() }) : due;
  printPlan(due, called);
  const results = await runNodeTests(), checks = results.map(({ name }) => name);
  results.forEach(r => console.log(`${passes(r) ? "PASS" : "FAIL"} ${r.name} rc ${r.rc}`));
  const ran = called.map(({ spec }) => spec);
  const runFailures = fromLogs ? [] : runBrowser(prefix, ran);
  const specs = readSpecResults(prefix, called);
  specs.forEach(r => console.log(`${passes(r) ? "PASS" : "FAIL"} ${r.name} rc ${r.rc}`));
  results.push(...specs, ...runFailures);
  const failures = results.filter(r => !passes(r));
  failures.forEach(r => console.log(`FAILED ${r.name} rc ${r.rc}\n${r.tail}`));
  if (failures.length) return 1;
  const moved = [...(hashOf(PAGE) === hash ? [] : [PAGE]), ...changesBetween(files, watchedFiles()).keys()];
  if (moved.length) { console.log(`${moved.join(", ")} changed during the run, so ${PASSED} was not written.`); return 1; }
  const version = JSON.parse(readFileSync("version.json", "utf8")).version;
  const record = recordOf({ version, sha256: hash, finished: new Date().toISOString(), checks, ran, files }, previous);
  writeRecord(record);
  console.log(`wrote ${PASSED} (version ${version}): ${summary(record)}`);
  return 0;
}

// Says what is missing from passed.json, or "" when it matches the page, covers every test and nothing it relies on changed.
function whatIsMissing(record) {
  if (!record) return `${PASSED} does not exist: run node test-all.mjs <prefix>.`;
  if (record.sha256 !== hashOf(PAGE)) return `${PAGE} changed since the tests passed (version ${record.version}): run them again.`;
  const absent = [...checkFiles(), COVERAGE].filter(name => !record.checks.includes(name));
  if (absent.length) return `${PASSED} does not cover ${absent.join(", ")}: run them again.`;
  const due = specsCalled(record, watchedFiles());
  return due.length ? `Browser specs have to run again (node test-all.mjs <prefix>):\n  ${reasons(due).join("\n  ")}` : "";
}

// Says how the page differs from what its source files build now, or "": a file changed after the tests passed leaves the
// page, and so passed.json, as they were.
async function howPageDiffers() {
  const result = await runCheck(PAGE_CHECK);
  return passes(result) ? "" : `${PAGE_CHECK} fails:\n${result.tail}`;
}

async function main(args) {
  const [first, second] = args;
  if (first === "--passed") {
    const record = readRecord(), missing = whatIsMissing(record) || await howPageDiffers();
    console.log(missing || `${PASSED} matches ${PAGE} and covers every test: ${summary(record)}.`);
    return missing ? 1 : 0;
  }
  if (first === "--counts") {
    console.log(summary(readRecord()));
    return 0;
  }
  const fromLogs = first === "--from", all = first === "--all", prefix = fromLogs || all ? second : first;
  if (!prefix || !/^[A-Za-z0-9_]+$/.test(prefix)) {
    console.log("usage: node test-all.mjs <prefix> | --all <prefix> | --from <prefix> | --passed | --counts");
    return 1;
  }
  return runAll(prefix, { fromLogs, all });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.chdir(dirname(fileURLToPath(import.meta.url)));
  process.exitCode = await main(process.argv.slice(2));
}

// Shows the publish gate failing on broken copies and passing on good ones: node build-54/proof.mjs
// First page-check.mjs, each case a fresh copy of the page and its files in the temp folder; then test-all.mjs and coverage.mjs,
// each case a small page with checks of its own, and which browser specs a change calls for. Exit 0 when every case ends as it should.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { MARKUP, PAGE, pagePieces } from "../build-page.mjs";
import { ALLOWED, BLOCKS } from "../coverage.mjs";
import { BUILT, filesIn } from "../player/sources-hash.mjs";
import { readText } from "../read-text.mjs";
import { BROWSER_SPECS, specsOf, TABLE_PATHS } from "../spec-table.mjs";
import { specName } from "../test-all.mjs";

const J = join(import.meta.dirname, "..");
const read = (folder, file) => readText(join(folder, file));
// All that page-check.mjs reads: the page and its parts, and the player's module with its sources.
const PLAYER = [BUILT, ...filesIn(join(J, "player/src")).map(({ file }) => `src/${file}`)].map((file) => `player/${file}`);
const FILES = [...new Set([PAGE, "version.json", ...pagePieces(J).map(({ file }) => file), ...PLAYER])];
const STAFF = '<script id="staff">', STAFF_LINE = read(J, MARKUP).split("\n").indexOf(STAFF) + 1;
const MAIN = "page/main/scoring.js", LINE = "function inningOver() {", TAIL = read(J, MAIN).trimEnd();
const write = (folder, file, text) => writeFileSync(join(folder, file), text);
// Replaces the one `from` in a copy's file.
function swap(folder, file, from, to) {
	const text = read(folder, file);
	if (text.split(from).length !== 2) throw new Error(`${file} does not hold ${from} once`);
	write(folder, file, text.replace(from, () => to));
}
const toCRLF = (folder) => FILES.forEach((file) => write(folder, file, read(folder, file).replaceAll("\n", "\r\n")));
const runIn = (folder, script, ...args) => spawnSync(process.execPath, [join(folder, script), ...args], { cwd: folder, encoding: "utf8" });
const run = (script, ...args) => runIn(J, script, ...args);
const pageSha = (folder) => createHash("sha256").update(read(folder, PAGE)).digest("hex");
const sha = pageSha(J);

// A copy with `to` in place of `from` in the markup file, then built.
const built = (from, to) => (folder) => {
	swap(folder, MARKUP, from, to);
	run("build-page.mjs", folder);
};

// Name, what is done to the copy, and the words page-check.mjs must fail with, or null when it must pass.
const CASES = [
	["an untouched copy", () => {}, null],
	["a copy with CRLF line ends", toCRLF, null],
	["a line added to the main script in index.html only", (f) => swap(f, PAGE, LINE, `let extra = 1;\n${LINE}`), `${MAIN} line 12 builds`],
	["a new <script> block in index.html only", (f) => swap(f, PAGE, STAFF, `<script id="extra">\nlet extra = 1;\n</script>\n${STAFF}`), `${MARKUP} line ${STAFF_LINE} builds ${JSON.stringify(STAFF)}`],
	["code after the last line of a part, in index.html only", (f) => swap(f, PAGE, `${TAIL}\n`, `${TAIL} let extra = 1;\n`), `${MAIN} line 42 builds "}"`],
	["code after the page's end, in index.html only", (f) => write(f, PAGE, `${read(f, PAGE)}<script>let extra = 1;</script>\n`), `${MARKUP} line ${read(J, MARKUP).split("\n").length} builds ""`],
	["a source changed without a build", (f) => swap(f, MAIN, LINE, `let extra = 1;\n${LINE}`), `${MAIN} line 12 builds`],
	["a part file missing", (f) => rmSync(join(f, MAIN)), `names ${MAIN}, which does not exist`],
	["code in the markup file, built", built("</main>", "</main>\n<script>let extra = 1;</script>"), "holds \"let extra = 1;\""],
	["styles in the markup file, built", built("</style>", ".extra { top: 0; }\n</style>"), "holds \".extra { top: 0; }\""],
	["a script file loaded by the markup, built", built("</main>", '</main>\n<script src="extra.js"></script>'), "loads a file"],
	...['<main onclick="extra()">', '<main title="a > b" onclick="extra()">', '<main title="a"onclick="extra()">', '<main/onclick="extra()">', '<main style="top: 0">',
		'<main><iframe srcdoc="&lt;script&gt;let extra = 1&lt;/script&gt;"></iframe>'].map((tag) => [`code in an attribute, built: ${tag}`, built("<main>", tag), "code in an attribute"]),
	...['<link rel="stylesheet" href="extra.css">', '<link rel="modulepreload" href="extra.js">', '<iframe src="extra.html"></iframe>',
		'<link rel="icon stylesheet" href="extra.css">', '<link data-rel="icon" rel="stylesheet" href="extra.css">', '<svg><script href="extra.js"></script></svg>']
		.map((tag) => [`a loose file, built: ${tag}`, built("<main>", `<main>${tag}`), "loads a file"]),
	["a second import map, built", built("<main>", '<main><script type="importmap">{"imports":{"extra":"./extra.js"}}</script>'), "is a second import map"],
	["a word that only looks like code, built", built("<main>", '<main title="set on = 1">'), null],
	["a part outside the folder", (f) => swap(f, MARKUP, MAIN, "../outside.js"), "a part is a .js, .css or .b64 file in this folder"],
	["a part that closes its script", (f) => swap(f, MAIN, LINE, `</script>\n${LINE}`), `${MAIN} would close the page's`],
	["a file in page/ that no marker names", (f) => write(f, "page/main/extra.js", "let extra = 1;\n"), "names page/main/extra.js"],
];
let wrong = 0;
const say = (ok, name, detail) => { wrong += ok ? 0 : 1; console.log(`${ok ? "as it should" : "WRONG"}: ${name}\n    ${detail}`); };
// A fresh folder with a copy of `files`, handed to `use`, then removed.
function withFolder(files, use) {
	const folder = mkdtempSync(join(tmpdir(), "count-page-"));
	try {
		for (const file of files) cpSync(join(J, file), join(folder, file));
		use(folder);
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}
}
const withCopy = (use) => withFolder(FILES, use);
for (const [name, spoil, words] of CASES) withCopy((folder) => {
	spoil(folder);
	const { status, stdout, stderr } = run("page-check.mjs", folder);
	const failed = stdout.split("\n").filter((line) => line.startsWith("[FAIL]")).join("\n    ");
	say(words === null ? status === 0 : status === 1 && failed.includes(words), name, failed || `rc ${status}, no [FAIL] ${stderr}`);
});
// The build and the stamp, on CRLF copies whose page is out of date.
withCopy((folder) => {
	toCRLF(folder);
	write(folder, PAGE, "old\r\n");
	const { stdout } = run("build-page.mjs", folder);
	say(pageSha(folder) === sha, "a build from CRLF files", `${stdout.trim()}, sha256 ${pageSha(folder)}`);
});
withCopy((folder) => {
	toCRLF(folder);
	const stamped = Number(run("version.mjs", "stamp", folder).stdout.match(/^stamped (\d+)/m)?.[1]);
	const checks = [run("version.mjs", "check", folder), run("page-check.mjs", folder)];
	const holds = ["page/main/version.js", PAGE].every((file) => read(folder, file).includes(`const VERSION = ${stamped};`));
	say(stamped > 0 && holds && checks.every(({ status }) => status === 0), "a stamp", `stamped ${stamped}; ${checks[0].stdout.trim()}`);
});
// The node checks' loader reads a block from a CRLF page.
withCopy((folder) => {
	toCRLF(folder);
	const { status, stderr } = run("derby-check.mjs", join(folder, PAGE));
	say(status === 0, "derby-check.mjs on a CRLF page", `rc ${status} ${stderr.split("\n")[0]}`);
});

// The gate itself. A page whose blocks each hold a function that is run, and the never-run ones ALLOWED names; `more` goes in the
// first block. Three checks: a-check.mjs ends only after b-check.mjs has, so it fails unless the two run at the same time;
// b-check.mjs loads every block, then does `last`; gpu-lost-check.mjs must never run. Each adds its letter to runs.txt.
const GATE = ["test-all.mjs", "test-record.mjs", "spec-table.mjs", "coverage.mjs", "run-checks.mjs", "build-page.mjs", "read-text.mjs", "tl-blocks.mjs", "version.json"];
const RUN_LOG = "runs.txt", RECORD = "build-18/passed.json";
const allowedIn = (id) => Object.keys(ALLOWED).filter((key) => key.startsWith(`${id}:`)).map((key) => key.slice(id.length + 1));
const gatePage = (more) => BLOCKS.map((id, i) => [`<script id="${id}">`, "function used() {}", "used();",
	...allowedIn(id).map((name) => `function ${name}() {}`), i ? "" : more, "</script>\n"].join("\n")).join("");
// Every test the record `text` has a pass of.
const passedTests = (text) => (({ checks, specs }) => [...checks, ...Object.keys(specs).map(specName)].join())(JSON.parse(text));
const note = (letter) => `import { appendFileSync, readFileSync } from "node:fs";\nappendFileSync("${RUN_LOG}", "${letter}");\n`;
const A = `${note("a")}const end = Date.now() + 20000;
while (!readFileSync("${RUN_LOG}", "utf8").includes("B")) if (Date.now() > end) throw new Error("b-check.mjs did not run beside this one");\n`;
const B = `import { loadTL } from "./tl-blocks.mjs";\n${note("b")}loadTL(${JSON.stringify(BLOCKS)});\nappendFileSync("${RUN_LOG}", "B");\n`;
const datedAhead = (folder, file, seconds) => utimesSync(join(folder, file), ...Array(2).fill(new Date(Date.now() + 1000 * seconds)));
// The .rc files of a browser run `prefix`: 0 for each spec but those of `failing`. Dated a second on, as files written in one go
// can share a time, and a result has to be newer than what it tested.
const browserRun = (folder, prefix, failing = []) => {
	for (const spec of BROWSER_SPECS) {
		const file = `build-18/${prefix}-shoot-${spec}.rc`;
		write(folder, file, failing.includes(spec) ? "1\n" : "0\n");
		datedAhead(folder, file, 1);
	}
};
function withGate({ more = "", last = "" }, use) {
	withFolder(GATE, (folder) => {
		write(folder, PAGE, gatePage(more));
		write(folder, "a-check.mjs", A);
		write(folder, "b-check.mjs", B + last);
		write(folder, "gpu-lost-check.mjs", note("g"));
		mkdirSync(join(folder, "build-18"));
		browserRun(folder, "p");
		use(folder);
	});
}
withGate({}, (folder) => {
	const { status, stdout, stderr } = runIn(folder, "test-all.mjs", "--from", "p");
	const names = ["a-check.mjs", "b-check.mjs", "coverage.mjs", ...BROWSER_SPECS.map(specName)].join();
	const printed = [...stdout.matchAll(/^PASS (.+) rc 0$/gm)].map(([, name]) => name).join();
	const runs = read(folder, RUN_LOG), record = existsSync(join(folder, RECORD)) ? passedTests(read(folder, RECORD)) : "none";
	say(status === 0 && printed === names && record === names && [...runs].sort().join("") === "Bab", "the gate, each check run once and side by side",
		`rc ${status}, runs ${runs}, ${RECORD}: ${record} ${stderr}`);
});
// Name, the page and checks, and the words test-all.mjs must fail with; it must leave no passed.json.
const ALLOWED_CALLS = allowedIn(BLOCKS[0]).map((name) => `${name}();`).join(" ");
for (const [name, spoil, words] of [
	["the gate, a check that fails", { last: 'console.log("the reason");\nprocess.exitCode = 3;\n' }, "FAILED b-check.mjs rc 3\nthe reason"],
	["the gate, a new function no check runs", { more: "function extra() {}" }, "NEW, not in ALLOWED: extra"],
	["the gate, an ALLOWED function that is run", { more: ALLOWED_CALLS }, "ALLOWED entries that are run"],
]) withGate(spoil, (folder) => {
	const { status, stdout, stderr } = runIn(folder, "test-all.mjs", "--from", "p");
	const recorded = existsSync(join(folder, RECORD));
	say(status === 1 && stdout.includes(words) && !recorded, name, `rc ${status}, passed.json ${recorded ? "written" : "not written"}, ${stdout.split("\n").filter((line) => words.includes(line) || line.includes(words)).filter(Boolean).join(" / ")} ${stderr}`);
});
// coverage.mjs by itself: every check, or the named ones, which never fail on the list.
for (const [name, spoil, checks, rc] of [
	["coverage.mjs alone, a new function no check runs", { more: "function extra() {}" }, [], 1],
	["coverage.mjs with a check named, the same function", { more: "function extra() {}" }, ["b-check.mjs"], 0],
	["coverage.mjs with a check named, which fails", { last: "process.exitCode = 3;\n" }, ["b-check.mjs"], 1],
]) withGate(spoil, (folder) => {
	const { status, stdout, stderr } = runIn(folder, "coverage.mjs", ...checks);
	say(status === rc && /functions run/.test(stdout), name, `rc ${status}, ${stdout.trim().split("\n").slice(0, 2).join(" / ")} ${stderr}`);
});
// Test only what changed. A small folder with the files of SOURCES and a first run that passes; `change` edits it, then the gate
// runs again on the .rc files of the second run. The specs each case names are typed here, not read from the table.
const DERBY = "page/derby/derby.js", STAMPED = "page/main/version.js", LOOSE = "page/main/no-row-yet.js";
const SOURCES = [MARKUP, DERBY, "page/main/trees.js", "page/main/menu.js", "game-spec.mjs", "shoot.mjs", "cards/a.jpg"];
const versionLine = (n) => `// The stamp.\nconst VERSION = ${n};\nconst EVERY_MS = 1;\n`;
const put = (folder, file, text) => { mkdirSync(dirname(join(folder, file)), { recursive: true }); write(folder, file, text); };
const gate = (folder, ...args) => runIn(folder, "test-all.mjs", ...args).stdout;
const recordIn = (folder) => read(folder, RECORD);
// Which specs the run printed it would run, and which it printed a result for: the two have to agree.
function called(stdout) {
	const planned = stdout.match(/^Browser specs to run: \d+ of \d+[^:\n]*(?:: (.*))?$/m)?.[1] ?? "";
	const results = [...stdout.matchAll(/^(?:PASS|FAIL) shoot\.mjs (\S+) rc/gm)].map(([, spec]) => spec).join(", ");
	return planned === results ? planned : `planned ${planned} but ran ${results}`;
}
function withPassed(use) {
	withGate({}, (folder) => {
		for (const file of SOURCES) put(folder, file, "one\n");
		put(folder, STAMPED, versionLine(54));
		write(folder, "page-check.mjs", "");
		write(folder, "version.json", '{"version":54}\n');
		browserRun(folder, "p");
		const first = gate(folder, "--from", "p");
		if (called(first) !== BROWSER_SPECS.join(", ") || !existsSync(join(folder, RECORD))) return say(false, "the first run of a folder runs all", first);
		write(folder, "version.json", '{"version":55}\n');
		use(folder);
	});
}
const ALL = BROWSER_SPECS.join(", "), N = BROWSER_SPECS.length;
// Name, the change, the specs it calls for, and words the run must print.
for (const [name, change, specs, words] of [
	["a derby file changed", (f) => write(f, DERBY, "two\n"), "derby, game", `${DERBY} changed: derby, game`],
	["nothing changed", () => {}, "", `0 of ${N} browser specs ran and passed; ${N} carried, last passed at v54: derby`],
	["line ends changed only", (f) => write(f, DERBY, "one\r\n"), "", `${N} carried`],
	["a file with no row", (f) => write(f, LOOSE, "two\n"), ALL, `${LOOSE} new, and it has no row in spec-table.mjs: every spec`],
	["a new file", (f) => put(f, "leaderboard/rounds.js", "two\n"), "leaderboard", "leaderboard/rounds.js new: leaderboard"],
	["a removed file", (f) => rmSync(join(f, "page/main/trees.js")), "look", "page/main/trees.js removed: look"],
	["a spec's own file changed", (f) => write(f, "game-spec.mjs", "two\n"), "game", "game-spec.mjs changed: game"],
	["shoot.mjs changed", (f) => write(f, "shoot.mjs", "two\n"), ALL, "shoot.mjs changed: derby"],
	["the version stamp alone", (f) => write(f, STAMPED, versionLine(55)), "", `${N} carried`],
	["more than the stamp in its file", (f) => write(f, STAMPED, versionLine(55).replace("= 1;", "= 2;")), "check", `${STAMPED} changed: check`],
	["notes, a picture and a build folder", (f) => ["page/README.md", "a.png", "build-60/a.js", "NOTES.md"].forEach((file) => put(f, file, "two\n")), "", `${N} carried`],
]) withPassed((folder) => {
	change(folder);
	browserRun(folder, "q");
	const before = recordIn(folder), stdout = gate(folder, "--from", "q"), seen = called(stdout), after = JSON.parse(recordIn(folder));
	const version = (spec) => after.passes[after.specs[spec]].version;
	const carried = BROWSER_SPECS.every((spec) => version(spec) === (specs.split(", ").includes(spec) ? 55 : 54));
	const counts = gate(folder, "--counts").trim(), count = specs ? specs.split(", ").length : 0;
	const counted = counts.includes(` ${count} of ${N} browser specs ran`) && counts.includes(`; ${N - count} carried`) && stdout.includes(counts);
	say(seen === specs && stdout.includes(words) && before !== recordIn(folder) && carried && counted, `what changed: ${name}`, `ran: ${seen || "none"}; ${counts}`);
});
withPassed((folder) => {
	write(folder, DERBY, "two\n");
	browserRun(folder, "q", ["game"]);
	const before = recordIn(folder), failed = runIn(folder, "test-all.mjs", "--from", "q"), kept = recordIn(folder) === before;
	browserRun(folder, "r");
	const again = called(gate(folder, "--from", "r"));
	say(failed.status === 1 && failed.stdout.includes("FAILED shoot.mjs game rc 1") && kept && again === "derby, game", "a failing spec writes no record, and is asked for again",
		`rc ${failed.status}, record ${kept ? "as it was" : "WRITTEN"}, next run: ${again}`);
});
withPassed((folder) => {
	browserRun(folder, "q");
	write(folder, DERBY, "two\n");
	datedAhead(folder, DERBY, 60);
	const { status, stdout } = runIn(folder, "test-all.mjs", "--from", "q");
	say(status === 1 && stdout.includes(`q-shoot-derby.rc is not newer than ${DERBY}`), "a browser run older than the change is not its result", `rc ${status}`);
});
// Two more versions, each with its own change: what is carried keeps the version it last passed at.
withPassed((folder) => {
	for (const [version, file, prefix] of [[55, DERBY, "q"], [56, "page/main/trees.js", "r"]]) {
		write(folder, "version.json", `{"version":${version}}\n`);
		write(folder, file, "two\n");
		browserRun(folder, prefix);
		gate(folder, "--from", prefix);
	}
	const counts = gate(folder, "--counts"), versions = Object.values(JSON.parse(recordIn(folder)).passes).map(({ version }) => version).join();
	say(counts.includes(`1 of ${N} browser specs ran and passed (look); ${N - 1} carried, last passed at v55: derby, game; v54: leaderboard, cards,`) && versions === "54,55,56",
		"specs carried from two versions", counts.trim());
});
// The specs run one after another through runs.sh: a stand-in that only writes each .rc file, and its argument list.
for (const [name, args, specs] of [["--all runs every spec", ["--all", "q"], ALL], ["a plain run runs only what the change calls for", ["q"], "derby, game"]]) withPassed((folder) => {
	write(folder, DERBY, "two\n");
	write(folder, "build-18/runs.sh", 'p=$1; shift\nfor a in "$@"; do echo "${a#shoot.mjs }" >> build-18/asked.txt; echo 0 > "build-18/$p-shoot-${a#shoot.mjs }.rc"; done\n');
	const { status, stdout } = runIn(folder, "test-all.mjs", ...args), asked = read(folder, "build-18/asked.txt").trim().split("\n").join(", ");
	say(status === 0 && asked === specs && called(stdout) === specs, name, `rc ${status}, runs.sh was asked for ${asked}`);
});
withPassed((folder) => {
	write(folder, DERBY, "two\n");
	write(folder, "build-18/runs.sh", `p=$1; shift\nfor a in "$@"; do echo 0 > "build-18/$p-shoot-\${a#shoot.mjs }.rc"; done\necho two > page/main/trees.js\n`);
	const before = recordIn(folder), { status, stdout } = runIn(folder, "test-all.mjs", "q");
	say(status === 1 && stdout.includes("page/main/trees.js changed during the run") && recordIn(folder) === before, "a file changed during the run", `rc ${status}`);
});
// Publishing: the same folder, untouched and then with a source changed after the pass (page-check.mjs stands in as a check that passes).
for (const [name, change, rc, words] of [
	["--passed on an untouched folder", () => {}, 0, "matches index.html and covers every test"],
	["--passed after a source changed", (f) => write(f, DERBY, "two\n"), 1, `${DERBY} changed: derby, game`],
	["--passed after a test file changed", (f) => write(f, "game-spec.mjs", "two\n"), 1, "game-spec.mjs changed: game"],
	["--passed after the page changed", (f) => write(f, PAGE, `${read(f, PAGE)}\n`), 1, `${PAGE} changed since the tests passed`],
	["--passed with a new node check", (f) => write(f, "c-check.mjs", ""), 1, "does not cover c-check.mjs"],
]) withPassed((folder) => {
	change(folder);
	const { status, stdout } = runIn(folder, "test-all.mjs", "--passed");
	say(status === rc && stdout.includes(words), name, `rc ${status}, ${stdout.trim().split("\n").slice(0, 2).join(" / ")}`);
});
// The table on the real tree: every row names a file or a folder that exists, and every spec has a row that calls for it.
const gone = TABLE_PATHS.filter((path) => !existsSync(join(J, path))), narrow = TABLE_PATHS.filter((path) => specsOf(path).length < BROWSER_SPECS.length);
const unused = BROWSER_SPECS.filter((spec) => !narrow.some((path) => specsOf(path).includes(spec)));
say(!gone.length && !unused.length, "the table names real files, and every spec", `${TABLE_PATHS.length} rows; no such file: ${gone.join(", ") || "none"}; no file calls for: ${unused.join(", ") || "none"}`);
console.log(`${PAGE} sha256 ${sha}`);
process.exitCode = wrong ? 1 : 0;

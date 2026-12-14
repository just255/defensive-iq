# SHEET-10 CPU cap rule (orchestrator P1, 2026-12-14 ~19:58Z; ruling (b) ~20:03Z; binds every builder and runner)

The owner's PC (suspected Raptor Lake instability) resets under all-core load: it crashed at 19:05Z while a full
contact probe and the Tin League suites ran. An uncapped headless Chrome run (`--use-angle=swiftshader`) had its GPU
process at 11-15 of 28 logical cores. Running uncapped is OUT.

Rule: every `node` command that starts headless Chrome in J (`contact-probe.mjs`, every `node shoot.mjs <spec>`) is
launched through `build-10/run-capped.ps1`. It starts node at affinity 0xF (logical cores 0-3) and BelowNormal, and a
watcher re-applies both once a second to node's tree and every chrome.exe naming the run's `.headless-*` profile,
until node exits (Chrome's GPU process resets itself to all cores at AboveNormal; the watcher catches it).
Never launch such a command straight from Bash. `node physics-check.mjs` (no Chrome) needs no cap.

    cd E:/dev/defensive-iq/working/view-mock-astra
    rm -f build-10/<x>.rc
    powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log build-10/<x>.txt -Err build-10/<x>.err -Rc build-10/<x>.rc -NodeArgs "shoot.mjs physics" > build-10/<x>.watch.txt 2>&1

Run that with `run_in_background` and wait on the `-Rc` file (until-loop, at most 170 s per wait call). Delete the rc
file BEFORE launch (a stale one reads as the new result). node's stdout goes to `-Log`, stderr to `-Err`: read both.
The `.watch.txt` starts `capped pid <n> affinity 15 priority BelowNormal` and ends `watcher done: <n> recaps; node exit
<rc>`: check both lines. Optional proof while it runs:
`powershell -NoProfile -ExecutionPolicy Bypass -File build-10/lead-cpu-sample.ps1 -RootPid <n>` (30 s, prints CAP PASS
or CAP FAIL). A CAP FAIL, or a run that stops writing for 5 minutes: kill node by its PID (`taskkill //PID <n> //T //F`)
and STOP.

Proof that the cap holds and changes no outcome (lead, 20:04-20:07Z): `artifacts/SHEET-10/lead-cap-check.txt`
(tree 3.46-3.80 cores in 6 x 5 s windows, all 0xF; capped smoke probe and sweep: 0 outcome differences in 150 taps).

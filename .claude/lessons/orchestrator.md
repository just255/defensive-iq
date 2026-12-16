# Orchestrator lessons - the Count (read before writing a sheet)

- **Name a pitch by its coordinates and print where it crosses.** Negative y is HIGH (`working/view-mock-astra/NOTES-tests.md:8`), and SHEET-18 rev 1 still had high and low swapped in its table and in row S1, so its worst
  case (Youth low inside, (-0.9, 0.9)) was named "high inside" (sheet review 1, finding 1; `artifacts/SHEET-18/scripts/rv18_1/y.txt`).
- **Take label and tolerance numbers from a fine scan.** A height read first hit to last hit on a grid is up to two steps short: SHEET-18's 0.25 in grid gave 2.5 in where a 0.02 in scan gives 2.74, so its +-0.1 row would have
  failed correct code (finding 2; `rv18_1/h.txt`).
- **Before a row reuses a helper from another spec file, check that it is exported, what it returns on BOTH sides, and that its file is in the Fence.** `outlineGap` returns 0 for every inside point, and `forgive-proof.mjs`'s
  canvas recorder was a local function (finding 3).
- **Give every check in the after list a run in the before list** (finding 5), and say how a changed picture goes back without git (finding 6).

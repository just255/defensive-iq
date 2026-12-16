STOPPED

The page changes are built. Three older T6 assertions still fail because they expect the outcomes of off-center swings under the old lean. SHEET-19 limits `stats-check.mjs` edits to S1’s fixtures, so the T6 assertions remain pending.

**Changes by file**

- `index.html` uses the signed bat lean for contact, the review bat and oval, and the spin axis. It adds the out wording and applies scaled hand height and gravity to sampled throws.
- `physics-check.mjs` checks the two angles independently and rebuilds bat-relative aims from the sheet’s lean.
- `play-check.mjs` uses the supplied page path for both reads and checks throw height, carry, baseline play results, and out wording.
- `forgive-proof.mjs` checks the painted bat outline against the typed lean. `shoot.mjs` checks the painted oval and label, the result at 390 CSS px, and the midpoint throw shot.
- `stats-check.mjs` updates the three S1 taps. `NOTES-tests.md` adds one line about the play check. `build-19/` contains the logs and scratch pages.

**Proof rows**

| Row | Result |
|---|---|
| L1 | Square launch stayed **9.0, 14.6, 9.8, 8.2, 3.4°**. Lean measured **−32.2, −36.2, −33.8, −30.6, −28.2°**. Square exit speed, spray, and timing windows matched the baseline. |
| L2 | At 20 ms late, the oval moved **0.090649 m out and 0.066345 m down**. |
| L3 | Youth high outside measured **−28.2°**. |
| L4 | Right and left spin axes turned **+9.05° and −9.05°**, formerly **+8.05° and −8.05°**. The spin rate stayed **−510.164 rpm**. |
| L5 | Contact ratings 0 and 1 gave **−34.2° and −38.2°** low inside. |
| L6 | Canvas checks expect **32.2° lean, 9.0° upswing** at rest and **34.2° lean, 11.8° upswing** in the low-inside review. **NOT RUN**. |
| W1 | **43 wording cases passed**. The **390 CSS px** width check was **NOT RUN**. |
| F1 | Youth/13U hand heights were **1.292087/1.404068 m**. Midpoint rises were **1.027536/1.663432 m** and quarter rises **0.770652/1.247574 m**. Both pre-pickup samples stayed **0.010000 m**. The 13U carry moved **0.372340 m** at hand height. Both PL-63 fingerprints and all **28** same-launch level rows matched the baseline. |
| F2 | The 13U midpoint shot checks for the painted ball above its ground dot. **NOT RUN**. |

**Wrong versions**

- Using attack for the oval failed **L1/O15** and **L2/O18**. Using lean for launch failed **L1/O15**. Raising the barrel end failed **L2/O18**, moving it **0.066345 m up**.
- Ground-level throws and a distance-based arc failed **F1**. Raising `ball_pos` failed **F1** at the arc and before pickup, where it leaked **0.656043/0.712034 m** into the free-ball samples.

**Re-derived values**

- A 1 in side tap moved **0.156434 → 0.532876 in** across the bat. O6’s low offset changed **−1.262838 → −1.047820** radii. Its wide offset changed **(1.089142, 0.149553) → (0.946433, 0.941226)** radii, changing contact to a miss. O17’s below/above offsets changed **(1.120085, −0.419318) / (0.990110, 0.995563) → (1.125318, 0.375363) / (0.682572, 1.587550)**. O18’s out/down slide changed **0.108706/0.028316 → 0.090649/0.066345 m**.
- O14D’s crossing moved **0 → 0.06 m below the zone** to keep the slid oval in contact past the timing window. T7’s inside foul-tip crossing moved **−0.20 → −0.17 m** to keep its aim inside the clamp.
- The 7 in taper tap rotated **(7, 0) → (5.923352, −3.730134) in**. To preserve bat-relative offsets, the Youth foul tap changed **(2, −9.3) → (−1.825389, −9.335842)**. The fly, popup, and follow grounder changed **(0, −1.5), (0, −2.5), (0, 2) → (−0.590913, −1.378703), (−0.984855, −2.297838), (0.787884, 1.838271) in**.
- S1 whiff, tip, and foul-back taps changed **4/3.75/3 → 4.6/4.4/3.6 in** and passed. At T6’s **−30.89176°** lean, full-scale HS and MLB swings changed from **56.23/56.53 mph at −20.47°** to whiffs. Forgiving HS changed **93.65 mph at −1.81° → 93.33 mph at −2.28°**. Forgiving MLB changed **101.24 mph at −1.81° → 100.93 mph at −2.28°** and still passed.

**Runs**

All six Node checks ran before and after. Physics, pitch, play, and backstop passed. Stats has the three T6 failures above. Pitcher had the same `K-LI-TABLE` and `K-LI-READ` permission failures both times. Browser specs `oval`, `test`, `forgive`, `hit`, `follow`, `swing`, and `check`, and their browser mutations, were **NOT RUN**. [Logs and scratch pages](/E:/dev/defensive-iq/working/view-mock-astra/build-19)
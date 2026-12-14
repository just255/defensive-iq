
## Q6. Power rating mapped to each level's Blast range (candidates 4 and 5)
Script `hr_q6.mjs` (helpers copied from `hr_q5.mjs`; same method, same 20,000 draws, seed 12345, same denominators); output `q6_output.txt`, table `q6_table.md`. Page sha1 2c5a5847dd (unchanged). The ranges are the ones quoted at index.html:4856-4859 (11-12: 40-52, 13-14: 46-62, HS varsity 60-70 mph); I did not re-open the Blast page (Cloudflare-blocked).

Mapping used (MEASURED by running the page's own `Swing.bat_speed_mph`, index.html:1184-1187, which adds -4..+4 mph by rating): power 50 = the midpoint, exactly today's value (Youth 46, 13U 54, HS 65; the page adds +0.04); power 99 = the range top (Youth 52, 13U 62, HS 70). To land on the top at power 99 the type's bat speed is set to top - 4 (the page adds +4 there), i.e. an extra +2 (Youth), +4 (13U), +1 (HS) mph over the Q5 power-99 value. MLB unchanged (70 at power 50, 74 at power 99). POWER adds +4 mph and 13 deg attack on top. Sweet-spot bat speeds in the table's third column.

| power | candidate | sweet-spot bat mph Youth / 13U / HS / MLB | Youth (225) | 13U (300) | HS (380) | MLB (400) |
|---|---|---|---|---|---|---|
| 50 | 4 NORMAL, penalty halved | 46 / 54 / 65 / 70 | 179 ft; y -; 0 / 0 / 0 | 269 ft; y -; 0 / 0 / 0 | 347 ft; y -; 0 / 0 / 0 | 394 ft; y -; 0 / 0 / 0 |
| 50 | 5 TL-sim POWER, penalty halved | 50 / 58 / 69 / 74 | 204 ft; y -; 0 / 0 / 0 | 297 ft; y -; 0 / 0 / 0 | 374 ft; y -; 0 / 0 / 0 | 420 ft; y 7.21 CLEARS; 11.1 / 2.7 / 1.2 |
| 99 | 4 NORMAL, penalty halved | 52 / 62 / 70 / 74 | 211 ft; y -; 0 / 0 / 0 | 317 ft; y 5.29 CLEARS; 10.1 / 2.3 / 1.0 | 375 ft; y -; 0 / 0 / 0 | 416 ft; y 5.72 CLEARS; 8.2 / 1.9 / 0.8 |
| 99 | 5 TL-sim POWER, penalty halved | 56 / 66 / 74 / 78 | 237 ft; y 3.68 CLEARS; 2.4 / 0.6 / 0.3 | 344 ft; y 13.43 CLEARS; 46.4 / 11.4 / 5.0 | 402 ft; y 7.68 CLEARS; 15.5 / 3.8 / 1.7 | 441 ft; y 13.63 CLEARS; 37.4 / 9.2 / 4.1 |
Cells: best carry; y at the wall (m; "-" = lands short); HR/FB % / HR/BIP % / HR/contact %. MEASURED (carry, y) and INFERRED proxy (shares; uniform contact, see Q5).

Change against Q5 at power 99 (Q5 values: candidate 4 = 200 / 293 / 370 / 416 ft; candidate 5 = 226 / 321 / 396 / 441 ft; INFERRED by subtraction):
- Candidate 4: Youth +11 ft, 13U +24 ft (now clears, 10.1% of fly balls), HS +5 ft (still 0%), MLB unchanged.
- Candidate 5: Youth +11 ft (now clears: 2.4%, 23 balls, y 3.68 m is just over the 3.04 m needed), 13U +23 ft (17.4% -> 46.4%), HS +6 ft (7.9% -> 15.5%), MLB unchanged (37.4%).
- Power 50 is identical to Q5 (sanity check: same carries and shares).

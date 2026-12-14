
## Q5. Candidates x levels x batter power (50 and 99)
Re-run 2026-12-14 against the current page: `sha1sum index.html` = 2c5a5847dd (same as every earlier run; 7326 lines), so the page was unchanged. The earlier "md5 7087a9d425" in OPEN QUESTION 6 is just a different hash function, not a change.

### How each number is made (scripts `hr_q5.mjs`, `hr_q5_table.mjs`; output `q5_output.txt`, `q5_table.md`)
- (a) Best carry: the same grid as Q1 (barrel point u_x -1..1 step 0.1, undercut u_y -0.75..0.75 step 0.025, 651 contacts), per candidate; "y" = height of the ball's centre where it crosses the wall radius; "-" = it lands short of the wall; CLEARS = the best-carry ball's lowest point is >= 3.0 m at the wall. MEASURED (page's own Flight/Bat/Spin/Contact code extracted from index.html).
- (b) Home-run share: INFERRED proxy for real play. 20,000 draws per (level, power, candidate), the SAME draws for every cell (seed 12345). Each draw: the ball's offset from the oval centre is uniform in the hit region (the ellipse with semi-axes 1.75*rx = 0.295 m across and ry = 0.098 m up, i.e. the oval plus its neck, `HitOval.read` hit test, index.html:1440-1449); the timing dt is uniform over -90..+90 ms (Contact.WINDOW_FOUL, index.html:1470). The page's own `Contact.resolve` then decides miss / foul / in play (so the timing slide and window narrowing apply) and gives u, taper, spray, launch. Exit speed is then recomputed with the candidate's glancing factor: full = cos(phi), half = 1 - 0.5*(1-cos phi), none = 1, then the page's neck taper. The ball is flown with the page's Flight from the page's contact point to the wall radius. HR = lowest point >= 3.0 m at the wall radius, fair (|spray| <= 45 deg).
- Denominators: contacts = every draw the oval accepts (includes foul-back and foul-tip rows, 8,951); BIP = in-play, fair (3,943); FB = BIP with launch 25-50 deg (911 under NORMAL, 973 under the +4 deg-attack POWER candidates). Cells below read "HR/FB % / HR/BIP % / HR/contact %".
- Not applied: the Tin game's POWER also shrinks the oval (x0.88) and speeds the timing window (/1.2) (`swing_types.gd:64`, `contact.gd:110`), and its +0.15 rating trade; the TL-sim POWER's disc and 0.230 s swing time. Only bat speed and attack angle are changed, as asked. Contact geometry is identical in every cell, so the level and candidate columns differ only through exit speed, launch and the wall.
- Why a uniform spread is a proxy: real contacts are not uniform over the oval (hitters aim for the middle), so the share of fly balls (23-25% of BIP) and of hard-hit balls here is not a prediction of play. It compares candidates against each other.

### Table (best carry ft; y at wall in m; HR/FB / HR/BIP / HR/contact in %)
| power | candidate | Youth (225) | 13U (300) | HS (380) | MLB (400) |
|---|---|---|---|---|---|
| 50 | 1 today NORMAL | 165; -; 0/0/0 | 253; -; 0/0/0 | 330; -; 0/0/0 | 377; -; 0/0/0 |
| 50 | 2 TL-sim POWER | 192; -; 0/0/0 | 284; -; 0/0/0 | 361; -; 0/0/0 | 407; 2.59 (short); 0/0/0 |
| 50 | 3 Tin-game POWER x1.2, 13 deg | 220; -; 0/0/0 | 324; 7.21 CLEARS; 19/4.7/2.1 | 412; 10.21 CLEARS; 25.6/6.3/2.8 | 462; 18.38 CLEARS; 42.9/10.6/4.7 |
| 50 | 4 NORMAL, penalty halved | 179; -; 0/0/0 | 269; -; 0/0/0 | 347; -; 0/0/0 | 394; -; 0/0/0 |
| 50 | 5 TL-sim POWER, penalty halved | 204; -; 0/0/0 | 297; -; 0/0/0 | 374; -; 0/0/0 | 420; 7.21 CLEARS; 11.1/2.7/1.2 |
| 50 | 6a NORMAL, penalty removed | 196; -; 0/0/0 | 289; -; 0/0/0 | 367; -; 0/0/0 | 413; 5.04 CLEARS; 5.0/1.2/0.5 |
| 50 | 6b TL-sim POWER, penalty removed | 218; -; 0/0/0 | 313; 4.73 CLEARS; 5.9/1.4/0.6 | 388; 3.25 CLEARS; 1.1/0.3/0.1 | 433; 12.82 CLEARS; 32.8/8.1/3.6 |
| 99 | 1 today NORMAL | 186; -; 0/0/0 | 276; -; 0/0/0 | 352; -; 0/0/0 | 399; -; 0/0/0 |
| 99 | 2 TL-sim POWER | 214; -; 0/0/0 | 307; 2.31 (short); 0/0/0 | 383; 1.17 (short); 0/0/0 | 429; 9.81 CLEARS; 22.7/5.6/2.5 |
| 99 | 3 Tin-game POWER x1.2, 13 deg | 242; 4.85 CLEARS; 7.8/1.9/0.8 | 347; 13.29 CLEARS; 44.0/10.9/4.8 | 434; 16.51 CLEARS; 40.0/9.9/4.3 | 483; 23.83 CLEARS; 48.4/11.9/5.3 |
| 99 | 4 NORMAL, penalty halved | 200; -; 0/0/0 | 293; -; 0/0/0 | 370; -; 0/0/0 | 416; 5.72 CLEARS; 8.2/1.9/0.8 |
| 99 | 5 TL-sim POWER, penalty halved | 226; 0.23 (short); 0/0/0 | 321; 6.66 CLEARS; 17.4/4.3/1.9 | 396; 5.77 CLEARS; 7.9/2.0/0.9 | 441; 13.63 CLEARS; 37.4/9.2/4.1 |
| 99 | 6a NORMAL, penalty removed | 218; -; 0/0/0 | 313; 4.83 CLEARS; 7.8/1.8/0.8 | 389; 3.73 CLEARS; 1.1/0.3/0.1 | 435; 12.99 CLEARS; 36.7/8.5/3.7 |
| 99 | 6b TL-sim POWER, penalty removed | 241; 5.39 CLEARS; 10.4/2.6/1.1 | 336; 11.94 CLEARS; 42.3/10.4/4.6 | 411; 11.34 CLEARS; 28.8/7.1/3.1 | 455; 18.99 CLEARS; 49.7/12.3/5.4 |
MEASURED (best carry, y) and INFERRED-proxy (HR shares). "short" = reaches the wall radius but below 3.04 m. Sampling noise at 20,000 draws: a share of 5% of 911-973 flies has a standard error near 0.7 points; the 1.1% cells (HS 6a/6b) rest on 10-11 balls.

### Reading (INFERRED from the table)
- At batter power 50: candidates 1, 2 and 4 give 0% at every level. Candidate 3 (Tin-game POWER) clears at 13U (19% of fly balls), HS (25.6%) and MLB (42.9%), not Youth. Candidate 5 clears at MLB only (11.1%). Candidate 6a clears at MLB only (5.0%). Candidate 6b clears at 13U (5.9%), HS (1.1%, 11 balls) and MLB (32.8%).
- Youth clears only at power 99: candidate 3 (7.8%) and candidate 6b (10.4%). Candidate 5 at power 99 reaches Youth's wall at 226 ft but 0.23 m high (no HR).
- HS is the hardest wall for the penalty candidates: at power 50 only 6b (1.1%); at power 99 candidate 5 gives 7.9%, 6a 1.1%, 6b 28.8%, candidate 4 0%, candidate 2 0% (383 ft, 1.17 m at the wall), candidate 3 40.0%.

### Published yardsticks
| What | Value | Source (kind) | mark |
|---|---|---|---|
| MLB HR/FB, typical | Library table: Excellent 20.0%, Great 15.0%, Above Average 12.5%, Average 9.5% (the page says the chart is an estimate and league average varies by year) | FanGraphs Library, "HR/FB" (offense), Piper Slowinski, 2010-02-19, https://library.fangraphs.com/offense/hrs/ (reference glossary; the pitching page https://library.fangraphs.com/pitching/hrs/ gives the same definition) | READ |
| HR/FB definition | HR/FB = all home runs / fly balls; "Please note that the home run value used is all home runs, not just home runs hit on fly balls" (so it is slightly higher than a pure fly-ball share) | same pages | READ |
| MLB league HR/FB by season | 2015 11.4%, 2016 12.8%, 2017 13.7% (average of players with >= 60 batted-ball events; fly-ball+line-drive average exit speed 91.7 / 91.9 / 91.9 mph; fly-ball share 33.8 / 34.6 / 35.5%) | FanGraphs Fantasy article "Batter HR/FB Rate and Statcast Metrics - A History", https://fantasy.fangraphs.com/batter-hr-fb-rate-and-statcast-metrics-a-history/ (secondary: writer's table of Baseball Savant data) | READ |
| 2018 12.7%, 2019 15.1% | from a search summary only; not opened | | NOT READ |
| High school or Little League HR rate | NOT FOUND. Searches returned only top-hitter leader lists (e.g. Kentucky association stat PDFs list individual HR/AB, which I opened: leaders only, no league totals) and college figures (D1 home runs per game fell after the BBCOR bat standard in 2011; Penn State Russell page https://www.acs.psu.edu/drussell/bats/ncaa-stats.html says so in words but shows the numbers only in plots; 0.52 per game 2011 is from a Baseball America search summary, not opened) | | OPEN |
Comparison (INFERRED): MLB shares at power 50 are 0% (1, 2, 4), 5.0% (6a), 11.1% (5), 32.8% (6b), 42.9% (3). Against the 9.5%-13.7% MLB band only candidate 5 (11.1%) is inside it; 6a is below it; 6b and 3 are 3-4x above it. At power 99: 8.2% (4), 22.7% (2), 36.7% (6a), 37.4% (5), 48.4% (3), 49.7% (6b). The proxy samples contacts uniformly, so it overstates hard contact against real hitters; read it to the order of magnitude only. Youth, 13U and HS have no published HR/FB to compare with.

# Data sources and the 13U level (research)

Date: 2026-12-13. Lookup budget (25) used up.
Scope note (owner, mid-task): the game is for a 13-year-old AND experienced adults/fans, so Q3 includes a multi-level table (13U, high school, college, MLB).
Marks: READ = seen in the source text or data file; INFERRED = worked out (basis stated). "Search summary only" = a search-engine summary I did not open the source of; it is NOT evidence and is listed only as a lead.

## Q1. Public pitch-level data (Statcast, pybaseball, Retrosheet)

### 1a. Main dataset: Baseball Savant "Statcast Search" CSV (pitch by pitch)
- READ: field dictionary at https://baseballsavant.mlb.com/csv-docs ("Statcast Search CSV Documentation"). Fields quoted: `pitch_type` "The type of pitch derived from Statcast"; `balls` "Pre-pitch number of balls in count"; `strikes` "Pre-pitch number of strikes in count"; `zone` "Zone location of the ball when it crosses the plate from the catcher's perspective"; `description` "Description of the resulting pitch"; `events` "Event of the resulting Plate Appearance"; `bb_type` "ground_ball, line_drive, fly_ball, popup"; `launch_speed`, `launch_angle`; `estimated_ba_using_speedangle`; `woba_value`; `babip_value`; `delta_run_exp` "The change in Run Expectancy before the Pitch and after the Pitch"; `delta_home_win_exp`; plus `plate_x`, `plate_z`, `sz_top`, `sz_bot`, `pitch_name`, `at_bat_number`, `pitch_number`, `if_fielding_alignment`, `hit_location`.
- READ (I downloaded one test day with plain curl, no login):
  `https://baseballsavant.mlb.com/statcast_search/csv?all=true&hfGT=R%7C&hfSea=2025%7C&player_type=pitcher&game_date_gt=2025-06-01&game_date_lt=2025-06-01&type=details`
  returned 2,877,034 bytes, 4,215 pitches, 119 columns (counted by my script from the file header).
- READ: the file has NO `attack_zone` column (script check). INFERRED: Heart/Shadow/Chase/Waste must be computed by us from `plate_x`, `plate_z`, `sz_top`, `sz_bot` (or approximated from `zone`).

### 1b. (a) Pitch-type mix by count: derivable, no ready table found
- INFERRED: group the CSV by (`balls`,`strikes`) and `pitch_type`. Sanity run on the one test day (2025-06-01, 4,215 pitches, regular season), share of pitches (my script):
  - 0-0 (n=1,072): FF 31%, SI 22%, FC 12%, SL 11%, ST 7%.
  - 0-2 (n=256): FF 32%, ST 13%, CH 12%, CU 11%, SL 11%.
  - 3-2 (n=218): FF 33%, SI 20%, FC 14%, SL 11%, CU 8%.
  One day is noisy; use a full season (README quote: "Each season has 700,000+ pitches").
- READ: Savant also has a "Pitch Arsenal Stats" leaderboard (menu entry on the swing-take page); not opened; per pitcher, not by count.

### 1c. (b) Swing/take outcomes and run values by count and zone
- READ: https://baseballsavant.mlb.com/leaderboard/swing-take (page JSON plus a "Download CSV" button, `btnCSV`) and https://baseballsavant.mlb.com/visuals/swing-take. Each hitter row has: `pa`, `pitches`, `key_runvalue_method` ("Neutral"), `runs_all`, `runs_heart`, `runs_shadow`, `runs_chase`, `runs_waste` (example row read: 2026 season, 642 PA, 2,645 pitches). Dropdown groupings: All, Swing-Take, Pitch Type, Attack Region, Bat/Throw Side.
- READ: that leaderboard is per player by attack region. It is not a league table by count. INFERRED: count x zone x swing/take tables must be built from the pitch CSV: group `delta_run_exp` by `balls`,`strikes`, zone, and swing vs take (swing = description in swinging_strike, swinging_strike_blocked, foul, foul_tip, hit_into_play, foul_bunt, missed_bunt).
- READ (my one-day sanity run, not zone-split, batter's side): mean `delta_run_exp`, take vs swing. 0-0: take +0.002 (n=745), swing -0.012 (n=326). 2-2: take +0.045 (n=135), swing -0.047 (n=245). 3-2: take +0.133 (n=62), swing -0.040 (n=155). The count effect shows up; one day, small n.
- Attack zones:
  - READ (FanGraphs, Davy Andrews, 2025-09-18, https://blogs.fangraphs.com/forget-meatwaste-whos-crushing-shadowballs): "Statcast calls this the shadow zone, and it includes any pitch within one baseball's width (or 2.9 inches) of the edge of the strike zone." The meatball is "zone five in the diagram"; "MeatWaste makes up just nine of Statcast's 33 attack zones"; the other 24 are Chase, Shadow, Heart zones (except zone five). One search summary said 25 zones; the FanGraphs text says 33, so 33 (READ).
  - Search summary only (NOT verified): MLB's catcher-framing glossary entry defines heart as more than a baseball's width inside the zone and chase/waste as more than a baseball's width outside. The MLB glossary swing-take URL returned HTTP 406 and I could not open the entry.
  - Sources disagree on "heart": a Baseball Almanac/Dickson dictionary definition (search summary only) says the center two-thirds of the zone, an older non-Statcast meaning.
- READ (same FanGraphs article): of 293 hitters with 1,000+ pitches in 2025, 22 had positive run value against shadow-zone pitches; the best (Ketel Marte) was +1.58 runs per 100. So shadow pitches are mostly pitcher's pitches.

### 1d. (c) Outcome odds of balls in play
- READ (csv-docs): `launch_speed`, `launch_angle`, `bb_type`, `events`, `hit_location`, `estimated_ba_using_speedangle`, `estimated_woba_using_speedangle`, `launch_speed_angle` (buckets: Weak, Topped, Under, Flare/Burner, Solid Contact, Barrel), `babip_value`, `woba_value`, `if_fielding_alignment`, `of_fielding_alignment`.
- INFERRED: outcome odds = group `events` by `bb_type` or by exit-velocity/launch-angle bins. These are MLB-speed numbers; youth odds differ (see Q2).

### 1e. pybaseball
- READ (README, https://github.com/jldbc/pybaseball, via fetch summary): `statcast(start_dt, end_dt)` "will return all statcast data between those two dates"; it "scrapes Baseball Reference, Baseball Savant, and FanGraphs"; MIT license shown (covers the code, not the data); "Statcast data is subject to change (even for prior seasons)". Columns follow the Savant CSV docs. README states no row/day limit and no data terms. I did not run pybaseball; I used the Savant CSV URL directly.
- Not verified: any per-download row cap on Savant (a 4,215-row day worked).

### 1f. Retrosheet
- READ (https://www.retrosheet.org/eventfile.htm, via fetch summary): event files have a pitches field; "Most Retrosheet games do not have pitch data and consequently this field is blank for such games." Codes are outcome-only (B ball, C called strike, S swinging strike, K strike unknown, F foul, T foul tip, X in play, H hit batter, I intentional ball, U unknown). No pitch type or location in those codes. So Retrosheet gives counts and plate-appearance outcomes over a long history, not pitch mix or zone.
- READ (full text, https://www.retrosheet.org/notice.txt, 971 bytes): "Recipients of Retrosheet data are free to make any desired use of the information, including (but not limited to) selling it, giving it away, or producing a commercial product based upon the data." One requirement: this statement must appear prominently: "The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org"." No accuracy guarantee.

### 1g. License and terms: can a small free game use derived numbers?
- READ (MLB Terms of Use, https://www.mlb.com/tou, page text): owners "retain all rights to the MLB Digital Properties, including... all copyright"; "Except for downloading one copy of the MLB Digital Properties on any single device for your personal, non-commercial home use, you must not reproduce, prepare derivative works based upon, distribute, perform or display the MLB Digital Properties without first obtaining the written permission of MLB"; and a prohibition on "(xi) use automated scripts to collect information from or otherwise interact with the MLB Digital Properties". The Savant CSV page footer links "Terms of Use" and carries "MLB Advanced Media, LP. All rights reserved" (csv-docs page).
- INFERRED: read strictly, scripted bulk download and redistributing raw pitch rows is outside those terms. I found no Savant-specific data license and no clause that explicitly permits derived statistics. Whether a few hundred aggregate probabilities count as a "derivative work" is a legal question I cannot settle. General US law treats bare facts and statistics as uncopyrightable, but that is not READ from a source here.
- INFERRED lower-risk path: ship only our own aggregated tables, not the raw rows; pull by hand or with a single-user download; cite Baseball Savant. Retrosheet is the clean, explicitly free option (with the attribution line) for count-based odds.

## Q2. Youth / amateur pitch-level or tendency data

- Result: I found NO public pitch-by-pitch or by-count tendency dataset for 13U, high school, Perfect Game or GameChanger (two searches; one search of terms like strike percentage, swing rates, pitch mix returned nothing on point). INFERRED absence only: I did not exhaust GameChanger, Perfect Game or Driveline sites.
- What does exist (amateur velocity only):
  - READ: Joe Eisenmann, PhD, "Chasing Velo: Benchmarks for 13-18 Year Old Competitive Pitchers", Substack, 2026-06-21, https://joeeisenmann.substack.com/p/chasing-velo-benchmarks-for-13-18. Data came from "a web scraping project of publicly available data from an independent scouting and event services for amateur baseball players using Gemini". Quote: "within the 13 yr olds values, fastball velo is 60mph at the 25th percentile then goes to 65 mph at the 50th percentile then to 70 at the 75th percentile"; "fastball velocity goes from 65 to 87 mph for those starting and staying at the 50th percentile" (age 13 to 18); yearly gains "about 5-6 mph from 13-16 years of age, and drop to 2-3 mph from 16-18". Caveats in the article: sample is showcase/select players, so the 50th percentile is not "average"; the data were gathered by an AI tool; he suggests the 25th percentile is closer to a typical player. Secondary, not peer reviewed.
  - READ (same article): a commonly quoted claim "Average fastball velocity for 13-year old pitchers is 65 mph. Average for 14U pitchers is 70 mph" (Gene Coleman) has no source given. Sources disagree: a search summary listed another site at about 54 mph for 13-year-olds (not opened).
  - Search summary only (not opened): Perfect Game posts event velocity lists for 13U/14U (https://www.perfectgame.org/Events/velocities/default.aspx?event=5821 and similar). Rapsodo "Pitching Averages by Age" guide PDF exists (https://rapsodo.com/wp-content/uploads/2021/04/Rapsodo-Baseball_Pitching-Averages-by-Age-Guide.pdf). Neither opened.
- Hitter behavior and pitch mix at 13: no source read. Leads from search summaries only (NOT verified, do not cite): a 2023 Sports Health editorial recommending players 9-14 not throw breaking pitches; a Little League-partnered study finding no clear evidence that early breaking pitches raise injury risk; a Wisconsin study of pitch counts vs Pitch Smart at 100 youth tournament teams (8U-14U, 2019).
- INFERRED (from Pitch Smart text in Q3 plus velocities above): the Pitch Smart rule that breaking pitches come only after a consistent fastball and changeup suggests many 13U pitchers throw mostly fastball plus changeup. This is reasoning, not a measured mix. A game cannot copy MLB count-by-count pitch mix for 13U; it would need to be set by a coach's judgment or by our own tracked data.

## Q3. 13U baseball in the US

### 3a. Field sizes
- READ (Little League, https://www.littleleague.org/league-officials/field-specifications, page text): "The pitching distance for divisions of baseball for the Major Division and below is 46 feet. Pitching distance for divisions of baseball for Junior and Senior League Divisions is 60 feet, 6 inches, with a local league option to shorten the distance to 54 feet for Junior League Baseball and 50 feet for Intermediate (50/70) Baseball Division for regular season play." Base path text on the same page: for 13-year-olds the base path "is up to 90 feet, with a local league option to shorten the distance to 75 feet for Junior League Baseball and 70 feet for Intermediate (50/70) Baseball Division". Intermediate name = 50 ft pitching / 70 ft bases (READ in the name and the sentence). Recommended outfield fence for Intermediate: 200 feet (READ same page).
- Sources disagree / not settled: Babe Ruth and Cal Ripken 13U dimensions. I read only the Babe Ruth site navigation (baberuthleague.org/divisions had no dimensions in the text I searched). Search summaries only: one guide lists 13U as 50/80 or 60/90; a chart lists 13-15 at 60'6"/90; one local Babe Ruth Prep rule uses 55 ft / 75 ft. The 54/80 pairing in the task did not appear in any source I opened (54 ft appears only as the Little League Junior option, READ above, with a 75 ft or 90 ft base path). Needs the current Babe Ruth / Cal Ripken rulebook or the team's league.
- READ: Pitch Smart's Ages 13-14 page (https://www.mlb.com/pitch-smart/pitching-guidelines/ages-13-14, full HTML searched) labels the group "(Typically a 60-foot pitching distance)".
- READ (Wikipedia Baseball field, raw wikitext, https://en.wikipedia.org/wiki/Baseball_field): front edge of the rubber is 60 feet 6 inches from the rear point of home plate; bases are a "ninety-foot square". INFERRED: high school, college and MLB all use 60'6"/90 ft (the sources I opened name Little League Junior/Senior and MLB; I did not open an NFHS or NCAA rulebook).

### 3b. Velocity at 13 and later ages
- READ: Eisenmann above: 13-year-old showcase pitchers 60 / 65 / 70 mph at the 25th / 50th / 75th percentile; 50th percentile reaches 87 mph by 18. Average is probably nearer the low end, per the author.
- READ (my computation from the Savant test day, 4,208 rows with release_speed): MLB mean release speed 89.32 mph, median 90.1; four-seam (FF) mean 94.21 mph (n=1,271); mean release extension 6.44 ft (n=4,210).
- INFERRED: high-school value 81.5 mph = 65 + 3 years x 5.5 mph (Eisenmann's 5-6 mph per year, 13 to 16) for a 16-year-old at the 50th percentile; 87 mph is his 18-year-old 50th percentile (READ). College figure: no source read; 88 mph is my placeholder only.

### 3c. Pitch types and Pitch Smart
- READ (https://www.mlb.com/pitch-smart/pitching-guidelines/ages-13-14): "Players can begin using breaking pitches after developing consistent fastball and changeup." Also: "Do not exceed 100 combined innings pitched in any 12-month period"; "Take at least four months off from throwing every year, with at least 2-3 of those months being continuous". There is no fixed age for breaking balls on the page.
- READ (https://www.mlb.com/pitch-smart/pitching-guidelines, fetch summary), ages 13-14: daily max 95 pitches; rest 0 days = 1-20 pitches, 1 day = 21-35, 2 days = 36-50, 3 days = 51-65, 4 days = 66-95.
- Sources disagree on when to throw breaking pitches: Pitch Smart (skill-based, no age) vs a 2023 editorial said to advise 9-14 not to (search summary only, not opened).

### 3d. Reaction-time math (pitch flight time)
Method (INFERRED): time = (pitching distance - release extension) / speed, with 1 mph = 5280/3600 = 1.4667 ft/s. Constant speed, no drag. Drag slows a real pitch by several percent, so true times are somewhat longer (general physics, not READ here; the extension values for youth are my assumptions: 4.5 ft at short distances, 5 ft at 60'6", since the MLB mean READ is 6.44 ft and a 13-year-old is smaller).

13U worked example: 60.5 ft, 65 mph, 5 ft extension: (60.5 - 5) / (65 x 1.4667) = 55.5 / 95.33 = 0.582 s (582 ms). With extension 0 (rubber to plate): 60.5 / 95.33 = 0.635 s.

| Level | Pitching distance / bases | Speed used | Flight time, release to plate | Basis |
|---|---|---|---|---|
| 13U, Little League Intermediate (50/70) | 50 ft / 70 ft | 60 mph | (50 - 4.5)/88.0 = 0.517 s | distance READ; speed 25th pct READ; extension assumed |
| 13U, Junior option | 54 ft / 75 ft (LL Junior shortened) | 60 mph | (54 - 4.5)/88.0 = 0.562 s | distance READ; as above |
| 13U on a full field (60'6"/90) | 60.5 ft / 90 ft | 60 / 65 / 70 mph | 0.631 / 0.582 / 0.541 s | distance READ; speeds READ (Eisenmann); extension 5 ft assumed |
| High school (16 yr 50th pct) | 60.5 ft / 90 ft | 81.5 mph | (60.5 - 5.5)/119.5 = 0.460 s | speed INFERRED |
| High school senior (18 yr 50th pct) | 60.5 ft / 90 ft | 87 mph | (60.5 - 5.5)/127.6 = 0.431 s | speed READ; extension assumed |
| College | 60.5 ft / 90 ft | 88 mph (placeholder) | (60.5 - 6)/129.1 = 0.422 s | speed not sourced |
| MLB, average pitch | 60.5 ft / 90 ft | 89.3 mph | (60.5 - 6.44)/130.98 = 0.413 s | speed and extension READ from Savant test day |
| MLB, four-seam fastball | 60.5 ft / 90 ft | 94.2 mph | (60.5 - 6.44)/138.2 = 0.391 s | READ from Savant test day |

INFERRED reading: a 13-year-old on a full 60'6" field at 65 mph gives the hitter about 0.58 s, roughly 40% more time than an MLB average pitch (0.58 / 0.41 = 1.41). On the 50/70 field the time is shorter (0.52 s at 60 mph) because the distance drops faster than the speed.

## OPEN QUESTIONS
- Exact heart / chase / waste cutoffs in inches from an MLB or Savant page (only the shadow zone 2.9 in is READ).
- Whether Savant limits rows per CSV download (not verified).
- Whether using aggregated MLB-derived numbers in a free game is allowed: no explicit clause found; a lawyer or MLB contact would settle it.
- Official Babe Ruth / Cal Ripken 13U field dimensions (54/80? 50/80? 60/90?) - not found in a primary source.
- Any real youth/high-school pitch-mix or hitter-tendency data (GameChanger, Perfect Game, Driveline, school-level Trackman/Rapsodo studies) - none found; Perfect Game event velocity pages and the Rapsodo age guide were not opened.
- College and NFHS/NCAA field/velocity sources - not opened.
- Youth release extension and pitch drag at 13U - assumed, not measured.

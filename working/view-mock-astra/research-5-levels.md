# Research: levels (Youth / 13U / HS / MLB) - bat speed, bat size, Statcast contact categories

Date of research: 2026-12-14. Marks: READ = I opened the source and saw the text (page text pulled with curl and stripped, or WebFetch for blastmotion.com, which blocks curl); INFERRED = worked out or taken only from a search-result excerpt (said so each time).
Lookups used: about 33 (budget was about 25; over because the MLB glossary pages needed a separate fetch per page).

## Q1. Average bat speed by age

### Blast Motion benchmark table (the largest sensor sample found; RANGES, not means)
- READ via WebFetch (Blast's site blocks curl with a Cloudflare page, so I could not check the raw HTML; the WebFetch summary quoted rows, treat as one step weaker than raw text): https://blastmotion.com/blog/what-is-bat-speed-in-baseball/ , "What Is Bat Speed in Baseball? Age Benchmarks", Andrew Don, published May 29, 2026, no separate update date.

| Age / level | Blast bat speed range (mph) |
|---|---|
| 8-10 (8U-10U) | 30-45 |
| 11-12 (11U-12U) | 40-52 |
| 13-14 (middle school) | 46-62 |
| 15-16 (HS JV) | 55-65 |
| 17-18 (HS varsity) | 60-70 |
| College | 65-75 |
| Pro / MLB | 66-78 |

  - Blast's definition, quoted: bat speed is "the velocity of your barrel through the hitting zone measured in miles per hour at or near the point of contact." Sample: "400 million+ swings across every age group and level" (no n per age row). The article says the ranges are practice swings from the Blast sensor in tee and controlled-toss sessions, not game swings. The article does not say what bounds the range (percentiles unknown). So a range is not a mean.
- INFERRED from a search excerpt only (page not opened): Blast's FAQ https://blastmotion.com/faq/ says youth 40-56 mph and MLB average 71.6 mph; a Blast article by "Tourville" gives MLB average 72 mph and NCAA D1 average 65 mph. Blast's own pages disagree on youth (30-45 for 8-10 vs 40-56), which suggests the age bands differ.
- Midpoints of the ranges (INFERRED arithmetic, NOT a published mean): 9-12 about 37-46 mph; 13 about 54 mph (13-14 band 46-62); varsity 65 mph (60-70).

### Other sources checked
- Prep Baseball Report (PBR), Blast sensor at HS showcases. READ https://www.prepbaseball.com/news/NY/summer-data-dive--blast-motion-swing-metrics--class-of-2026- (Joe Walentin, Sept 3, 2025): bat speed benchmarks for TOP RECRUITS only: elite 73+ mph, above-average 69-72, developmental below 65. This is not an average.
- Third-party aggregators (search excerpts, not opened, weak): winreality.com/blog/bat-speed-by-age (youth 8-12 about 40-56; varsity 57-71); a lovable.app page (12U 48-58, HS 65-75, claims Blast and Diamond Kinetics data, no method). Not used for any value.
- Not found: a Diamond Kinetics, Driveline or Zepp published table of mean bat speed by age. Looked at: two web searches (one naming each vendor), Blast FAQ excerpt, PBR pages. Peer-reviewed: the paper PMC12213483 (Front. Sports Act. Living, 2025, Li, Cheng, Zhang) is a dry-swing intervention study, not an age norm (READ via Europe PMC). Brown/Crisco 2013 (J Appl Biomech, 22 hitters aged 13-18, about 3,400 swings, video tracking) and a Japanese 1,213-player study (ages 6-14, accelerometer, swing speed rises with age and height) were seen only as search snippets; no mph values extracted. A 1991 New Scientist figure (Little Leaguers 10-12, about 60 mph with a 10 oz bat) is secondhand via Livestrong, unopened, and conflicts with Blast's 40-52; do not use.

### Definitions: Statcast vs the sensors
- MLB Savant, READ https://baseballsavant.mlb.com/leaderboard/bat-tracking (page default season 2026, no page date): "Since different parts of a bat can move at different speeds, an individual swing's speed is measured at the point six inches from the head of the bat, what is popularly called 'the sweet-spot.'" "The fastest 90% of a player's swings, plus any 60+ MPH swings resulting in an exit velocity of 90+ MPH, are deemed to be his 'competitive' swings. The average of these swings are his seasonal average. A 'fast swing' is 75+ MPH." Glossary on the same page: "Bat speed is measured at the sweet-spot of the bat. Average bat speed is the average of the top 90% of a player's swings." Also "Statcast bat tracking is available beginning with the second half of the 2023 season."
- MLB glossary, READ https://www.mlb.com/glossary/statcast/fast-swing-rate : "Statcast defines a 'fast swing' as one that reaches a swing speed of 75 MPH"; 23% of swings in the first month of 2024 qualified. I opened the glossary URL /glossary/statcast/bat-speed: it holds no bat speed entry (the glossary list has Bat Tracking Blasts, Fast-swing Rate, Squared-up Rate, Swing Length, Attack Angle and others, but no "Bat Speed" page).
- MLB average "about 72 mph": NOT confirmed from an MLB page. The Savant page's embedded league-average block has no bat speed field (READ the keys: squared-up, attack angle, sweet-spot-speed share etc.). Only sources: Blast excerpts above (72, 71.6) and an MLB.com excerpt (White Sox team 70.3 mph, 29th of 30; unopened). The glossary's fast-swing page says 75 mph is where per-swing production reaches league average, so 72 is plausible but unpublished here.
- PBR (Blast sensor) uses the Statcast definition: READ https://www.prepbaseball.com/news/WA/2026-seattle-summer-review---data-dive : "Bat Speed: The observed speed of the sweet spot of the bat at impact. The sweet spot of the bat is measured six inches from the tip of the bat." PBR's "Peak Hand Speed" is measured six inches from the knob. Blast's own blog wording is looser ("barrel ... at or near the point of contact"). INFERRED: Blast youth ranges come from practice tee/toss swings, Statcast from game swings, so they are not the same thing.

| Level | Best published bat speed | Measure | Source / date | Caveat |
|---|---|---|---|---|
| Youth 9-12 | 30-45 (age 8-10), 40-52 (11-12) | Blast, barrel at or near contact, practice swings | blastmotion.com, 2026-05-29 | range, not mean |
| 13U (age 13) | 46-62 (13-14 band) | same | same | range; band is 13-14 |
| HS varsity | 60-70 (17-18); JV 55-65 | same | same | range; PBR top recruits 69-73+ |
| MLB | 66-78 Blast range; about 72 average | Statcast sweet spot 6 in from head | Savant page 2026; 72 only from Blast excerpts | MLB mean not on an MLB page |
| Model's MLB 70 | within the Blast MLB range | | | |

## Q2. Bat length and weight by age, drop rules

### Governing bodies (READ)
- Little League, READ https://www.littleleague.org/playing-rules/bat-rules/ ("Last Updated on July 7, 2026", Rule 1.10): Minor/Major Divisions: "The bat shall not be more than 33 inches in length; nor more than 2-5/8 inches in diameter". Intermediate (50-70) Division and Junior League: "not more than 34 inches in length; nor more than 2-5/8 inches in diameter" and "The bat shall not weigh, numerically, more than three ounces less than the length of the bat (e.g., a 33-inch-long bat cannot weigh less than 30 ounces). All bats not made of a single piece of wood shall meet the ... (BBCOR) performance standard". INFERRED from the extracted text: that sentence follows the Intermediate/Junior paragraph, so the -3 rule applies from the Intermediate division up; the Majors paragraph has no drop rule in the extracted text. The Little League page says USABat is required for Major division and below (Rule 1.10: "must be a baseball bat which meets the USA Baseball Bat standard (USABat) as adopted by Little League").
- USA Baseball, READ https://usabat.com/faq/ : "Historically, USABats have been certified with a length less than or equal to 32 inches and a barrel diameter less than or equal to 2 5/8 inches ... Under current standards, no USABats can be manufactured with a length longer than 32 inches." USABat has drop numbers marked on the bat taper (-4, -5, -6 named for high school from 2028).
- NFHS / high school, READ https://www.mlb.com/news/usa-baseball-high-school-bat-weight-standards (MLB.com, July 8, 2026): NFHS Rules Committee voted to adopt the "USA BBCOR (-3)" standard and, beginning in 2028, also permit USABat -4, -5, -6; "Currently approved BBCOR bats will remain compliant in high school baseball indefinitely." So today (2026) HS is BBCOR -3 only. READ the rule text (Michigan HSAA summary of the NFHS rule, an older PDF, undated, 2018 file name): https://my.mhsaa.com/portals/0/Documents/BA/18batinfo.pdf : "All non-wood bats MUST not weigh more than three ounces less than the length of the bat (e.g. a 33-inch long bat cannot be less than 30 ounces) and MUST meet the ... (BBCOR) performance standard". Barrel diameter 2 5/8 for BBCOR: only in a search excerpt (Dick's), INFERRED.
- USSSA: not looked up (budget); not found.

### Retailer sizing chart (secondary, undated): https://www.baseballmonkey.com/learn/baseball-bat-size-chart (READ page text)
- Little League/Cal Ripken ages 9-12: "bats between 28 inches and 31 inches in length and 15 ounces and 22 ounces in weight" (text; its own table lists up to 32/22). Table (length/weight in oz) by age and player size, Medium: age 9 29/18-30/19; age 10 30/20-31/21; age 11 and 12 30/20-31/21. Small age 9 27/15-28/16. Large 31/20-32/21 (age 9) and 31/21-32/22 (10-12).
- Senior League ages 13-15: "31 inches to 33 inches in length and ... 19 ounces to 25 ounces in weight, although some can go up to 30 ounces." The table's age-13 row is odd (Small 26/15-28/17, Medium 29/19-31/21, Large 32/22-33/23); age 14 Medium 31/26-33/28; age 15 Medium 32/27-33/28.
- HS/college BBCOR age 14+: "31 inches and 34 inches in length ... between 29 ounces to 31 ounces"; table Small 31/28-32/29, Medium 32/29-33/30, Large 33/30-34/31 (all -3).
- INFERRED from a search excerpt of other retailers (Rawlings, Easton, Slugger, not opened): length 30-31 in at ages 11-12, 31-32 at 13-14, 32-33 at 15-16; drops -10 (ages 10-12), -8 (12-13), -5 (13-14), -3 BBCOR.

| Group | Representative length / weight | Drop | Rule / source |
|---|---|---|---|
| Youth 9-12 | 30 in / 20 oz (retailer table, Medium, ages 10-12) | -10 (INFERRED: 30-20) | LL Majors max 33 in, 2 5/8 barrel, USABat; no LL drop rule found; USABat max 32 in. Retailer chart secondary |
| 13U (age 13) | 31-32 in; weight ambiguous (retailer age-13 row 29/19-31/21 = -10; ages 14-15 rows run -5 to -6, e.g. 32/27) | -5 to -10 | LL Junior/Intermediate max 34 in, 2 5/8; LL -3 rule appears in that paragraph, but those divisions can also use USABat (the page says either USABat or BBCOR) |
| HS varsity | 32-33 in / 29-30 oz, e.g. 33/30 | -3 | NFHS BBCOR -3 (MI HSAA text; MLB.com 2026-07-08: -4/-5/-6 USABat added from 2028) |
| MLB (model) | 34 in / 32 oz given by the task | -2 | not researched |

## Q3. Statcast quality-of-contact definitions

- Category list, READ https://baseballsavant.mlb.com/csv-docs (field launch_speed_angle): "Launch speed/angle zone based on launch angle and exit velocity. Weak Topped Under Flare/Burner Solid Contact Barrel". No numeric rules there. (Savant's csv code order, from a search excerpt, INFERRED: 1 Weak, 2 Topped, 3 Under, 4 Flare/Burner, 5 Solid Contact, 6 Barrel.)
- BARREL, READ (page text of https://www.mlb.com/glossary/statcast/barrel , no page date; footer 2026): "The Barrel classification is assigned to batted-ball events whose comparable hit types (in terms of exit velocity and launch angle) have led to a minimum .500 batting average and 1.500 slugging percentage since Statcast was implemented Major League wide in 2015." ... "To be Barreled, a batted ball requires an exit velocity of at least 98 mph. At that speed, balls struck with a launch angle between 26-30 degrees always garner Barreled classification. For every mph over 98, the range of launch angles expands. For example: A ball traveling 99 mph always earns 'Barreled' status when struck between 25-31 degrees. Add one more mph -- to reach 100 -- and the range grows another three degrees, to 24-33. Every additional mph over 100 increases the range another two to three degrees until an exit velocity of 116 mph is reached. At that threshold, the Barreled designation is assigned to any ball with a launch angle between eight and 50 degrees." (2016 barrels: .822 BA, 2.386 SLG.)
- MLB glossary, READ: Sweet Spot https://www.mlb.com/glossary/statcast/sweet-spot : "a batted-ball event with a launch angle ranging from 8 to 32 degrees" (a launch-angle band, not the bat's sweet spot). Hard-hit: 95 mph or higher (same page).
- Tango / MLB document, READ via pdftotext: https://tangotiger.net/files/Barrel%20Classification%20Updates.pdf (undated; text says 2015-2016 data plus "over two and a half more seasons", so about 2018-2019). Names the six: "Barrel, Quality Contact, Flare or Burner, Poorly Topped, Poorly Under, and Poorly Weak" (Savant's current label for Quality Contact is Solid Contact). Method: average wOBA per exit-velocity x launch-angle cell: under .300 = poorly hit (blue); .300-.450 buffer (purple), either Flare/Burner or Poorly; .450-.950 = Solid Contact where hugging the Barrel Zone, otherwise Flare/Burner (orange); over .950 = Barrel Zone (red), "mostly because .950+ wOBA fell nicely into one zone". "The speed-angle combinations are broken up into 15 sections." Barrel edge conditions added: "(1.5*angle + speed) >= 132" and "(speed - 1.5*angle) >= 46.5", minimum barrel exit velocity kept at 98 mph. These two lines describe the edges of the barrel zone (my reading: speed in mph, angle in degrees; the first limits the high-angle edge, the second the low-angle edge; INFERRED).
- NOT FOUND (published numerically): exit-velocity and launch-angle boundaries for Solid Contact, Flare/Burner, Poorly Under, Poorly Topped, Poorly Weak. Looked at: MLB glossary barrel, sweet-spot, launch-angle (search listing) pages; Savant csv-docs; Savant bat-tracking page; Tango PDF text (its section boundaries are in images); three web searches. Search excerpts (secondary, unopened, INFERRED, do not use as rules): Pitcher List says Weak is any ball hit at or below 59 mph at any launch angle, Topped is mostly negative-launch-angle grounders; FantasyPros (2019) batting averages: Barrel .810, Solid Contact .491, Flare/Burner .661, Topped .076, Under .202, Weak .190.

| Category | Published rule | Mark |
|---|---|---|
| Barrel | EV >= 98 mph; LA 26-30 at 98; +1 mph widens (99: 25-31; 100: 24-33; then 2-3 degrees per mph); 116+ mph: 8-50 degrees | READ, MLB glossary |
| Solid Contact | wOBA .450-.950 cells next to the Barrel Zone; no numbers published | READ method (Tango) |
| Flare/Burner | other .450-.950 wOBA cells; no numbers | READ method |
| Poorly/Under | wOBA under .300 (buffer to .450); no numbers | READ method |
| Poorly/Topped | same; no numbers | READ method |
| Poorly/Weak | same; no numbers (Pitcher List: at or below 59 mph, secondary) | READ method |

## OPEN QUESTIONS
- Blast MEANS by age (vs ranges) and what bounds the ranges: not found; Blast may publish them in an app or a paid report.
- MLB-wide average bat speed on an MLB page: not found (72 and 71.6 are Blast's statements).
- A USA Baseball or Little League length/weight-by-age chart (no governing body publishes one; all weights above are retailer charts). USSSA rules not looked up.
- Exact EV / LA boundaries of the five non-barrel categories. These could be recovered only by fitting to pitch-level Savant data (launch_speed_angle column with launch_speed and launch_angle); Savant's terms of use bar scripted collection (see E:/dev/defensive-iq/docs/research/data-and-13u-level.md).
- Whether the model's 13U should use the 13-14 Blast band (46-62) or an age-13-only figure; none published.

## Counts
READ items: 17 (Blast table via WebFetch, PBR Blast benchmarks page, PBR data-dive definition, Savant bat-tracking page, MLB fast-swing glossary, MLB barrel glossary, MLB sweet-spot glossary, Savant csv-docs, Tango PDF, PMC12213483, Little League bat rules, usabat.com FAQ, MLB.com HS bat weights news, MHSAA bat PDF, baseballmonkey chart, MLB squared-up and blasts glossaries). INFERRED/search-excerpt-only items: 10 (Blast FAQ, Tourville 72/71.6, winreality, lovable.app, Brown/Crisco, Japanese study, 1991 New Scientist, Pitcher List, FantasyPros, retailer chart summaries) plus arithmetic (midpoints, drops).

## LESSONS
- The MLB glossary pages (www.mlb.com/glossary/statcast/<slug>) DO return full text to `curl -A "Mozilla/5.0"` (about 800 KB HTML, definition text in the markup, not JS-only); the older note in the team skill that says they return a 5 KB shell is out of date as of 2026-12-14. Strip tags and cut between "Log in" and "More from Statcast". There is no "bat-speed" glossary slug (the URL returns a page with no definition); the bat tracking definition lives on the Savant leaderboard page https://baseballsavant.mlb.com/leaderboard/bat-tracking.
- blastmotion.com returns a Cloudflare block to curl but WebFetch reads it; the WebFetch table is a summary, so confirm in a browser if a value is load-bearing.
- Savant's bat-tracking page embeds `leagueAverageData` JSON, but it has no bat-speed field, so an MLB-wide mean has to come from the leaderboard data itself.
- `python -I` ignores PYTHONIOENCODING (the -E part): printing text with U+2033 crashed; use `.encode('ascii','replace').decode()`.
- Little League's current bat page ("Last Updated on July 7, 2026") changes with USA BBCOR (USA Baseball takes over the BBCOR standard in 2027; NFHS adds USABat -4/-5/-6 for 2028): the HS drop rule is a moving target.

# Catcher-view camera and batting aim: research

Written 2026-12-13. Marks: READ = seen in the source text or image; INFERRED = worked out (basis stated).
Screenshot measurements (percent of frame) were taken by eye from the downloaded images: INFERRED, plus or minus 3 points.
About 27 lookups used (a little over the 25 asked). "Search summary" means I saw it only in a search-engine summary, not on the page itself.

## Q1. Baseball games with a behind-the-plate batting camera

### MLB The Show (console)
- READ. Hitting views named in The Show 25 guides: Strike Zone, Strike Zone 2, Strike Zone 3, Strike Zone High, Strike Zone Offset, Catcher (default per search summary). ShowZone (https://showzone.gg/news/best-camera-settings-in-mlb-the-show-25) names Strike Zone, Strike Zone Offset, Strike Zone 2, Strike Zone 3 and Catcher. Push Square (https://www.pushsquare.com/guides/mlb-the-show-25-best-hitting-view-to-use-and-why) names Strike Zone, Strike Zone 3, Strike Zone High.
- Search summary only (page returned 403): Operation Sports lists also Catcher Near, Catcher Far, Fish Eye, Offset, Retro, Wide, Zoom. https://www.operationsports.com/all-batter-and-pitcher-camera-settings-in-mlb-the-show-25
- NOT FOUND: "Dynamic" and "Pitch Cam" are in no batting-camera list I read. Unconfirmed.
- READ. Push Square: Strike Zone is "a clean, clear, close-up view of the pitcher and ball trajectory"; you "see only the edges of your batter's body". Strike Zone 3 is "zoomed out quite a bit, making the pitcher's motions harder to read and the PCI slightly more fiddly to control", with "most of your batter on screen". Strike Zone High is "angled slightly higher up", "most of your batter will appear off screen". (Same Push Square URL.)
- READ. ShowZone: "the 'closer' the camera, the 'faster' the ball will appear as it approaches the plate". Catcher is "the most zoomed out camera that I could personally stand to use ... shows off more of the field". (Same ShowZone URL.)
- READ (I opened the image). Strike Zone, Show 25: camera behind the plate and a little above the zone, tilted slightly down. The zone box is a TALL rectangle, about 24% of frame width by 54% of frame height (215 x 275 px on a 900 x 506 image; box width:height = 0.78). Batter shows only as an arm and leg at the left edge. Pitcher about 11% of frame height, small, at mid-frame. Infield grass, outfielders, wall and stands visible above the zone. No catcher or umpire drawn (the camera sits where they would be). Home plate not visible.
  https://images.pushsquare.com/882457afee38b/mlb-the-show-25-best-hitting-view-to-use-and-why-2.900x.jpg
- READ (opened). Strike Zone 3, Show 25: zone box about 11% of width by 26% of height (100 x 130 px; width:height = 0.77). Full batter at left, home plate and both batter's boxes visible at the bottom. Pitcher about 5% of frame height. More field and stands.
  https://images.pushsquare.com/8e1f108ff24e6/mlb-the-show-25-best-hitting-view-to-use-and-why-3.900x.jpg
- Strike Zone High image (same article), downloaded but not opened: https://images.pushsquare.com/8b535aa3fd75e/mlb-the-show-25-best-hitting-view-to-use-and-why-4.900x.jpg
- INFERRED. In both opened Show images the drawn zone is taller than wide (about 0.77 to 0.78). None of the games I looked at draws a zone wider than tall (Baseball 9 is near square, 0.91).
- Not a batting view (ignore): the one image in the ShowZone article is a pitching camera. https://cdn.showzone.gg/payload/Screenshot%202025-03-15%20175904.png

### R.B.I. Baseball 20 (console/PC)
- READ (opened). High behind-the-plate camera: home plate and batter's-box lines sit at the bottom of the frame, the whole diamond and the outfield wall are visible. Batter large (about 75% of frame height) off to one side; pitcher tiny (about 5% of frame height) near mid-frame. No catcher or umpire. No strike-zone box: a pitch-choice ring over the infield and a swing graphic over home plate.
  - https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/821350/ss_017b3031cd9eb982dd16cb82e57dc146c6d4985b.1920x1080.jpg
  - https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/821350/ss_812a3d7dd32b06b551f4b0e00da242abd93cd913.1920x1080.jpg
  - Found through the Steam appdetails API, app 821350.

### Super Mega Baseball 4 (console/PC)
- NOT FOUND. All five Steam screenshots for app 1487210 are cinematic or celebration shots, not a batting view (opened four of five). No text read states where the batting camera sits. EA's accessibility page (search summary, not opened) says only that the reticle focal point "will widen and narrow as the ball comes closer": https://www.ea.com/able/resources/super-mega-baseball/super-mega-baseball-4

### Mobile
- Baseball 9 (READ, opened; App Store images). High behind-the-plate view; home plate and both batter's boxes at the bottom; large chibi batter at left; pitcher small at mid-frame (about 6% of frame height); full infield visible. A near-square 3x3 zone box with a ring cursor, about 10% of frame width by 20% of height (about 102 x 112 px on 1000 x 563; width:height = 0.91). Bottom tab strip CONTACT / POWER / BUNT; big READY button right; camera-swap button left.
  - https://is1-ssl.mzstatic.com/image/thumb/Purple116/v4/a5/e4/79/a5e4794b-548a-4b7a-ab5b-3425358b620a/8348f4a0-bcd6-4642-82f7-73e8dbca3888_iphone_screenshot_55_2_batter_eng.jpg/1000x563bb.jpg
  - https://is1-ssl.mzstatic.com/image/thumb/Purple126/v4/b2/04/1d/b2041de4-be46-0006-e1f6-f41ea9a18f61/6b1286ff-4618-416a-b59c-dd006ab5cdf7_iphone_screenshot_55_2_batter2_eng.jpg/1000x563bb.jpg
  - Source list: iTunes Search API (app id 1340866223). I changed the size tail "/406x228bb.jpg" to "/1000x563bb.jpg"; the server returned the larger file.
- MLB 9 Innings 26 (READ, opened). The store screenshots show a PITCHING view (camera behind the pitcher, catcher, umpire and batter ahead) and close-up cards. No batting-view screenshot found; its batting camera is NOT established. https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/76/2f/4d/762f4d39-49de-658b-56f2-955e071701d7/2796x1290_en_1.jpg/1000x500bb.jpg (iTunes id 1059665257)
- MLB Perfect Inning 26 (READ, opened): the store shot is a pitching view from behind the pitcher's shoulder (catcher with a box on it); batting view not shown. https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/31/75/a5/3175a595-7843-611f-5744-4ea8a70ad1ce/@2688x1242.png/1000x500bb.jpg
- Super Hit Baseball (iTunes id 1473199423): the one screenshot I opened is a promo card with a top-down cartoon diamond, not a catcher view. Other shots not opened. Batting camera NOT established.
- INFERRED (rough). Perspective check: in a true perspective view, the pitcher's apparent height divided by the batter's depends on camera distance behind the plate (see Q2 table). Show SZ3 and R.B.I. show about 0.07 to 0.11, which matches a camera only a few feet behind the plate.

## Q2. Real broadcast low-home / high-home cameras and scene dimensions

### Broadcast cameras
- READ. The low-home camera is a classic tight-shot position near field level behind the plate; it "gradually disappeared over the past two decades in favor of premium ballpark seating" (ESPN's Phil Orlins: "One of the biggest things missing ... was the low-home camera"). ESPN's replacement, the "Front Row Cam", is a 16 x 16 x 32 in. box that "needs to ... fit alongside the advertising signage behind home plate", using a Sony HDC-P43 camera with a Fujinon HA42x13.5 lens, shooting off a mirror. https://www.sportsvideo.org/2017/07/07/espn-debuts-front-row-cam-on-sunday-night-baseball/
- INFERRED. HA42x13.5 means a 42x zoom starting at 13.5 mm, so 13.5 to about 567 mm. On a 2/3-inch sensor (about 9.6 mm wide; the sensor size is my assumption, not stated in the article) the horizontal field of view runs from about 39 degrees (at 13.5 mm) to about 1 degree (at 567 mm). The article does not say which focal length is used for a pitch shot.
- NOT FOUND: any published camera height, distance behind plate, or percent of frame filled by the strike zone for the low-home or high-home camera. A search found only a 2017 patent that mentions cameras 5 to 6 m (16 to 20 ft) above ground (not a broadcast spec; patent page not opened: https://patents.justia.com/patent/20170111590) and TV Technology saying most directors number high-home camera two (not opened). High-home = behind and above the plate, following the ball (search summary).
- Consequence: broadcast numbers for the 3D camera cannot be taken from a published spec. They would have to be fitted from a reference frame (see the table below for what perspective alone predicts).

### Scene dimensions
- READ (MLB Official Baseball Rules 2024, rule 2.02 to 2.04, definitions). https://mktg.mlbstatic.com/mlb/official-information/2024-official-baseball-rules.pdf
  - Home plate: five-sided white rubber slab, 17-inch square with two corners cut: one 17-inch edge faces the pitcher, two adjacent sides 8 1/2 in. and two sides 12 in., point at the rear. (Text extracted with pdftotext; "8 1/2" printed as "8x inches" with a bad glyph, so the 8 1/2 comes from the standard rule, which I recognize but did not see in clean text. Mark that one number INFERRED.)
  - Pitcher's plate (rubber): 24 in. by 6 in., top surface 10 inches above the level of home plate; distance from the rubber to the rear point of home plate 60 ft 6 in. (rule 2.04).
  - Strike zone: "that area over home plate the upper limit of which is a horizontal line at the midpoint between the top of the shoulders and the top of the uniform pants, and the lower level is a line at the hollow beneath the kneecap ... determined from the batter's stance as the batter is prepared to swing at a pitched ball."
  - The rulebook gives NO numeric heights. The zone's width is the 17-inch plate edge.
- Search summary (Little League pages, not opened): 46 ft pitching distance for Major Division and below; Intermediate (50/70) 50 ft; Junior and Senior 60 ft 6 in (local option 54 ft for Junior). https://www.littleleague.org/league-officials/field-specifications . Treat as unverified until opened.
- NOT FOUND (no source read): numeric strike-zone height ranges for a 13-year-old and an adult. INFERRED planning values only, from general knowledge and NOT checked in a source: adult MLB zone roughly 1.5 to 3.5 ft above the ground (about 2 ft tall); a 13-year-old of about 5 ft 2 in would be about 14% shorter, about 1.3 to 3.0 ft. Per-pixel play data (for example MLB Statcast sz_top / sz_bot columns) would settle this.
- INFERRED. A zone about 17 in wide by about 24 in tall (adult) is taller than wide; the owner's complaint (zone wider than tall) is therefore a mismatch with the rulebook geometry from any camera that is not strongly tilted.

### What perspective alone predicts (INFERRED, simple pinhole math)
Pitcher apparent height divided by batter apparent height, camera d feet behind the rear point of the plate, pitcher 6.2 ft (mound ignored), batter 6.0 ft standing 1 ft ahead of the camera's plane to the plate:
| d (ft) | pitcher 60.5 ft | 50 ft | 46 ft |
|---|---|---|---|
| 4 | 0.08 | 0.10 | 0.10 |
| 10 | 0.16 | 0.19 | 0.20 |
| 20 | 0.27 | 0.31 | 0.33 |
| 40 | 0.42 | 0.47 | 0.49 |
These come from ratio = (6.2 / (d + pitching distance)) / (6.0 / (d + 1)); I computed them by script. Mound height and the batter's real stance offset are ignored.

## Q3. Aiming contact: PCI and touch equivalents

### MLB The Show PCI (Plate Coverage Indicator)
- READ. Setting path: Settings, Gameplay, Batting & Baserunning, Plate Coverage Indicator. "While batting, simply use the left joystick (L) to move the PCI around the strike zone. Move it to a pitch's location and swing ... The more central the PCI to the ball when contact is made, the better." Works with the Zone and Pure Analog hitting styles, not Directional. https://outsidergaming.com/mlb-the-show-pci-explained-everything-you-need-to-know/ (Show 22; secondary source)
- READ. Size: "The attribute 'Plate Vision' affects the size of the PCI, with a higher rating enlarging the PCI." A larger PCI: more likely to foul a pitch off even when the PCI is on the wrong side of the pitch, and more room for perfect grounders, liners and fly balls. Same URL. SOURCES DISAGREE: a search summary of PC Invasion (Show 24; page not opened, https://pcinvasion.com/?p=427908) said higher Vision gives a smaller PCI. Unresolved.
- Search summary only: outer rings scale with Vision, inner rings with Contact, the center marks the "perfect-perfect" spot (Twinfinite Show 21 guide, https://twinfinite.net/guides/mlb-show-21-hitting-guide-home-run/). Show 26 adds a PCI Sensitivity setting for how fast the stick moves it; players complain the PCI shrinks on hard pitches (https://www.operationsports.com/why-pci-shrinkage-isnt-changing-in-mlb-the-show-26/). Not opened.
- READ. Shape: the center can be circles, diamonds or altitude marks; "These three markings represent your 'perfect' grounder (small mark), liner (medium mark), and flyball (large mark)"; center, inner circle and outer circle can be recolored. Perfect timing with the PCI in one of the three spots gives that perfect result. Same outsidergaming URL.
- READ. PCI Anchor (Show 22): a filled white circle; pressing R3 toward one of nine zone positions anchors it; a right guess gives "even greater precision". Same URL. Search summary: in Show 25 "Ambush" hitting, a correct guess gives a bigger PCI and a more generous timing window (Operation Sports, https://operationsports.com/ambush-hitting-in-mlb-the-show-25-explained, not opened).
- INFERRED from the two opened Show 25 images: the PCI is drawn as two pairs of arcs centered on the zone. The inner (small) yellow arcs are about the width of the zone box; the outer arcs are about 2 times the box width (Strike Zone: outer arcs span about 47% of frame width against a 24% box; SZ3: about 22% against 11%). The size varies with player attributes and settings, so this is one sample, not a rule.
- Timing and placement together (search summaries of Twinfinite and Operation Sports, not opened): both matter; good placement with bad timing still mis-hits, and good timing with a badly placed PCI gives weak or no contact. No contact-quality formula or window was found in anything I read. READ in the Show 25 SZ3 image: the post-swing readout shows two separate lines, "SWING TIMING: TOO LATE" and "PCI PLACEMENT", then "CONTACT: MISSED".

### Touch-based equivalents
- READ. Baseball Hits 26 (Ares Interactive, official help): "Tap the screen to swing the bat when the pitch crosses the plate. Time your swing for the best contact - early swings pull the ball, late swings push it." No aiming control. https://aresinteractive.helpshift.com/hc/en/8-baseball-hits/faq/40-how-do-i-play-the-game/
- READ. MLB 9 Innings (Pocket Gamer, 2020): "With a tap of a button on the right side of your screen, you'll able to smack balls all over the field"; timing is "everything"; "Try to hit any pitch that's in the zone". The article does not describe aiming controls or camera (per my fetch summary; sentences quoted by that tool). https://www.pocketgamer.com/articles/083078/mlb-9-innings-baseball-20-tips-to-help-you-step-up-to-the-plate/
- READ. MLB Perfect Inning (BlueStacks, third-party): batting is "a combination of both positioning and timing"; "place your batting reticule exactly where the ball is going to be when it reaches the strike zone, while also swinging the bat at the exact moment"; misplaced cursor = miss, bad timing = probably a foul; reticle "very slightly under where the ball will pass" lifts the ball. https://www.bluestacks.com/blog/game-guides/mlb-perfect-inning/mlb-beginner-guide-en.html . It does not say which gesture moves the reticle.
- READ (image). Baseball 9: ring cursor inside a 3x3 zone box, CONTACT/POWER/BUNT selector, READY button (images in Q1). How the cursor moves by touch is not documented in anything I read (MrGuider page gave only general timing advice: https://www.mrguider.org/guides/baseball-9-guide-tips-cheats-strategy/).
- NOT FOUND: any published study or developer talk about touch-screen aiming for batting on phones.

## OPEN QUESTIONS
1. SMB4 batting camera: no screenshot or text found.
2. MLB 9 Innings and Super Hit Baseball batting-view frames: not found. Android Play Store images or YouTube frames would settle it.
3. How Baseball 9 and MLB Perfect Inning move the cursor by touch (drag, joystick, tap location).
4. Show 24+ PCI size direction vs Plate Vision (sources disagree).
5. Exact PCI size vs zone: only one sampled frame; not published.
6. Broadcast low-home and high-home height, distance, lens: no published spec found; would need a ballpark camera diagram or a fit to a real broadcast frame.
7. Numeric strike-zone heights for a 13-year-old and an adult: rulebook gives only the rule; Statcast per-batter sz_top/sz_bot or a youth height table would give numbers.
8. Little League distances: only a search summary; open the Field Specifications page to mark READ. Home plate's 8 1/2 in side is not clean in the extracted text.

## What we built from this, and what did not work (2026-12-13)
- MEASURED (view-mock, `working/view-mock/index.html`, commit a74eda0): zone size against pitcher size depends only on the camera's distance behind the plate. Both Show views fit a camera about 1.31 m behind the plate's front edge; the "wide" view is the same spot with a wider lens (zone 24-26% of view height, pitcher about 6-7%), NOT a camera further back. A camera 3.6 m back at a fitted lens gave pitcher 13.4%, far off the targets.
- DID NOT WORK: a geometry-correct but plain-shaded mock (boxes, flat light). The owner judged the look, not the camera ("the 2D canvas looked better visually but this is better fit for the camera"), and asked for a stronger model.
- DID NOT WORK: stadium stands as a painted canvas wrapped on a curved backdrop strip (Astra v1, `working/view-mock-astra/index-v1.html`, `nightPark` + `panorama`). Perspective is baked into the painting, so the side decks read as "weird wings" converging on center field. Fixed by modeling the stands as 3D geometry (v2, `index.html`).
- OBSERVED in field-level behind-home-plate photos (`working/view-mock-astra/refs/`, Wikimedia Commons, licenses in `sources.md`): beyond the outfield wall everything sits in a thin, nearly horizontal band at the horizon; light towers are the tall elements; foul-line seating shows only at the far frame edges. Owner keeps center field open with no stands.
- Accepted look (owner, bb-1446..1448): Astra 6.3 v2, live at https://just255.github.io/defensive-iq/working/view-mock-astra/index.html. Code-built in Three.js; Blender only if the result needs it.
- DID NOT WORK: judging a tap at a contact plane 5.5 ft in front of the plate (`CONTACT_IN_FRONT_FT`, carried over from the 2D prototype `working/feel-demo/index.html:313`) in a catcher's-eye camera about 1.31 m behind the plate. MEASURED in Fable's v3 build (`working/view-mock-fable/run/last.txt`): at 13U, camera A gives 5.6 px per inch there (camera B 2.6) against 14.6 in the 2D prototype, so a barrel needs a tap within about 11 px. At that moment the ball's image is still up near the pitcher, far above the plate-crossing dot the player aims at. On the owner's phone a tap about 2.3 in from the crossing read "Aim 15.3 in" and a swinging strike. Fixed in v4 (commit d8988e3; owner bb-1454): aim and timing are judged on the plate plane, the ball flies past the plate to the mitt so late swings exist, and it is hidden at the mitt (about 0.6 m from the camera it fills the zone; owner bb-1456). Tin League judges contact at the plate's front plane too (`E:/dev/tin-league/sim/field.gd:21`).

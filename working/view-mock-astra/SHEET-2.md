# Job sheet 2: Count 3D view - stadium and glove pass

Read `SHEET.md` in this folder first: it is the first job's sheet, and all of its fixed facts, constraints and proof
rules still hold. You built `index.html` in that job; this job changes ONLY the stadium (now modeled in 3D) and the pitcher's glove in it. index.html has been reset to v1.
Write only inside `E:/dev/defensive-iq/working/view-mock-astra/`. Do not touch `index-v1.html` or `shots-v1/` (they
keep the first version for reference). Do not commit.

## What the owner said about version 1 (verbatim)
- "the stadium needs some work, but the rest look pretty damn good"
- "the stands read as weird wings like you said. the diamond logos are weird. maybe have it say "The Count" (possible
  name of the game)"

"Like you said" refers to this description of v1: two big decks slant in from both sides and meet behind center
field, so they read as two wings.

## Change
0. **Model the stadium in 3D** (owner: "could it model the stadium?" - yes, do it). In v1 the stands, crowd, light
   towers and skyline are one painted canvas (`nightPark`, 3072 x 1152) wrapped on a curved strip (`panorama`), and
   the wall with its logos is a second painted strip. Replace them: seating tiers, their rails and walls, the outfield
   wall and the light towers (poles, lamp banks) become real Three.js geometry placed at real distances, so their
   perspective is correct from both presets and at every Camera-slider setting. The crowd may be a texture painted
   ON the 3D tiers, and only the far skyline and sky may stay a painted backdrop. Keep the light from the towers
   believable (glowing lamp banks and the night mood v1 had). Keep phone frame rate in mind: modest geometry,
   merged or instanced where it repeats.
1. **Stands:** the two decks now slant in from the sides toward center field and read as two wings. Fix that shape
   so each side reads as believable ballpark seating seen from a catcher's eye. **Keep center field OPEN with no
   stands, as in v1** - owner: "I like the open center field (without the stands) so that isn't the issue". The
   skyline seen through the gap may stay. How you shape the side stands (tiers, heights, how they end at the open
   center) is your craft call; check it from both camera presets and at every level.
   **Look at the reference photos first** (owner: "look at stadium seating from this view ... as a reference"). They
   are in `refs/` (sources and licenses in `refs/sources.md`; open each image). The useful ones, all taken from
   behind home plate at or near field level:
   - `refs/ref-5-home-plate-view-of-new-britain-stadium-s.jpg` (day, minor-league park)
   - `refs/ref-6-jokermarchant-behind-home-plate-jpg.jpg` (day, spring-training park, light towers, batter's eye)
   - `refs/ref-1-blue-sox-swamp-bats-behind-hp1-jpg.jpg` (NIGHT, lights on - the closest to our mood)
   - The game frame from MLB The Show's "Strike Zone" view, linked in `../../docs/research/catcher-cam-and-aiming.md`
     (Q1, MLB The Show) - same camera as our preset A.
   What the orchestrator saw in them (check it yourself): from a low behind-the-plate camera, everything beyond the
   outfield wall sits in a THIN, nearly HORIZONTAL band at the horizon - wall, ad boards, low bleachers or
   pavilions, trees - and the light towers are the tall vertical elements. Seating along the foul lines is mostly
   beside or behind the camera, so it shows only at the far left and right edges of the frame, close and large,
   not as tall decks rising toward center field. Match what the photos show, at night.
2. **Wall logos:** remove the diamond logos. The outfield wall reads "THE COUNT" instead (one or more placements, your
   call), legible but not louder than the pitcher.

3. **Pitcher's glove:** owner: "the pitchers glove is also very weird". Make it read as a real fielder's glove on
   the right-handed pitcher's LEFT hand (facing the catcher, that is the SCREEN-RIGHT side) in the set position, seen from the catcher: the back of the glove, fingers pointing up, webbing, the throwing hand
   tucked into it at the chest. Check it at preset A, where the pitcher is largest, with a close-up crop screenshot
   `shots/glove-closeup.png`.

## Unchanged (do not alter)
The field, grass, dirt, chalk, plate, zone, pitcher (except the glove), batter, fielders, both camera presets and their lens fitting,
the Camera panel and its readout, the Ready pitch and Slow x4, and the page shell. If the stadium change moves the
horizon readout, say by how much.

## Proof
Same screenshot set as SHEET.md into `shots/` (overwrite), opened and looked at by you, console clean.
Report: what changed, the readout table again, and anything the owner should decide.

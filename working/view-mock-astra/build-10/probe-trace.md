# Tap to Contact.resolve: the input path (build-10 count-probe)

Read at `working/view-mock-astra/index.html`, 7221 lines, 2026-12-14. Each file:line below was printed with
`awk 'NR==n' index.html`. The sheet's approximate lines were off for two of them: `swingAt` is at 6506 (not ~6010) and
`makePitch` at 6456 (not ~6470). `Contact.resolve` is at 1407-1440, as the sheet said.

## 1. Which element gets the touch

- The game view is `<canvas id="field">` (`index.html:334`), `canvas` in the script (`index.html:4797`). Its CSS has
  `touch-action: none` (`index.html:120`), so a touch is not taken over for scrolling or zooming.
- The overlay canvas above it (`index.html:335`) has `pointer-events: none` (`index.html:188`), so touches go through
  it to the field.
- The only swing listener is `canvas.addEventListener('pointerdown',handlePointer)` (`index.html:7185`). A touch
  outside the field canvas (on the buttons below it, the page margin or off screen) never reaches `handlePointer`.
  Measured: on a 390x844 phone the field box is about [13, 110, 364 x 479] CSS px, so the bottom edge of the field is
  at about y 589 (`probe-results.txt`, "Field canvas boxes"). The swing view does not fill the screen.

## 2. handlePointer (`index.html:6942-6962`): when and where

- Gate (`index.html:6944`): primary pointer, button 0, phase `flight`, no swing yet, and the camera is not in look mode.
  One swing per pitch. Later taps do nothing.
- **When:** `pointerTime(event)` (`index.html:6538-6542`) is `event.timeStamp`. That is the input's own time, not when
  the handler runs. (A stamp above 1e12 is treated as epoch time, `index.html:6541`.) A tap before `pitch.releaseAt` or at or after
  `releaseAt + (flightMs + LATE_TAP_MS) * stretch` is ignored (`index.html:6946`), so it is a taken pitch and not a
  whiff. `elapsed = (time - releaseAt) / stretch` (`index.html:6947`).
  - `pitch.releaseAt` is `performance.now()` inside the frame that renders the release (`index.html:6990`). The
    ball's drawn position on every later frame is `pitchAt(pitch, now - releaseAt)` (`index.html:6995`, `:7009`).
    The drawn ball and the tap clock therefore share one zero.
- **Where:** the client point becomes NDC through the canvas's bounding box (`index.html:6948-6953`). A
  `THREE.Raycaster` is cast from the camera, and the tap point is the ray's crossing with the plane **z = 0**:
  `ray.ray.at(-origin.z / direction.z)` (`index.html:6956`). In the Count's frame z = 0 is the plate's front edge.
  `toTL` (`index.html:6476`) shifts z by `PLATE_DEPTH` (17 in, `index.html:4748`), so z = 0 is Tin League's
  `Field.FRONT_Z` = -17 in (`index.html:637`), which is the contact plane.
- **Touch area** (`index.html:6938-6941`, called at `:6957`): the plane point must lie within the drawn zone plus
  `SWING_MARGIN_ZONE_WIDTH` (0.5, `index.html:4739`) plate widths on every side. If it does not, the tap is ignored.
  This again counts as a take, not a whiff.
- `game.swing = swingAt(pitch, point, elapsed)` (`index.html:6958`).

## 3. swingAt (`index.html:6506-6511`)

- `tap = elapsedMs / 1000`. The click is `tap - Swing.swing_time(type)` (`index.html:6507`, `:6509`), and
  `Contact.resolve` adds the swing time back (`index.html:1410`). So `t_contact` is the tap's elapsed time. As the
  page's own comment says, the tap is the contact moment.
- `aim = Vec2(point.x, point.y)` (`index.html:6509`): the tap's plane point, x and y. Tin League's x and y equal the
  Count's (`index.html:6476`).
- `type` is `swingType(level)`, TL's NORMAL with the level's bat speed (`index.html:6479-6484`). The batter is
  `BATTER` = contact 50, power 50 (`index.html:4787`).

## 4. Contact.resolve (`index.html:1407-1440`)

- `at = Contact.at_plate(pitch)` (`index.html:1409`, `:1443-1446`) is the ball where its center crosses `FRONT_Z`:
  `t = path.time_at_z(FRONT_Z)`, `p`, `v`. The page's `flightMs` is `1000 * path.time_at_z(TL.Field.FRONT_Z)`
  (`index.html:6495`), and `crossing` is the same point (`fromTL(path.crossing())`). So
  `dt = elapsed/1000 - flightMs/1000` (`index.html:1411`). It is exactly the tap's offset from the plate time.
- `d = meet_offset(at.p, at.v, aim, dt, attack)` (`index.html:1413`, `:1450-1455`):
  `d_x = (p.x - aim.x) + dt*v.x` and `d_y = (p.y - aim.y) + dt*(v.y + tan(attack)*v.z)`. The aim is compared with the
  crossing point. The `dt` terms move the ball along a straight line from the crossing.
- `reach = Swing.disc_radius(type, batter) + Bat.BALL_R` (`index.html:1414`). With disc_in 4.5 (`index.html:1174`)
  scaled by `0.85 + 0.30 * 50/99` (`index.html:1184-1186`, `RATING_MAX` 99 at `:1159`), plus 0.037 m
  (`index.html:600`), reach is 0.1515 m = **5.963 in**. The probe measured 5.963 in (`probe-results.txt`).
- Whiff test (`index.html:1420`): `|dt| > 0.060` (`TIMING_WINDOW`, `index.html:1389`) or `|d| > reach`.

## 5. The ideal tap, and why only one reading fits

The tap's 3D point is the ray's crossing with z = 0. The ball's contact point is its center's crossing with the same
plane (FRONT_Z). The two meet when the tap's screen point is `screen(pitch.crossing)` (`index.html:6839-6842`, the same
`camera` and the same canvas size: `viewWidth/viewHeight` come from the canvas's bounding box in `resize`,
`index.html:7093-7101`) and `event.timeStamp = releaseAt + flightMs`. At that time the drawn ball is at
`pitchAt(flightMs)`, which is the crossing (`index.html:6502`, `:7009`). So "where the ball reaches the contact point"
and "the ball's projected screen position at that moment" are the same point. Then dt = 0, aim = crossing, d = 0, and
the result is contact. The code does not leave two readings open.

## 6. Key finding: where the tap lands in 3D compared with where the ball is

The tap is always mapped onto the plane z = 0. It is never mapped to the ball's depth. A tap on the ball as it is
drawn **at any moment other than the crossing** lands where the camera ray through the ball meets z = 0, not where the
ball is or will be.

- Camera A is only `back` = 1.3 m behind the front edge (1.1 m for Youth, `index.html:7140`, `:7067`). A ball still
  0.26 m in front of the plane (13U, 10 ms early) is drawn on a ray that meets z = 0 about 0.13 m (5 in) from the
  crossing. For example, 13U pitch 0: the drawn ball at -10 ms is at (0.214, 0.358, -0.262), the tap plane point is
  (0.178, 0.434, 0), and the crossing is (0.220, 0.311, 0).
- Near the plate the drawn ball moves about 4 CSS px per ms on screen in camera A, about one ball diameter (37 px)
  every 9 ms. A tap on the visible ball 20 ms early lands about 9 in off and misses on distance. A tap on the visible
  ball 10 ms or more late lands below the field canvas, so no swing happens at all.
- The "follow" rows in `probe-results.txt` measure this across all the pitches.

## 7. Suspicions (not fixes; not changed)

- **The plane mapping punishes tapping where the ball is drawn** (`index.html:6956`, `:6509`). Contact is generous
  around the crossing (5.96 in reach, ±60 ms), but a player who taps on the ball they see is judged by where that ray
  meets z = 0. In camera A that point runs off at about 0.4 in per ms near the plate. This is the strongest candidate
  for the owner's "whiffs at everything". It is a suspicion: the probe cannot see where a real thumb lands relative
  to the drawn ball.
- **Late taps on the drawn ball fall below the field canvas** (`index.html:334`, `:7185`). After the crossing, the
  camera-A ball leaves the bottom of the 479 px field within about 10 ms, onto the controls below it, and a touch
  there is not a swing. Low pitches cross near that edge, so "down" screen offsets of 2 D or more often miss the
  canvas.
- **Late edge:** `handlePointer` ignores `elapsed >= flightMs + 60` (`index.html:6946`), while `Contact.resolve`
  accepts `|dt| <= 0.060` (`index.html:1420`). A tap exactly 60 ms late is a take, while one exactly 60 ms early is a
  swing. This is minor, and it is not the whiff cause.
- Not measured here: the display's latency (from the frame's rAF time to the light on the screen). The player sees
  the ball one or more frames after the time `pitchAt` drew it for. That makes a reactive tap late in time, and, by
  the point above, also off in position if the player taps where the ball is seen.

# B2 DONE - SHEET-7 (sheet-B2 v6, the B2 successor), 2026-12-14

- `shoot.mjs` sha256 at the end: f6979ffd5b6a3c703c89ed8a433048ccbf22dc76f73550ac3d49b07c982f1de3
  (v5 at start 0aa92fbb..., kept as `.proof-7/b2_shoot-v5.mjs`; LF only before and after).
- `index.html` sha256 at the start and at the end: ee79fe68ac168bda8e4864059b7680ccfb9d9be1334188f0163d01de63a8ca0c.

## What changed in shoot.mjs (v6 items 1-2 only)
- `rigView`: `const R13_GATE_Y = 1` (cited to the R13 ruling); one pitch loop over two sets, GATED x
  {-maxX,-1.2,-1,-.8,0,1,+maxX} x y {-1,-.8,0,+1} (84) and the corner x {-maxX,-1.2,-1,-.8} x y {-1.1,-1.2,-1.4,-maxY}
  (48). `R13` gates the gated ball px, the zone px over both sets and the errors; new reported `R13corner` row per
  level and size (its row object also carries the worst corner frame for the shot).
- `swingRig`: `group` returns its rows; the HS 390x844 `R13corner` worst frame is composed (view A, normal render)
  and shot to `.proof-7/b2_r13-corner.png`; `rigCompose` gained an optional `at` ({type, x, y, ms}) for that frame.
- `rigHelpers`: the setViewOffset crop is replaced by a close `PerspectiveCamera(35, 1, .01, 20)` from `CROP_DIRS`
  (CLOSE_M .9 x body scale), `handsSight()` (the Raycaster visibility test) and `handsCrop(i)`; `screen` dropped from
  its destructure (no longer used there). Node's `crops(group, frames)` picks one direction per group.

## Runs (final file f6979ffd...)
- `build-7/b2_swing-rig-v6-3.txt` and `-4.txt`: 78 [PASS], 0 [FAIL], `Console errors: 0`, exit 0 each. Rows identical
  except R3live, R7 (live wall ms) and R16 (live largest clip t after the tap: 0.9219 vs 0.9072 s, frame-timed).
  Earlier runs on efa65b85... (the same code before a one-word comment fix): `-1.txt`, `-2.txt`, same result; `-2`
  vs `-4` differ in the same 3 live rows only.
- `build-7/b2_swing-v6-2.txt` (`node shoot.mjs swing`): 6 x `[PASS] R16live`, `Console errors: 0`, exit 0 (first try).
- `build-7/b2_physics-v6-2.txt` (`physics follow batter B-13u`): `CONTACT: 72/72 passed`, `PHYSICS: PASS 725/725`,
  `PLAY: PASS 85`, `Follow: PASS`, 0 [FAIL], `Console errors: 0`, exit 0.
- `build-7/b2_pitcher-v6-1.txt` (`node .proof-7/b2_pitcher.mjs ..`): `[PASS] R19 4 of 4 hashes equal`, exit 0.
- Visibility test fires: a mutant (`false&&` in front of the direction finder) printed every direction,
  `dir (-1, 0.3, 0), right hidden, left visible` on tophand, snap 97 and 98, `[FAIL] crops tophand/snap/follow`,
  exit 1 (`build-7/b2_swing-rig-mutant-sight.txt`); restored, hash back to efa65b85....

## Crop directions chosen (run 4)
- tophand (contact frame): dir (1, 0.3, 0), right visible, left visible
- snap (clip frames 97, 98): dir (1, 0.3, 0) for both, right visible, left visible on each
- follow (clip 1.0 s): dir (1, 0.3, 0), right visible, left visible

## R3 / R7 live numbers (run 4)
- R3 pure: worst tap to the contact pose 49.070 ms (gate 50 ms). R3live: 149.0 wall ms (pose-call gaps 36.5, 121.5,
  8.6 ms). R7: stretch 4, 179.4 wall ms (expected 133.3 +- 105.0 ms), Slow back off.

## Every [PASS]/[FAIL] line of the second counted swing-rig run (`build-7/b2_swing-rig-v6-4.txt`)
The R9g table (cm, rows y -2/3, 0, +2/3) and the R12 released-frame lists are the R9g and R12 rows; the R13 and
R13corner rows are per size and level.
```
[PASS] R1 load margin 100.000 ms (LOAD_LEAD_S 100.0 ms); f(RELEASE) 0.675000, SWING_LOAD 0.675000
[PASS] R2 f(LOAD_START-.001) 0.000000, f(LOAD_START+.3) 0.300000
[PASS] R3 worst tap to the contact pose 49.070 ms (on time, phase 1; gate 50 ms)
[PASS] R4 f(tap+WHIP_S+0.2)-f(tap+WHIP_S) is off 0.2 s by at most 2.78e-16 over 5 taps
[PASS] R5 f(RELEASE+2) 0.675000
[PASS] R8 0 violations in 19755 steps (largest step allowed 2.300e-2 s)
[PASS] R12u-a pole along the arm, the dir x UP fallback: elbow (0.1873, 0.0000, -0.2344)
[PASS] R12u-b arm and pole straight up, the dir x RIGHT fallback: elbow (0.0000, 0.2344, -0.1873)
[PASS] R12u-c target on the shoulder: elbow (0.0000, -0.3000, 0.0000), expected (0, -0.3, 0)
[PASS] R1live first pose call after the release: clip t 0.675000
[PASS] R5live last pose call when review opens: clip t 0.675000
[PASS] R6 nextAtBat: pose call clip t 0.000000
[PASS] R6 startPitch: first frame pose call clip t 0.000000
[PASS] R3live tap to the first contact pose 149.0 wall ms (pose-call gaps 36.5, 121.5, 8.6 ms), reported
[PASS] R7 stretch 4, tap to the first contact pose 179.4 wall ms (pose-call gaps 42.6, 31.8, 38.0, 105.0, 32.3 ms); expected 133.3 +- 105.0 ms; Slow back off: false
[PASS] R16pre tapped 115 ms early: contact kind swinging_strike
[PASS] R16 largest pose-call clip t after the tap 0.9072 s (SWING_CONTACT 0.7667 s)
[PASS] R9 youth: sweet spot to the middle ball 0.053 m
[PASS] R9g youth cm, rows y -2/3, 0, +2/3, columns x -2/3, 0, +2/3: 17.5 10.0 17.5 | 15.3 5.3 15.3 | 25.2 20.7 25.2 (reported)
[PASS] R10 youth: bat -42.0 deg (VBA_LEAGUE -32.2 +- 15)
[PASS] R11 youth: bottom knuckles to the bat axis at clip t 0.0000 / 0.3000 / 0.6750 / 0.7208 / 0.7667 / 1.0000 / 1.2667: 0.0000 0.0000 0.0000 0.0000 0.0000 0.0000 0.0000 m
[PASS] R12 youth: top knuckles to the bat axis, frames 0-92, worst 0.0000 m at 90 (largest reach 0.945, TOP_HAND_MAX_REACH 0.97); released frame:m 97:0.010 101:0.011 102:0.017 103:0.017 104:0.028 105:0.040 106:0.056 107:0.069 108:0.081 109:0.090 110:0.096 111:0.099 112:0.101 113:0.102 114:0.104 115:0.103 116:0.102 117:0.101 118:0.101 119:0.102 120:0.105 121:0.110 122:0.116
[PASS] R12i youth: a repeated pose turns the top arm at most 1.00e-3 rad (frame 0)
[PASS] R12r youth: 23 released, worst released vs clip 7.69e-4 rad; 130 driven, worst off the axis 1.23e-7 m; violations 0
[PASS] R12p youth: elbow on the hip side on 130 of 130 driven frames, min 1.988e-2 m^2
[PASS] R15 youth: Changeup 52.8 mph tapped last, the swing ends at 2.788 s of pitch clock, the pitcher's clip at 3.950 s (margin 1.162 s)
[PASS] R9 13u: sweet spot to the middle ball 0.042 m
[PASS] R9g 13u cm, rows y -2/3, 0, +2/3, columns x -2/3, 0, +2/3: 19.2 12.8 19.2 | 15.0 4.2 15.0 | 25.6 21.2 25.6 (reported)
[PASS] R10 13u: bat -42.0 deg (VBA_LEAGUE -32.2 +- 15)
[PASS] R11 13u: bottom knuckles to the bat axis at clip t 0.0000 / 0.3000 / 0.6750 / 0.7208 / 0.7667 / 1.0000 / 1.2667: 0.0000 0.0000 0.0000 0.0000 0.0000 0.0000 0.0000 m
[PASS] R12 13u: top knuckles to the bat axis, frames 0-92, worst 0.0000 m at 90 (largest reach 0.945, TOP_HAND_MAX_REACH 0.97); released frame:m 97:0.011 101:0.012 102:0.018 103:0.018 104:0.030 105:0.044 106:0.060 107:0.075 108:0.088 109:0.098 110:0.104 111:0.107 112:0.110 113:0.111 114:0.113 115:0.112 116:0.110 117:0.109 118:0.109 119:0.111 120:0.114 121:0.120 122:0.126
[PASS] R12i 13u: a repeated pose turns the top arm at most 1.00e-3 rad (frame 0)
[PASS] R12r 13u: 23 released, worst released vs clip 7.69e-4 rad; 130 driven, worst off the axis 1.33e-7 m; violations 0
[PASS] R12p 13u: elbow on the hip side on 130 of 130 driven frames, min 2.347e-2 m^2
[PASS] R15 13u: Curveball 53.3 mph tapped last, the swing ends at 2.931 s of pitch clock, the pitcher's clip at 3.950 s (margin 1.019 s)
[PASS] R9 hs: sweet spot to the middle ball 0.030 m
[PASS] R9g hs cm, rows y -2/3, 0, +2/3, columns x -2/3, 0, +2/3: 22.0 16.6 22.0 | 14.7 3.0 14.7 | 26.9 22.7 26.9 (reported)
[PASS] R10 hs: bat -42.0 deg (VBA_LEAGUE -32.2 +- 15)
[PASS] R11 hs: bottom knuckles to the bat axis at clip t 0.0000 / 0.3000 / 0.6750 / 0.7208 / 0.7667 / 1.0000 / 1.2667: 0.0000 0.0000 0.0000 0.0000 0.0000 0.0000 0.0000 m
[PASS] R12 hs: top knuckles to the bat axis, frames 0-92, worst 0.0000 m at 90 (largest reach 0.945, TOP_HAND_MAX_REACH 0.97); released frame:m 97:0.012 101:0.014 102:0.020 103:0.020 104:0.033 105:0.048 106:0.067 107:0.083 108:0.097 109:0.108 110:0.115 111:0.119 112:0.121 113:0.123 114:0.124 115:0.124 116:0.122 117:0.121 118:0.121 119:0.122 120:0.126 121:0.132 122:0.139
[PASS] R12i hs: a repeated pose turns the top arm at most 1.00e-3 rad (frame 0)
[PASS] R12r hs: 23 released, worst released vs clip 7.69e-4 rad; 130 driven, worst off the axis 1.47e-7 m; violations 0
[PASS] R12p hs: elbow on the hip side on 130 of 130 driven frames, min 2.863e-2 m^2
[PASS] R15 hs: Curveball 66.8 mph tapped last, the swing ends at 2.771 s of pitch clock, the pitcher's clip at 3.950 s (margin 1.179 s)
[PASS] R9 mlb: sweet spot to the middle ball 0.039 m
[PASS] R9g mlb cm, rows y -2/3, 0, +2/3, columns x -2/3, 0, +2/3: 21.8 16.4 21.8 | 14.9 3.9 14.9 | 28.2 24.3 28.2 (reported)
[PASS] R10 mlb: bat -42.0 deg (VBA_LEAGUE -32.2 +- 15)
[PASS] R11 mlb: bottom knuckles to the bat axis at clip t 0.0000 / 0.3000 / 0.6750 / 0.7208 / 0.7667 / 1.0000 / 1.2667: 0.0000 0.0000 0.0000 0.0000 0.0000 0.0000 0.0000 m
[PASS] R12 mlb: top knuckles to the bat axis, frames 0-92, worst 0.0000 m at 90 (largest reach 0.945, TOP_HAND_MAX_REACH 0.97); released frame:m 97:0.013 101:0.014 102:0.021 103:0.021 104:0.035 105:0.051 106:0.070 107:0.087 108:0.102 109:0.113 110:0.120 111:0.124 112:0.127 113:0.128 114:0.130 115:0.129 116:0.127 117:0.126 118:0.126 119:0.128 120:0.132 121:0.138 122:0.145
[PASS] R12i mlb: a repeated pose turns the top arm at most 1.00e-3 rad (frame 0)
[PASS] R12r mlb: 23 released, worst released vs clip 7.69e-4 rad; 130 driven, worst off the axis 1.54e-7 m; violations 0
[PASS] R12p mlb: elbow on the hip side on 130 of 130 driven frames, min 3.123e-2 m^2
[PASS] R15 mlb: Curveball 77.2 mph tapped last, the swing ends at 2.689 s of pitch clock, the pitcher's clip at 3.950 s (margin 1.261 s)
[PASS] R13 390x844 youth: 132 pitches (84 gated |y| <= 1), 5324 frames (211 rendered; batter box x 0-255, y 797-957): gated ball px hidden worst 0, zone px hidden worst 0 of 9830
[PASS] R13corner 390x844 youth, reported: -1.36,-1.4: worst 1803 px (Curveball), hidden frames -59.8..6.8 ms from the plate; -1.36,-1.67: worst 5078 px (Fastball), hidden frames -76.8..6.5 ms from the plate; -1.2,-1.4: worst 1941 px (Changeup), hidden frames -43.2..12.7 ms from the plate; -1.2,-1.67: worst 6875 px (Changeup), hidden frames -60.1..12.6 ms from the plate; -1,-1.4: worst 3847 px (Fastball), hidden frames -26.5..12.7 ms from the plate; -1,-1.67: worst 7702 px (Curveball), hidden frames -60.2..23.2 ms from the plate; -0.8,-1.4: worst 4829 px (Fastball), hidden frames -9.8..21.1 ms from the plate; -0.8,-1.67: worst 11292 px (Fastball), hidden frames -26.8..23.2 ms from the plate
[PASS] R13whip 390x844 youth, reported: 25%: ball 0 px, zone 290 px; 50%: ball 0 px, zone 1366 px; 75%: ball 0 px, zone 1367 px; 100%: ball 0 px, zone 444 px
[PASS] R13 390x844 13u: 132 pitches (84 gated |y| <= 1), 5984 frames (191 rendered; batter box x 0-225, y 793-957): gated ball px hidden worst 0, zone px hidden worst 0 of 8920
[PASS] R13corner 390x844 13u, reported: -1.36,-1.4: worst 2580 px (Fastball), hidden frames -55.5..11.2 ms from the plate; -1.36,-1.67: worst 5550 px (Fastball), hidden frames -55.9..10.8 ms from the plate; -1.2,-1.4: worst 1879 px (Fastball), hidden frames -38.8..16.5 ms from the plate; -1.2,-1.67: worst 7050 px (Curveball), hidden frames -55.9..16.2 ms from the plate; -1,-1.4: worst 2057 px (Changeup), hidden frames -22.2..19.1 ms from the plate; -1,-1.67: worst 8895 px (Changeup), hidden frames -39.2..27.4 ms from the plate; -0.8,-1.4: worst 743 px (Changeup), hidden frames -5.5..16.4 ms from the plate; -0.8,-1.67: worst 9505 px (Changeup), hidden frames -5.9..49.5 ms from the plate
[PASS] R13whip 390x844 13u, reported: 25%: ball 0 px, zone 0 px; 50%: ball 0 px, zone 1981 px; 75%: ball 0 px, zone 618 px; 100%: ball 0 px, zone 283 px
[PASS] R13 390x844 hs: 132 pitches (84 gated |y| <= 1), 4840 frames (198 rendered; batter box x 0-232, y 715-954): gated ball px hidden worst 0, zone px hidden worst 0 of 8808
[PASS] R13corner 390x844 hs, reported: -1.36,-1.2: worst 1067 px (Curveball), hidden frames -27.9..14.0 ms from the plate; -1.36,-1.4: worst 4776 px (Curveball), hidden frames -28.0..14.0 ms from the plate; -1.36,-1.67: worst 4861 px (Curveball), hidden frames -44.8..13.9 ms from the plate; -1.2,-1.1: worst 219 px (Fastball), hidden frames 14.1..14.1 ms from the plate; -1.2,-1.2: worst 2146 px (Fastball), hidden frames 5.5..14.1 ms from the plate; -1.2,-1.4: worst 5371 px (Changeup), hidden frames -28.0..22.0 ms from the plate; -1.2,-1.67: worst 4852 px (Curveball), hidden frames -28.1..14.1 ms from the plate; -1,-1.1: worst 760 px (Fastball), hidden frames 14.1..14.1 ms from the plate; -1,-1.2: worst 4501 px (Fastball), hidden frames 14.0..14.1 ms from the plate; -1,-1.4: worst 9192 px (Fastball), hidden frames -11.3..14.1 ms from the plate; -1,-1.67: worst 5557 px (Changeup), hidden frames -11.5..14.1 ms from the plate; -0.8,-1.2: worst 1622 px (Fastball), hidden frames 14.0..14.1 ms from the plate; -0.8,-1.4: worst 6559 px (Changeup), hidden frames -2.7..14.1 ms from the plate; -0.8,-1.67: worst 7500 px (Changeup), hidden frames -11.5..14.0 ms from the plate
[PASS] R13whip 390x844 hs, reported: 25%: ball 0 px, zone 0 px; 50%: ball 0 px, zone 2357 px; 75%: ball 0 px, zone 1082 px; 100%: ball 0 px, zone 327 px
[PASS] R13 390x844 mlb: 132 pitches (84 gated |y| <= 1), 4268 frames (141 rendered; batter box x 0-220, y 735-957): gated ball px hidden worst 0, zone px hidden worst 0 of 8292
[PASS] R13corner 390x844 mlb, reported: -1.36,-1.4: worst 5005 px (Changeup), hidden frames -12.0..7.0 ms from the plate; -1.36,-1.67: worst 5502 px (Changeup), hidden frames -12.1..7.0 ms from the plate; -1.2,-1.2: worst 279 px (Fastball), hidden frames 14.3..14.3 ms from the plate; -1.2,-1.4: worst 3580 px (Changeup), hidden frames -12.0..14.3 ms from the plate; -1.2,-1.67: worst 5455 px (Changeup), hidden frames -12.1..14.3 ms from the plate; -1,-1.2: worst 583 px (Fastball), hidden frames 14.3..14.3 ms from the plate; -1,-1.4: worst 8570 px (Fastball), hidden frames -2.4..57.0 ms from the plate; -1,-1.67: worst 5407 px (Changeup), hidden frames -12.1..54.6 ms from the plate; -0.8,-1.2: worst 19 px (Fastball), hidden frames 14.3..14.3 ms from the plate; -0.8,-1.4: worst 1569 px (Changeup), hidden frames 4.6..57.0 ms from the plate; -0.8,-1.67: worst 4739 px (Changeup), hidden frames 4.6..14.3 ms from the plate; -1.36,-1.2: worst 366 px (Changeup), hidden frames 7.0..7.0 ms from the plate
[PASS] R13whip 390x844 mlb, reported: 25%: ball 0 px, zone 0 px; 50%: ball 0 px, zone 2103 px; 75%: ball 0 px, zone 894 px; 100%: ball 0 px, zone 317 px
[PASS] R13 412x915 youth: 132 pitches (84 gated |y| <= 1), 5324 frames (503 rendered; batter box x 0-270, y 712-1015): gated ball px hidden worst 0, zone px hidden worst 0 of 9816
[PASS] R13corner 412x915 youth, reported: -1.36,-1.4: worst 2040 px (Curveball), hidden frames -59.8..6.8 ms from the plate; -1.36,-1.67: worst 5705 px (Fastball), hidden frames -76.8..6.5 ms from the plate; -1.2,-1.4: worst 2191 px (Changeup), hidden frames -43.2..12.7 ms from the plate; -1.2,-1.67: worst 7730 px (Changeup), hidden frames -60.1..12.6 ms from the plate; -1,-1.4: worst 4323 px (Fastball), hidden frames -26.5..12.7 ms from the plate; -1,-1.67: worst 8649 px (Curveball), hidden frames -60.2..23.2 ms from the plate; -0.8,-1.4: worst 5428 px (Fastball), hidden frames -9.8..21.1 ms from the plate; -0.8,-1.67: worst 12696 px (Fastball), hidden frames -26.8..23.2 ms from the plate
[PASS] R13whip 412x915 youth, reported: 25%: ball 0 px, zone 294 px; 50%: ball 0 px, zone 1312 px; 75%: ball 0 px, zone 1304 px; 100%: ball 0 px, zone 360 px
[PASS] R13 412x915 13u: 132 pitches (84 gated |y| <= 1), 5984 frames (190 rendered; batter box x 0-238, y 840-1015): gated ball px hidden worst 0, zone px hidden worst 0 of 9605
[PASS] R13corner 412x915 13u, reported: -1.36,-1.4: worst 2898 px (Fastball), hidden frames -55.5..11.2 ms from the plate; -1.36,-1.67: worst 6242 px (Fastball), hidden frames -55.9..10.8 ms from the plate; -1.2,-1.4: worst 2116 px (Fastball), hidden frames -38.8..16.5 ms from the plate; -1.2,-1.67: worst 7921 px (Curveball), hidden frames -55.9..16.2 ms from the plate; -1,-1.4: worst 2312 px (Changeup), hidden frames -22.2..16.5 ms from the plate; -1,-1.67: worst 10003 px (Changeup), hidden frames -39.2..18.9 ms from the plate; -0.8,-1.4: worst 846 px (Changeup), hidden frames -5.5..16.4 ms from the plate; -0.8,-1.67: worst 10686 px (Changeup), hidden frames -5.9..18.9 ms from the plate
[PASS] R13whip 412x915 13u, reported: 25%: ball 0 px, zone 0 px; 50%: ball 0 px, zone 2089 px; 75%: ball 0 px, zone 708 px; 100%: ball 0 px, zone 321 px
[PASS] R13 412x915 hs: 132 pitches (84 gated |y| <= 1), 4840 frames (197 rendered; batter box x 0-246, y 759-1012): gated ball px hidden worst 0, zone px hidden worst 0 of 9275
[PASS] R13corner 412x915 hs, reported: -1.36,-1.2: worst 1201 px (Curveball), hidden frames -27.9..14.0 ms from the plate; -1.36,-1.4: worst 5371 px (Curveball), hidden frames -28.0..14.0 ms from the plate; -1.36,-1.67: worst 5466 px (Curveball), hidden frames -44.8..13.9 ms from the plate; -1.2,-1.1: worst 247 px (Fastball), hidden frames 14.1..14.1 ms from the plate; -1.2,-1.2: worst 2410 px (Fastball), hidden frames -11.2..14.1 ms from the plate; -1.2,-1.4: worst 6035 px (Changeup), hidden frames -28.0..22.0 ms from the plate; -1.2,-1.67: worst 5446 px (Curveball), hidden frames -28.1..14.1 ms from the plate; -1,-1.1: worst 851 px (Fastball), hidden frames 14.1..14.1 ms from the plate; -1,-1.2: worst 5058 px (Fastball), hidden frames 14.0..14.1 ms from the plate; -1,-1.4: worst 10332 px (Fastball), hidden frames -11.3..14.1 ms from the plate; -1,-1.67: worst 6239 px (Changeup), hidden frames -11.5..14.1 ms from the plate; -0.8,-1.2: worst 1827 px (Fastball), hidden frames 14.0..14.1 ms from the plate; -0.8,-1.4: worst 7376 px (Changeup), hidden frames -2.7..14.1 ms from the plate; -0.8,-1.67: worst 8434 px (Changeup), hidden frames -11.5..14.0 ms from the plate
[PASS] R13whip 412x915 hs, reported: 25%: ball 0 px, zone 0 px; 50%: ball 0 px, zone 2474 px; 75%: ball 0 px, zone 1132 px; 100%: ball 0 px, zone 414 px
[PASS] R13 412x915 mlb: 132 pitches (84 gated |y| <= 1), 4268 frames (138 rendered; batter box x 0-234, y 780-1015): gated ball px hidden worst 0, zone px hidden worst 0 of 8781
[PASS] R13corner 412x915 mlb, reported: -1.36,-1.4: worst 5629 px (Changeup), hidden frames -12.0..7.0 ms from the plate; -1.36,-1.67: worst 6186 px (Changeup), hidden frames -12.1..7.0 ms from the plate; -1.2,-1.2: worst 305 px (Fastball), hidden frames 14.3..14.3 ms from the plate; -1.2,-1.4: worst 4033 px (Changeup), hidden frames -12.0..14.3 ms from the plate; -1.2,-1.67: worst 6127 px (Changeup), hidden frames -12.1..14.3 ms from the plate; -1,-1.2: worst 647 px (Fastball), hidden frames 14.3..14.3 ms from the plate; -1,-1.4: worst 9639 px (Fastball), hidden frames -2.4..14.3 ms from the plate; -1,-1.67: worst 6077 px (Changeup), hidden frames -12.1..57.0 ms from the plate; -0.8,-1.2: worst 17 px (Fastball), hidden frames 14.3..14.3 ms from the plate; -0.8,-1.4: worst 1766 px (Changeup), hidden frames 4.6..57.0 ms from the plate; -1.36,-1.2: worst 412 px (Changeup), hidden frames 7.0..7.0 ms from the plate; -0.8,-1.67: worst 5315 px (Changeup), hidden frames 4.6..6.9 ms from the plate
[PASS] R13whip 412x915 mlb, reported: 25%: ball 0 px, zone 0 px; 50%: ball 0 px, zone 2239 px; 75%: ball 0 px, zone 1036 px; 100%: ball 0 px, zone 392 px
[PASS] R14 counts 1, 1, 0, 0, 1, 0 (expected 1, 1, 0, 0, 1, 0; pitching-alt found 1 time(s))
```

## Shots (looked at after run 2; runs 3-4 rewrote them from the same deterministic compose)
- `shots/swing-stance.png` (HS, view B, ready): the batter at the left edge in the stance, oxblood jersey, white
  pants with the cloth thigh/knee forms, navy socks, navy cleat on the dirt. The bat and both hands are ABOVE the frame
  (only the upper arm and helmet brim show), so "bat in both hands" cannot be read here.
- vs `shots-v6/B-13u.png` (13U, v6 batter): v6 shows straight white trousers and the bat with both hands over the
  shoulder in frame; v7's batter is larger and nearer, the trousers have the pitcher's cloth forms (bulged thigh and
  knee, a cuff over the sock) and the hands/bat sit out of frame.
- `shots/swing-load.png` (HS, view B, at the release): both gloves together on the handle at chest height in front of
  the jersey, the bat laid back low toward the camera (barrel to the lower left); the top (right) elbow sits low,
  under the hands at about belt-to-chest height, tucked in front of the body. Pants show the oxblood side stripe.
- `shots/swing-contact.png` (composed, view B): both gloves on the handle at the front shoulder, the bat across the
  zone, the ball marker on the barrel near its middle: ball on the bat. Pants: cloth forms with the oxblood stripe.
- `shots/swing-follow.png` (clip 1.0 s, view B): body rotated through, helmet and back to camera; hands and bat are
  out of the frame (as the sheet said).
- `shots/swing-hold.png` (no tap, ball at the crossing): the batter held in the load pose (gloves on the bat at chest,
  bat back); the ball marker in mid-zone, not on the bat.
- `shots/swing-contact-a.png` (view A, composed): both gloves at the top-left edge on the handle, the bat diagonal
  into the zone, the ball touching the barrel: ball on the bat.
- `shots/batter-390.png` (MLB, view A, ready; from the physics/batter run): no batter in the frame, zone frame,
  mound and pitcher clear.
- `.proof-7/b2_swing-tophand.png` (contact, dir (1, .3, 0)): both gloves on the handle, the top glove stacked
  directly above the bottom one, knob above them, barrel down to the lower left: bat in both hands. The gloves show a
  gap to the navy sleeves at both wrists.
- `.proof-7/b2_snap-97.png` (released frame, same dir): both gloves still together on the handle, the top glove
  against the knob end: top hand ON the bat (R12 hs frame 97: 0.012 m off the axis).
- `.proof-7/b2_snap-98.png` (held by the IK, same dir): almost the same picture, the top glove closed on the handle:
  top hand ON the bat. 97 and 98 differ only slightly in glove angle (the release flip is small at this pair).
- `.proof-7/b2_follow-hands.png` (clip 1.0 s, dir (1, .3, 0)): the helmet fills the right side and the shoulder the
  bottom; the bottom glove holds the handle (bat up toward the top), the second glove sits beside it to the left,
  partly behind the shoulder, not closed on the handle: top hand OFF the bat (R12 hs frame 120: 0.126 m).
- `.proof-7/b2_whip-a-50.png` (view A, 50 % of the whip): gloves at the top left, the bat nearly vertical in front
  of the zone's left side, the ball large near the camera at the bottom of the zone, the crossing marker mid-zone.
- `.proof-7/b2_whip-a-100.png` (view A, 100 %): the bat in the contact pose (as swing-contact-a), the ball past the
  plate, large at the bottom of the zone.
- `.proof-7/b2_r13-corner.png` (HS 390x844, view A, the corner's worst frame: fastball at x -1, y -1.4, 9192 px
  hidden): the two gloves fill the top-left corner of the view and the ball is fully behind them (not visible); the
  zone frame and the pitcher (in his finish) are clear.
- Legs in every view-B shot: the pitcher's cloth forms with the oxblood side stripe (visible in load, contact, hold,
  follow; in the stance the stripe is on the far side).

## Noticed, not asked
- The bat is worn on `LeftHand` (index.html 5190), so a ray to the LEFT knuckles that first hits the bat counts as
  "left visible" by the sheet's rule; the right hand never benefits. Every chosen direction showed both gloves in the
  rendered crop, so it did not change a result here.
- R16's text (largest clip t after the tap) is live-timed like R3live/R7: it differs between runs (0.9019 / 0.9142 /
  0.9219 / 0.9072 s) while passing.

## LESSONS
- A crop whose direction finder never fails needs a mutant to show the visibility test can say "hidden": run 1 chose the first direction for every group; the mutant run showed (-1, .3, 0) hides the right hand on 3 of 4 frames.
- A one-word comment fix after the counted runs changed the sha256 and cost a full rerun (~5 min): scan the diff for spelling before the first counted run.

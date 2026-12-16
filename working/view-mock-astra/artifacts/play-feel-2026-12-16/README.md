# The owner's play feel reports, 2026-12-16 (live v22 and v23)
Scripts ran in `build-23/` (their relative paths are from there).
- `gaps.txt`: before the fix the pitcher got 98 to 100% of balls hit straight back at him at every speed. After Tin's SET_PENALTY (0.38 s): 60 mph 100%, 95 mph 0%.
- `dirs.txt`, `react.txt`: hits by direction; the infield's mean reaction at 0.25, 0.35, 0.45 and 0.55 s. 0.35 shipped: 85 to 107 mph ground balls get through 27% (was 20%); real ground balls .246 (tin-league j5c findings).
- `over.mjs`: the owner's screenshot, 73.3 mph at 10 deg: the ball is about 6 ft up when the third baseman reaches it.
- `homers3.txt`: home runs need the rounded wall (SHEET-21): 0% on the 400 ft circle at any power; 1.7 / 3.0 / 4.8% at power 50 / 75 / 99. At power 50 they come from pulling an inside pitch, tapped 3 to 4 in under the ball.
- `pmove.mjs`: the play moves the pitcher a median 0 ft over 250 balls: he has no covering or backing-up jobs yet.

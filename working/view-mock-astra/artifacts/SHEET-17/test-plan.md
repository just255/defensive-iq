## TEST PLAN (v1)

| id | Checks | Level | P | Wrong version |
|---|---|---|---|---|
| T1 | 1 and 1 leaves every contact row unchanged | unit | P1 | slide always halved |
| T2 | Aim on an off-middle ball, both axes | unit | P1 | about zone middle; one axis |
| T3 | 5 in below, exact tap, misses | unit | P1 | clamp before scale |
| T4 | 30 ms early and late: half slide, same spray and `dt_ms` | unit | P1 | `dt` scaled |
| T5 | Each missing scale throws, naming it | unit | P1 | default of 1 |
| T6 | Owner's swing through `swingAt`, at HS and MLB | unit (`stats-check`) | P1 | scales not passed |
| T7 | Bat outline touches the ball: in play, foul, foul tip, neck, four levels | unit | P1 | `radius_at` taper; `off.x` unclamped |
| T8 | Bat length and sweet spot per level | unit | P1 | fixed 34 in |
| T9 | Captured canvas: bat placed and tilted, ball over it | browser (needs canvas) | P1 | at tap; at `read.centre`; untilted |
| T10 | Miss and flight draw the dot only | browser (needs canvas) | P1 | bat on a miss |
| T11 | Address: missing, 2, text, 0.42 | unit | P2 | - |
| T12 | Sliders show 33% and 50%; a move affects only the next swing | browser (needs page) | P2 | - |
| T13 | Style matches the game | by eye | P2 | - |

**Coverage:** nothing is built, so no row has been run against a build. I ran T1's comparison and the geometry and outcomes behind T3, T6 and T7 on the scratch patch.


## Change log
- v1, sheet review 1, 2026-12-15

Change log: v2, work review 1, 2026-12-15: T9's swings include a foul; its added wrong version is "bat only on a ball in play". All other rows unchanged.

# Plan v4 edits to sheet-B1.md (review 3 finding 1, the 127-character return line). Each old text must hit once.
import sys
p = sys.argv[1]
t = open(p, encoding="utf-8").read()
B = "`"
edits = [
 ("`build-11/plan-11.md` (v2) sections 1a.0, 4, 6, 7a, 7c.", "`build-11/plan-11.md` (v4) sections 1a.0, 4, 5, 6, 7a, 7c."),
 ("""     TL.Swing.swing_time(type)`, and `return { point, tapMs: elapsedMs, timingMs: judged - pitch.flightMs, aimIn:
     point.distanceTo(pitch.crossing) / IN, contact };`. The old `tap` local goes (grep the function: nothing else
     reads it).""",
  """     TL.Swing.swing_time(type)`, and the return statement as these two lines (one line would be 127 characters):
     ```
       return { point, tapMs: elapsedMs, timingMs: judged - pitch.flightMs,
         aimIn: point.distanceTo(pitch.crossing) / IN, contact };
     ```
     The old `tap` local goes (grep the function: nothing else reads it). The lead's prototype applied exactly this
     text (`build-11/lead-proto-pagedecl.mjs`, scratch page `build-11/lead-proto-b1page.html`)."""),
 ("""   - `ownerSwing`: `{value:p.releaseAt+p.flightMs-8}` -> `{value:p.releaseAt+p.flightMs-8-proof.CONTACT_POSE_MS}`;""",
  """   - `pageKit` (plan 5, row "step the pitch clock to the review"): after the `sim` arrow, add
     ```
       // The pitch clock past the current pitch's end: its play's end, or 200 ms past the plate with no play.
       const finish=()=>{
         const p=proof.game.pitch, play=proof.game.play;
         step(p.releaseAt+1000*(play?play.t_end:p.flightMs/1000+.2)*p.stretch+1);
       };
     ```
     and `window.kit={stop,step,sim};` -> `window.kit={stop,step,sim,finish};`. Extend the comment above `pageKit`
     ("...and `sim` plays the next pitch ... the page's own result.") with one sentence: "`finish` steps the clock
     past the current pitch's end (the play's end, or 200 ms past the plate), on the slow clock too."
   - `ownerSwing`: the line `kit.step(p.releaseAt+1000*(play?play.t_end:p.flightMs/1000+.2)+1);` -> `kit.finish();`
     (the line above it, `const c=game.swing.contact, play=game.play;`, stays: the rows read `play`). Do NOT change
     `hitCase`'s `proof.hitEnd` line (`+.1`) or `contact-probe.mjs`'s `const end = game.play ? ...` step: the plan
     keeps them as copies (P3 backlog).
   - `ownerSwing`: `{value:p.releaseAt+p.flightMs-8}` -> `{value:p.releaseAt+p.flightMs-8-proof.CONTACT_POSE_MS}`;"""),
]
for a, b in edits:
    n = t.count(a)
    if n != 1:
        sys.exit("hits %d: %r" % (n, a[:70]))
    t = t.replace(a, b)
open(p, "w", encoding="utf-8", newline="\n").write(t)
print("ok")

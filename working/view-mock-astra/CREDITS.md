# Credits

## The batter's swing (motion capture)

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

- Source: `cmu_swing.fbx`, a CMU Graphics Lab Motion Capture Database swing on a Mixamo skeleton, taken from Tin League
  (`E:/dev/baseball-game-tin`, `models/fixtures/anim/cmu_swing.fbx`).
- Converted by `anim/convert_clip.py` (Blender, headless; armature and animation only) to `anim/cmu-swing.glb`, which
  `index.html` embeds in base64 as `<script id="cmu-swing">`, with this acknowledgment in a comment beside it.
- License (summary of mocap.cs.cmu.edu, as quoted in Tin League's `data/mocap/cmu/README.md`): the data may be
  included in commercially sold products, but may not be resold directly, even in a converted form. Shipping an
  animation made from it is allowed. CMU asks for (does not require) the acknowledgment above.

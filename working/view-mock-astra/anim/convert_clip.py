"""Blender (headless) - convert one Mixamo FBX clip to a GLB holding only the armature and its animation.

Run: blender.exe -b --factory-startup --python convert_clip.py -- <in.fbx> <out.glb>
Prints the armature's bone names, the clip's frame range and fps, so the page can map body parts to bones.
"""
import sys
import bpy

src, dst = sys.argv[sys.argv.index("--") + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src, automatic_bone_orientation=False)

arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
for o in list(bpy.data.objects):  # keep the skeleton only; meshes are not needed (and not ours to ship)
    if o.type != "ARMATURE":
        bpy.data.objects.remove(o, do_unlink=True)

act = arm.animation_data.action if arm.animation_data else None
scene = bpy.context.scene
if act:
    f0, f1 = act.frame_range
    scene.frame_start, scene.frame_end = int(f0), int(f1)
print("BONES", len(arm.data.bones), [b.name for b in arm.data.bones])
print("ACTION", act.name if act else None, "FRAMES", scene.frame_start, scene.frame_end, "FPS", scene.render.fps)

bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_animations=True, export_skins=True,
                          export_apply=False, use_selection=False)
print("WROTE", dst)

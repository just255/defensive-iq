"""Player 24 (Double Play Baseball's player_m.glb) taken apart: blender -b --factory-startup -P measure24.py -- <glb> <out>.
Writes <out>/<piece>.png (front, side and back of each piece alone) and <out>/24.json: each piece's size and its width,
depth and center at seven heights, in meters, standing straight, feet on y = 0, facing +z; and the joints."""
import bpy, json, math, sys
from mathutils import Vector
src, out = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
rig = next(o for o in sc.objects if o.type == 'ARMATURE')
rig.data.pose_position = 'REST'
bpy.context.view_layer.update()
game = lambda p: [round(p.x, 4), round(p.z, 4), round(-p.y, 4)]  # Blender's z up, -y front, to y up, +z front
info = {'joints': {b.name: game(rig.matrix_world @ b.head_local) for b in rig.data.bones}, 'pieces': {}}
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (.12, .16, .2, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 2.4
for rot, e in (((55, 0, 35), 3.0), ((60, 0, -120), 1.0)):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; o = bpy.data.objects.new('s', l); o.rotation_euler = [math.radians(a) for a in rot]; sc.collection.objects.link(o)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
sc.render.resolution_x = sc.render.resolution_y = 420; sc.view_settings.view_transform = 'Standard'; sc.render.engine = 'BLENDER_EEVEE'
meshes = [o for o in sc.objects if o.type == 'MESH' and len(o.data.vertices) > 8]
dg = bpy.context.evaluated_depsgraph_get()
for o in meshes:
    e = o.evaluated_get(dg); pts = [o.matrix_world @ v.co for v in e.data.vertices]
    lo = Vector(min(p[i] for p in pts) for i in range(3)); hi = Vector(max(p[i] for p in pts) for i in range(3)); mid = (lo + hi) / 2
    rows = []
    edges = [(pts[a], pts[b]) for a, b in (ed.vertices for ed in e.data.edges)]
    for k in range(7):
        z = lo.z + (hi.z - lo.z) * (.02 + .96 * k / 6)
        cut = [a.lerp(b, (z - a.z) / (b.z - a.z)) for a, b in edges if (a.z - z) * (b.z - z) < 0]
        if cut:
            x0, x1, y0, y1 = min(p.x for p in cut), max(p.x for p in cut), min(p.y for p in cut), max(p.y for p in cut)
            rows.append({'y': round(z, 3), 'width': round(x1 - x0, 3), 'depth': round(y1 - y0, 3), 'center_x': round((x0 + x1) / 2, 3), 'center_z': round(-(y0 + y1) / 2, 3)})
    name = o.name.replace('.', '_')
    info['pieces'][name] = {'size_xyz': [round(hi.x - lo.x, 3), round(hi.z - lo.z, 3), round(hi.y - lo.y, 3)], 'from': game(lo)[:2], 'triangles': sum(len(p.vertices) - 2 for p in e.data.polygons), 'sections': rows}
    if name.endswith('_R') or '.0' in o.name: continue
    for x in meshes: x.hide_render = x is not o
    cam.ortho_scale = 1.12 * max(hi - lo)
    for view, a in (('front', -20), ('side', 70), ('back', 160)):
        a = math.radians(a); co.location = mid + Vector((3 * math.sin(a), -3 * math.cos(a), .7)); co.rotation_euler = (mid - co.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = f'{out}/{name}-{view}.png'; bpy.ops.render.render(write_still=True)
json.dump(info, open(f'{out}/24.json', 'w'), indent=1)
print('PIECES', len(meshes), sorted(info['pieces']))
print('JOINTS', json.dumps(info['joints']))

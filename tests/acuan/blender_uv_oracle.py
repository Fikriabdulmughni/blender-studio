# Acuan UV Blender 3.4: unwrap Object_7 dari rok_smk_v16.glb memakai seam yang sama dengan referensi lama.
# Dijalankan di CI (paket bpy). Output: JSON berisi vertex, muka, dan UV per sudut muka, plus ringkasan.
# Pakai: python3 blender_uv_oracle.py <glb> <seams.json> <out.json>
import sys, json, bpy

glb, seams_path, out_path = sys.argv[-3], sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
obj = bpy.data.objects['Object_7']
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
seams = set(json.load(open(seams_path)))
mw = obj.matrix_world
mesh = obj.data

def pk(v):
    return '%d,%d,%d' % (round(v.x * 1e5), round(v.y * 1e5), round(v.z * 1e5))

for e in mesh.edges:
    a = pk(mw @ mesh.vertices[e.vertices[0]].co)
    b = pk(mw @ mesh.vertices[e.vertices[1]].co)
    k = a + '|' + b if a < b else b + '|' + a
    e.use_seam = k in seams

bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.unwrap(method='CONFORMAL', fill_holes=True, correct_aspect=True, margin=0.001)
bpy.ops.object.mode_set(mode='OBJECT')

uv = mesh.uv_layers.active.data
verts = [pk(mw @ v.co) for v in mesh.vertices]
faces, uvs = [], []
for poly in mesh.polygons:
    idx = [mesh.loops[i].vertex_index for i in poly.loop_indices]
    faces.append(idx)
    uvs.append([list(uv[i].uv) for i in poly.loop_indices])
json.dump({'verts': verts, 'faces': faces, 'uv': uvs, 'blender': bpy.app.version_string}, open(out_path, 'w'))
print('ok', bpy.app.version_string, 'muka', len(faces))

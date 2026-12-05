# Acuan UV Blender 3.4.1 untuk objek TANPA seam (mis. hair_blonde dari rok_smk_v16.glb).
# Dijalankan di CI memakai Blender 3.4.1 resmi:
#   blender -b --factory-startup --python blender_uv_oracle_hair.py -- <glb> <prefix_objek> <out.json>
# Tidak ada seam: unwrap CONFORMAL langsung pada mesh setelah vertex duplikat digabung (seperti oracle Object_7).
import sys, json, bpy

glb, prefix, out_path = sys.argv[-3], sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)

cands = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[0] == prefix]
for o in cands:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
print('kandidat:', [(o.name, len(o.data.vertices), len(o.data.edges), len(o.data.polygons)) for o in cands])
obj = cands[0]
mesh = obj.data
mw = obj.matrix_world

bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.unwrap(method='CONFORMAL', fill_holes=True, correct_aspect=True, margin=0.001)
bpy.ops.object.mode_set(mode='OBJECT')

def pk(x, y, z):
    return '%d,%d,%d' % (round(x * 1e5), round(y * 1e5), round(z * 1e5))

uv = mesh.uv_layers.active.data
verts = [pk(*tuple(mw @ v.co)) for v in mesh.vertices]
faces, uvs = [], []
for poly in mesh.polygons:
    faces.append([mesh.loops[i].vertex_index for i in poly.loop_indices])
    uvs.append([list(uv[i].uv) for i in poly.loop_indices])
json.dump({'verts': verts, 'faces': faces, 'uv': uvs, 'blender': bpy.app.version_string,
           'seam_cocok': 0, 'vertex_unik': len(mesh.vertices), 'seam_total': 0, 'mode': 'tanpa-seam', 'objek': obj.name},
          open(out_path, 'w'))
print('ok', bpy.app.version_string, 'objek', obj.name, 'muka', len(faces))

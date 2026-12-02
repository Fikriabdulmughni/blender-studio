# Acuan UV Blender 3.4: unwrap Object_7 dari rok_smk_v16.glb memakai seam yang sama dengan referensi lama.
# Dijalankan di CI memakai Blender 3.4.1 resmi:
#   blender -b --factory-startup --python blender_uv_oracle.py -- <glb> <seams.json> <out.json>
# Catatan: di GLB ada dua node bernama Object_7 (satu kosong, satu mesh), jadi mesh dipilih
# dari objek MESH berawalan "Object_7". Kunci seam dicocokkan di dua ruang koordinat
# (Blender dan glTF); ruang yang cocok paling banyak dipakai dan dicatat di output.
import sys, json, bpy

glb, seams_path, out_path = sys.argv[-3], sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
seams = set(json.load(open(seams_path)))

cands = [o for o in bpy.data.objects if o.type == 'MESH' and o.name.split('.')[0] == 'Object_7']
# Importer glTF membuat vertex terpisah per muka (2640 vertex untuk 443 posisi). Gabungkan dulu,
# supaya sisi antar muka tersambung dan seam punya arti. UV tetap per sudut muka.
for o in cands:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    print('setelah gabung', o.name, 'vertex', len(o.data.vertices), 'sisi', len(o.data.edges))
print('kandidat:', [(o.name, len(o.data.vertices), len(o.data.edges)) for o in cands])

def key(a, b):
    return a + '|' + b if a < b else b + '|' + a

def pk(x, y, z):
    return '%d,%d,%d' % (round(x * 1e5), round(y * 1e5), round(z * 1e5))

def edge_keys(obj, mode):
    mw, m = obj.matrix_world, obj.data
    out = set()
    for e in m.edges:
        p = [mw @ m.vertices[i].co for i in e.vertices]
        if mode == 'gltf':  # balik konversi sumbu Blender (Z-up) ke glTF (Y-up)
            p = [(v.x, v.z, -v.y) for v in p]
        else:
            p = [(v.x, v.y, v.z) for v in p]
        out.add(key(pk(*p[0]), pk(*p[1])))
    return out

best = None
for o in cands:
    for mode in ('blender', 'gltf'):
        n = len(edge_keys(o, mode) & seams)
        print('cek', o.name, mode, 'cocok', n)
        if best is None or n > best[0]:
            best = (n, o, mode)
match, obj, mode = best
print('dipakai', obj.name, mode, 'seam cocok', match, 'dari', len(seams))

bpy.context.view_layer.objects.active = obj
obj.select_set(True)
mw, mesh = obj.matrix_world, obj.data
for e in mesh.edges:
    p = [mw @ mesh.vertices[i].co for i in e.vertices]
    if mode == 'gltf':
        p = [(v.x, v.z, -v.y) for v in p]
    else:
        p = [(v.x, v.y, v.z) for v in p]
    e.use_seam = key(pk(*p[0]), pk(*p[1])) in seams

print('vertex unik dipakai:', len(mesh.vertices), 'sisi:', len(mesh.edges), 'seam ditandai:', sum(e.use_seam for e in mesh.edges))
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.unwrap(method='CONFORMAL', fill_holes=True, correct_aspect=True, margin=0.001)
bpy.ops.object.mode_set(mode='OBJECT')

uv = mesh.uv_layers.active.data
verts = [pk(*tuple(mw @ v.co)) for v in mesh.vertices]
faces, uvs = [], []
for poly in mesh.polygons:
    faces.append([mesh.loops[i].vertex_index for i in poly.loop_indices])
    uvs.append([list(uv[i].uv) for i in poly.loop_indices])
json.dump({'verts': verts, 'faces': faces, 'uv': uvs, 'blender': bpy.app.version_string,
           'seam_cocok': match, 'vertex_unik': len(mesh.vertices), 'seam_total': len(seams), 'mode': mode, 'objek': obj.name},
          open(out_path, 'w'))
print('ok', bpy.app.version_string, 'muka', len(faces))

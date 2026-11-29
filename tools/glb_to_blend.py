# Jalankan di dalam Blender headless:
#   blender -b --factory-startup --python tools/glb_to_blend.py -- <input.glb> <output.blend> <report.json>
# Mengimpor GLB, menyimpan .blend, lalu membuka ulang .blend itu dan memeriksanya.
import bpy
import sys
import json
import math

argv = sys.argv[sys.argv.index("--") + 1:]
if len(argv) != 3:
    raise SystemExit("pakai: -- <input.glb> <output.blend> <report.json>")
glb_path, blend_path, report_path = argv

report = {"blender_version": bpy.app.version_string, "input": glb_path, "ok": False, "errors": []}


def fail(msg):
    report["errors"].append(msg)
    print("FAIL:", msg)


# 1. Mulai dari scene kosong
bpy.ops.wm.read_factory_settings(use_empty=True)

# 2. Impor GLB
try:
    bpy.ops.import_scene.gltf(filepath=glb_path)
except Exception as e:  # noqa: BLE001
    fail("import GLB gagal: %s" % e)

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
report["mesh_objects"] = len(meshes)
if not meshes:
    fail("tidak ada objek mesh setelah impor")

# 3. Simpan .blend
bpy.ops.wm.save_as_mainfile(filepath=blend_path, check_existing=False)

# 4. Buka ulang .blend dan periksa ulang (bukan data di memori)
bpy.ops.wm.open_mainfile(filepath=blend_path)
meshes2 = [o for o in bpy.data.objects if o.type == "MESH"]
report["mesh_objects_after_reopen"] = len(meshes2)
if len(meshes2) != len(meshes):
    fail("jumlah mesh berubah setelah disimpan dan dibuka ulang")

total_verts = 0
total_tris = 0
for o in meshes2:
    me = o.data
    total_verts += len(me.vertices)
    total_tris += sum(max(0, len(p.vertices) - 2) for p in me.polygons)
    for v in me.vertices:
        if any(math.isnan(c) or math.isinf(c) for c in v.co):
            fail("posisi NaN/inf pada objek %s" % o.name)
            break
report["total_vertices"] = total_verts
report["total_triangles"] = total_tris
if total_verts == 0:
    fail("total vertex nol")

report["ok"] = not report["errors"]
with open(report_path, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2)
print("RESULT:", "OK" if report["ok"] else "GAGAL", json.dumps(report))
if not report["ok"]:
    raise SystemExit(1)

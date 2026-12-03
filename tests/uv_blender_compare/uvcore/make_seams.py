"""Buat daftar seam Blender dari acuan oracle (197 tepi), untuk dipakai harness.js.

Seam = tepi 3D yang UV-nya terputus di kedua sisi (dua muka dengan UV berbeda di ujung tepi).
Hasil: JSON array berisi kunci "x,y,z|x,y,z" dengan pembulatan 1e5 (format sama dengan harness.js).

Pakai dari root repo:
    python3 tests/uv_blender_compare/uvcore/make_seams.py REFERENSI/oracle/blender_uv_object7.json tests/uv_blender_compare/uvcore/seams_loader.json
Lalu:
    node tests/uv_blender_compare/uvcore/harness.js REFERENSI/rok_smk_v16.glb tests/uv_blender_compare/uvcore/seams_loader.json out.json
    python3 tests/acuan/compare_uv.py ...  (atau cmp_rok.py) untuk membandingkan.
"""
import json, math, sys
from collections import defaultdict

sys.path.insert(0, 'tests/acuan')
import compare_uv as C

oracle_path, out_path = sys.argv[1], sys.argv[2]
O = C.load_oracle(oracle_path)

E = defaultdict(list)
for keys, uv in O:
    for k in range(3):
        a, b = keys[k], keys[(k + 1) % 3]
        ua, ub = uv[k], uv[(k + 1) % 3]
        if a < b:
            E[a + '|' + b].append((ua, ub))
        else:
            E[b + '|' + a].append((ub, ua))

seams = []
for ek, lst in E.items():
    if len(lst) != 2:
        continue
    (a1, b1), (a2, b2) = lst
    same = math.dist(a1, a2) < 1e-4 and math.dist(b1, b2) < 1e-4
    if not same:
        seams.append(ek)

json.dump(sorted(seams), open(out_path, 'w'))
print('seam ditulis:', len(seams), '->', out_path)

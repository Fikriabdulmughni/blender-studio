"""Analisis partisi salinan vertex per titik: acuan Blender vs hasil aplikasi/Node.

Pakai dari root repo (setelah harness.js menulis out.json):
    python3 tests/uv_blender_compare/uvcore/partdiff2.py out.json 83 0
Argumen: file JSON hasil, jumlah muka chart target, indeks chart (jika ada lebih dari satu).
Menampilkan titik yang kelompok sudutnya (salinan) berbeda antara acuan dan hasil.
"""
import json, sys, math
from collections import defaultdict

sys.path.insert(0, 'tests/acuan')
import compare_uv as C

out = sys.argv[1]
n_target = int(sys.argv[2])
which = int(sys.argv[3]) if len(sys.argv) > 3 else 0

O = C.load_oracle('REFERENSI/oracle/blender_uv_object7.json')
ch = [c for c in C.charts(O) if len(c) == n_target][which]
ex = [([tuple(int(x) / 1e5 for x in k.split(',')) for k in O[fi][0]], [tuple(u) for u in O[fi][1]]) for fi in ch]
A = json.load(open(out))['faces']
ap = [([tuple(v) for v in f['verts']], [tuple(u) for u in f['uv']]) for f in A]
close = lambda p, q: math.dist(p, q) < 1e-4

def findv(apos, p):
    for k, q in enumerate(apos):
        if close(p, q):
            return k
    return None

# cocokkan muka (toleransi posisi, bukan kunci persis)
mf = []
for i, (pos, uv) in enumerate(ex):
    for j, (apos, auv) in enumerate(ap):
        if all(findv(apos, p) is not None for p in pos):
            mf.append((i, j))
            break
print('muka cocok', len(mf), '/', len(ex))

def groups(side):
    g = defaultdict(lambda: defaultdict(set))
    for i, j in mf:
        if side == 'e':
            for p, u in zip(ex[i][0], ex[i][1]):
                g[p][(round(u[0], 4), round(u[1], 4))].add(i)
        else:
            apos, auv = ap[j]
            for p, u in zip(ex[i][0], ex[i][1]):
                k = findv(apos, p)
                g[p][(round(auv[k][0], 4), round(auv[k][1], 4))].add(i)
    return {p: frozenset(frozenset(s) for s in d.values()) for p, d in g.items()}

ge = groups('e')
ga = groups('a')
bad = [p for p in ge if ge[p] != ga.get(p)]
print('titik beda partisi', len(bad), '/', len(ge))
for p in bad[:3]:
    print('titik', p)
    print('  acuan', [sorted(s) for s in ge[p]])
    print('  app  ', [sorted(s) for s in ga.get(p, [])])
    for i in sorted(set().union(*ge[p])):
        print('   muka', i, O[ch[i]][0])

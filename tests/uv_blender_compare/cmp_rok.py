import json, math, sys
from collections import defaultdict
sys.path.insert(0, '/home/claude/blender-studio/tests/acuan')
import compare_uv as C
O = C.load_oracle('REFERENSI/oracle/blender_uv_object7.json')   # (keys, uv) keys = pk strings
oj = json.load(open('REFERENSI/oracle/blender_uv_object7.json'))
A = json.load(open(sys.argv[1]))['faces']
def pos(k): return tuple(int(a) / 1e5 for a in k.split(','))
Opos = [[pos(k) for k in ks] for ks, _ in O]
TOL = 1e-4
G = 0.01
grid = defaultdict(list)
for i, f in enumerate(A):
    for c, p in enumerate(f['verts']):
        grid[tuple(math.floor(v / G) for v in p)].append((i, c))
def cands(p):
    cx = [math.floor(v / G) for v in p]; out = set()
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for i, c in grid.get((cx[0] + dx, cx[1] + dy, cx[2] + dz), []):
                    if math.dist(p, A[i]['verts'][c]) <= TOL: out.add(i)
    return out
match = {}
for fi, ps in enumerate(Opos):
    s = set.intersection(*[cands(p) for p in ps])
    for ai in s:
        if all(any(math.dist(ps[k], A[ai]['verts'][c]) <= TOL for c in range(3)) for k in range(3)):
            match[fi] = ai; break
print('oracle muka', len(O), 'cocok app', len(match))
# charts from oracle
oc = C.charts(O)
rows = []
for ch in oc:
    zo, zr = [], []; ok = 0
    for fi in ch:
        if fi not in match: continue
        ok += 1
        ps = Opos[fi]; af = A[match[fi]]
        for c in range(3):
            # UV app for corner matching this position
            j = next(j for j in range(3) if math.dist(ps[c], af['verts'][j]) <= TOL)
            zo.append(O[fi][1][c]); zr.append(tuple(af['uv'][j]))
    if ok < len(ch) or len(zo) < 3:
        rows.append((len(ch), None, ok)); continue
    r = C.fit(zo, zr)
    rows.append((len(ch), r, ok))
good = sum(1 for n, r, k in rows if r is not None and r < 0.005)
print('chart oracle', len(oc), 'cocok (RMS<0.005, semua muka ada)', good)
for n, r, k in sorted(rows, key=lambda x: -x[0])[:12]:
    print(n, 'muka', 'RMS', None if r is None else round(r, 5), 'muka cocok', k)
print('flip oracle', C.flips(O), 'app', C.flips([(f['verts'], f['uv']) for f in A]))

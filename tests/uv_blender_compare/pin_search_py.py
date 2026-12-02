import json, math, sys
sys.path.insert(0, "/tmp/claude-0/-home-claude/6db6acca-db87-538b-922f-97f9fb7c94c7/scratchpad/uv1")
from fillpy import fill_holes
import numpy as np
from collections import defaultdict
sys.path.insert(0, '/home/claude/blender-studio/tests/acuan')
import compare_uv as C
O = C.load_oracle('REFERENSI/oracle/blender_uv_object7.json')
def unpk(k): return np.array([int(a) / 1e5 for a in k.split(',')])
oc = C.charts(O)
def lscm_rows(tris3d, ids_of, pos):
    rows = []
    for ids in tris3d:
        P = [pos[i] for i in ids]
        ang = []
        for k in range(3):
            a = P[k]; b = P[(k + 1) % 3]; c = P[(k + 2) % 3]
            u = b - a; v = c - a
            cs = np.dot(u, v) / (np.linalg.norm(u) * np.linalg.norm(v) + 1e-300)
            ang.append(math.acos(max(-1, min(1, cs))))
        # angle per vertex index k (a1 at ids[0], a2 at ids[1], a3 at ids[2])
        a1, a2, a3 = ang
        v1, v2, v3 = ids
        s = [math.sin(a1), math.sin(a2), math.sin(a3)]
        sm = max(s)
        def shift(v1, v2, v3, a1, a2, a3, s1, s2, s3):
            return v3, v1, v2, a3, a1, a2, s3, s1, s2
        if s[2] != sm:
            v1, v2, v3, a1, a2, a3, s[0], s[1], s[2] = shift(v1, v2, v3, a1, a2, a3, s[0], s[1], s[2])
            if s[1] == sm:
                v1, v2, v3, a1, a2, a3, s[0], s[1], s[2] = shift(v1, v2, v3, a1, a2, a3, s[0], s[1], s[2])
        ratio = 1.0 if s[2] == 0 else s[1] / s[2]
        cs = math.cos(a1) * ratio; sn = s[0] * ratio
        rows.append(((v1, cs - 1), (v1, None, -sn), (v2, -cs), (v2, None, sn), (v3, 1.0)))
    return rows
def build(ch):
    keys = {}
    tris = []
    uvof = {}
    for fi in ch:
        ks, uv = O[fi]
        ids = []
        for c, k in enumerate(ks):
            if k not in keys: keys[k] = len(keys)
            ids.append(keys[k]); uvof[keys[k]] = uv[c]
        tris.append(ids)
    pos = {i: unpk(k) for k, i in keys.items()}
    return keys, tris, uvof, pos
def solve(tris, nv, pins):
    # pins: dict vid -> (u,v)
    A = np.zeros((2 * len(tris), 2 * nv)); b = np.zeros(2 * len(tris))
    for r, ids in enumerate(tris):
        pass
    return None
def build_matrix(tris, pos, nv):
    A = np.zeros((2 * len(tris), 2 * nv))
    for fi, ids in enumerate(tris):
        P = [pos[i] for i in ids]
        ang = []
        for k in range(3):
            a = P[k]; b = P[(k + 1) % 3]; c = P[(k + 2) % 3]
            u = b - a; v = c - a
            cs = np.dot(u, v) / (np.linalg.norm(u) * np.linalg.norm(v) + 1e-300)
            ang.append(math.acos(max(-1, min(1, cs))))
        v1, v2, v3 = ids
        a1, a2, a3 = ang
        s = [math.sin(a1), math.sin(a2), math.sin(a3)]
        sm = max(s)
        if s[2] != sm:
            v1, v2, v3 = v3, v1, v2; a1, a2, a3 = a3, a1, a2; s = [s[2], s[0], s[1]]
            if s[2] == sm and False: pass
            if s[1] == sm:
                v1, v2, v3 = v3, v1, v2; a1, a2, a3 = a3, a1, a2; s = [s[2], s[0], s[1]]
        ratio = 1.0 if s[2] == 0 else s[1] / s[2]
        cs = math.cos(a1) * ratio; sn = s[0] * ratio
        r = 2 * fi
        A[r, 2*v1] += cs - 1; A[r, 2*v1+1] += -sn; A[r, 2*v2] += -cs; A[r, 2*v2+1] += sn; A[r, 2*v3] += 1
        r += 1
        A[r, 2*v1] += sn; A[r, 2*v1+1] += cs - 1; A[r, 2*v2] += -sn; A[r, 2*v2+1] += -cs; A[r, 2*v3+1] += 1
    return A
def solve_pins(A, pins):
    nv2 = A.shape[1]
    locked = []; vals = []
    for vid, (u, v) in pins.items():
        locked += [2*vid, 2*vid+1]; vals += [u, v]
    free = [j for j in range(nv2) if j not in set(locked)]
    x = np.zeros(nv2)
    for j, val in zip(locked, vals): x[j] = val
    rhs = -A[:, locked] @ np.array(vals)
    sol, *_ = np.linalg.lstsq(A[:, free], rhs, rcond=None)
    x[free] = sol
    return x
results = []
for ci, ch in enumerate(oc):
    if len(ch) < 10: continue
    keys, tris, uvof, pos = build(ch)
    tris = fill_holes(tris, pos)
    nv = len(keys)
    A = build_matrix(tris, pos, nv)
    # oracle uv per vertex
    ref = np.zeros(2 * nv)
    for vid, (u, v) in uvof.items(): ref[2*vid] = u; ref[2*vid+1] = v
    # boundary verts (edge used once in chart)
    ec = defaultdict(int)
    for ids in tris:
        for k in range(3):
            a, b = ids[k], ids[(k+1) % 3]
            ec[(min(a,b), max(a,b))] += 1
    bnd = sorted({v for (a, b), c in ec.items() if c == 1 for v in (a, b)})
    cand = list(range(nv))
    good = []
    for i in range(len(cand)):
        for j in range(i+1, len(cand)):
            p, q = cand[i], cand[j]
            x = solve_pins(A, {p: (ref[2*p], ref[2*p+1]), q: (ref[2*q], ref[2*q+1])})
            zo = [(ref[2*k], ref[2*k+1]) for k in range(nv)]
            zr = [(x[2*k], x[2*k+1]) for k in range(nv)]
            err = C.fit(zo, zr) or 9
            if err < 0.02:
                good.append((p, q, err))
    # extrema pair of chart (3D), as in our ekstremaPin
    arr = np.array([pos[v] for v in range(nv)])
    mn = arr.min(0); mx = arr.max(0); d = int(np.argmax(mx - mn))
    ext = (int(np.argmin(arr[:, d])), int(np.argmax(arr[:, d])))
    allerr = {}
    for p_, q_ in [(a, b) for a in range(nv) for b in range(a+1, nv)]:
        pass
    good.sort(key=lambda t: t[2])
    ex_err = None
    for p_, q_, e_ in good:
        if {p_, q_} == set(ext): ex_err = e_
    print('chart', ci, 'faces', len(ch), 'verts', nv, 'ekstrema', ext, 'ekstrema RMS', ex_err, 'terbaik', [(p_, q_, round(e_, 5)) for p_, q_, e_ in good[:3]])

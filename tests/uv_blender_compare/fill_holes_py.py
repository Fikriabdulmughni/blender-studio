import math, numpy as np
from collections import defaultdict
def ang_at(P, v, a, b):
    u = P[a] - P[v]; w = P[b] - P[v]
    c = np.dot(u, w) / (np.linalg.norm(u) * np.linalg.norm(w) + 1e-300)
    return math.acos(max(-1.0, min(1.0, c)))
def fill_holes(tris, pos):
    """Port p_chart_fill_boundaries: ear clipping by smallest boundary angle (heap in Blender)."""
    tris = [list(t) for t in tris]
    dirset = set()
    for t in tris:
        for k in range(3): dirset.add((t[k], t[(k+1)%3]))
    bnd = [(a, b) for (a, b) in dirset if (b, a) not in dirset]
    nxt = defaultdict(list)
    for a, b in bnd: nxt[a].append(b)
    used = set(); loops = []
    for a, b in bnd:
        if (a, b) in used: continue
        loop = [a]; used.add((a, b)); cur = b; guard = 0
        while cur != a and guard < 100000:
            guard += 1
            cand = [c for c in nxt[cur] if (cur, c) not in used]
            if not cand: break
            c = cand[0]; used.add((cur, c)); loop.append(cur); cur = c
        if cur == a: loops.append(loop)
    if not loops: return tris
    def plen(l): return sum(np.linalg.norm(pos[l[i]] - pos[l[(i+1)%len(l)]]) for i in range(len(l)))
    outer = max(range(len(loops)), key=lambda i: plen(loops[i]))
    wheel = defaultdict(float)  # sum angles at v over chart faces
    for t in tris:
        for k in range(3):
            wheel[t[k]] += ang_at(pos, t[k], t[(k+1)%3], t[(k+2)%3])
    newf = []
    for li, L in enumerate(loops):
        if li == outer: continue
        L = list(L)
        while len(L) > 2:
            n = len(L)
            # key edge i (start L[i]) = pi - wheel[L[i]]; pick min (ties: first)
            i = min(range(n), key=lambda j: math.pi - wheel[L[j]])
            A = L[i]; B = L[(i+1)%n]; P = L[(i-1)%n]
            tri = [A, P, B]
            newf.append(tri)
            for k in range(3):
                wheel[tri[k]] += ang_at(pos, tri[k], tri[(k+1)%3], tri[(k+2)%3])
            L.pop(i)
        # when 2 remain nothing
    return tris + newf

import numpy as np
from collections import defaultdict
def loops_of(tris):
    dirset = set()
    for t in tris:
        for k in range(3): dirset.add((t[k], t[(k+1)%3]))
    bnd = [(a, b) for (a, b) in dirset if (b, a) not in dirset]
    nxt = defaultdict(list)
    for a, b in bnd: nxt[a].append(b)
    used = set(); out = []
    for a, b in bnd:
        if (a, b) in used: continue
        L = [a]; used.add((a, b)); cur = b; g = 0
        while cur != a and g < 100000:
            g += 1
            cand = [c for c in nxt[cur] if (cur, c) not in used]
            if not cand: break
            c = cand[0]; used.add((cur, c)); L.append(cur); cur = c
        if cur == a: out.append(L)
    return out
def sym_pins(tris, pos, orig_count, nv):
    loops = loops_of(tris)
    if not loops: return None
    plen = lambda l: sum(np.linalg.norm(pos[l[i]] - pos[l[(i+1)%len(l)]]) for i in range(len(l)))
    L = max(loops, key=plen); n = len(L)
    elen = [np.linalg.norm(pos[L[i]] - pos[L[(i+1)%n]]) for i in range(n)]
    totlen = sum(elen)
    split = [orig_count[L[i]] > 1 for i in range(n)]
    prev = lambda e: (e - 1) % n; nxtf = lambda e: (e + 1) % n
    cure = None; firste1 = None; firste2 = None; curlen = 0.0; maxlen = 0.0; firstlen = 0.0
    maxe1 = None; maxe2 = None
    be = 0; lastbe = prev(0)
    while True:
        nextbe = nxtf(be)
        if split[be] or (split[lastbe] and split[nextbe]):
            if cure is None:
                if be == 0: firste1 = be
                cure = be
            else:
                curlen += elen[lastbe]
        elif cure is not None:
            if curlen > maxlen: maxlen = curlen; maxe1 = cure; maxe2 = lastbe
            if firste1 == cure: firstlen = curlen; firste2 = lastbe
            curlen = 0.0; cure = None
        lastbe = be; be = nextbe
        if be == 0: break
    if cure is not None and cure != 0:
        firstlen += curlen + elen[be]
        if firstlen > maxlen: maxlen = firstlen; maxe1 = cure; maxe2 = firste2
    if maxe1 is None or maxe2 is None or maxlen < 0.5 * totlen: return None
    be1, be2 = maxe1, maxe2; len1 = len2 = 0.0; g = 0
    while True:
        if len1 < len2: len1 += elen[be1]; be1 = nxtf(be1)
        else: be2 = prev(be2); len2 += elen[be2]
        g += 1
        if be1 == be2 or g > 4*n: break
    pin1 = L[be1]
    be1, be2 = maxe1, maxe2; len1 = len2 = 0.0; g = 0
    while True:
        if len1 < len2: be1 = prev(be1); len1 += elen[be1]
        else: len2 += elen[be2]; be2 = nxtf(be2)
        g += 1
        if be1 == be2 or g > 4*n: break
    pin2 = L[be1]
    if pin1 == pin2: return None
    return pin1, pin2

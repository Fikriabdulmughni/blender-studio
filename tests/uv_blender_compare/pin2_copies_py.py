import sys, math
import numpy as np
S='/tmp/claude-0/-home-claude/6db6acca-db87-538b-922f-97f9fb7c94c7/scratchpad/uv1'
sys.path.insert(0, S)
exec(open(S + '/pinsearch.py').read().split('results = []')[0])
from copies import chart_copies
from fillpy import fill_holes
def build_copy(ch):
    copy_of, ids = chart_copies(O, ch)
    nv = len(ids)
    pos = {}; ref = {}
    tris = []
    for fi in ch:
        ks, uv = O[fi]
        t = []
        for c in range(3):
            cid = copy_of[(fi, c)]
            t.append(cid)
            pos[cid] = unpk(ks[c])
            ref[cid] = uv[c]
        tris.append(t)
    return tris, pos, ref, nv
def ok_ext(pos, nv):
    arr = np.array([pos[v] for v in range(nv)])
    d = int(np.argmax(arr.max(0) - arr.min(0)))
    return (int(np.argmin(arr[:, d])), int(np.argmax(arr[:, d])))
if __name__ == '__main__':
    for ci, ch in enumerate(oc):
        if len(ch) < 10: continue
        tris, pos, ref, nv = build_copy(ch)
        tris = fill_holes(tris, pos)
        A = build_matrix(tris, pos, nv)
        R = np.zeros(2 * nv)
        for v in range(nv): R[2*v], R[2*v+1] = ref[v]
        ext = ok_ext(pos, nv)
        xe = solve_pins(A, {ext[0]: (R[2*ext[0]], R[2*ext[0]+1]), ext[1]: (R[2*ext[1]], R[2*ext[1]+1])})
        zo = [tuple(ref[v]) for v in range(nv)]; zr = [(xe[2*v], xe[2*v+1]) for v in range(nv)]
        e_ext = C.fit(zo, zr)
        print('chart', ci, 'faces', len(ch), 'copies', nv, 'ekstrema RMS', None if e_ext is None else '%.2e' % e_ext)

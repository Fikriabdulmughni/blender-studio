from collections import defaultdict
def chart_copies(O, ch):
    """Salinan vertex per chart: fan muka di sekitar satu titik 3D yang tersambung lewat sisi dalam chart."""
    fl = list(ch)
    par = {}
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    def uni(a, b): par[find(a)] = find(b)
    # (vertex key, corner) -> node (face, corner)
    for fi in fl:
        for c in range(3): par[(fi, c)] = (fi, c)
    edge_faces = defaultdict(list)
    for fi in fl:
        ks = O[fi][0]
        for c in range(3):
            a, b = ks[c], ks[(c+1)%3]
            edge_faces[tuple(sorted((a, b)))].append((fi, c))
    for e, lst in edge_faces.items():
        if len(lst) == 2:
            (f1, c1), (f2, c2) = lst
            ks1 = O[f1][0]; ks2 = O[f2][0]
            # kedua ujung sisi: di muka 1 sudut c1 dan (c1+1); cari sudut yang sama di muka 2
            uv1 = O[f1][1]; uv2 = O[f2][1]
            okk = all(abs(uv1[ks1.index(v)][0] - uv2[ks2.index(v)][0]) < 1e-5 and abs(uv1[ks1.index(v)][1] - uv2[ks2.index(v)][1]) < 1e-5 for v in e)
            if not okk: continue
            for v in e:
                i1 = ks1.index(v); i2 = ks2.index(v)
                uni((f1, i1), (f2, i2))
    # kelompokkan per (vertex, root)
    copy_of = {}
    ids = {}
    for fi in fl:
        ks = O[fi][0]
        for c in range(3):
            r = find((fi, c))
            key = (ks[c], r)
            if key not in ids: ids[key] = len(ids)
            copy_of[(fi, c)] = ids[key]
    return copy_of, ids

#!/usr/bin/env python3
# Bandingkan UV acuan Blender 3.4.1 (JSON dari acuan-uv.yml) dengan UV GLB hasil aplikasi, per chart.
# Pakai: python3 tests/acuan/compare_uv.py <oracle.json> <app.glb> <laporan.md>
# Hanya stdlib. Chart = muka yang tersambung lewat sisi dengan UV sama di kedua ujung sisi itu.
# Tiap chart acuan dicocokkan ke chart aplikasi (fit similitude: z_r ~ a*z_o + b, a dan b kompleks).
import json, math, struct, sys
from collections import defaultdict

def pk(x, y, z):
    return '%d,%d,%d' % (round(x * 1e5), round(y * 1e5), round(z * 1e5))

def load_app(path):
    d = open(path, 'rb').read()
    l = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + l])
    B = d[28 + l:]
    def acc(i):
        a = j['accessors'][i]
        bv = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        fmt = {5126: 'f', 5123: 'H', 5125: 'I', 5121: 'B'}[a['componentType']]
        base = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = bv.get('byteStride', struct.calcsize('<' + fmt) * n)
        return [struct.unpack_from('<' + fmt * n, B, base + k * stride) for k in range(a['count'])]
    node = next(n for n in j['nodes'] if n.get('name') == 'Object_7' and n.get('mesh') is not None)
    prim = j['meshes'][node['mesh']]['primitives'][0]
    P = acc(prim['attributes']['POSITION'])
    T = acc(prim['attributes']['TEXCOORD_0'])
    I = [x[0] for x in acc(prim['indices'])]
    tris = []
    for t in range(0, len(I), 3):
        ids = I[t:t + 3]
        tris.append(([pk(*P[i]) for i in ids], [tuple(T[i]) for i in ids]))
    return tris

def load_oracle(path):
    o = json.load(open(path))
    keys = []
    for s in o['verts']:
        x, y, z = [int(a) / 1e5 for a in s.split(',')]
        keys.append(pk(x, z, -y))  # balik konversi sumbu Blender (Z-up) ke glTF (Y-up)
    return [([keys[i] for i in f], [tuple(u) for u in uv]) for f, uv in zip(o['faces'], o['uv'])]

def uv_at(tri, k):
    return tri[1][tri[0].index(k)]

def charts(tris):
    par = list(range(len(tris)))
    def find(x):
        while par[x] != x:
            par[x] = par[par[x]]
            x = par[x]
        return x
    ed = defaultdict(list)
    for fi, (ks, _) in enumerate(tris):
        for c in range(3):
            ed[tuple(sorted((ks[c], ks[(c + 1) % 3])))].append(fi)
    for (k1, k2), fs in ed.items():
        if len(fs) != 2:
            continue
        f1, f2 = fs
        a = uv_at(tris[f1], k1); b = uv_at(tris[f1], k2)
        c = uv_at(tris[f2], k1); d = uv_at(tris[f2], k2)
        if max(abs(a[0] - c[0]), abs(a[1] - c[1]), abs(b[0] - d[0]), abs(b[1] - d[1])) < 1e-5:
            par[find(f1)] = find(f2)
    groups = defaultdict(list)
    for fi in range(len(tris)):
        groups[find(fi)].append(fi)
    return list(groups.values())

def flips(tris):
    n = 0
    for _, uv in tris:
        a = sum(uv[i][0] * uv[(i + 1) % 3][1] - uv[(i + 1) % 3][0] * uv[i][1] for i in range(3)) / 2
        n += a < 0
    return n

def fit(zo, zr):
    rows, rhs = [], []
    for (xo, yo), (xr, yr) in zip(zo, zr):
        rows.append([xo, -yo, 1, 0]); rhs.append(xr)
        rows.append([yo, xo, 0, 1]); rhs.append(yr)
    A = [[0.0] * 4 for _ in range(4)]; bv = [0.0] * 4
    for r, y in zip(rows, rhs):
        for i in range(4):
            bv[i] += r[i] * y
            for j in range(4):
                A[i][j] += r[i] * r[j]
    M = [A[i] + [bv[i]] for i in range(4)]
    for c in range(4):
        p = max(range(c, 4), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        if abs(M[c][c]) < 1e-12:
            return None
        for r in range(4):
            if r != c:
                f = M[r][c] / M[c][c]
                for k in range(c, 5):
                    M[r][k] -= f * M[c][k]
    s = [M[i][4] / M[i][i] for i in range(4)]
    res = [sum(r[i] * s[i] for i in range(4)) - y for r, y in zip(rows, rhs)]
    return math.sqrt(sum(x * x for x in res) / len(res))

def main():
    oracle_path, app_path, out_path = sys.argv[1], sys.argv[2], sys.argv[3]
    O = load_oracle(oracle_path); A = load_app(app_path)
    app_by_set = defaultdict(list)
    for i, (ks, _) in enumerate(A):
        app_by_set[frozenset(ks)].append(i)
    oc = charts(O); ac = charts(A)
    rms_list = []; unmatched_tri = 0; cocok = 0
    for ch in oc:
        zo, zr = [], []
        ok = True
        for fi in ch:
            ks, uv = O[fi]
            cand = app_by_set.get(frozenset(ks))
            if not cand:
                ok = False; unmatched_tri += 1; continue
            aks, auv = A[cand[0]]
            m = dict(zip(aks, auv))
            for c in range(3):
                zo.append(uv[c]); zr.append(m[ks[c]])
        if not ok or len(zo) < 3:
            continue
        r = fit(zo, zr)
        if r is None:
            continue
        rms_list.append((r, len(ch)))
        if r < 0.005:
            cocok += 1
    rms_list.sort()
    lines = [
        '# Perbandingan UV: acuan Blender 3.4.1 vs aplikasi',
        '',
        f'- Muka acuan: {len(O)}, chart acuan: {len(oc)}',
        f'- Muka aplikasi: {len(A)}, chart aplikasi: {len(ac)}',
        f'- Muka acuan tanpa pasangan posisi di aplikasi: {unmatched_tri}',
        f'- Muka terbalik (UV negatif): acuan {flips(O)}, aplikasi {flips(A)}',
        f'- Chart acuan yang cocok (RMS < 0.005 setelah similitude): {cocok} dari {len(oc)}',
    ]
    if rms_list:
        med = rms_list[len(rms_list) // 2][0]
        lines.append(f'- RMS median {med:.5f}, min {rms_list[0][0]:.5f}, maks {rms_list[-1][0]:.5f}')
    lines += ['', 'Chart terbesar (muka, RMS):']
    big = sorted(zip([len(c) for c in oc], range(len(oc))), reverse=True)[:10]
    for sz, _ in big:
        match = [r for r, n in rms_list if n == sz]
        lines.append(f'- {sz} muka, RMS {min(match):.5f}' if match else f'- {sz} muka, tanpa pasangan')
    open(out_path, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    print('\n'.join(lines))

if __name__ == '__main__':
    main()

# Menggabungkan template + potongan blok menjadi satu file HTML siap pakai (untuk HP).
# Perubahan kecil pada file besar didaftarkan di split/patches.json (lihat aturan di file itu).
import os, re, sys, json
HERE=os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'..','out','blender_studio.html')
tpl=open(os.path.join(HERE,'template.html'),encoding='utf-8',newline='').read()
def block(name):
    d=os.path.join(HERE,'blocks',name)
    parts=sorted(os.listdir(d))
    return ''.join(open(os.path.join(d,p),encoding='utf-8',newline='').read() for p in parts)
def sub(m):
    return block(m.group(1))
res=re.sub(r'^@@BLOCK (\w+)@@\n', sub, tpl, flags=re.M)
assert '@@BLOCK' not in res, 'marker belum terganti'
# Hash commit sumber (7 karakter) ditanam ke HTML. Dipakai di metadata GLB (asset.generator).
# Ini substitusi teks saat build, bukan patch: tidak mengubah logika apa pun.
import subprocess
def _build_commit():
    c = os.environ.get('BUILD_COMMIT', '').strip()
    if not c:
        try: c = subprocess.check_output(['git', 'rev-parse', '--short=7', 'HEAD'], cwd=HERE, stderr=subprocess.DEVNULL).decode().strip()
        except Exception: c = 'unknown'
    return c[:7] or 'unknown'
res = res.replace('@@BUILD_COMMIT@@', _build_commit())

# Penggantian teks dari split/patches.json. Setiap "old" harus ada tepat sekali di HTML hasil gabungan.
# Kalau tidak, build berhenti dan tidak ada yang dikomit.
pj = os.path.join(HERE, 'patches.json')
if os.path.exists(pj):
    for p in json.load(open(pj, encoding='utf-8')):
        n = res.count(p['old'])
        assert n == 1, 'patch "%s" tidak cocok tepat sekali (ditemukan %dx)' % (p.get('nama', '?'), n)
        res = res.replace(p['old'], p['new'])
        print('patch diterapkan:', p.get('nama', '?'))

with open(out,'w',encoding='utf-8',newline='') as f: f.write(res)
print('wrote', os.path.abspath(out), len(res), 'bytes')

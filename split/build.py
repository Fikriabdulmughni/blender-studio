# Menggabungkan template + potongan blok menjadi satu file HTML siap pakai (untuk HP).
import os, re, sys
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

# Patch sementara untuk impor FBX (lihat FBX_TUGAS.md). Dihapus setelah perubahan yang sama
# ditulis permanen di app_main/08.js. Setiap patch harus cocok tepat sekali, kalau tidak build berhenti.
PATCHES = [
    # 1) Rig FBX: tulang tanpa bobot tetap ditulis sebagai Cluster (seperti Blender).
    ('if (!jo || !uidById.has(jo.id) || perJoint[j].idx.length === 0) return;',
     'if (!jo || !uidById.has(jo.id)) return;'),
    # 2) Dedupe tulang saat impor: tulang dengan nama sama hanya dibuat sekali.
    #    FBXLoader menyalin tulang per mesh ber-skin; salinan dipetakan ke objek pertama.
    ('        const nodeToCreated = new Map();\n',
     '        const nodeToCreated = new Map();\n        const boneByName = new Map();\n'),
    ('          const isBoneNode = Boolean(node.isBone || (node.userData && node.userData.blenderIsArmature));\n',
     '          const isBoneNode = Boolean(node.isBone || (node.userData && node.userData.blenderIsArmature));\n'
     '          if (isBoneNode && boneByName.has(node.name)) { nodeToCreated.set(node, boneByName.get(node.name)); return; }\n'),
    ('          nodeToCreated.set(node, created);\n',
     '          nodeToCreated.set(node, created);\n'
     '          if (isBoneNode && !boneByName.has(node.name)) boneByName.set(node.name, created);\n'),
]
for old, new in PATCHES:
    n = res.count(old)
    assert n == 1, 'patch tidak cocok tepat sekali (ditemukan ' + str(n) + 'x): ' + old[:60]
    res = res.replace(old, new)

with open(out,'w',encoding='utf-8',newline='') as f: f.write(res)
print('wrote', os.path.abspath(out), len(res), 'bytes')

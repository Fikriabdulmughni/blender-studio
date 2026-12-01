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

with open(out,'w',encoding='utf-8',newline='') as f: f.write(res)
print('wrote', os.path.abspath(out), len(res), 'bytes')

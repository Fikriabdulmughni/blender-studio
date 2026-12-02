# Memeriksa pemetaan di blender_ref.json di dua sisi:
#  - sisi Blender: file dan regex ada di sumber Blender (BLENDER_SRC, tag yang tertulis di JSON)
#  - sisi aplikasi: file dan regex ada di repo ini
# Keluar dengan kode 1 kalau ada yang tidak ditemukan.
import json, os, re, sys, subprocess
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
ref = json.load(open(os.path.join(HERE, 'blender_ref.json'), encoding='utf-8'))
src = os.environ.get('BLENDER_SRC') or (sys.argv[1] if len(sys.argv) > 1 else None)
add = os.environ.get('BLENDER_ADDONS_SRC')
if not src or not os.path.isdir(src):
    print('BLENDER_SRC tidak ditemukan. Isi dengan folder klon Blender', ref['blender_tag']); sys.exit(2)
if not add or not os.path.isdir(add):
    print('BLENDER_ADDONS_SRC tidak ditemukan. Isi dengan folder klon blender-addons', ref['blender_tag']); sys.exit(2)
roots = {'blender': src, 'addons': add}
try:
    head = subprocess.check_output(['git', '-C', src, 'rev-parse', '--short=7', 'HEAD']).decode().strip()
    tag = subprocess.check_output(['git', '-C', src, 'describe', '--tags', '--exact-match'], stderr=subprocess.DEVNULL).decode().strip()
except Exception:
    head, tag = '?', '?'
print(f"Blender: tag {tag} commit {head} (diharapkan {ref['blender_tag']} {ref['blender_commit']})")
print(f"Addons: diharapkan {ref.get('blender_addons_tag')} {ref.get('blender_addons_commit')}")
bad = 0
for it in ref['items']:
    ok_b = False; ok_a = False
    bp = os.path.join(roots[it.get('repo','blender')], it['blender_file'])
    if os.path.isfile(bp):
        ok_b = re.search(it['blender_regex'], open(bp, encoding='utf-8', errors='replace').read()) is not None
    ap = os.path.join(ROOT, it['app_file'])
    if os.path.isfile(ap):
        ok_a = re.search(it['app_regex'], open(ap, encoding='utf-8', errors='replace').read()) is not None
    status = 'OK' if ok_b and ok_a else 'GAGAL'
    if status != 'OK': bad += 1
    print(f"{status:6} {it['id']:28} blender:{'ya' if ok_b else 'tidak'}  app:{'ya' if ok_a else 'tidak'}  {it['fitur']}")
print('ringkasan: gagal', bad, 'dari', len(ref['items']))
sys.exit(1 if bad else 0)

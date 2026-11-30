"""
Tes round-trip FBX: buat scene (2 kubus dengan posisi, rotasi, skala berbeda),
ekspor FBX, impor ulang, lalu bandingkan jumlah vertex, posisi vertex di dunia,
bounding box, dan transform per objek.

Pemakaian:  python3 tests/fbx_roundtrip_test.py
Butuh: pip install playwright && python3 -m playwright install chromium
Membaca blender_studio.html di root repo (hasil build). Berkas FBX ditulis ke folder sementara.
"""
import hashlib, os, sys, tempfile
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = "file://" + os.path.abspath(os.path.join(HERE, "..", "blender_studio.html"))

SNAP_JS = """() => window.studio.state.objects.filter(o => !o.isCamera && !o.isLight && !o.isEmpty).map(o => {
  o.mesh.updateMatrixWorld(true);
  const pts = []; let minx=1e9,miny=1e9,minz=1e9,maxx=-1e9,maxy=-1e9,maxz=-1e9;
  const v = new (o.mesh.position.constructor)();
  o.mesh.traverse(c => {
    if (!c.isMesh || !c.geometry || !c.geometry.attributes.position) return;
    c.updateMatrixWorld(true);
    const p = c.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(c.matrixWorld);
      pts.push([v.x, v.y, v.z]);
      minx=Math.min(minx,v.x); miny=Math.min(miny,v.y); minz=Math.min(minz,v.z);
      maxx=Math.max(maxx,v.x); maxy=Math.max(maxy,v.y); maxz=Math.max(maxz,v.z);
    }
  });
  return { name: o.name, verts: pts.length, pts,
    bbox: [minx,miny,minz,maxx,maxy,maxz],
    pos: [o.mesh.position.x,o.mesh.position.y,o.mesh.position.z],
    scl: [o.mesh.scale.x,o.mesh.scale.y,o.mesh.scale.z] };
})"""

def key(pts):
    rows = sorted(tuple(round(c, 3) for c in p) for p in pts)
    return hashlib.md5(repr(rows).encode()).hexdigest()

def main():
    tmp = tempfile.mkdtemp(prefix="fbxrt_")
    fails = []
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--no-sandbox"])
        ctx = br.new_context(accept_downloads=True, viewport={"width": 412, "height": 800})
        ctx.add_init_script("window.showSaveFilePicker = undefined;")
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(APP); pg.evaluate("() => localStorage.clear()"); pg.reload(); pg.wait_for_timeout(2000)

        def setv(i, v):
            pg.evaluate("([i,v]) => { const e=document.getElementById(i); e.value=v; e.dispatchEvent(new Event('change',{bubbles:true})); }", [i, str(v)])
            pg.wait_for_timeout(120)

        # Kubus 1 (default): posisi, rotasi, skala berbeda
        for i, v in [("pos-x", 1), ("pos-y", 2), ("pos-z", 3), ("rot-x", 30), ("rot-y", 45), ("scl-x", 2), ("scl-y", 1), ("scl-z", 0.5)]:
            setv(i, v)
        # Kubus 2
        pg.evaluate("() => document.querySelector('[data-action=\"add-cube\"]').click()"); pg.wait_for_timeout(300)
        for i, v in [("pos-x", -4), ("pos-y", 0), ("pos-z", 1), ("rot-z", 20), ("scl-x", 1.5)]:
            setv(i, v)

        before = pg.evaluate(SNAP_JS)

        # Ekspor FBX lewat menu + dialog
        pg.evaluate("() => document.querySelector('[data-action=\"export-fbx\"]').click()"); pg.wait_for_timeout(300)
        with pg.expect_download(timeout=60000) as dl:
            pg.evaluate("""() => { document.getElementById('exp-save').click(); }""")
        d = dl.value
        fbx_path = os.path.join(tmp, d.suggested_filename)
        d.save_as(fbx_path)
        print("FBX ditulis:", fbx_path, os.path.getsize(fbx_path), "byte")

        # Impor ulang
        pg.set_input_files("#import-file-input", fbx_path); pg.wait_for_timeout(3000)
        after_all = pg.evaluate(SNAP_JS)
        after = after_all[len(before):]
        print("objek sebelum:", len(before), " hasil impor:", len(after))

        if len(after) != len(before):
            fails.append(f"jumlah objek beda: {len(before)} vs {len(after)}")
        for a, b in zip(before, after):
            ok_v = a["verts"] == b["verts"]
            ok_g = key(a["pts"]) == key(b["pts"])
            ok_b = all(abs(x - y) < 1e-3 for x, y in zip(a["bbox"], b["bbox"]))
            print(f"- {a['name']} -> {b['name']}: vertex {a['verts']}/{b['verts']} | posisi dunia sama: {ok_g} | bbox sama: {ok_b} | "
                  f"pos {a['pos']} vs {b['pos']} | skala {a['scl']} vs {b['scl']}")
            if not ok_v: fails.append(f"{a['name']}: jumlah vertex beda")
            if not ok_g: fails.append(f"{a['name']}: posisi vertex dunia beda")
            if not ok_b: fails.append(f"{a['name']}: bounding box beda")
        br.close()
    print("page errors:", errs or "tidak ada")
    print("HASIL:", "LOLOS" if not fails else "GAGAL: " + "; ".join(fails))
    return 0 if not fails else 1

if __name__ == "__main__":
    sys.exit(main())

"""
Tes round-trip GLB: impor -> export GLB -> impor ulang, lalu bandingkan jumlah node,
mesh, segitiga, dan skin. Tes ini hanya membaca dan menulis di folder sementara.

Pemakaian (dari folder mana pun):
    python3 tests/glb_roundtrip_test.py /path/ke/model.glb

Catatan:
- Model .glb TIDAK disimpan di repo. Berikan path-nya sebagai argumen.
- Butuh Playwright dan Chromium: pip install playwright && python3 -m playwright install chromium
- Di Chromium headless, dialog "simpan file" tidak bisa tampil, sehingga export akan
  menggantung. Karena itu `showSaveFilePicker` dinonaktifkan di tes ini, dan app
  memakai jalur download biasa. Di browser biasa, dialog tetap muncul seperti biasa.
- Tes ini membaca window.studio.state, yang tersedia di build biasa (blender_studio.html).
"""
import json
import os
import struct
import sys
import tempfile

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = "file://" + os.path.abspath(os.path.join(HERE, "..", "blender_studio.html"))

SNAP_JS = """() => window.studio.state.objects.map(o => {
  let v = 0;
  o.mesh.traverse(c => { if (c.isMesh && c.geometry && c.geometry.attributes.position) v += c.geometry.attributes.position.count; });
  return { name: o.name, verts: v };
})"""


def read_glb_json(path):
    with open(path, "rb") as f:
        data = f.read()
    length = struct.unpack("<I", data[12:16])[0]
    return json.loads(data[20:20 + length])


def triangles(j):
    total = 0
    for m in j.get("meshes", []):
        for prim in m["primitives"]:
            acc = prim.get("indices", prim["attributes"]["POSITION"])
            total += j["accessors"][acc]["count"] // 3
    return total


# Objek bawaan scene (Cube) ikut ter-export, bukan bagian dari model. Diabaikan saat membandingkan.
DEFAULT_NAMES = {"Cube"}


def summary(j):
    skip_nodes = {i for i, n in enumerate(j.get("nodes", [])) if n.get("name") in DEFAULT_NAMES}
    skip_meshes = {i for i, m in enumerate(j.get("meshes", [])) if m.get("name") in DEFAULT_NAMES}
    meshes = [m for i, m in enumerate(j.get("meshes", [])) if i not in skip_meshes]
    # Skin dihitung per daftar tulang unik: skin dengan tulang sama dianggap satu armature.
    unique_joint_sets = {tuple(sk.get("joints", [])) for sk in j.get("skins", [])}
    tris = 0
    for m in meshes:
        for prim in m["primitives"]:
            acc = prim.get("indices", prim["attributes"]["POSITION"])
            tris += j["accessors"][acc]["count"] // 3
    return {
        "nodes": len([i for i in range(len(j.get("nodes", []))) if i not in skip_nodes]),
        "meshes": len(meshes),
        "skins_unik": len(unique_joint_sets),
        "triangles": tris,
    }


def main():
    if len(sys.argv) < 2:
        print("Pemakaian: python3 tests/glb_roundtrip_test.py /path/ke/model.glb")
        return 2
    src = os.path.abspath(sys.argv[1])
    tmp = tempfile.mkdtemp(prefix="glb_roundtrip_")
    out = os.path.join(tmp, "roundtrip.glb")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=[
            "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
        ctx = browser.new_context(accept_downloads=True, viewport={"width": 900, "height": 700})
        ctx.add_init_script("delete window.showSaveFilePicker;")  # lihat catatan di atas
        errors = []

        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(APP)
        page.wait_for_timeout(2500)
        page.set_input_files("#import-file-input", src)
        page.wait_for_timeout(4000)
        before = page.evaluate(SNAP_JS)

        page.evaluate("() => document.querySelector('[data-action=\"export-glb\"]').click()")
        page.wait_for_timeout(500)
        with page.expect_download(timeout=30000) as dl:
            page.click("#exp-save")
        dl.value.save_as(out)

        page2 = ctx.new_page()
        page2.on("pageerror", lambda e: errors.append(str(e)))
        page2.goto(APP)
        page2.wait_for_timeout(2500)
        page2.set_input_files("#import-file-input", out)
        page2.wait_for_timeout(4000)
        after = page2.evaluate(SNAP_JS)
        browser.close()

    s_src = summary(read_glb_json(src))
    s_out = summary(read_glb_json(out))
    print("ASLI   :", s_src, "(tanpa Cube)")
    print("EXPORT :", s_out, "(tanpa Cube)")
    print("Objek di app setelah impor:", len(before), "| setelah impor ulang:", len(after))
    print("Error halaman:", errors[:5] if errors else "tidak ada")

    ok = (s_src["triangles"] == s_out["triangles"]
          and s_src["skins_unik"] == s_out["skins_unik"]
          and s_src["meshes"] == s_out["meshes"]
          and s_src["nodes"] == s_out["nodes"])
    print("HASIL:", "SAMA" if ok else "BERBEDA (cek segitiga, mesh, dan skin)")
    return 0 if ok and not errors else 1


if __name__ == "__main__":
    sys.exit(main())

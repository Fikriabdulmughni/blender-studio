# Tes Average Islands Scale. Acuan: Blender 3.4.1 GEO_uv_parametrizer_average (Scale UV aktif, Shear mati).
# Aturan yang diuji: rasio texel (luas 3D : luas UV) jadi sama antar chart terpilih, pusat chart tetap,
# muka yang tidak terpilih tidak berubah, dan satu chart saja tidak mengubah apa pun.
# Pemakaian: python3 tests/uv_average_test.py <path ke blender_studio.html>
import sys
from playwright.sync_api import sync_playwright

PATH = sys.argv[1]
hasil_ok = True


def cek(nama, kondisi):
    global hasil_ok
    print(("OK    " if kondisi else "GAGAL ") + nama)
    hasil_ok = hasil_ok and bool(kondisi)


# Setiap muka diberi kotak UV sendiri di posisi berbeda, dengan skala berbeda.
# Muka 0 dan 1 sengaja punya kerapatan texel berbeda (skala 0.2 vs 0.4).
PASANG_UV = """() => {
  const h = window.uvHelp, o = h.uvEditObj(), poly = h.getPoly(o);
  poly.faces.forEach((f, fi) => {
    const arr = h.uvEnsure(poly, fi);
    const s = (fi === 1) ? 0.4 : 0.2;
    const ox = fi * 1.2;
    f.forEach((_, k) => {
      const cx = (k === 1 || k === 2) ? 1 : 0, cy = (k >= 2) ? 1 : 0;
      arr[k] = [ox + s * cx, s * cy];
    });
  });
}"""

AMBIL = """() => {
  const h = window.uvHelp, poly = h.getPoly(h.uvEditObj());
  return poly.faces.map((f, fi) => f.map((_, k) => h.uvAt(poly, fi, k)));
}"""

# Rasio texel per muka (luas 3D : luas UV), dan pusat bbox UV-nya
RASIO = """() => {
  const h = window.uvHelp, poly = h.getPoly(h.uvEditObj());
  return poly.faces.map((f, fi) => {
    const p = f.map(vi => poly.verts[vi]);
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = v => Math.hypot(v[0], v[1], v[2]);
    const a3 = len(cr(sub(p[1], p[0]), sub(p[2], p[0]))) / 2 + len(cr(sub(p[2], p[0]), sub(p[3], p[0]))) / 2;
    const uv = h.uvAt ? poly.faces[fi].map((_, k) => h.uvAt(poly, fi, k)) : [];
    let auv = 0;
    for (let k = 0; k < uv.length; k++) {
      const a = uv[k], b = uv[(k + 1) % uv.length];
      auv += a[0] * b[1] - b[0] * a[1];
    }
    auv = Math.abs(auv) / 2;
    const us = uv.map(x => x[0]), vs = uv.map(x => x[1]);
    const pusat = [(Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2];
    return { rasio: a3 / auv, pusat };
  });
}"""

PILIH_MUKA = "(ids) => { window.uvEd.sel = new Set(ids.flatMap(fi => [0, 1, 2, 3].map(k => fi + ':' + k))); }"


def sama_uv(a, b, eps=1e-6):
    for fa, fb in zip(a, b):
        for p, q in zip(fa, fb):
            if abs(p[0] - q[0]) > eps or abs(p[1] - q[1]) > eps:
                return False
    return True


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = b.new_page(viewport={"width": 412, "height": 800})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))

    def muat():
        pg.goto("file://" + PATH)
        pg.wait_for_timeout(2500)
        pg.click("button.ws-tab[data-ws='uv']")
        pg.wait_for_timeout(1200)
        pg.evaluate(PASANG_UV)

    # Kasus 1: dua muka dengan kerapatan berbeda. Setelah Average, rasionya harus sama dan pusat tetap.
    muat()
    cek("kube punya 6 muka bersegi empat", pg.evaluate("() => window.uvHelp.getPoly(window.uvHelp.uvEditObj()).faces.every(f => f.length === 4)") and True)
    sebelum = pg.evaluate(RASIO)
    uv_sebelum = pg.evaluate(AMBIL)
    pg.evaluate(PILIH_MUKA, [0, 1])
    ok = pg.evaluate("() => window.uvAverageApi.run()")
    cek("Average berjalan pada dua chart terpilih", ok is True)
    sesudah = pg.evaluate(RASIO)
    uv_sesudah = pg.evaluate(AMBIL)
    r0, r1 = sesudah[0]["rasio"], sesudah[1]["rasio"]
    cek("rasio texel muka 0 dan 1 sama setelah Average", abs(r0 - r1) / max(r0, 1e-9) < 1e-3)
    cek("rasio texel berubah dari kondisi awal (ada yang diperbaiki)",
        abs(sebelum[0]["rasio"] - sebelum[1]["rasio"]) / max(sebelum[0]["rasio"], 1e-9) > 1e-3)
    cek("pusat chart muka 0 tetap", all(abs(sebelum[i]["pusat"][j] - sesudah[i]["pusat"][j]) < 1e-5
                                       for i in (0, 1) for j in (0, 1)))
    cek("muka yang tidak terpilih tidak berubah",
        sama_uv([uv_sebelum[i] for i in range(2, 6)], [uv_sesudah[i] for i in range(2, 6)]))
    cek("tidak ada error halaman (kasus 1)", not errs)

    # Kasus 2: hanya satu chart terpilih. Blender tidak mengubah apa pun (rasio total sama dengan dirinya sendiri).
    muat()
    uv_awal = pg.evaluate(AMBIL)
    pg.evaluate(PILIH_MUKA, [0])
    pg.evaluate("() => window.uvAverageApi.run()")
    cek("satu chart terpilih tidak mengubah UV", sama_uv(uv_awal, pg.evaluate(AMBIL)))
    cek("tidak ada error halaman (kasus 2)", not errs)

    # Kasus 3: tanpa seleksi, tidak ada yang dijalankan
    muat()
    pg.evaluate("() => { window.uvEd.sel = new Set(); }")
    ok = pg.evaluate("() => window.uvAverageApi.run()")
    cek("tanpa seleksi, Average tidak berjalan", ok is False)
    cek("tidak ada error halaman (kasus 3)", not errs)

    print("errors", errs[:5])
    b.close()

print("LULUS" if hasil_ok else "GAGAL")
sys.exit(0 if hasil_ok else 1)

# Tes alat Transform UV (geser, skala, putar lewat gizmo kotak) dan Stitch Use Limit.
# Pemakaian: python3 tests/uv_transform_test.py <path ke blender_studio.html>
import math
import sys
from playwright.sync_api import sync_playwright

PATH = sys.argv[1]
hasil_ok = True


def cek(nama, kondisi):
    global hasil_ok
    print(("OK    " if kondisi else "GAGAL ") + nama)
    hasil_ok = hasil_ok and bool(kondisi)


# Koordinat layar (client) dari koordinat UV
KE_LAYAR = """([u, v]) => {
  const h = window.uvHelp, c = document.getElementById('uv-preview-canvas');
  const p = h.uvToCanvas(c, u, v), r = c.getBoundingClientRect();
  return [r.left + p[0] * r.width / c.width, r.top + p[1] * r.height / c.height];
}"""

KOTAK = "() => window.uvTransformApi.kotak()"
SUDUT = "() => window.uvTransformApi.sudutUV()"


def muat(pg):
    pg.goto("file://" + PATH)
    pg.wait_for_timeout(2500)
    pg.click("button.ws-tab[data-ws='uv']")
    pg.wait_for_timeout(1200)


def seret(pg, dari, ke, langkah=8):
    pg.mouse.move(dari[0], dari[1]); pg.mouse.down()
    for i in range(1, langkah + 1):
        t = i / langkah
        pg.mouse.move(dari[0] + (ke[0] - dari[0]) * t, dari[1] + (ke[1] - dari[1]) * t)
    pg.mouse.up(); pg.wait_for_timeout(200)


def luas(sudut):
    # Luas poligon (shoelace) dari 4 sudut berurutan
    s = 0
    for i in range(len(sudut)):
        x1, y1 = sudut[i]; x2, y2 = sudut[(i + 1) % len(sudut)]
        s += x1 * y2 - x2 * y1
    return abs(s) / 2


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = b.new_page(viewport={"width": 412, "height": 800})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))

    # Kasus 1: pilih alat Transform dari toolbar
    muat(pg)
    pg.click("#uv-tool-transform"); pg.wait_for_timeout(150)
    cek("alat Transform aktif dari toolbar", pg.evaluate("() => window.uvToolApi.get()") == "transform")

    # Seleksi satu muka (4 sudut)
    pg.evaluate("() => { window.uvEd.sync = false; window.uvEd.sel = new Set(['0:0', '0:1', '0:2', '0:3']); }")
    k0 = pg.evaluate(KOTAK)
    cek("kotak pembatas seleksi tersedia", k0 is not None)
    pusat = [(k0["minU"] + k0["maxU"]) / 2, (k0["minV"] + k0["maxV"]) / 2]
    lebar0 = k0["maxU"] - k0["minU"]
    sudut0 = pg.evaluate(SUDUT)
    luas0 = luas(sudut0)

    # Kasus 2: geser (seret di dalam kotak)
    c = pg.evaluate(KE_LAYAR, pusat)
    seret(pg, c, [c[0] - 40, c[1]])
    k1 = pg.evaluate(KOTAK)
    cek("geser: seleksi bergeser ke kiri", k1["cu"] < k0["cu"] - 0.01)
    cek("geser: ukuran tidak berubah", abs((k1["maxU"] - k1["minU"]) - lebar0) < 1e-6)
    cek("tidak ada error halaman (geser)", not errs)

    # Kasus 3: skala (seret dari sudut kanan-atas ke arah pusat)
    k1 = pg.evaluate(KOTAK)
    sudut_kanan_atas = [k1["maxU"], k1["maxV"]]
    tengah = [k1["cu"], k1["cv"]]
    dari = pg.evaluate(KE_LAYAR, sudut_kanan_atas)
    ke_uv = [(sudut_kanan_atas[0] + tengah[0]) / 2, (sudut_kanan_atas[1] + tengah[1]) / 2]
    ke = pg.evaluate(KE_LAYAR, ke_uv)
    lebar_sebelum = k1["maxU"] - k1["minU"]
    seret(pg, dari, ke)
    k2 = pg.evaluate(KOTAK)
    lebar_sesudah = k2["maxU"] - k2["minU"]
    cek("skala: seleksi mengecil saat sudut diseret ke pusat", lebar_sesudah < lebar_sebelum * 0.85)
    cek("tidak ada error halaman (skala)", not errs)

    # Kasus 4: putar (seret dari luar kotak, sekitar 90 derajat)
    muat(pg)
    pg.click("#uv-tool-transform"); pg.wait_for_timeout(150)
    pg.evaluate("() => { window.uvEd.sync = false; window.uvEd.sel = new Set(['0:0', '0:1', '0:2', '0:3']); }")
    # Perkecil muka dulu agar ada ruang di luar kotak yang masih di dalam kanvas
    pg.evaluate("""() => { const h = window.uvHelp, poly = h.getPoly(h.uvEditObj());
      const arr = h.uvEnsure(poly, 0);
      arr[0] = [0.2, 0.2]; arr[1] = [0.6, 0.2]; arr[2] = [0.6, 0.6]; arr[3] = [0.2, 0.6]; }""")
    k = pg.evaluate(KOTAK)
    tengah = [k["cu"], k["cv"]]
    sudut_a = pg.evaluate(SUDUT)
    pusat_layar = pg.evaluate(KE_LAYAR, tengah)
    setengah = (k["maxU"] - k["minU"]) / 2
    jari_layar = pg.evaluate(KE_LAYAR, [tengah[0] + setengah, tengah[1]])
    R = abs(jari_layar[0] - pusat_layar[0]) + 40
    awal = [pusat_layar[0] + R, pusat_layar[1]]
    akhir = [pusat_layar[0], pusat_layar[1] - R]
    seret(pg, awal, akhir, langkah=12)
    sudut_b = pg.evaluate(SUDUT)
    a0 = math.atan2(sudut_a[0][1] - tengah[1], sudut_a[0][0] - tengah[0])
    a1 = math.atan2(sudut_b[0][1] - tengah[1], sudut_b[0][0] - tengah[0])
    beda = abs(((a1 - a0 + math.pi) % (2 * math.pi)) - math.pi)
    cek("putar: sudut berputar sekitar 90 derajat", abs(beda - math.pi / 2) < 0.1)
    cek("putar: luas muka tetap", abs(luas(sudut_b) - luas(sudut_a)) < 1e-4)
    cek("tidak ada error halaman (putar)", not errs)

    # Kasus 5: Stitch Use Limit. Dengan batas sangat kecil tidak ada sudut yang digeser.
    muat(pg)
    CARI = """() => {
      const h = window.uvHelp, o = h.uvEditObj(), poly = h.getPoly(o);
      const m = {};
      poly.faces.forEach((f, fi) => f.forEach((vi, k) => (m[vi] = m[vi] || []).push([fi, k])));
      for (const vi of Object.keys(m)) {
        const c = m[vi];
        const uvs = c.map(x => h.uvAt(poly, x[0], x[1]));
        if (uvs.some(p => uvs.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3))) return c[0];
      }
      return null;
    }"""
    a = pg.evaluate(CARI)
    if a:
        pg.evaluate("([a]) => { window.uvEd.sel = new Set([a[0] + ':' + a[1]]); }", [a])
        pg.evaluate("() => window.uvStitchApi.setLimit(false, 0.05)")
        cek("Stitch tanpa limit: ada sudut yang bisa digeser", len(pg.evaluate("() => window.uvStitchApi.hitung()")) >= 1)
        pg.evaluate("() => window.uvStitchApi.setLimit(true, 0.000001)")
        cek("Use Limit dengan batas sangat kecil: tidak ada sudut yang digeser",
            len(pg.evaluate("() => window.uvStitchApi.hitung()")) == 0)
        pg.evaluate("() => window.uvStitchApi.setLimit(true, 10)")
        cek("Use Limit dengan batas besar: sama seperti tanpa limit",
            len(pg.evaluate("() => window.uvStitchApi.hitung()")) >= 1)
        pg.evaluate("() => window.uvStitchApi.setLimit(false, 0.05)")
    cek("tidak ada error halaman (stitch limit)", not errs)

    print("errors", errs[:5])
    b.close()

print("LULUS" if hasil_ok else "GAGAL")
sys.exit(0 if hasil_ok else 1)

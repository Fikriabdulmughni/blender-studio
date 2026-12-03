# Tes Stitch UV (mode Titik, tanpa limit) di UV Editor. Acuan: Blender 3.4.1 UV_OT_stitch.
# Aturan yang diuji: sudut terpilih pindah ke salinan TIDAK terpilih yang paling dekat;
# kalau semua salinan ikut terpilih, semuanya berkumpul di satu posisi (midpoint).
# Pemakaian: python3 tests/uv_stitch_test.py <path ke blender_studio.html>
import sys
from playwright.sync_api import sync_playwright

PATH = sys.argv[1]
hasil_ok = True


def cek(nama, kondisi):
    global hasil_ok
    print(("OK    " if kondisi else "GAGAL ") + nama)
    hasil_ok = hasil_ok and bool(kondisi)


def muat(pg):
    pg.goto("file://" + PATH)
    pg.wait_for_timeout(2500)
    pg.click("button.ws-tab[data-ws='uv']")
    pg.wait_for_timeout(1200)


# Kumpulkan sudut per vertex 3D; ambil satu vertex yang punya dua UV berbeda di antara salinannya.
CARI_VERTEX = """() => {
  const h = window.uvHelp, o = h.uvEditObj(), poly = h.getPoly(o);
  const m = {};
  poly.faces.forEach((f, fi) => f.forEach((vi, k) => (m[vi] = m[vi] || []).push([fi, k])));
  for (const vi of Object.keys(m)) {
    const c = m[vi];
    const uvs = c.map(x => h.uvAt(poly, x[0], x[1]));
    const beda = uvs.some(p => uvs.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3));
    if (beda) return { vi, sudut: c };
  }
  return null;
}"""

# Salinan terdekat yang tidak terpilih, dengan UV berbeda (aturan target Stitch)
TARGET_TERDEKAT = """([fi, k, lainnya]) => {
  const h = window.uvHelp, poly = h.getPoly(h.uvEditObj());
  const vi = poly.faces[fi][k], uvSaya = h.uvAt(poly, fi, k);
  let best = null, dMin = Infinity;
  poly.faces.forEach((f, gi) => f.forEach((v, gk) => {
    if (v !== vi || (gi === fi && gk === k)) return;
    if (lainnya.some(x => x[0] === gi && x[1] === gk)) return;
    const p = h.uvAt(poly, gi, gk), d = Math.hypot(p[0] - uvSaya[0], p[1] - uvSaya[1]);
    if (d > 1e-5 && d < dMin) { dMin = d; best = p; }
  }));
  return best;
}"""

UV_SUDUT = "([fi, k]) => { const h = window.uvHelp; return h.uvAt(h.getPoly(h.uvEditObj()), fi, k); }"


def kunci(x):
    return x[0] + ':' + str(x[1])


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = b.new_page(viewport={"width": 412, "height": 800})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))

    # Kasus 1: hanya satu sudut A yang terpilih. A harus pindah ke salinan tak terpilih terdekat.
    muat(pg)
    v = pg.evaluate(CARI_VERTEX)
    cek("ada vertex 3D dengan salinan UV berbeda di kubus", v is not None)
    if v:
        a = v["sudut"][0]
        pg.evaluate("([a]) => { window.uvEd.sel = new Set([a[0] + ':' + a[1]]); }", [a])
        harap = pg.evaluate(TARGET_TERDEKAT, [a[0], a[1], []])
        n = pg.evaluate("() => window.uvStitchApi.stitch()")
        cek("Stitch menggeser 1 sudut", n == 1)
        ua = pg.evaluate(UV_SUDUT, a)
        cek("sudut A pindah ke salinan terdekat yang tidak terpilih",
            harap is not None and abs(ua[0] - harap[0]) < 1e-6 and abs(ua[1] - harap[1]) < 1e-6)
    cek("tidak ada error halaman (kasus 1)", not errs)

    # Kasus 2: semua sudut di satu vertex terpilih. Semuanya harus berkumpul di satu UV.
    muat(pg)
    v = pg.evaluate(CARI_VERTEX)
    if v:
        pg.evaluate("([s]) => { window.uvEd.sel = new Set(s.map(x => x[0] + ':' + x[1])); }", [v["sudut"]])
        n = pg.evaluate("() => window.uvStitchApi.stitch()")
        uvs = [pg.evaluate(UV_SUDUT, x) for x in v["sudut"]]
        cek("semua sudut terpilih di vertex digeser", n >= 2)
        sama = all(abs(q[0] - uvs[0][0]) < 1e-6 and abs(q[1] - uvs[0][1]) < 1e-6 for q in uvs)
        cek("semua sudut terpilih berkumpul di satu UV (midpoint)", sama)
    cek("tidak ada error halaman (kasus 2)", not errs)

    # Kasus 3: tanpa seleksi, Stitch tidak mengubah apa pun dan tidak error
    muat(pg)
    pg.evaluate("() => { window.uvEd.sel = new Set(); }")
    n = pg.evaluate("() => window.uvStitchApi.stitch()")
    cek("tanpa seleksi, tidak ada yang digeser", n == 0)
    cek("tidak ada error halaman (kasus 3)", not errs)

    print("errors", errs[:5])
    b.close()

print("LULUS" if hasil_ok else "GAGAL")
sys.exit(0 if hasil_ok else 1)

# Tes Snap Selection UV (Pixel dan Adjacent Unselected). Acuan: Blender 3.4.1 UV_OT_snap_selected.
# Pemakaian: python3 tests/uv_snap_test.py <path ke blender_studio.html>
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


# Vertex 3D dengan lebih dari satu sudut, dan UV-nya berbeda (ada salinan tak terpilih)
CARI_VERTEX = """() => {
  const h = window.uvHelp, o = h.uvEditObj(), poly = h.getPoly(o);
  const m = {};
  poly.faces.forEach((f, fi) => f.forEach((vi, k) => (m[vi] = m[vi] || []).push([fi, k])));
  for (const vi of Object.keys(m)) {
    const c = m[vi];
    const uvs = c.map(x => h.uvAt(poly, x[0], x[1]));
    if (uvs.some(p => uvs.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3))) return c;
  }
  return null;
}"""

# Rata-rata UV sudut tak terpilih di vertex yang sama (oracle untuk Adjacent Unselected)
RATA_TETANGGA = """([a, sel]) => {
  const h = window.uvHelp, poly = h.getPoly(h.uvEditObj());
  const vi = poly.faces[a[0]][a[1]];
  let su = 0, sv = 0, n = 0;
  poly.faces.forEach((f, fi) => f.forEach((v, k) => {
    if (v !== vi) return;
    if (sel.some(x => x[0] === fi && x[1] === k)) return;
    const p = h.uvAt(poly, fi, k); su += p[0]; sv += p[1]; n++;
  }));
  return n ? [su / n, sv / n] : null;
}"""

UV_SUDUT = "([fi, k]) => { const h = window.uvHelp; return h.uvAt(h.getPoly(h.uvEditObj()), fi, k); }"


def dekat(a, b, eps=1e-6):
    return a is not None and b is not None and abs(a[0] - b[0]) < eps and abs(a[1] - b[1]) < eps


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = b.new_page(viewport={"width": 412, "height": 800})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))

    # Kasus 1: Snap Pixel. Sudut terpilih harus berada tepat di grid 256 px.
    muat(pg)
    c = pg.evaluate(CARI_VERTEX)
    cek("ada vertex dengan sudut UV berbeda", c is not None)
    if c:
        a = c[0]
        pg.evaluate("([a]) => { window.uvEd.sel = new Set([a[0] + ':' + a[1]]); }", [a])
        asal = pg.evaluate(UV_SUDUT, a)
        n = pg.evaluate("() => window.uvSnapApi.pixels()")
        uv = pg.evaluate(UV_SUDUT, a)
        harap = [round(asal[0] * 256) / 256, round(asal[1] * 256) / 256]
        cek("Snap Pixel menggeser 1 sudut", n == 1)
        cek("sudut terpilih ada di grid 256 px", dekat(uv, harap))
    cek("tidak ada error halaman (pixel)", not errs)

    # Kasus 2: Snap Adjacent. Sudut terpilih jadi rata-rata salinan yang tidak terpilih.
    muat(pg)
    c = pg.evaluate(CARI_VERTEX)
    if c:
        a = c[0]
        pg.evaluate("([a]) => { window.uvEd.sel = new Set([a[0] + ':' + a[1]]); }", [a])
        harap = pg.evaluate(RATA_TETANGGA, [a, [a]])
        n = pg.evaluate("() => window.uvSnapApi.adjacent()")
        uv = pg.evaluate(UV_SUDUT, a)
        cek("Snap Adjacent menggeser 1 sudut", n == 1)
        cek("sudut terpilih pindah ke rata-rata tetangga tak terpilih", dekat(uv, harap))
    cek("tidak ada error halaman (adjacent)", not errs)

    # Kasus 3: Snap Adjacent tanpa tetangga tak terpilih (semua sudut vertex terpilih) tidak mengubah apa pun
    muat(pg)
    c = pg.evaluate(CARI_VERTEX)
    if c:
        pg.evaluate("([s]) => { window.uvEd.sel = new Set(s.map(x => x[0] + ':' + x[1])); }", [c])
        n = pg.evaluate("() => window.uvSnapApi.adjacent()")
        cek("tanpa tetangga tak terpilih, tidak ada yang digeser", n == 0)
    cek("tidak ada error halaman (tanpa tetangga)", not errs)

    # Kasus 4: tanpa seleksi, kedua snap tidak mengubah apa pun
    muat(pg)
    pg.evaluate("() => { window.uvEd.sel = new Set(); }")
    n1 = pg.evaluate("() => window.uvSnapApi.pixels()")
    n2 = pg.evaluate("() => window.uvSnapApi.adjacent()")
    cek("tanpa seleksi, Snap Pixel dan Adjacent tidak menggeser apa pun", n1 == 0 and n2 == 0)
    cek("tidak ada error halaman (tanpa seleksi)", not errs)

    print("errors", errs[:5])
    b.close()

print("LULUS" if hasil_ok else "GAGAL")
sys.exit(0 if hasil_ok else 1)

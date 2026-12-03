# Tes alat toolbar UV: Kursor 2D, Geser, Catat, Sampel, dan Snap Cursor. Pilih (default) tidak berubah.
# Pemakaian: python3 tests/uv_tools_test.py <path ke blender_studio.html>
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

UV_SUDUT = "([fi, k]) => { const h = window.uvHelp; return h.uvAt(h.getPoly(h.uvEditObj()), fi, k); }"


def dekat(a, b, eps=1e-6):
    return abs(a[0] - b[0]) < eps and abs(a[1] - b[1]) < eps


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

    def klik_alat(id_):
        pg.click("#uv-tool-" + id_)
        pg.wait_for_timeout(150)

    def layar(uv):
        return pg.evaluate(KE_LAYAR, uv)

    # Kasus 1: Kursor 2D. Ketuk di titik UV (0.3, 0.7) memindahkan kursor ke sana.
    muat()
    cek("kursor default di (0.5, 0.5)", dekat(pg.evaluate("() => window.uvToolApi.cursor()"), [0.5, 0.5], 1e-9))
    klik_alat("cursor")
    cek("alat Kursor aktif", pg.evaluate("() => window.uvToolApi.get()") == "cursor")
    x, y = layar([0.3, 0.7])
    pg.mouse.click(x, y); pg.wait_for_timeout(200)
    c = pg.evaluate("() => window.uvToolApi.cursor()")
    cek("ketuk dengan alat Kursor memindahkan kursor ke (0.3, 0.7)", abs(c[0] - 0.3) < 0.01 and abs(c[1] - 0.7) < 0.01)
    cek("tidak ada error halaman (kursor)", not errs)

    # Snap Cursor: sudut terpilih pindah ke kursor
    pg.evaluate("() => { window.uvEd.sel = new Set(['0:0']); }")
    n = pg.evaluate("() => window.uvSnapApi.cursor()")
    uv = pg.evaluate(UV_SUDUT, [0, 0])
    cek("Snap Cursor menggeser sudut terpilih ke kursor", n == 1 and dekat(uv, pg.evaluate("() => window.uvToolApi.cursor()"), 1e-9))

    # Snap Cursor (Offset): pusat seleksi pindah ke kursor
    muat()
    pg.evaluate("() => window.uvToolApi.setCursor(0.7, 0.7)")
    pg.evaluate("() => { window.uvEd.sel = new Set(['0:0', '0:1', '0:2', '0:3']); }")
    pg.evaluate("() => window.uvSnapApi.cursorOffset()")
    pusat = [0, 0]
    for k in range(4):
        q = pg.evaluate(UV_SUDUT, [0, k])
        pusat[0] += q[0] / 4; pusat[1] += q[1] / 4
    cek("Snap Cursor (Offset) memindahkan pusat seleksi ke kursor", abs(pusat[0] - 0.7) < 1e-6 and abs(pusat[1] - 0.7) < 1e-6)
    cek("tidak ada error halaman (snap kursor)", not errs)

    # Kasus 2: Geser. Ketuk tidak memilih apa pun.
    muat()
    klik_alat("move")
    pg.evaluate("() => { window.uvEd.sel = new Set(); }")
    uv0 = pg.evaluate(UV_SUDUT, [0, 0])
    x, y = layar(uv0)
    pg.mouse.click(x, y); pg.wait_for_timeout(200)
    cek("alat Geser: ketuk tidak memilih apa pun", pg.evaluate("() => window.uvEd.sel.size") == 0)
    cek("alat Geser: ketuk tidak menggeser UV", dekat(pg.evaluate(UV_SUDUT, [0, 0]), uv0))
    cek("tidak ada error halaman (geser)", not errs)

    # Kasus 3: Catat. Seret menghasilkan satu coretan dan tidak menggeser UV yang terpilih.
    muat()
    klik_alat("annotate")
    pg.evaluate("() => { window.uvEd.sel = new Set(['0:0']); }")
    uv0 = pg.evaluate(UV_SUDUT, [0, 0])
    a = layar([0.2, 0.2]); bq = layar([0.6, 0.6])
    pg.mouse.move(a[0], a[1]); pg.mouse.down()
    for i in range(1, 8):
        t = i / 7
        pg.mouse.move(a[0] + (bq[0] - a[0]) * t, a[1] + (bq[1] - a[1]) * t)
    pg.mouse.up(); pg.wait_for_timeout(200)
    cek("seret dengan alat Catat menghasilkan 1 coretan", pg.evaluate("() => window.uvToolApi.strokeCount()") == 1)
    cek("alat Catat tidak menggeser UV terpilih", dekat(pg.evaluate(UV_SUDUT, [0, 0]), uv0))
    cek("tidak ada error halaman (catat)", not errs)

    # Kasus 4: Sampel. Membaca warna pixel gambar latar di titik UV.
    muat()
    pg.evaluate("""() => new Promise(res => {
      const c = document.createElement('canvas'); c.width = 2; c.height = 2;
      const g = c.getContext('2d');
      g.fillStyle = '#ff0000'; g.fillRect(0, 0, 2, 2);
      g.fillStyle = '#00ff00'; g.fillRect(1, 1, 1, 1);
      const img = new Image();
      img.onload = () => { window.uvEd.bg = img; res(true); };
      img.src = c.toDataURL();
    })""")
    # (0.25, 0.25) -> kolom 0, baris bawah (v rendah = baris terakhir). Pixel (0,1) = merah.
    rgba = pg.evaluate("() => window.uvToolApi.sample(0.25, 0.25)")
    cek("Sampel membaca pixel merah di kiri bawah", rgba is not None and rgba[0] == 255 and rgba[1] == 0 and rgba[2] == 0)
    # (0.75, 0.25) -> kolom 1, baris bawah gambar = pixel (1,1) = hijau (v rendah = bawah gambar)
    rgba2 = pg.evaluate("() => window.uvToolApi.sample(0.75, 0.25)")
    cek("Sampel membaca pixel hijau di kanan bawah (v rendah = bawah gambar)",
        rgba2 is not None and rgba2[1] == 255 and rgba2[0] == 0)
    cek("tidak ada error halaman (sampel)", not errs)

    # Kasus 5: Pilih (default) tetap seperti sebelumnya: ketuk memilih sudut.
    muat()
    pg.evaluate("() => { window.uvEd.sel = new Set(); }")
    uv0 = pg.evaluate(UV_SUDUT, [0, 0])
    x, y = layar(uv0)
    pg.mouse.click(x, y); pg.wait_for_timeout(200)
    cek("alat Pilih: ketuk memilih sudut", pg.evaluate("() => window.uvEd.sel.size") >= 1)
    cek("tidak ada error halaman (pilih)", not errs)

    print("errors", errs[:5])
    b.close()

print("LULUS" if hasil_ok else "GAGAL")
sys.exit(0 if hasil_ok else 1)

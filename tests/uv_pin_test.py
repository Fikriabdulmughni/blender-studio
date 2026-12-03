# Tes Pin UV: pin bertahan setelah UV disinkronkan ke geometri, dan ikut undo/redo.
# Pemakaian: python3 tests/uv_pin_test.py <path ke blender_studio.html>
import sys
from playwright.sync_api import sync_playwright

PATH = sys.argv[1]
hasil_ok = True


def cek(nama, kondisi):
    global hasil_ok
    print(("OK    " if kondisi else "GAGAL ") + nama)
    hasil_ok = hasil_ok and bool(kondisi)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = b.new_page(viewport={"width": 412, "height": 800})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto("file://" + PATH); pg.wait_for_timeout(2500)
    pg.click("button.ws-tab[data-ws='uv']"); pg.wait_for_timeout(1200)

    # Pilih dua sudut, lalu pin
    pg.evaluate("() => { window.uvEd.sel = new Set(['0:0', '0:1']); }")
    pg.evaluate("() => window.uvPinApi.ubah(true)")
    cek("Pin menyematkan 2 sudut", pg.evaluate("() => window.uvPinApi.count()") == 2)

    # Simulasikan perubahan UV yang disinkronkan ke geometri (seperti Stitch, Snap, Transform)
    pg.evaluate("() => { const h = window.uvHelp; h.syncPolyToGeometry(h.uvEditObj()); }")
    cek("pin bertahan setelah sinkron ke geometri", pg.evaluate("() => window.uvPinApi.count()") == 2)

    # Undo membatalkan Pin
    pg.keyboard.press("Control+z"); pg.wait_for_timeout(400)
    cek("Ctrl+Z membatalkan Pin (kembali 0 sudut)", pg.evaluate("() => window.uvPinApi.count()") == 0)

    # Redo mengembalikan Pin
    pg.keyboard.press("Control+Shift+z"); pg.wait_for_timeout(400)
    cek("Ctrl+Shift+Z mengembalikan Pin (2 sudut)", pg.evaluate("() => window.uvPinApi.count()") == 2)

    # Unpin mengurangi pin
    pg.evaluate("() => { window.uvEd.sel = new Set(['0:0']); }")
    pg.evaluate("() => window.uvPinApi.ubah(false)")
    cek("Unpin menghapus 1 sudut", pg.evaluate("() => window.uvPinApi.count()") == 1)

    # Tanpa seleksi, Pin tidak mengubah apa pun
    pg.evaluate("() => { window.uvEd.sel = new Set(); }")
    pg.evaluate("() => window.uvPinApi.ubah(true)")
    cek("tanpa seleksi, Pin tidak mengubah apa pun", pg.evaluate("() => window.uvPinApi.count()") == 1)

    cek("tidak ada error halaman", not errs)
    print("errors", errs[:5])
    b.close()

print("LULUS" if hasil_ok else "GAGAL")
sys.exit(0 if hasil_ok else 1)

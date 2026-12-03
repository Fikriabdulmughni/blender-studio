# Tes menu UV di ponsel: dropdown bisa di-scroll, tidak keluar layar, item cukup besar, dan Stitch di bawah bisa diklik.
# Pemakaian: python3 tests/uv_menu_hp_test.py <path ke blender_studio.html>
import sys
from playwright.sync_api import sync_playwright

PATH = sys.argv[1]
hasil_ok = True


def cek(nama, kondisi):
    global hasil_ok
    print(("OK    " if kondisi else "GAGAL ") + nama)
    hasil_ok = hasil_ok and bool(kondisi)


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

UV_SUDUT = "([fi, k]) => { const h = window.uvHelp; return h.uvAt(h.getPoly(h.uvEditObj()), fi, k); }"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
                          args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    ctx = b.new_context(viewport={"width": 412, "height": 800}, is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto("file://" + PATH); pg.wait_for_timeout(2500)
    pg.click("button.ws-tab[data-ws='uv']"); pg.wait_for_timeout(1200)

    # Buka menu UV
    btn = [x for x in pg.query_selector_all("#uv-menubar button") if x.inner_text().strip() == "UV"][0]
    btn.tap(); pg.wait_for_timeout(400)
    info = pg.evaluate("""() => {
      const drop = Array.from(document.querySelectorAll('#uv-menubar .uv-menu-drop')).find(d => d.style.display === 'block');
      if (!drop) return null;
      const r = drop.getBoundingClientRect();
      const items = Array.from(drop.children).map(c => c.getBoundingClientRect().height);
      return { bottom: r.bottom, vh: window.innerHeight, sh: drop.scrollHeight, ch: drop.clientHeight,
               overflow: getComputedStyle(drop).overflowY, minItem: Math.min(...items), jumlah: items.length };
    }""")
    cek("dropdown UV terbuka", info is not None)
    if info:
        cek("dropdown tidak keluar dari layar bawah", info["bottom"] <= info["vh"] + 1)
        cek("dropdown bisa di-scroll (isi lebih tinggi dari kotak)", info["sh"] > info["ch"] and info["overflow"] == "auto")
        cek("setiap item setinggi minimal 34 px", info["minItem"] >= 34)
        cek("item menu UV lengkap terdaftar (" + str(info["jumlah"]) + " item)", info["jumlah"] >= 14)

    # Stitch ada di bagian bawah menu. Harus bisa diklik setelah di-scroll, dan benar-benar menjalankan Stitch.
    c = pg.evaluate(CARI_VERTEX)
    cek("ada vertex dengan sudut UV berbeda", c is not None)
    if c:
        a = c[0]
        pg.evaluate("([a]) => { window.uvEd.sel = new Set([a[0] + ':' + a[1]]); }", [a])
        asal = pg.evaluate(UV_SUDUT, a)
        pg.evaluate("() => { document.querySelectorAll('.uv-drop-open').forEach(d => { d.style.display = 'none'; }); }")
        btn.tap(); pg.wait_for_timeout(300)
        item = pg.locator("#uv-menubar .uv-menu-drop:visible > div", has_text="Stitch").first
        item.scroll_into_view_if_needed(); item.tap(); pg.wait_for_timeout(400)
        uv = pg.evaluate(UV_SUDUT, a)
        cek("Stitch dari menu HP menggeser sudut terpilih", abs(uv[0] - asal[0]) > 1e-6 or abs(uv[1] - asal[1]) > 1e-6)

    cek("tidak ada error halaman", not errs)
    print("errors", errs[:5])
    b.close()

print("LULUS" if hasil_ok else "GAGAL")
sys.exit(0 if hasil_ok else 1)

"""
Tes Safe Areas dan Show Sensor di Camera View (overlay dari split/blocks/app_custom/02.js).

Cek: Action Safe 5%, Title Safe 10%, Show Sensor = bingkai, overlay ikut rasio output,
mematikan Safe Areas, dan keluar Camera View menyembunyikan overlay.

Pemakaian:  python3 tests/safe_areas_test.py
Butuh:      pip install playwright && python3 -m playwright install chromium
Membaca blender_studio.html di root repo (hasil build). Kode keluar 0 = lolos.
"""
import os, sys
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = 'file://' + os.path.abspath(os.path.join(HERE, '..', 'blender_studio.html'))


def overlays(pg):
    # Overlay kita: div dengan border, pointer-events none, z-index 5 di dalam viewport
    return pg.evaluate("""() => [...document.querySelectorAll('#viewport-container > div')]
      .filter(d => d.tagName === 'DIV' && d.style.pointerEvents === 'none' && d.style.zIndex === '5' && d.style.border !== '')
      .map(d => ({ shown: d.style.display !== 'none', l: parseFloat(d.style.left), t: parseFloat(d.style.top),
                   w: parseFloat(d.style.width), h: parseFloat(d.style.height) }))""")


def canvas(pg):
    return pg.evaluate("""() => { const c = document.getElementById('viewport-canvas');
      return { l: parseFloat(c.style.left), t: parseFloat(c.style.top), w: parseFloat(c.style.width), h: parseFloat(c.style.height) }; }""")


def main():
    errs = []
    results = []

    def check(name, cond):
        results.append(bool(cond))
        print(('PASS ' if cond else 'FAIL ') + name)

    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-sandbox'])
        pg = br.new_page(viewport={'width': 412, 'height': 800})
        pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(APP); pg.evaluate("() => localStorage.clear()"); pg.reload(); pg.wait_for_timeout(2000)

        def click(a):
            pg.evaluate(f"() => document.querySelector('[data-action=\"{a}\"]').click()")

        def setchk(i, v):
            pg.evaluate("([i,v]) => { const e=document.getElementById(i); e.checked=v; e.dispatchEvent(new Event('change',{bubbles:true})); }", [i, v])

        click('add-camera'); pg.wait_for_timeout(300)
        check('tanpa Camera View: overlay tersembunyi', all(not o['shown'] for o in overlays(pg)))

        click('cam-view'); pg.wait_for_timeout(700)
        setchk('cam-safe', True); setchk('cam-sensorshow', True); pg.wait_for_timeout(300)
        c = canvas(pg)
        ov = overlays(pg)
        check('overlay ditemukan (3 garis)', len(ov) == 3)
        if len(ov) == 3:
            act, title, sens = ov
            check('Action Safe tampil', act['shown'])
            check('Title Safe tampil', title['shown'])
            check('Show Sensor tampil', sens['shown'])
            check('Action Safe = 5% dari bingkai', abs(act['l'] - (c['l'] + 0.05 * c['w'])) < 1.5 and abs(act['w'] - 0.9 * c['w']) < 1.5)
            check('Title Safe = 10% dari bingkai', abs(title['l'] - (c['l'] + 0.10 * c['w'])) < 1.5 and abs(title['w'] - 0.8 * c['w']) < 1.5)
            check('Show Sensor = bingkai', abs(sens['l'] - c['l']) < 1.5 and abs(sens['w'] - c['w']) < 1.5)

        pg.evaluate("() => { ['out-res-x','out-res-y'].forEach((id,i)=>{ const e=document.getElementById(id); e.value=[1080,1920][i]; e.dispatchEvent(new Event('input',{bubbles:true})); }); }")
        pg.wait_for_timeout(400)
        c2 = canvas(pg); ov2 = overlays(pg)
        check('rasio 9:16: bingkai lebih sempit dari sebelumnya', c2['w'] < c['w'])
        if len(ov2) == 3:
            check('rasio 9:16: Action Safe ikut bingkai baru', abs(ov2[0]['w'] - 0.9 * c2['w']) < 1.5)

        setchk('cam-safe', False); pg.wait_for_timeout(300)
        ov3 = overlays(pg)
        check('Safe Areas dimatikan: Action/Title hilang', len(ov3) == 3 and not ov3[0]['shown'] and not ov3[1]['shown'])
        check('Show Sensor tetap tampil', len(ov3) == 3 and ov3[2]['shown'])

        click('cam-view'); pg.wait_for_timeout(900)
        check('keluar Camera View: semua overlay tersembunyi', all(not o['shown'] for o in overlays(pg)))
        check('keluar Camera View: canvas kembali penuh', pg.evaluate("() => document.getElementById('viewport-canvas').style.position") == '')
        print('page errors:', errs or 'tidak ada')
        br.close()

    ok = all(results) and not errs
    print('HASIL:', 'LOLOS' if ok else 'GAGAL')
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())

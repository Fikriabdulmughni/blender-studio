from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
        args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"])
    pg = b.new_page(viewport={"width":412,"height":800}); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)+" | "+(e.stack or "")[:300]))
    pg.goto("file:///home/claude/work/dbg_gz.html"); pg.wait_for_timeout(2500)
    pg.evaluate("() => { window.__add(); window.__add(); }"); pg.wait_for_timeout(200)
    n = pg.evaluate("() => window.__st().objects.length")
    print("objects", n, "osel before", pg.evaluate("() => window.__osel2().length"))
    pg.keyboard.press("a"); pg.wait_for_timeout(150)
    print("A -> selected", pg.evaluate("() => window.__osel2().length"), "active", pg.evaluate("() => !!window.__st().selectedId"))
    pg.keyboard.press("Alt+a"); pg.wait_for_timeout(150)
    print("Alt+A -> selected", pg.evaluate("() => window.__osel2().length"), "active", pg.evaluate("() => window.__st().selectedId"))
    pg.keyboard.press("Control+i"); pg.wait_for_timeout(150)
    print("Ctrl+I -> selected", pg.evaluate("() => window.__osel2().length"))
    pg.keyboard.press("Alt+a"); pg.wait_for_timeout(100)
    # menu Select: buka dari tombol, pilih All
    pg.click("#btn-tool-select"); pg.wait_for_timeout(100)
    print("menu visible", pg.evaluate("() => !document.getElementById('select-menu').hidden"))
    pg.click("[data-sel='all']"); pg.wait_for_timeout(150)
    print("menu All -> selected", pg.evaluate("() => window.__osel2().length"))
    # edit mode
    pg.keyboard.press("Tab"); pg.wait_for_timeout(300)
    print("mode", pg.evaluate("() => window.__st().interactionMode"))
    pg.keyboard.press("a"); pg.wait_for_timeout(150)
    r = pg.evaluate("() => { const st=window.__st(); const o=st.objects.find(x=>x.id===st.selectedId); const P=window.__gp(o); const es=st.editSelection; return { polyVerts: P.verts.length, polyFaces: P.faces.length, selV: es && es.vertIndices.length, selF: es && (es.faceIndices||[]).length, poly: es && es.poly }; }")
    print("edit A ->", r)
    pg.keyboard.press("Alt+a"); pg.wait_for_timeout(100)
    print("edit Alt+A ->", pg.evaluate("() => window.__st().editSelection"))
    pg.keyboard.press("a"); pg.keyboard.press("Control+i"); pg.wait_for_timeout(120)
    print("edit Ctrl+I after All ->", pg.evaluate("() => window.__st().editSelection"))
    print("errors", errs[:5]); b.close()

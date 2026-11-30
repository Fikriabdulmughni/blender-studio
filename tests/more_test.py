from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
        args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"])
    pg = b.new_page(viewport={"width":412,"height":800}); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file:///home/claude/work/dbg_gz.html"); pg.wait_for_timeout(2500)
    pg.keyboard.press("Tab"); pg.wait_for_timeout(300)
    pg.evaluate("() => { const st=window.__st(); const o=st.objects.find(x=>x.id===st.selectedId); st.editSelection={objId:o.id, vertIndices:[0], faceIndices:[], poly:true}; }")
    cnt = lambda: pg.evaluate("() => (window.__st().editSelection||{vertIndices:[]}).vertIndices.length")
    print("start", cnt())
    pg.keyboard.press("Control+="); pg.wait_for_timeout(100); print("More", cnt())
    pg.keyboard.press("Control+-"); pg.wait_for_timeout(100); print("Less", cnt())
    pg.keyboard.press("Control+l"); pg.wait_for_timeout(100); print("Linked", cnt())
    pg.keyboard.press("Alt+a"); pg.wait_for_timeout(100)
    pg.evaluate("() => { const st=window.__st(); const o=st.objects.find(x=>x.id===st.selectedId); st.editSelection={objId:o.id, vertIndices:[0], faceIndices:[], poly:true}; }")
    pg.click("#btn-tool-select"); pg.wait_for_timeout(100)
    pg.click("[data-sel='more']"); pg.wait_for_timeout(100); print("menu More", cnt())
    pg.keyboard.press("Tab"); pg.wait_for_timeout(300)
    # Select Pattern di object mode
    pg.once("dialog", lambda d: d.accept("cube*"))
    pg.click("#btn-tool-select"); pg.wait_for_timeout(100)
    pg.click("[data-sel='pattern']"); pg.wait_for_timeout(200)
    names = pg.evaluate("() => window.__osel2().map(id => window.__st().objects.find(o=>o.id===id).name)")
    print("pattern cube* ->", names)
    print("errors", errs[:5]); b.close()

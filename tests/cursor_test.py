from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
        args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"])
    pg = b.new_page(viewport={"width":412,"height":800}); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file:///home/claude/work/dbg_gz.html"); pg.wait_for_timeout(2500)
    r = pg.evaluate("""() => {
      const st=window.__st(); const a=st.objects[0]; window.__add(); const b=st.objects[st.objects.length-1];
      b.mesh.position.set(3,0,0); window.__sel(a.id); window.__osel([a.id,b.id]);
      const tc=window.__tc(); tc.attach(a.mesh); tc.setMode('translate'); tc.visible=true;
      st.pivot='cursor'; window.__cur().pos.set(4,1,0); tc.update();
      const g=tc.group.position; return { pivot: st.pivot, gizmo:[g.x,g.y,g.z].map(v=>+v.toFixed(3)), cursorMarker: true };
    }""")
    print(r)
    pg.screenshot(path="/home/claude/work/cursor_view.png")
    print("errors", errs[:5])
    b.close()

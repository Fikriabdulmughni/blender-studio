from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
        args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"])
    pg = b.new_page(viewport={"width":412,"height":800}); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file:///home/claude/work/dbg_gz.html"); pg.wait_for_timeout(2500)
    pg.click("#btn-tool-cursor"); pg.wait_for_timeout(100)
    print("active", pg.evaluate("() => document.getElementById('btn-tool-cursor').classList.contains('active')"))
    xy = pg.evaluate("""() => { const st=window.__st(); const o=st.objects[0]; const cam=window.__ac(); const r=document.querySelector('canvas').getBoundingClientRect();
      const v=o.mesh.position.clone().project(cam); return [r.left+(v.x+1)/2*r.width, r.top+(1-v.y)/2*r.height]; }""")
    print("hit el", pg.evaluate("([x,y]) => { const e=document.elementFromPoint(x,y); return e && (e.tagName+'#'+e.id+'.'+e.className); }", xy))
    pg.mouse.move(xy[0], xy[1]); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(200)
    print("cursor after tap on cube", pg.evaluate("() => window.__cur().pos.toArray().map(v=>+v.toFixed(3))"))
    # ketuk lantai (di luar objek)
    pg.mouse.move(120, 380); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(200); print('floor el', pg.evaluate('() => { const e=document.elementFromPoint(120,380); return e.tagName+"#"+e.id; }'))
    print("cursor after tap floor", pg.evaluate("() => window.__cur().pos.toArray().map(v=>+v.toFixed(3))"))
    pg.click("#btn-pivot"); pg.wait_for_timeout(150)
    pg.screenshot(path="/home/claude/work/menu_mobile.png")
    print("errors", errs[:5]); b.close()

import sys, json
from playwright.sync_api import sync_playwright
URL = "file:///home/claude/work/dbg_gz.html"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
        args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"])
    pg = b.new_page(viewport={"width":412,"height":800})
    errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(2500)
    # pilih objek pertama dan pasang gizmo move
    info = pg.evaluate("""() => {
      const st = window.__st(); const o = st.objects[0];
      window.__sel(o.id);
      const tc = window.__tc();
      tc.attach(o.mesh); tc.setMode('translate'); tc.visible = true; tc.update();
      const cam = window.__ac();
      const r = document.querySelector('canvas').getBoundingClientRect();
      // titik ujung panah X (pickers[0] adalah sumbu X, mesh pick di y=0.58 lokal)
      const pk = tc.pickers[0].mesh;
      const v = pk.getWorldPosition(new (pk.position.constructor)());
      const tipW = pk.getWorldPosition(new (pk.position.constructor)());
      const q = tc.pickers[0].dir.clone().multiplyScalar(0.9*tc.group.scale.x).add(tc.group.position);
      const pr = q.clone().project(cam);
      return { x: r.left + (pr.x+1)/2*r.width, y: r.top + (1-pr.y)/2*r.height, n: st.objects.length, vis: tc.group.visible };
    }""")
    print("info", info)
    pg.wait_for_timeout(300)
    pg.screenshot(path="/home/claude/work/gz_before.png")
    pg.mouse.move(info["x"], info["y"]); pg.mouse.down()
    for i in range(1,9):
        pg.mouse.move(info["x"]+i*8, info["y"]+i*2); pg.wait_for_timeout(60)
    pg.wait_for_timeout(300)
    mid = pg.evaluate("() => { const o = window.__st().objects[0]; const l = o.selOutline; return { drag: window.__tc().dragging, vis: window.__tc().group.visible, outline: l ? l.material.color.getHexString() : null }; }")
    print("mid", mid)
    pg.screenshot(path="/home/claude/work/gz_mid.png")
    pg.mouse.up(); pg.wait_for_timeout(300)
    pg.screenshot(path="/home/claude/work/gz_after.png")
    after = pg.evaluate("() => { const o = window.__st().objects[0]; const l = o.selOutline; return { vis: window.__tc().group.visible, outline: l ? l.material.color.getHexString() : null }; }")
    print("after", after)
    print("errors", errs[:5])
    b.close()

import math
from playwright.sync_api import sync_playwright
URL = "file:///home/claude/work/dbg_gz.html"
JS_SETUP = """() => {
  const st = window.__st();
  const a = st.objects[0];
  window.__add();
  const b = st.objects[st.objects.length-1];
  b.mesh.position.set(3,0,0); b.mesh.updateMatrixWorld(true);
  window.__sel(a.id); window.__osel([a.id, b.id]);
  const tc = window.__tc(); tc.attach(a.mesh); tc.setMode('translate'); tc.visible = true; tc.update();
  return { aid: a.id, bid: b.id };
}"""
POS = """(ids) => { const st = window.__st(); return ids.map(id => { const o = st.objects.find(x => x.id === id); return [o.mesh.position.x, o.mesh.position.y, o.mesh.position.z]; }); }"""
def center_xy():
    return """() => { const tc = window.__tc(); const r = document.querySelector('canvas').getBoundingClientRect(); const cam = window.__ac(); tc.update(); const p = tc.group.position.clone().project(cam); return [r.left+(p.x+1)/2*r.width, r.top+(1-p.y)/2*r.height]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
        args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"])
    pg = b.new_page(viewport={"width":412,"height":800})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(2500)
    ids = pg.evaluate(JS_SETUP)
    pg.wait_for_timeout(200)
    print("pivot", pg.evaluate("() => window.__st().pivot"))
    pos0 = pg.evaluate(POS, [ids["aid"], ids["bid"]])
    print("gizmo at", pg.evaluate("() => { const g = window.__tc().group.position; return [g.x,g.y,g.z]; }"))
    # MOVE: seret panah X
    x,y = pg.evaluate(center_xy())
    # ambil titik pada pick panah X (pickers[0]) dengan sampling
    hit = pg.evaluate("""() => { const tc = window.__tc(); const r = document.querySelector('canvas').getBoundingClientRect(); const cam = window.__ac();
      const pk = tc.pickers[0]; const cw = tc.group.position.clone(); const s = tc.group.scale.x;
      for (let t=0.3;t<1.0;t+=0.02){ const q = cw.clone().addScaledVector(pk.dir, t*s); const v=q.project(cam);
        const sx=r.left+(v.x+1)/2*r.width, sy=r.top+(1-v.y)/2*r.height; const h=tc.pick(sx,sy); if (h && h.type==='translate') return [sx,sy]; }
      return null; }""")
    print("arrow hit", hit)
    if hit:
        pg.mouse.move(hit[0], hit[1]); pg.mouse.down()
        for i in range(1,10):
            pg.mouse.move(hit[0]+i*6, hit[1]); pg.wait_for_timeout(40)
        pg.mouse.up(); pg.wait_for_timeout(200)
    pos1 = pg.evaluate(POS, [ids["aid"], ids["bid"]])
    d = [[round(pos1[i][k]-pos0[i][k],3) for k in range(3)] for i in range(2)]
    print("MOVE delta a,b:", d)
    print("MOVE same delta:", abs(d[0][0]-d[1][0])<1e-3 and abs(d[0][0])>0.01)
    # ROTATE: pivot median, reset posisi lalu rotasi lewat cincin Z
    pg.evaluate("() => { const st=window.__st(); st.objects.forEach(o=>{}); }")
    pg.evaluate("""(ids) => { const st=window.__st(); const a=st.objects.find(o=>o.id===ids[0]), b=st.objects.find(o=>o.id===ids[1]); a.mesh.position.set(0,0,0); b.mesh.position.set(3,0,0); a.mesh.quaternion.identity(); b.mesh.quaternion.identity(); a.mesh.updateMatrixWorld(true); b.mesh.updateMatrixWorld(true); const tc=window.__tc(); tc.attach(a.mesh); tc.setMode('rotate'); tc.visible=true; tc.update(); }""", [ids["aid"], ids["bid"]])
    pg.wait_for_timeout(150)
    ring = pg.evaluate("""() => { const tc = window.__tc(); const r = document.querySelector('canvas').getBoundingClientRect(); const cam = window.__ac();
      const pk = tc.pickers.find(p=>p.type==='rotate' && p.dir.z>0.5); const cw=tc.group.position.clone(); const s=tc.group.scale.x;
      const ax=pk.dir.clone(); const u=new (ax.constructor)(); u.set(1,0,0); if (Math.abs(ax.x)>0.5) u.set(0,1,0);
      const v=new (ax.constructor)().crossVectors(ax,u).normalize(); const w=new (ax.constructor)().crossVectors(ax,v).normalize();
      for (let k=0;k<96;k++){ const th=k/96*2*Math.PI; const q=cw.clone().addScaledVector(v, Math.cos(th)*s).addScaledVector(w, Math.sin(th)*s);
        const pr=q.project(cam); const sx=r.left+(pr.x+1)/2*r.width, sy=r.top+(1-pr.y)/2*r.height; const h=tc.pick(sx,sy);
        if (h && h.type==='rotate' && h.dir.z>0.5) return [sx,sy,th,v.toArray(),w.toArray()]; }
      return null; }""")
    print("ring hit", ring and ring[:3])
    if ring:
        sx,sy,th,vv,ww = ring
        pg.mouse.move(sx,sy); pg.mouse.down(); pg.wait_for_timeout(100)
        print("dbg down", pg.evaluate("() => { const tc=window.__tc(); return { dragging: tc.dragging, type: tc.drag && tc.drag.pk.type, pivot: window.__st().pivot, quat: window.__st().objects[0].mesh.quaternion.toArray() }; }"))
        tx,ty = -math.sin(th), math.cos(th)  # arah singgung kasar di layar
        for i in range(1,12):
            pg.mouse.move(sx+tx*i*6, sy+ty*i*6); pg.wait_for_timeout(40)
        print("dbg calc", pg.evaluate("""() => { const m=window.__mx(); const a1=m.act.mesh.matrixWorld.clone(); const L=a1.clone().multiply(m.activeInv); L.elements[12]=0;L.elements[13]=0;L.elements[14]=0;
          const it=m.items[1]; const M=new THREE.Matrix4().makeTranslation(it.p.x,it.p.y,it.p.z).multiply(L).multiply(new THREE.Matrix4().makeTranslation(-it.p.x,-it.p.y,-it.p.z));
          const w=M.clone().multiply(it.w0); const pos=new THREE.Vector3(); const q=new THREE.Quaternion(); const sc=new THREE.Vector3(); w.decompose(pos,q,sc);
          return { w_pos: pos.toArray().map(v=>+v.toFixed(3)), w_q: q.toArray().map(v=>+v.toFixed(3)), o_mesh_parent: !!it.o.mesh.parent, dragging: window.__tc().dragging, same: it.o.mesh===m.items[1].o.mesh }; }"""))
        print("dbg T", pg.evaluate("""() => { const m=window.__mx(); const a1=m.act.mesh.matrixWorld; const e=a1.elements; return { o0: m.o0.toArray(), act_pos: m.act.mesh.position.toArray(), act_q: m.act.mesh.quaternion.toArray().map(v=>+v.toFixed(3)), act_scale: m.act.mesh.scale.toArray(), a1_t:[e[12],e[13],e[14]] }; }"""))
        print("dbg mid", pg.evaluate("() => { const m=window.__mx(); if(!m) return null; return { pivot: m.pivot.toArray(), T: null, items: m.items.map(i=>({p:i.p.toArray(), pos: i.o.mesh.position.toArray().map(v=>+v.toFixed(3))})) }; }"))
        pg.mouse.up(); pg.wait_for_timeout(200)
    pos2 = pg.evaluate(POS, [ids["aid"], ids["bid"]])
    med = [(pos1[0][k]+pos1[1][k])/2 for k in range(3)]
    print("ROTATE pos a,b:", [[round(c,3) for c in p] for p in pos2])
    d_before = [round(math.dist(pos1[i], med),3) for i in range(2)]
    d_after = [round(math.dist(pos2[i], med),3) for i in range(2)]
    print("jarak ke median sebelum:", d_before, " sesudah:", d_after, " sama:", all(abs(a-b)<1e-2 for a,b in zip(d_before,d_after)))
    print("jarak antar objek sebelum:", round(math.dist(pos1[0],pos1[1]),3), " sesudah:", round(math.dist(pos2[0],pos2[1]),3))
    print("berpindah posisi:", any(math.dist(pos1[i],pos2[i])>0.05 for i in range(2)))
    print("errors", errs[:5])
    b.close()

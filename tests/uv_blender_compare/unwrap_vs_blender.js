const { chromium } = require('playwright');
const GLB = process.argv[2], SEAMS = require(process.argv[3]);
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 412, height: 800 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript("delete window.showSaveFilePicker;");
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file:///home/claude/build/blender_studio.html', { waitUntil: 'load' });
  await pg.waitForTimeout(2000);
  await pg.setInputFiles('#import-file-input', GLB);
  await pg.waitForTimeout(6000);
  await pg.locator('text=UV Editing').first().click({ force: true });
  await pg.waitForTimeout(1200);
  const r = await pg.evaluate((seamList) => {
    const h = window.uvHelp, o = h.uvEditObj(), poly = h.getPoly(o);
    const pk = (p) => Math.round(p[0] * 1e5) + ',' + Math.round(p[1] * 1e5) + ',' + Math.round(p[2] * 1e5);
    const seam3 = new Set(seamList);
    poly.seams = new Set();
    poly.faces.forEach((f, fi) => h.uvEdgeList(poly, fi).forEach(([key, a, b]) => {
      const pa = pk(poly.verts[f[a]]), pb = pk(poly.verts[f[b]]);
      const ek = pa < pb ? pa + '|' + pb : pb + '|' + pa;
      if (seam3.has(ek)) poly.seams.add(key);
    }));
    const seamCount = poly.seams.size;
    window.uvUnwrapApi.unwrap();
    // pulau (UV connectivity) dan skala per segitiga
    const islands = []; const seen = new Set();
    poly.faces.forEach((_, fi) => { if (seen.has(fi)) return; const isi = window.uvIslandFaces(poly, fi); isi.forEach(x => seen.add(x)); islands.push(isi); });
    const sc = [];
    poly.faces.forEach((f, fi) => {
      for (let k = 1; k + 1 < f.length; k++) {
        const ia = f[0], ib = f[k], ic = f[k+1];
        const a = poly.verts[ia], b = poly.verts[ib], c = poly.verts[ic];
        const u = [b[0]-a[0],b[1]-a[1],b[2]-a[2]], v = [c[0]-a[0],c[1]-a[1],c[2]-a[2]];
        const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
        const A3 = Math.hypot(...n) / 2;
        const p = h.uvAt(poly, fi, 0), q = h.uvAt(poly, fi, k), s = h.uvAt(poly, fi, k+1);
        const AU = Math.abs((q[0]-p[0])*(s[1]-p[1]) - (s[0]-p[0])*(q[1]-p[1])) / 2;
        if (A3 > 1e-12) sc.push(Math.sqrt(AU / A3));
      }
    });
    sc.sort((x, y) => x - y);
    const med = sc[Math.floor(sc.length / 2)];
    const rel = sc.map(x => x / med).sort((x, y) => x - y);
    return { seamCount, islands: islands.length, tris: sc.length, p10: +rel[Math.floor(rel.length*0.1)].toFixed(3), p90: +rel[Math.floor(rel.length*0.9)].toFixed(3), spread_p90_p10: +(rel[Math.floor(rel.length*0.9)]/rel[Math.floor(rel.length*0.1)]).toFixed(3) };
  }, SEAMS);
  console.log(JSON.stringify(r));
  console.log('errors:', JSON.stringify(errs.slice(0, 3)));
  await browser.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });

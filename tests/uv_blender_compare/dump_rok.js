const { chromium } = require('playwright');
const GLB = process.argv[2], SEAMS = require(process.argv[3]), OUT = process.argv[4];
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
  await pg.evaluate(() => { window.studio.state.selectedId = (window.studio.state.objects.find(o => o.name === 'Object_7' && o.type === 'imported') || {}).id; });
  await pg.locator('text=UV Editing').first().click({ force: true });
  await pg.waitForTimeout(1200);
  const r = await pg.evaluate((seamList) => {
    const h = window.uvHelp; window.studio.state.selectedId = (window.studio.state.objects.find(o => o.name === 'Object_7' && o.type === 'imported') || {}).id;
    const o = h.uvEditObj(); if (!o || o.name !== 'Object_7') return { err: 'obj ' + (o && o.name) };
    const poly = h.getPoly(o);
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
    const faces = poly.faces.map((f, fi) => ({
      verts: f.map(vi => poly.verts[vi]),
      uv: f.map((_, k) => h.uvAt(poly, fi, k))
    }));
    return { seamCount, nfaces: poly.faces.length, faces };
  }, SEAMS);
  require('fs').writeFileSync(OUT, JSON.stringify(r));
  console.log('err', r.err, 'seams', r.seamCount, 'muka', r.nfaces, 'errors', JSON.stringify(errs.slice(0, 3)));
  await browser.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });

// Tes browser (Playwright, Chromium) untuk Unwrap LSCM dengan file GLB.
// Jalankan: BUILD_HTML=/path/ke/blender_studio.html node tests/uv_unwrap_browser_check.js /path/ke/model.glb [auto]
// 'auto' menambahkan seam otomatis (sudut dihedral > 50 derajat) hanya untuk tes.
// Butuh: npm paket 'playwright' dan Chromium. Jangan jalankan tanpa persetujuan pengguna.
const { chromium } = require('playwright');
const GLB = process.argv[2], AUTO = process.argv[3] === 'auto';
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 412, height: 800 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript("delete window.showSaveFilePicker;");
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await pg.goto('file://' + (process.env.BUILD_HTML || '/home/claude/build/blender_studio.html'), { waitUntil: 'load' });
  await pg.waitForTimeout(2000);
  await pg.setInputFiles('#import-file-input', GLB);
  await pg.waitForTimeout(6000);
  await pg.locator('text=UV Editing').first().click({ force: true });
  await pg.waitForTimeout(1200);
  const r = await pg.evaluate((AUTO) => {
    const h = window.uvHelp, o = h.uvEditObj(), poly = h.getPoly(o);
    if (AUTO) {
      // seam otomatis: tepi dengan sudut dihedral > 50 derajat (hanya untuk tes)
      const fn = poly.faces.map(f => { const [a, b, c] = [poly.verts[f[0]], poly.verts[f[1]], poly.verts[f[2]]];
        const u = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], v = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
        const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]; const l = Math.hypot(...n) || 1; return n.map(x => x / l); });
      const byEdge = new Map();
      poly.faces.forEach((f, fi) => h.uvEdgeList(poly, fi).forEach(([key]) => { (byEdge.get(key) || byEdge.set(key, []).get(key)).push(fi); }));
      poly.seams = poly.seams || new Set();
      byEdge.forEach((fl, key) => {
        if (fl.length !== 2) { poly.seams.add(key); return; }
        const d = fn[fl[0]][0]*fn[fl[1]][0] + fn[fl[0]][1]*fn[fl[1]][1] + fn[fl[0]][2]*fn[fl[1]][2];
        if (d < Math.cos(50 * Math.PI / 180)) poly.seams.add(key);
      });
    }
    const seams = poly.seams ? poly.seams.size : 0;
    window.uvUnwrapApi.unwrap();
    // tanda luas UV per muka, lalu hitung yang berlawanan dengan mayoritas
    let pos = 0, neg = 0, nanc = 0; const sgn = [];
    poly.faces.forEach((f, fi) => {
      const pts = f.map((_, k) => h.uvAt(poly, fi, k));
      pts.forEach(p => { if (!isFinite(p[0]) || !isFinite(p[1])) nanc++; });
      let A = 0; for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }
      sgn.push(A);
      if (A >= 0) pos++; else neg++;
    });
    const major = pos >= neg ? 1 : -1;
    const flipped = sgn.filter(a => Math.sign(a) === -major).length;
    const zero = sgn.filter(a => Math.abs(a) < 1e-12).length;
    return { seams, faces: poly.faces.length, flippedFaces: flipped, zeroAreaFaces: zero, nanCorners: nanc };
  }, AUTO);
  console.log(AUTO ? 'AUTO-SEAM' : 'RAW', JSON.stringify(r));
  console.log('errors:', JSON.stringify(errs.slice(0, 3)));
  await browser.close();
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });

const fs = require('fs');
const path = require('path');
// pakai fungsi load/stats dari islands.js
const src = fs.readFileSync(path.join(__dirname, 'islands.js'), 'utf8').replace(/const m = load[\s\S]*$/, '');
eval(src + '; global.load = load; global.stats = stats;');
const m = load(process.argv[2], Number(process.argv[3]));
const key = (u) => Math.round(u[0] * 1e5) + ',' + Math.round(u[1] * 1e5);
const pk = (p) => Math.round(p[0] * 1e5) + ',' + Math.round(p[1] * 1e5) + ',' + Math.round(p[2] * 1e5);
// hitung pulau, lalu tepi 3D yang berbatasan dengan pulau berbeda = seam
const par = m.tris.map((_, i) => i); const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
const byEdge = new Map();
m.tris.forEach((t, ti) => { for (let k = 0; k < 3; k++) { const a = key(m.uvs[t[k]]), b = key(m.uvs[t[(k+1)%3]]); const ek = a < b ? a + '|' + b : b + '|' + a; if (!byEdge.has(ek)) byEdge.set(ek, []); byEdge.get(ek).push(ti); } });
byEdge.forEach(l => { for (let i = 1; i < l.length; i++) par[f(l[i])] = f(l[0]); });
const seams = new Set();
m.tris.forEach((t, ti) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k+1)%3]; const pa = pk(m.verts[a]), pb = pk(m.verts[b]); const ek = pa < pb ? pa + '|' + pb : pb + '|' + pa; // cari pasangan segitiga lain yang memakai tepi 3D ini
  } });
// tepi 3D -> daftar segitiga
const e3 = new Map();
m.tris.forEach((t, ti) => { for (let k = 0; k < 3; k++) { const pa = pk(m.verts[t[k]]), pb = pk(m.verts[t[(k+1)%3]]); const ek = pa < pb ? pa + '|' + pb : pb + '|' + pa; if (!e3.has(ek)) e3.set(ek, []); e3.get(ek).push(ti); } });
let seamCount = 0, interior = 0;
e3.forEach((l, ek) => { if (l.length < 2) { seams.add(ek); seamCount++; return; } const r0 = f(l[0]); if (l.some(ti => f(ti) !== r0)) { seams.add(ek); seamCount++; } else interior++; });
console.log(JSON.stringify({ islands: new Set(m.tris.map((_, i) => f(i))).size, seamEdges3D: seamCount, interiorEdges: interior }));
fs.writeFileSync(process.argv[4], JSON.stringify([...seams]));

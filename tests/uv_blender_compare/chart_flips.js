const fs = require('fs');
const src = fs.readFileSync('' + require('path').join(__dirname, 'islands.js') + '', 'utf8').replace(/const m = load[\s\S]*$/, '');
eval(src + '; global.load = load;');
const seams = new Set(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
const pk = (p) => Math.round(p[0]*1e5)+','+Math.round(p[1]*1e5)+','+Math.round(p[2]*1e5);
function analyse(tris, vkey, name) {
  // tris: [{vi:[a,b,c], uv:[[u,v],[u,v],[u,v]]}]
  const par = tris.map((_, i) => i); const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  const em = new Map();
  tris.forEach((t, ti) => { for (let k = 0; k < 3; k++) { const a = vkey(t.vi[k]), b = vkey(t.vi[(k+1)%3]); const ek = a < b ? a+'|'+b : b+'|'+a; if (!em.has(ek)) em.set(ek, []); em.get(ek).push(ti); } });
  em.forEach((l, ek) => { if (seams.has(ek)) return; for (let i = 1; i < l.length; i++) par[f(l[i])] = f(l[0]); });
  const groups = new Map();
  tris.forEach((t, ti) => { const r = f(ti); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(ti); });
  let flips = 0, tiny = 0, degenerate3D = 0;
  groups.forEach(g => {
    let pos = 0, neg = 0; const areas = g.map(ti => { const [p, q, s] = tris[ti].uv; const A = (q[0]-p[0])*(s[1]-p[1]) - (s[0]-p[0])*(q[1]-p[1]); if (A >= 0) pos++; else neg++; return A; });
    const major = pos >= neg ? 1 : -1;
    areas.forEach(A => { if (Math.abs(A) < 1e-7) { tiny++; return; } if (Math.sign(A) === -major) flips++; });
  });
  console.log(JSON.stringify({ name, charts: groups.size, flips, tiny, tris: tris.length }));
}
// Blender
const m = load(process.argv[3], Number(process.argv[4]));
const bt = m.tris.map(t => ({ vi: [t[0], t[1], t[2]], uv: [m.uvs[t[0]], m.uvs[t[1]], m.uvs[t[2]]] }));
analyse(bt, vi => pk(m.verts[vi]), 'blender');
// kita
const o = JSON.parse(fs.readFileSync(process.argv[5], 'utf8'));
const ot = [];
o.faces.forEach((face, fi) => { for (let k = 1; k + 1 < face.length; k++) ot.push({ vi: [face[0], face[k], face[k+1]], uv: [o.uv[fi][0], o.uv[fi][k], o.uv[fi][k+1]] }); });
analyse(ot, vi => o.verts[vi], 'ours');
// rincian per chart untuk output kita
{
  const par = ot.map((_, i) => i); const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  const em = new Map();
  ot.forEach((t, ti) => { for (let k = 0; k < 3; k++) { const a = o.verts[t.vi[k]], b = o.verts[t.vi[(k+1)%3]]; const ek = a < b ? a+'|'+b : b+'|'+a; if (!em.has(ek)) em.set(ek, []); em.get(ek).push(ti); } });
  em.forEach((l, ek) => { if (seams.has(ek)) return; for (let i = 1; i < l.length; i++) par[f(l[i])] = f(l[0]); });
  const groups = new Map();
  ot.forEach((t, ti) => { const r = f(ti); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(ti); });
  const rows = [];
  groups.forEach(g => {
    let pos = 0, neg = 0;
    g.forEach(ti => { const [p,q,s] = ot[ti].uv; const A = (q[0]-p[0])*(s[1]-p[1]) - (s[0]-p[0])*(q[1]-p[1]); A >= 0 ? pos++ : neg++; });
    rows.push({ size: g.length, pos, neg });
  });
  rows.filter(r => Math.min(r.pos, r.neg) > 0).sort((a,b)=>b.size-a.size).forEach(r => console.log(JSON.stringify(r)));
  console.log('charts dengan campuran orientasi:', rows.filter(r => Math.min(r.pos, r.neg) > 0).length, 'dari', rows.length);
}

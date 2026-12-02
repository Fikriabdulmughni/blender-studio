const fs = require('fs');
const src = fs.readFileSync('' + require('path').join(__dirname, 'islands.js') + '', 'utf8').replace(/const m = load[\s\S]*$/, '');
eval(src + '; global.load = load;');
const seams = new Set(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')));
const pk = (p) => Math.round(p[0]*1e5)+','+Math.round(p[1]*1e5)+','+Math.round(p[2]*1e5);
function chartsOf(tris, vkey) {
  const par = tris.map((_, i) => i); const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  const em = new Map();
  tris.forEach((t, ti) => { for (let k = 0; k < 3; k++) { const a = vkey(t[k]), b = vkey(t[(k+1)%3]); const ek = a < b ? a+'|'+b : b+'|'+a; if (!em.has(ek)) em.set(ek, []); em.get(ek).push(ti); } });
  em.forEach((l, ek) => { if (seams.has(ek)) return; for (let i = 1; i < l.length; i++) par[f(l[i])] = f(l[0]); });
  const g = new Map(); tris.forEach((_, ti) => { const r = f(ti); if (!g.has(r)) g.set(r, []); g.get(r).push(ti); });
  const out = [];
  g.forEach(list => {
    const V = new Set(), E = new Map();
    list.forEach(ti => { const t = tris[ti]; t.forEach(v => V.add(vkey(v))); for (let k = 0; k < 3; k++) { const a = vkey(t[k]), b = vkey(t[(k+1)%3]); const ek = a < b ? a+'|'+b : b+'|'+a; E.set(ek, (E.get(ek)||0)+1); } });
    const chi = V.size - E.size + list.length;
    const bnd = [...E.values()].filter(c => c === 1).length;
    out.push({ n: list.length, chi, bnd });
  });
  return out;
}
const m = load(process.argv[3], Number(process.argv[4]));
const bl = chartsOf(m.tris, vi => pk(m.verts[vi]));
const o = JSON.parse(fs.readFileSync(process.argv[5], 'utf8'));
const ot = []; o.faces.forEach(face => { for (let k = 1; k + 1 < face.length; k++) ot.push([face[0], face[k], face[k+1]]); });
const ours = chartsOf(ot, vi => o.verts[vi]);
const hist = a => { const h = {}; a.forEach(c => { h[c.chi] = (h[c.chi]||0)+1; }); return JSON.stringify(h); };
console.log('blender chi histogram:', hist(bl));
console.log('ours    chi histogram:', hist(ours));
console.log('ours charts non-disk:', ours.filter(c => c.chi !== 1).map(c => ({n:c.n,chi:c.chi,bnd:c.bnd})));

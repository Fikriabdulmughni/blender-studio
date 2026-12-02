const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'islands.js'), 'utf8').replace(/const m = load[\s\S]*$/, '');
eval(src + '; global.load = load; global.stats = stats;');
const m = load(process.argv[2], Number(process.argv[3]));
const sc = [];
m.tris.forEach(t => {
  const a = m.verts[t[0]], b = m.verts[t[1]], c = m.verts[t[2]];
  const u = [b[0]-a[0],b[1]-a[1],b[2]-a[2]], v = [c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
  const A3 = Math.hypot(...n) / 2;
  const p = m.uvs[t[0]], q = m.uvs[t[1]], s = m.uvs[t[2]];
  const AU = Math.abs((q[0]-p[0])*(s[1]-p[1]) - (s[0]-p[0])*(q[1]-p[1])) / 2;
  if (A3 > 1e-12) sc.push(Math.sqrt(AU / A3));
});
sc.sort((x, y) => x - y);
const med = sc[Math.floor(sc.length / 2)];
const rel = sc.map(x => x / med).sort((x, y) => x - y);
console.log(JSON.stringify({ tris: m.tris.length, p10: +rel[Math.floor(rel.length*0.1)].toFixed(3), p90: +rel[Math.floor(rel.length*0.9)].toFixed(3), spread_p90_p10: +(rel[Math.floor(rel.length*0.9)]/rel[Math.floor(rel.length*0.1)]).toFixed(3) }));

const fs = require('fs');
function load(path, meshIndex) {
  const b = fs.readFileSync(path); const jl = b.readUInt32LE(12); const j = JSON.parse(b.toString('utf8', 20, 20 + jl));
  const binOff = 20 + jl + 8;
  const acc = (k) => { const a = j.accessors[k], bv = j.bufferViews[a.bufferView]; const off = binOff + (bv.byteOffset || 0) + (a.byteOffset || 0); const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]; const out = []; for (let q = 0; q < a.count * comps; q++) out.push(a.componentType === 5126 ? b.readFloatLE(off + q * 4) : a.componentType === 5125 ? b.readUInt32LE(off + q * 4) : b.readUInt16LE(off + q * 2)); return { out, n: a.count, comps }; };
  const p = j.meshes[meshIndex].primitives[0];
  const P = acc(p.attributes.POSITION).out, UV = acc(p.attributes.TEXCOORD_0).out, I = acc(p.indices).out;
  const verts = []; for (let i = 0; i < P.length / 3; i++) verts.push([P[i*3], P[i*3+1], P[i*3+2]]);
  const uvs = []; for (let i = 0; i < UV.length / 2; i++) uvs.push([UV[i*2], UV[i*2+1]]);
  const tris = []; for (let i = 0; i < I.length; i += 3) tris.push([I[i], I[i+1], I[i+2]]);
  return { verts, uvs, tris };
}
function stats(m) {
  // pulau = segitiga yang tersambung lewat tepi UV yang sama (posisi UV dibulatkan)
  const key = (u) => Math.round(u[0] * 1e5) + ',' + Math.round(u[1] * 1e5);
  const par = m.tris.map((_, i) => i); const f = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  const byEdge = new Map();
  m.tris.forEach((t, ti) => { for (let k = 0; k < 3; k++) { const a = key(m.uvs[t[k]]), b = key(m.uvs[t[(k+1)%3]]); const ek = a < b ? a + '|' + b : b + '|' + a; if (!byEdge.has(ek)) byEdge.set(ek, []); byEdge.get(ek).push(ti); } });
  byEdge.forEach(l => { for (let i = 1; i < l.length; i++) par[f(l[i])] = f(l[0]); });
  const roots = new Set(m.tris.map((_, i) => f(i)));
  // rasio luas UV / luas 3D per pulau (rata-rata)
  const sum3 = new Map(), sumUV = new Map();
  m.tris.forEach((t, ti) => { const r = f(ti); const a = m.verts[t[0]], b = m.verts[t[1]], c = m.verts[t[2]]; const u = [b[0]-a[0],b[1]-a[1],b[2]-a[2]], v = [c[0]-a[0],c[1]-a[1],c[2]-a[2]]; const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]; const A3 = Math.hypot(...n) / 2; const p = m.uvs[t[0]], q = m.uvs[t[1]], s = m.uvs[t[2]]; const AU = Math.abs((q[0]-p[0])*(s[1]-p[1]) - (s[0]-p[0])*(q[1]-p[1])) / 2; sum3.set(r, (sum3.get(r)||0) + A3); sumUV.set(r, (sumUV.get(r)||0) + AU); });
  const dens = [...roots].map(r => Math.sqrt((sumUV.get(r)||0) / Math.max(sum3.get(r)||1e-12, 1e-12))).sort((x,y)=>x-y);
  return { islands: roots.size, tris: m.tris.length, scaleMedian: +dens[Math.floor(dens.length/2)].toFixed(4), scaleMin: +dens[0].toFixed(4), scaleMax: +dens[dens.length-1].toFixed(4) };
}
const m = load(process.argv[2], Number(process.argv[3]));
console.log(JSON.stringify(stats(m)));

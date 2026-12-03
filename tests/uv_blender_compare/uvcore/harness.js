const fs = require('fs');
const { unwrapTriangles } = require('./core.js');
const [,, glbPath, seamPath, outPath, objName] = process.argv;
const name = objName || 'Object_7';

// ---- baca GLB (JSON + BIN) ----
const buf = fs.readFileSync(glbPath);
let off = 12, json = null, bin = null;
while (off < buf.length) {
  const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4);
  const data = buf.slice(off + 8, off + 8 + len);
  if (type === 0x4E4F534A) json = JSON.parse(data.toString('utf8'));
  else if (type === 0x004E4942) bin = data;
  off += 8 + len;
}
const node = json.nodes.find(n => n.name === name && n.mesh !== undefined);
if (!node) { console.error('node tidak ditemukan', name); process.exit(1); }
const mesh = json.meshes[node.mesh];
const prim = mesh.primitives[0];
function readAcc(ai) {
  const a = json.accessors[ai], bv = json.bufferViews[a.bufferView];
  const comps = { SCALAR: 1, VEC3: 3, VEC2: 2, VEC4: 4 }[a.type];
  const csize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const stride = bv.byteStride || comps * csize;
  const base = (bv.byteOffset || 0) + (a.byteOffset || 0);
  const out = [];
  for (let i = 0; i < a.count; i++) {
    const row = [];
    for (let c = 0; c < comps; c++) {
      const p = base + i * stride + c * csize;
      if (a.componentType === 5126) row.push(bin.readFloatLE(p));
      else if (a.componentType === 5125) row.push(bin.readUInt32LE(p));
      else if (a.componentType === 5123) row.push(bin.readUInt16LE(p));
      else throw new Error('tipe komponen ' + a.componentType);
    }
    out.push(comps === 1 ? row[0] : row);
  }
  return out;
}
const P = readAcc(prim.attributes.POSITION);
const I = prim.indices !== undefined ? readAcc(prim.indices) : [...Array(P.length).keys()];
console.error('node', name, 'transform:', JSON.stringify({ t: node.translation, r: node.rotation, s: node.scale, m: node.matrix ? 'matrix' : null }));

// ---- las vertex duplikat (seperti oracle: pk pembulatan 1e5) ----
const pk = (p) => Math.round(p[0] * 1e5) + ',' + Math.round(p[1] * 1e5) + ',' + Math.round(p[2] * 1e5);
const idOf = new Map(), pos = [];
const remap = P.map(p => { const k = pk(p); if (!idOf.has(k)) { idOf.set(k, pos.length); pos.push(p); } return idOf.get(k); });
const faces = [];
const seenFace = new Set();
let dupRemoved = 0;
for (let i = 0; i < I.length; i += 3) {
  const a = remap[I[i]], b = remap[I[i + 1]], c = remap[I[i + 2]];
  if (a === b || b === c || a === c) continue;
  // muka duplikat (vertex set sama) dibuang, seperti oracle Blender (remove doubles)
  const key = [a, b, c].sort((x, y) => x - y).join(',');
  if (process.env.KEEPDUP !== '1' && seenFace.has(key)) { dupRemoved++; continue; }
  seenFace.add(key);
  faces.push([a, b, c]);
}
console.error('muka duplikat dibuang:', dupRemoved);

// ---- seam: tepi 3D dari referensi -> kunci indeks ----
const seam3 = new Set(JSON.parse(fs.readFileSync(seamPath, 'utf8')));
const seams = new Set();
for (const t of faces) for (let k = 0; k < 3; k++) {
  const a = t[k], b = t[(k + 1) % 3];
  const pa = pk(pos[a]), pb = pk(pos[b]);
  const ek = pa < pb ? pa + '|' + pb : pb + '|' + pa;
  if (seam3.has(ek)) seams.add(a < b ? a + '|' + b : b + '|' + a);
}
console.error('verts', pos.length, 'muka', faces.length, 'seam', seams.size);

// ---- unwrap ----
// Hook uji (opsional, lewat variabel lingkungan): DBG, LOOP, OUTERK, FORCE, NOUNF
globalThis.__dbg = []; if (process.env.OUTERK!==undefined) globalThis.__outerPick = (nf, L) => (nf===83 ? Number(process.env.OUTERK) % L : null); if (process.env.FORCE) globalThis.__forceSplit = new Set(process.env.FORCE.split(";")); if (process.env.NOUNF) globalThis.__noNonUnfold = true;
const t0 = Date.now();
const uv = unwrapTriangles(pos, faces, seams);
if (process.env.DBG) for (const d of globalThis.__dbg) console.error(JSON.stringify({nf:d.nf,nv:d.nv,outer:+d.outerLen.toFixed(4),pin1id:d.pin1id,pin2id:d.pin2id,p1:d.pin1.map(x=>+x.toFixed(4)),p2:d.pin2.map(x=>+x.toFixed(4)),split:d.split}));
if (process.env.LOOP) for (const d of (globalThis.__loopDbg||[])) if (d.nf===83) console.error(JSON.stringify(d.loop));
console.error('selesai', Date.now() - t0, 'ms');
const outFaces = faces.map((f, fi) => ({ verts: f.map(v => pos[v]), uv: uv[fi] }));
fs.writeFileSync(outPath, JSON.stringify({ faces: outFaces }));
console.error('ditulis', outPath);

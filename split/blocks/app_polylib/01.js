/* PolyLib: model polygon ala Blender (tahap 1 & 2). Dimuat sebagai global window.PolyLib. */
(function () {
// PolyMesh: model mesh ala Blender untuk tahap 1.
// - vertex unik (dibagi antar face)
// - face berupa polygon (urutan vertex, searah jarum jam dari luar seperti Blender)
// - edge asli diturunkan dari face (bukan diagonal segitiga)

class PolyMesh {
  constructor() {
    this.verts = [];   // [x, y, z]
    this.faces = [];   // [[vi, vi, vi, ...], ...]
    this.faceUV = [];  // per sudut face: [[u, v], ...] (null jika tidak ada UV); UV disimpan per face, bukan per vertex
  }

  // parents: [[vi, bobot], ...] -> bobot tulang vertex baru diturunkan dari induknya (seperti Blender)
  addVertex(x, y, z, parents) {
    this.verts.push([x, y, z]);
    const i = this.verts.length - 1;
    if (this.skinInf) this.skinInf[i] = parents ? blendInf(parents, this.skinInf) : null;
    return i;
  }
  addFace(indices, uvs = null) {
    this.faces.push(indices.slice());
    this.faceUV.push(uvs ? uvs.map(uv => [uv[0], uv[1]]) : null);
    return this.faces.length - 1;
  }

  // UV per sudut untuk setiap segitiga hasil fan triangulation (urutan sama dengan toTriangles)
  toTriangleUVs() {
    const out = [];
    this.faces.forEach((f, fi) => {
      const uv = this.faceUV[fi];
      for (let i = 1; i < f.length - 1; i++) {
        for (const k of [0, i, i + 1]) out.push(uv ? uv[k][0] : 0, uv ? uv[k][1] : 0);
      }
    });
    return new Float32Array(out);
  }

  // Edge unik, setiap edge tercatat sekali sebagai [min, max]
  edges() {
    const set = new Map();
    for (const f of this.faces) {
      for (let i = 0; i < f.length; i++) {
        const a = f[i], b = f[(i + 1) % f.length];
        const k = a < b ? a + ',' + b : b + ',' + a;
        if (!set.has(k)) set.set(k, a < b ? [a, b] : [b, a]);
      }
    }
    return Array.from(set.values());
  }

  // Segitiga untuk ditampilkan (fan triangulation), urutan lilitan dipertahankan
  toTriangles() {
    const tris = [];
    for (const f of this.faces) {
      for (let i = 1; i < f.length - 1; i++) tris.push([f[0], f[i], f[i + 1]]);
    }
    return tris;
  }

  // Kembalikan array posisi datar (x,y,z per vertex-segitiga) untuk BufferGeometry
  toTriangleSoup() {
    const out = [];
    for (const [a, b, c] of this.toTriangles()) {
      for (const vi of [a, b, c]) out.push(...this.verts[vi]);
    }
    return new Float32Array(out);
  }

  // Pemeriksaan kesehatan mesh
  validate() {
    const problems = [];
    const edgeFaceCount = new Map();
    for (const f of this.faces) {
      if (f.length < 3) problems.push('face has fewer than 3 vertices');
      if (new Set(f).size !== f.length) problems.push('face uses the same vertex twice');
      for (const vi of f) if (vi < 0 || vi >= this.verts.length) problems.push('vertex index out of range');
      for (let i = 0; i < f.length; i++) {
        const a = f[i], b = f[(i + 1) % f.length];
        const k = a < b ? a + ',' + b : b + ',' + a;
        edgeFaceCount.set(k, (edgeFaceCount.get(k) || 0) + 1);
      }
    }
    // Setiap edge dipakai tepat dua face kalau mesh tertutup
    let open = 0;
    for (const c of edgeFaceCount.values()) { if (c !== 2) open++; if (c > 2) problems.push('edge is used by more than two faces'); }
    const V = this.verts.length, E = this.edges().length, F = this.faces.length;
    return { ok: problems.length === 0, problems, V, E, F, euler: V - E + F, openOrNonManifoldEdges: open };
  }

  // Bangun ulang PolyMesh dari triangle soup (array posisi datar, 9 angka per segitiga).
  // Vertex dilas berdasarkan posisi. Pasangan segitiga yang bertetangga dan satu bidang digabung jadi quad (Issue #34).
  // uvs (opsional): 6 angka per segitiga (u,v untuk tiap dari 3 sudut), searah dengan positions
  // joinCoplanar = false: segitiga dibiarkan tetap segitiga (seperti Blender saat impor GLB/FBX)
  static fromTriangleSoup(positions, eps = 1e-5, uvs = null, joinCoplanar = true) {
    const m = new PolyMesh();
    const keyToIdx = new Map();
    const q = (v) => Math.round(v / eps);
    const triIdx = [];
    const triUV = [];
    for (let t = 0; t + 8 < positions.length; t += 9) {
      const tri = [];
      for (let k = 0; k < 3; k++) {
        const x = positions[t + k * 3], y = positions[t + k * 3 + 1], z = positions[t + k * 3 + 2];
        const key = q(x) + ',' + q(y) + ',' + q(z);
        let vi = keyToIdx.get(key);
        if (vi === undefined) { vi = m.addVertex(x, y, z); keyToIdx.set(key, vi); }
        // Sudut kedua/ketiga yang jatuh di vertex yang sama (segitiga luas nol): beri vertex salinan sendiri,
        // supaya segitiga tetap ada seperti di Blender. Welding normal tidak berubah.
        if (tri.includes(vi)) { vi = m.addVertex(x, y, z); }
        tri.push(vi);
      }
      triIdx.push(tri);
      if (uvs) {
        const b = (t / 9) * 6;
        triUV.push([[uvs[b], uvs[b + 1]], [uvs[b + 2], uvs[b + 3]], [uvs[b + 4], uvs[b + 5]]]);
      } else {
        triUV.push(null);
      }
    }
    // UV untuk vertex tertentu di dalam grup segitiga (ambil sudut pertama yang memakai vertex itu)
    const uvFor = (vi, ids) => {
      for (const id of ids) {
        const k = triIdx[id].indexOf(vi);
        if (k !== -1 && triUV[id]) return triUV[id][k];
      }
      return [0, 0];
    };

    // Normal dan bidang tiap segitiga
    const normals = triIdx.map(([a, b, c]) => {
      const A = m.verts[a], B = m.verts[b], C = m.verts[c];
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = Math.hypot(n[0], n[1], n[2]) || 1;
      return [n[0] / len, n[1] / len, n[2] / len];
    });

    // Gabung segitiga yang berbagi edge dan normalnya sama (satu bidang)
    const parent = triIdx.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    // Gabung area koplanar yang bersebelahan, selama hasilnya tetap satu loop yang cembung.
    // Area cembung (mis. sisi atap persegi) jadi satu face seperti di Blender/Prisma; bentuk cekung tetap segitiga.
    const gid = triIdx.map((_, i) => i);
    const members = new Map(triIdx.map((_, i) => [i, [i]]));
    const pairs = [];
    const edgeOwner = new Map();
    triIdx.forEach((tri, ti) => {
      for (let i = 0; i < 3; i++) {
        const a = tri[i], b = tri[(i + 1) % 3];
        const k = a < b ? a + ',' + b : b + ',' + a;
        if (edgeOwner.has(k)) {
          const tj = edgeOwner.get(k);
          const d = normals[ti][0] * normals[tj][0] + normals[ti][1] * normals[tj][1] + normals[ti][2] * normals[tj][2];
          if (joinCoplanar && d > 0.9999) pairs.push([ti, tj]);
        } else {
          edgeOwner.set(k, ti);
        }
      }
    });
    for (const [ti, tj] of pairs) {
      const gi = gid[ti], gj = gid[tj];
      if (gi === gj) continue;
      const merged = members.get(gi).concat(members.get(gj));
      const loops = traceLoops(merged.map(id => triIdx[id]));
      if (!loops || loops.length !== 1 || !isConvexLoop(loops[0], m.verts)) continue;
      for (const id of members.get(gj)) gid[id] = gi;
      members.set(gi, merged);
      members.delete(gj);
    }
    const groups = members;

    // Untuk tiap grup: ambil edge batas (dipakai sekali di dalam grup), susun jadi loop
    for (const ids of groups.values()) {
      const tris = ids.map(id => triIdx[id]);
      const polys = traceLoops(tris);
      // Pemeriksaan luas: jika polygon tidak menutup seluruh luas triangle (mis. triangle duplikat/tumpang tindih),
      // jangan gabungkan. Kembali ke triangle asli agar tidak ada face yang hilang.
      const areaOf = (vs) => {
        let sum = 0;
        for (let i = 1; i + 1 < vs.length; i++) {
          const A = m.verts[vs[0]], B = m.verts[vs[i]], C = m.verts[vs[i + 1]];
          const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
          sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
        }
        return sum;
      };
      const triArea = tris.reduce((sum, t) => sum + areaOf(t), 0);
      const polyArea = polys ? polys.reduce((sum, p) => sum + areaOf(p), 0) : -1;
      const areaOk = polys && Math.abs(polyArea - triArea) <= 1e-6 * Math.max(triArea, 1e-12);
      if (areaOk && polys.every(p => isConvexLoop(p, m.verts))) {
        for (const p of polys) {
          m.addFace(p, uvs ? p.map(vi => uvFor(vi, ids)) : null);
        }
      } else {
        // fallback: segitiga apa adanya
        ids.forEach(id => m.addFace(triIdx[id], triUV[id]));
      }
    }
    return m;
  }
}

// Face cembung saja yang boleh digabung. Face cekung dibiarkan sebagai segitiga agar fan triangulation tetap benar.
function isConvexLoop(loop, verts) {
  const n = [0, 0, 0];
  for (let i = 0; i < loop.length; i++) {
    const p = verts[loop[i]], q = verts[loop[(i + 1) % loop.length]];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  }
  const nl = Math.hypot(n[0], n[1], n[2]) || 1;
  for (let i = 0; i < loop.length; i++) {
    const a = verts[loop[i]], b = verts[loop[(i + 1) % loop.length]], c = verts[loop[(i + 2) % loop.length]];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const d = (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2]) / nl;
    const scale = (Math.hypot(e1[0], e1[1], e1[2]) * Math.hypot(e2[0], e2[1], e2[2])) || 1;
    if (d < -1e-9 * scale) return false;
  }
  return true;
}

// Mengubah sekumpulan segitiga satu bidang jadi satu atau lebih loop vertex.
// Mengembalikan null jika tidak bisa disusun rapi.
function traceLoops(tris) {
  const count = new Map();
  const directed = new Map(); // a -> [b, ...]
  for (const tri of tris) {
    for (let i = 0; i < 3; i++) {
      const a = tri[i], b = tri[(i + 1) % 3];
      const k = a < b ? a + ',' + b : b + ',' + a;
      count.set(k, (count.get(k) || 0) + 1);
    }
  }
  for (const tri of tris) {
    for (let i = 0; i < 3; i++) {
      const a = tri[i], b = tri[(i + 1) % 3];
      const k = a < b ? a + ',' + b : b + ',' + a;
      if (count.get(k) === 1) {
        if (!directed.has(a)) directed.set(a, []);
        directed.get(a).push(b);
      }
    }
  }
  const polys = [];
  while (directed.size) {
    const start = directed.keys().next().value;
    const loop = [start];
    let cur = start;
    let guard = 0;
    while (true) {
      const nexts = directed.get(cur);
      if (!nexts || !nexts.length) return null;
      const nxt = nexts.shift();
      if (nexts.length === 0) directed.delete(cur);
      if (nxt === start) break;
      loop.push(nxt);
      cur = nxt;
      if (++guard > 100000) return null;
    }
    if (loop.length < 3) return null;
    polys.push(loop);
  }
  return polys;
}


// Operasi edit mode di atas PolyMesh (tahap 2).
// Semua operasi topologi: vertex, edge, dan face benar-benar dibuat, bukan tiruan dari posisi.

function edgeKey(a, b) { return a < b ? a + ',' + b : b + ',' + a; }

// Edge batas dari sekumpulan face: edge yang dipakai tepat sekali oleh face yang dipilih.
// Arah edge mengikuti lilitan face asal (a -> b).
function boundaryDirectedEdges(mesh, faceSet) {
  const count = new Map();
  for (const fi of faceSet) {
    const f = mesh.faces[fi];
    for (let i = 0; i < f.length; i++) {
      const k = edgeKey(f[i], f[(i + 1) % f.length]);
      count.set(k, (count.get(k) || 0) + 1);
    }
  }
  const out = [];
  for (const fi of faceSet) {
    const f = mesh.faces[fi];
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      if (count.get(edgeKey(a, b)) === 1) out.push([a, b]);
    }
  }
  return out;
}

function faceNormal(mesh, f) {
  // Newell: normal polygon, aman untuk segi-n
  const n = [0, 0, 0];
  for (let i = 0; i < f.length; i++) {
    const p = mesh.verts[f[i]], q = mesh.verts[f[(i + 1) % f.length]];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  }
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  return [n[0] / len, n[1] / len, n[2] / len];
}

function faceCentroid(mesh, f) {
  const c = [0, 0, 0];
  for (const vi of f) for (let k = 0; k < 3; k++) c[k] += mesh.verts[vi][k] / f.length;
  return c;
}

// Duplicate vertex region: mengembalikan peta lama -> baru
// Gabungkan pengaruh tulang dari beberapa induk (maks 4 tulang, dinormalisasi)
function blendInf(parents, store) {
  const acc = new Map();
  for (const [vi, w] of parents) {
    const inf = store[vi];
    if (!inf) continue;
    for (let k = 0; k < 4; k++) if (inf.w[k] > 0) acc.set(inf.idx[k], (acc.get(inf.idx[k]) || 0) + w * inf.w[k]);
  }
  const arr = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const s = arr.reduce((x, e) => x + e[1], 0);
  const idx = [0, 0, 0, 0], wt = [0, 0, 0, 0];
  if (!arr.length || s <= 0) { wt[0] = 1; return { idx, w: wt }; }
  arr.forEach((e, k) => { idx[k] = e[0]; wt[k] = e[1] / s; });
  return { idx, w: wt };
}

function duplicateRegionVerts(mesh, faceSet) {
  const map = new Map();
  for (const fi of faceSet) {
    for (const vi of mesh.faces[fi]) {
      if (!map.has(vi)) {
        const p = mesh.verts[vi];
        map.set(vi, mesh.addVertex(p[0], p[1], p[2], [[vi, 1]]));
      }
    }
  }
  return map;
}

// Extrude region: face terpilih digeser sepanjang rata-rata normalnya, dinding quad dibuat di setiap edge batas.
// Mengembalikan indeks face tutup (cap) yang sekarang berisi vertex baru.
function extrudeFaces(mesh, faceIdx, distance) {
  const faceSet = new Set(faceIdx);
  // Rata-rata normal (dibobot luas kasar) dan arah keluar
  const avg = [0, 0, 0];
  for (const fi of faceSet) {
    const n = faceNormal(mesh, mesh.faces[fi]);
    for (let k = 0; k < 3; k++) avg[k] += n[k];
  }
  const len = Math.hypot(avg[0], avg[1], avg[2]) || 1;
  const dir = [avg[0] / len, avg[1] / len, avg[2] / len];
  const dup = duplicateRegionVerts(mesh, faceSet);
  // Geser vertex baru
  for (const [oldV, newV] of dup) {
    const p = mesh.verts[oldV];
    mesh.verts[newV] = [p[0] + dir[0] * distance, p[1] + dir[1] * distance, p[2] + dir[2] * distance];
  }
  // Dinding: setiap edge batas (a->b) jadi quad [a, b, b', a']
  const boundary = boundaryDirectedEdges(mesh, faceSet);
  for (const [a, b] of boundary) {
    mesh.addFace([a, b, dup.get(b), dup.get(a)]);
  }
  // Face region: pindahkan vertex-nya ke posisi baru (tutup)
  for (const fi of faceSet) {
    mesh.faces[fi] = mesh.faces[fi].map(vi => dup.get(vi));
  }
  return [...faceSet];
}

// Inset region: setiap face dikecilkan ke arah pusatnya sebesar `amount` (0..1), cincin dibuat di batas
function insetFaces(mesh, faceIdx, amount) {
  const faceSet = new Set(faceIdx);
  const boundary = boundaryDirectedEdges(mesh, faceSet);
  const dup = new Map();
  for (const fi of faceSet) {
    const c = faceCentroid(mesh, mesh.faces[fi]);
    for (const vi of mesh.faces[fi]) {
      if (dup.has(vi)) continue;
      const p = mesh.verts[vi];
      const np = [p[0] + (c[0] - p[0]) * amount, p[1] + (c[1] - p[1]) * amount, p[2] + (c[2] - p[2]) * amount];
      dup.set(vi, mesh.addVertex(np[0], np[1], np[2], [[vi, 1]]));
    }
  }
  // Cincin di batas: quad [a, b, b', a']
  for (const [a, b] of boundary) mesh.addFace([a, b, dup.get(b), dup.get(a)]);
  // Face region sekarang berada di dalam (vertex baru)
  for (const fi of faceSet) mesh.faces[fi] = mesh.faces[fi].map(vi => dup.get(vi));
  return [...faceSet];
}

// Hapus face terpilih. Vertex yang tidak lagi dipakai dibuang dan indeksnya dirapikan.
function deleteFaces(mesh, faceIdx) {
  const del = new Set(faceIdx);
  mesh.faces = mesh.faces.filter((_, i) => !del.has(i));
  mesh.faceUV = mesh.faceUV.filter((_, i) => !del.has(i));
  const used = new Set();
  for (const f of mesh.faces) for (const vi of f) used.add(vi);
  const remap = new Map();
  const newVerts = [];
  const keptOld = [];
  mesh.verts.forEach((p, i) => { if (used.has(i)) { remap.set(i, newVerts.length); newVerts.push(p); keptOld.push(i); } });
  if (mesh.skinInf) mesh.skinInf = keptOld.map(i => mesh.skinInf[i]);
  mesh.verts = newVerts;
  mesh.faces = mesh.faces.map(f => f.map(vi => remap.get(vi)));
  return mesh;
}

// Pindahkan sekumpulan vertex sebesar delta
function moveVertices(mesh, vertIdx, delta) {
  for (const vi of vertIdx) {
    const p = mesh.verts[vi];
    mesh.verts[vi] = [p[0] + delta[0], p[1] + delta[1], p[2] + delta[2]];
  }
  return mesh;
}


// ---- Operasi edit lanjutan (tahap 3): loop select, loop cut, knife, subdivide, fill, duplicate, flip, merge ----
function buildEdgeFaces(mesh) {
  const ef = new Map();
  mesh.faces.forEach((f, fi) => {
    for (let i = 0; i < f.length; i++) {
      const k = edgeKey(f[i], f[(i + 1) % f.length]);
      if (!ef.has(k)) ef.set(k, []);
      ef.get(k).push(fi);
    }
  });
  return ef;
}

// Loop edge: berjalan melewati face quad (sisi berhadapan). Mengembalikan daftar edge [a,b] berurutan.
function edgeLoop(mesh, a, b) {
  const ef = buildEdgeFaces(mesh);
  const seedKey = edgeKey(a, b);
  const faces = ef.get(seedKey) || [];
  const loop = [[a, b]];
  const seen = new Set([seedKey]);
  const walk = (u, v, fi) => {
    for (let guard = 0; guard < 100000; guard++) {
      const f = mesh.faces[fi];
      if (f.length !== 4) return;
      let i = -1;
      for (let j = 0; j < 4; j++) {
        const p = f[j], q = f[(j + 1) % 4];
        if ((p === u && q === v) || (p === v && q === u)) { i = j; break; }
      }
      if (i < 0) return;
      const nu = f[(i + 2) % 4], nv = f[(i + 3) % 4];
      const k = edgeKey(nu, nv);
      if (seen.has(k)) return;
      seen.add(k);
      loop.push([nu, nv]);
      const others = (ef.get(k) || []).filter(x => x !== fi);
      if (others.length !== 1) return;
      u = nu; v = nv; fi = others[0];
    }
  };
  if (faces.length >= 1) walk(a, b, faces[0]);
  if (faces.length >= 2) walk(a, b, faces[1]);
  return loop;
}

// Loop cut: rencana (plan) dipakai bersama oleh preview dan pemotongan sebenarnya.
// cuts = jumlah potongan, slide (-1..1) menggeser potongan di sepanjang edge (0 = tengah).
// Setiap edge loop punya titik acuan P; P edge tetangga selalu berdampingan di face, sehingga
// potongan lurus dan konsisten di seluruh loop walaupun di-slide.
// Buang vertex yang tidak dipakai face (mis. pusat cap dari triangulasi, sisa loop cut)
function compactPoly(m) {
  const used = new Set();
  m.faces.forEach(f => f.forEach(v => used.add(v)));
  if (used.size === m.verts.length) return m;
  const remap = new Map(), nv = [];
  m.verts.forEach((p, i) => { if (used.has(i)) { remap.set(i, nv.length); nv.push(p); } });
  m.faces = m.faces.map(f => f.map(v => remap.get(v)));
  m.verts = nv;
  return m;
}

function loopCutPlan(mesh, a, b, cuts, slide = 0) {
  const loop = edgeLoop(mesh, a, b);
  const loopKeys = new Set(loop.map(([p, q]) => edgeKey(p, q)));
  const ef = buildEdgeFaces(mesh);
  const ringFaces = new Set();
  for (const k of loopKeys) for (const fi of (ef.get(k) || [])) ringFaces.add(fi);
  for (const fi of ringFaces) if (mesh.faces[fi].length !== 4) return { ok: false, msg: 'Loop cut only works on quad faces' };
  const quads = [];
  for (const fi of ringFaces) {
    const f = mesh.faces[fi];
    let idx = -1;
    for (let i = 0; i < 4; i++) if (loopKeys.has(edgeKey(f[i], f[(i + 1) % 4])) && loopKeys.has(edgeKey(f[(i + 2) % 4], f[(i + 3) % 4]))) { idx = i; break; }
    if (idx >= 0) quads.push({ fi, f, idx });
  }
  // orientasi: rambat titik P dari edge seed ke edge tetangga lewat face
  const byEdge = new Map();
  const addRef = (k, q) => { if (!byEdge.has(k)) byEdge.set(k, []); byEdge.get(k).push(q); };
  quads.forEach(q => { const { f, idx } = q; addRef(edgeKey(f[idx], f[(idx + 1) % 4]), q); addRef(edgeKey(f[(idx + 3) % 4], f[(idx + 2) % 4]), q); });
  const P = new Map();
  const seed = loop[0];
  P.set(edgeKey(seed[0], seed[1]), seed[0]);
  const queue = [edgeKey(seed[0], seed[1])];
  while (queue.length) {
    const k = queue.shift();
    const pk = P.get(k);
    for (const q of (byEdge.get(k) || [])) {
      const { f, idx } = q;
      const e1 = edgeKey(f[idx], f[(idx + 1) % 4]);
      const isE1 = e1 === k;
      const otherKey = isE1 ? edgeKey(f[(idx + 3) % 4], f[(idx + 2) % 4]) : e1;
      if (P.has(otherKey)) continue;
      const otherEnds = isE1 ? [f[(idx + 3) % 4], f[(idx + 2) % 4]] : [f[idx], f[(idx + 1) % 4]];
      const i = f.indexOf(pk);
      const nb = [f[(i + 1) % 4], f[(i + 3) % 4]];
      const x = otherEnds.find(v => nb.includes(v));
      P.set(otherKey, x !== undefined ? x : otherEnds[0]);
      queue.push(otherKey);
    }
  }
  const pts = new Map();
  for (const [p, q] of loop) {
    const key = edgeKey(p, q);
    if (pts.has(key)) continue;
    const Pv = P.has(key) ? P.get(key) : Math.min(p, q);
    pts.set(key, { P: Pv, Q: Pv === p ? q : p, s: [] });
  }
  const d = Math.max(-1, Math.min(1, slide)) * 0.9 / (cuts + 1);
  pts.forEach(e => { for (let k = 1; k <= cuts; k++) e.s.push(k / (cuts + 1) + d); });
  // urutan indeks potongan dari salah satu ujung edge
  const chainIdx = (X, Y) => {
    const e = pts.get(edgeKey(X, Y));
    const ks = Array.from({ length: cuts }, (_, i) => i);
    return X === e.P ? ks : ks.reverse();
  };
  return { ok: true, loop, quads, pts, chainIdx };
}

// Potong loop: membagi setiap face quad di loop menjadi (cuts+1) bagian.
function loopCut(mesh, a, b, cuts, slide = 0) {
  const plan = loopCutPlan(mesh, a, b, cuts, slide);
  if (!plan.ok) return plan;
  const made = new Map();
  const vertAt = (key, k) => {
    const ck = key + '|' + k;
    if (!made.has(ck)) {
      const e = plan.pts.get(key), sv = e.s[k];
      const A = mesh.verts[e.P], B = mesh.verts[e.Q];
      made.set(ck, mesh.addVertex(A[0] + (B[0] - A[0]) * sv, A[1] + (B[1] - A[1]) * sv, A[2] + (B[2] - A[2]) * sv, [[e.P, 1 - sv], [e.Q, sv]]));
    }
    return made.get(ck);
  };
  const chainV = (X, Y) => { const key = edgeKey(X, Y); return plan.chainIdx(X, Y).map(k => vertAt(key, k)); };
  const newFaces = new Map();
  for (const { fi, f, idx } of plan.quads) {
    const top = [f[idx], ...chainV(f[idx], f[(idx + 1) % 4]), f[(idx + 1) % 4]];
    const bot = [f[(idx + 3) % 4], ...chainV(f[(idx + 3) % 4], f[(idx + 2) % 4]), f[(idx + 2) % 4]];
    const subs = [];
    for (let j = 0; j <= cuts; j++) subs.push([top[j], top[j + 1], bot[j + 1], bot[j]]);
    newFaces.set(fi, subs);
  }
  const out = [], outUV = [], origin = [];
  mesh.faces.forEach((f, fi) => {
    if (newFaces.has(fi)) newFaces.get(fi).forEach(sf => { out.push(sf); outUV.push(null); origin.push(fi); });
    else { out.push(f); outUV.push(mesh.faceUV[fi]); origin.push(fi); }
  });
  mesh.faces = out; mesh.faceUV = outUV;
  mesh.faceOrigin = origin; // face baru mewarisi material dari face asalnya
  compactPoly(mesh);
  return { ok: true, msg: `Loop cut x${cuts}` };
}

// Preview loop cut (tanpa mengubah mesh): loop yang disorot dan garis potongan
function loopCutPreview(mesh, a, b, cuts, slide = 0) {
  const plan = loopCutPlan(mesh, a, b, cuts, slide);
  if (!plan.ok) return plan;
  const posOf = (key, k) => {
    const e = plan.pts.get(key), sv = e.s[k], A = mesh.verts[e.P], B = mesh.verts[e.Q];
    return [A[0] + (B[0] - A[0]) * sv, A[1] + (B[1] - A[1]) * sv, A[2] + (B[2] - A[2]) * sv];
  };
  const segs = [];
  for (const { f, idx } of plan.quads) {
    const k1 = edgeKey(f[idx], f[(idx + 1) % 4]), k2 = edgeKey(f[(idx + 3) % 4], f[(idx + 2) % 4]);
    const t = plan.chainIdx(f[idx], f[(idx + 1) % 4]), u = plan.chainIdx(f[(idx + 3) % 4], f[(idx + 2) % 4]);
    for (let j = 0; j < cuts; j++) segs.push([posOf(k1, t[j]), posOf(k2, u[j])]);
  }
  return { ok: true, loop: plan.loop, segs };
}

// Knife: potong semua face dengan bidang (titik p, normal n). Edge yang melintas dibelah, face dibagi dua.
function knifePlane(mesh, p, n, eps = 1e-6) {
  const d = (v) => (mesh.verts[v][0] - p[0]) * n[0] + (mesh.verts[v][1] - p[1]) * n[1] + (mesh.verts[v][2] - p[2]) * n[2];
  const dist = mesh.verts.map((_, i) => d(i));
  const cut = new Map(); // edge key -> vertex id di bidang
  const crossing = (a, b) => {
    const k = edgeKey(a, b);
    if (cut.has(k)) return cut.get(k);
    const da = dist[a], db = dist[b];
    const t = da / (da - db);
    const A = mesh.verts[a], B = mesh.verts[b];
    const id = mesh.addVertex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t, [[a, 1 - t], [b, t]]);
    dist[id] = 0;
    cut.set(k, id);
    return id;
  };
  const out = [], outUV = [];
  let splits = 0;
  mesh.faces.forEach((f, fi) => {
    const s = f.map(v => (dist[v] > eps ? 1 : dist[v] < -eps ? -1 : 0));
    if (!(s.includes(1) && s.includes(-1))) { out.push(f); outUV.push(mesh.faceUV[fi]); return; }
    const P = [], N = [];
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      const sa = s[i], sb = s[(i + 1) % f.length];
      if (sa >= 0) P.push(a);
      if (sa <= 0) N.push(a);
      if (sa * sb < 0) { const c = crossing(a, b); P.push(c); N.push(c); }
    }
    const clean = (L) => L.filter((v, i) => L[(i - 1 + L.length) % L.length] !== v);
    const Pc = clean(P), Nc = clean(N);
    if (Pc.length >= 3 && Nc.length >= 3) { out.push(Pc); outUV.push(null); out.push(Nc); outUV.push(null); splits++; }
    else { out.push(f); outUV.push(mesh.faceUV[fi]); }
  });
  mesh.faces = out; mesh.faceUV = outUV;
  return { ok: splits > 0, msg: splits > 0 ? `Knife: ${splits} face terbelah` : 'Bidang tidak memotong mesh' };
}

// Subdivide Catmull-Clark (bekerja di quad, segitiga, dan n-gon)
function subdivideCatmullClark(mesh) {
  const ef = buildEdgeFaces(mesh);
  const V = mesh.verts.length;
  const facePt = mesh.faces.map(f => { const c = [0, 0, 0]; f.forEach(v => { for (let k = 0; k < 3; k++) c[k] += mesh.verts[v][k] / f.length; }); return c; });
  const newV = [];
  const parentsOf = [];
  const addV = (p, par) => { newV.push(p); parentsOf.push(par); return V + newV.length - 1; };
  const facePtId = facePt.map((p, fi) => addV(p, mesh.faces[fi].map(v => [v, 1 / mesh.faces[fi].length])));
  const edgePtId = new Map();
  for (const [k, fis] of ef) {
    const [a, b] = k.split(',').map(Number);
    const A = mesh.verts[a], B = mesh.verts[b];
    let p;
    if (fis.length === 2) {
      const F1 = facePt[fis[0]], F2 = facePt[fis[1]];
      p = [0, 1, 2].map(i => (A[i] + B[i] + F1[i] + F2[i]) / 4);
    } else p = [0, 1, 2].map(i => (A[i] + B[i]) / 2);
    edgePtId.set(k, addV(p, [[a, 0.5], [b, 0.5]]));
  }
  // vertex lama: rumus Catmull-Clark (interior) atau rata-rata batas
  const vFaces = new Map(), vEdges = new Map(), boundaryNbrs = new Map();
  mesh.faces.forEach((f, fi) => f.forEach(v => { if (!vFaces.has(v)) vFaces.set(v, []); vFaces.get(v).push(fi); }));
  for (const [k, fis] of ef) {
    const [a, b] = k.split(',').map(Number);
    for (const v of [a, b]) { if (!vEdges.has(v)) vEdges.set(v, []); vEdges.get(v).push([a, b, fis.length]); }
    if (fis.length === 1) for (const [x, y] of [[a, b], [b, a]]) { if (!boundaryNbrs.has(x)) boundaryNbrs.set(x, []); boundaryNbrs.get(x).push(y); }
  }
  const movedV = mesh.verts.map((P, v) => {
    const es = vEdges.get(v) || [];
    const fs = vFaces.get(v) || [];
    const isBoundary = es.some(e => e[2] === 1);
    if (isBoundary) {
      const nb = boundaryNbrs.get(v) || [];
      if (nb.length === 2) return [0, 1, 2].map(i => (6 * P[i] + mesh.verts[nb[0]][i] + mesh.verts[nb[1]][i]) / 8);
      return P.slice();
    }
    const n = fs.length || 1;
    const F = [0, 0, 0], R = [0, 0, 0];
    fs.forEach(fi => { for (let i = 0; i < 3; i++) F[i] += facePt[fi][i] / n; });
    es.forEach(([a, b]) => { for (let i = 0; i < 3; i++) R[i] += ((mesh.verts[a][i] + mesh.verts[b][i]) / 2) / es.length; });
    return [0, 1, 2].map(i => (F[i] + 2 * R[i] + (n - 3) * P[i]) / n);
  });
  const outV = movedV.concat(newV);
  const outF = [];
  mesh.faces.forEach((f, fi) => {
    const m = f.length;
    for (let i = 0; i < m; i++) {
      const v = f[i];
      const eNext = edgePtId.get(edgeKey(v, f[(i + 1) % m]));
      const ePrev = edgePtId.get(edgeKey(f[(i - 1 + m) % m], v));
      outF.push([v, eNext, facePtId[fi], ePrev]);
    }
  });
  if (mesh.skinInf) mesh.skinInf = mesh.skinInf.slice(0, V).concat(parentsOf.map(par => blendInf(par, mesh.skinInf)));
  mesh.verts = outV;
  mesh.faces = outF;
  mesh.faceUV = outF.map(() => null);
  return { ok: true, msg: 'Subdivide (Catmull-Clark)' };
}

// Fill: buat satu face dari loop batas yang dipilih (vertex harus membentuk satu lingkaran batas)
function fillBoundaryLoop(mesh, vertIdx) {
  const sel = new Set(vertIdx);
  const ef = buildEdgeFaces(mesh);
  const bEdges = []; // arah edge mengikuti face asalnya
  mesh.faces.forEach(f => {
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      if ((ef.get(edgeKey(a, b)) || []).length === 1 && sel.has(a) && sel.has(b)) bEdges.push([a, b]);
    }
  });
  if (bEdges.length < 3) return { ok: false, msg: 'Select a boundary loop (min 3 vertices)' };
  // rantai: setiap vertex harus punya tepat dua edge batas
  const next = new Map();
  for (const [a, b] of bEdges) { if (next.has(a)) return { ok: false, msg: 'Boundary loop is branched' }; next.set(a, b); }
  const start = bEdges[0][0];
  const cyc = [start];
  let cur = next.get(start), guard = 0;
  while (cur !== undefined && cur !== start && guard++ < 100000) { cyc.push(cur); cur = next.get(cur); }
  if (cur !== start || cyc.length !== bEdges.length) return { ok: false, msg: 'Select one closed boundary loop' };
  // face menghadap arah yang sama dengan face tetangga (lawan arah edge batas)
  mesh.addFace(cyc.slice().reverse());
  mesh.faceUV[mesh.faces.length - 1] = null;
  return { ok: true, msg: 'Face created from loop' };
}

// Duplicate face terpilih (vertex baru, tanpa pergeseran). Mengembalikan indeks face baru.
function duplicateFaces(mesh, faceIdx) {
  const faceSet = new Set(faceIdx);
  const dup = duplicateRegionVerts(mesh, faceSet);
  const added = [];
  for (const fi of faceSet) {
    mesh.addFace(mesh.faces[fi].map(vi => dup.get(vi)));
    added.push(mesh.faces.length - 1);
  }
  return added;
}

function flipFaces(mesh, faceIdx) {
  for (const fi of faceIdx) mesh.faces[fi] = mesh.faces[fi].slice().reverse();
  return { ok: true };
}

// Merge by distance: vertex yang berdekatan (<= eps) digabung
function mergeByDistance(mesh, eps = 1e-4) {
  const cell = (p) => [Math.round(p[0] / eps), Math.round(p[1] / eps), Math.round(p[2] / eps)].join(',');
  const rep = new Map(), remap = new Array(mesh.verts.length);
  const verts = [], origOf = [];
  mesh.verts.forEach((p, i) => {
    const k = cell(p);
    if (!rep.has(k)) { rep.set(k, verts.length); verts.push(p); origOf.push(i); }
    remap[i] = rep.get(k);
  });
  const faces = [];
  const uvs = [];
  mesh.faces.forEach((f, fi) => {
    let g = f.map(v => remap[v]).filter((v, i, a) => a[(i - 1 + a.length) % a.length] !== v);
    if (g.length >= 3 && new Set(g).size === g.length) { faces.push(g); uvs.push(mesh.faceUV[fi]); }
  });
  const removed = mesh.verts.length - verts.length;
  if (mesh.skinInf) mesh.skinInf = origOf.map(i => mesh.skinInf[i]);
  mesh.verts = verts; mesh.faces = faces; mesh.faceUV = uvs;
  return { ok: true, msg: `Merge: ${removed} vertex digabung` };
}


// Knife seperti Blender: potong mesh sepanjang SEGMEN (p + t*dir, 0<=t<=len) pada bidang (p, n).
// Hanya edge yang titik potongnya berada di dalam segmen yang dipotong. Mengembalikan {ok, msg}.
function knifeBand(mesh, p, n, dir, len, visible = () => true, eps = 1e-9) {
  const dist = mesh.verts.map(v => (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1] + (v[2] - p[2]) * n[2]);
  const inBand = (X) => { const t = (X[0] - p[0]) * dir[0] + (X[1] - p[1]) * dir[1] + (X[2] - p[2]) * dir[2]; return t >= -1e-6 && t <= len + 1e-6; };
  const pointOn = (a, b) => { const da = dist[a], db = dist[b]; const t = da / (da - db); const A = mesh.verts[a], B = mesh.verts[b]; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; };
  // Edge yang dipotong: menyilang bidang, titiknya di dalam segmen, dan terlihat dari kamera
  const cut = new Map();
  const cutOn = (a, b) => {
    const k = edgeKey(a, b);
    if (!cut.has(k)) {
      const crosses = (dist[a] > eps && dist[b] < -eps) || (dist[a] < -eps && dist[b] > eps);
      let ok = false;
      if (crosses) { const X = pointOn(a, b); ok = inBand(X) && visible(X); }
      cut.set(k, ok);
    }
    return cut.get(k);
  };
  // Titik potong per edge (dipakai bersama oleh kedua face yang berbagi edge itu)
  const newVert = new Map();
  const getCut = (a, b) => { const k = edgeKey(a, b); if (!newVert.has(k)) { const X = pointOn(a, b); const t = dist[a] / (dist[a] - dist[b]); newVert.set(k, mesh.addVertex(X[0], X[1], X[2], [[a, 1 - t], [b, t]])); } return newVert.get(k); };
  const out = [], outUV = [];
  let splits = 0, inserted = 0;
  mesh.faces.forEach((f, fi) => {
    // sisipkan titik potong ke cincin face (di face sebelah juga, tanpa membelah)
    const aug = [], isCut = [];
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      aug.push(a); isCut.push(false);
      if (cutOn(a, b)) { aug.push(getCut(a, b)); isCut.push(true); inserted++; }
    }
    const pos = []; isCut.forEach((c, i) => { if (c) pos.push(i); });
    if (pos.length === 2) {
      const s = pos[0], e = pos[1];
      const A = [], B = [];
      for (let i = s; ; i = (i + 1) % aug.length) { A.push(aug[i]); if (i === e) break; }
      for (let i = e; ; i = (i + 1) % aug.length) { B.push(aug[i]); if (i === s) break; }
      if (A.length >= 3 && B.length >= 3) { out.push(A); outUV.push(null); out.push(B); outUV.push(null); splits++; return; }
    }
    if (pos.length === 0) { out.push(f); outUV.push(mesh.faceUV[fi]); }
    else { out.push(aug); outUV.push(null); }
  });
  mesh.faces = out; mesh.faceUV = outUV;
  return { ok: splits > 0, msg: splits > 0 ? `Knife: ${splits} face terbelah` : (inserted > 0 ? `Knife: ${inserted} edge dipotong` : 'Garis knife tidak memotong face') };
}

// Bevel (chamfer) untuk edge terpisah (tidak berbagi vertex). w = lebar bevel dalam satuan dunia.
// Sudut dipotong seperti Blender: vertex baru di tiap edge yang bersisian, segitiga/potongan di sudut.
function bevelEdges(mesh, pairs, w, segs) {
  segs = Math.max(1, Math.min(8, Math.round(segs || 1)));
  const key = (a, b) => a < b ? a + ',' + b : b + ',' + a;
  const deg = new Map();
  for (const [a, b] of pairs) {
    if (a === b) return { ok: false, msg: 'Bevel: edge tidak valid' };
    deg.set(a, (deg.get(a) || 0) + 1); deg.set(b, (deg.get(b) || 0) + 1);
  }
  for (const c of deg.values()) if (c > 1) return { ok: false, msg: 'Bevel: pilih edge yang tidak berbagi titik sudut (sementara)' };
  const ef = buildEdgeFaces(mesh);
  const beveled = new Set(pairs.map(([a, b]) => key(a, b)));
  const isB = (a, b) => beveled.has(key(a, b));
  for (const [a, b] of pairs) {
    const fl = ef.get(key(a, b)) || [];
    if (fl.length !== 2) return { ok: false, msg: 'Bevel: edge harus berada di dalam mesh (bukan tepi)' };
  }
  const bevVerts = new Set(); pairs.forEach(([a, b]) => { bevVerts.add(a); bevVerts.add(b); });
  const V = new Map();
  const pos = (v) => mesh.verts[v];
  const pt = (v, x) => {
    const k = v + '>' + x;
    if (!V.has(k)) {
      const P = pos(v), Q = pos(x);
      const len = Math.hypot(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]) || 1;
      const t = Math.min(w, len * 0.5) / len;
      const idx = mesh.addVertex(P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t, [[v, 1 - t], [x, t]]);
      V.set(k, idx);
    }
    return V.get(k);
  };
  const nbOther = (f, v, w2) => { const i = f.indexOf(v), L = f.length; const n1 = f[(i + 1) % L], n2 = f[(i - 1 + L) % L]; return n1 === w2 ? n2 : n1; };
  const origin = mesh.faces.map((_, i) => i);
  // 1) Buat vertex lengkung (segmen 2..) lebih dulu, supaya face sudut bisa menyambung ke sana
  const arcInt = new Map();     // 'v|pA|pB' -> vertex lengkung dari pt(v,pA) ke pt(v,pB)
  const pairRows = [];          // baris strip per edge
  const arcPts = (C, P0, P1) => {
    const out = [];
    for (let r = 1; r < segs; r++) {
      const t = r / segs, u = 1 - t, c = pos(C), q0 = mesh.verts[P0], q1 = mesh.verts[P1];
      const x = [0, 1, 2].map(k => u * u * q0[k] + 2 * u * t * c[k] + t * t * q1[k]);
      out.push(mesh.addVertex(x[0], x[1], x[2]));
    }
    return out;
  };
  for (const [a, b] of pairs) {
    const fl = ef.get(key(a, b));
    const [F1, F2] = fl;
    const p1 = nbOther(mesh.faces[F1], a, b), n1 = nbOther(mesh.faces[F1], b, a);
    const p2 = nbOther(mesh.faces[F2], a, b), n2 = nbOther(mesh.faces[F2], b, a);
    const A1 = pt(a, p1), A2 = pt(a, p2), B1 = pt(b, n1), B2 = pt(b, n2);
    const iA = arcPts(a, A1, A2), iB = arcPts(b, B1, B2);
    arcInt.set(`${a}|${p1}|${p2}`, iA); arcInt.set(`${a}|${p2}|${p1}`, iA.slice().reverse());
    arcInt.set(`${b}|${n1}|${n2}`, iB); arcInt.set(`${b}|${n2}|${n1}`, iB.slice().reverse());
    pairRows.push({ F1, A1, A2, B1, B2, iA, iB });
  }
  // 2) Face yang diubah: sudut bevel memakai vertex lengkung di antaranya
  const newFaces = mesh.faces.map((f, fi) => {
    const L = f.length, out = [];
    for (let i = 0; i < L; i++) {
      const v = f[i], p = f[(i - 1 + L) % L], n = f[(i + 1) % L];
      const bN = isB(v, n), bP = isB(p, v);
      if (bN && bP) return null;
      if (bN) out.push(pt(v, p));
      else if (bP) out.push(pt(v, n));
      else if (bevVerts.has(v)) {
        out.push(pt(v, p));
        const mid = arcInt.get(`${v}|${p}|${n}`);
        if (mid) mid.forEach(x => out.push(x));
        out.push(pt(v, n));
      }
      else out.push(v);
    }
    return out;
  });
  if (newFaces.some(f => f === null)) return { ok: false, msg: 'Bevel: sudut tidak didukung' };
  const faces = [];
  newFaces.forEach((f) => { faces.push(f); });
  const nrm = (f) => { const P = f.map(v => pos(v)); let x = 0, y = 0, z = 0; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length]; x += (A[1] - B[1]) * (A[2] + B[2]); y += (A[2] - B[2]) * (A[0] + B[0]); z += (A[0] - B[0]) * (A[1] + B[1]); } return [x, y, z]; };
  for (const pr of pairRows) {
    const rowA = [pr.A1, ...pr.iA, pr.A2], rowB = [pr.B1, ...pr.iB, pr.B2];
    const nF = nrm(mesh.faces[pr.F1]);
    for (let r = 0; r < segs; r++) {
      let quad = [rowA[r], rowB[r], rowB[r + 1], rowA[r + 1]];
      const nQv = nrm(quad);
      if (nQv[0] * nF[0] + nQv[1] * nF[1] + nQv[2] * nF[2] < 0) quad = quad.reverse();
      faces.push(quad);
      origin.push(pr.F1);
    }
  }
  mesh.faces = faces;
  mesh.faceUV = faces.map(() => null);
  mesh.faceOrigin = origin;
  compactPoly(mesh);
  return { ok: true, msg: 'Bevel ' + pairs.length + ' edge' };
}

  window.PolyLib = { bevelEdges, PolyMesh, extrudeFaces, insetFaces, deleteFaces, moveVertices, boundaryDirectedEdges, faceNormal, faceCentroid, edgeLoop, loopCut, loopCutPreview, compactPoly, knifePlane, subdivideCatmullClark, fillBoundaryLoop, duplicateFaces, flipFaces, mergeByDistance, buildEdgeFaces, knifeBand };
})();


// ===== Dissolve Edges dan Limited Dissolve (meniru perilaku Blender) =====
// Diekspor sebagai window.PolyDissolve = { dissolveEdges, limitedDissolve }.
// Fungsi murni: mengubah mesh (verts, faces, faceUV, faceMat, faceOrigin, skinInf) di tempat, tanpa browser.
(function (root) {
'use strict';

const DEFAULT_ANGLE_DEG = 5;     // Blender: Limited Dissolve, Angle Limit default 5 derajat
const STRAIGHT_SIN = 1e-4;       // sudut di bawah ini dianggap lurus (titik tengah boleh dibuang)

const edgeKey = (a, b) => (a < b ? a + ',' + b : b + ',' + a);

// Normal polygon (metode Newell). Dipakai untuk membandingkan dua face.
function loopNormal(verts, loop) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < loop.length; i++) {
    const p = verts[loop[i]], q = verts[loop[(i + 1) % loop.length]];
    x += (p[1] - q[1]) * (p[2] + q[2]);
    y += (p[2] - q[2]) * (p[0] + q[0]);
    z += (p[0] - q[0]) * (p[1] + q[1]);
  }
  const len = Math.hypot(x, y, z);
  return len < 1e-12 ? null : [x / len, y / len, z / len];
}

// Sudut antar dua normal (radian). Normal kosong (face degenerate) dianggap tidak boleh digabung.
function angleBetween(n1, n2) {
  if (!n1 || !n2) return Infinity;
  const d = Math.min(1, Math.max(-1, n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]));
  return Math.acos(d);
}

// Titik v di antara p dan q lurus (tidak membentuk sudut)?
function isStraight(p, v, q) {
  const d1 = [v[0] - p[0], v[1] - p[1], v[2] - p[2]];
  const d2 = [q[0] - v[0], q[1] - v[1], q[2] - v[2]];
  const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2);
  if (l1 < 1e-12 || l2 < 1e-12) return false;
  const c = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
  const dot = d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2];
  return Math.hypot(...c) / (l1 * l2) < STRAIGHT_SIN && dot > 0;
}

// Satu record per face. Dipakai selama operasi, lalu ditulis ulang ke mesh.
function makeRecords(mesh, selected) {
  return mesh.faces.map((f, fi) => ({
    v: f.slice(),
    uv: mesh.faceUV && mesh.faceUV[fi] ? mesh.faceUV[fi].map(uv => [uv[0], uv[1]]) : null,
    mat: mesh.faceMat ? mesh.faceMat[fi] : undefined,
    origin: mesh.faceOrigin ? mesh.faceOrigin[fi] : undefined,
    sel: selected ? selected.has(fi) : true,
    alive: true
  }));
}

// Gabung dua face yang berbagi edge a->b (face r) dan b->a (face s). Lilitan harus sama.
// Hasil: loop dari b sampai a (dari r), lalu isi s di antara a dan b. Titik a dan b tetap ada.
function mergeRecord(r, s, a, b) {
  const n1 = r.v.length, n2 = s.v.length;
  const s1 = r.v.indexOf(b), s2 = s.v.indexOf(a);
  const v = [], uv = [];
  for (let k = 0; k < n1; k++) {
    const i = (s1 + k) % n1;
    v.push(r.v[i]);
    uv.push(r.uv ? r.uv[i] : null);
  }
  for (let k = 1; k < n2 - 1; k++) {
    const j = (s2 + k) % n2;
    v.push(s.v[j]);
    uv.push(s.uv ? s.uv[j] : null);
  }
  const hasUV = !!(r.uv || s.uv);
  return {
    v, uv: hasUV ? uv.map(x => x || [0, 0]) : null,
    mat: r.mat, origin: r.origin, sel: r.sel && s.sel, alive: true
  };
}

// Gabungkan berulang selama canMerge(r, s, a, b) bernilai true. Mengisi touched dengan titik a dan b.
// Mengembalikan jumlah penggabungan.
function mergeRecords(recs, canMerge, touched) {
  let merged = 0, changed = true;
  while (changed) {
    changed = false;
    const owner = new Map();   // "a>b" -> indeks record yang punya edge berarah itu
    recs.forEach((r, ri) => {
      if (!r.alive) return;
      r.v.forEach((a, i) => owner.set(a + '>' + r.v[(i + 1) % r.v.length], ri));
    });
    const used = new Set();
    for (let ri = 0; ri < recs.length; ri++) {
      const r = recs[ri];
      if (!r.alive || used.has(ri)) continue;
      for (let i = 0; i < r.v.length; i++) {
        const a = r.v[i], b = r.v[(i + 1) % r.v.length];
        const rj = owner.get(b + '>' + a);
        if (rj === undefined || rj === ri || used.has(rj)) continue;
        if (!canMerge(r, recs[rj], a, b)) continue;
        recs[ri] = mergeRecord(r, recs[rj], a, b);
        recs[rj].alive = false;
        used.add(ri); used.add(rj);
        touched.add(a); touched.add(b);
        merged++; changed = true;
        break;
      }
    }
  }
  return merged;
}

// Buang titik yang ikut tergabung dan sekarang berada di tengah garis lurus (tidak mengubah bentuk).
// Titik yang dipakai face lain tidak disentuh supaya topologi tetap utuh.
function removeStraightTouched(recs, verts, touched) {
  const usage = new Map();
  recs.forEach(r => { if (r.alive) r.v.forEach(v => usage.set(v, (usage.get(v) || 0) + 1)); });
  recs.forEach(r => {
    if (!r.alive) return;
    let found = true;
    while (found && r.v.length > 3) {
      found = false;
      const n = r.v.length;
      for (let i = 0; i < n; i++) {
        const v = r.v[i];
        if (!touched.has(v) || usage.get(v) !== 1) continue;
        const p = r.v[(i - 1 + n) % n], q = r.v[(i + 1) % n];
        if (!isStraight(verts[p], verts[v], verts[q])) continue;
        r.v.splice(i, 1);
        if (r.uv) r.uv.splice(i, 1);
        found = true;
        break;
      }
    }
  });
}

// Tulis record kembali ke mesh. Titik yang tidak dipakai lagi dibuang dan indeksnya dirapikan (seperti Bridge).
function commitRecords(mesh, recs) {
  const alive = recs.filter(r => r.alive && r.v.length >= 3 && new Set(r.v).size === r.v.length);
  const used = new Set();
  alive.forEach(r => r.v.forEach(v => used.add(v)));
  const remapIdx = new Map(), nv = [], keptOld = [];
  mesh.verts.forEach((p, i) => {
    if (used.has(i)) { remapIdx.set(i, nv.length); nv.push(p); keptOld.push(i); }
  });
  if (mesh.skinInf) mesh.skinInf = keptOld.map(i => mesh.skinInf[i]);
  mesh.verts = nv;
  mesh.faces = alive.map(r => r.v.map(v => remapIdx.get(v)));
  mesh.faceUV = alive.map(r => r.uv);
  if (mesh.faceMat) mesh.faceMat = alive.map(r => r.mat);
  if (mesh.faceOrigin) mesh.faceOrigin = alive.map(r => r.origin);
}

// Dissolve Edges: hapus edge yang dipilih, face di kedua sisinya digabung.
// pairs: [[a, b], ...] edge yang dipilih. Mengembalikan {ok, msg}.
function dissolveEdges(mesh, pairs) {
  const keys = new Set((pairs || []).map(([a, b]) => edgeKey(a, b)));
  if (!keys.size) return { ok: false, msg: 'Dissolve Edges: pilih edge dulu (mode Edge)' };
  const recs = makeRecords(mesh, null);
  const touched = new Set();
  const n = mergeRecords(recs, (r, s, a, b) => keys.has(edgeKey(a, b)), touched);
  if (!n) return { ok: false, msg: 'Dissolve Edges: tidak ada edge yang bisa dihapus' };
  removeStraightTouched(recs, mesh.verts, touched);
  commitRecords(mesh, recs);
  return { ok: true, msg: 'Dissolve Edges: ' + n + ' edge dihapus' };
}

// Limited Dissolve: gabungkan face yang dipilih dan bertetangga, selama sudut antar normalnya <= angle (derajat).
// faceIdx: indeks face yang dipilih. opts: { angle }. Mengembalikan {ok, msg}.
function limitedDissolve(mesh, faceIdx, opts) {
  const o = Object.assign({ angle: DEFAULT_ANGLE_DEG }, opts || {});
  const limit = Math.max(0, Number(o.angle) || 0) * Math.PI / 180;
  const selected = new Set(faceIdx || []);
  if (selected.size < 2) return { ok: false, msg: 'Limited Dissolve: pilih minimal dua face' };
  const recs = makeRecords(mesh, selected);
  const normals = new Map();
  const normalOfRec = (r) => {
    if (!normals.has(r)) normals.set(r, loopNormal(mesh.verts, r.v));
    return normals.get(r);
  };
  const touched = new Set();
  const n = mergeRecords(recs, (r, s) => {
    if (!r.sel || !s.sel) return false;
    return angleBetween(normalOfRec(r), normalOfRec(s)) <= limit + 1e-9;
  }, touched);
  if (!n) return { ok: false, msg: 'Limited Dissolve: tidak ada face yang bisa digabung' };
  removeStraightTouched(recs, mesh.verts, touched);
  commitRecords(mesh, recs);
  return { ok: true, msg: 'Limited Dissolve: ' + n + ' penggabungan' };
}

root.PolyDissolve = { dissolveEdges, limitedDissolve };
})(typeof window !== 'undefined' ? window : globalThis);

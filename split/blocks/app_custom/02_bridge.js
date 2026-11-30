// ===== Bridge Edge Loops (modul terpisah, tidak bergantung pada PolyLib) =====
// Diekspor sebagai window.PolyBridge = { bridgeLoops, findSelectedLoops }.
(function (root) {
'use strict';
// Bridge Edge Loops: sambungkan dua loop titik dengan face quad (seperti Bridge Edge Loops di Blender).
// A dan B: array indeks vertex berurutan. Jumlahnya harus sama. closed: loop tertutup (wrap).
function bridgeLoops(mesh, A, B, closed) {
  if (A.length < 2 || B.length !== A.length) return { ok: false, msg: 'Bridge: dua loop harus punya jumlah titik sama' };
  const n = A.length;
  const P = (v) => mesh.verts[v];
  const d2 = (a, b) => { const p = P(a), q = P(b); return (p[0]-q[0])**2 + (p[1]-q[1])**2 + (p[2]-q[2])**2; };
  // pilih pergeseran dan arah B yang memberi jarak total terkecil (menghindari bowtie)
  let best = null, bestCost = Infinity;
  for (const dir of [1, -1]) for (let s = 0; s < n; s++) {
    let cost = 0;
    for (let i = 0; i < n; i++) cost += d2(A[i], B[((s + dir * i) % n + n) % n]);
    if (cost < bestCost) { bestCost = cost; best = { s, dir }; }
  }
  const Bs = [];
  for (let i = 0; i < n; i++) Bs.push(B[((best.s + best.dir * i) % n + n) % n]);
  // pusat loop untuk menentukan orientasi quad (menghadap dari A ke B)
  const center = (L) => { const c = [0,0,0]; L.forEach(v => { const p = P(v); c[0]+=p[0]; c[1]+=p[1]; c[2]+=p[2]; }); return c.map(x => x / L.length); };
  const cA = center(A), cB = center(B);
  const dirAB = [cB[0]-cA[0], cB[1]-cA[1], cB[2]-cA[2]];
  const newFaces = [];
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a0 = A[i], a1 = A[(i + 1) % n], b0 = Bs[i], b1 = Bs[(i + 1) % n];
    let q = [a0, a1, b1, b0];
    const p0 = P(q[0]), p1 = P(q[1]), p2 = P(q[2]);
    const u = [p1[0]-p0[0], p1[1]-p0[1], p1[2]-p0[2]], w = [p2[0]-p0[0], p2[1]-p0[1], p2[2]-p0[2]];
    const nrm = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
    if (nrm[0]*dirAB[0] + nrm[1]*dirAB[1] + nrm[2]*dirAB[2] < 0) q = q.reverse();
    newFaces.push(q);
  }
  mesh.faces = mesh.faces.concat(newFaces);
  mesh.faceUV = mesh.faceUV.concat(newFaces.map(() => null));
  return { ok: true, msg: 'Bridge ' + m + ' quad' };
}
// Cari loop dari edge yang terpilih: tiap titik berderajat 2 (loop tertutup) atau ujung rantai (terbuka).
// Mengembalikan [{ verts: [...], closed: bool }].
function findSelectedLoops(mesh, selVerts) {
  const sel = new Set(selVerts);
  const adj = new Map();
  mesh.faces.forEach(f => f.forEach((v, i) => {
    const w = f[(i + 1) % f.length];
    if (!sel.has(v) || !sel.has(w)) return;
    if (!adj.has(v)) adj.set(v, new Set()); if (!adj.has(w)) adj.set(w, new Set());
    adj.get(v).add(w); adj.get(w).add(v);
  }));
  const seen = new Set(), loops = [];
  const starts = [...adj.keys()].filter(v => adj.get(v).size === 1).concat([...adj.keys()]);
  for (const s of starts) {
    if (seen.has(s)) continue;
    const chain = [s]; seen.add(s);
    let prev = -1, cur = s, closed = false;
    while (true) {
      const nb = [...adj.get(cur)].filter(x => x !== prev);
      if (!nb.length) break;
      const nx = nb[0];
      if (nx === s) { closed = true; break; }
      if (seen.has(nx)) break;
      chain.push(nx); seen.add(nx); prev = cur; cur = nx;
    }
    if (chain.length >= 2) loops.push({ verts: chain, closed });
  }
  return loops;
}
root.PolyBridge = { bridgeLoops: bridgeLoops, findSelectedLoops: findSelectedLoops };
})(typeof window !== 'undefined' ? window : globalThis);

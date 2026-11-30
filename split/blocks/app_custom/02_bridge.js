// ===== Bridge Edge Loops (meniru perilaku Blender) =====
// Diekspor sebagai window.PolyBridge = { bridgeLoops, findSelectedLoops }.
(function (root) {
'use strict';

// Merge (seperti Blender): loop digabung jadi satu, tanpa face baru.
// path: pasangan [a, b] dari loop A dan loop B. factor 0 -> posisi di A, 1 -> posisi di B.
// Vertex A dan B yang berpasangan diganti satu vertex baru, lalu face dipetakan ulang.
// Face yang jadi tidak valid (titik berulang atau kurang dari 3 titik) dibuang.
function mergePairs(mesh, path, factor) {
  const f = Math.min(1, Math.max(0, Number(factor)));
  const remap = new Map();
  path.forEach(([a, b]) => {
    if (a === b) return;
    const pa = mesh.verts[a], pb = mesh.verts[b];
    const x = pa[0] + (pb[0] - pa[0]) * f, y = pa[1] + (pb[1] - pa[1]) * f, z = pa[2] + (pb[2] - pa[2]) * f;
    const nv = mesh.addVertex ? mesh.addVertex(x, y, z, [[a, 1 - f], [b, f]]) : (mesh.verts.push([x, y, z]) - 1);
    remap.set(a, nv); remap.set(b, nv);
  });
  if (!remap.size) return { ok: false, msg: 'Merge: tidak ada pasangan titik' };
  const keep = [], newFaces = [];
  mesh.faces.forEach((face, fi) => {
    let g = face.map(v => (remap.has(v) ? remap.get(v) : v));
    g = g.filter((v, i, arr) => arr[(i - 1 + arr.length) % arr.length] !== v);
    if (g.length >= 3 && new Set(g).size === g.length) { keep.push(fi); newFaces.push(g); }
  });
  const newUV = keep.map(fi => (mesh.faceUV ? mesh.faceUV[fi] : null));
  if (mesh.faceMat) mesh.faceMat = keep.map(fi => mesh.faceMat[fi]);
  if (mesh.faceOrigin) mesh.faceOrigin = keep.map(fi => mesh.faceOrigin[fi]);
  mesh.faces = newFaces;
  mesh.faceUV = newUV;
  // Buang vertex yang tidak lagi dipakai (termasuk A dan B yang sudah diganti), rapikan indeks dan bobot tulang
  const used = new Set();
  mesh.faces.forEach(g => g.forEach(v => used.add(v)));
  const remapIdx = new Map(), nvList = [], keptOld = [];
  mesh.verts.forEach((p, i) => { if (used.has(i)) { remapIdx.set(i, nvList.length); nvList.push(p); keptOld.push(i); } });
  if (mesh.skinInf) mesh.skinInf = keptOld.map(i => mesh.skinInf[i]);
  mesh.verts = nvList;
  mesh.faces = mesh.faces.map(g => g.map(v => remapIdx.get(v)));
  return { ok: true, msg: 'Merge: ' + remap.size + ' titik digabung' };
}

// Bridge Edge Loops: sambungkan dua loop titik dengan face quad (atau segitiga kalau jumlah titik berbeda).
// A dan B: array indeks vertex berurutan. closed: kedua loop tertutup (wrap).
// opts: { cuts, interp: 'linear' | 'smooth', reverse, twist, merge, mergeFactor }
function bridgeLoops(mesh, A, B, closed, opts) {
  const o = Object.assign({ cuts: 0, interp: 'linear', reverse: false, twist: 0, merge: false, mergeFactor: 0.5 }, opts || {});
  if (A.length < 2 || B.length < 2) return { ok: false, msg: 'Bridge: loop harus punya minimal 2 titik' };
  const P = (v) => mesh.verts[v];
  const d2 = (a, b) => { const p = P(a), q = P(b); return (p[0]-q[0])**2 + (p[1]-q[1])**2 + (p[2]-q[2])**2; };
  const mod = (x, n) => ((x % n) + n) % n;

  // Reverse membalik urutan loop B. Twist memutar titik awal B.
  const nA = A.length;
  // Reverse untuk jumlah titik berbeda: balik urutan B. Untuk jumlah sama dipakai arah pasangan yang berlawanan (di bawah).
  const Bl = (o.reverse && nA !== B.length) ? B.slice().reverse() : B.slice();
  const nB = Bl.length;

  // Zipper: untuk jumlah titik berbeda, maju di salah satu loop dengan sambungan terpendek.
  const zipper = (sa, sb) => {
    const stepsA = closed ? nA : nA - 1, stepsB = closed ? nB : nB - 1;
    let ia = 0, ib = 0, cost = 0;
    const pts = [[A[sa], Bl[sb]]];
    while (ia < stepsA || ib < stepsB) {
      const ca = A[mod(sa + ia, nA)], cb = Bl[mod(sb + ib, nB)];
      const costA = ia < stepsA ? d2(A[mod(sa + ia + 1, nA)], cb) : Infinity;
      const costB = ib < stepsB ? d2(ca, Bl[mod(sb + ib + 1, nB)]) : Infinity;
      if (costA <= costB) { ia++; cost += costA; } else { ib++; cost += costB; }
      pts.push([A[mod(sa + ia, nA)], Bl[mod(sb + ib, nB)]]);
    }
    if (closed) pts.pop(); // titik terakhir sama dengan titik pertama
    return { pts, cost };
  };

  let path;
  if (nA === nB) {
    // Jumlah sama: pasangkan per indeks dengan pergeseran dan arah terbaik (hasilnya quad)
    const n = nA;
    const bestOf = { 1: null, '-1': null };
    for (const dir of [1, -1]) for (let s = 0; s < n; s++) {
      let cost = 0;
      for (let i = 0; i < n; i++) cost += d2(A[i], Bl[mod(s + dir * i, n)]);
      if (!bestOf[dir] || cost < bestOf[dir].cost) bestOf[dir] = { s, dir, cost };
    }
    const bestAny = bestOf[1].cost <= bestOf[-1].cost ? bestOf[1] : bestOf[-1];
    const best = o.reverse ? (bestAny.dir === 1 ? bestOf[-1] : bestOf[1]) : bestAny;
    const s0 = mod(best.s + o.twist, n);
    path = [];
    for (let i = 0; i < n; i++) path.push([A[i], Bl[mod(s0 + best.dir * i, n)]]);
    if (!closed) path = path.slice(0, n); // loop terbuka: n titik, n-1 segmen
  } else {
    // Jumlah berbeda: cari titik awal terbaik, lalu geser B sesuai twist
    let best = null;
    const startsA = closed ? nA : 1, startsB = closed ? nB : 1;
    for (let sa = 0; sa < startsA; sa++) for (let sb = 0; sb < startsB; sb++) {
      const z = zipper(sa, sb);
      if (!best || z.cost < best.cost) best = { cost: z.cost, sa, sb };
    }
    path = zipper(best.sa, mod(best.sb + o.twist, nB)).pts;
  }

  // Merge: loop digabung, tidak ada face baru yang dibuat
  if (o.merge) return mergePairs(mesh, path, o.mergeFactor);

  // Jumlah segmen antar loop = cuts + 1. Titik antara dihitung dengan interpolasi.
  const K = Math.max(0, Math.floor(o.cuts) || 0) + 1; // cuts 0 = satu segmen (langsung dari loop A ke B)
  const tOf = (c) => { const t = c / K; return o.interp === 'smooth' ? t * t * (3 - 2 * t) : t; };
  const addVert = (x, y, z, parents) => (mesh.addVertex ? mesh.addVertex(x, y, z, parents) : (mesh.verts.push([x, y, z]) - 1));
  const L = path.length;
  const grid = path.map(([a, b]) => {
    const row = [a];
    const pa = P(a), pb = P(b);
    for (let c = 1; c < K; c++) {
      const t = tOf(c);
      row.push(addVert(pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t, [[a, 1 - t], [b, t]]));
    }
    row.push(b);
    return row;
  });

  // Face: tiap segmen path dipotong per lapisan. Titik berulang (ujung kipas) menjadi segitiga.
  const newFaces = [];
  const steps = closed ? L : L - 1;
  for (let p = 0; p < steps; p++) {
    const q = (p + 1) % L;
    for (let c = 0; c < K; c++) {
      const raw = [grid[p][c], grid[q][c], grid[q][c + 1], grid[p][c + 1]];
      const f = raw.filter((v, i) => v !== raw[(i + raw.length - 1) % raw.length]);
      if (f.length >= 3) newFaces.push(f);
    }
  }

  // Orientasi: normal menghadap dari loop A ke loop B
  const center = (L2) => { const c = [0, 0, 0]; L2.forEach(v => { const p = P(v); c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }); return c.map(x => x / L2.length); };
  const cA = center(A), cB = center(Bl);
  const dirAB = [cB[0] - cA[0], cB[1] - cA[1], cB[2] - cA[2]];
  newFaces.forEach((f) => {
    const p0 = P(f[0]), p1 = P(f[1]), p2 = P(f[2]);
    const u = [p1[0]-p0[0], p1[1]-p0[1], p1[2]-p0[2]], w = [p2[0]-p0[0], p2[1]-p0[1], p2[2]-p0[2]];
    const nrm = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
    if (nrm[0]*dirAB[0] + nrm[1]*dirAB[1] + nrm[2]*dirAB[2] < 0) f.reverse();
  });
  newFaces.forEach((f) => {
    if (mesh.addFace) mesh.addFace(f, null);
    else { mesh.faces.push(f); mesh.faceUV.push(null); }
  });
  const tris = newFaces.filter(f => f.length === 3).length;
  return { ok: true, msg: 'Bridge ' + newFaces.length + ' face' + (tris ? ' (' + tris + ' segitiga)' : '') };
}

// Cari loop dari edge yang terpilih: tiap titik berderajat 2 (loop tertutup) atau ujung rantai (terbuka).
// Mengembalikan [{ verts: [...], closed: bool }].
function findSelectedLoops(mesh, selVerts, edges) {
  const adj = new Map();
  const link = (v, w) => { if (!adj.has(v)) adj.set(v, new Set()); if (!adj.has(w)) adj.set(w, new Set()); adj.get(v).add(w); adj.get(w).add(v); };
  if (Array.isArray(edges) && edges.length) {
    // Pakai hanya edge yang benar-benar terpilih (seperti Blender)
    const seenE = new Set();
    edges.forEach(([v, w]) => { const k = v < w ? v + ',' + w : w + ',' + v; if (seenE.has(k)) return; seenE.add(k); link(v, w); });
  } else {
    // Cadangan (seleksi tanpa data edge): pakai vertex terpilih
    const sel = new Set(selVerts);
    mesh.faces.forEach(f => f.forEach((v, i) => {
      const w = f[(i + 1) % f.length];
      if (!sel.has(v) || !sel.has(w)) return;
      link(v, w);
    }));
  }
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

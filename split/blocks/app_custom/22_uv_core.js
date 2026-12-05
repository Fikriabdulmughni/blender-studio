// SPDX-License-Identifier: GPL-2.0-or-later
// Unwrap UV mode "Core" (opsional, dipilih lewat menu UV > Unwrap (Core)).
// Port Node dari uv_parametrizer.cc Blender 3.4.1 (topologi sisi, salinan vertex, batas, pin simetri, LSCM).
// Mode default (Unwrap lama di 20_uv_unwrap.js) tidak diubah.
// Port Blender 3.4.1 uv_parametrizer (subset segitiga): pasangan sisi, flip muka,
// salinan vertex per kipas (wheel), batas chart, pin simetri, LSCM.
(function (root) {
'use strict';

function pk3(p) { return Math.round(p[0]*1e5)+','+Math.round(p[1]*1e5)+','+Math.round(p[2]*1e5); }
function dist(a, b) { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt(x * x + y * y + z * z); }

function angles3(a, b, c) {
  // sudut di a, b, c (radian)
  function ang(p, q, r) {
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2];
    const vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const d = ux * vx + uy * vy + uz * vz;
    const lu = Math.hypot(ux, uy, uz), lv = Math.hypot(vx, vy, vz);
    const c2 = lu * lv > 0 ? d / (lu * lv) : 1;
    return Math.acos(Math.max(-1, Math.min(1, c2)));
  }
  return [ang(a, b, c), ang(b, c, a), ang(c, a, b)];
}

// Urutan list head-first muka seperti phash Blender 3.4.1 (phash_insert + rehash).
// Key muka = indeks muka. Dipakai agar urutan connect dan split sama dengan Blender.
function phashFaceOrder(n) {
  const SIZES = [1,3,5,11,17,37,67,131,257,521,1031,2053,4099,8209,16411,32771,65537,131101,262147,524309,1048583,2097169,4194319,8388617,16777259,33554467,67108879,134217757,268435459];
  const st = { cid: 0, cursize: 1, buckets: new Map(), size: 0, head: null, nxt: new Map() };
  while (SIZES[st.cid] < 1) st.cid++;
  st.cursize = SIZES[st.cid];
  function ins(k) {
    const b = k % st.cursize;
    if (!st.buckets.has(b)) {
      st.buckets.set(b, k);
      st.nxt.set(k, st.head);
      st.head = k;
    } else {
      const look = st.buckets.get(b);
      st.nxt.set(k, st.nxt.get(look) ?? null);
      st.nxt.set(look, k);
    }
    st.size++;
    if (st.size > st.cursize * 3) {
      const first = st.head;
      st.cid++; st.cursize = SIZES[st.cid];
      st.buckets = new Map(); st.size = 0; st.head = null;
      for (let link = first; link !== null; ) {
        const nx = st.nxt.get(link);
        ins(link);
        link = nx;
      }
    }
  }
  for (let k = 0; k < n; k++) ins(k);
  const out = [];
  for (let c = st.head; c !== null; c = st.nxt.get(c)) out.push(c);
  return out;
}

function unwrapTriangles(pos, faces, seamKeys) {
  const F = faces.length;
  let nid = pos.length;
  const pv = pos.map((co, i) => ({ id: i, co, key: i, edge: null, split: false, uv: [0, 0] }));
  const pairIndex = new Map();
  const faceObjs = new Array(F);

  // ---- bangun sisi (half-edge) seperti p_face_add ----
  for (let fi = 0; fi < F; fi++) {
    const v = faces[fi];
    const es = [0, 1, 2].map(k => ({ face: null, vert: pv[v[k]], corner: k, next: null, pair: null, seam: false, vsplit: false, done: false }));
    es[0].next = es[1]; es[1].next = es[2]; es[2].next = es[0];
    const f = { index: fi, edge: es[0], connected: false, chart: -1 };
    for (let k = 0; k < 3; k++) {
      const e = es[k];
      e.face = f;
      const a = v[k], b = v[(k + 1) % 3];
      const hk = a < b ? a + '|' + b : b + '|' + a;
      e.seam = seamKeys.has(hk);
      if (!pairIndex.has(hk)) pairIndex.set(hk, []);
      pairIndex.get(hk).push(e);
    }
    faceObjs[fi] = f;
  }

  // ---- p_face_flip: balik urutan sisi muka di tempat ----
  function flipFace(f) {
    const e1 = f.edge, e2 = e1.next, e3 = e2.next;
    const v1 = e1.vert, v2 = e2.vert, v3 = e3.vert;
    const c1 = e1.corner, c2 = e2.corner, c3 = e3.corner;
    e1.vert = v2; e1.next = e3; e1.corner = c2;
    e2.vert = v3; e2.next = e1; e2.corner = c3;
    e3.vert = v1; e3.next = e2; e3.corner = c1;
  }

  // ---- p_edge_has_pair ----
  function hasPair(e) {
    const key1 = e.vert.key, key2 = e.next.vert.key;
    if (e.seam) return null;
    const hk = key1 < key2 ? key1 + '|' + key2 : key2 + '|' + key1;
    let r = null;
    for (const pe of (pairIndex.get(hk) || [])) {
      if (pe === e) continue;
      const v1 = pe.vert.key, v2 = pe.next.vert.key;
      if ((v1 === key1 && v2 === key2) || (v1 === key2 && v2 === key1)) {
        if (pe.seam || r) return null;
        r = pe;
      }
    }
    if (r && e.vert === r.vert) {
      if (r.next.pair || r.next.next.pair) return null;
    }
    return r;
  }

  // ---- p_connect_pairs (DFS, LIFO) ----
  const stack = [];
  function connectPair(e) {
    if (!e.pair) {
      const pr = hasPair(e);
      if (pr) {
        if (e.vert === pr.vert) flipFace(pr.face);
        e.pair = pr; pr.pair = e;
        if (!pr.face.connected) stack.push(pr);
      }
    }
    return !!e.pair;
  }
  let nch = 0;
  const order = phashFaceOrder(F);   // urutan list muka Blender (head-first)
  for (const fi of order) {
    const first = faceObjs[fi];
    if (first.connected) continue;
    stack.push(first.edge);
    while (stack.length) {
      const e = stack.pop();
      const e1 = e.next, e2 = e1.next;
      e.face.connected = true;
      e.face.chart = nch;
      if (!connectPair(e)) e.vert.edge = e;
      if (!connectPair(e1)) e1.vert.edge = e1;
      if (!connectPair(e2)) e2.vert.edge = e2;
    }
    nch++;
  }

  // ---- wheel & batas ----
  const wheelNext = (e) => e.next.next.pair;
  const wheelPrev = (e) => (e.pair ? e.pair.next : null);
  const nextB = (e) => e.next.vert.edge;
  const prevB = (e) => {
    let we = e, last = e, g = 0;
    do { last = we; we = wheelNext(we); } while (we && we !== e && g++ < 1e6);
    return last.next.next;
  };
  const elen = (e) => dist(e.vert.co, e.next.vert.co);

  // ---- p_split_vert ----
  function splitVert(ch, e) {
    const v = e.vert;
    let copy = true;
    if (e.vsplit) return;
    let lastwe = e, g = 0;
    for (let we = wheelPrev(e); we && we !== e && g++ < 1e6; we = wheelPrev(we)) lastwe = we;
    for (let we = lastwe, h = 0; we && h++ < 1e6; we = wheelNext(we)) {
      if (we.vsplit) break;
      we.vsplit = true;
      if (we === v.edge) { copy = false; ch.verts.push(v); }
    }
    if (copy) {
      v.split = true;
      const nv = { id: nid++, co: v.co, key: v.key, edge: null, split: true, uv: [0, 0] };
      ch.verts.push(nv);
      nv.edge = lastwe;
      let we = lastwe, h = 0;
      do { we.vert = nv; we = wheelNext(we); } while (we && we !== lastwe && h++ < 1e6);
    }
  }

  // ---- p_split_charts: walk dari kepala (indeks terbesar) ----
  const charts = [];
  for (let c = 0; c < nch; c++) charts.push({ verts: [], faces: [], edges: [] });
  for (const fi of order) {
    const f = faceObjs[fi], ch = charts[f.chart];
    const e1 = f.edge, e2 = e1.next, e3 = e2.next;
    ch.faces.push(f);
    ch.edges.push(e1, e2, e3);
    splitVert(ch, e1); splitVert(ch, e2); splitVert(ch, e3);
  }

  if (root.__forceSplit) { for (const v of pv) if (root.__forceSplit.has(pk3(v.co))) v.split = true; }
  // ---- per chart: batas, pin, LSCM ----
  const out = new Array(F);
  for (let fi = 0; fi < F; fi++) out[fi] = [null, null, null];

  for (const ch of charts) {
    const verts = ch.verts.slice().reverse();          // urutan list kepala-dulu
    const edgesHead = ch.edges.slice().reverse();       // chart->edges kepala-dulu
    let facesHead = ch.faces.slice().reverse();         // chart->faces kepala-dulu

    // p_chart_boundaries
    let outer = null, maxlen = -1, nb = 0;
    for (const e of edgesHead) {
      if (e.pair || e.done) continue;
      nb++;
      let len = 0, be = e, g = 0;
      do { be.done = true; len += elen(be); be = nextB(be); } while (be !== e && be && g++ < 1e6);
      if (len > maxlen) { maxlen = len; outer = e; }
    }
    for (const e of edgesHead) e.done = false;

    if (nb > 1 && outer) { fillBoundaries(ch, outer); facesHead = ch.faces.slice().reverse(); }
    if (root.__outerPick && outer) { const arr=[]; let bq=outer, gq=0; do { arr.push(bq); bq=nextB(bq); } while (bq!==outer && bq && gq++<1e5); const alt=root.__outerPick(ch.faces.length, arr.length); if (alt!=null && arr[alt]) outer=arr[alt]; }
    // p_chart_pin_positions
    function pinPositions(p1, p2) {
      if (!p1 || !p2 || p1 === p2) {
        const f = facesHead[0];
        p1 = f.edge.vert; p2 = f.edge.next.vert;
        p1.uv = [0, 0.5]; p2.uv = [1, 0.5];
        return [p1, p2];
      }
      const sub = [Math.abs(p1.co[0] - p2.co[0]), Math.abs(p1.co[1] - p2.co[1]), Math.abs(p1.co[2] - p2.co[2])];
      let dirx, diry;
      if (sub[0] > sub[1] && sub[0] > sub[2]) { dirx = 0; diry = sub[1] > sub[2] ? 1 : 2; }
      else if (sub[1] > sub[0] && sub[1] > sub[2]) { dirx = 1; diry = sub[0] > sub[2] ? 0 : 2; }
      else { dirx = 2; diry = sub[0] > sub[1] ? 0 : 1; }
      let diru, dirv;
      if (dirx === 2) { diru = 1; dirv = 0; } else { diru = 0; dirv = 1; }
      p1.uv[diru] = p1.co[dirx]; p1.uv[dirv] = p1.co[diry];
      p2.uv[diru] = p2.co[dirx]; p2.uv[dirv] = p2.co[diry];
      return [p1, p2];
    }

    // p_chart_symmetry_pins
    function symmetryPins() {
      let be = outer, lastbe = prevB(outer);
      let cure = null, firste1 = null, firste2 = null, maxe1 = null, maxe2 = null;
      let maxlen2 = 0, curlen = 0, totlen = 0, firstlen = 0, g = 0;
      do {
        totlen += elen(be);
        const nextbe = nextB(be);
        if (be.vert.split || (lastbe.vert.split && nextbe.vert.split)) {
          if (!cure) { if (be === outer) firste1 = be; cure = be; }
          else curlen += elen(lastbe);
        } else if (cure) {
          if (curlen > maxlen2) { maxlen2 = curlen; maxe1 = cure; maxe2 = lastbe; }
          if (firste1 === cure) { firstlen = curlen; firste2 = lastbe; }
          curlen = 0; cure = null;
        }
        lastbe = be; be = nextbe;
      } while (be !== outer && be && g++ < 1e6);
      if (cure && cure !== outer) {
        firstlen += curlen + elen(be);
        if (firstlen > maxlen2) { maxlen2 = firstlen; maxe1 = cure; maxe2 = firste2; }
      }
      if (!maxe1 || !maxe2 || maxlen2 < 0.5 * totlen) return null;

      let be1 = maxe1, be2 = maxe2, len1 = 0, len2 = 0; g = 0;
      do {
        if (len1 < len2) { len1 += elen(be1); be1 = nextB(be1); }
        else { be2 = prevB(be2); len2 += elen(be2); }
      } while (be1 !== be2 && g++ < 1e6);
      const pin1 = be1.vert;

      be1 = maxe1; be2 = maxe2; len1 = 0; len2 = 0; g = 0;
      do {
        if (len1 < len2) { be1 = prevB(be1); len1 += elen(be1); }
        else { len2 += elen(be2); be2 = nextB(be2); }
      } while (be1 !== be2 && g++ < 1e6);
      const pin2 = be1.vert;

      const [q1, q2] = pinPositions(pin1, pin2);
      if (q1.co[0] === q2.co[0] && q1.co[1] === q2.co[1] && q1.co[2] === q2.co[2]) return null;
      const res = [q1, q2]; res.sym = true; return res;
    }

    let pins = null;
    if (outer) { pins = symmetryPins(); }
    if (!pins) {
      // p_chart_extrema_verts (urutan list kepala-dulu, perbandingan ketat)
      const minv = [1e20, 1e20, 1e20], maxv = [-1e20, -1e20, -1e20];
      const minvert = [null, null, null], maxvert = [null, null, null];
      for (const v of verts) {
        for (let i = 0; i < 3; i++) {
          if (v.co[i] < minv[i]) { minv[i] = v.co[i]; minvert[i] = v; }
          if (v.co[i] > maxv[i]) { maxv[i] = v.co[i]; maxvert[i] = v; }
        }
      }
      let dir = 0, dirlen = -1;
      for (let i = 0; i < 3; i++) if (maxv[i] - minv[i] > dirlen) { dir = i; dirlen = maxv[i] - minv[i]; }
      pins = pinPositions(minvert[dir], maxvert[dir]);
    }
    if (root.__pinOverride) { const o = root.__pinOverride(verts, ch.faces); if (o) pins = pinPositions(o[0], o[1]); }
    const [pin1, pin2] = pins;
    if (root.__dbg && outer) { const loop=[]; let be=outer, g=0; do { loop.push({p:be.vert.co.map(x=>+x.toFixed(4)), split:!!be.vert.split, id:be.vert.id}); be=nextB(be); } while (be!==outer && be && g++<1e5); root.__loopDbg = (root.__loopDbg||[]); root.__loopDbg.push({nf:ch.faces.length, loop}); }
    if (root.__dbg) root.__dbg.push({ nf: ch.faces.length, nv: verts.length, outerLen: maxlen, usedSym: !!(pins && pins.sym), pin1: pin1.co, pin2: pin2.co, pin1id: pin1.id, pin2id: pin2.id, split: verts.filter(v=>v.split).length });

    // triangel chart (kepala-dulu tidak dipakai di sini; urutan muka menaik)
    const tris = [];
    for (const f of ch.faces.slice().reverse()) {
      tris.push([f.edge.vert, f.edge.next.vert, f.edge.next.next.vert]);
    }

    lscmSolve(verts, tris, pin1, pin2);
  }

  function angleAt(q, p, r) { // sudut di titik q antara p dan r
    const ux = p[0] - q[0], uy = p[1] - q[1], uz = p[2] - q[2];
    const vx = r[0] - q[0], vy = r[1] - q[1], vz = r[2] - q[2];
    const lu = Math.hypot(ux, uy, uz), lv = Math.hypot(vx, vy, vz);
    const c2 = lu * lv > 0 ? (ux * vx + uy * vy + uz * vz) / (lu * lv) : 1;
    return Math.acos(Math.max(-1, Math.min(1, c2)));
  }
  function edgeBoundaryAngle(e) { // p_edge_boundary_angle
    const v = e.vert;
    let angle = Math.PI, we = v.edge, g = 0;
    do {
      const v1 = we.next.vert, v2 = we.next.next.vert;
      angle -= angleAt(v.co, v1.co, v2.co);
      we = we.next.next.pair;
    } while (we && we !== v.edge && g++ < 1e6);
    return angle;
  }
  function newFillFace(ch, v1, v2, v3) { // p_face_add_fill
    const mk = () => ({ face: null, vert: null, next: null, pair: null, seam: false, vsplit: false, done: false, corner: -1 });
    const es = [mk(), mk(), mk()];
    es[0].next = es[1]; es[1].next = es[2]; es[2].next = es[0];
    const f = { index: -1, edge: es[0], connected: true, chart: -1, filled: true };
    es.forEach(e => { e.face = f; });
    es[0].vert = v1; es[1].vert = v2; es[2].vert = v3;
    ch.faces.push(f); ch.edges.push(es[0], es[1], es[2]);
    return f;
  }
  function fillBoundary(ch, be, nedges) { // p_chart_fill_boundary
    const heap = new Map(); // edge -> sudut
    let e = be, g = 0;
    do { heap.set(e, edgeBoundaryAngle(e)); e = nextB(e); } while (e !== be && e && g++ < 1e6);
    if (nedges === 2) { // isolated seam
      const ee = nextB(be);
      ee.pair = be; be.pair = ee;
      heap.delete(ee); heap.delete(be);
      return;
    }
    while (nedges > 2) {
      let emin = null, best = Infinity;
      for (const [k, a] of heap) if (a < best) { best = a; emin = k; }
      heap.delete(emin);
      const e0 = emin, e1 = prevB(e0), e2 = nextB(e0);
      heap.delete(e1); heap.delete(e2);
      const f = newFillFace(ch, e0.vert, e1.vert, e2.vert);
      const ne = f.edge.next.next, ne1 = f.edge, ne2 = f.edge.next;
      e0.pair = ne; ne.pair = e0;
      e1.pair = ne1; ne1.pair = e1;
      if (nedges === 3) { e2.pair = ne2; ne2.pair = e2; }
      else {
        ne2.vert.edge = ne2;
        heap.set(ne2, edgeBoundaryAngle(ne2));
        heap.set(e2, edgeBoundaryAngle(e2));
      }
      nedges--;
    }
  }
  function fillBoundaries(ch, outer) { // p_chart_fill_boundaries
    const done = new Set();
    const list = ch.edges.slice().reverse();
    for (const e0 of list) {
      if (e0.pair || done.has(e0)) continue;
      let nedges = 0, be = e0, g = 0;
      do { done.add(be); be = nextB(be); nedges++; } while (be !== e0 && be && g++ < 1e6);
      if (e0 !== outer) fillBoundary(ch, e0, nedges);
    }
  }

  function fillHoles(tris) {
    const dirSet = new Set();
    tris.forEach(t => { dirSet.add(t[0].id + '>' + t[1].id); dirSet.add(t[1].id + '>' + t[2].id); dirSet.add(t[2].id + '>' + t[0].id); });
    const nxt = new Map();
    for (const t of tris) for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3];
      if (!dirSet.has(b.id + '>' + a.id) && !nxt.has(a)) nxt.set(a, b);
    }
    const sudah = new Set(), loops = [];
    for (const a of nxt.keys()) {
      if (sudah.has(a)) continue;
      const loop = []; let cur = a, g = 0;
      while (!sudah.has(cur) && nxt.has(cur) && g++ < 1e6) {
        sudah.add(cur); loop.push(cur); cur = nxt.get(cur);
        if (cur === a) break;
      }
      if (loop.length >= 3) loops.push(loop);
    }
    if (loops.length <= 1) return;
    const plen = (l) => { let t = 0; for (let i = 0; i < l.length; i++) t += dist(l[i].co, l[(i + 1) % l.length].co); return t; };
    let outerI = 0, best = -1;
    loops.forEach((l, i) => { const t = plen(l); if (t > best) { best = t; outerI = i; } });
    const wheel = new Map();
    const ang = (v, a, b) => {
      const p = v.co, q = a.co, r = b.co;
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const den = Math.hypot(...u) * Math.hypot(...w) || 1e-300;
      return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / den)));
    };
    for (const t of tris) for (let k = 0; k < 3; k++) {
      const v = t[k]; wheel.set(v, (wheel.get(v) || 0) + ang(v, t[(k + 1) % 3], t[(k + 2) % 3]));
    }
    loops.forEach((l, li) => {
      if (li === outerI) return;
      const L = l.slice();
      while (L.length > 2) {
        const n = L.length; let bi = 0, bk = Infinity;
        for (let j = 0; j < n; j++) { const kk = Math.PI - (wheel.get(L[j]) || 0); if (kk < bk) { bk = kk; bi = j; } }
        const A = L[bi], B = L[(bi + 1) % n], P = L[(bi - 1 + n) % n];
        const tri = [A, P, B];
        tris.push(tri);
        for (let k2 = 0; k2 < 3; k2++) wheel.set(tri[k2], (wheel.get(tri[k2]) || 0) + ang(tri[k2], tri[(k2 + 1) % 3], tri[(k2 + 2) % 3]));
        L.splice(bi, 1);
      }
    });
  }

  function lscmSolve(verts, tris, pin1, pin2) {
    const n = verts.length, idx = new Map();
    verts.forEach((v, i) => idx.set(v, i));
    const rows = [];
    const pinnedSet = new Set([pin1, pin2]);
    let areaUp = 0, areaDown = 0;
    for (const t of tris) {
      if (!t.every(v => pinnedSet.has(v))) continue;
      const a = 0.5 * ((t[1].uv[0] - t[0].uv[0]) * (t[2].uv[1] - t[0].uv[1]) - (t[2].uv[0] - t[0].uv[0]) * (t[1].uv[1] - t[0].uv[1]));
      if (a > 0) areaUp += a; else areaDown -= a;
    }
    const flipFaces = areaDown > areaUp;
    for (const t0 of tris) {
      const t = flipFaces ? [t0[0], t0[2], t0[1]] : t0;
      let ids = [t[0], t[1], t[2]];
      let ang = angles3(ids[0].co, ids[1].co, ids[2].co);
      let a1 = ang[0], a2 = ang[1], a3 = ang[2];
      let s1 = Math.sin(a1), s2 = Math.sin(a2), s3 = Math.sin(a3);
      const smax = Math.max(s1, s2, s3);
      const geser = () => {
        const t1 = ids[2]; ids[2] = ids[1]; ids[1] = ids[0]; ids[0] = t1;
        const ta = a3; a3 = a2; a2 = a1; a1 = ta;
        const tb = s3; s3 = s2; s2 = s1; s1 = tb;
      };
      if (s3 !== smax) { geser(); if (s2 === smax) geser(); }
      const rasio = (s3 === 0) ? 1 : s2 / s3;
      const kos = Math.cos(a1) * rasio, sin = s1 * rasio;
      const v1 = idx.get(ids[0]), v2 = idx.get(ids[1]), v3 = idx.get(ids[2]);
      rows.push([[2 * v1, kos - 1], [2 * v1 + 1, -sin], [2 * v2, -kos], [2 * v2 + 1, sin], [2 * v3, 1]]);
      rows.push([[2 * v1, sin], [2 * v1 + 1, kos - 1], [2 * v2, -sin], [2 * v2 + 1, -kos], [2 * v3 + 1, 1]]);
    }
    const nilai = new Map(), posFree = new Map(), free = [];
    verts.forEach((v, i) => {
      if (v === pin1 || v === pin2) { nilai.set(2 * i, v.uv[0]); nilai.set(2 * i + 1, v.uv[1]); }
      else { posFree.set(2 * i, free.length); free.push(2 * i); posFree.set(2 * i + 1, free.length); free.push(2 * i + 1); }
    });
    const m = free.length;
    const bRows = rows.map(r => { let s = 0; r.forEach(tm => { if (nilai.has(tm[0])) s -= tm[1] * nilai.get(tm[0]); }); return s; });
    const rhs = new Float64Array(m);
    rows.forEach((r, ri) => r.forEach(tm => { if (posFree.has(tm[0])) rhs[posFree.get(tm[0])] += tm[1] * bRows[ri]; }));
    const t = new Float64Array(rows.length);
    function kaliAtA(x, o) {
      rows.forEach((r, ri) => { let s = 0; r.forEach(tm => { if (posFree.has(tm[0])) s += tm[1] * x[posFree.get(tm[0])]; }); t[ri] = s; });
      o.fill(0);
      rows.forEach((r, ri) => r.forEach(tm => { if (posFree.has(tm[0])) o[posFree.get(tm[0])] += tm[1] * t[ri]; }));
    }
    const x = new Float64Array(m), rv = new Float64Array(m), p = new Float64Array(m), ap = new Float64Array(m);
    let rr = 0;
    for (let i = 0; i < m; i++) { rv[i] = rhs[i]; p[i] = rhs[i]; rr += rv[i] * rv[i]; }
    const norm0 = Math.sqrt(rr) || 1;
    for (let it = 0; it < 4000 && Math.sqrt(rr) > 1e-10 * norm0; it++) {
      kaliAtA(p, ap);
      let pap = 0; for (let i = 0; i < m; i++) pap += p[i] * ap[i];
      if (pap === 0) break;
      const alpha = rr / pap; let rrBaru = 0;
      for (let i = 0; i < m; i++) { x[i] += alpha * p[i]; rv[i] -= alpha * ap[i]; rrBaru += rv[i] * rv[i]; }
      const beta = rrBaru / rr;
      for (let i = 0; i < m; i++) p[i] = rv[i] + beta * p[i];
      rr = rrBaru;
    }
    verts.forEach((v, i) => {
      if (v === pin1 || v === pin2) return;
      v.uv = [x[posFree.get(2 * i)], x[posFree.get(2 * i + 1)]];
    });
  }

  // hasil: uv per sudut muka (sudut asal, bukan urutan setelah flip)
  for (const f of faceObjs) {
    const es = [f.edge, f.edge.next, f.edge.next.next];
    for (const s of es) out[f.index][s.corner] = s.vert.uv.slice();
  }
  return out;
}

root.unwrapTriangles = unwrapTriangles;
if (typeof module !== 'undefined' && module.exports) module.exports = { unwrapTriangles };
})(typeof window !== 'undefined' ? window : globalThis);

// ---- penghubung ke model aplikasi (poly, seams, uvHelp) ----
function uvCoreUnwrap(h, poly) {
  if (typeof window.unwrapTriangles !== 'function') return false;
  // las vertex duplikat (pembulatan 1e-5), seperti remove doubles di oracle Blender
  var keyOf = {}, wpos = [];
  var wIdx = poly.verts.map(function (p) {
    var k = Math.round(p[0] * 1e5) + ',' + Math.round(p[1] * 1e5) + ',' + Math.round(p[2] * 1e5);
    if (!(k in keyOf)) { keyOf[k] = wpos.length; wpos.push(p); }
    return keyOf[k];
  });
  var wseams = new Set();
  if (poly.seams) poly.seams.forEach(function (key) {
    var p = String(key).split('|').map(Number), a = wIdx[p[0]], b = wIdx[p[1]];
    if (a !== b) wseams.add(a < b ? a + '|' + b : b + '|' + a);
  });
  // muka degenerate dan muka duplikat dibuang (UV-nya tetap [0,0] / dari muka pertama)
  var tris = [], trisOfFace = poly.faces.map(function () { return []; }), seenFace = {};
  poly.faces.forEach(function (f, fi) {
    var w = f.map(function (v) { return wIdx[v]; });
    if (new Set(w).size < w.length) return;
    var key = w.slice().sort(function (x, y) { return x - y; }).join(',');
    if (seenFace[key]) return;
    seenFace[key] = true;
    for (var k = 1; k + 1 < w.length; k++) {
      trisOfFace[fi].push(tris.length);
      tris.push([w[0], w[k], w[k + 1]]);
    }
  });
  var out = window.unwrapTriangles(wpos, tris, wseams);
  poly.faces.forEach(function (f, fi) {
    var arr = h.uvEnsure(poly, fi);
    for (var k = 0; k < f.length; k++) {
      var uv = [0, 0], wv = wIdx[f[k]];
      for (var j = 0; j < trisOfFace[fi].length; j++) {
        var t = trisOfFace[fi][j], p = tris[t].indexOf(wv);
        if (p >= 0) { uv = out[t][p].slice(); break; }
      }
      arr[k] = uv;
    }
  });
  h.drawUVPreview();
  return true;
}
window.uvCoreUnwrap = uvCoreUnwrap;

(function tambahMenuCore() {
  var bar = document.getElementById('uv-menubar');
  var t = bar && Array.prototype.find.call(bar.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'UV'; });
  if (!t || !t.nextElementSibling) { setTimeout(tambahMenuCore, 250); return; }
  if (bar.__coreMenu) return;
  bar.__coreMenu = true;
  var drop = t.nextElementSibling;
  var d = document.createElement('div');
  d.textContent = 'Unwrap (Core)';
  d.style.cssText = 'padding:5px 10px;cursor:pointer;';
  d.addEventListener('click', function (ev) {
    ev.stopPropagation(); drop.style.display = 'none';
    var h = window.uvHelp; if (!h) return;
    var o = h.uvEditObj(); if (!o) return;
    uvCoreUnwrap(h, h.getPoly(o));
  });
  drop.appendChild(d);

  // Muat seam dari berkas JSON (daftar tepi "a|b" dalam koordinat 3D, seperti acuan Blender)
  var s = document.createElement('div');
  s.textContent = 'Muat seam (JSON)';
  s.style.cssText = 'padding:5px 10px;cursor:pointer;';
  s.addEventListener('click', function (ev) {
    ev.stopPropagation(); drop.style.display = 'none';
    var h = window.uvHelp; if (!h) return;
    var o = h.uvEditObj(); if (!o) return;
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = function () {
      var file = inp.files && inp.files[0]; if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var list = JSON.parse(reader.result);
          if (!Array.isArray(list)) throw new Error('bukan daftar');
          var poly = h.getPoly(o);
          poly.seams = uvSeamsFromKeys(poly, list);
          h.drawUVPreview();
          h.showToast('Seam dimuat: ' + poly.seams.size);
        } catch (e) { h.showToast('Seam gagal: ' + e.message); }
      };
      reader.readAsText(file);
    };
    inp.click();
  });
  drop.appendChild(s);
})();

// daftar kunci seam 3D ("x,y,z|x,y,z" dalam 1e-5) -> seam per indeks vertex poly
function uvSeamsFromKeys(poly, keys) {
  var pk = function (p) { return Math.round(p[0] * 1e5) + ',' + Math.round(p[1] * 1e5) + ',' + Math.round(p[2] * 1e5); };
  var want = new Set(keys), seams = new Set();
  poly.faces.forEach(function (f) {
    for (var k = 0; k < f.length; k++) {
      var a = f[k], b = f[(k + 1) % f.length];
      var pa = pk(poly.verts[a]), pb = pk(poly.verts[b]);
      var ek = pa < pb ? pa + '|' + pb : pb + '|' + pa;
      if (want.has(ek)) seams.add(a < b ? a + '|' + b : b + '|' + a);
    }
  });
  return seams;
}

// Pengisian lubang half-edge seperti Blender 3.4.1 (p_chart_fill_boundary / p_chart_fill_boundaries).
// BELUM dimasukkan ke core.js. Cara pasang (lihat HANDOFF.md bagian 3):
//   1. Tempel blok ini di dalam unwrapTriangles(), sebelum "function fillHoles(tris) {".
//   2. Di loop per chart, tambahkan hitungan nb (jumlah loop batas) saat p_chart_boundaries,
//      lalu SEBELUM blok "if (root.__outerPick ...)" tambahkan:
//        if (nb > 1 && outer) { fillBoundaries(ch, outer); facesHead = ch.faces.slice().reverse(); }
//      dan ubah "const facesHead = ..." menjadi "let facesHead = ...".
//   3. Hapus pemanggilan "fillHoles(tris);" (versi berbasis segitiga, sudah digantikan).
// Hasil uji (Node): chart 138 (nb=2) berubah kecil (RMS 0,00063 -> 0,0015, masih < 0,005).
// Chart 83 nb=1 di port kita (acuan punya 2 loop), jadi blok ini tidak dipanggil di sana.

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

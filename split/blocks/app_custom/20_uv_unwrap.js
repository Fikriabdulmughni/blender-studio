// SPDX-License-Identifier: GPL-2.0-or-later
// Rumus dan urutan langkah LSCM diturunkan dari kode Blender (Blender Authors, GPL-2.0-or-later):
// source/blender/geometry/intern/uv_parametrizer.cc. Lisensi proyek ini: GPL-2.0-or-later (lihat LICENSE).
// ===== Tahap 2d UV: Unwrap, metode Conformal (LSCM) =====
// Rumus dan urutan langkah mengikuti Blender (geometry/intern/uv_parametrizer.cc: p_chart_lscm_solve,
// p_chart_pin_positions, p_chart_extrema_verts, p_chart_rotate_minimum_area). Kodenya ditulis ulang.
// Perbedaan yang diketahui:
//   - Pin hanya dari extrema (tidak ada p_chart_symmetry_pins).
//   - Rotasi minimum area dicoba di 180 sudut, bukan dari convex hull.
//   - Tidak ada Fill Holes, Correct Aspect, Angle Based, atau Minimum Stretch.
//   - Chart dipisah oleh seam yang ditandai (poly.seams, kunci tepi 3D).
//   - Unwrap tidak mengemas pulau (sama seperti Blender); pakai Pack Islands setelahnya.
// Memakai window.uvHelp (app_main/09.js).
(function () {
'use strict';

function H() { return window.uvHelp; }

function angleTriangle(a, b, c) {
  // sudut di a, b, c (radian), dari panjang sisi
  function sudut(p, q, r) {
    var ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2];
    var vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    var d = ux * vx + uy * vy + uz * vz;
    var lu = Math.hypot(ux, uy, uz), lv = Math.hypot(vx, vy, vz);
    var c2 = lu * lv > 0 ? d / (lu * lv) : 1;
    return Math.acos(Math.max(-1, Math.min(1, c2)));
  }
  return [sudut(a, b, c), sudut(b, c, a), sudut(c, a, b)];
}

// Pecah tiap muka jadi segitiga (kipas), simpan indeks vertex dan indeks sudut
function segitigaMuka(poly, fi) {
  var f = poly.faces[fi], out = [];
  for (var k = 1; k + 1 < f.length; k++) out.push([[0, f[0]], [k, f[k]], [k + 1, f[k + 1]]]);
  return out;
}

// Chart: kumpulan muka yang tersambung lewat tepi bukan seam
function kumpulChart(h, poly) {
  var seams = poly.seams || new Set();
  var n = poly.faces.length, parent = new Array(n), i;
  for (i = 0; i < n; i++) parent[i] = i;
  function cari(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
  var byKey = {};
  poly.faces.forEach(function (f, fi) {
    h.uvEdgeList(poly, fi).forEach(function (e) {
      var key = e[0];
      if (seams.has(key)) return;
      (byKey[key] = byKey[key] || []).push(fi);
    });
  });
  Object.keys(byKey).forEach(function (key) {
    var l = byKey[key];
    for (var j = 1; j < l.length; j++) parent[cari(l[j])] = cari(l[0]);
  });
  var akar = {}, chart = new Array(n), jumlah = 0;
  for (i = 0; i < n; i++) {
    var r = cari(i);
    if (akar[r] === undefined) akar[r] = jumlah++;
    chart[i] = akar[r];
  }
  return { chart: chart, jumlah: jumlah };
}

// Loop batas chart: tepi yang tidak punya pasangan berlawanan, dirangkai jadi loop berurutan
function loopBatas(tris) {
  var dir = {};
  tris.forEach(function (t) { [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].forEach(function (e) { dir[e[0] + '>' + e[1]] = true; }); });
  var nxt = {};
  Object.keys(dir).forEach(function (k) {
    var p = k.split('>').map(Number);
    if (!dir[p[1] + '>' + p[0]] && nxt[p[0]] === undefined) nxt[p[0]] = p[1];
  });
  var sudah = {}, loops = [];
  Object.keys(nxt).forEach(function (k) {
    var a = Number(k); if (sudah[a]) return;
    var loop = [], cur = a, guard = 0;
    while (!sudah[cur] && nxt[cur] !== undefined && guard++ < 1000000) {
      sudah[cur] = true; loop.push(cur); cur = nxt[cur];
      if (cur === a) break;
    }
    if (loop.length >= 3) loops.push(loop);
  });
  return loops;
}

// Isi lubang chart (p_chart_fill_boundaries Blender): loop selain yang terluar ditutup
// dengan segitiga virtual (ear clipping pada bidang loop). Tidak menambah vertex.
// p_chart_fill_boundary Blender: tiap langkah membuang vertex dengan sudut batas terkecil
// (sudut batas = pi - jumlah sudut muka di vertex itu). Muka pengisi tidak menambah vertex.
function tutupLubangBlender(pos, tris) {
  var loops = loopBatas(tris);
  if (loops.length <= 1) return tris;
  var panjang = function (l) {
    var t = 0;
    for (var i = 0; i < l.length; i++) {
      var p = pos[l[i]], q = pos[l[(i + 1) % l.length]];
      t += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    }
    return t;
  };
  var outer = 0, best = -1;
  loops.forEach(function (l, i) { var t = panjang(l); if (t > best) { best = t; outer = i; } });
  var sudut = function (v, a, b) {
    var p = pos[v], q = pos[a], r = pos[b];
    var u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    var den = Math.hypot(u[0], u[1], u[2]) * Math.hypot(w[0], w[1], w[2]) || 1e-300;
    return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / den)));
  };
  var wheel = {};
  tris.forEach(function (t) {
    for (var k = 0; k < 3; k++) wheel[t[k]] = (wheel[t[k]] || 0) + sudut(t[k], t[(k + 1) % 3], t[(k + 2) % 3]);
  });
  var hasil = tris.slice();
  loops.forEach(function (l, li) {
    if (li === outer) return;
    var L = l.slice();
    while (L.length > 2) {
      var n = L.length, bi = 0, bk = Infinity;
      for (var j = 0; j < n; j++) {
        var kunci = Math.PI - (wheel[L[j]] || 0);
        if (kunci < bk) { bk = kunci; bi = j; }
      }
      var A = L[bi], B = L[(bi + 1) % n], P = L[(bi - 1 + n) % n];
      var tri = [A, P, B];
      hasil.push(tri);
      for (var k2 = 0; k2 < 3; k2++) wheel[tri[k2]] = (wheel[tri[k2]] || 0) + sudut(tri[k2], tri[(k2 + 1) % 3], tri[(k2 + 2) % 3]);
      L.splice(bi, 1);
    }
  });
  return hasil;
}

function tutupLubang(pos, tris) { return tutupLubangBlender(pos, tris); }

function isiLubang(pos, L) {
  var m = L.length, i, n = [0, 0, 0];
  for (i = 0; i < m; i++) {
    var p = pos[L[i]], q = pos[L[(i + 1) % m]];
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  }
  var nl = Math.sqrt(n[0]*n[0] + n[1]*n[1] + n[2]*n[2]);
  if (nl < 1e-12) return [];
  n = [n[0]/nl, n[1]/nl, n[2]/nl];
  var ax = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  var cr = function (a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; };
  var u = cr(n, ax), ul = Math.sqrt(u[0]*u[0] + u[1]*u[1] + u[2]*u[2]);
  u = [u[0]/ul, u[1]/ul, u[2]/ul];
  var v = cr(n, u);
  var x = [], y = [];
  for (i = 0; i < m; i++) {
    var pp = pos[L[i]];
    x.push(pp[0]*u[0] + pp[1]*u[1] + pp[2]*u[2]);
    y.push(pp[0]*v[0] + pp[1]*v[1] + pp[2]*v[2]);
  }
  var area = 0;
  for (i = 0; i < m; i++) { var j = (i + 1) % m; area += x[i]*y[j] - x[j]*y[i]; }
  var s = area >= 0 ? 1 : -1;
  var crs = function (a, b, c) { return (x[b]-x[a])*(y[c]-y[b]) - (y[b]-y[a])*(x[c]-x[b]); };
  var dalam = function (p, a, b, c) {
    var d1 = (x[b]-x[a])*(y[p]-y[a]) - (y[b]-y[a])*(x[p]-x[a]);
    var d2 = (x[c]-x[b])*(y[p]-y[b]) - (y[c]-y[b])*(x[p]-x[b]);
    var d3 = (x[a]-x[c])*(y[p]-y[c]) - (y[a]-y[c])*(x[p]-x[c]);
    var eps = 1e-12;
    var neg = d1 < -eps || d2 < -eps || d3 < -eps, pos2 = d1 > eps || d2 > eps || d3 > eps;
    return !(neg && pos2);
  };
  var idx = []; for (i = 0; i < m; i++) idx.push(i);
  var out = [];
  var guard = 0;
  while (idx.length > 3 && guard++ < 100000) {
    var len = idx.length, dapat = false;
    for (var k = 0; k < len; k++) {
      var ip = idx[(k - 1 + len) % len], ic = idx[k], inx = idx[(k + 1) % len];
      if (s * crs(ip, ic, inx) <= 0) continue;
      var kosong = true;
      for (var q = 0; q < len; q++) {
        var j2 = idx[q];
        if (j2 === ip || j2 === ic || j2 === inx) continue;
        if (dalam(j2, ip, ic, inx)) { kosong = false; break; }
      }
      if (!kosong) continue;
      out.push([L[inx], L[ic], L[ip]]);   // arah dibalik: tepi loop ip->ic dipasangkan di chart
      idx.splice(k, 1); dapat = true; break;
    }
    if (!dapat) break;
  }
  if (idx.length === 3) {
    out.push([L[idx[2]], L[idx[1]], L[idx[0]]]);
  } else if (idx.length > 3) {
    // cadangan bila ear clipping gagal (poligon tidak sederhana): kipas dari satu vertex
    for (k = 1; k + 1 < idx.length; k++) out.push([L[idx[k+1]], L[idx[k]], L[idx[0]]]);
  }
  return out;
}

// Pin dari extrema (p_chart_extrema_verts): dua vertex ujung pada sumbu terpanjang
function ekstremaPin(pos, verts) {
  var minv = [1e20, 1e20, 1e20], maxv = [-1e20, -1e20, -1e20], minvert = [null, null, null], maxvert = [null, null, null];
  verts.forEach(function (id) {
    var p = pos[id];
    for (var d = 0; d < 3; d++) {
      if (p[d] < minv[d]) { minv[d] = p[d]; minvert[d] = id; }
      if (p[d] > maxv[d]) { maxv[d] = p[d]; maxvert[d] = id; }
    }
  });
  var dir = 0, dirlen = -1;
  for (var d2 = 0; d2 < 3; d2++) if (maxv[d2] - minv[d2] > dirlen) { dir = d2; dirlen = maxv[d2] - minv[d2]; }
  return [minvert[dir], maxvert[dir]];
}

// Pin simetri (p_chart_symmetry_pins): cari seri vertex hasil potongan seam terpanjang di batas luar.
// Mengembalikan [pin1, pin2] atau null (lalu dipakai ekstrema).
function simetriPin(pos, verts, tris, split) {
  var dist = function (a, b) { var x = a[0]-b[0], y = a[1]-b[1], z = a[2]-b[2]; return Math.sqrt(x*x + y*y + z*z); };
  var dir = {};
  tris.forEach(function (t) { [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].forEach(function (e) { dir[e[0] + '>' + e[1]] = true; }); });
  var nxt = {};
  Object.keys(dir).forEach(function (k) {
    var parts = k.split('>').map(Number);
    if (!dir[parts[1] + '>' + parts[0]] && nxt[parts[0]] === undefined) nxt[parts[0]] = parts[1];
  });
  var sudah = {}, loops = [];
  Object.keys(nxt).forEach(function (k) {
    var a = Number(k); if (sudah[a]) return;
    var loop = [], cur = a, guard = 0;
    while (!sudah[cur] && nxt[cur] !== undefined && guard++ < 1000000) {
      sudah[cur] = true; loop.push(cur); cur = nxt[cur];
      if (cur === a) break;
    }
    if (loop.length >= 3) loops.push(loop);
  });
  if (!loops.length) return null;
  var panjangLoop = function (l) { var t = 0; for (var i = 0; i < l.length; i++) t += dist(pos[l[i]], pos[l[(i + 1) % l.length]]); return t; };
  var L = loops[0], best = panjangLoop(L);
  loops.forEach(function (l) { var t = panjangLoop(l); if (t > best) { best = t; L = l; } });
  var n = L.length;
  var elen = L.map(function (v, i) { return dist(pos[v], pos[L[(i + 1) % n]]); });
  var totlen = elen.reduce(function (a, b) { return a + b; }, 0);
  // PVERT_SPLIT Blender: split[id] = true bila titik punya lebih dari satu salinan di chart ini
  // (dihitung pemanggil, lihat salinanSemua)
  var prev = function (e) { return (e - 1 + n) % n; }, next = function (e) { return (e + 1) % n; };
  var cure = null, firste1 = null, firste2 = null, curlen = 0, maxlen = 0, firstlen = 0;
  var maxe1 = null, maxe2 = null;
  var be = 0, lastbe = prev(0);
  do {
    var nextbe = next(be);
    if (split[L[be]] || (split[L[lastbe]] && split[L[nextbe]])) {
      if (cure === null) { if (be === 0) firste1 = be; cure = be; }
      else curlen += elen[lastbe];
    } else if (cure !== null) {
      if (curlen > maxlen) { maxlen = curlen; maxe1 = cure; maxe2 = lastbe; }
      if (firste1 === cure) { firstlen = curlen; firste2 = lastbe; }
      curlen = 0; cure = null;
    }
    lastbe = be; be = nextbe;
  } while (be !== 0);
  if (cure !== null && cure !== 0) {
    firstlen += curlen + elen[be];
    if (firstlen > maxlen) { maxlen = firstlen; maxe1 = cure; maxe2 = firste2; }
  }
  if (maxe1 === null || maxe2 === null || maxlen < 0.5 * totlen) return null;

  var be1 = maxe1, be2 = maxe2, len1 = 0, len2 = 0, guard2 = 0;
  do {
    if (len1 < len2) { len1 += elen[be1]; be1 = next(be1); }
    else { be2 = prev(be2); len2 += elen[be2]; }
  } while (be1 !== be2 && guard2++ < 4 * n);
  var pin1 = L[be1];

  be1 = maxe1; be2 = maxe2; len1 = 0; len2 = 0; guard2 = 0;
  do {
    if (len1 < len2) { be1 = prev(be1); len1 += elen[be1]; }
    else { len2 += elen[be2]; be2 = next(be2); }
  } while (be1 !== be2 && guard2++ < 4 * n);
  var pin2 = L[be1];

  var a2 = pos[pin1], b2 = pos[pin2];
  if (pin1 === pin2 || (a2[0] === b2[0] && a2[1] === b2[1] && a2[2] === b2[2])) return null;
  return [pin1, pin2];
}

// Solusi LSCM untuk satu chart. verts: daftar id vertex 3D di chart. tris: [[i1,i2,i3],...] (id 3D)
function selesaikanChart(pos, verts, tris, split) {
  split = split || {};
  var uv = {};       // id -> [u,v]
  var locked = {};   // id -> true
  var idx = {};
  verts.forEach(function (id, j) { idx[id] = j; });

  var pinDipilih = simetriPin(pos, verts, tris, split) || ekstremaPin(pos, verts);
  var pin1 = pinDipilih[0], pin2 = pinDipilih[1];

  if (pin1 === null || pin2 === null || pin1 === pin2) {
    // kasus khusus Blender: muka pertama dipaku ke (0,0.5) dan (1,0.5)
    pin1 = tris[0][0]; pin2 = tris[0][1];
    uv[pin1] = [0, 0.5]; uv[pin2] = [1, 0.5];
  } else {
    // p_chart_pin_positions: sumbu dengan selisih terbesar diproyeksikan ke UV
    var a = pos[pin1], b = pos[pin2];
    var sub = [Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])];
    var dirx, diry;
    if (sub[0] > sub[1] && sub[0] > sub[2]) { dirx = 0; diry = sub[1] > sub[2] ? 1 : 2; }
    else if (sub[1] > sub[0] && sub[1] > sub[2]) { dirx = 1; diry = sub[0] > sub[2] ? 0 : 2; }
    else { dirx = 2; diry = sub[0] > sub[1] ? 0 : 1; }
    var diru, dirv;
    if (dirx === 2) { diru = 1; dirv = 0; } else { diru = 0; dirv = 1; }
    uv[pin1] = [0, 0]; uv[pin2] = [0, 0];
    uv[pin1][diru] = a[dirx]; uv[pin1][dirv] = a[diry];
    uv[pin2][diru] = b[dirx]; uv[pin2][dirv] = b[diry];
  }
  locked[pin1] = true; locked[pin2] = true;

  // Baris persamaan (Lévy/Blender, rumus sudut berbasis sinus)
  var rows = [];   // tiap baris: [[var, koef], ...] dengan var = 2*idx+komponen
  tris.forEach(function (t) {
    var ids = [t[0], t[1], t[2]];
    var ang = angleTriangle(pos[ids[0]], pos[ids[1]], pos[ids[2]]);
    var a1 = ang[0], a2 = ang[1], a3 = ang[2];
    var s1 = Math.sin(a1), s2 = Math.sin(a2), s3 = Math.sin(a3);
    var smax = Math.max(s1, s2, s3);
    // SHIFT3 Blender: (a,b,c) menjadi (c,a,b)
    var geser = function () { var t1 = ids[2]; ids[2] = ids[1]; ids[1] = ids[0]; ids[0] = t1;
      var ta = a3; a3 = a2; a2 = a1; a1 = ta; var tb = s3; s3 = s2; s2 = s1; s1 = tb; };
    if (s3 !== smax) { geser(); if (s2 === smax) geser(); }
    var rasio = (s3 === 0) ? 1 : s2 / s3;
    var kos = Math.cos(a1) * rasio, sin = s1 * rasio;
    var v1 = ids[0], v2 = ids[1], v3 = ids[2];
    rows.push([[2 * idx[v1], kos - 1], [2 * idx[v1] + 1, -sin], [2 * idx[v2], -kos], [2 * idx[v2] + 1, sin], [2 * idx[v3], 1]]);
    rows.push([[2 * idx[v1], sin], [2 * idx[v1] + 1, kos - 1], [2 * idx[v2], -sin], [2 * idx[v2] + 1, -kos], [2 * idx[v3] + 1, 1]]);
  });

  // Nilai variabel yang dikunci
  var nilai = {};
  verts.forEach(function (id) {
    if (locked[id]) { nilai[2 * idx[id]] = uv[id][0]; nilai[2 * idx[id] + 1] = uv[id][1]; }
  });
  var bebas = [];
  verts.forEach(function (id) {
    if (!locked[id]) { bebas.push(2 * idx[id]); bebas.push(2 * idx[id] + 1); }
  });
  var posBebas = {};
  bebas.forEach(function (v, j) { posBebas[v] = j; });
  var m = bebas.length;

  // Ruas kanan: b = -A_terkunci * x_terkunci
  var bRows = rows.map(function (r) {
    var s = 0;
    r.forEach(function (tm) { if (nilai[tm[0]] !== undefined) s -= tm[1] * nilai[tm[0]]; });
    return s;
  });
  // rhs = Aᵀ b
  var rhs = new Float64Array(m);
  rows.forEach(function (r, ri) {
    r.forEach(function (tm) { if (posBebas[tm[0]] !== undefined) rhs[posBebas[tm[0]]] += tm[1] * bRows[ri]; });
  });

  // CG pada AᵀA x = rhs
  function kaliAtA(x, out) {
    var t = new Float64Array(rows.length);
    rows.forEach(function (r, ri) {
      var s = 0;
      r.forEach(function (tm) { var j = posBebas[tm[0]]; if (j !== undefined) s += tm[1] * x[j]; });
      t[ri] = s;
    });
    out.fill(0);
    rows.forEach(function (r, ri) {
      r.forEach(function (tm) { var j = posBebas[tm[0]]; if (j !== undefined) out[j] += tm[1] * t[ri]; });
    });
  }
  var x = new Float64Array(m), rv = new Float64Array(m), p = new Float64Array(m), ap = new Float64Array(m);
  for (var i2 = 0; i2 < m; i2++) { rv[i2] = rhs[i2]; p[i2] = rhs[i2]; }
  var rr = 0; for (i2 = 0; i2 < m; i2++) rr += rv[i2] * rv[i2];
  var norm0 = Math.sqrt(rr) || 1;
  for (var it = 0; it < 4000 && Math.sqrt(rr) > 1e-10 * norm0; it++) {
    kaliAtA(p, ap);
    var pap = 0; for (i2 = 0; i2 < m; i2++) pap += p[i2] * ap[i2];
    if (pap === 0) break;
    var alpha = rr / pap, rrBaru = 0;
    for (i2 = 0; i2 < m; i2++) { x[i2] += alpha * p[i2]; rv[i2] -= alpha * ap[i2]; rrBaru += rv[i2] * rv[i2]; }
    var beta = rrBaru / rr;
    for (i2 = 0; i2 < m; i2++) p[i2] = rv[i2] + beta * p[i2];
    rr = rrBaru;
  }
  verts.forEach(function (id) {
    if (locked[id]) return;
    var j0 = posBebas[2 * idx[id]], j1 = posBebas[2 * idx[id] + 1];
    uv[id] = [x[j0], x[j1]];
  });

  // Rotasi minimum area (p_chart_rotate_minimum_area, versi sampel 180 sudut)
  var terbaik = null, luasMin = Infinity;
  for (var s = 0; s < 180; s++) {
    var th = s * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
    var mnU = Infinity, mxU = -Infinity, mnV = Infinity, mxV = -Infinity;
    verts.forEach(function (id) {
      var u = uv[id][0] * c - uv[id][1] * sn, v = uv[id][0] * sn + uv[id][1] * c;
      if (u < mnU) mnU = u; if (u > mxU) mxU = u; if (v < mnV) mnV = v; if (v > mxV) mxV = v;
    });
    var luas = (mxU - mnU) * (mxV - mnV);
    if (luas < luasMin) { luasMin = luas; terbaik = th; }
  }
  var cT = Math.cos(terbaik), sT = Math.sin(terbaik);
  verts.forEach(function (id) {
    var u = uv[id][0], v = uv[id][1];
    uv[id] = [u * cT - v * sT, u * sT + v * cT];
  });
  return uv;
}

// Salinan vertex per chart (PVERT_SPLIT Blender): satu titik 3D bisa punya beberapa salinan di chart
// yang sama (UV berbeda). Salinan = kelompok sudut (muka, vertex) yang tersambung lewat tepi yang
// UV-nya sama di kedua ujung. Mengembalikan posisi per salinan dan sudut per muka.
function salinanSemua(h, poly, pemetaan) {
  var parent = {};
  function cari(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
  function gabung(a, b) { parent[cari(a)] = cari(b); }
  var sama = function (p, q) { return Math.abs(p[0] - q[0]) < 1e-5 && Math.abs(p[1] - q[1]) < 1e-5; };
  poly.faces.forEach(function (f, fi) { for (var k = 0; k < f.length; k++) parent[fi + ':' + k] = fi + ':' + k; });
  var tepi = {};
  poly.faces.forEach(function (f, fi) {
    for (var k = 0; k < f.length; k++) {
      var a = f[k], b = f[(k + 1) % f.length];
      var kunci = a < b ? a + '|' + b : b + '|' + a;
      (tepi[kunci] = tepi[kunci] || []).push([fi, k]);
    }
  });
  Object.keys(tepi).forEach(function (kunci) {
    var l = tepi[kunci];
    if (l.length !== 2) return;
    var A = l[0], B = l[1];
    if (pemetaan.chart[A[0]] !== pemetaan.chart[B[0]]) return;
    var fa = poly.faces[A[0]], fb = poly.faces[B[0]];
    var ka = A[1], kb = (A[1] + 1) % fa.length;
    var ja = fb.indexOf(fa[ka]), jb = fb.indexOf(fa[kb]);
    if (ja < 0 || jb < 0) return;
    if (!sama(h.uvAt(poly, A[0], ka), h.uvAt(poly, B[0], ja))) return;
    if (!sama(h.uvAt(poly, A[0], kb), h.uvAt(poly, B[0], jb))) return;
    gabung(A[0] + ':' + ka, B[0] + ':' + ja);
    gabung(A[0] + ':' + kb, B[0] + ':' + jb);
  });
  var cid = 0, akar = {}, corner = [], pos = [], vid = [];
  poly.faces.forEach(function (f, fi) {
    corner[fi] = [];
    for (var k = 0; k < f.length; k++) {
      var r = cari(fi + ':' + k);
      var kunci2 = f[k] + '@' + r;
      if (akar[kunci2] === undefined) {
        akar[kunci2] = cid++;
        pos[akar[kunci2]] = poly.verts[f[k]];
        vid[akar[kunci2]] = f[k];
      }
      corner[fi][k] = akar[kunci2];
    }
  });
  return { corner: corner, pos: pos, vid: vid };
}

function unwrapSemua() {
  var h = H(); if (!h) return false;
  var o = h.uvEditObj(); if (!o) return false;
  var poly = h.getPoly(o);
  var pos = poly.verts;
  var pemetaan = kumpulChart(h, poly);
  var sal = salinanSemua(h, poly, pemetaan);   // salinan vertex per chart (seperti Blender)
  var cpos = sal.pos;
  var hasil = {};                      // chart -> {salinan: [u,v]}
  var tiapChart = {};
  for (var c = 0; c < pemetaan.jumlah; c++) tiapChart[c] = { verts: {}, tris: [], banyak: {} };
  poly.faces.forEach(function (f, fi) {
    var c = pemetaan.chart[fi], g = tiapChart[c];
    f.forEach(function (id, k) {
      var cid = sal.corner[fi][k];
      if (!g.verts[cid]) {
        g.verts[cid] = true;
        g.banyak[sal.vid[cid]] = (g.banyak[sal.vid[cid]] || 0) + 1;
      }
    });
    segitigaMuka(poly, fi).forEach(function (t) {
      g.tris.push([sal.corner[fi][t[0][0]], sal.corner[fi][t[1][0]], sal.corner[fi][t[2][0]]]);
    });
  });
  for (c = 0; c < pemetaan.jumlah; c++) {
    var g = tiapChart[c];
    var verts = Object.keys(g.verts).map(Number);
    if (g.tris.length === 0) continue;
    var split = {};
    verts.forEach(function (cid) { split[cid] = g.banyak[sal.vid[cid]] > 1; });
    hasil[c] = selesaikanChart(cpos, verts, tutupLubang(cpos, g.tris), split);
  }
  poly.faces.forEach(function (f, fi) {
    var c = pemetaan.chart[fi], uvc = hasil[c];
    var arr = h.uvEnsure(poly, fi);
    f.forEach(function (id, k) {
      var cid = sal.corner[fi][k];
      arr[k] = (uvc && uvc[cid]) ? uvc[cid].slice() : [0, 0];
    });
  });
  h.drawUVPreview();
  return true;
}

function pasangMenu() {
  var bar = document.getElementById('uv-menubar'); if (!bar) return false;
  if (bar.__unwrapMenu) return true;
  var t = Array.prototype.find.call(bar.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'UV'; });
  if (!t || !t.nextElementSibling) return false;
  var drop = t.nextElementSibling;
  bar.__unwrapMenu = true;
  var d = document.createElement('div');
  d.textContent = 'Unwrap';
  d.style.cssText = 'padding:5px 10px;cursor:pointer;';
  d.addEventListener('click', function (ev) { ev.stopPropagation(); drop.style.display = 'none'; unwrapSemua(); });
  drop.appendChild(d);
  return true;
}

window.uvUnwrapApi = { unwrap: unwrapSemua };

var tries = 0;
(function tunggu() {
  if (pasangMenu()) return;
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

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

// Solusi LSCM untuk satu chart. verts: daftar id vertex 3D di chart. tris: [[i1,i2,i3],...] (id 3D)
function selesaikanChart(pos, verts, tris) {
  var uv = {};       // id -> [u,v]
  var locked = {};   // id -> true
  var idx = {};
  verts.forEach(function (id, j) { idx[id] = j; });

  // Pin dari extrema (p_chart_extrema_verts)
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
  var pin1 = minvert[dir], pin2 = maxvert[dir];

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

function unwrapSemua() {
  var h = H(); if (!h) return false;
  var o = h.uvEditObj(); if (!o) return false;
  var poly = h.getPoly(o);
  var pos = poly.verts;
  var pemetaan = kumpulChart(h, poly);
  var hasil = {};                      // chart -> {id: [u,v]}
  var tiapChart = {};
  for (var c = 0; c < pemetaan.jumlah; c++) tiapChart[c] = { verts: {}, tris: [] };
  poly.faces.forEach(function (f, fi) {
    var c = pemetaan.chart[fi], g = tiapChart[c];
    f.forEach(function (id) { g.verts[id] = true; });
    segitigaMuka(poly, fi).forEach(function (t) { g.tris.push([t[0][1], t[1][1], t[2][1]]); });
  });
  for (c = 0; c < pemetaan.jumlah; c++) {
    var g = tiapChart[c];
    var verts = Object.keys(g.verts).map(Number);
    if (g.tris.length === 0) continue;
    hasil[c] = selesaikanChart(pos, verts, g.tris);
  }
  poly.faces.forEach(function (f, fi) {
    var c = pemetaan.chart[fi], uvc = hasil[c];
    var arr = h.uvEnsure(poly, fi);
    f.forEach(function (id, k) { arr[k] = uvc ? uvc[id].slice() : [0, 0]; });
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

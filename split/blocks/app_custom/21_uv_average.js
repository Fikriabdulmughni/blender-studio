// SPDX-License-Identifier: GPL-2.0-or-later
// ===== UV-3 (sebagian): Average Islands Scale =====
// Mengikuti GEO_uv_parametrizer_average Blender 3.4.1 (uv_parametrizer.cc) dengan Scale UV aktif
// dan Shear nonaktif (default Blender). Tiap pulau diubah skalanya sampai rasio texel 3D:UV
// sama untuk semua pulau, lalu pusat pulau dikembalikan ke posisi semula.
// Seperti Blender (only_selected_uvs): hanya muka yang punya minimal satu sudut UV terpilih yang ikut.
// Tiap kelompok muka yang tersambung lewat tepi UV menjadi satu chart, sama seperti parametrizer Blender.
// Perbedaan yang diketahui: Blender juga mensyaratkan muka terpilih di 3D (only_selected_faces).
// Di sini seleksi UV yang dipakai sebagai sumber kebenaran. Shear belum ada.
// Memakai window.uvHelp (app_main/09.js) dan window.uvEd.
(function () {
'use strict';

function H() { return window.uvHelp; }

function sub3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function len3(v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function area3(a, b, c) { return len3(cross3(sub3(b, a), sub3(c, a))) / 2; }

// Pulau sebagai kumpulan sudut UV (cor) dan segitiga (indeks ke cor, dengan posisi 3D)
function bangunPulau(h, poly, isi, terpilih) {
  var cor = [], tri = [], adaTerpilih = false, idx = {};
  isi.forEach(function (fi) {
    var f = poly.faces[fi];
    var n = f.length;
    for (var k = 0; k < n; k++) {
      var kunci = fi + ':' + k;
      if (terpilih[kunci]) adaTerpilih = true;
      idx[kunci] = cor.length;
      var uv = h.uvAt(poly, fi, k);
      cor.push({ fi: fi, k: k, u: uv[0], v: uv[1], p: poly.verts[f[k]] });
    }
    for (var t = 1; t + 1 < n; t++) {
      tri.push([idx[fi + ':0'], idx[fi + ':' + t], idx[fi + ':' + (t + 1)]]);
    }
  });
  return { cor: cor, tri: tri, terpilih: adaTerpilih };
}

function bboxPusat(cor) {
  var minU = Infinity, minV = Infinity, maxU = -Infinity, maxV = -Infinity;
  cor.forEach(function (c) {
    if (c.u < minU) minU = c.u; if (c.u > maxU) maxU = c.u;
    if (c.v < minV) minV = c.v; if (c.v > maxV) maxV = c.v;
  });
  return [(minU + maxU) / 2, (minV + maxV) / 2];
}

// Satu pulau: iterasi skala U/V sampai seragam (maks 10 iterasi), lalu skala rata-rata dan pusat kembali.
// Mengembalikan {area3, areaUV} untuk pulau ini (sebelum skala akhir).
function seimbangkanPulau(pl) {
  var cor = pl.cor, tri = pl.tri;
  for (var it = 0; it < 10; it++) {
    var scou = 0, scov = 0;
    for (var t = 0; t < tri.length; t++) {
      var a = cor[tri[t][0]], b = cor[tri[t][1]], c = cor[tri[t][2]];
      var s00 = a.u - c.u, s01 = a.v - c.v, s10 = b.u - c.u, s11 = b.v - c.v;
      var det = s00 * s11 - s01 * s10;
      if (Math.abs(det) < 1e-30) continue;
      // invers 2x2
      var m00 = s11 / det, m01 = -s01 / det, m10 = -s10 / det, m11 = s00 / det;
      var pa = sub3(a.p, c.p), pb = sub3(b.p, c.p);
      var cou = [0, 0, 0], cov = [0, 0, 0];
      for (var k = 0; k < 3; k++) {
        cou[k] = m00 * pa[k] + m01 * pb[k];
        cov[k] = m10 * pa[k] + m11 * pb[k];
      }
      var w = area3(a.p, b.p, c.p);
      scou += len3(cou) * w;
      scov += len3(cov) * w;
    }
    if (scou * scov < 1e-10) break;
    var su = Math.sqrt(scou / scov);
    cor.forEach(function (x) { x.u = x.u * su; x.v = x.v / su; });
    var err = Math.abs(su - 1) + Math.abs(1 / su - 1);
    if (err < 1e-6) break;
  }
  var a3 = 0, auv = 0;
  tri.forEach(function (t) {
    var a = cor[t[0]], b = cor[t[1]], c = cor[t[2]];
    a3 += area3(a.p, b.p, c.p);
    auv += Math.abs((b.u - a.u) * (c.v - a.v) - (c.u - a.u) * (b.v - a.v)) / 2;
  });
  return { area3: a3, areaUV: auv };
}

// Komponen muka yang ikut (punya sudut UV terpilih), tersambung lewat tepi UV yang posisinya sama.
// Hanya muka yang ikut yang dihubungkan, jadi pulau yang terbelah oleh muka tak terpilih menjadi beberapa chart.
function komponenMuka(h, poly, terpilih) {
  var EPS_UV = 1e-5;
  function titik(u, v) { return Math.round(u / EPS_UV) + ',' + Math.round(v / EPS_UV); }
  function tepi(a, b) {
    var ka = titik(a[0], a[1]), kb = titik(b[0], b[1]);
    return ka < kb ? ka + '|' + kb : kb + '|' + ka;
  }
  var ikut = poly.faces.map(function (f, fi) {
    return f.some(function (_, k) { return !!terpilih[fi + ':' + k]; });
  });
  var byEdge = {};
  poly.faces.forEach(function (f, fi) {
    if (!ikut[fi]) return;
    var n = f.length;
    for (var k = 0; k < n; k++) {
      var key = tepi(h.uvAt(poly, fi, k), h.uvAt(poly, fi, (k + 1) % n));
      (byEdge[key] = byEdge[key] || []).push(fi);
    }
  });
  var seen = {}, komponen = [];
  for (var start = 0; start < poly.faces.length; start++) {
    if (!ikut[start] || seen[start]) continue;
    var isi = [], stack = [start];
    seen[start] = true;
    while (stack.length) {
      var cur = stack.pop();
      isi.push(cur);
      var f = poly.faces[cur], n = f.length;
      for (var k = 0; k < n; k++) {
        var key = tepi(h.uvAt(poly, cur, k), h.uvAt(poly, cur, (k + 1) % n));
        (byEdge[key] || []).forEach(function (nf) {
          if (!seen[nf]) { seen[nf] = true; stack.push(nf); }
        });
      }
    }
    komponen.push(isi);
  }
  return komponen;
}

function rataRataSemua(h) {
  var e = window.uvEd;
  var o = h.uvEditObj(); if (!o) return false;
  var poly = h.getPoly(o);
  var terpilih = {};
  if (e && e.sel) e.sel.forEach(function (key) { terpilih[key] = true; });
  if (!Object.keys(terpilih).length) return false;

  var pulau = komponenMuka(h, poly, terpilih).map(function (isi) {
    return bangunPulau(h, poly, isi, terpilih);
  });
  if (!pulau.length) return false;

  // Titik asal tiap pulau (pusat bbox sebelum perubahan apa pun)
  pulau.forEach(function (pl) { pl.origin = bboxPusat(pl.cor); });

  var totArea = 0, totUV = 0;
  pulau.forEach(function (pl) {
    var r = seimbangkanPulau(pl);
    pl.area3 = r.area3; pl.areaUV = r.areaUV;
    totArea += r.area3; totUV += r.areaUV;
  });
  if (totArea === 0 || totUV === 0 || totArea === totUV) {
    // tidak ada yang perlu diubah (sama dengan Blender)
  } else {
    var totFac = totArea / totUV;
    pulau.forEach(function (pl) {
      if (pl.area3 === 0 || pl.areaUV === 0) return;
      var fac = pl.area3 / pl.areaUV;
      var s = Math.sqrt(fac / totFac);
      pl.cor.forEach(function (x) { x.u = x.u * s; x.v = x.v * s; });
      var c = bboxPusat(pl.cor);
      var dx = pl.origin[0] - c[0], dy = pl.origin[1] - c[1];
      pl.cor.forEach(function (x) { x.u += dx; x.v += dy; });
    });
  }

  pulau.forEach(function (pl) {
    pl.cor.forEach(function (x) {
      var arr = h.uvEnsure(poly, x.fi);
      arr[x.k] = [x.u, x.v];
    });
  });
  h.drawUVPreview();
  return true;
}

function pasangMenu() {
  var bar = document.getElementById('uv-menubar'); if (!bar) return false;
  if (bar.__avgMenu) return true;
  var t = Array.prototype.find.call(bar.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'UV'; });
  if (!t || !t.nextElementSibling) return false;
  var drop = t.nextElementSibling;
  bar.__avgMenu = true;
  var d = document.createElement('div');
  d.textContent = 'Average Islands Scale';
  d.style.cssText = 'padding:5px 10px;cursor:pointer;';
  d.addEventListener('click', function (ev) { ev.stopPropagation(); drop.style.display = 'none'; rataRataSemua(H()); });
  drop.appendChild(d);
  return true;
}

// Untuk tes: jalankan Average Islands Scale
window.uvAverageApi = { run: function () { return rataRataSemua(H()); } };

var tries = 0;
(function tunggu() {
  if (pasangMenu()) return;
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

// ===== Tahap 2d UV: Pack Islands (mendekati Blender, bukan sama persis) =====
// Mengikuti dokumen resmi Blender 4.2 (UV > Pack Islands):
//   - Scale aktif: islands diperbesar sampai memenuhi kotak 0..1 (default Blender: aktif).
//   - Rotate aktif, rotasi 90 derajat (metode "Cardinal"): tiap pulau boleh diputar 90 derajat.
//   - Shape Method: hanya "Bounding Box" (paling cepat di dokumen). Exact dan Convex belum ada.
//   - Margin: nilai sendiri (0.01), bukan default Blender yang tidak tercantum di dokumen.
// Belum ada: Lock Pinned Islands, Merge Overlapping, Pack To UDIM, dan rotasi "Any".
// Memakai window.uvHelp (app_main/09.js) dan window.uvIslandFaces (app_custom/16).
(function () {
'use strict';
var GAP = 0.01, MARGIN = 0.01;

function H() { return window.uvHelp; }

function kumpulPulau(h, poly) {
  var seen = {}, pulau = [];
  poly.faces.forEach(function (f, fi) {
    if (seen[fi]) return;
    var isi = window.uvIslandFaces(poly, fi);
    isi.forEach(function (x) { seen[x] = true; });
    var minU = Infinity, minV = Infinity, maxU = -Infinity, maxV = -Infinity;
    isi.forEach(function (x) {
      poly.faces[x].forEach(function (_, k) {
        var p = h.uvAt(poly, x, k);
        if (p[0] < minU) minU = p[0]; if (p[0] > maxU) maxU = p[0];
        if (p[1] < minV) minV = p[1]; if (p[1] > maxV) maxV = p[1];
      });
    });
    pulau.push({ faces: isi, minU: minU, minV: minV, w: maxU - minU, h: maxV - minV });
  });
  return pulau;
}

// Rak pada skala s, dengan rotasi 90 derajat per pulau. Null kalau tidak muat.
function rak(pulau, s) {
  var urut = pulau.slice().sort(function (a, b) {
    return Math.max(b.w, b.h) - Math.max(a.w, a.h);
  });
  var x = MARGIN, y = MARGIN, tinggiRak = 0, batas = 1 - MARGIN, hasil = [];
  for (var i = 0; i < urut.length; i++) {
    var p = urut[i];
    var opsi = [{ w: p.w * s, h: p.h * s, rot: false }, { w: p.h * s, h: p.w * s, rot: true }];
    var pilih = null;
    opsi.forEach(function (c) { if (x + c.w <= batas && (!pilih || c.h < pilih.h)) pilih = c; });
    if (!pilih) {
      x = MARGIN; y += tinggiRak + GAP; tinggiRak = 0;
      opsi.forEach(function (c) { if (MARGIN + c.w <= batas && (!pilih || c.h < pilih.h)) pilih = c; });
      if (!pilih) return null;
    }
    if (y + pilih.h > batas) return null;
    hasil.push({ p: p, x: x, y: y, rot: pilih.rot });
    x += pilih.w + GAP;
    if (pilih.h > tinggiRak) tinggiRak = pilih.h;
  }
  return hasil;
}

// Skala terbesar yang masih muat (Scale aktif, jadi bisa lebih besar dari 1)
function cariSkala(pulau) {
  var lo = 1e-6, hi = 1e3;
  for (var i = 0; i < 60; i++) {
    var mid = Math.sqrt(lo * hi);
    if (rak(pulau, mid)) lo = mid; else hi = mid;
  }
  return lo;
}

function packSemua() {
  var h = H(), e = window.uvEd; if (!h || !e) return false;
  var o = h.uvEditObj(); if (!o) return false;
  var poly = h.getPoly(o);
  var pulau = kumpulPulau(h, poly);
  if (!pulau.length) return false;
  var s = cariSkala(pulau), posisi = rak(pulau, s);
  if (!posisi) return false;
  posisi.forEach(function (it) {
    var p = it.p;
    p.faces.forEach(function (x) {
      var arr = h.uvEnsure(poly, x);
      poly.faces[x].forEach(function (_, k) {
        var uv = h.uvAt(poly, x, k);
        var a = uv[0] - p.minU, b = uv[1] - p.minV;
        arr[k] = it.rot
          ? [b * s + it.x, (p.w - a) * s + it.y]
          : [a * s + it.x, b * s + it.y];
      });
    });
  });
  h.drawUVPreview();
  return true;
}

function pasangMenu() {
  var bar = document.getElementById('uv-menubar'); if (!bar) return false;
  if (bar.__packMenu) return true;
  var t = Array.prototype.find.call(bar.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'UV'; });
  if (!t || !t.nextElementSibling) return false;
  var drop = t.nextElementSibling;
  bar.__packMenu = true;
  var d = document.createElement('div');
  d.textContent = 'Pack Islands';
  d.style.cssText = 'padding:5px 10px;cursor:pointer;';
  d.addEventListener('click', function (ev) { ev.stopPropagation(); drop.style.display = 'none'; packSemua(); });
  drop.appendChild(d);
  return true;
}

// Untuk tes: kemas semua pulau, dan kembalikan kotak tiap pulau [minU,minV,maxU,maxV]
window.uvPackApi = {
  pack: packSemua,
  kotak: function () {
    var h = H(), o = h && h.uvEditObj(); if (!o) return [];
    var poly = h.getPoly(o);
    return kumpulPulau(h, poly).map(function (p) {
      var minU = Infinity, minV = Infinity, maxU = -Infinity, maxV = -Infinity;
      p.faces.forEach(function (x) { poly.faces[x].forEach(function (_, k) {
        var uv = h.uvAt(poly, x, k);
        minU = Math.min(minU, uv[0]); maxU = Math.max(maxU, uv[0]);
        minV = Math.min(minV, uv[1]); maxV = Math.max(maxV, uv[1]);
      }); });
      return [minU, minV, maxU, maxV];
    });
  }
};

var tries = 0;
(function tunggu() {
  if (pasangMenu()) return;
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

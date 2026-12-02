// ===== Tahap 2d UV: Pack Islands versi sederhana (tanpa rotasi) =====
// Semua pulau UV dikemas ke kotak 0..1 dengan rak sederhana (tinggi terbesar dulu).
// Kalau tidak muat, semua pulau diperkecil dengan skala yang sama.
// Ini BUKAN algoritma Pack Islands Blender: tidak ada rotasi dan tidak ada pengaturan margin.
// Memakai window.uvHelp (app_main/09.js) dan window.uvIslandFaces (app_custom/16).
(function () {
'use strict';
var GAP = 0.02, MARGIN = 0.02;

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

// Rak sederhana pada skala s. Mengembalikan posisi, atau null kalau tidak muat.
function rak(pulau, s) {
  var urut = pulau.slice().sort(function (a, b) { return b.h - a.h; });
  var x = MARGIN, y = MARGIN, tinggiRak = 0, batas = 1 - MARGIN, hasil = [];
  for (var i = 0; i < urut.length; i++) {
    var p = urut[i], w = p.w * s, t = p.h * s;
    if (x + w > batas) { x = MARGIN; y += tinggiRak + GAP; tinggiRak = 0; }
    if (y + t > batas) return null;
    hasil.push({ p: p, x: x, y: y });
    x += w + GAP;
    if (t > tinggiRak) tinggiRak = t;
  }
  return hasil;
}

function cariSkala(pulau) {
  if (rak(pulau, 1)) return 1;
  var lo = 0, hi = 1;
  for (var i = 0; i < 40; i++) {
    var mid = (lo + hi) / 2;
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
        arr[k] = [(uv[0] - p.minU) * s + it.x, (uv[1] - p.minV) * s + it.y];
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

// Untuk tes: kemas semua pulau, dan kembalikan daftar kotak pulau [minU,minV,maxU,maxV]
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

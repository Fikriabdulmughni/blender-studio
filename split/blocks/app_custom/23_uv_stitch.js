// ===== Tahap 3 UV: Stitch versi terbatas (mode Titik, seperti Blender 3.4.1) =====
// Acuan: source/blender/editors/uvedit/uvedit_smart_stitch.c (UV_OT_stitch, STITCH_VERT).
// Yang dibuat:
//   - Sudut UV terpilih digabung ke salinan UV dari titik 3D yang sama (sisi seam di seberangnya).
//   - Target = salinan yang TIDAK terpilih, yang paling dekat dengan sudut ini.
//     Ini meniru island statis Blender (opsi Midpoint mati).
//   - Kalau semua salinan ikut terpilih: rata-rata posisinya (meniru Midpoint).
// Belum ada: Use Limit (Alt+scroll), pratinjau modal, pindah island, dan Clear Seams otomatis.
// Memakai window.uvHelp (app_main/09.js, patch terakhir di patches.json).
(function () {
'use strict';
var EPS = 1e-5;

function H() { return window.uvHelp; }

// Peta: indeks vertex 3D -> daftar sudut [fi, k] yang memakainya
function petaSudut(poly) {
  var m = {};
  poly.faces.forEach(function (f, fi) {
    f.forEach(function (vi, k) { (m[vi] = m[vi] || []).push([fi, k]); });
  });
  return m;
}

function jarak(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

// Hitung target untuk setiap sudut terpilih. Tidak mengubah data.
function hitungStitch(h, poly) {
  var sel = h.uvSelKeys(poly);
  var terpilih = {};
  sel.forEach(function (x) { terpilih[x[0] + ':' + x[1]] = true; });
  var sudut = petaSudut(poly);
  var hasil = [];
  sel.forEach(function (x) {
    var fi = x[0], k = x[1];
    var vi = poly.faces[fi][k];
    var uvSaya = h.uvAt(poly, fi, k);
    var salinan = (sudut[vi] || []).filter(function (c) {
      return !(c[0] === fi && c[1] === k) && jarak(h.uvAt(poly, c[0], c[1]), uvSaya) > EPS;
    });
    if (!salinan.length) return;
    var luar = salinan.filter(function (c) { return !terpilih[c[0] + ':' + c[1]]; });
    var target;
    if (luar.length) {
      var dMin = Infinity;
      luar.forEach(function (c) {
        var p = h.uvAt(poly, c[0], c[1]), d = jarak(p, uvSaya);
        if (d < dMin) { dMin = d; target = p; }
      });
    } else {
      var su = uvSaya[0], sv = uvSaya[1];
      salinan.forEach(function (c) { var p = h.uvAt(poly, c[0], c[1]); su += p[0]; sv += p[1]; });
      var n = salinan.length + 1;
      target = [su / n, sv / n];
    }
    hasil.push({ fi: fi, k: k, uv: target });
  });
  return hasil;
}

// Jalankan Stitch pada seleksi UV sekarang. Mengembalikan jumlah sudut yang digeser.
function stitchSeleksi() {
  var h = H(), e = window.uvEd;
  if (!h || !e) return 0;
  var o = h.uvEditObj(); if (!o) return 0;
  var poly = h.getPoly(o);
  var hasil = hitungStitch(h, poly);
  if (!hasil.length) { h.showToast('Tidak ada titik yang bisa di-stitch'); return 0; }
  h.pushHistory('Stitch');
  hasil.forEach(function (x) {
    var arr = h.uvEnsure(poly, x.fi);
    arr[x.k] = [x.uv[0], x.uv[1]];
  });
  h.syncPolyToGeometry(o);
  h.drawUVPreview();
  h.showToast('Stitch: ' + hasil.length + ' titik');
  return hasil.length;
}

function pasangMenu() {
  var bar = document.getElementById('uv-menubar'); if (!bar) return false;
  if (bar.__stitchMenu) return true;
  var t = Array.prototype.find.call(bar.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'UV'; });
  if (!t || !t.nextElementSibling) return false;
  var drop = t.nextElementSibling;
  bar.__stitchMenu = true;
  var d = document.createElement('div');
  d.textContent = 'Stitch';
  d.style.cssText = 'padding:5px 10px;cursor:pointer;';
  d.addEventListener('click', function (ev) { ev.stopPropagation(); drop.style.display = 'none'; stitchSeleksi(); });
  drop.appendChild(d);
  return true;
}

// Untuk tes: jalankan Stitch dan hitung target tanpa mengubah data
window.uvStitchApi = {
  stitch: stitchSeleksi,
  hitung: function () {
    var h = H(), o = h && h.uvEditObj(); if (!o) return [];
    return hitungStitch(h, h.getPoly(o));
  }
};

var tries = 0;
(function tunggu() {
  if (pasangMenu()) return;
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

// ===== Tahap 3 UV: Snap Selection (UV > Snap), seperti Blender 3.4.1 UV_OT_snap_selected =====
// Acuan: source/blender/editors/uvedit/uvedit_ops.c (uv_snap_uvs_to_pixels, uv_snap_uvs_to_adjacent_unselected).
// Yang dibuat:
//   - Pixels: sudut terpilih dibulatkan ke grid pixel gambar UV. Tanpa gambar, pakai 256 px (IMG_SIZE_FALLBACK Blender).
//   - Adjacent Unselected: sudut terpilih pindah ke rata-rata sudut tak terpilih di vertex 3D yang sama.
// Cursor dan Cursor (Offset) memakai posisi kursor dari app_custom/26_uv_tools.js.
// Memakai window.uvHelp (app_main/09.js).
(function () {
'use strict';

function H() { return window.uvHelp; }

function ukuranGambar() {
  var e = window.uvEd, img = e && e.bg;
  if (img && img.complete && img.naturalWidth) return [img.naturalWidth, img.naturalHeight];
  return [256, 256];
}

function petaSudut(poly) {
  var m = {};
  poly.faces.forEach(function (f, fi) {
    f.forEach(function (vi, k) { (m[vi] = m[vi] || []).push([fi, k]); });
  });
  return m;
}

function terapkan(h, o, poly, hasil, label) {
  h.pushHistory(label);
  hasil.forEach(function (x) {
    var arr = h.uvEnsure(poly, x.fi);
    arr[x.k] = [x.uv[0], x.uv[1]];
  });
  h.syncPolyToGeometry(o);
  h.drawUVPreview();
  h.showToast(label + ': ' + hasil.length + ' sudut');
  return hasil.length;
}

// Ambil objek dan sudut terpilih, atau null dengan pesan
function ambilSeleksi(h) {
  var o = h.uvEditObj(); if (!o) return null;
  var poly = h.getPoly(o);
  var keys = h.uvSelKeys(poly);
  if (!keys.length) { h.showToast('Pilih UV dulu'); return null; }
  return { o: o, poly: poly, keys: keys };
}

// Snap ke pixel: bulatkan tiap sudut terpilih ke grid gambar
function snapPixels() {
  var h = H(); if (!h) return 0;
  var s = ambilSeleksi(h); if (!s) return 0;
  var ukuran = ukuranGambar(), w = ukuran[0], t = ukuran[1];
  var hasil = s.keys.map(function (x) {
    var uv = h.uvAt(s.poly, x[0], x[1]);
    return { fi: x[0], k: x[1], uv: [Math.round(uv[0] * w) / w, Math.round(uv[1] * t) / t] };
  });
  return terapkan(h, s.o, s.poly, hasil, 'Snap Pixel');
}

// Snap ke tetangga tak terpilih: sudut terpilih jadi rata-rata sudut tak terpilih di vertex 3D yang sama
function snapAdjacent() {
  var h = H(); if (!h) return 0;
  var s = ambilSeleksi(h); if (!s) return 0;
  var terpilih = {};
  s.keys.forEach(function (x) { terpilih[x[0] + ':' + x[1]] = true; });
  var sudut = petaSudut(s.poly);
  var hasil = [];
  s.keys.forEach(function (x) {
    var vi = s.poly.faces[x[0]][x[1]];
    var su = 0, sv = 0, n = 0;
    (sudut[vi] || []).forEach(function (c) {
      if (terpilih[c[0] + ':' + c[1]]) return;
      var p = h.uvAt(s.poly, c[0], c[1]); su += p[0]; sv += p[1]; n++;
    });
    if (n) hasil.push({ fi: x[0], k: x[1], uv: [su / n, sv / n] });
  });
  if (!hasil.length) { h.showToast('Tidak ada sudut tetangga yang tidak terpilih'); return 0; }
  return terapkan(h, s.o, s.poly, hasil, 'Snap Adjacent');
}

// Posisi kursor 2D (app_custom/26_uv_tools.js). Default Blender: 0.5, 0.5.
function kursorUV() {
  var t = window.uvToolApi;
  return t ? t.cursor() : [0.5, 0.5];
}

// Snap ke cursor: semua sudut terpilih pindah ke posisi kursor (sama dengan Blender)
function snapCursor() {
  var h = H(); if (!h) return 0;
  var s = ambilSeleksi(h); if (!s) return 0;
  var c = kursorUV();
  var hasil = s.keys.map(function (x) { return { fi: x[0], k: x[1], uv: [c[0], c[1]] }; });
  return terapkan(h, s.o, s.poly, hasil, 'Snap Cursor');
}

// Snap ke cursor (offset): seluruh seleksi digeser sehingga pusatnya ada di kursor. Pusat = median, default Blender.
function snapCursorOffset() {
  var h = H(); if (!h) return 0;
  var s = ambilSeleksi(h); if (!s) return 0;
  var c = kursorUV();
  var su = 0, sv = 0;
  s.keys.forEach(function (x) { var p = h.uvAt(s.poly, x[0], x[1]); su += p[0]; sv += p[1]; });
  var n = s.keys.length;
  var dx = c[0] - su / n, dy = c[1] - sv / n;
  var hasil = s.keys.map(function (x) {
    var p = h.uvAt(s.poly, x[0], x[1]);
    return { fi: x[0], k: x[1], uv: [p[0] + dx, p[1] + dy] };
  });
  return terapkan(h, s.o, s.poly, hasil, 'Snap Cursor (Offset)');
}

function pasangMenu() {
  var bar = document.getElementById('uv-menubar'); if (!bar) return false;
  if (bar.__snapMenu) return true;
  var t = Array.prototype.find.call(bar.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'UV'; });
  if (!t || !t.nextElementSibling) return false;
  var drop = t.nextElementSibling;
  bar.__snapMenu = true;
  [['Snap Pixel', snapPixels], ['Snap Adjacent', snapAdjacent], ['Snap Cursor', snapCursor], ['Snap Cursor Offset', snapCursorOffset]].forEach(function (it) {
    var d = document.createElement('div');
    d.textContent = it[0];
    d.style.cssText = 'padding:5px 10px;cursor:pointer;';
    d.addEventListener('click', function (ev) { ev.stopPropagation(); drop.style.display = 'none'; it[1](); });
    drop.appendChild(d);
  });
  return true;
}

// Untuk tes
window.uvSnapApi = { pixels: snapPixels, adjacent: snapAdjacent, cursor: snapCursor, cursorOffset: snapCursorOffset };

var tries = 0;
(function tunggu() {
  if (pasangMenu()) return;
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

// ===== Tahap 2c UV: Pin (sematkan sudut UV) =====
// Pin disimpan di model poly objek (poly.pins), jadi ikut bertahan saat UV diubah dan ikut riwayat undo/redo.
// Belum ada penyimpanan ke file: aplikasi ini belum menyimpan proyek ke file (seam juga belum).
// Menu UV > Pin dan Unpin mengubah sudut yang sedang terpilih.
// Sudut yang di-pin digambar titik merah lewat kanvas overlay di atas kanvas UV.
// Memakai window.uvHelp (app_main/09.js) dan window.uvEd.
(function () {
'use strict';
var ov = null;

function H() { return window.uvHelp; }
function E() { return window.uvEd; }

// Himpunan pin milik poly (dibuat kalau belum ada)
function himpunPin(poly) {
  if (!poly.pins) poly.pins = new Set();
  return poly.pins;
}

function ubahPin(flag) {
  var h = H(), e = E(); if (!h || !e) return;
  var o = h.uvEditObj(); if (!o) return;
  var poly = h.getPoly(o);
  var set = himpunPin(poly);
  var valid = [];
  e.sel.forEach(function (key) {
    var p = key.split(':').map(Number);
    if (!poly.faces[p[0]] || p[1] >= poly.faces[p[0]].length) return;
    valid.push(key);
  });
  if (!valid.length) return;
  h.pushHistory(flag ? 'Pin' : 'Unpin');
  valid.forEach(function (key) { if (flag) set.add(key); else set.delete(key); });
  h.drawUVPreview();
}

function pasangOverlay() {
  var canvas = document.getElementById('uv-preview-canvas');
  if (!canvas || !canvas.parentElement) return false;
  if (ov) return true;
  ov = document.createElement('canvas');
  ov.id = 'uv-pin-overlay';
  ov.style.cssText = 'position:absolute;pointer-events:none;z-index:4;';
  canvas.parentElement.appendChild(ov);
  return true;
}

function gambar() {
  var canvas = document.getElementById('uv-preview-canvas');
  var h = H(), e = E();
  if (!canvas || !ov || !h || !e) return;
  // Ikuti posisi dan ukuran kanvas UV
  ov.style.left = canvas.offsetLeft + 'px';
  ov.style.top = canvas.offsetTop + 'px';
  ov.style.width = canvas.clientWidth + 'px';
  ov.style.height = canvas.clientHeight + 'px';
  if (ov.width !== canvas.width || ov.height !== canvas.height) { ov.width = canvas.width; ov.height = canvas.height; }
  var ctx = ov.getContext('2d');
  ctx.clearRect(0, 0, ov.width, ov.height);
  var o = h.uvEditObj(); if (!o) return;
  var poly = h.getPoly(o);
  var set = poly.pins; if (!set || !set.size) return;
  var r = 4 * (window.devicePixelRatio || 1);
  ctx.fillStyle = '#ff4040'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1;
  set.forEach(function (key) {
    var p = key.split(':').map(Number);
    if (!poly.faces[p[0]] || p[1] >= poly.faces[p[0]].length) return;
    var uv = h.uvAt(poly, p[0], p[1]);
    var c = h.uvToCanvas(canvas, uv[0], uv[1]);
    ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });
}

function pasangMenu() {
  var bar = document.getElementById('uv-menubar'); if (!bar) return false;
  if (bar.__pinMenu) return true;
  var t = Array.prototype.find.call(bar.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'UV'; });
  if (!t || !t.nextElementSibling) return false;
  var drop = t.nextElementSibling;
  bar.__pinMenu = true;
  [['Pin', true], ['Unpin', false]].forEach(function (it) {
    var d = document.createElement('div');
    d.textContent = it[0];
    d.style.cssText = 'padding:5px 10px;cursor:pointer;';
    d.addEventListener('click', function (ev) { ev.stopPropagation(); drop.style.display = 'none'; ubahPin(it[1]); });
    drop.appendChild(d);
  });
  return true;
}

// Untuk tes: jumlah sudut yang di-pin pada objek terpilih
window.uvPinApi = {
  count: function () {
    var h = H(); var o = h && h.uvEditObj(); if (!o) return 0;
    var poly = h.getPoly(o); return poly.pins ? poly.pins.size : 0;
  },
  ubah: ubahPin
};

function loop() {
  try { gambar(); } catch (e) { /* overlay tidak boleh menghentikan app */ }
  requestAnimationFrame(loop);
}
var tries = 0;
(function tunggu() {
  var ok = pasangOverlay() && pasangMenu();
  if (ok) { loop(); return; }
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

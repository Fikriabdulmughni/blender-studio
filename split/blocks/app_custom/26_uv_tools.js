// ===== Tahap 3 UV: alat toolbar kiri (Kursor 2D, Geser, Catat, Sampel) =====
// Mengikuti UV Editor Blender 3.4.1. Belum ada: Transform (gizmo), dan Catat tidak disimpan ke file.
// Kursor 2D: ketuk atau seret untuk memindahkan kursor (default 0.5, 0.5, seperti Blender). Dipakai Snap Cursor.
// Geser: seret untuk memindahkan seleksi; ketuk tidak memilih apa pun.
// Catat: seret untuk menggambar coretan di kanvas. Coretan hilang saat halaman dimuat ulang.
// Sampel: ketuk untuk membaca warna pixel gambar latar di titik itu.
// Pilih (default) tetap seperti sebelumnya. Dua jari selalu untuk geser dan cubit.
// Memakai window.uvHelp (app_main/09.js) dan window.uvEd.
(function () {
'use strict';
var TOOLS = ['select', 'cursor', 'move', 'transform', 'annotate', 'sample'];
var tool = 'select';
var cursorUV = [0.5, 0.5];
var strokes = [];
var cur = null;
var ov = null;
var ptrs = new Set();
var gesture = false;
var press = null;

function H() { return window.uvHelp; }
function E() { return window.uvEd; }

function setTool(t) {
  tool = t;
  TOOLS.forEach(function (id) {
    var b = document.getElementById('uv-tool-' + id);
    if (b) b.style.background = (id === t) ? '#3d6fb5' : '#3a3a3a';
  });
  if (E()) E().drag = null;
  cur = null; press = null;
}

function titikCanvas(canvas, e) {
  var r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height];
}
function uvDariTitik(canvas, e) {
  var p = titikCanvas(canvas, e);
  return H().uvFromCanvas(canvas, p[0], p[1]);
}

// Sampel warna pixel gambar latar di koordinat UV (u, v). v = 0 di bawah, seperti Blender.
function sampelUV(u, v) {
  var h = H(), e = E();
  var img = e && e.bg;
  if (!img || !img.complete || !img.naturalWidth) { h.showToast('Tidak ada gambar untuk disampel'); return null; }
  var w = img.naturalWidth, t = img.naturalHeight;
  var x = Math.min(w - 1, Math.max(0, Math.floor(u * w)));
  var y = Math.min(t - 1, Math.max(0, Math.floor((1 - v) * t)));
  var c = document.createElement('canvas');
  c.width = w; c.height = t;
  var g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  var d;
  try { d = g.getImageData(x, y, 1, 1).data; } catch (err) { h.showToast('Gambar tidak bisa dibaca'); return null; }
  var hasil = [d[0], d[1], d[2], d[3]];
  h.showToast('RGBA ' + hasil.join(', '));
  return hasil;
}

function pasangOverlay() {
  var canvas = document.getElementById('uv-preview-canvas');
  if (!canvas || !canvas.parentElement) return false;
  if (ov) return true;
  ov = document.createElement('canvas');
  ov.id = 'uv-tools-overlay';
  ov.style.cssText = 'position:absolute;pointer-events:none;z-index:4;';
  canvas.parentElement.appendChild(ov);
  return true;
}

function gambar() {
  var canvas = document.getElementById('uv-preview-canvas');
  var h = H();
  if (!canvas || !ov || !h) return;
  ov.style.left = canvas.offsetLeft + 'px';
  ov.style.top = canvas.offsetTop + 'px';
  ov.style.width = canvas.clientWidth + 'px';
  ov.style.height = canvas.clientHeight + 'px';
  if (ov.width !== canvas.width || ov.height !== canvas.height) { ov.width = canvas.width; ov.height = canvas.height; }
  var ctx = ov.getContext('2d');
  var dpr = window.devicePixelRatio || 1;
  ctx.clearRect(0, 0, ov.width, ov.height);
  // Coretan catat
  ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 2 * dpr; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  strokes.concat(cur ? [cur] : []).forEach(function (s) {
    if (s.length < 2) return;
    ctx.beginPath();
    s.forEach(function (p, i) {
      var c = h.uvToCanvas(canvas, p[0], p[1]);
      if (i) ctx.lineTo(c[0], c[1]); else ctx.moveTo(c[0], c[1]);
    });
    ctx.stroke();
  });
  // Kursor 2D: lingkaran dengan garis silang
  var k = h.uvToCanvas(canvas, cursorUV[0], cursorUV[1]);
  var r = 8 * dpr;
  ctx.strokeStyle = '#111'; ctx.lineWidth = 3 * dpr;
  ctx.beginPath(); ctx.arc(k[0], k[1], r, 0, Math.PI * 2);
  ctx.moveTo(k[0] - r * 1.6, k[1]); ctx.lineTo(k[0] + r * 1.6, k[1]);
  ctx.moveTo(k[0], k[1] - r * 1.6); ctx.lineTo(k[0], k[1] + r * 1.6);
  ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2 * dpr;
  ctx.beginPath(); ctx.arc(k[0], k[1], r, 0, Math.PI * 2);
  ctx.moveTo(k[0] - r * 1.6, k[1]); ctx.lineTo(k[0] + r * 1.6, k[1]);
  ctx.moveTo(k[0], k[1] - r * 1.6); ctx.lineTo(k[0], k[1] + r * 1.6);
  ctx.stroke();
  // Gizmo Transform (app_custom/27_uv_transform.js)
  if (window.uvToolDraw) window.uvToolDraw(ctx, canvas, h, dpr);
}

function install() {
  var canvas = document.getElementById('uv-preview-canvas');
  if (!canvas || canvas.__uvTools || !H() || !E()) return false;
  canvas.__uvTools = true;
  var host = canvas.parentElement || canvas;

  host.addEventListener('pointerdown', function (ev) {
    if (ev.target !== canvas) return;
    ptrs.add(ev.pointerId);
    if (ptrs.size >= 2) { gesture = true; cur = null; press = null; return; }
    if (ev.button !== 0 || gesture || tool === 'select') return;
    press = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false };
    if (tool === 'cursor' || tool === 'annotate' || tool === 'sample') ev.stopPropagation();
    if (tool === 'cursor') cursorUV = uvDariTitik(canvas, ev);
    if (tool === 'annotate') cur = [uvDariTitik(canvas, ev)];
  }, true);

  host.addEventListener('pointermove', function (ev) {
    if (ev.target !== canvas) return;
    if (!press || press.id !== ev.pointerId || gesture || ptrs.size >= 2) return;
    if (Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 6) press.moved = true;
    if (tool === 'cursor') { cursorUV = uvDariTitik(canvas, ev); ev.stopPropagation(); }
    else if (tool === 'annotate') { if (cur) cur.push(uvDariTitik(canvas, ev)); ev.stopPropagation(); }
    else if (tool === 'sample') { ev.stopPropagation(); }
  }, true);

  host.addEventListener('pointerup', function (ev) {
    if (ev.target !== canvas) return;
    var dua = gesture;
    ptrs.delete(ev.pointerId);
    if (ptrs.size === 0) gesture = false;
    if (!press || press.id !== ev.pointerId) return;
    var p = press; press = null;
    if (dua) return;
    if (tool === 'annotate') {
      ev.stopPropagation();
      if (cur && cur.length > 1) strokes.push(cur);
      cur = null;
      return;
    }
    if (tool === 'cursor') { ev.stopPropagation(); return; }
    if (tool === 'sample') { ev.stopPropagation(); if (!p.moved) { var uv = uvDariTitik(canvas, ev); sampelUV(uv[0], uv[1]); } return; }
    if (tool === 'move') {
      // Ketuk saja tidak memilih apa pun. Seret tetap menggeser seleksi lewat kode bawaan.
      if (!p.moved) { ev.stopPropagation(); if (E()) E().drag = null; }
    }
  }, true);

  host.addEventListener('pointercancel', function (ev) {
    ptrs.delete(ev.pointerId);
    if (ptrs.size === 0) gesture = false;
    if (press && press.id === ev.pointerId) press = null;
    cur = null;
  }, true);
  return true;
}

function loop() {
  try { gambar(); } catch (e) { /* overlay tidak boleh menghentikan app */ }
  requestAnimationFrame(loop);
}

// Untuk tes dan untuk Snap Cursor (app_custom/24_uv_snap.js)
window.uvToolApi = {
  set: setTool,
  get: function () { return tool; },
  cursor: function () { return cursorUV.slice(); },
  setCursor: function (u, v) { cursorUV = [u, v]; },
  strokeCount: function () { return strokes.length; },
  sample: sampelUV
};

setTool('select');
var tries = 0;
(function tunggu() {
  var ok = pasangOverlay() && install();
  if (ok) { loop(); return; }
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

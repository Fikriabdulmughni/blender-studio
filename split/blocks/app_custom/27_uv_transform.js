// ===== Tahap 3 UV: alat Transform (gizmo kotak pembatas) =====
// Acuan: UV Editor Blender 3.4.1 (Transform: geser, skala, putar pada seleksi).
// Cara pakai pada alat Transform:
//   - Seret di dalam kotak  -> geser seleksi
//   - Seret di sudut kotak  -> skala seleksi (pusat = tengah kotak)
//   - Seret di luar kotak   -> putar seleksi (pusat = tengah kotak)
// Pusat memakai tengah kotak pembatas, bukan median seperti default Blender. Ini dicatat di laporan.
// Memakai window.uvHelp (app_main/09.js) dan window.uvToolApi (app_custom/26_uv_tools.js).
(function () {
'use strict';
var SUDUT_HIT = 14;   // jarak sentuh sudut, dalam px layar
var drag = null;      // { id, mode, p0, uv0, pusat, items, started, poly, o, canvas }
var ptrSet = new Set();

function H() { return window.uvHelp; }
function aktif() { return !!(window.uvToolApi && window.uvToolApi.get() === 'transform'); }

function titikCanvas(canvas, e) {
  var r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height];
}

// Seleksi sekarang: objek, poly, dan kunci sudut terpilih. null kalau kosong.
function ambilSeleksi() {
  var h = H(), o = h && h.uvEditObj(); if (!o) return null;
  var poly = h.getPoly(o);
  var keys = h.uvSelKeys(poly);
  if (!keys.length) return null;
  return { o: o, poly: poly, keys: keys };
}

// Kotak pembatas seleksi dalam UV
function kotakUV(h, poly, keys) {
  var a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  keys.forEach(function (k) {
    var p = h.uvAt(poly, k[0], k[1]);
    if (p[0] < a) a = p[0]; if (p[0] > b) b = p[0];
    if (p[1] < c) c = p[1]; if (p[1] > d) d = p[1];
  });
  return { minU: a, maxU: b, minV: c, maxV: d, cu: (a + b) / 2, cv: (c + d) / 2 };
}

// Empat sudut kotak dalam koordinat canvas: kiri-bawah, kanan-bawah, kanan-atas, kiri-atas (UV)
function sudutKanvas(canvas, h, k) {
  return [[k.minU, k.minV], [k.maxU, k.minV], [k.maxU, k.maxV], [k.minU, k.maxV]]
    .map(function (p) { return h.uvToCanvas(canvas, p[0], p[1]); });
}

function didalam(pts, p) {
  var a = 1e9, b = -1e9, c = 1e9, d = -1e9;
  pts.forEach(function (q) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); });
  return p[0] >= a && p[0] <= b && p[1] >= c && p[1] <= d;
}

function putar(du, dv, s, c, u, v) {
  return [c * u - s * v + du, s * u + c * v + dv];
}

// Gambar gizmo di atas kanvas UV. Dipanggil dari loop overlay 26_uv_tools.js.
window.uvToolDraw = function (ctx, canvas, h, dpr) {
  if (!aktif() || !h) return;
  var s = ambilSeleksi(); if (!s) return;
  var k = kotakUV(h, s.poly, s.keys);
  var pts = sudutKanvas(canvas, h, k);
  ctx.beginPath();
  pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
  ctx.closePath();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 3 * dpr; ctx.setLineDash([]); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2 * dpr; ctx.setLineDash([4 * dpr, 3 * dpr]); ctx.stroke();
  ctx.setLineDash([]);
  var t = 5 * dpr;
  pts.forEach(function (p) {
    ctx.fillStyle = '#fff'; ctx.fillRect(p[0] - t, p[1] - t, 2 * t, 2 * t);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2 * dpr; ctx.strokeRect(p[0] - t, p[1] - t, 2 * t, 2 * t);
  });
};

function pasangListener() {
  var canvas = document.getElementById('uv-preview-canvas');
  if (!canvas || canvas.__uvTransform || !H()) return !!canvas && !!H();
  canvas.__uvTransform = true;
  var host = canvas.parentElement || canvas;

  host.addEventListener('pointerdown', function (ev) {
    if (ev.target !== canvas) return;
    ptrSet.add(ev.pointerId);
    // Dua jari: batalkan seretan Transform, biarkan cubit/zoom bawaan
    if (ptrSet.size >= 2) {
      if (drag) { selesai(); }
      return;
    }
    if (!aktif() || ev.button !== 0) return;
    ev.stopPropagation();
    var s = ambilSeleksi();
    if (!s) { H().showToast('Pilih UV dulu'); return; }
    var h = H(), dpr = window.devicePixelRatio || 1;
    var p = titikCanvas(canvas, ev);
    var k = kotakUV(h, s.poly, s.keys);
    var pts = sudutKanvas(canvas, h, k);
    var dMin = 1e9;
    pts.forEach(function (q) { dMin = Math.min(dMin, Math.hypot(q[0] - p[0], q[1] - p[1])); });
    var mode;
    if (dMin <= SUDUT_HIT * dpr) mode = 'skala';
    else if (didalam(pts, p)) mode = 'geser';
    else mode = 'putar';
    drag = {
      id: ev.pointerId, mode: mode, p0: p,
      uv0: h.uvFromCanvas(canvas, p[0], p[1]),
      pusat: [k.cu, k.cv],
      items: s.keys.map(function (x) { return { fi: x[0], k: x[1], uv: h.uvAt(s.poly, x[0], x[1]) }; }),
      started: false, poly: s.poly, o: s.o, canvas: canvas, moved: false
    };
  }, true);

  host.addEventListener('pointermove', function (ev) {
    if (ev.target !== canvas) return;
    if (!drag || ev.pointerId !== drag.id) return;
    ev.stopPropagation();
    var h = H();
    var p = titikCanvas(canvas, ev);
    if (!drag.moved && Math.hypot(p[0] - drag.p0[0], p[1] - drag.p0[1]) < 3) return;
    drag.moved = true;
    if (!drag.started) { h.pushHistory('Transform'); drag.started = true; }
    var cur = h.uvFromCanvas(canvas, p[0], p[1]);
    var u0 = drag.uv0, pu = drag.pusat;
    var du = cur[0] - u0[0], dv = cur[1] - u0[1];
    var r0 = Math.hypot(u0[0] - pu[0], u0[1] - pu[1]), r1 = Math.hypot(cur[0] - pu[0], cur[1] - pu[1]);
    var f = r0 > 1e-6 ? Math.max(0.01, r1 / r0) : 1;
    var a0 = Math.atan2(u0[1] - pu[1], u0[0] - pu[0]), a1 = Math.atan2(cur[1] - pu[1], cur[0] - pu[0]);
    var da = a1 - a0, c = Math.cos(da), sn = Math.sin(da);
    drag.items.forEach(function (it) {
      var uv;
      if (drag.mode === 'geser') uv = [it.uv[0] + du, it.uv[1] + dv];
      else if (drag.mode === 'skala') uv = [pu[0] + (it.uv[0] - pu[0]) * f, pu[1] + (it.uv[1] - pu[1]) * f];
      else {
        var dx = it.uv[0] - pu[0], dy = it.uv[1] - pu[1];
        uv = [pu[0] + c * dx - sn * dy, pu[1] + sn * dx + c * dy];
      }
      var arr = h.uvEnsure(drag.poly, it.fi);
      arr[it.k] = [uv[0], uv[1]];
    });
    h.drawUVPreview();
  }, true);

  function selesai() {
    var d = drag; drag = null;
    if (!d) return;
    if (d.started) {
      H().syncPolyToGeometry(d.o);
      H().drawUVPreview();
      H().showToast('Transform: ' + d.mode);
    }
  }

  host.addEventListener('pointerup', function (ev) {
    if (ev.target !== canvas) return;
    ptrSet.delete(ev.pointerId);
    if (!drag || ev.pointerId !== drag.id) return;
    ev.stopPropagation();
    selesai();
  }, true);

  host.addEventListener('pointercancel', function (ev) {
    ptrSet.delete(ev.pointerId);
    if (drag && ev.pointerId === drag.id) selesai();
  }, true);
  return true;
}

// Untuk tes
window.uvTransformApi = {
  kotak: function () {
    var s = ambilSeleksi(); if (!s) return null;
    return kotakUV(H(), s.poly, s.keys);
  },
  sudutUV: function () {
    var s = ambilSeleksi(); if (!s) return null;
    return s.keys.map(function (x) { return H().uvAt(s.poly, x[0], x[1]); });
  }
};

var tries = 0;
(function tunggu() {
  if (pasangListener()) return;
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

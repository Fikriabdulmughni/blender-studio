// ===== Mode Mask di panel UV (Issue #43), slice 1 =====
// Meniru mode Mask Blender (SI_MODE_MASK). Slice 1: satu spline tertutup tanpa handle bezier.
// Klik di kanvas UV untuk menambah titik. Tombol Tutup menutup spline, Hapus menghapus semuanya.
// Area di dalam spline (even-odd) mengalikan kekuatan kuas Texture Paint, mirip stensil.
(function (root) {
  'use strict';
  var titik = [];       // titik spline dalam UV (0..1)
  var tertutup = false; // spline sudah ditutup
  var aktif = false;    // mode Mask dipilih di dropdown panel UV
  var WARNA = '#ffaf29';

  function canvasUV() { return document.getElementById('uv-preview-canvas'); }

  function titikDariEvent(e) {
    var c = canvasUV();
    if (!c || !root.uvHelp) return null;
    var rect = c.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (c.width / rect.width);
    var y = (e.clientY - rect.top) * (c.height / rect.height);
    return root.uvHelp.uvFromCanvas(c, x, y);
  }

  // Gambar ulang kanvas UV, lalu gambar spline di atasnya
  function gambar() {
    var c = canvasUV();
    if (!c || !root.uvHelp) return;
    root.uvHelp.drawUVPreview();
    if (!titik.length) return;
    var ctx = c.getContext('2d');
    ctx.save();
    ctx.strokeStyle = WARNA; ctx.fillStyle = WARNA; ctx.lineWidth = 2;
    ctx.beginPath();
    titik.forEach(function (p, i) {
      var q = root.uvHelp.uvToCanvas(c, p[0], p[1]);
      if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
    });
    if (tertutup) ctx.closePath();
    ctx.stroke();
    titik.forEach(function (p) {
      var q = root.uvHelp.uvToCanvas(c, p[0], p[1]);
      ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // Titik (u,v) di dalam spline? Aturan even-odd (ray casting)
  function dalam(u, v) {
    var masuk = false, n = titik.length;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var xi = titik[i][0], yi = titik[i][1], xj = titik[j][0], yj = titik[j][1];
      if (((yi > v) !== (yj > v)) && (u < (xj - xi) * (v - yi) / (yj - yi) + xi)) masuk = !masuk;
    }
    return masuk;
  }

  // Raster mask ke ukuran kanvas paint: 1 di dalam, 0 di luar. Sumbu sama dengan sapu() di 30_texture_paint.js
  function raster(W, H) {
    if (!tertutup || titik.length < 3) return null;
    var r = new Float32Array(W * H);
    for (var py = 0; py < H; py++) {
      for (var px = 0; px < W; px++) {
        if (dalam((px + 0.5) / W, 1 - (py + 0.5) / H)) r[py * W + px] = 1;
      }
    }
    return r;
  }

  function tambahTitik(u, v) {
    if (tertutup) return;
    titik.push([u, v]);
    gambar();
  }
  function tutup() {
    if (titik.length < 3) return;
    tertutup = true;
    gambar();
  }
  function hapus() {
    titik = []; tertutup = false;
    gambar();
  }

  root.studioTextureMask = {
    raster: raster,
    addPoint: tambahTitik,
    close: tutup,
    clear: hapus,
    isClosed: function () { return tertutup; },
    points: function () { return titik.slice(); }
  };

  // Pasang setelah dropdown mode panel UV ada (dibuat 30_texture_paint.js)
  function pasang() {
    var pilih = document.getElementById('uv-mode-select');
    var menubar = document.getElementById('uv-menubar');
    var c = canvasUV();
    if (!pilih || !menubar || !c || !root.uvHelp) return false;

    var opsi = pilih.querySelector('option[value="mask"]');
    if (opsi) { opsi.disabled = false; opsi.textContent = 'Mask'; }

    var grup = document.createElement('span');
    grup.id = 'uv-mask-tools';
    grup.style.cssText = 'display:none;gap:4px;margin-left:6px;';
    var bTutup = document.createElement('button');
    bTutup.textContent = 'Tutup'; bTutup.className = 'ctx-pill-btn';
    bTutup.addEventListener('click', tutup);
    var bHapus = document.createElement('button');
    bHapus.textContent = 'Hapus'; bHapus.className = 'ctx-pill-btn';
    bHapus.addEventListener('click', hapus);
    grup.appendChild(bTutup); grup.appendChild(bHapus);
    menubar.appendChild(grup);

    pilih.addEventListener('change', function () {
      aktif = pilih.value === 'mask';
      grup.style.display = aktif ? 'inline-flex' : 'none';
      gambar();
    });

    c.parentElement.addEventListener('pointerdown', function (e) {
      if (!aktif || e.button !== 0) return;
      e.stopImmediatePropagation();
      var t = titikDariEvent(e);
      if (t) tambahTitik(t[0], t[1]);
    }, true);
    return true;
  }

  var tries = 0;
  var timer = setInterval(function () {
    if (pasang() || ++tries > 120) clearInterval(timer);
  }, 250);
})(typeof window !== 'undefined' ? window : globalThis);

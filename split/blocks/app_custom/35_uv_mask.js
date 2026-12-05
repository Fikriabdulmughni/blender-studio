// ===== Mode Mask di panel UV (Issue #43) =====
// Meniru mode Mask Blender (SI_MODE_MASK). Satu spline dengan titik bezier.
// Klik di kanvas UV menambah titik. Drag saat menambah titik membuat handle (simetris, seperti
// handle sejajar Blender). Tombol Tutup menutup spline, Hapus menghapus semuanya.
// Area di dalam spline (even-odd) mengalikan kekuatan kuas Texture Paint, mirip stensil.
(function (root) {
  'use strict';
  var titik = [];       // {p:[u,v], hi:[u,v], ho:[u,v]} dalam UV (0..1); hi = handle masuk, ho = handle keluar
  var tertutup = false; // spline sudah ditutup
  var aktif = false;    // mode Mask dipilih di dropdown panel UV
  var seret = null;     // titik yang sedang di-drag untuk membuat handle
  var WARNA = '#ffaf29';
  var LANGKAH = 16;     // sampel per segmen bezier

  function canvasUV() { return document.getElementById('uv-preview-canvas'); }

  function uvDariEvent(e) {
    var c = canvasUV();
    if (!c || !root.uvHelp) return null;
    var rect = c.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (c.width / rect.width);
    var y = (e.clientY - rect.top) * (c.height / rect.height);
    return root.uvHelp.uvFromCanvas(c, x, y);
  }

  // Sampel spline menjadi polyline UV. Segmen bezier kubik: p_i -> ho_i, hi_{i+1} -> p_{i+1}
  function sampel() {
    var n = titik.length, out = [];
    if (n < 2) return n ? [titik[0].p] : out;
    var segs = tertutup ? n : n - 1;
    for (var s = 0; s < segs; s++) {
      var a = titik[s], b = titik[(s + 1) % n];
      for (var k = 0; k < LANGKAH; k++) {
        var t = k / LANGKAH, mt = 1 - t;
        var b0 = mt * mt * mt, b1 = 3 * mt * mt * t, b2 = 3 * mt * t * t, b3 = t * t * t;
        out.push([
          b0 * a.p[0] + b1 * a.ho[0] + b2 * b.hi[0] + b3 * b.p[0],
          b0 * a.p[1] + b1 * a.ho[1] + b2 * b.hi[1] + b3 * b.p[1]
        ]);
      }
    }
    if (!tertutup) out.push(titik[n - 1].p);
    return out;
  }

  // Gambar ulang kanvas UV, lalu gambar kurva, titik, dan handle di atasnya
  function gambar() {
    var c = canvasUV();
    if (!c || !root.uvHelp) return;
    root.uvHelp.drawUVPreview();
    if (!titik.length) return;
    var ctx = c.getContext('2d');
    ctx.save();
    ctx.strokeStyle = WARNA; ctx.fillStyle = WARNA; ctx.lineWidth = 2;
    var pts = sampel();
    ctx.beginPath();
    pts.forEach(function (p, i) {
      var q = root.uvHelp.uvToCanvas(c, p[0], p[1]);
      if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
    });
    if (tertutup) ctx.closePath();
    ctx.stroke();
    titik.forEach(function (t) {
      var q = root.uvHelp.uvToCanvas(c, t.p[0], t.p[1]);
      ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, Math.PI * 2); ctx.fill();
      if (t.ho[0] !== t.p[0] || t.ho[1] !== t.p[1]) {
        ctx.lineWidth = 1;
        [t.hi, t.ho].forEach(function (h) {
          var hq = root.uvHelp.uvToCanvas(c, h[0], h[1]);
          ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(hq[0], hq[1]); ctx.stroke();
          ctx.beginPath(); ctx.arc(hq[0], hq[1], 3, 0, Math.PI * 2); ctx.fill();
        });
        ctx.lineWidth = 2;
      }
    });
    ctx.restore();
  }

  // Titik (u,v) di dalam spline? Aturan even-odd (ray casting) pada polyline hasil sampel
  function dalam(poligon, u, v) {
    var masuk = false, n = poligon.length;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var xi = poligon[i][0], yi = poligon[i][1], xj = poligon[j][0], yj = poligon[j][1];
      if (((yi > v) !== (yj > v)) && (u < (xj - xi) * (v - yi) / (yj - yi) + xi)) masuk = !masuk;
    }
    return masuk;
  }

  // Raster mask ke ukuran kanvas paint: 1 di dalam, 0 di luar. Sumbu sama dengan sapu() di 30_texture_paint.js
  function raster(W, H) {
    if (!tertutup || titik.length < 3) return null;
    var poligon = sampel();
    var r = new Float32Array(W * H);
    for (var py = 0; py < H; py++) {
      for (var px = 0; px < W; px++) {
        if (dalam(poligon, (px + 0.5) / W, 1 - (py + 0.5) / H)) r[py * W + px] = 1;
      }
    }
    return r;
  }

  // Tambah titik. Handle awal nol (lurus); drag mengatur handle keluar, handle masuk dicerminkan
  function tambahTitik(u, v) {
    if (tertutup) return null;
    var t = { p: [u, v], hi: [u, v], ho: [u, v] };
    titik.push(t);
    gambar();
    return t;
  }
  // Titik dengan handle eksplisit (dipakai uji dan drag)
  function tambahTitikBezier(p, hi, ho) {
    if (tertutup) return;
    titik.push({ p: p, hi: hi, ho: ho });
    gambar();
  }
  function aturHandle(t, u, v) {
    t.ho = [u, v];
    t.hi = [2 * t.p[0] - u, 2 * t.p[1] - v];
  }
  function tutup() {
    if (titik.length < 3) return;
    tertutup = true;
    gambar();
  }
  function hapus() {
    titik = []; tertutup = false; seret = null;
    gambar();
  }

  root.studioTextureMask = {
    raster: raster,
    addPoint: function (u, v) { tambahTitik(u, v); },
    addBezierPoint: tambahTitikBezier,
    close: tutup,
    clear: hapus,
    isClosed: function () { return tertutup; },
    points: function () { return titik.map(function (t) { return t.p.slice(); }); },
    handles: function () { return titik.map(function (t) { return { hi: t.hi.slice(), ho: t.ho.slice() }; }); },
    samples: sampel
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
      var u = uvDariEvent(e);
      if (!u) return;
      seret = tambahTitik(u[0], u[1]);
    }, true);
    c.parentElement.addEventListener('pointermove', function (e) {
      if (!aktif || !seret) return;
      e.stopImmediatePropagation();
      var u = uvDariEvent(e);
      if (!u) return;
      aturHandle(seret, u[0], u[1]);
      gambar();
    }, true);
    var lepas = function (e) {
      if (!aktif || !seret) return;
      e.stopImmediatePropagation();
      seret = null;
    };
    c.parentElement.addEventListener('pointerup', lepas, true);
    c.parentElement.addEventListener('pointercancel', lepas, true);
    return true;
  }

  var tries = 0;
  var timer = setInterval(function () {
    if (pasang() || ++tries > 120) clearInterval(timer);
  }, 250);
})(typeof window !== 'undefined' ? window : globalThis);

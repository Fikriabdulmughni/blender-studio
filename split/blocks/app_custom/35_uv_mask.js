// ===== Mode Mask di panel UV (Issue #43) =====
// Meniru mode Mask Blender (SI_MODE_MASK). Tiap layer punya satu spline dengan titik bezier.
// Klik di kanvas UV menambah titik. Drag saat menambah titik membuat handle (simetris, seperti
// handle sejajar Blender). Tombol Tutup menutup spline, Hapus menghapus spline layer aktif.
// Area di dalam spline (even-odd) mengalikan kekuatan kuas Texture Paint, mirip stensil.
// Layer blend (MaskLayer.blend di DNA_mask_types.h): tiap layer punya blend, alpha, dan invert.
// Layer digabung berurutan seperti BKE_maskrasterize (mask_rasterize.c): nilai awal 0, di-clamp 0..1 per layer.
// Feather (MSK-2): tiap titik punya lebar feather w (satuan UV, >= 0) ke arah luar spline. Nilai turun linear dari 1 di
// tepi spline ke 0 pada jarak w, lalu dibentuk falloff layer (Smooth/Sphere/Root/Sharp/Linear/Inverse Square).
// Bobot antartitik diinterpolasi ease (default weight_interp Blender). Feather ke dalam (bobot negatif) belum ada.
(function (root) {
  'use strict';
  // Urutan sama dengan enum MASK_BLEND_* di Blender 3.4.1 (indeks = nilai enum)
  var BLEND = ['Add', 'Subtract', 'Lighten', 'Darken', 'Multiply', 'Replace', 'Difference', 'Merge Add', 'Merge Subtract'];
  var B_REPLACE = 5;
  var B_MERGE_ADD = 7;  // bawaan layer baru di Blender (BKE_mask_layer_new)
  // Urutan sama dengan PROP_* di DNA_scene_types.h; Blender tidak memakai Constant/Random untuk falloff mask
  var FALLOFF = [
    { n: 'Smooth', v: 0 }, { n: 'Sphere', v: 1 }, { n: 'Root', v: 2 },
    { n: 'Sharp', v: 3 }, { n: 'Linear', v: 4 }, { n: 'Inverse Square', v: 7 }
  ];
  var layers = [];      // {titik, tertutup, blend, alpha, invert}; titik = [{p:[u,v], hi:[u,v], ho:[u,v]}] dalam UV 0..1
  var idx = 0;          // layer aktif
  var aktif = false;    // mode Mask dipilih di dropdown panel UV
  var seret = null;     // titik yang sedang di-drag untuk membuat handle
  var WARNA = '#ffaf29';
  var LANGKAH = 16;     // sampel per segmen bezier
  var ui = null;        // elemen kontrol layer, diisi pasang()

  function layerBaru() {
    return { titik: [], tertutup: false, blend: B_MERGE_ADD, alpha: 1, invert: false, falloff: 0 };
  }
  layers.push(layerBaru());
  function L() { return layers[idx]; }

  function canvasUV() { return document.getElementById('uv-preview-canvas'); }

  function uvDariEvent(e) {
    var c = canvasUV();
    if (!c || !root.uvHelp) return null;
    var rect = c.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (c.width / rect.width);
    var y = (e.clientY - rect.top) * (c.height / rect.height);
    return root.uvHelp.uvFromCanvas(c, x, y);
  }

  // Sampel spline sebuah layer menjadi polyline UV. Segmen bezier kubik: p_i -> ho_i, hi_{i+1} -> p_{i+1}
  // Argumen ws (opsional): array diisi lebar feather per sampel, sejajar dengan hasil
  function sampel(lay, ws) {
    lay = lay || L();
    var tt = lay.titik, n = tt.length, out = [];
    if (n < 2) { if (n && ws) ws.push(tt[0].w || 0); return n ? [tt[0].p] : out; }
    var segs = lay.tertutup ? n : n - 1;
    for (var s = 0; s < segs; s++) {
      var a = tt[s], b = tt[(s + 1) % n];
      for (var k = 0; k < LANGKAH; k++) {
        var t = k / LANGKAH, mt = 1 - t;
        var b0 = mt * mt * mt, b1 = 3 * mt * mt * t, b2 = 3 * mt * t * t, b3 = t * t * t;
        if (ws) ws.push((a.w || 0) + ((b.w || 0) - (a.w || 0)) * (3 * t * t - 2 * t * t * t));
        out.push([
          b0 * a.p[0] + b1 * a.ho[0] + b2 * b.hi[0] + b3 * b.p[0],
          b0 * a.p[1] + b1 * a.ho[1] + b2 * b.hi[1] + b3 * b.p[1]
        ]);
      }
    }
    if (!lay.tertutup) { out.push(tt[n - 1].p); if (ws) ws.push(tt[n - 1].w || 0); }
    return out;
  }

  // Gambar ulang kanvas UV, lalu gambar kurva semua layer; titik dan handle hanya untuk layer aktif
  function gambar() {
    var c = canvasUV();
    if (!c || !root.uvHelp) return;
    root.uvHelp.drawUVPreview();
    var ctx = c.getContext('2d');
    ctx.save();
    ctx.strokeStyle = WARNA; ctx.fillStyle = WARNA; ctx.lineWidth = 2;
    layers.forEach(function (lay, li) {
      if (!lay.titik.length) return;
      ctx.globalAlpha = li === idx ? 1 : 0.45;
      var pts = sampel(lay);
      ctx.beginPath();
      pts.forEach(function (p, i) {
        var q = root.uvHelp.uvToCanvas(c, p[0], p[1]);
        if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
      });
      if (lay.tertutup) ctx.closePath();
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    L().titik.forEach(function (t) {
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

  // Gabungkan satu layer ke nilai sebelumnya. Rumus mengikuti mask_rasterize.c (Blender 3.4.1).
  function gabung(nilai, vl, lay) {
    if (lay.blend !== B_REPLACE) vl *= lay.alpha;
    if (lay.invert) vl = 1 - vl;
    switch (lay.blend) {
      case 7: nilai += vl * (1 - nilai); break;        // Merge Add
      case 8: nilai -= vl * nilai; break;              // Merge Subtract
      case 0: nilai += vl; break;                      // Add
      case 1: nilai -= vl; break;                      // Subtract
      case 2: nilai = Math.max(nilai, vl); break;      // Lighten
      case 3: nilai = Math.min(nilai, vl); break;      // Darken
      case 4: nilai *= vl; break;                      // Multiply
      case 5: nilai = nilai * (1 - lay.alpha) + vl * lay.alpha; break; // Replace
      case 6: nilai = Math.abs(nilai - vl); break;     // Difference
      default: nilai += vl;
    }
    return nilai < 0 ? 0 : (nilai > 1 ? 1 : nilai);
  }

  // Bentuk nilai feather linear (0..1) dengan falloff layer. Rumus dari mask_rasterize.c (Blender 3.4.1)
  function falloff(x, mode) {
    switch (mode) {
      case 0: return 3 * x * x - 2 * x * x * x;      // Smooth
      case 1: return Math.sqrt(2 * x - x * x);       // Sphere
      case 2: return Math.sqrt(x);                   // Root
      case 3: return x * x;                          // Sharp
      case 7: return x * (2 - x);                    // Inverse Square
      default: return x;                             // Linear
    }
  }

  // Siapkan layer untuk raster: polyline, bobot feather per sampel, dan kotak batas yang diperluas feather
  function siapkan(lay) {
    var ws = [], poli = sampel(lay, ws), n = poli.length, mx = 0;
    var x0 = 9, y0 = 9, x1 = -9, y1 = -9;
    for (var i = 0; i < n; i++) {
      if (ws[i] > mx) mx = ws[i];
      if (poli[i][0] < x0) x0 = poli[i][0]; if (poli[i][0] > x1) x1 = poli[i][0];
      if (poli[i][1] < y0) y0 = poli[i][1]; if (poli[i][1] > y1) y1 = poli[i][1];
    }
    return { poli: poli, ws: ws, mx: mx, x0: x0 - mx, y0: y0 - mx, x1: x1 + mx, y1: y1 + mx, falloff: lay.falloff };
  }

  // Nilai feather di luar spline: maks dari (1 - jarak/lebar) atas semua sisi, lebar diinterpolasi ke titik terdekat
  function feather(P, u, v) {
    if (P.mx <= 0 || u < P.x0 || u > P.x1 || v < P.y0 || v > P.y1) return 0;
    var poli = P.poli, ws = P.ws, n = poli.length, best = 0;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var ax = poli[j][0], ay = poli[j][1], bx = poli[i][0], by = poli[i][1];
      var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      var t = l2 > 0 ? ((u - ax) * dx + (v - ay) * dy) / l2 : 0;
      t = t < 0 ? 0 : (t > 1 ? 1 : t);
      var w = ws[j] + (ws[i] - ws[j]) * t;
      if (w <= 0) continue;
      var ex = u - (ax + dx * t), ey = v - (ay + dy * t);
      var d = Math.sqrt(ex * ex + ey * ey);
      if (d < w) { var f = 1 - d / w; if (f > best) best = f; }
    }
    return best > 0 ? falloff(best, P.falloff) : 0;
  }

  // Raster mask ke ukuran kanvas paint, nilai 0..1. Sumbu sama dengan sapu() di 30_texture_paint.js.
  // Layer yang belum tertutup (kurang dari 3 titik) dilewati. Tidak ada layer tertutup: null.
  function raster(W, H) {
    var pakai = layers.filter(function (lay) { return lay.tertutup && lay.titik.length >= 3; });
    if (!pakai.length) return null;
    var P = pakai.map(siapkan);
    var r = new Float32Array(W * H);
    for (var py = 0; py < H; py++) {
      var v = 1 - (py + 0.5) / H;
      for (var px = 0; px < W; px++) {
        var u = (px + 0.5) / W, nilai = 0;
        for (var li = 0; li < pakai.length; li++) {
          var vl = dalam(P[li].poli, u, v) ? 1 : feather(P[li], u, v);
          nilai = gabung(nilai, vl, pakai[li]);
        }
        r[py * W + px] = nilai;
      }
    }
    return r;
  }

  // Tambah titik. Handle awal nol (lurus); drag mengatur handle keluar, handle masuk dicerminkan
  function tambahTitik(u, v) {
    if (L().tertutup) return null;
    var t = { p: [u, v], hi: [u, v], ho: [u, v], w: 0 };
    L().titik.push(t);
    gambar();
    return t;
  }
  // Titik dengan handle eksplisit (dipakai uji dan drag)
  function tambahTitikBezier(p, hi, ho) {
    if (L().tertutup) return;
    L().titik.push({ p: p, hi: hi, ho: ho, w: 0 });
    gambar();
  }
  function aturHandle(t, u, v) {
    t.ho = [u, v];
    t.hi = [2 * t.p[0] - u, 2 * t.p[1] - v];
  }
  function tutup() {
    if (L().titik.length < 3) return;
    L().tertutup = true;
    gambar();
  }
  // Hapus spline layer aktif (blend, alpha, invert layer dipertahankan)
  function hapus() {
    L().titik = []; L().tertutup = false; seret = null;
    gambar();
  }

  function segarkanUI() {
    if (!ui) return;
    var opsi = '';
    layers.forEach(function (lay, i) {
      opsi += '<option value="' + i + '">Layer ' + (i + 1) + '</option>';
    });
    ui.layer.innerHTML = opsi;
    ui.layer.value = String(idx);
    ui.blend.value = String(L().blend);
    ui.alpha.value = String(L().alpha);
    ui.invert.checked = !!L().invert;
    ui.falloff.value = String(L().falloff);
    var tt = L().titik, w0 = tt.length ? (tt[0].w || 0) : 0;
    ui.feather.value = String(Math.round(w0 * 1000) / 1000);
  }
  function tambahLayer() {
    layers.push(layerBaru());
    idx = layers.length - 1;
    seret = null;
    segarkanUI(); gambar();
  }
  function pilihLayer(i) {
    if (i < 0 || i >= layers.length) return;
    idx = i; seret = null;
    segarkanUI(); gambar();
  }
  function aturBlend(b) { L().blend = b; segarkanUI(); }
  function aturAlpha(a) { L().alpha = Math.max(0, Math.min(1, a)); segarkanUI(); }
  function aturInvert(v) { L().invert = !!v; segarkanUI(); }
  function aturFalloff(f) { L().falloff = f; segarkanUI(); }
  // Lebar feather satu titik (indeks) atau semua titik layer aktif (tanpa indeks), satuan UV, minimum 0
  function aturFeather(w, i) {
    w = Math.max(0, +w || 0);
    var tt = L().titik;
    if (i === undefined) tt.forEach(function (t) { t.w = w; });
    else if (tt[i]) tt[i].w = w;
    segarkanUI();
  }

  root.studioTextureMask = {
    raster: raster,
    addPoint: function (u, v) { tambahTitik(u, v); },
    addBezierPoint: tambahTitikBezier,
    close: tutup,
    clear: hapus,
    isClosed: function () { return L().tertutup; },
    points: function () { return L().titik.map(function (t) { return t.p.slice(); }); },
    handles: function () { return L().titik.map(function (t) { return { hi: t.hi.slice(), ho: t.ho.slice() }; }); },
    samples: function () { return sampel(); },
    blendNames: BLEND.slice(),
    addLayer: tambahLayer,
    setLayer: pilihLayer,
    layerCount: function () { return layers.length; },
    activeLayer: function () { return idx; },
    setBlend: aturBlend,
    setAlpha: aturAlpha,
    setInvert: aturInvert,
    setFalloff: aturFalloff,
    setFeather: aturFeather,
    falloffNames: FALLOFF.map(function (f) { return f.n; }),
    layerInfo: function () {
      return layers.map(function (lay) {
        return { blend: lay.blend, alpha: lay.alpha, invert: lay.invert, falloff: lay.falloff, closed: lay.tertutup, points: lay.titik.length, feather: lay.titik.map(function (t) { return t.w || 0; }) };
      });
    }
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
    grup.style.cssText = 'display:none;gap:4px;margin-left:6px;align-items:center;flex-wrap:wrap;';
    function tombol(teks, fn) {
      var b = document.createElement('button');
      b.textContent = teks; b.className = 'ctx-pill-btn';
      b.addEventListener('click', fn);
      return b;
    }
    var selLayer = document.createElement('select');
    selLayer.id = 'uv-mask-layer';
    selLayer.addEventListener('change', function () { pilihLayer(parseInt(selLayer.value, 10)); });
    var selBlend = document.createElement('select');
    selBlend.id = 'uv-mask-blend';
    BLEND.forEach(function (nama, i) {
      var o = document.createElement('option');
      o.value = String(i); o.textContent = nama; selBlend.appendChild(o);
    });
    selBlend.addEventListener('change', function () { aturBlend(parseInt(selBlend.value, 10)); });
    var inAlpha = document.createElement('input');
    inAlpha.id = 'uv-mask-alpha'; inAlpha.type = 'number';
    inAlpha.min = '0'; inAlpha.max = '1'; inAlpha.step = '0.1';
    inAlpha.style.width = '52px'; inAlpha.title = 'Alpha layer';
    inAlpha.addEventListener('change', function () {
      var a = parseFloat(inAlpha.value);
      aturAlpha(isNaN(a) ? 1 : a);
    });
    var lbl = document.createElement('label');
    lbl.style.cssText = 'display:inline-flex;align-items:center;gap:2px;';
    var cbInv = document.createElement('input');
    cbInv.id = 'uv-mask-invert'; cbInv.type = 'checkbox';
    cbInv.addEventListener('change', function () { aturInvert(cbInv.checked); });
    lbl.appendChild(cbInv); lbl.appendChild(document.createTextNode('Inv'));

    var inFeather = document.createElement('input');
    inFeather.id = 'uv-mask-feather'; inFeather.type = 'number';
    inFeather.min = '0'; inFeather.max = '0.5'; inFeather.step = '0.01';
    inFeather.style.width = '56px'; inFeather.title = 'Feather (satuan UV, semua titik layer)';
    inFeather.addEventListener('change', function () {
      var w = parseFloat(inFeather.value);
      aturFeather(isNaN(w) ? 0 : w);
    });
    var selFall = document.createElement('select');
    selFall.id = 'uv-mask-falloff'; selFall.title = 'Falloff feather';
    FALLOFF.forEach(function (f) {
      var o = document.createElement('option');
      o.value = String(f.v); o.textContent = f.n; selFall.appendChild(o);
    });
    selFall.addEventListener('change', function () { aturFalloff(parseInt(selFall.value, 10)); });

    grup.appendChild(tombol('Tutup', tutup));
    grup.appendChild(tombol('Hapus', hapus));
    grup.appendChild(selLayer);
    grup.appendChild(tombol('+ Layer', tambahLayer));
    grup.appendChild(selBlend);
    grup.appendChild(inAlpha);
    grup.appendChild(lbl);
    grup.appendChild(inFeather);
    grup.appendChild(selFall);
    menubar.appendChild(grup);
    ui = { layer: selLayer, blend: selBlend, alpha: inAlpha, invert: cbInv, feather: inFeather, falloff: selFall };
    segarkanUI();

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

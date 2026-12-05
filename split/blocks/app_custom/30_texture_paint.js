// ===== Texture Paint (Issue #43), slice 1 sampai 10 =====
// Mode "Texture Paint" di header viewport. Kuas Draw di UV mesh objek terpilih:
// warna, radius, strength, dan blend dari bar kecil. Sapuan langsung terlihat di viewport.
// Meniru Blender 3.4.1 (paint_image_proj.c, paint_stroke.c, imbuf/intern/rectop.c):
//   - falloff smooth 3p^2 - 2p^3, p = 1 - jarak/radius
//   - tanpa akumulasi: mask tiap piksel = maksimum selama satu goresan
//   - hasil = lerp(awal, blend(awal, warna), mask)
//   - blend: Mix, Darken, Lighten, Multiply, Screen, Add, Subtract, Difference (IMB_BLEND_*)
//   - spacing 10% dari diameter (radius * 10 / 50)
// Slice 5: gambar langsung di gambar UV. Slice 6-7: dropdown mode dan kolom alat di panel UV.
// Slice 8: blend mode untuk kuas Draw.
// Slice 9: blend Erase Alpha dan Add Alpha. Rumus alpha sama dengan blend_color_erase_alpha_byte
//   dan blend_color_add_alpha_byte (blenlib/intern/math_color_blend_inline.c, Blender 3.4.1).
// Slice 10: kuas stensil. Gambar mask diunggah dari bar, dipetakan tetap ke seluruh kanvas (seperti
//   MTEX_MAP_MODE_STENCIL di paint_image_2d.c). Nilai luminans * alpha mask mengalikan kekuatan dab.
// Bar: ikon brush diambil dari repo Blender 3.4.1 saat runtime (butuh internet).
// Ctrl+Z membatalkan goresan terakhir (maks 10 langkah per objek), baik di viewport maupun di UV Editor.
// Mask spline dari 35_uv_mask.js (mode Mask panel UV) ikut mengalikan kekuatan kuas.
// Belum ada (lihat Issue #43): mask spline dengan handle bezier, feather, dan layer blend Blender.
(function (root) {
  'use strict';
  var bar = null;
  var BATAS_UNDO = 10;
  var SPACING = 10 / 50;   // persen dari diameter, sama dengan default Blender
  var goresan = null;      // state satu goresan aktif
  var stensilImg = null;   // gambar stensil dari bar (null = tanpa stensil)
  var IKON_BASE = 'https://raw.githubusercontent.com/blender/blender/v3.4.1/release/datafiles/brushicons/';
  var KUAS = [
    { id: 'draw',   label: 'Draw',   img: 'draw.png',   aktif: true },
    { id: 'soften', label: 'Soften', img: 'soften.png', aktif: false },
    { id: 'smear',  label: 'Smear',  img: 'smear.png',  aktif: false },
    { id: 'clone',  label: 'Clone',  img: 'clone.png',  aktif: false },
    { id: 'fill',   label: 'Fill',   img: 'fill.png',   aktif: false },
    { id: 'mask',   label: 'Mask',   img: 'mask.png',   aktif: false }
  ];
  // Blend mode yang didukung (nilai, label).
  var BLEND = [
    { v: 'mix',        t: 'Mix' },
    { v: 'darken',     t: 'Darken' },
    { v: 'lighten',    t: 'Lighten' },
    { v: 'multiply',   t: 'Multiply' },
    { v: 'screen',     t: 'Screen' },
    { v: 'add',        t: 'Add' },
    { v: 'subtract',   t: 'Subtract' },
    { v: 'difference', t: 'Difference' },
    { v: 'erase_alpha', t: 'Erase Alpha' },
    { v: 'add_alpha',   t: 'Add Alpha' }
  ];

  function canvasWebGL() {
    var cs = document.querySelectorAll('canvas');
    for (var i = 0; i < cs.length; i++) {
      try { if (cs[i].getContext('webgl2') || cs[i].getContext('webgl')) return cs[i]; } catch (e) {}
    }
    return null;
  }

  function siapkanTekstur(o) {
    if (o.paintCanvas) return o.paintCanvas;
    var m = o.pbrMaterial;
    var src = m.map && m.map.image;
    var w = (src && src.width) || 1024, h = (src && src.height) || 1024;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    if (src) { try { ctx.drawImage(src, 0, 0, w, h); } catch (e) {} }
    o.paintOriginal = o.paintOriginal || m.map || null;
    o.paintCanvas = c;
    m.map = new THREE.CanvasTexture(c);
    m.needsUpdate = true;
    return c;
  }

  // Simpan salinan canvas sebelum satu goresan dimulai
  function catatUndo(o) {
    var c = o.paintCanvas;
    var salinan = document.createElement('canvas');
    salinan.width = c.width; salinan.height = c.height;
    salinan.getContext('2d').drawImage(c, 0, 0);
    o.paintUndo = o.paintUndo || [];
    o.paintUndo.push(salinan);
    if (o.paintUndo.length > BATAS_UNDO) o.paintUndo.shift();
  }

  // Kembalikan canvas ke kondisi sebelum goresan terakhir. Mengembalikan false kalau tidak ada yang bisa di-undo.
  function undoSapuan() {
    var o = root.studio.getSelectedObject();
    if (!o || !o.paintCanvas || !o.paintUndo || !o.paintUndo.length) return false;
    var c = o.paintCanvas;
    var ctx = c.getContext('2d');
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(o.paintUndo.pop(), 0, 0);
    o.pbrMaterial.map.needsUpdate = true;
    return true;
  }

  function hexKeRgb(hex) {
    var n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // Satu kanal, nilai 0..255. Rumus sama dengan IMB_BLEND_* di imbuf/intern/rectop.c (Blender 3.4.1).
  function campurKanal(a, b, mode) {
    switch (mode) {
      case 'darken':     return a < b ? a : b;
      case 'lighten':    return a > b ? a : b;
      case 'multiply':   return a * b / 255;
      case 'screen':     return 255 - (255 - a) * (255 - b) / 255;
      case 'add':        return Math.min(a + b, 255);
      case 'subtract':   return Math.max(a - b, 0);
      case 'difference': return Math.abs(a - b);
      default:           return b;   // mix
    }
  }

  function hitUV(clientX, clientY) {
    var s = root.studio;
    var o = s.getSelectedObject();
    var gl = canvasWebGL();
    if (!o || !o.mesh || !gl || !s.camera) return null;
    var rect = gl.getBoundingClientRect();
    var ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    var ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, s.camera);
    var hits = ray.intersectObject(o.mesh, false);
    if (!hits.length || !hits[0].uv) return null;
    return { o: o, uv: hits[0].uv };
  }

  // Mulai goresan: ambil piksel awal sekali, lalu semua dab dihitung dari piksel awal ini
  function mulaiGoresan(o) {
    var c = o.paintCanvas;
    var ctx = c.getContext('2d');
    var W = c.width, H = c.height;
    var work = ctx.getImageData(0, 0, W, H);
    var stensil = null;
    if (stensilImg) {
      // Stensil dipetakan ke seluruh kanvas. Nilai = luminans * alpha, 0..1
      var tmp = document.createElement('canvas');
      tmp.width = W; tmp.height = H;
      var tctx = tmp.getContext('2d');
      tctx.drawImage(stensilImg, 0, 0, W, H);
      var sd = tctx.getImageData(0, 0, W, H).data;
      stensil = new Float32Array(W * H);
      for (var si = 0; si < W * H; si++) {
        var q = si * 4;
        stensil[si] = ((0.299 * sd[q] + 0.587 * sd[q + 1] + 0.114 * sd[q + 2]) / 255) * (sd[q + 3] / 255);
      }
    }
    // Mask spline dari 35_uv_mask.js (Mode Mask panel UV) ikut mengalikan kekuatan kuas
    var mr = (root.studioTextureMask && root.studioTextureMask.raster) ? root.studioTextureMask.raster(W, H) : null;
    if (mr) {
      if (stensil) { for (var mi = 0; mi < W * H; mi++) stensil[mi] *= mr[mi]; }
      else stensil = mr;
    }
    goresan = {
      stensil: stensil,
      o: o, ctx: ctx, W: W, H: H,
      work: work,
      start: work.data.slice(),
      mask: new Float32Array(W * H),
      rgb: hexKeRgb(document.getElementById('tp-color').value),
      blend: document.getElementById('tp-blend').value,
      rad: parseFloat(document.getElementById('tp-radius').value) * W,
      str: parseFloat(document.getElementById('tp-strength').value)
    };
  }

  // Satu dab: falloff smooth, mask maksimum (tanpa akumulasi), lalu hasil = lerp(awal, blend(awal, warna), mask)
  function dab(x, y) {
    var g = goresan, r = g.rad, W = g.W, H = g.H;
    var bx0 = Math.max(0, Math.floor(x - r)), bx1 = Math.min(W - 1, Math.ceil(x + r));
    var by0 = Math.max(0, Math.floor(y - r)), by1 = Math.min(H - 1, Math.ceil(y + r));
    if (bx0 > bx1 || by0 > by1) return;
    var d = g.work.data, st = g.start, m = g.mask, rgb = g.rgb, str = g.str, mode = g.blend;
    for (var py = by0; py <= by1; py++) {
      for (var px = bx0; px <= bx1; px++) {
        var jarak = Math.hypot(px + 0.5 - x, py + 0.5 - y);
        if (jarak >= r) continue;
        var p = 1 - jarak / r;
        var idx = py * W + px;
        var mv = str * (3 * p * p - 2 * p * p * p);
        if (g.stensil) mv *= g.stensil[idx];
        if (mv <= m[idx]) continue;
        m[idx] = mv;
        var k = idx * 4;
        if (mode === 'erase_alpha' || mode === 'add_alpha') {
          // Hanya alpha yang berubah, RGB tetap. a2 = alpha sumber setelah mask, da = round(a2*a2/255)
          var a2 = Math.round(mv * 255);
          var da = Math.round(a2 * a2 / 255);
          d[k] = st[k]; d[k + 1] = st[k + 1]; d[k + 2] = st[k + 2];
          d[k + 3] = mode === 'erase_alpha' ? Math.max(st[k + 3] - da, 0) : Math.min(st[k + 3] + da, 255);
          continue;
        }
        var bR = campurKanal(st[k], rgb[0], mode);
        var bG = campurKanal(st[k + 1], rgb[1], mode);
        var bB = campurKanal(st[k + 2], rgb[2], mode);
        d[k]     = st[k]     + (bR - st[k])     * mv;
        d[k + 1] = st[k + 1] + (bG - st[k + 1]) * mv;
        d[k + 2] = st[k + 2] + (bB - st[k + 2]) * mv;
      }
    }
    g.ctx.putImageData(g.work, 0, 0, bx0, by0, bx1 - bx0 + 1, by1 - by0 + 1);
  }

  // u, v dalam ruang UV (0..1). Dipakai dua pintu: dari viewport 3D (hitUV) dan dari UV Editor.
  function sapu(o, u, v, p0) {
    var c = o.paintCanvas;
    var W = c.width, H = c.height;
    var x1 = u * W, y1 = (1 - v) * H;
    if (!p0) {
      dab(x1, y1);
    } else {
      var x0 = p0.x, y0 = p0.y;
      var rad = goresan.rad;
      var jarak = Math.hypot(x1 - x0, y1 - y0);
      var langkah = Math.max(1, Math.ceil(jarak / Math.max(1, rad * 2 * SPACING)));
      for (var i = 1; i <= langkah; i++) {
        var t = i / langkah;
        dab(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
      }
    }
    o.paintCanvas.dirty = true;
    o.mesh.material.map = o.pbrMaterial.map;
    o.pbrMaterial.map.needsUpdate = true;
    return { x: x1, y: y1 };
  }

  var sedangSapu = false, titikAkhir = null;

  function pasangPointer() {
    var gl = canvasWebGL();
    if (!gl) { setTimeout(pasangPointer, 200); return; }
    // Capture + stopImmediatePropagation: di mode Texture Paint, orbit kamera dan pemilihan tidak ikut jalan
    gl.addEventListener('pointerdown', function (e) {
      if (root.studio.state.interactionMode !== 'texture' || e.button !== 0) return;
      var h = hitUV(e.clientX, e.clientY);
      e.stopImmediatePropagation();
      if (!h) return;
      siapkanTekstur(h.o);
      catatUndo(h.o);
      mulaiGoresan(h.o);
      sedangSapu = true;
      titikAkhir = sapu(h.o, h.uv.x, h.uv.y, null);
    }, true);
    gl.addEventListener('pointermove', function (e) {
      if (!sedangSapu || root.studio.state.interactionMode !== 'texture') return;
      e.stopImmediatePropagation();
      var h = hitUV(e.clientX, e.clientY);
      if (!h) return;
      titikAkhir = sapu(h.o, h.uv.x, h.uv.y, titikAkhir);
    }, true);
    var selesai = function (e) {
      if (!sedangSapu) return;
      e.stopImmediatePropagation();
      sedangSapu = false;
      titikAkhir = null;
      goresan = null;
    };
    gl.addEventListener('pointerup', selesai, true);
    gl.addEventListener('pointercancel', selesai, true);
  }

  // ---- UV Editor: gambar langsung di gambar UV ----
  var uvAktifFlag = false;   // mode Paint dipilih di dropdown panel UV
  var uvJalan = false;       // sedang ada goresan dari UV Editor
  var uvObj = null;
  var uvTitikAkhir = null;

  // Koordinat layar di kanvas UV -> UV (0..1), memakai helper dari app_main (window.uvHelp)
  function uvTitik(e) {
    var c = document.getElementById('uv-preview-canvas');
    if (!c || !root.uvHelp) return null;
    var rect = c.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (c.width / rect.width);
    var y = (e.clientY - rect.top) * (c.height / rect.height);
    return root.uvHelp.uvFromCanvas(c, x, y);
  }

  // Setelah goresan: salin tekstur yang sudah digambar ke latar kanvas UV, lalu gambar ulang
  function segarUV(o) {
    if (!o || !o.paintCanvas || !root.uvEd || !root.uvHelp) return;
    var img = new Image();
    img.onload = function () {
      root.uvEd.bg = img;
      root.uvHelp.drawUVPreview();
    };
    img.src = o.paintCanvas.toDataURL('image/png');
  }

  // Tampilan sesuai mode: di Paint, toolbar UV diganti kolom alat kuas; bar warna dan radius tampil.
  function terapkanMode(paint) {
    var ut = document.getElementById('uv-toolbar');
    var tk = document.getElementById('tp-uv-tools');
    if (ut) ut.style.display = paint ? 'none' : '';
    if (tk) tk.style.display = paint ? 'flex' : 'none';
    if (bar) bar.classList.toggle('visible', paint || root.studio.state.interactionMode === 'texture');
  }

  // Dropdown mode di kiri header panel UV, seperti dropdown mode Image Editor di Blender 3.4.1.
  // UV Editor dan Paint berfungsi. View dan Mask belum ada, jadi nonaktif.
  function dropdownModeUv(menubar) {
    if (document.getElementById('uv-mode-select')) return;
    var pilih = document.createElement('select');
    pilih.id = 'uv-mode-select';
    pilih.title = 'Mode (seperti Image Editor di Blender)';
    pilih.style.cssText = 'background:#2b2b2b;color:#ddd;border:1px solid #111;font:11px sans-serif;padding:2px 4px;border-radius:3px;margin-right:6px;';
    [
      { v: 'uv', t: 'UV Editor', on: true },
      { v: 'paint', t: 'Paint', on: true },
      { v: 'view', t: 'View (belum ada)', on: false },
      { v: 'mask', t: 'Mask (belum ada)', on: false }
    ].forEach(function (o) {
      var op = document.createElement('option');
      op.value = o.v; op.textContent = o.t; op.disabled = !o.on;
      pilih.appendChild(op);
    });
    pilih.value = 'uv';
    pilih.addEventListener('change', function () {
      uvAktifFlag = pilih.value === 'paint';
      terapkanMode(uvAktifFlag);
    });
    menubar.insertBefore(pilih, menubar.firstChild);
  }

  // Kolom alat kiri untuk mode Paint, memakai ikon brush Blender 3.4.1. Tombol selain Draw nonaktif.
  function kolomAlatUv(uvToolbar) {
    if (document.getElementById('tp-uv-tools')) return;
    var kol = document.createElement('div');
    kol.id = 'tp-uv-tools';
    kol.style.cssText = 'position:absolute;display:none;flex-direction:column;gap:6px;padding:6px;background:#2b2b2b;border-radius:6px;z-index:25;';
    var posisi = uvToolbar ? getComputedStyle(uvToolbar) : null;
    kol.style.top = posisi ? posisi.top : '56px';
    kol.style.left = posisi ? posisi.left : '6px';
    KUAS.forEach(function (k) {
      var b = document.createElement('button');
      b.className = 'tp-btn-kuas' + (k.aktif ? ' aktif' : '');
      b.title = k.aktif ? k.label : k.label + ' (belum tersedia)';
      b.disabled = !k.aktif;
      var img = document.createElement('img');
      img.src = IKON_BASE + k.img;
      img.alt = k.label;
      var teks = document.createElement('span');
      teks.textContent = k.label;
      teks.style.display = 'none';
      img.onerror = function () { img.style.display = 'none'; teks.style.display = 'block'; };
      b.appendChild(img);
      b.appendChild(teks);
      kol.appendChild(b);
    });
    if (uvToolbar && uvToolbar.parentElement) uvToolbar.parentElement.insertBefore(kol, uvToolbar.nextSibling);
    else document.body.appendChild(kol);
  }

  function pasangUvPaint() {
    var tries = 0;
    var timer = setInterval(function () {
      var canvas = document.getElementById('uv-preview-canvas');
      var menubar = document.getElementById('uv-menubar');
      if (canvas && menubar && root.uvHelp && root.uvEd) {
        clearInterval(timer);
        dropdownModeUv(menubar);
        kolomAlatUv(document.getElementById('uv-toolbar'));
        // Pasang di wadah kanvas (capture), supaya event bisa dihentikan sebelum sampai ke handler pilih/geser UV
        canvas.parentElement.addEventListener('pointerdown', function (e) {
          if (!uvAktifFlag || e.button !== 0) return;
          e.stopImmediatePropagation();
          var o = root.uvHelp.uvEditObj();
          var t = uvTitik(e);
          if (!o || !o.mesh || !t) return;
          siapkanTekstur(o);
          catatUndo(o);
          uvObj = o;
          mulaiGoresan(o);
          uvJalan = true;
          uvTitikAkhir = sapu(o, t[0], t[1], null);
        }, true);
        canvas.parentElement.addEventListener('pointermove', function (e) {
          if (!uvJalan) return;
          e.stopImmediatePropagation();
          var t = uvTitik(e);
          if (!t) return;
          uvTitikAkhir = sapu(uvObj, t[0], t[1], uvTitikAkhir);
        }, true);
        var selesaiUv = function (e) {
          if (!uvJalan) return;
          e.stopImmediatePropagation();
          uvJalan = false;
          uvTitikAkhir = null;
          goresan = null;
          segarUV(uvObj);
        };
        canvas.parentElement.addEventListener('pointerup', selesaiUv, true);
        canvas.parentElement.addEventListener('pointercancel', selesaiUv, true);
      } else if (++tries > 120) clearInterval(timer);
    }, 250);
  }

  // Ctrl+Z: aktif saat mode Texture Paint atau mode Paint di panel UV, dan ada goresan yang bisa di-undo
  function pasangUndoKey() {
    window.addEventListener('keydown', function (e) {
      var dimode = root.studio.state.interactionMode === 'texture' || uvAktifFlag;
      if (!dimode) return;
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      if ((e.key || '').toLowerCase() !== 'z') return;
      if (undoSapuan()) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (uvAktifFlag) segarUV(root.studio.getSelectedObject());
      }
    }, true);
  }

  // ---- Bar: dibangun ulang saat load, id tetap (tp-color, tp-radius, tp-strength, tp-reset, tp-blend) ----
  function gayaBar() {
    if (document.getElementById('tp-style')) return;
    var s = document.createElement('style');
    s.id = 'tp-style';
    s.textContent =
      '#texture-mode-bar.visible{display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:6px 8px;}' +
      '#texture-mode-bar .tp-kuas{display:flex;gap:4px;flex-wrap:wrap;}' +
      '.tp-btn-kuas{min-width:44px;min-height:44px;padding:4px;border:none;border-radius:4px;background:#3d3d3d;color:#ddd;font-size:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;}' +
      '.tp-btn-kuas.aktif{background:#4772b3;color:#fff;}' +
      '.tp-btn-kuas:disabled{opacity:.45;}' +
      '.tp-btn-kuas img{width:24px;height:24px;}' +
      '#texture-mode-bar .tp-grup{display:flex;align-items:center;gap:4px;}' +
      '#texture-mode-bar .tp-label{color:#aaa;font-size:11px;}' +
      '#texture-mode-bar input[type=range]{flex:1 1 90px;min-width:90px;height:28px;}' +
      '#texture-mode-bar input[type=color]{width:36px;height:36px;padding:0;border:none;background:none;}' +
      '#texture-mode-bar select{min-height:36px;}' +
      '#texture-mode-bar #tp-reset{min-height:36px;padding:0 10px;}';
    document.head.appendChild(s);
  }

  function buatBar() {
    bar = document.getElementById('texture-mode-bar');
    if (!bar) return;
    gayaBar();
    while (bar.firstChild) bar.removeChild(bar.firstChild);

    var kuas = document.createElement('div');
    kuas.className = 'tp-kuas';
    KUAS.forEach(function (k) {
      var b = document.createElement('button');
      b.className = 'tp-btn-kuas' + (k.aktif ? ' aktif' : '');
      b.id = 'tp-kuas-' + k.id;
      b.title = k.aktif ? k.label : k.label + ' (belum tersedia)';
      b.disabled = !k.aktif;
      var img = document.createElement('img');
      img.src = IKON_BASE + k.img;
      img.alt = k.label;
      img.onerror = function () { img.style.display = 'none'; teks.style.display = 'block'; };
      var teks = document.createElement('span');
      teks.textContent = k.label;
      teks.style.display = 'none';
      b.appendChild(img);
      b.appendChild(teks);
      kuas.appendChild(b);
    });
    bar.appendChild(kuas);

    var grupWarna = document.createElement('div');
    grupWarna.className = 'tp-grup';
    grupWarna.innerHTML = '<span class="tp-label">Warna</span>';
    var warna = document.createElement('input');
    warna.type = 'color'; warna.id = 'tp-color'; warna.value = '#ffffff';
    grupWarna.appendChild(warna);
    bar.appendChild(grupWarna);

    var grupBlend = document.createElement('div');
    grupBlend.className = 'tp-grup';
    grupBlend.innerHTML = '<span class="tp-label">Blend</span>';
    var blend = document.createElement('select');
    blend.id = 'tp-blend';
    blend.title = 'Blend mode';
    BLEND.forEach(function (o) {
      var op = document.createElement('option');
      op.value = o.v; op.textContent = o.t;
      blend.appendChild(op);
    });
    blend.value = 'mix';
    grupBlend.appendChild(blend);
    bar.appendChild(grupBlend);

    var grupRadius = document.createElement('div');
    grupRadius.className = 'tp-grup';
    grupRadius.style.flex = '1 1 160px';
    var labelR = document.createElement('span');
    labelR.className = 'tp-label';
    labelR.id = 'tp-label-radius';
    labelR.textContent = 'Radius';
    var radius = document.createElement('input');
    radius.type = 'range'; radius.id = 'tp-radius';
    radius.min = '0.005'; radius.max = '0.15'; radius.step = '0.005'; radius.value = '0.03';
    grupRadius.appendChild(labelR);
    grupRadius.appendChild(radius);
    bar.appendChild(grupRadius);

    var grupStrength = document.createElement('div');
    grupStrength.className = 'tp-grup';
    grupStrength.style.flex = '1 1 160px';
    var labelS = document.createElement('span');
    labelS.className = 'tp-label';
    labelS.id = 'tp-label-strength';
    labelS.textContent = 'Strength';
    var strength = document.createElement('input');
    strength.type = 'range'; strength.id = 'tp-strength';
    strength.min = '0.05'; strength.max = '1'; strength.step = '0.05'; strength.value = '0.5';
    grupStrength.appendChild(labelS);
    grupStrength.appendChild(strength);
    bar.appendChild(grupStrength);

    var grupStensil = document.createElement('div');
    grupStensil.className = 'tp-grup';
    var labelT = document.createElement('span');
    labelT.className = 'tp-label';
    labelT.textContent = 'Stensil';
    var fileStensil = document.createElement('input');
    fileStensil.type = 'file'; fileStensil.id = 'tp-stencil-file'; fileStensil.accept = 'image/*';
    fileStensil.style.maxWidth = '120px';
    var hapusStensil = document.createElement('button');
    hapusStensil.id = 'tp-stencil-clear'; hapusStensil.className = 'ctx-pill-btn';
    hapusStensil.textContent = 'x'; hapusStensil.title = 'Hapus stensil';
    grupStensil.appendChild(labelT);
    grupStensil.appendChild(fileStensil);
    grupStensil.appendChild(hapusStensil);
    bar.appendChild(grupStensil);
    fileStensil.addEventListener('change', function () {
      var f = fileStensil.files && fileStensil.files[0];
      if (!f) return;
      var img = new Image();
      img.onload = function () { stensilImg = img; };
      img.src = URL.createObjectURL(f);
    });
    hapusStensil.addEventListener('click', function () {
      stensilImg = null;
      fileStensil.value = '';
    });

    var reset = document.createElement('button');
    reset.className = 'ctx-pill-btn';
    reset.id = 'tp-reset';
    reset.textContent = 'Reset';
    reset.title = 'Kembali ke tekstur asli';
    bar.appendChild(reset);

    function perbaruiLabel() {
      labelR.textContent = 'Radius ' + Math.round(parseFloat(radius.value) * 1024) + ' px';
      labelS.textContent = 'Strength ' + parseFloat(strength.value).toFixed(2);
    }
    radius.addEventListener('input', perbaruiLabel);
    strength.addEventListener('input', perbaruiLabel);
    perbaruiLabel();

    reset.addEventListener('click', function () {
      var o = root.studio.getSelectedObject();
      if (!o || !o.paintOriginal) return;
      o.pbrMaterial.map = o.paintOriginal;
      o.pbrMaterial.needsUpdate = true;
      o.mesh.material.map = o.paintOriginal;
      o.paintCanvas = null;
      o.paintOriginal = null;
      o.paintUndo = null;
    });
  }

  root.studioTexturePaint = {
    onMode: function (mode) {
      if (!bar) bar = document.getElementById('texture-mode-bar');
      if (bar) bar.classList.toggle('visible', mode === 'texture' || uvAktifFlag);
    }
  };

  buatBar();
  pasangPointer();
  pasangUvPaint();
  pasangUndoKey();
})(typeof window !== 'undefined' ? window : globalThis);

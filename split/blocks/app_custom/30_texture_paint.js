// ===== Texture Paint (Issue #43), slice 1 sampai 3 =====
// Mode "Texture Paint" di header viewport. Kuas Draw di UV mesh objek terpilih:
// warna, radius, dan strength dari bar kecil. Sapuan langsung terlihat di viewport.
// Meniru Blender 3.4.1 (paint_image_proj.c dan paint_stroke.c):
//   - falloff smooth 3p^2 - 2p^3, p = 1 - jarak/radius
//   - tanpa akumulasi: mask tiap piksel = maksimum selama satu goresan, warna = lerp(awal, warna, mask)
//   - spacing 10% dari diameter (radius * 10 / 50)
// Ctrl+Z di mode ini membatalkan goresan terakhir (maks 10 langkah per objek).
// Belum ada (lihat Issue #43): kuas lain (Soften, Smear, Clone, Fill, Mask), simpan gambar.
(function (root) {
  'use strict';
  var bar = null;
  var BATAS_UNDO = 10;
  var SPACING = 10 / 50;   // persen dari diameter, sama dengan default Blender
  var goresan = null;      // state satu goresan aktif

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
    goresan = {
      o: o, ctx: ctx, W: W, H: H,
      work: work,
      start: work.data.slice(),
      mask: new Float32Array(W * H),
      rgb: hexKeRgb(document.getElementById('tp-color').value),
      rad: parseFloat(document.getElementById('tp-radius').value) * W,
      str: parseFloat(document.getElementById('tp-strength').value)
    };
  }

  // Satu dab: falloff smooth, mask maksimum (tanpa akumulasi), lalu warna = lerp(awal, warna, mask)
  function dab(x, y) {
    var g = goresan, r = g.rad, W = g.W, H = g.H;
    var bx0 = Math.max(0, Math.floor(x - r)), bx1 = Math.min(W - 1, Math.ceil(x + r));
    var by0 = Math.max(0, Math.floor(y - r)), by1 = Math.min(H - 1, Math.ceil(y + r));
    if (bx0 > bx1 || by0 > by1) return;
    var d = g.work.data, st = g.start, m = g.mask, rgb = g.rgb, str = g.str;
    for (var py = by0; py <= by1; py++) {
      for (var px = bx0; px <= bx1; px++) {
        var jarak = Math.hypot(px + 0.5 - x, py + 0.5 - y);
        if (jarak >= r) continue;
        var p = 1 - jarak / r;
        var mv = str * (3 * p * p - 2 * p * p * p);
        var idx = py * W + px;
        if (mv <= m[idx]) continue;
        m[idx] = mv;
        var k = idx * 4;
        d[k]     = st[k]     + (rgb[0] - st[k])     * mv;
        d[k + 1] = st[k + 1] + (rgb[1] - st[k + 1]) * mv;
        d[k + 2] = st[k + 2] + (rgb[2] - st[k + 2]) * mv;
      }
    }
    g.ctx.putImageData(g.work, 0, 0, bx0, by0, bx1 - bx0 + 1, by1 - by0 + 1);
  }

  function sapu(o, u, v, p0) {
    var c = o.paintCanvas;
    var W = c.width, H = c.height;
    var x1 = u * W, y1 = (1 - v) * H;
    if (!p0) {
      dab(x1, y1);
      o.paintCanvas.dirty = true;
      o.mesh.material.map = o.pbrMaterial.map;
      o.pbrMaterial.map.needsUpdate = true;
      return { x: x1, y: y1 };
    }
    var x0 = p0.x, y0 = p0.y;
    var rad = goresan.rad;
    var jarak = Math.hypot(x1 - x0, y1 - y0);
    var langkah = Math.max(1, Math.ceil(jarak / Math.max(1, rad * 2 * SPACING)));
    for (var i = 1; i <= langkah; i++) {
      var t = i / langkah;
      dab(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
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

  // Ctrl+Z hanya diambil alih saat mode Texture Paint dan ada goresan yang bisa di-undo
  function pasangUndoKey() {
    window.addEventListener('keydown', function (e) {
      if (root.studio.state.interactionMode !== 'texture') return;
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      if ((e.key || '').toLowerCase() !== 'z') return;
      if (undoSapuan()) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }

  function pasangBar() {
    bar = document.getElementById('texture-mode-bar');
    var reset = document.getElementById('tp-reset');
    if (reset) reset.addEventListener('click', function () {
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
      if (bar) bar.classList.toggle('visible', mode === 'texture');
    }
  };

  pasangBar();
  pasangPointer();
  pasangUndoKey();
})(typeof window !== 'undefined' ? window : globalThis);

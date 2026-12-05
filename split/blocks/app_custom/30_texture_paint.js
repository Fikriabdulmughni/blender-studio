// ===== Texture Paint (Issue #43), slice 1 dan 2 =====
// Mode "Texture Paint" di header viewport. Kuas Draw di UV mesh objek terpilih:
// warna, radius, dan strength dari bar kecil. Sapuan langsung terlihat di viewport.
// Ctrl+Z di mode ini membatalkan sapuan terakhir (maks 10 langkah per objek).
// Belum ada (lihat Issue #43): kuas lain (Soften, Smear, Clone, Fill, Mask), simpan gambar.
(function (root) {
  'use strict';
  var bar = null;
  var BATAS_UNDO = 10;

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

  // Simpan salinan canvas sebelum satu sapuan dimulai
  function catatUndo(o) {
    var c = o.paintCanvas;
    var salinan = document.createElement('canvas');
    salinan.width = c.width; salinan.height = c.height;
    salinan.getContext('2d').drawImage(c, 0, 0);
    o.paintUndo = o.paintUndo || [];
    o.paintUndo.push(salinan);
    if (o.paintUndo.length > BATAS_UNDO) o.paintUndo.shift();
  }

  // Kembalikan canvas ke kondisi sebelum sapuan terakhir. Mengembalikan false kalau tidak ada yang bisa di-undo.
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

  function sapu(o, u, v, p0) {
    var c = o.paintCanvas;
    var ctx = c.getContext('2d');
    var W = c.width, H = c.height;
    var color = document.getElementById('tp-color').value;
    var rad = parseFloat(document.getElementById('tp-radius').value) * W;
    var str = parseFloat(document.getElementById('tp-strength').value);
    var x1 = u * W, y1 = (1 - v) * H;
    var x0 = p0 ? p0.x : x1, y0 = p0 ? p0.y : y1;
    var jarak = Math.hypot(x1 - x0, y1 - y0);
    var langkah = Math.max(1, Math.ceil(jarak / Math.max(1, rad * 0.25)));
    ctx.globalAlpha = str;
    ctx.fillStyle = color;
    for (var i = 1; i <= langkah; i++) {
      var t = i / langkah;
      ctx.beginPath();
      ctx.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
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
    };
    gl.addEventListener('pointerup', selesai, true);
    gl.addEventListener('pointercancel', selesai, true);
  }

  // Ctrl+Z hanya diambil alih saat mode Texture Paint dan ada sapuan yang bisa di-undo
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

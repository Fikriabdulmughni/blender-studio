// ===== Texture Paint (Issue #43): kuas Fill (bucket fill) di UV Editor mode Paint =====
// Meniru ED_imapaint_bucket_fill di Blender 3.4.1 (paint_image.cc): klik satu titik,
// lalu area yang warnanya mirip dengan titik itu (flood fill) diisi warna kuas, dengan strength.
// Hanya aktif di mode Paint panel UV. Di viewport 3D, Fill belum tersedia.
// Ctrl+Z ikut bekerja karena memakai riwayat undo yang sama (o.paintUndo) dengan kuas Draw.
(function (root) {
  'use strict';
  var BATAS_UNDO = 10;
  var TOLERANSI = 16;   // selisih total R+G+B yang masih dianggap warna sama
  var alat = 'draw';

  function modePaint() {
    var s = document.getElementById('uv-mode-select');
    return !!s && s.value === 'paint';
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

  function catatUndo(o) {
    var c = o.paintCanvas;
    var salinan = document.createElement('canvas');
    salinan.width = c.width; salinan.height = c.height;
    salinan.getContext('2d').drawImage(c, 0, 0);
    o.paintUndo = o.paintUndo || [];
    o.paintUndo.push(salinan);
    if (o.paintUndo.length > BATAS_UNDO) o.paintUndo.shift();
  }

  function hexKeRgb(hex) {
    var n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function segarUV(o) {
    if (!o || !o.paintCanvas || !root.uvEd || !root.uvHelp) return;
    var img = new Image();
    img.onload = function () {
      root.uvEd.bg = img;
      root.uvHelp.drawUVPreview();
    };
    img.src = o.paintCanvas.toDataURL('image/png');
  }

  // Bucket fill dari satu titik UV (u, v). Mengisi piksel yang warnanya mirip dengan titik itu.
  function bucketFill(o, u, v) {
    var c = siapkanTekstur(o);
    var W = c.width, H = c.height;
    var ctx = c.getContext('2d');
    var x = Math.min(W - 1, Math.max(0, Math.floor(u * W)));
    var y = Math.min(H - 1, Math.max(0, Math.floor((1 - v) * H)));
    var img = ctx.getImageData(0, 0, W, H);
    var d = img.data;
    var awal = (y * W + x) * 4;
    var tr = d[awal], tg = d[awal + 1], tb = d[awal + 2];
    var rgb = hexKeRgb(document.getElementById('tp-color').value);
    var str = parseFloat(document.getElementById('tp-strength').value);
    var sudah = new Uint8Array(W * H);
    var tumpukan = [y * W + x];
    sudah[y * W + x] = 1;
    catatUndo(o);
    while (tumpukan.length) {
      var p = tumpukan.pop();
      var k = p * 4;
      if (Math.abs(d[k] - tr) + Math.abs(d[k + 1] - tg) + Math.abs(d[k + 2] - tb) > TOLERANSI) continue;
      d[k]     = d[k]     + (rgb[0] - d[k])     * str;
      d[k + 1] = d[k + 1] + (rgb[1] - d[k + 1]) * str;
      d[k + 2] = d[k + 2] + (rgb[2] - d[k + 2]) * str;
      var px = p % W, py = (p - px) / W;
      if (px > 0 && !sudah[p - 1])     { sudah[p - 1] = 1; tumpukan.push(p - 1); }
      if (px < W - 1 && !sudah[p + 1]) { sudah[p + 1] = 1; tumpukan.push(p + 1); }
      if (py > 0 && !sudah[p - W])     { sudah[p - W] = 1; tumpukan.push(p - W); }
      if (py < H - 1 && !sudah[p + W]) { sudah[p + W] = 1; tumpukan.push(p + W); }
    }
    ctx.putImageData(img, 0, 0);
    o.paintCanvas.dirty = true;
    o.mesh.material.map = o.pbrMaterial.map;
    o.pbrMaterial.map.needsUpdate = true;
    segarUV(o);
  }

  function uvTitik(e) {
    var c = document.getElementById('uv-preview-canvas');
    if (!c || !root.uvHelp) return null;
    var rect = c.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (c.width / rect.width);
    var y = (e.clientY - rect.top) * (c.height / rect.height);
    return root.uvHelp.uvFromCanvas(c, x, y);
  }

  // Pasang di window (capture) supaya klik Fill dihentikan sebelum sampai ke handler kuas Draw di kanvas UV.
  function pasangKlikFill() {
    window.addEventListener('pointerdown', function (e) {
      if (alat !== 'fill' || e.button !== 0 || !modePaint()) return;
      var canvas = document.getElementById('uv-preview-canvas');
      if (!canvas || e.target !== canvas) return;
      e.stopImmediatePropagation();
      var o = root.uvHelp && root.uvHelp.uvEditObj();
      var t = uvTitik(e);
      if (!o || !o.mesh || !t) return;
      bucketFill(o, t[0], t[1]);
    }, true);
  }

  // Tombol Fill di kolom alat: diaktifkan, dan jadi alat aktif saat diklik. Draw kembali aktif jika dipilih.
  function pasangKolomAlat() {
    var tries = 0;
    var timer = setInterval(function () {
      var kol = document.getElementById('tp-uv-tools');
      if (kol) {
        clearInterval(timer);
        var tombol = Array.prototype.slice.call(kol.querySelectorAll('button'));
        tombol.forEach(function (b) {
          var nama = b.querySelector('img') ? b.querySelector('img').alt : '';
          if (nama === 'Fill') {
            b.disabled = false;
            b.title = 'Fill (bucket fill)';
            b.addEventListener('click', function () { alat = 'fill'; tandai(tombol, b); });
          } else if (nama === 'Draw') {
            b.addEventListener('click', function () { alat = 'draw'; tandai(tombol, b); });
          }
        });
      } else if (++tries > 120) clearInterval(timer);
    }, 250);
  }

  function tandai(semua, aktif) {
    semua.forEach(function (b) { b.classList.toggle('aktif', b === aktif); });
  }

  pasangKolomAlat();
  pasangKlikFill();
})(typeof window !== 'undefined' ? window : globalThis);

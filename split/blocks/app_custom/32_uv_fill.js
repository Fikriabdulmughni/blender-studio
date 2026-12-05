// ===== Texture Paint (Issue #43): kuas tambahan UV Editor mode Paint: Fill, Soften, Smear, Clone =====
// Fill: bucket fill dari satu titik (ED_imapaint_bucket_fill, paint_image.cc Blender 3.4.1).
// Soften: rata-rata lokal dari kanvas, dicampur ke piksel dengan mask falloff (paint_image_2d.c, paint_2d_lift_soften).
// Smear: warna diambil dari posisi sebelumnya sepanjang arah gerak (paint_image_2d.c, paint_2d_lift_smear).
// Clone: warna diambil dari sumber (pos - offset), offset diset dengan Ctrl+klik di sumber
//        (paint_image_2d.c, PAINT_TOOL_CLONE: liftpos = pos - offset).
// Blend: Fill dan Clone memakai blend kuas dari tp-blend (seperti Blender). Soften dan Smear selalu Interpolate.
// Hanya aktif di mode Paint panel UV. Alat aktif dibaca dari tombol yang punya kelas "aktif" di kolom alat.
// Ctrl+Z ikut bekerja karena memakai riwayat undo yang sama (o.paintUndo) dengan kuas Draw.
// Belum ada: kuas Mask (stensil), mode View dan Mask di dropdown.
(function (root) {
  'use strict';
  var BATAS_UNDO = 10;
  var TOLERANSI = 16;   // selisih total R+G+B yang masih dianggap warna sama (Fill)
  var SPACING = 10 / 50;

  var khusus = null;    // stroke Soften/Smear/Clone yang sedang berjalan

  function modePaint() {
    var s = document.getElementById('uv-mode-select');
    return !!s && s.value === 'paint';
  }

  // Nama alat yang sedang aktif: "Draw", "Fill", "Soften", "Smear", "Clone", dst.
  function alatAktif() {
    var kol = document.getElementById('tp-uv-tools');
    var b = kol && kol.querySelector('button.aktif img');
    return b ? b.alt : 'Draw';
  }

  function toast(pesan) {
    if (root.uvHelp && root.uvHelp.showToast) root.uvHelp.showToast(pesan);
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

  // Blend RGB per kanal, sama dengan 30_texture_paint.js (IMB_BLEND_* Blender 3.4.1)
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
  function alphaErase(mode) { return mode === 'erase_alpha'; }
  function alphaMode(mode) { return mode === 'erase_alpha' || mode === 'add_alpha'; }
  // Alpha baru untuk mode Erase/Add Alpha, sumber alpha = a2 (0..255), sama dengan blend_color_*_alpha_byte
  function alphaBaru(a1, a2, mode) {
    var da = Math.round(a2 * a2 / 255);
    return alphaErase(mode) ? Math.max(a1 - da, 0) : Math.min(a1 + da, 255);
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

  function tandaiTanpaHapus(o) {
    o.paintCanvas.dirty = true;
    o.mesh.material.map = o.pbrMaterial.map;
    o.pbrMaterial.map.needsUpdate = true;
  }

  function uvTitik(e) {
    var c = document.getElementById('uv-preview-canvas');
    if (!c || !root.uvHelp) return null;
    var rect = c.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (c.width / rect.width);
    var y = (e.clientY - rect.top) * (c.height / rect.height);
    return root.uvHelp.uvFromCanvas(c, x, y);
  }

  // Bucket fill dari satu titik UV (u, v)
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
    var mode = document.getElementById('tp-blend').value;
    var sudah = new Uint8Array(W * H);
    var tumpukan = [y * W + x];
    sudah[y * W + x] = 1;
    catatUndo(o);
    while (tumpukan.length) {
      var p = tumpukan.pop();
      var k = p * 4;
      if (Math.abs(d[k] - tr) + Math.abs(d[k + 1] - tg) + Math.abs(d[k + 2] - tb) > TOLERANSI) continue;
      if (alphaMode(mode)) {
        d[k + 3] = alphaBaru(d[k + 3], Math.round(str * 255), mode);
      } else {
        var bR = campurKanal(d[k], rgb[0], mode), bG = campurKanal(d[k + 1], rgb[1], mode), bB = campurKanal(d[k + 2], rgb[2], mode);
        d[k]     = d[k]     + (bR - d[k])     * str;
        d[k + 1] = d[k + 1] + (bG - d[k + 1]) * str;
        d[k + 2] = d[k + 2] + (bB - d[k + 2]) * str;
      }
      var px = p % W, py = (p - px) / W;
      if (px > 0 && !sudah[p - 1])     { sudah[p - 1] = 1; tumpukan.push(p - 1); }
      if (px < W - 1 && !sudah[p + 1]) { sudah[p + 1] = 1; tumpukan.push(p + 1); }
      if (py > 0 && !sudah[p - W])     { sudah[p - W] = 1; tumpukan.push(p - W); }
      if (py < H - 1 && !sudah[p + W]) { sudah[p + W] = 1; tumpukan.push(p + W); }
    }
    ctx.putImageData(img, 0, 0);
    tandaiTanpaHapus(o);
    segarUV(o);
  }

  // Satu dab Soften, Smear, atau Clone. Membaca wilayah dulu (snap), lalu menulis hasilnya.
  // prev: titik dab sebelumnya (piksel), dipakai Smear untuk arah gerak.
  // off: offset sumber Clone (piksel), src = posisi + off.
  function dabKhusus(o, x, y, nama, prev, off) {
    var c = o.paintCanvas, W = c.width, H = c.height, ctx = c.getContext('2d');
    var rad = parseFloat(document.getElementById('tp-radius').value) * W;
    var str = parseFloat(document.getElementById('tp-strength').value);
    var dx = prev ? x - prev.x : 0, dy = prev ? y - prev.y : 0;
    if (nama === 'Smear' && !prev) return;
    var kernel = nama === 'Soften' ? Math.max(1, Math.round(rad * 0.2)) : 0;
    var ox = off ? off[0] : 0, oy = off ? off[1] : 0;
    var jarakSrc = nama === 'Clone' ? Math.max(Math.abs(ox), Math.abs(oy)) : Math.max(Math.abs(dx), Math.abs(dy));
    var m = Math.ceil(Math.max(kernel, jarakSrc)) + 2;
    var bx0 = Math.max(0, Math.floor(x - rad) - m), bx1 = Math.min(W - 1, Math.ceil(x + rad) + m);
    var by0 = Math.max(0, Math.floor(y - rad) - m), by1 = Math.min(H - 1, Math.ceil(y + rad) + m);
    if (bx0 > bx1 || by0 > by1) return;
    var w = bx1 - bx0 + 1, h = by1 - by0 + 1;
    var snap = ctx.getImageData(bx0, by0, w, h);
    var s = snap.data, out = new Uint8ClampedArray(s);
    var dx0 = Math.max(bx0, Math.floor(x - rad)), dx1 = Math.min(bx1, Math.ceil(x + rad));
    var dy0 = Math.max(by0, Math.floor(y - rad)), dy1 = Math.min(by1, Math.ceil(y + rad));
    for (var py = dy0; py <= dy1; py++) {
      for (var px = dx0; px <= dx1; px++) {
        var jarak = Math.hypot(px + 0.5 - x, py + 0.5 - y);
        if (jarak >= rad) continue;
        var p = 1 - jarak / rad;
        var mv = str * (3 * p * p - 2 * p * p * p);
        var lx = px - bx0, ly = py - by0;
        var k4 = (ly * w + lx) * 4;
        var sr, sg, sb;
        var mode = document.getElementById('tp-blend').value;
        if (nama === 'Clone' && alphaMode(mode)) {
          out[k4 + 3] = alphaBaru(s[k4 + 3], Math.round(mv * 255), mode);
          continue;
        }
        if (nama === 'Smear') {
          var sx = Math.round(px - dx) - bx0, sy = Math.round(py - dy) - by0;
          if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
          var sk = (sy * w + sx) * 4;
          sr = s[sk]; sg = s[sk + 1]; sb = s[sk + 2];
        } else if (nama === 'Clone') {
          var cx = Math.round(px + ox) - bx0, cy = Math.round(py + oy) - by0;
          if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
          var ck = (cy * w + cx) * 4;
          sr = s[ck]; sg = s[ck + 1]; sb = s[ck + 2];
        } else {
          var r0 = Math.max(0, ly - kernel), r1 = Math.min(h - 1, ly + kernel);
          var c0 = Math.max(0, lx - kernel), c1 = Math.min(w - 1, lx + kernel);
          var ar = 0, ag = 0, ab = 0, n = 0;
          for (var yy = r0; yy <= r1; yy++) {
            for (var xx = c0; xx <= c1; xx++) {
              var q = (yy * w + xx) * 4;
              ar += s[q]; ag += s[q + 1]; ab += s[q + 2]; n++;
            }
          }
          sr = ar / n; sg = ag / n; sb = ab / n;
        }
        if (nama === 'Clone') {
          // Clone memakai blend kuas: hasil = blend(awal, sumber), dicampur dengan mask
          var cR = campurKanal(s[k4], sr, mode), cG = campurKanal(s[k4 + 1], sg, mode), cB = campurKanal(s[k4 + 2], sb, mode);
          out[k4]     = s[k4]     + (cR - s[k4])     * mv;
          out[k4 + 1] = s[k4 + 1] + (cG - s[k4 + 1]) * mv;
          out[k4 + 2] = s[k4 + 2] + (cB - s[k4 + 2]) * mv;
        } else {
          out[k4]     = s[k4]     + (sr - s[k4])     * mv;
          out[k4 + 1] = s[k4 + 1] + (sg - s[k4 + 1]) * mv;
          out[k4 + 2] = s[k4 + 2] + (sb - s[k4 + 2]) * mv;
        }
      }
    }
    snap.data.set(out);
    ctx.putImageData(snap, bx0, by0);
    tandaiTanpaHapus(o);
  }

  // Satu langkah dari titik ke titik (UV): interpolasi dengan spacing yang sama seperti kuas Draw
  function langkahKhusus(u, v) {
    var o = khusus.o, c = o.paintCanvas, W = c.width, H = c.height;
    var x1 = u * W, y1 = (1 - v) * H;
    var rad = parseFloat(document.getElementById('tp-radius').value) * W;
    if (!khusus.last) {
      dabKhusus(o, x1, y1, khusus.nama, null, khusus.off);
      khusus.last = { x: x1, y: y1 };
      return;
    }
    var x0 = khusus.last.x, y0 = khusus.last.y;
    var jarak = Math.hypot(x1 - x0, y1 - y0);
    var langkah = Math.max(1, Math.ceil(jarak / Math.max(1, rad * 2 * SPACING)));
    for (var i = 1; i <= langkah; i++) {
      var t = i / langkah;
      var xa = x0 + (x1 - x0) * t, ya = y0 + (y1 - y0) * t;
      dabKhusus(o, xa, ya, khusus.nama, khusus.last, khusus.off);
      khusus.last = { x: xa, y: ya };
    }
  }

  function pasangKlikDanSapuan() {
    window.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !modePaint()) return;
      var canvas = document.getElementById('uv-preview-canvas');
      if (!canvas || e.target !== canvas) return;
      var nama = alatAktif();
      if (nama === 'Fill') {
        e.stopImmediatePropagation();
        var oF = root.uvHelp && root.uvHelp.uvEditObj();
        var tF = uvTitik(e);
        if (oF && oF.mesh && tF) bucketFill(oF, tF[0], tF[1]);
        return;
      }
      if (nama !== 'Soften' && nama !== 'Smear' && nama !== 'Clone') return;
      e.stopImmediatePropagation();
      var o = root.uvHelp && root.uvHelp.uvEditObj();
      var t = uvTitik(e);
      if (!o || !o.mesh || !t) return;
      siapkanTekstur(o);

      // Clone: Ctrl+klik menetapkan sumber, lalu klik biasa mulai menyalin dari sumber itu
      if (nama === 'Clone') {
        if (e.ctrlKey) {
          o.cloneSumberUV = [t[0], t[1]];
          toast('Sumber clone diset');
          return;
        }
        if (!o.cloneSumberUV) { toast('Ctrl+klik dulu untuk menentukan sumber clone'); return; }
      }

      var c = o.paintCanvas, W = c.width, H = c.height;
      var off = null;
      if (nama === 'Clone') {
        var su = o.cloneSumberUV;
        // offset dalam piksel: sumber - tujuan (y kebalikan karena v ke atas)
        off = [(su[0] - t[0]) * W, (t[1] - su[1]) * H];
      }
      catatUndo(o);
      khusus = { o: o, nama: nama, last: null, off: off };
      langkahKhusus(t[0], t[1]);
    }, true);

    window.addEventListener('pointermove', function (e) {
      if (!khusus) return;
      e.stopImmediatePropagation();
      var t = uvTitik(e);
      if (t) langkahKhusus(t[0], t[1]);
    }, true);

    var selesai = function (e) {
      if (!khusus) return;
      e.stopImmediatePropagation();
      var o = khusus.o;
      khusus = null;
      segarUV(o);
    };
    window.addEventListener('pointerup', selesai, true);
    window.addEventListener('pointercancel', selesai, true);
  }

  // Aktifkan Fill, Soften, Smear, dan Clone di kolom alat kiri (Mask belum ada)
  function pasangKolomAlat() {
    var tries = 0;
    var timer = setInterval(function () {
      var kol = document.getElementById('tp-uv-tools');
      if (kol) {
        clearInterval(timer);
        var tombol = Array.prototype.slice.call(kol.querySelectorAll('button'));
        tombol.forEach(function (b) {
          var img = b.querySelector('img');
          var nama = img ? img.alt : '';
          if (nama === 'Fill' || nama === 'Soften' || nama === 'Smear' || nama === 'Clone') {
            b.disabled = false;
            b.title = nama;
          }
          b.addEventListener('click', function () {
            if (b.disabled) return;
            tombol.forEach(function (x) { x.classList.toggle('aktif', x === b); });
          });
        });
      } else if (++tries > 120) clearInterval(timer);
    }, 250);
  }

  pasangKolomAlat();
  pasangKlikDanSapuan();
})(typeof window !== 'undefined' ? window : globalThis);

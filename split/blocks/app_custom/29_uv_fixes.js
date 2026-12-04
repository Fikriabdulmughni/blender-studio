// ===== UV Editor: perbaikan tampilan bertahap (Issue #25) =====
// Tahap 1: toolbar kiri (#uv-toolbar) turun di bawah baris mode (Titik, Sisi, Muka, Pulau),
// supaya tidak menutupi tombol mode. Tidak mengubah logika.
(function () {
  'use strict';
  var css = [
    '#uv-toolbar { top: 56px !important; }',
    // Area kosong toolbar tidak menangkap sentuhan: pinch, geser, dan tap di kanvas tetap jalan
    '#uv-toolbar { pointer-events: none; }',
    '#uv-toolbar > * { pointer-events: auto; }'
  ].join('\n');
  var st = document.createElement('style');
  st.id = 'uv-fixes-css';
  st.textContent = css;
  document.head.appendChild(st);
})();

// Tahap 2: menu Image hanya berisi Open Image (seperti Blender). Clear Image dan Use as Texture
// dihapus dari menu. Tombolnya tetap ada di DOM, jadi tidak ada yang rusak.
(function () {
  'use strict';
  var BUANG = ['Clear Image', 'Use as Texture'];
  var tries = 0;
  var timer = setInterval(function () {
    var bar = document.getElementById('uv-menubar');
    if (bar) {
      clearInterval(timer);
      Array.prototype.forEach.call(bar.querySelectorAll('div > div'), function (item) {
        if (BUANG.indexOf((item.textContent || '').trim()) !== -1 && item.children.length === 0) item.remove();
      });
    } else if (++tries > 120) clearInterval(timer);
  }, 250);
})();

// Tahap 3: setelah gambar latar dibuka, kanvas di-frame ke gambar (seperti Frame Image di Blender),
// supaya gambar langsung terlihat walaupun zoom sebelumnya mengikuti UV model.
(function () {
  'use strict';
  var tries = 0;
  var timer = setInterval(function () {
    var input = document.getElementById('uv-bg-input');
    if (input && window.uvEd) {
      clearInterval(timer);
      input.addEventListener('change', function () {
        var prev = uvEd.bg;
        var n = 0;
        var iv = setInterval(function () {
          if (uvEd.bg && uvEd.bg !== prev && uvEd.bg.complete) {
            clearInterval(iv);
            var home = document.getElementById('uv-home');
            if (home) home.click();
          } else if (++n > 100) clearInterval(iv);
        }, 50);
      });
    } else if (++tries > 120) clearInterval(timer);
  }, 250);
})();

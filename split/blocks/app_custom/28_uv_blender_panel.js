// ===== UV Editor: panel seperti Blender 3.4.1 (tanpa baris tombol di bawah kanvas) =====
// Semua aksi sudah ada di header menu (View, Select, Image, UV) dan toolbar kiri.
// Baris di bawah kanvas disembunyikan (display: none), tombolnya tetap ada di DOM,
// jadi menu tetap bisa memanggilnya lewat .click(). Tidak mengubah logika UV.
(function () {
  'use strict';
  function hideBelowCanvas(canvas) {
    var panel = canvas.parentElement;
    if (!panel) return false;
    var hidden = 0;
    // 1) baris petunjuk "Tap to select, drag selection to move UV."
    Array.prototype.forEach.call(panel.children, function (el) {
      if (el !== canvas && /Tap to select/.test(el.textContent || '')) { el.style.display = 'none'; hidden++; }
    });
    // 2) baris Open Image (sudah ada di menu Image > Open Image)
    var openBtn = document.getElementById('uv-bg-open');
    if (openBtn && openBtn.parentElement && openBtn.parentElement !== panel) { openBtn.parentElement.style.display = 'none'; hidden++; }
    // 3) baris proyeksi (Smart UV, Planar, Cylindrical, Spherical; ada di menu UV)
    var proj = document.querySelector('[data-uvproj]');
    if (proj && proj.parentElement && proj.parentElement !== panel) { proj.parentElement.style.display = 'none'; hidden++; }
    return hidden > 0;
  }
  var tries = 0;
  var timer = setInterval(function () {
    var canvas = document.getElementById('uv-preview-canvas');
    if (canvas && canvas.parentElement && document.getElementById('uv-menubar')) {
      clearInterval(timer);
      hideBelowCanvas(canvas);
    } else if (++tries > 120) clearInterval(timer);
  }, 250);
})();

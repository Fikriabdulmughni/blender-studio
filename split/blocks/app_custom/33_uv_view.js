// ===== UV Editor: mode View (seperti SI_MODE_VIEW di Blender 3.4.1) =====
// Di mode View, gambar hanya dilihat: tidak bisa menggambar, tidak bisa memilih atau menggeser UV.
// Pan dengan tombol tengah dan zoom dengan roda tetap jalan.
// Toolbar UV hanya tampil di mode UV Editor (di mode Paint dan View disembunyikan).
// Mode View berlaku di dropdown mode panel UV (uv-mode-select).
(function (root) {
  'use strict';

  function modeSelect() { return document.getElementById('uv-mode-select'); }

  function isView() {
    var s = modeSelect();
    return !!s && s.value === 'view';
  }

  // Blokir klik kiri di kanvas UV saat mode View: tidak ada pilih, geser, atau gambar
  function blokir(e) {
    if (e.button !== 0 || !isView()) return;
    var c = document.getElementById('uv-preview-canvas');
    if (!c || e.target !== c) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  }

  function aktifkanView() {
    var s = modeSelect();
    if (!s) return;
    var op = s.querySelector('option[value="view"]');
    if (op) { op.disabled = false; op.textContent = 'View'; }
    s.addEventListener('change', function () {
      var ut = document.getElementById('uv-toolbar');
      // Toolbar UV hanya untuk mode UV Editor. Paint dan View menyembunyikannya.
      if (ut) ut.style.display = s.value === 'uv' ? '' : 'none';
    });
    window.addEventListener('pointerdown', blokir, true);
    window.addEventListener('pointerup', blokir, true);
    window.addEventListener('click', blokir, true);
  }

  var tries = 0;
  var timer = setInterval(function () {
    if (modeSelect() && document.getElementById('uv-preview-canvas')) {
      clearInterval(timer);
      aktifkanView();
    } else if (++tries > 120) clearInterval(timer);
  }, 250);
})(typeof window !== 'undefined' ? window : globalThis);

// ===== Texture Paint: bar warna dan radius pindah ke panel UV saat mode Paint (seperti header Image Editor) =====
// Saat mode Paint di panel UV dipilih, bar (#texture-mode-bar) dipindah ke bawah menubar panel UV.
// Baris kuas di dalam bar disembunyikan (kolom alat kiri sudah ada), dan kolom alat diposisikan di bawah bar.
// Saat mode lain dipilih, bar kembali ke viewport 3D.
(function (root) {
  'use strict';

  var asal = null;   // { parent, next } tempat bar sebelum dipindah

  function bar() { return document.getElementById('texture-mode-bar'); }

  function gaya() {
    if (document.getElementById('tp-bar-uv-style')) return;
    var s = document.createElement('style');
    s.id = 'tp-bar-uv-style';
    s.textContent =
      '#texture-mode-bar.dalam-uv{position:static !important;transform:none !important;left:auto !important;right:auto !important;' +
      'top:auto !important;bottom:auto !important;width:100% !important;max-width:none !important;border-radius:0 !important;' +
      'box-shadow:none !important;margin:0 !important;background:#2b2b2b !important;}' +
      '#texture-mode-bar.dalam-uv .tp-kuas{display:none !important;}';
    document.head.appendChild(s);
  }

  // Kolom alat kiri diletakkan tepat di bawah bar, supaya tidak menimpa
  function posisiKolom() {
    var b = bar();
    var kol = document.getElementById('tp-uv-tools');
    if (!b || !kol || !kol.offsetParent) return;
    var op = kol.offsetParent.getBoundingClientRect();
    var br = b.getBoundingClientRect();
    kol.style.top = Math.round(br.bottom - op.top + 6) + 'px';
  }

  function pindah(keUv) {
    var b = bar();
    var menubar = document.getElementById('uv-menubar');
    if (!b || !menubar) return;
    if (keUv) {
      if (!asal) asal = { parent: b.parentElement, next: b.nextSibling };
      menubar.parentElement.insertBefore(b, menubar.nextSibling);
      b.classList.add('dalam-uv');
      requestAnimationFrame(posisiKolom);
    } else {
      b.classList.remove('dalam-uv');
      if (asal) { asal.parent.insertBefore(b, asal.next); asal = null; }
    }
  }

  var tries = 0;
  var timer = setInterval(function () {
    var s = document.getElementById('uv-mode-select');
    if (s && bar() && document.getElementById('uv-menubar')) {
      clearInterval(timer);
      gaya();
      s.addEventListener('change', function () { pindah(s.value === 'paint'); });
    } else if (++tries > 120) clearInterval(timer);
  }, 250);
})(typeof window !== 'undefined' ? window : globalThis);

// ===== Texture Paint: bar warna dan radius pindah ke panel UV saat mode Paint (seperti header Image Editor) =====
// Saat mode Paint di panel UV dipilih, bar (#texture-mode-bar) dipindah ke bawah menubar panel UV.
// Saat mode lain dipilih, bar dikembalikan ke tempat asalnya (mengambang di viewport 3D).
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
      'box-shadow:none !important;margin:0 !important;background:#2b2b2b !important;}';
    document.head.appendChild(s);
  }

  function pindah(keUv) {
    var b = bar();
    var menubar = document.getElementById('uv-menubar');
    if (!b || !menubar) return;
    if (keUv) {
      if (!asal) asal = { parent: b.parentElement, next: b.nextSibling };
      menubar.parentElement.insertBefore(b, menubar.nextSibling);
      b.classList.add('dalam-uv');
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

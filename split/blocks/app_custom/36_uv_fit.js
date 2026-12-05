// ===== Kanvas UV muat di area panel (Issue #43 / UV-7) =====
// Di mode Paint, panel UV memuat menu, bar Texture Paint, mode bar, lalu kanvas. Tanpa ini
// kanvas meluap keluar dari area dan bagian bawahnya jatuh ke viewport 3D.
// Perbaikan: bar Texture Paint di panel UV jadi satu baris yang bisa digeser, duplikat
// context-floating-bar di panel UV disembunyikan, dan kanvas dibuat persegi sesuai sisa ruang.
(function () {
  'use strict';
  function gayaUv() {
    if (document.getElementById('uv-overlap-style')) return;
    var s = document.createElement('style');
    s.id = 'uv-overlap-style';
    s.textContent =
      '#drawer-uv-content #texture-mode-bar{flex-wrap:nowrap !important;overflow-x:auto;max-height:44px;height:44px;align-items:center;}' +
      '#drawer-uv-content #texture-mode-bar > *{flex:0 0 auto;}';
    document.head.appendChild(s);
  }
  function sembunyikanDuplikat() {
    var d = document.getElementById('drawer-uv-content');
    if (!d) return;
    var cf = d.querySelector('#context-floating-bar');
    if (cf) cf.style.display = 'none';
  }
  function pasang() {
    var kanvas = document.getElementById('uv-preview-canvas');
    if (!kanvas) return false;
    var area = kanvas.closest('.area-body') || (kanvas.parentElement && kanvas.parentElement.parentElement);
    if (!area) return false;
    gayaUv();

    function sesuaikan() {
      sembunyikanDuplikat();
      var ar = area.getBoundingClientRect();
      var kr = kanvas.getBoundingClientRect();
      var diAtas = Math.max(0, kr.top - ar.top);
      var tinggi = area.clientHeight - diAtas - 8;
      // Kolom alat kiri (uv-toolbar, tp-uv-tools) berada di kiri kanvas. Kanvas digeser ke kanan
      // supaya kolom itu tidak menutupi kanvas dan memakan klik.
      kanvas.style.marginLeft = '56px';
      var lebar = kanvas.parentElement.clientWidth - 56;
      var sisi = Math.max(120, Math.floor(Math.min(tinggi, lebar)));
      kanvas.style.width = sisi + 'px';
      kanvas.style.height = sisi + 'px';
    }
    sesuaikan();
    window.addEventListener('resize', sesuaikan);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(sesuaikan);
      ro.observe(area);
      ro.observe(kanvas.parentElement);
    }
    var pilih = document.getElementById('uv-mode-select');
    if (pilih) pilih.addEventListener('change', function () { setTimeout(sesuaikan, 0); });
    return true;
  }
  var tries = 0;
  var timer = setInterval(function () {
    if (pasang() || ++tries > 120) clearInterval(timer);
  }, 250);
})();

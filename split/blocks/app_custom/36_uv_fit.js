// ===== Kanvas UV muat di area panel (Issue #43 / UV-7) =====
// Kanvas UV dibuat persegi dengan sisi terbesar yang muat di area panel, dikurangi menu UV.
// Tanpa ini, kanvas 392 px meluap ke bawah dan tertutup viewport 3D di layar HP.
(function () {
  'use strict';
  function pasang() {
    var kanvas = document.getElementById('uv-preview-canvas');
    var menu = document.getElementById('uv-menubar');
    if (!kanvas || !menu) return false;
    var area = kanvas.closest('.area-body') || (kanvas.parentElement && kanvas.parentElement.parentElement);
    if (!area) return false;

    function sesuaikan() {
      var tinggi = area.clientHeight - menu.offsetHeight - 8;
      var lebar = kanvas.parentElement.clientWidth;
      var sisi = Math.max(120, Math.floor(Math.min(tinggi, lebar)));
      kanvas.style.width = sisi + 'px';
      kanvas.style.height = sisi + 'px';
    }
    sesuaikan();
    window.addEventListener('resize', sesuaikan);
    if (window.ResizeObserver) new ResizeObserver(sesuaikan).observe(area);
    return true;
  }
  var tries = 0;
  var timer = setInterval(function () {
    if (pasang() || ++tries > 120) clearInterval(timer);
  }, 250);
})();

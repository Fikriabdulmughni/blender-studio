// ===== Tombol Bridge yang terlihat di HP =====
// Bar Edit Mode (#edit-mode-bar) disembunyikan oleh setInteractionMode (app_main/10.js),
// sehingga tombol Bridge di dalamnya tidak bisa ditekan. File ini menambahkan tombol kecil
// yang terlihat saat mode Edit aktif. Tombol ini hanya memanggil [data-editop="bridge"]
// yang sudah ada, jadi logika Bridge tidak berubah.
(function () {
'use strict';
let btn = null;

function ensureBtn() {
  if (btn) return btn;
  const st = document.createElement('style');
  st.textContent =
    '#bridge-mobile-btn{position:fixed;right:12px;bottom:calc(72px + env(safe-area-inset-bottom,0px));' +
    'z-index:130;padding:10px 14px;border:0;border-radius:8px;background:#3d6fb5;color:#fff;' +
    'font:600 13px sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.45);display:none;}';
  document.head.appendChild(st);
  btn = document.createElement('button');
  btn.id = 'bridge-mobile-btn';
  btn.type = 'button';
  btn.textContent = 'Bridge';
  btn.addEventListener('click', function () {
    const real = document.querySelector('[data-editop="bridge"]');
    if (real) real.click();
  });
  document.body.appendChild(btn);
  return btn;
}

// Tampilkan hanya saat mode Edit. Dicek tiap frame agar ikut berubah saat mode diganti.
function tick() {
  try {
    const s = window.studio && window.studio.state;
    const show = !!(s && s.interactionMode === 'edit');
    const b = ensureBtn();
    const want = show ? 'block' : 'none';
    if (b.style.display !== want) b.style.display = want;
  } catch (e) { /* abaikan agar loop tidak berhenti */ }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
})();

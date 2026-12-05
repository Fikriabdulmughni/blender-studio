// ===== Tombol P (Separate) di bar keyboard =====
// Didaftarkan ke StudioKeys (bar keyboard di layar HP). Menekan tombol ini mengirim shortcut P
// yang sama dengan keyboard: di Edit Mode membuka menu Separate (13.js).
// Grup 'Lainnya' supaya tombol ini tampil di filter dan di menu Atur (grup 'Edit' tidak dikenal bar).
(function () {
'use strict';
function register() {
  if (!window.StudioKeys || typeof window.StudioKeys.register !== 'function') return false;
  window.StudioKeys.register({
    id: 'separate-p',
    label: 'P',
    key: 'p',
    group: 'Lainnya',
    title: 'Separate (di Edit Mode): By Selection, By Loose Parts, By Material'
  });
  return true;
}
if (!register()) {
  // Jaga-jaga jika StudioKeys belum siap saat file ini dijalankan
  const iv = setInterval(() => { if (register()) clearInterval(iv); }, 200);
}
})();

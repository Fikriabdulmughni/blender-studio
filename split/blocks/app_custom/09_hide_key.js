// ===== Tombol H (sembunyikan objek) dan Alt+H (tampilkan semua), seperti Blender =====
// Di Object Mode: H menyembunyikan objek yang dipilih, Alt+H menampilkan semua objek.
// Memakai tombol mata yang sudah ada di outliner, jadi perilakunya sama dengan klik mata.
// Di Edit Mode, H (sembunyikan elemen) belum ada: diberi tahu lewat notifikasi.
// Ditangkap dari keyboard (keydown) dan juga dari tombol di bar keyboard (StudioKeys).
(function () {
  'use strict';
  function eyeOf(objId) {
    const row = document.querySelector('#outliner-tree .outliner-row[data-obj-id="' + objId + '"]');
    return row ? row.querySelector('.eye-btn') : null;
  }
  function hideSelected() {
    const S = window.studio;
    if (!S) return;
    if (S.state.interactionMode !== 'object') { S.toast('H: sembunyikan elemen belum ada di Edit Mode'); return; }
    const obj = S.getSelectedObject();
    if (!obj) { S.toast('Tidak ada objek terpilih'); return; }
    if (obj.visible === false) return; // sudah tersembunyi: jangan ditampilkan lagi oleh tombol mata
    const eye = eyeOf(obj.id);
    if (!eye) return;
    S.pushHistory('Hide');
    eye.click();
  }
  function revealAll() {
    const S = window.studio;
    if (!S) return;
    const hidden = S.state.objects.filter(o => o.visible === false);
    if (!hidden.length) { S.toast('Semua objek sudah terlihat'); return; }
    S.pushHistory('Show All');
    hidden.forEach(o => { const eye = eyeOf(o.id); if (eye) eye.click(); });
  }
  // Keyboard fisik: H dan Alt+H (diabaikan saat mengetik di kolom isian atau dengan Ctrl/Meta)
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey) return;
    if ((e.key || '').toLowerCase() !== 'h') return;
    e.preventDefault();
    if (e.altKey) revealAll(); else hideSelected();
  });
  // Tombol di bar keyboard
  function register() {
    if (!window.StudioKeys || typeof window.StudioKeys.register !== 'function' || !window.studio) return false;
    window.StudioKeys.register({
      id: 'hide-h', label: 'H', key: 'h', group: 'Huruf',
      title: 'Sembunyikan objek terpilih (Object Mode). Alt+H: tampilkan semua',
      action() { hideSelected(); }
    });
    window.StudioKeys.register({
      id: 'reveal-alt-h', label: 'Alt+H', key: 'h', mods: ['Alt'], group: 'Kombinasi',
      title: 'Tampilkan semua objek yang disembunyikan',
      action() { revealAll(); }
    });
    return true;
  }
  if (!register()) {
    const iv = setInterval(() => { if (register()) clearInterval(iv); }, 200);
  }
})();

// ===== Area resize, tahap 1: garis pemisah antar area mudah disentuh dan terlihat =====
// Logika geser sudah ada di buildAreaDom (app_main/14.js): rasio disimpan ke localStorage.
// Modul ini hanya memperlebar area sentuh garis (6 px -> 14 px) dan menampilkan garis tipis di tengahnya,
// supaya mudah dipegang jari di HP. Kursor panah dua arah di desktop tetap seperti sebelumnya.
// Tahap 2 (split dan join dari sudut) belum ada.
(function () {
  const st = document.createElement('style');
  st.id = 'area-resize-style';
  st.textContent = [
    '.area-divider { flex: 0 0 14px; background: transparent; position: relative; }',
    '.area-divider:hover { background: transparent; }',
    '.area-divider::after { content: ""; position: absolute; background: #111; border-radius: 1px; }',
    '.area-divider-row::after { left: 6px; top: 0; bottom: 0; width: 2px; }',
    '.area-divider-col::after { top: 6px; left: 0; right: 0; height: 2px; }',
    '.area-divider:hover::after, .area-divider:active::after { background: #3d5678; }'
  ].join('\n');
  document.head.appendChild(st);
})();

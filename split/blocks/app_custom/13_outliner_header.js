// ===== Header Outliner: tombol +Parent, Unparent, CTRL tidak lagi terpotong di layar sempit =====
// Header Outliner sekarang bisa digeser ke samping, dan tombol tidak mengecil atau pecah.
// Hanya CSS. Tidak mengubah fungsi tombol. Hanya berlaku untuk #outliner-panel.
(function () {
  const st = document.createElement('style');
  st.id = 'outliner-header-fix';
  st.textContent = [
    '#outliner-panel .panel-header-bar { overflow-x: auto; overflow-y: hidden; min-width: 0; scrollbar-width: none; }',
    '#outliner-panel .panel-header-bar::-webkit-scrollbar { display: none; }',
    '#outliner-panel .panel-header-bar > div { flex: 0 0 auto; }',
    '#outliner-panel .panel-header-bar > span { flex: 0 0 auto; white-space: nowrap; }'
  ].join('\n');
  document.head.appendChild(st);
})();

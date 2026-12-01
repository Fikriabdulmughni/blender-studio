// ===== Header Outliner =====
// 1. Header bisa digeser ke samping, supaya tombol tidak terpotong di layar sempit.
// 2. Tombol +Parent, Unparent, dan CTRL disembunyikan dari header. Fungsinya tidak hilang:
//    parent tetap lewat tombol P atau klik kanan, dan kode tombol tetap ada (agar tidak merusak
//    pemanggilan di kode lain). Hanya CSS. Tidak mengubah fungsi.
(function () {
  const st = document.createElement('style');
  st.id = 'outliner-header-fix';
  st.textContent = [
    '#outliner-panel .panel-header-bar { overflow-x: auto; overflow-y: hidden; min-width: 0; scrollbar-width: none; }',
    '#outliner-panel .panel-header-bar::-webkit-scrollbar { display: none; }',
    '#outliner-panel .panel-header-bar > div { flex: 0 0 auto; }',
    '#outliner-panel .panel-header-bar > span { flex: 0 0 auto; white-space: nowrap; }',
    '#outliner-panel #btn-set-parent, #outliner-panel #btn-clear-parent, #outliner-panel #outliner-multi-btn { display: none !important; }'
  ].join('\n');
  document.head.appendChild(st);
})();

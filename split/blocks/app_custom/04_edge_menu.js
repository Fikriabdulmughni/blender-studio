// ===== Menu Edge (Ctrl+E di Edit Mode) =====
// Menu ini berisi operasi edge yang sudah ada. Saat ini hanya Bridge Edge Loops.
// Tombol Bridge yang melayang sudah dihapus (Issue #6, sudah dicek di HP). Operasi tetap dijalankan lewat [data-editop="bridge"].
// Di bar keyboard tersedia tombol Ctrl+E yang membuka menu ini.
(function () {
'use strict';

function runBridge() {
  const real = document.querySelector('[data-editop="bridge"]');
  if (real) real.click();
}

function openEdgeMenu() {
  const s = window.studio;
  if (!s || !s.state || s.state.interactionMode !== 'edit') {
    if (s && s.toast) s.toast('Menu Edge hanya di mode edit');
    return;
  }
  s.showPopupMenu('Edge', [
    { label: 'Bridge Edge Loops', act: runBridge }
  ]);
}

// Ctrl+E (atau Cmd+E) di Edit Mode membuka menu Edge
window.addEventListener('keydown', function (e) {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
  if ((e.key || '').toLowerCase() !== 'e') return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
  e.preventDefault();
  openEdgeMenu();
});

// Tombol di bar keyboard
function registerKey() {
  if (!window.StudioKeys) { setTimeout(registerKey, 50); return; }
  window.StudioKeys.register({ id: 'ctrl-e', label: 'Ctrl+E', key: 'e', mods: ['Ctrl'], title: 'Menu Edge (Edit Mode)' });
}
registerKey();
})();

// ===== Tombol Bridge di HP: hanya muncul saat pilihan bisa di-bridge =====
// Tombol muncul di Edit Mode, dan hanya kalau ada minimal dua loop edge yang terpilih
// (dicek dengan PolyBridge.findSelectedLoops). Tombol memanggil [data-editop="bridge"] yang sudah ada.
(function () {
'use strict';
let btn = null, frame = 0, lastShow = null;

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

// Apakah pilihan sekarang bisa di-bridge: minimal dua loop edge terpilih
function canBridge() {
  const s = window.studio && window.studio.state;
  if (!s || s.interactionMode !== 'edit') return false;
  const sel = s.editSelection;
  if (!sel || !sel.edges || sel.edges.length < 2) return false;
  const obj = window.studio.getSelectedObject && window.studio.getSelectedObject();
  if (!obj) return false;
  const poly = window.studio.getPoly(obj);
  if (!poly || !window.PolyBridge) return false;
  const loops = window.PolyBridge.findSelectedLoops(poly, sel.vertIndices || [], sel.edges);
  return loops.length >= 2;
}

// Dicek tiap 10 frame agar ringan. Tombol ikut berubah saat pilihan berubah.
function tick() {
  try {
    if (frame++ % 10 === 0) {
      const b = ensureBtn();
      const show = canBridge();
      if (show !== lastShow) { b.style.display = show ? 'block' : 'none'; lastShow = show; }
    }
  } catch (e) { /* abaikan agar loop tidak berhenti */ }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
})();

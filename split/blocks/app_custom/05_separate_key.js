// ===== Tombol P (Separate) di HP =====
// Di Edit Mode, shortcut P membuka menu Separate (13.js). Tombol ini mengirim shortcut P yang sama,
// jadi perilakunya persis seperti menekan P di keyboard. Muncul hanya di Edit Mode.
(function () {
'use strict';
let btn = null, frame = 0, lastShow = null;

function ensureBtn() {
  if (btn) return btn;
  const st = document.createElement('style');
  st.textContent =
    '#separate-mobile-btn{position:fixed;right:12px;bottom:calc(122px + env(safe-area-inset-bottom,0px));' +
    'z-index:130;padding:10px 14px;border:0;border-radius:8px;background:#5a5a5a;color:#fff;' +
    'font:600 13px sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.45);display:none;}';
  document.head.appendChild(st);
  btn = document.createElement('button');
  btn.id = 'separate-mobile-btn';
  btn.type = 'button';
  btn.textContent = 'Separate (P)';
  btn.addEventListener('click', function () {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'p', bubbles: true }));
  });
  document.body.appendChild(btn);
  return btn;
}

function inEdit() {
  const s = window.studio && window.studio.state;
  return !!(s && s.interactionMode === 'edit');
}

function tick() {
  try {
    if (frame++ % 10 === 0) {
      const b = ensureBtn();
      const show = inEdit();
      if (show !== lastShow) { b.style.display = show ? 'block' : 'none'; lastShow = show; }
    }
  } catch (e) { /* abaikan agar loop tidak berhenti */ }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
})();

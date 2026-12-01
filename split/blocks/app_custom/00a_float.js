// ===== Panel mengambang: bisa diseret, dan angka bisa diseret (seperti Blender) =====
// - Seret judul panel Select (.sel-head) untuk memindahkannya. Posisi disimpan di browser.
// - Seret kolom angka di panel Select dan Adjust Last Operation untuk mengubah nilainya.
//   Geser ke kanan = naik, ke kiri = turun. Tahan Shift untuk gerak lebih halus.
//   Tanpa digeser, ketuk seperti biasa untuk mengetik nilai.
// Panel operasi (Move, Rotate, dst.) punya penyeret sendiri di 00_oplast.js.
(function () {
'use strict';
const KEY = 'studio.float.v1';
let cache = null;
function store() {
  if (!cache) { try { cache = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cache = {}; } }
  return cache;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(store())); } catch (e) { /* abaikan */ } }

function place(el, left, top) {
  const w = el.offsetWidth || 240, h = el.offsetHeight || 40;
  const l = Math.min(Math.max(0, left), Math.max(0, window.innerWidth - w));
  const t = Math.min(Math.max(0, top), Math.max(0, window.innerHeight - h));
  el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.bottom = 'auto'; el.style.right = 'auto';
}

let drag = null, num = null;

function startDrag(panel, e) {
  const r = panel.getBoundingClientRect();
  drag = { el: panel, x: e.clientX, y: e.clientY, left: r.left, top: r.top, id: e.pointerId, moved: false };
}

function startNum(inp, e) {
  const step = parseFloat(inp.step) || 1;
  num = {
    el: inp, x: e.clientX, v: parseFloat(inp.value) || 0, id: e.pointerId, moved: false, step: step,
    min: inp.min !== '' ? parseFloat(inp.min) : null, max: inp.max !== '' ? parseFloat(inp.max) : null,
    decimals: step < 1 ? Math.ceil(-Math.log10(step)) : 0
  };
  try { inp.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
}

document.addEventListener('pointerdown', function (e) {
  const t = e.target;
  if (!t || !t.closest) return;
  if (t.matches && t.matches('input[type=number]') && t.closest('.sel-panel, #opl-panel')) { startNum(t, e); return; }
  const panel = t.closest('.sel-panel');
  if (panel && t.closest('.sel-head') && !t.closest('button,input,select,textarea')) startDrag(panel, e);
}, true);

document.addEventListener('pointermove', function (e) {
  if (drag && e.pointerId === drag.id) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    drag.moved = true;
    place(drag.el, drag.left + dx, drag.top + dy);
    return;
  }
  if (num && e.pointerId === num.id) {
    const dx = e.clientX - num.x;
    if (!num.moved && Math.abs(dx) < 4) return;
    num.moved = true;
    const k = e.shiftKey ? 0.1 : 1;
    let v = num.v + dx * num.step * 0.5 * k; // setiap 2 px = satu langkah
    if (num.min !== null) v = Math.max(num.min, v);
    if (num.max !== null) v = Math.min(num.max, v);
    num.el.value = num.decimals === 0 ? String(Math.round(v)) : v.toFixed(num.decimals);
    num.el.dispatchEvent(new Event('change', { bubbles: true }));
  }
}, true);

function endPointer(e) {
  if (drag && e.pointerId === drag.id) {
    if (drag.moved) {
      const r = drag.el.getBoundingClientRect();
      store()['sel-panel'] = { left: Math.round(r.left), top: Math.round(r.top) };
      save();
    }
    drag = null;
  }
  if (num && e.pointerId === num.id) {
    if (!num.moved) num.el.focus();
    num = null;
  }
}
document.addEventListener('pointerup', endPointer, true);
document.addEventListener('pointercancel', endPointer, true);

// Panel Select dibuat setelah halaman siap, jadi posisi tersimpan dipasang saat elemennya muncul
const timer = setInterval(function () {
  const el = document.getElementById('sel-panel');
  if (!el) return;
  const s = store()['sel-panel'];
  if (s) place(el, s.left, s.top);
  clearInterval(timer);
}, 200);
window.addEventListener('resize', function () {
  const el = document.getElementById('sel-panel'); const s = store()['sel-panel'];
  if (el && s) place(el, s.left, s.top);
});
})();

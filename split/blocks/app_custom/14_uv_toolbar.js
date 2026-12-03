// ===== Tahap 1 UV Editor: toolbar kiri seperti Blender (ikon saja, tampilan) =====
// Tombol yang sudah punya fungsi nyata memanggil tombol yang sudah ada (uv-rot90, uv-scale-up, dst.).
// Tombol lain ditandai "belum" dan menampilkan pesan singkat. Tidak mengubah logika UV.
// Ikon SVG sederhana, supaya kanvas UV lebih lega di HP. Acuan: UV_EDITOR.md bagian 1.
(function () {
'use strict';
function ikon(isi) {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + isi + '</svg>';
}
var ITEMS = [
  { id: 'select', title: 'Pilih (kotak)', act: null, aktif: true,
    svg: ikon('<rect x="4" y="4" width="16" height="16" stroke-dasharray="3 2"/>') },
  { id: 'cursor', title: 'Kursor 2D', act: null, tool: 'cursor',
    svg: ikon('<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>') },
  { id: 'move', title: 'Geser', act: null, tool: 'move',
    svg: ikon('<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>') },
  { id: 'rotate', title: 'Putar 90 derajat', act: 'uv-rot90',
    svg: ikon('<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/>') },
  { id: 'scale', title: 'Skala: perbesar', act: 'uv-scale-up',
    svg: ikon('<path d="M4 20L20 4M20 4h-6M20 4v6M4 20h6M4 20v-6"/>') },
  { id: 'transform', title: 'Transform', act: null, tool: 'transform',
    svg: ikon('<rect x="4" y="4" width="16" height="16"/><path d="M4 12h16M12 4v16"/>') },
  { id: 'annotate', title: 'Catat', act: null, tool: 'annotate',
    svg: ikon('<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/>') },
  { id: 'sample', title: 'Sampel', act: null, tool: 'sample',
    svg: ikon('<path d="M14 6l4 4-8 8H6v-4z"/>') }
];
var TOP_KEY = 'studio.uvtoolbar.top';
var drag = null;
function clampTop(bar, host, t) {
  var max = Math.max(0, host.clientHeight - bar.offsetHeight);
  return Math.min(max, Math.max(0, t));
}
function bindGrip(grip, bar, host) {
  grip.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    e.stopPropagation();
    grip.setPointerCapture(e.pointerId);
    drag = { y: e.clientY, top: parseFloat(bar.style.top) || 0 };
  });
  grip.addEventListener('pointermove', function (e) {
    if (!drag) return;
    e.stopPropagation();
    bar.style.top = clampTop(bar, host, drag.top + (e.clientY - drag.y)) + 'px';
  });
  var selesai = function (e) {
    if (!drag) return;
    drag = null;
    try { grip.releasePointerCapture(e.pointerId); } catch (_) {}
    try { localStorage.setItem(TOP_KEY, bar.style.top); } catch (_) {}
  };
  grip.addEventListener('pointerup', selesai);
  grip.addEventListener('pointercancel', selesai);
}
function tampilPesan(teks) {
  var p = document.getElementById('uv-tool-pesan');
  if (!p) return;
  p.textContent = teks;
  clearTimeout(p._t);
  p._t = setTimeout(function () { p.textContent = ''; }, 1500);
}
function pasang() {
  var canvas = document.getElementById('uv-preview-canvas');
  if (!canvas || document.getElementById('uv-toolbar')) return !!canvas;
  var host = canvas.parentElement;
  if (!host) return false;
  var bar = document.createElement('div');
  bar.id = 'uv-toolbar';
  var topAwal = '40px';
  try { topAwal = localStorage.getItem(TOP_KEY) || topAwal; } catch (_) {}
  bar.setAttribute('style',
    'position:absolute;left:4px;top:' + topAwal + ';display:flex;flex-direction:column;gap:4px;z-index:5;' +
    'background:rgba(30,30,30,.85);padding:4px;border-radius:6px;');
  // Pegangan titik enam: tarik ke atas atau bawah untuk memindah toolbar
  var grip = document.createElement('div');
  grip.id = 'uv-toolbar-grip';
  grip.title = 'Tarik untuk memindah toolbar';
  grip.innerHTML = '<svg viewBox="0 0 12 18" width="14" height="20" aria-hidden="true">' +
    '<circle cx="3" cy="3" r="1.6" fill="#aaa"/><circle cx="9" cy="3" r="1.6" fill="#aaa"/>' +
    '<circle cx="3" cy="9" r="1.6" fill="#aaa"/><circle cx="9" cy="9" r="1.6" fill="#aaa"/>' +
    '<circle cx="3" cy="15" r="1.6" fill="#aaa"/><circle cx="9" cy="15" r="1.6" fill="#aaa"/></svg>';
  grip.setAttribute('style',
    'display:flex;justify-content:center;align-items:center;height:22px;cursor:ns-resize;' +
    'touch-action:none;user-select:none;-webkit-user-select:none;');
  bar.appendChild(grip);
  bindGrip(grip, bar, host);
  ITEMS.forEach(function (it) {
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'uv-tool-' + it.id;
    b.title = it.title;
    b.setAttribute('aria-label', it.title);
    b.innerHTML = it.svg;
    b.setAttribute('style',
      'width:36px;height:36px;padding:0;display:flex;align-items:center;justify-content:center;' +
      'border:0;border-radius:6px;color:#eee;background:' + (it.aktif ? '#3d6fb5' : '#3a3a3a') + ';');
    b.addEventListener('click', function () {
      if (it.act) {
        var real = document.getElementById(it.act);
        if (real) { real.click(); return; }
        tampilPesan('Tombol belum terpasang.');
        return;
      }
      if (it.tool && window.uvToolApi) { window.uvToolApi.set(it.tool); tampilPesan(it.title + ' aktif.'); return; }
      if (it.id === 'select') { if (window.uvToolApi) window.uvToolApi.set('select'); tampilPesan('Mode pilih aktif.'); return; }
      tampilPesan(it.title + ' (belum tersedia).');
    });
    bar.appendChild(b);
  });
  var pesan = document.createElement('div');
  pesan.id = 'uv-tool-pesan';
  pesan.setAttribute('style', 'font-size:11px;color:#ccc;max-width:120px;margin-top:4px;');
  bar.appendChild(pesan);
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.appendChild(bar);
  return true;
}
var tries = 0;
(function tunggu() {
  if (pasang() || tries++ > 100) return;
  setTimeout(tunggu, 300);
})();
})();

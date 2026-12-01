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
  { id: 'cursor', title: 'Kursor 2D (belum tersedia)', act: null,
    svg: ikon('<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>') },
  { id: 'move', title: 'Geser (belum tersedia)', act: null,
    svg: ikon('<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>') },
  { id: 'rotate', title: 'Putar 90 derajat', act: 'uv-rot90',
    svg: ikon('<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/>') },
  { id: 'scale', title: 'Skala: perbesar', act: 'uv-scale-up',
    svg: ikon('<path d="M4 20L20 4M20 4h-6M20 4v6M4 20h6M4 20v-6"/>') },
  { id: 'transform', title: 'Transform (belum tersedia)', act: null,
    svg: ikon('<rect x="4" y="4" width="16" height="16"/><path d="M4 12h16M12 4v16"/>') },
  { id: 'annotate', title: 'Catat (belum tersedia)', act: null,
    svg: ikon('<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/>') },
  { id: 'sample', title: 'Sampel (belum tersedia)', act: null,
    svg: ikon('<path d="M14 6l4 4-8 8H6v-4z"/>') }
];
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
  bar.setAttribute('style',
    'position:absolute;left:4px;top:40px;display:flex;flex-direction:column;gap:4px;z-index:5;' +
    'background:rgba(30,30,30,.85);padding:4px;border-radius:6px;');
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
      if (it.id === 'select') { tampilPesan('Mode pilih aktif.'); return; }
      tampilPesan(it.title + '.');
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

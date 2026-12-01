// ===== Tahap 1 UV Editor: toolbar kiri seperti Blender (tampilan saja) =====
// Tombol yang sudah punya fungsi nyata memanggil tombol yang sudah ada (uv-rot90, uv-scale-up, dst).
// Tombol lain ditandai "belum" dan menampilkan pesan singkat. Tidak mengubah logika UV.
// Acuan: UV_EDITOR.md bagian 1 (toolbar kiri Blender: Select, Cursor, Move, Rotate, Scale, Transform, Annotate, Sample).
(function () {
'use strict';
var ITEMS = [
  { id: 'select', label: 'Pilih', title: 'Select (kotak)', act: null, aktif: true },
  { id: 'cursor', label: 'Kursor', title: 'Cursor 2D', act: null },
  { id: 'move', label: 'Geser', title: 'Move (belum tersedia)', act: null },
  { id: 'rotate', label: 'Putar', title: 'Rotate 90 derajat', act: 'uv-rot90' },
  { id: 'scale', label: 'Skala', title: 'Scale: perbesar', act: 'uv-scale-up' },
  { id: 'transform', label: 'Trans', title: 'Transform (belum tersedia)', act: null },
  { id: 'annotate', label: 'Catat', title: 'Annotate (belum tersedia)', act: null },
  { id: 'sample', label: 'Sampel', title: 'Sample (belum tersedia)', act: null }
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
    b.textContent = it.label;
    b.setAttribute('style',
      'width:52px;padding:6px 2px;font-size:11px;border:0;border-radius:4px;color:#eee;' +
      'background:' + (it.aktif ? '#3d6fb5' : '#3a3a3a') + ';');
    b.addEventListener('click', function () {
      if (it.act) {
        var real = document.getElementById(it.act);
        if (real) { real.click(); return; }
        tampilPesan('Tombol ' + it.label + ' belum terpasang.');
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

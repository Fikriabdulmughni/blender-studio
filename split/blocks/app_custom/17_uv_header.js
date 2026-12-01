// ===== UV Editor: header satu baris dan tombol maksimalkan area UV =====
// Menu View, Select, Image, UV dibuat satu baris (tidak bertumpuk).
// Tombol maksimalkan (ikon di kanan header) membuat area UV memenuhi layar. Ketuk lagi, atau tekan Esc, untuk kembali.
// Acuan: screenshot Blender (UV_EDITOR.md bagian 1): header UV satu baris.
(function () {
'use strict';
var css = [
  '#uv-menubar { flex-wrap: nowrap !important; white-space: nowrap; align-items: center; }',
  '#uv-menubar > div > button { font-size: 10px !important; padding: 2px 4px !important; }',
  '#uv-max-btn { margin-left: auto; background: #3a3a3a; border: 0; color: #eee; border-radius: 4px; width: 28px; height: 22px; font-size: 13px; padding: 0; cursor: pointer; }',
  '.area-leaf.uv-max { position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important; width: 100vw !important; height: 100vh !important; z-index: 900 !important; background: #171717; padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); box-sizing: border-box; }',
  '.area-leaf.uv-max > .area-body { height: 100%; }'
].join('\n');

function pasangGaya() {
  if (document.getElementById('uv-header-style')) return;
  var st = document.createElement('style');
  st.id = 'uv-header-style';
  st.textContent = css;
  document.head.appendChild(st);
}

function gantiMaks(canvas, b) {
  var leaf = canvas.closest('.area-leaf');
  if (!leaf) return;
  var on = leaf.classList.toggle('uv-max');
  // Induk kanvas (drawer UV) harus jadi kolom flex penuh tinggi, supaya kanvas ikut membesar
  var drawer = canvas.parentElement;
  if (drawer) {
    drawer.style.display = on ? 'flex' : '';
    drawer.style.flexDirection = on ? 'column' : '';
    drawer.style.height = on ? '100%' : '';
  }
  canvas.style.flex = on ? '1 1 0' : '';
  canvas.style.minHeight = on ? '0' : '';
  b.textContent = on ? '\u2921' : '\u2922';
  b.title = on ? 'Kembalikan ukuran area UV' : 'Maksimalkan area UV';
  // Kanvas menyesuaikan ukuran barunya setelah layout berubah
  setTimeout(function () { if (window.uvHelp) window.uvHelp.drawUVPreview(); }, 60);
}

function pasang() {
  var bar = document.getElementById('uv-menubar');
  var canvas = document.getElementById('uv-preview-canvas');
  if (!bar || !canvas) return false;
  pasangGaya();
  if (document.getElementById('uv-max-btn')) return true;
  var b = document.createElement('button');
  b.type = 'button';
  b.id = 'uv-max-btn';
  b.textContent = '\u2922';
  b.title = 'Maksimalkan area UV';
  b.addEventListener('click', function (e) { e.stopPropagation(); gantiMaks(canvas, b); });
  bar.appendChild(b);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var leaf = canvas.closest('.area-leaf');
    if (leaf && leaf.classList.contains('uv-max')) gantiMaks(canvas, b);
  });
  return true;
}

var tries = 0;
(function tunggu() {
  if (pasang() || tries++ > 120) return;
  setTimeout(tunggu, 250);
})();
})();

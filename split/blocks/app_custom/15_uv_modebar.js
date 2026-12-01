// ===== Tahap 2a/2b UV Editor: baris mode seleksi di bawah menu header (seperti Blender) =====
// Titik dan Muka memanggil tombol yang sudah ada (uv-mode-vert, uv-mode-face).
// Sisi dan Pulau memanggil window.uvSetMode (app_custom/16_uv_edge_island.js).
// Tombol yang aktif diberi warna biru. Acuan: UV_EDITOR.md bagian 1.
(function () {
'use strict';
var MODE = [
  { id: 'vertex', label: 'Titik', title: 'Mode titik UV', act: 'uv-mode-vert' },
  { id: 'edge', label: 'Sisi', title: 'Mode sisi UV: tap garis untuk memilih', act: null },
  { id: 'face', label: 'Muka', title: 'Mode muka UV', act: 'uv-mode-face' },
  { id: 'island', label: 'Pulau', title: 'Mode pulau UV: tap untuk memilih satu pulau', act: null }
];
function tandai() {
  var mode = window.uvEd && window.uvEd.mode;
  MODE.forEach(function (m) {
    var b = document.getElementById('uv-modebtn-' + m.id);
    if (b) b.style.background = (m.id === mode) ? '#4a6fa5' : '#3a3a3a';
  });
}
function pasang() {
  var menubar = document.getElementById('uv-menubar');
  if (!menubar) return false;
  if (document.getElementById('uv-modebar')) return true;
  var row = document.createElement('div');
  row.id = 'uv-modebar';
  row.setAttribute('style',
    'display:flex;gap:4px;padding:4px 6px;background:#2a2a2a;align-items:center;flex-wrap:wrap;');
  MODE.forEach(function (m) {
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'uv-modebtn-' + m.id;
    b.title = m.title;
    b.textContent = m.label;
    b.setAttribute('style',
      'padding:4px 8px;font-size:11px;border:0;border-radius:4px;color:#eee;background:#3a3a3a;');
    b.addEventListener('click', function () {
      if (m.act) {
        var real = document.getElementById(m.act);
        if (real) { real.click(); tandai(); return; }
      }
      if (window.uvSetMode && window.uvSetMode(m.id)) { tandai(); return; }
      var p = document.getElementById('uv-modebar-pesan');
      if (p) {
        p.textContent = m.title + '.';
        clearTimeout(p._t);
        p._t = setTimeout(function () { p.textContent = ''; }, 1500);
      }
    });
    row.appendChild(b);
  });
  var pesan = document.createElement('span');
  pesan.id = 'uv-modebar-pesan';
  pesan.setAttribute('style', 'font-size:11px;color:#ccc;margin-left:4px;');
  row.appendChild(pesan);
  menubar.insertAdjacentElement('afterend', row);
  setInterval(tandai, 400);
  return true;
}
var tries = 0;
(function tunggu() {
  if (pasang() || tries++ > 100) return;
  setTimeout(tunggu, 300);
})();
})();

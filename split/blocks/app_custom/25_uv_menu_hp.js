// ===== UV Editor: menu UV ramah ponsel =====
// Dropdown menu UV (View, Select, Image, UV) dibatasi tingginya dan bisa di-scroll,
// sehingga item di bawah tidak keluar dari layar. Area sentuh tiap item dibuat minimal 34 px.
// Tidak mengubah logika menu. Item yang ditambahkan modul lain (Stitch, Snap, dst.) ikut kena gaya ini.
(function () {
'use strict';
var css = [
  '#uv-menubar .uv-menu-drop { max-height: min(55vh, 320px); overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; min-width: 170px; }',
  '#uv-menubar .uv-menu-drop > div { min-height: 34px; box-sizing: border-box; padding: 8px 12px !important; font-size: 13px; line-height: 18px; display: flex; align-items: center; }',
  '#uv-menubar .uv-menu-drop > div:active { background: #3a3a3a; }'
].join('\n');

function pasangGaya() {
  if (document.getElementById('uv-menu-hp-style')) return;
  var st = document.createElement('style');
  st.id = 'uv-menu-hp-style';
  st.textContent = css;
  document.head.appendChild(st);
}

// Tandai dropdown: setiap pembungkus berisi tombol judul lalu dropdown
function tandai() {
  var bar = document.getElementById('uv-menubar'); if (!bar) return false;
  var ada = false;
  Array.prototype.forEach.call(bar.children, function (wrap) {
    var drop = wrap.lastElementChild;
    if (drop && drop !== wrap.firstElementChild) { drop.classList.add('uv-menu-drop'); ada = true; }
  });
  return ada;
}

pasangGaya();
var tries = 0;
(function tunggu() {
  if (tandai()) return;
  if (tries++ < 120) setTimeout(tunggu, 250);
})();
})();

// ===== Texture Paint (Issue #43): simpan gambar hasil paint sebagai PNG =====
// Tombol "Simpan PNG" ada di bar Texture Paint dan di menubar panel UV.
// Mengunduh tekstur objek terpilih (paintCanvas), atau tekstur asli kalau belum pernah dipaint.
// Catatan HP: unduhan lewat tautan butuh browser yang mendukung atribut download.
(function (root) {
  'use strict';

  function toast(pesan) {
    if (root.uvHelp && root.uvHelp.showToast) root.uvHelp.showToast(pesan);
  }

  function simpanPng() {
    var o = root.studio && root.studio.getSelectedObject();
    if (!o) { toast('Pilih objek dulu'); return; }
    var c = o.paintCanvas;
    if (!c) { toast('Belum ada gambar yang dipaint'); return; }
    c.toBlob(function (blob) {
      if (!blob) { toast('Gagal membuat PNG'); return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = ((o.name || 'tekstur') + '_paint').replace(/[^\w\-]+/g, '_') + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('PNG disimpan: ' + a.download);
    }, 'image/png');
  }

  function tombol(id, teks, judul) {
    var b = document.createElement('button');
    b.id = id;
    b.textContent = teks;
    b.title = judul;
    b.className = 'ctx-pill-btn';
    b.style.cssText = 'min-height:36px;padding:0 10px;';
    b.addEventListener('click', simpanPng);
    return b;
  }

  var tries = 0;
  var timer = setInterval(function () {
    var reset = document.getElementById('tp-reset');
    var menubar = document.getElementById('uv-menubar');
    if (reset && menubar) {
      clearInterval(timer);
      if (!document.getElementById('tp-simpan-png')) {
        reset.parentElement.insertBefore(tombol('tp-simpan-png', 'Simpan PNG', 'Simpan gambar paint sebagai PNG'), reset.nextSibling);
      }
      if (!document.getElementById('uv-simpan-png')) {
        var b2 = document.createElement('button');
        b2.id = 'uv-simpan-png';
        b2.textContent = 'Simpan PNG';
        b2.title = 'Simpan gambar paint sebagai PNG';
        b2.style.cssText = 'background:none;border:none;color:#ddd;padding:3px 6px;font:11px sans-serif;border-radius:3px;';
        b2.addEventListener('click', simpanPng);
        menubar.appendChild(b2);
      }
    } else if (++tries > 120) clearInterval(timer);
  }, 250);
})(typeof window !== 'undefined' ? window : globalThis);

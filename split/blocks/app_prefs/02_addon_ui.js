// Tab Add-ons di Preferences, gaya Blender (Issue #51).
// Ada pencarian, filter kategori, saklar nyala/mati, dan baris yang bisa dibuka untuk
// melihat deskripsi. Dirender ulang setiap jendela Preferences dibuka.
(function () {
  'use strict';
  if (!window.Addons) return;

  var expanded = {}; // id add-on -> true kalau baris sedang dibuka

  function el(tag, css, teks) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (teks != null) e.textContent = teks;
    return e;
  }

  function isiFilterKategori(daftar) {
    var sel = document.getElementById('pref-addon-cat');
    if (!sel) return;
    var nilai = sel.value || 'Semua';
    var kats = ['Semua'];
    daftar.forEach(function (a) { if (kats.indexOf(a.category) < 0) kats.push(a.category); });
    sel.innerHTML = '';
    kats.forEach(function (k) {
      var o = document.createElement('option');
      o.value = k;
      o.textContent = k;
      sel.appendChild(o);
    });
    sel.value = kats.indexOf(nilai) >= 0 ? nilai : 'Semua';
  }

  function render() {
    var wadah = document.getElementById('pref-addon-list');
    if (!wadah) return;
    var semua = window.Addons.list();
    isiFilterKategori(semua);

    var cari = (document.getElementById('pref-addon-search').value || '').trim().toLowerCase();
    var kat = document.getElementById('pref-addon-cat').value || 'Semua';

    var tampil = semua.filter(function (a) {
      if (kat !== 'Semua' && a.category !== kat) return false;
      if (!cari) return true;
      return (a.name + ' ' + a.desc + ' ' + a.category).toLowerCase().indexOf(cari) >= 0;
    });

    wadah.innerHTML = '';
    var galat = window.Addons.fileErrors ? window.Addons.fileErrors() : {};
    Object.keys(galat).forEach(function (k) {
      wadah.appendChild(el('div', 'color: #ff7a7a; font-size: 10px; padding: 4px 0;', 'File gagal dimuat: ' + k + ' (' + galat[k] + ')'));
    });
    if (!tampil.length) {
      wadah.appendChild(el('div', 'opacity: 0.6; padding: 8px 0;', 'Tidak ada add-on yang cocok.'));
      return;
    }

    tampil.forEach(function (a) {
      var baris = el('div', 'border-bottom: 1px solid rgba(255,255,255,0.08); padding: 4px 0;');

      var atas = el('div', 'display: flex; align-items: center; gap: 6px;');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = a.enabled;
      cb.title = a.enabled ? 'Matikan add-on' : 'Nyalakan add-on';
      cb.addEventListener('change', function () {
        window.Addons.setEnabled(a.id, cb.checked);
        render();
      });

      var nama = el('span', 'flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis;', a.name);
      nama.title = a.category;

      var panah = el('button', 'background: transparent; border: 0; color: inherit; cursor: pointer; font-size: 12px; padding: 2px 4px;', expanded[a.id] ? '▾' : '▸');
      panah.type = 'button';
      panah.title = 'Lihat detail';
      panah.addEventListener('click', function () {
        expanded[a.id] = !expanded[a.id];
        render();
      });

      atas.appendChild(cb);
      atas.appendChild(nama);
      atas.appendChild(panah);
      baris.appendChild(atas);

      if (expanded[a.id]) {
        var detail = el('div', 'font-size: 10px; opacity: 0.75; padding: 4px 0 2px 24px;');
        detail.appendChild(el('div', '', 'Kategori: ' + a.category));
        detail.appendChild(el('div', 'margin-top: 2px;', a.desc));
        if (a.error) detail.appendChild(el('div', 'color: #ff7a7a; margin-top: 2px;', 'Gagal: ' + a.error));
        if (a.source) {
          var hapus = el('button', 'margin-top: 6px; font-size: 11px; padding: 3px 8px;', 'Hapus add-on (file ' + a.source + ')');
          hapus.type = 'button';
          hapus.className = 'blender-btn';
          hapus.addEventListener('click', function () {
            if (window.confirm('Hapus file add-on "' + a.source + '"?')) window.Addons.removeFile(a.source);
          });
          detail.appendChild(hapus);
        }
        baris.appendChild(detail);
      }
      wadah.appendChild(baris);
    });
  }

  document.getElementById('pref-addon-search').addEventListener('input', render);
  document.getElementById('pref-addon-cat').addEventListener('change', render);

  var tombol = document.getElementById('btn-open-prefs');
  if (tombol) tombol.addEventListener('click', render);
  window.Addons.renderList = render;
})();

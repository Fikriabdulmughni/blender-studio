// Daftar add-on di jendela Preferences (Issue #51).
// Dirender ulang setiap jendela Preferences dibuka, supaya status selalu sesuai.
(function () {
  'use strict';
  if (!window.Addons) return;

  function render() {
    var wadah = document.getElementById('pref-addon-list');
    if (!wadah) return;
    wadah.innerHTML = '';
    window.Addons.list().forEach(function (a) {
      var baris = document.createElement('div');
      baris.style.cssText = 'padding: 4px 0; border-bottom: 1px solid rgba(255,255,255,0.08);';

      var lab = document.createElement('label');
      lab.style.cssText = 'display: flex; align-items: center; gap: 6px; cursor: pointer;';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = a.enabled;
      cb.addEventListener('change', function () {
        window.Addons.setEnabled(a.id, cb.checked);
        render();
      });
      var nama = document.createElement('span');
      nama.textContent = a.name;
      lab.appendChild(cb);
      lab.appendChild(nama);
      baris.appendChild(lab);

      var ket = document.createElement('div');
      ket.style.cssText = 'font-size: 10px; opacity: 0.7; padding-left: 20px;';
      ket.textContent = a.desc;
      baris.appendChild(ket);

      if (a.error) {
        var err = document.createElement('div');
        err.style.cssText = 'font-size: 10px; color: #ff7a7a; padding-left: 20px;';
        err.textContent = 'Gagal: ' + a.error;
        baris.appendChild(err);
      }
      wadah.appendChild(baris);
    });
  }

  var tombol = document.getElementById('btn-open-prefs');
  if (tombol) tombol.addEventListener('click', render);
  window.Addons.renderList = render;
})();

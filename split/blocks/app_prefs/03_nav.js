// Navigasi kiri jendela Preferences, gaya Blender (Issue #51).
// Klik kategori menampilkan bagiannya. Kategori tanpa pengaturan menampilkan pesan kosong.
(function () {
  'use strict';

  var nav = document.getElementById('prefs-nav');
  if (!nav) return;
  var secs = document.querySelectorAll('.prefs-content .prefs-sec');
  var kosong = document.querySelector('.prefs-content .prefs-empty');

  function pilih(target) {
    var tombol = nav.querySelectorAll('button');
    Array.prototype.forEach.call(tombol, function (b) {
      b.classList.toggle('active', b.getAttribute('data-target') === target);
    });
    var adaBagian = false;
    Array.prototype.forEach.call(secs, function (s) {
      var cocok = s.getAttribute('data-cat') === target;
      s.hidden = !cocok;
      if (cocok) adaBagian = true;
    });
    if (kosong) kosong.hidden = adaBagian;
  }

  nav.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-target]');
    if (!b) return;
    pilih(b.getAttribute('data-target'));
  });

  // Input dan Add-ons punya bagian sendiri, sisanya memakai pesan kosong.
  var tombolBuka = document.getElementById('btn-open-prefs');
  if (tombolBuka) tombolBuka.addEventListener('click', function () {
    var aktif = nav.querySelector('button.active');
    pilih(aktif ? aktif.getAttribute('data-target') : 'input');
  });
  pilih('input');
})();

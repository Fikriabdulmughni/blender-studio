// ===== Gembok rasio skala (Issue #38) =====
// Saat tombol "Kunci" di baris Scale aktif, mengubah satu nilai skala (X, Y, atau Z)
// juga mengubah dua nilai lain dengan rasio yang sama, seperti gembok di Godot/Blender.
// Contoh: skala (2, 1, 1), X diubah ke 4 -> (4, 2, 2).
// Nilai sebelum diubah diambil saat input difokus, lalu dipakai untuk menghitung rasio.
(function () {
  'use strict';
  var linked = false;
  var IDS = ['scl-x', 'scl-y', 'scl-z'];
  var prev = null;

  function nilai() {
    return IDS.map(function (id) { return parseFloat(document.getElementById(id).value) || 0; });
  }

  function pasang() {
    var btn = document.getElementById('scl-lock');
    if (!btn) { setTimeout(pasang, 200); return; }
    btn.addEventListener('click', function () {
      linked = !linked;
      btn.classList.toggle('active', linked);
      btn.textContent = linked ? 'Terkunci' : 'Kunci';
    });
    IDS.forEach(function (id, i) {
      var el = document.getElementById(id);
      el.addEventListener('focus', function () { prev = nilai(); });
      // Handler 'change' utama (10.js) sudah menulis skala baru; di sini kita hitung ulang sisanya.
      el.addEventListener('change', function () {
        if (!linked) return;
        var s = window.studio;
        var obj = s && s.getSelectedObject && s.getSelectedObject();
        if (!obj || !obj.mesh) return;
        var lama = prev || nilai();
        var baru = nilai();
        if (Math.abs(lama[i]) < 1e-9) return; // tidak bisa dihitung rasionya
        var r = baru[i] / lama[i];
        var hasil = lama.map(function (v, j) { return j === i ? baru[i] : v * r; });
        hasil = hasil.map(function (v) { return Math.max(0.01, v); });
        obj.mesh.scale.set(hasil[0], hasil[1], hasil[2]);
        obj.mesh.updateMatrixWorld(true);
        IDS.forEach(function (idj, j) {
          if (j !== i) document.getElementById(idj).value = hasil[j].toFixed(2);
        });
        prev = hasil.slice();
      });
    });
  }
  pasang();
})();

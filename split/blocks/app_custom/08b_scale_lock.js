// ===== Kunci skala per sumbu (Issue #38) =====
// Meniru Blender 3.4.1. Acuan:
// - release/scripts/startup/bl_ui/properties_object.py (lock_scale, satu gembok per sumbu)
// - source/blender/makesrna/intern/rna_object.c (rna_Object_scale_editable: sumbu terkunci tidak bisa diedit)
// - source/blender/editors/transform/transform_mode.c (protectedSizeBits: sumbu terkunci tetap, faktor 1)
// Setiap objek punya tiga gembok (X, Y, Z). Sumbu yang terkunci:
// - field Scale di panel Transform tidak bisa diedit;
// - transformasi skala (gizmo satu sumbu, gizmo uniform, dan panel Resize) tidak mengubah sumbu itu.
(function (root) {
  'use strict';
  var AXES = ['x', 'y', 'z'];
  var FIELD = ['scl-x', 'scl-y', 'scl-z'];
  var BTN = ['scl-lock-x', 'scl-lock-y', 'scl-lock-z'];
  var SVG_TERKUNCI = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1.2" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  var SVG_TERBUKA = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1.2" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

  function obyek() {
    var s = root.studio;
    var o = s && s.getSelectedObject ? s.getSelectedObject() : null;
    return o && o.mesh ? o : null;
  }
  function kunciOf(o) {
    return o && o.scaleLock ? o.scaleLock.slice() : [false, false, false];
  }
  function adaKunci(o) {
    var k = kunciOf(o);
    return k[0] || k[1] || k[2];
  }
  function setKunci(o, i, v) {
    if (!o) return;
    var k = kunciOf(o);
    k[i] = !!v;
    o.scaleLock = k;
  }

  // Sinkronkan tombol gembok dan status field dengan objek yang terpilih.
  function refresh() {
    var o = obyek();
    var k = kunciOf(o);
    for (var i = 0; i < 3; i++) {
      var b = document.getElementById(BTN[i]);
      var f = document.getElementById(FIELD[i]);
      if (b) {
        b.innerHTML = k[i] ? SVG_TERKUNCI : SVG_TERBUKA;
        b.classList.toggle('active', k[i]);
        b.setAttribute('aria-pressed', k[i] ? 'true' : 'false');
        b.title = (k[i] ? 'Buka' : 'Kunci') + ' skala sumbu ' + AXES[i].toUpperCase();
        b.disabled = !o;
      }
      if (f) {
        f.disabled = !!(o && k[i]);
        // Sumbu terkunci menampilkan nilai objek; ketikan yang ditolak tidak tertinggal di field
        if (o && k[i]) f.value = o.mesh.scale[AXES[i]].toFixed(2);
      }
    }
  }

  // Dipanggil dari handler input Transform (app_main/10.js), menggantikan scale.set.
  // Sumbu terkunci mempertahankan nilai objek, bukan nilai field yang sudah dibulatkan.
  function terapkanField(o) {
    if (!o || !o.mesh) return;
    var k = kunciOf(o);
    var s = o.mesh.scale;
    var nilai = [0, 1, 2].map(function (i) {
      if (k[i]) return s[AXES[i]];
      return Math.max(0.01, parseFloat(document.getElementById(FIELD[i]).value) || 1);
    });
    s.set(nilai[0], nilai[1], nilai[2]);
    refresh();
  }

  function pasangTombol() {
    var semua = true;
    BTN.forEach(function (id, i) {
      var b = document.getElementById(id);
      if (!b) { semua = false; return; }
      if (b.dataset.kunci) return; // sudah terpasang
      b.dataset.kunci = '1';
      b.addEventListener('click', function () {
        var o = obyek();
        if (!o) return;
        setKunci(o, i, !kunciOf(o)[i]);
        refresh();
      });
    });
    if (!semua) { setTimeout(pasangTombol, 200); return; }
    refresh();
  }

  // Gizmo Scale: setelah tiap perubahan, sumbu terkunci dikembalikan ke nilai awal drag.
  // Setara dengan protectedSizeBits di Blender (faktor 1 untuk sumbu terkunci).
  function pasangGizmo() {
    var s = root.studio;
    if (!s || !s.gizmo) { setTimeout(pasangGizmo, 50); return; }
    var awal = null;
    s.gizmo.addEventListener('dragging-changed', function (e) {
      var o = obyek();
      awal = (e.value && s.state.tool === 'scale' && o && adaKunci(o)) ? o.mesh.scale.clone() : null;
    });
    s.gizmo.addEventListener('change', function () {
      var o = obyek();
      if (!awal || !o) return;
      var k = kunciOf(o);
      for (var i = 0; i < 3; i++) {
        if (k[i]) o.mesh.scale[AXES[i]] = awal[AXES[i]];
      }
    });
  }

  root.studioScaleLock = {
    refresh: refresh,
    terapkanField: terapkanField,
    lockedOf: kunciOf
  };

  pasangTombol();
  pasangGizmo();
})(typeof window !== 'undefined' ? window : globalThis);

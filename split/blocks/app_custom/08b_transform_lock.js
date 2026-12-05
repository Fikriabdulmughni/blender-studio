// ===== Gembok transformasi per sumbu (Issue #38) =====
// Meniru Blender 3.4.1. Acuan:
// - properties_object.py dan view3d_buttons.c: lock_location, lock_rotation, lock_scale, satu gembok per sumbu
// - rna_object.c: sumbu terkunci tidak bisa diedit (*_editable)
// - transform_mode.c (protectedSizeBits) dan BKE_object_tfm_protected_restore: sumbu terkunci dikembalikan
//   ke nilai sebelum transformasi, baik dari gizmo maupun dari panel Adjust Last Operation.
// Tiap objek punya tiga grup gembok (lokasi, rotasi, skala), masing-masing X, Y, Z.
(function (root) {
  'use strict';
  var AXES = ['x', 'y', 'z'];
  var GRUP = {
    loc: { kunci: 'locLock', field: ['pos-x', 'pos-y', 'pos-z'], tombol: ['lock-loc-x', 'lock-loc-y', 'lock-loc-z'], teks: 'Lokasi' },
    rot: { kunci: 'rotLock', field: ['rot-x', 'rot-y', 'rot-z'], tombol: ['lock-rot-x', 'lock-rot-y', 'lock-rot-z'], teks: 'Rotasi' },
    scl: { kunci: 'scaleLock', field: ['scl-x', 'scl-y', 'scl-z'], tombol: ['lock-scl-x', 'lock-scl-y', 'lock-scl-z'], teks: 'Skala' }
  };
  var SVG_TERKUNCI = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1.2" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  var SVG_TERBUKA = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1.2" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

  function obyek() {
    var s = root.studio;
    var o = s && s.getSelectedObject ? s.getSelectedObject() : null;
    return o && o.mesh ? o : null;
  }
  function kunci(o, g) {
    var a = o && o[GRUP[g].kunci];
    return a ? a.slice() : [false, false, false];
  }
  function adaKunci(o) {
    return ['loc', 'rot', 'scl'].some(function (g) { var k = kunci(o, g); return k[0] || k[1] || k[2]; });
  }
  function setKunci(o, g, i, v) {
    var k = kunci(o, g);
    k[i] = !!v;
    o[GRUP[g].kunci] = k;
  }

  // Snapshot nilai exact (bukan nilai field yang dibulatkan), dipakai untuk mengembalikan sumbu terkunci.
  var snap = null;
  function ambilSnap(o) {
    if (!o || !o.mesh) { snap = null; return; }
    snap = { loc: o.mesh.position.clone(), rot: o.mesh.rotation.clone(), scl: o.mesh.scale.clone() };
  }
  function kembalikan(o, g, nilai) {
    if (!o || !nilai) return;
    var k = kunci(o, g);
    var tujuan = g === 'loc' ? o.mesh.position : (g === 'rot' ? o.mesh.rotation : o.mesh.scale);
    for (var i = 0; i < 3; i++) {
      if (k[i]) tujuan[AXES[i]] = nilai[AXES[i]];
    }
  }

  // Sinkronkan tombol dan status field dengan objek terpilih.
  function refresh() {
    var o = obyek();
    ['loc', 'rot', 'scl'].forEach(function (g) {
      var k = kunci(o, g), cfg = GRUP[g];
      for (var i = 0; i < 3; i++) {
        var b = document.getElementById(cfg.tombol[i]);
        var f = document.getElementById(cfg.field[i]);
        if (b) {
          b.innerHTML = k[i] ? SVG_TERKUNCI : SVG_TERBUKA;
          b.classList.toggle('active', k[i]);
          b.setAttribute('aria-pressed', k[i] ? 'true' : 'false');
          b.title = (k[i] ? 'Buka' : 'Kunci') + ' ' + cfg.teks.toLowerCase() + ' sumbu ' + AXES[i].toUpperCase();
          b.disabled = !o;
        }
        if (f) {
          f.disabled = !!(o && k[i]);
          // Field sumbu terkunci menampilkan nilai objek, ketikan yang ditolak tidak tertinggal
          if (o && k[i] && g !== 'rot') {
            var v = g === 'loc' ? o.mesh.position[AXES[i]] : o.mesh.scale[AXES[i]];
            f.value = v.toFixed(2);
          }
        }
      }
    });
    ambilSnap(o);
  }

  // Real-time: dipanggil tiap 'input' (ketik atau geser angka). Tidak mengubah snapshot,
  // jadi sumbu terkunci tetap pada nilai sebelum geseran dimulai. Undo dicatat sekali di 'change'.
  function liveApply(o) {
    var s = root.studio;
    if (!o || !o.mesh || !s || !s.setRotFromPanelDeg) return;
    var m = o.mesh;
    var fv = function (id) { return parseFloat(document.getElementById(id).value); };
    m.position.set(fv('pos-x') || 0, fv('pos-y') || 0, fv('pos-z') || 0);
    s.setRotFromPanelDeg(o, [fv('rot-x') || 0, fv('rot-y') || 0, fv('rot-z') || 0]);
    m.scale.set(Math.max(0.01, fv('scl-x') || 1), Math.max(0.01, fv('scl-y') || 1), Math.max(0.01, fv('scl-z') || 1));
    if (snap) {
      kembalikan(o, 'loc', snap.loc);
      kembalikan(o, 'rot', snap.rot);
      kembalikan(o, 'scl', snap.scl);
    }
    m.updateMatrixWorld(true);
    if (s.refreshSelectionOutlines) s.refreshSelectionOutlines();
  }

  // Dipanggil dari handler change Transform (app_main/10.js) setelah posisi dan rotasi ditulis dari field.
  // Sumbu terkunci dikembalikan ke nilai sebelum perubahan; sumbu lain diambil dari field.
  function terapkanField(o) {
    if (!o || !o.mesh) return;
    var k = kunci(o, 'scl');
    var s = o.mesh.scale;
    var nilai = [0, 1, 2].map(function (i) {
      if (k[i]) return s[AXES[i]];
      return Math.max(0.01, parseFloat(document.getElementById(GRUP.scl.field[i]).value) || 1);
    });
    s.set(nilai[0], nilai[1], nilai[2]);
    if (snap) { kembalikan(o, 'loc', snap.loc); kembalikan(o, 'rot', snap.rot); }
    refresh();
  }

  function pasangTombol() {
    var semua = true;
    ['loc', 'rot', 'scl'].forEach(function (g) {
      GRUP[g].tombol.forEach(function (id, i) {
        var b = document.getElementById(id);
        if (!b) { semua = false; return; }
        if (b.dataset.kunci) return;
        b.dataset.kunci = '1';
        b.addEventListener('click', function () {
          var o = obyek();
          if (!o) return;
          setKunci(o, g, i, !kunci(o, g)[i]);
          refresh();
        });
      });
      GRUP[g].field.forEach(function (id) {
        var f = document.getElementById(id);
        if (!f || f.dataset.kunci) return;
        f.dataset.kunci = '1';
        // Ambil snapshot sebelum pengguna mengubah nilai (ketik atau geser angka)
        f.addEventListener('focus', function () { ambilSnap(obyek()); });
        f.addEventListener('pointerdown', function () { ambilSnap(obyek()); });
        f.addEventListener('input', function () { liveApply(obyek()); });
      });
    });
    if (!semua) { setTimeout(pasangTombol, 200); return; }
    refresh();
  }

  // Gizmo: awal drag dicatat, setiap perubahan mengembalikan sumbu terkunci, selesai drag mengambil snapshot baru.
  function pasangGizmo() {
    var s = root.studio;
    if (!s || !s.gizmo) { setTimeout(pasangGizmo, 50); return; }
    var awal = null;
    s.gizmo.addEventListener('dragging-changed', function (e) {
      var o = obyek();
      if (e.value) {
        awal = (o && adaKunci(o)) ? { loc: o.mesh.position.clone(), rot: o.mesh.rotation.clone(), scl: o.mesh.scale.clone() } : null;
      } else {
        awal = null;
        ambilSnap(o);
        refresh();
      }
    });
    s.gizmo.addEventListener('change', function () {
      var o = obyek();
      if (!awal || !o) return;
      kembalikan(o, 'loc', awal.loc);
      kembalikan(o, 'rot', awal.rot);
      kembalikan(o, 'scl', awal.scl);
    });
  }

  // Dipakai panel Adjust Last Operation (Move, Rotate, Scale) saat dijalankan ulang.
  // g: 'loc' | 'rot' | 'scl'; nilai: posisi, rotasi, atau skala sebelum dijalankan ulang.
  function keepAxes(o, g, nilai) {
    kembalikan(o, g, nilai);
  }

  root.studioTransformLock = {
    refresh: refresh,
    terapkanField: terapkanField,
    lockedOf: function (o) { return kunci(o, 'scl'); },
    keepAxes: keepAxes
  };

  pasangTombol();
  pasangGizmo();
})(typeof window !== 'undefined' ? window : globalThis);

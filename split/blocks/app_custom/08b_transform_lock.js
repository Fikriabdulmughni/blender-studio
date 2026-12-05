// ===== Gembok rasio Transform (Issue #38) =====
// Satu gembok per grup: Lokasi, Rotasi, Skala. Saat aktif, sumbu-sumbu grup itu terikat:
// mengubah satu nilai juga mengubah dua lainnya dengan perbandingan yang sama.
// Contoh (Issue #38): skala (2, 1, 1), X diubah ke 4 -> (4, 2, 2).
// Jika nilai sumbu yang diubah sebelumnya 0, perbandingan tidak bisa dihitung, jadi hanya sumbu itu yang berubah.
// Berlaku untuk input field (ketik dan geser angka, real-time), gizmo, dan panel Adjust Last Operation.
(function (root) {
  'use strict';
  var AXES = ['x', 'y', 'z'];
  var GRUP = {
    loc: { kunci: 'lokasiTerkunci', field: ['pos-x', 'pos-y', 'pos-z'], tombol: 'lock-loc', teks: 'Lokasi' },
    rot: { kunci: 'rotasiTerkunci', field: ['rot-x', 'rot-y', 'rot-z'], tombol: 'lock-rot', teks: 'Rotasi' },
    scl: { kunci: 'skalaTerkunci', field: ['scl-x', 'scl-y', 'scl-z'], tombol: 'lock-scl', teks: 'Skala' }
  };
  var SVG_TERKUNCI = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1.2" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  var SVG_TERBUKA = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="1.2" fill="currentColor"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

  function obyek() {
    var s = root.studio;
    var o = s && s.getSelectedObject ? s.getSelectedObject() : null;
    return o && o.mesh ? o : null;
  }
  function terkunci(o, g) { return !!(o && o[GRUP[g].kunci]); }

  // Nilai grup dalam satuan panel: posisi, derajat (sama dengan field), atau skala.
  function nilai(o, g) {
    var m = o.mesh, s = root.studio;
    if (g === 'loc') return [m.position.x, m.position.y, m.position.z];
    if (g === 'rot') return s.panelRotDeg(o);
    return [m.scale.x, m.scale.y, m.scale.z];
  }
  function tulis(o, g, v) {
    var m = o.mesh, s = root.studio;
    if (g === 'loc') m.position.set(v[0], v[1], v[2]);
    else if (g === 'rot') s.setRotFromPanelDeg(o, v);
    else m.scale.set(Math.max(0.01, v[0]), Math.max(0.01, v[1]), Math.max(0.01, v[2]));
    m.updateMatrixWorld(true);
  }
  function sumbuTerbesar(base, cur) {
    var best = 0;
    for (var i = 1; i < 3; i++) {
      if (Math.abs(cur[i] - base[i]) > Math.abs(cur[best] - base[best])) best = i;
    }
    return best;
  }
  // Perbandingan dijaga: sumbu i diganti cur[i], dua sumbu lain dikali rasio cur[i] / base[i].
  function tautkan(base, cur, i) {
    var b = base[i];
    if (Math.abs(b) < 1e-9) return cur.slice();
    var r = cur[i] / b;
    return base.map(function (v, j) { return j === i ? cur[i] : v * r; });
  }

  // Snapshot nilai sebelum perubahan. Dipakai sebagai dasar perbandingan.
  var snap = null;
  function ambilSnap(o) {
    snap = (o && o.mesh) ? { loc: nilai(o, 'loc'), rot: nilai(o, 'rot'), scl: nilai(o, 'scl') } : null;
  }

  function bacaField(g) {
    return GRUP[g].field.map(function (id, i) {
      var v = parseFloat(document.getElementById(id).value);
      return isNaN(v) ? (g === 'scl' ? 1 : 0) : v;
    });
  }
  function tampilkanField(g, skip, nilaiBaru) {
    GRUP[g].field.forEach(function (id, i) {
      if (i === skip) return;
      var f = document.getElementById(id);
      if (!f) return;
      f.value = g === 'rot' ? String(Math.round(nilaiBaru[i])) : nilaiBaru[i].toFixed(2);
    });
  }

  // Sinkronkan tombol dengan objek terpilih.
  function refresh() {
    var o = obyek();
    ['loc', 'rot', 'scl'].forEach(function (g) {
      var b = document.getElementById(GRUP[g].tombol);
      if (!b) return;
      var k = terkunci(o, g);
      b.innerHTML = k ? SVG_TERKUNCI : SVG_TERBUKA;
      b.classList.toggle('active', k);
      b.setAttribute('aria-pressed', k ? 'true' : 'false');
      b.title = (k ? 'Buka' : 'Kunci') + ' rasio ' + GRUP[g].teks.toLowerCase();
      b.disabled = !o;
    });
    ambilSnap(o);
  }

  // Dipanggil saat field grup g diubah (input real-time). i = sumbu yang sedang diubah.
  function liveApply(o, g, i) {
    if (!o || !o.mesh || !root.studio) return;
    var cur = bacaField(g);
    if (!snap) ambilSnap(o);
    var base = snap[g];
    var out = cur;
    if (terkunci(o, g)) {
      out = tautkan(base, cur, i);
      tampilkanField(g, i, out);
    }
    tulis(o, g, out);
    if (root.studio.refreshSelectionOutlines) root.studio.refreshSelectionOutlines();
  }

  // Dipanggil dari handler change Transform (app_main/10.js). Nilai sudah ditulis dari field.
  function terapkanField(o) {
    if (!o || !o.mesh) return;
    refresh();
  }

  function pasangTombol() {
    var semua = true;
    ['loc', 'rot', 'scl'].forEach(function (g) {
      var b = document.getElementById(GRUP[g].tombol);
      if (!b) { semua = false; return; }
      if (!b.dataset.kunci) {
        b.dataset.kunci = '1';
        b.addEventListener('click', function () {
          var o = obyek();
          if (!o) return;
          o[GRUP[g].kunci] = !terkunci(o, g);
          refresh();
        });
      }
      GRUP[g].field.forEach(function (id, i) {
        var f = document.getElementById(id);
        if (!f || f.dataset.kunci) return;
        f.dataset.kunci = '1';
        f.addEventListener('focus', function () { ambilSnap(obyek()); });
        f.addEventListener('pointerdown', function () { ambilSnap(obyek()); });
        f.addEventListener('input', function () { liveApply(obyek(), g, i); });
      });
    });
    if (!semua) { setTimeout(pasangTombol, 200); return; }
    refresh();
  }

  // Gizmo: awal drag dicatat; saat berubah, grup terkunci ditautkan dari sumbu yang berubah.
  function pasangGizmo() {
    var s = root.studio;
    if (!s || !s.gizmo) { setTimeout(pasangGizmo, 50); return; }
    var awal = null;
    s.gizmo.addEventListener('dragging-changed', function (e) {
      var o = obyek();
      if (e.value) {
        awal = (o && (terkunci(o, 'loc') || terkunci(o, 'rot') || terkunci(o, 'scl')))
          ? { loc: nilai(o, 'loc'), rot: nilai(o, 'rot'), scl: nilai(o, 'scl') } : null;
      } else {
        awal = null;
        refresh();
      }
    });
    s.gizmo.addEventListener('change', function () {
      var o = obyek();
      if (!awal || !o) return;
      ['loc', 'rot', 'scl'].forEach(function (g) {
        if (!terkunci(o, g)) return;
        var cur = nilai(o, g), b = awal[g];
        var i = sumbuTerbesar(b, cur);
        if (Math.abs(cur[i] - b[i]) < 1e-9) return;
        tulis(o, g, tautkan(b, cur, i));
      });
    });
  }

  // Dipakai panel Adjust Last Operation (Move, Scale) saat dijalankan ulang.
  // before: nilai grup sebelum dijalankan ulang (array tiga angka, satuan sama dengan nilai(o, g)).
  function keepAxes(o, g, before) {
    if (!o || !o.mesh || !terkunci(o, g) || !before) return;
    var cur = nilai(o, g);
    var i = sumbuTerbesar(before, cur);
    if (Math.abs(cur[i] - before[i]) < 1e-9) return;
    tulis(o, g, tautkan(before, cur, i));
  }

  root.studioTransformLock = {
    refresh: refresh,
    terapkanField: terapkanField,
    keepAxes: keepAxes,
    terkunci: function (o, g) { return terkunci(o, g); }
  };

  pasangTombol();
  pasangGizmo();
})(typeof window !== 'undefined' ? window : globalThis);

// ===== Tahap 2b UV Editor: mode Sisi (edge) dan Pulau (island) =====
// Tap untuk memilih. Mode Sisi memilih dua sudut dari garis UV terdekat.
// Mode Pulau memilih semua muka yang tersambung lewat tepi UV (pulau).
// Satu jari = tap pilih. Dua jari = geser dan cubit (seperti mode Titik dan Muka).
// Memakai helper dari app_main/09.js (window.uvHelp) dan state window.uvEd.
// Acuan: UV_EDITOR.md bagian 1 dan 4.
(function () {
'use strict';
var EPS = 1e-5;
var PICK_PX = 12;

function H() { return window.uvHelp; }
function E() { return window.uvEd; }
function special() { var e = E(); return !!e && (e.mode === 'edge' || e.mode === 'island'); }

function sq(x) { return x * x; }
function distSq(px, py, ax, ay, bx, by) {
  var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  var t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return sq(px - (ax + t * dx)) + sq(py - (ay + t * dy));
}
function ptKey(u, v) { return Math.round(u / EPS) + ',' + Math.round(v / EPS); }
function uvEdgeKey(a, b) {
  var ka = ptKey(a[0], a[1]), kb = ptKey(b[0], b[1]);
  return ka < kb ? ka + '|' + kb : kb + '|' + ka;
}

// Sisi: cari garis UV terdekat dalam PICK_PX, kembalikan dua sudutnya
function pickEdge(canvas, x, y, poly, dpr) {
  var h = H(), best = null, bd = sq(PICK_PX * dpr);
  poly.faces.forEach(function (f, fi) {
    var n = f.length;
    for (var k = 0; k < n; k++) {
      var k2 = (k + 1) % n;
      var a = h.uvAt(poly, fi, k), b = h.uvAt(poly, fi, k2);
      var pa = h.uvToCanvas(canvas, a[0], a[1]), pb = h.uvToCanvas(canvas, b[0], b[1]);
      var d = distSq(x, y, pa[0], pa[1], pb[0], pb[1]);
      if (d < bd) { bd = d; best = [fi + ':' + k, fi + ':' + k2]; }
    }
  });
  return best;
}

// Muka UV yang memuat titik (u, v), atau -1
function faceAt(poly, u, v) {
  var h = H();
  for (var fi = 0; fi < poly.faces.length; fi++) {
    var n = poly.faces[fi].length, P = [];
    for (var k = 0; k < n; k++) P.push(h.uvAt(poly, fi, k));
    var inside = false;
    for (var i = 0, j = n - 1; i < n; j = i++) {
      var xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1];
      if (((yi > v) !== (yj > v)) && (u < (xj - xi) * (v - yi) / (yj - yi + 1e-12) + xi)) inside = !inside;
    }
    if (inside) return fi;
  }
  return -1;
}

// Pulau: semua muka yang tersambung lewat tepi UV (sudut UV sama posisinya)
function islandFaces(poly, start) {
  var h = H();
  var faceEdges = poly.faces.map(function (f, fi) {
    var n = f.length, out = [];
    for (var k = 0; k < n; k++) out.push(uvEdgeKey(h.uvAt(poly, fi, k), h.uvAt(poly, fi, (k + 1) % n)));
    return out;
  });
  var byEdge = {};
  faceEdges.forEach(function (es, fi) {
    es.forEach(function (ek) { (byEdge[ek] = byEdge[ek] || []).push(fi); });
  });
  var seen = {}, stack = [start], out = [];
  seen[start] = true;
  while (stack.length) {
    var cur = stack.pop();
    out.push(cur);
    faceEdges[cur].forEach(function (ek) {
      byEdge[ek].forEach(function (nf) {
        if (!seen[nf]) { seen[nf] = true; stack.push(nf); }
      });
    });
  }
  return out;
}

// Dipakai ulang oleh Pack Islands (app_custom/19_uv_pack.js)
window.uvIslandFaces = islandFaces;
function applySel(keys, add) {
  var e = E();
  if (!add) { e.sel = new Set(keys); return; }
  var allIn = keys.every(function (k) { return e.sel.has(k); });
  keys.forEach(function (k) { if (allIn) e.sel.delete(k); else e.sel.add(k); });
}

function tap(canvas, ev) {
  var h = H();
  var o = h.uvEditObj(); if (!o) return;
  var poly = h.getPoly(o);
  var r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  var x = (ev.clientX - r.left) * canvas.width / r.width;
  var y = (ev.clientY - r.top) * canvas.height / r.height;
  var add = ev.shiftKey || !!window.__uvAdd;
  var keys = null;
  if (E().mode === 'edge') {
    keys = pickEdge(canvas, x, y, poly, dpr);
  } else {
    var uv = h.uvFromCanvas(canvas, x, y);
    var fi = faceAt(poly, uv[0], uv[1]);
    if (fi < 0) {
      // tap di tepi/sudut muka: pakai muka dari sisi terdekat
      var pe = pickEdge(canvas, x, y, poly, dpr);
      if (pe) fi = parseInt(pe[0], 10);
    }
    if (fi >= 0) {
      keys = [];
      islandFaces(poly, fi).forEach(function (f) {
        for (var k = 0; k < poly.faces[f].length; k++) keys.push(f + ':' + k);
      });
    }
  }
  if (!keys) E().sel.clear();
  else applySel(keys, add);
  h.uvSyncOut(o, poly);
  h.drawUVPreview();
}

// Tombol Sisi dan Pulau di app_custom/15_uv_modebar.js memanggil ini
window.uvSetMode = function (id) {
  if (id !== 'edge' && id !== 'island') return false;
  var e = E(); if (!e || !H()) return false;
  if (e.mode !== id) { e.mode = id; e.drag = null; }
  H().drawUVPreview();
  return true;
};

// Jumlah jari yang sedang menyentuh kanvas, dan apakah sudah ada gerakan dua jari
var ptrs = new Set();
var gesture = false;
// Titik tekan berada di atas seleksi yang sudah ada? Kalau ya, geseran memindahkan seleksi (seperti Blender).
var pressSel = false;

function pressOnSelection(canvas, ev) {
  var h = H(), e = E();
  var o = h.uvEditObj(); if (!o || !e || !e.sel || !e.sel.size) return false;
  var poly = h.getPoly(o);
  var r = canvas.getBoundingClientRect();
  var x = (ev.clientX - r.left) * canvas.width / r.width;
  var y = (ev.clientY - r.top) * canvas.height / r.height;
  var keys = [];
  if (e.mode === 'edge') {
    keys = pickEdge(canvas, x, y, poly, window.devicePixelRatio || 1) || [];
  } else {
    var uv = h.uvFromCanvas(canvas, x, y);
    var fi = faceAt(poly, uv[0], uv[1]);
    if (fi < 0) {
      // di tepi/sudut muka: pakai sisi terdekat
      var pe = pickEdge(canvas, x, y, poly, window.devicePixelRatio || 1) || [];
      return pe.some(function (k) { return e.sel.has(k); });
    }
    islandFaces(poly, fi).forEach(function (f) {
      for (var k = 0; k < poly.faces[f].length; k++) keys.push(f + ':' + k);
    });
  }
  return keys.some(function (k) { return e.sel.has(k); });
}

function install() {
  var canvas = document.getElementById('uv-preview-canvas');
  if (!canvas || canvas.__uvSpecial || !H() || !E()) return false;
  canvas.__uvSpecial = true;
  var host = canvas.parentElement || canvas;

  host.addEventListener('pointerdown', function (ev) {
    if (ev.target !== canvas) return;
    ptrs.add(ev.pointerId);
    pressSel = ptrs.size === 1 && special() && pressOnSelection(canvas, ev);
    if (ptrs.size >= 2) gesture = true;
    // Satu jari: biarkan kode bawaan mencatat sentuhan. Gerakannya dihentikan di bawah.
  }, true);

  host.addEventListener('pointermove', function (ev) {
    if (ev.target !== canvas || !special()) return;
    // Satu jari di mode Sisi dan Pulau: jangan geser UV. Dua jari: biarkan (geser dan cubit).
    if (ptrs.size <= 1 && !gesture && !pressSel) ev.stopPropagation();
  }, true);

  host.addEventListener('pointerup', function (ev) {
    if (ev.target !== canvas) return;
    var satuJari = ptrs.size === 1 && !gesture;
    ptrs.delete(ev.pointerId);
    var digeser = pressSel && E().drag && E().drag.moved;
    if (special() && satuJari && !digeser) {
      // Jangan stopPropagation: base (uvPointerUp) harus tetap menghapus id jari, kalau tidak jari hantu
      // membuat gestur 'terkunci' dan menelan geseran satu jari.
      E().drag = null;
      tap(canvas, ev);
    }
    if (ptrs.size === 0) pressSel = false;
    if (ptrs.size === 0) gesture = false;
  }, true);

  var batal = function (ev) {
    ptrs.delete(ev.pointerId);
    if (ptrs.size === 0) gesture = false;
  };
  host.addEventListener('pointercancel', batal, true);
  return true;
}
var tries = 0;
(function tunggu() {
  if (install() || tries++ > 100) return;
  setTimeout(tunggu, 300);
})();
})();

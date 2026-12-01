// ===== Panel opsi Bridge Edge Loops (memakai OpLastPanel dari 00_oplast.js) =====
// Field mengikuti urutan panel Blender: Merge, Merge Factor, Twist, Number of Cuts, Interpolation.
// Belum ada (menunggu algoritma): Connect Loops, Smoothness, Profile Factor, Profile Shape, Blend Path, Blend Surface.
// Reverse masih ada karena sudah dipakai, tapi tidak ada di panel Blender.
(function (root) {
'use strict';

function snapshot(poly) {
  return {
    verts: poly.verts.map(v => v.slice()),
    faces: poly.faces.map(f => f.slice()),
    faceUV: JSON.parse(JSON.stringify(poly.faceUV || [])),
    faceMat: poly.faceMat ? poly.faceMat.slice() : undefined,
    faceOrigin: poly.faceOrigin ? poly.faceOrigin.slice() : undefined,
    skinInf: poly.skinInf ? JSON.parse(JSON.stringify(poly.skinInf)) : undefined
  };
}
function restore(poly, snap) {
  poly.verts = snap.verts.map(v => v.slice());
  poly.faces = snap.faces.map(f => f.slice());
  poly.faceUV = JSON.parse(JSON.stringify(snap.faceUV));
  if (snap.faceMat) poly.faceMat = snap.faceMat.slice();
  if (snap.faceOrigin) poly.faceOrigin = snap.faceOrigin.slice();
  if (snap.skinInf) poly.skinInf = JSON.parse(JSON.stringify(snap.skinInf));
}

root.OpLastPanel.register({
  id: 'bridge',
  title: 'Bridge Edge Loops',
  stateKey: 'bridgeOpts',
  defaults: { merge: false, mergeFactor: 0.5, twist: 0, cuts: 0, interp: 'linear', reverse: false },
  fields: [
    { key: 'merge', label: 'Merge', type: 'bool' },
    { key: 'mergeFactor', label: 'Merge Factor', type: 'float', min: 0, max: 1, step: 0.05 },
    { key: 'twist', label: 'Twist', type: 'int' },
    { key: 'cuts', label: 'Number of Cuts', type: 'int', min: 0, max: 50 },
    { key: 'interp', label: 'Interpolation', type: 'enum', options: [['linear', 'Linear']] },
    { key: 'reverse', label: 'Reverse', type: 'bool' }
  ]
});

// Dipanggil dari 04.js setelah Bridge pertama berhasil dijalankan
function open(info) {
  const { obj, poly, snap, A, B, closed } = info;
  let expectedFaces = poly.faces.length;
  root.OpLastPanel.open({
    id: 'bridge',
    rerun: function (opts) {
      const s = window.studio;
      restore(poly, snap);
      const res = root.PolyBridge.bridgeLoops(poly, A, B, closed, opts);
      s.syncPolyToGeometry(obj);
      expectedFaces = poly.faces.length;
      if (res && res.msg) s.toast(res.msg);
    },
    isValid: function () {
      const s = window.studio;
      return s.state.interactionMode === 'edit' && s.state.objects.includes(obj) &&
        obj.poly === poly && poly.faces.length === expectedFaces;
    }
  });
}

root.BridgePanel = { open: open, close: function () { root.OpLastPanel.close(); }, snapshot: snapshot };
})(typeof window !== 'undefined' ? window : globalThis);

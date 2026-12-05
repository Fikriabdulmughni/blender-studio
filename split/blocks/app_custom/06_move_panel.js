// ===== Panel Adjust Last Operation untuk Move (Object Mode, satu objek terpilih) =====
// Setelah gizmo Move dilepas, panel "Move" muncul berisi Move X, Y, Z (jarak dari posisi sebelum digeser).
// Mengubah nilai memindahkan objek ke posisi awal + nilai itu, lalu panel ikut menutup kalau objek dipindah cara lain.
// Belum ada (tidak dibuat tiruannya): Axis Ortho, Orientation, Proportional Editing, dan Move untuk banyak objek.
(function (root) {
'use strict';
let start = null;   // { obj, world0 } posisi dunia saat gizmo mulai digeser
let applied = null; // posisi lokal terakhir yang ditulis panel

root.OpLastPanel.register({
  id: 'move',
  title: 'Move',
  stateKey: 'moveOpts',
  defaults: { x: 0, y: 0, z: 0 },
  fields: [
    { key: 'x', label: 'Move X', type: 'float', step: 0.001 },
    { key: 'y', label: 'Y', type: 'float', step: 0.001 },
    { key: 'z', label: 'Z', type: 'float', step: 0.001 }
  ]
});

function worldPos(m) {
  const v = new THREE.Vector3();
  m.getWorldPosition(v);
  return v;
}

function onDragChanged(e) {
  const s = window.studio;
  if (!s) return;
  if (e.value) {
    // Mulai digeser: catat posisi awal, hanya untuk Move di Object Mode dengan satu objek
    start = null;
    const obj = s.getSelectedObject();
    if (s.state.tool !== 'translate' || s.state.interactionMode !== 'object' || !obj || !obj.mesh) return;
    if (s.selectedCount() !== 1) return;
    start = { obj: obj, world0: worldPos(obj.mesh) };
    return;
  }
  // Selesai digeser: hitung jarak yang ditempuh dan buka panel
  const st = start;
  start = null;
  if (!st || !s.state.objects.includes(st.obj)) return;
  const d = worldPos(st.obj.mesh).sub(st.world0);
  if (d.length() < 1e-9) return;
  applied = root.OpLastPanel.sig(st.obj.mesh);
  s.state.moveOpts = { x: d.x, y: d.y, z: d.z };
  root.OpLastPanel.open({
    id: 'move',
    rerun: function (opts) {
      const m = st.obj.mesh;
      const want = st.world0.clone().add(new THREE.Vector3(opts.x, opts.y, opts.z));
      if (m.parent) { m.parent.updateMatrixWorld(true); want.applyMatrix4(new THREE.Matrix4().copy(m.parent.matrixWorld).invert()); }
      const sebelum = m.position.clone();
      m.position.copy(want);
      // Sumbu lokasi yang terkunci tetap (seperti Blender)
      if (root.studioTransformLock) root.studioTransformLock.keepAxes(st.obj, 'loc', [sebelum.x, sebelum.y, sebelum.z]);
      m.updateMatrixWorld(true);
      applied = root.OpLastPanel.sig(m);
      s.syncPropertiesFromSelected();
      s.refreshSelectionOutlines();
    },
    isValid: function () {
      const m = st.obj.mesh;
      return s.state.interactionMode === 'object' && s.state.objects.includes(st.obj) && !!applied &&
        root.OpLastPanel.sig(st.obj.mesh) === applied;
    }
  });
}

// Gizmo dipasang setelah 02.js, jadi listener ini ikut terpasang di objek yang sama
function hook() {
  const s = window.studio;
  if (!s || !s.gizmo) { setTimeout(hook, 50); return; }
  s.gizmo.addEventListener('dragging-changed', onDragChanged);
}
hook();
})(typeof window !== 'undefined' ? window : globalThis);

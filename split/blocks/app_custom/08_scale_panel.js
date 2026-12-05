// ===== Panel Adjust Last Operation untuk Scale (Object Mode, satu objek terpilih) =====
// Setelah gizmo Scale dilepas, panel "Resize" muncul berisi Scale X, Y, Z (faktor pengali, 1 = ukuran awal).
// Dibuat: Scale X, Y, Z dengan sumbu lokal objek (sama dengan Global kalau objek tidak diputar).
// Belum ada: Orientation, Constraint Axis, Proportional Editing, Projected, Connected Only (belum dikonfirmasi dari Blender).
(function (root) {
'use strict';
let start = null;   // { obj, scale0 } skala saat gizmo mulai digeser
let applied = null; // skala lokal terakhir yang ditulis panel

root.OpLastPanel.register({
  id: 'scale',
  title: 'Resize',
  stateKey: 'scaleOpts',
  defaults: { sx: 1, sy: 1, sz: 1 },
  fields: [
    { key: 'sx', label: 'Scale X', type: 'float', min: 0, step: 0.01 },
    { key: 'sy', label: 'Y', type: 'float', min: 0, step: 0.01 },
    { key: 'sz', label: 'Z', type: 'float', min: 0, step: 0.01 }
  ]
});

function onDragChanged(e) {
  const s = window.studio;
  if (!s) return;
  if (e.value) {
    start = null;
    const obj = s.getSelectedObject();
    if (s.state.tool !== 'scale' || s.state.interactionMode !== 'object' || !obj || !obj.mesh) return;
    if (s.selectedCount() !== 1) return;
    start = { obj: obj, scale0: obj.mesh.scale.clone() };
    return;
  }
  const st = start;
  start = null;
  if (!st || !s.state.objects.includes(st.obj)) return;
  const m = st.obj.mesh;
  const f = (a, b) => (Math.abs(b) < 1e-9 ? 1 : a / b);
  const sx = f(m.scale.x, st.scale0.x), sy = f(m.scale.y, st.scale0.y), sz = f(m.scale.z, st.scale0.z);
  if (Math.abs(sx - 1) < 1e-6 && Math.abs(sy - 1) < 1e-6 && Math.abs(sz - 1) < 1e-6) return;
  applied = root.OpLastPanel.sig(m);
  s.state.scaleOpts = { sx: sx, sy: sy, sz: sz };
  root.OpLastPanel.open({
    id: 'scale',
    rerun: function (opts) {
      const mm = st.obj.mesh;
      // Sumbu terkunci (gembok skala) tetap: faktornya 1, seperti protectedSizeBits di Blender
      const kl = root.studioTransformLock ? root.studioTransformLock.lockedOf(st.obj) : [false, false, false];
      mm.scale.set(st.scale0.x * (kl[0] ? 1 : opts.sx), st.scale0.y * (kl[1] ? 1 : opts.sy), st.scale0.z * (kl[2] ? 1 : opts.sz));
      mm.updateMatrixWorld(true);
      applied = root.OpLastPanel.sig(m);
      s.syncPropertiesFromSelected();
      s.refreshSelectionOutlines();
    },
    isValid: function () {
      const mm = st.obj.mesh;
      return s.state.interactionMode === 'object' && s.state.objects.includes(st.obj) && !!applied &&
        root.OpLastPanel.sig(st.obj.mesh) === applied;
    }
  });
}

function hook() {
  const s = window.studio;
  if (!s || !s.gizmo) { setTimeout(hook, 50); return; }
  s.gizmo.addEventListener('dragging-changed', onDragChanged);
}
hook();
})(typeof window !== 'undefined' ? window : globalThis);

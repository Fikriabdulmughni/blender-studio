// ===== Panel Adjust Last Operation untuk Rotate (Object Mode, satu objek terpilih) =====
// Setelah gizmo Rotate dilepas, panel "Rotate" muncul berisi Angle (derajat) dan Axis X, Y, Z.
// Sesuai manual Blender (Rotate): Angle, Axis, Orientation, Proportional Editing.
// Yang dibuat sekarang: Angle dan Axis, dengan orientasi Global (sumbu dunia).
// Belum ada: Orientation selain Global (Local, Normal, Gimbal, View), Proportional Editing.
// Release Confirm bukan opsi panel (itu pengaturan Preferences), jadi tidak dibuat di sini.
(function (root) {
'use strict';
let start = null;   // { obj, qWorld0 } rotasi dunia saat gizmo mulai diputar
let applied = null; // rotasi lokal terakhir yang ditulis panel

root.OpLastPanel.register({
  id: 'rotate',
  title: 'Rotate',
  stateKey: 'rotateOpts',
  defaults: { angle: 0, ax: 0, ay: 0, az: 1 },
  fields: [
    { key: 'angle', label: 'Angle', type: 'float', min: -36000, max: 36000, step: 0.1 },
    { key: 'ax', label: 'Axis X', type: 'float', min: -1, max: 1, step: 0.01 },
    { key: 'ay', label: 'Axis Y', type: 'float', min: -1, max: 1, step: 0.01 },
    { key: 'az', label: 'Axis Z', type: 'float', min: -1, max: 1, step: 0.01 }
  ]
});

function onDragChanged(e) {
  const s = window.studio;
  if (!s) return;
  if (e.value) {
    start = null;
    const obj = s.getSelectedObject();
    if (s.state.tool !== 'rotate' || s.state.interactionMode !== 'object' || !obj || !obj.mesh) return;
    if (s.selectedCount() !== 1) return;
    start = { obj: obj, qWorld0: obj.mesh.getWorldQuaternion(new THREE.Quaternion()) };
    return;
  }
  const st = start;
  start = null;
  if (!st || !s.state.objects.includes(st.obj)) return;
  // Rotasi dari awal ke akhir (dunia), lalu diubah jadi sudut dan sumbu
  const qNow = st.obj.mesh.getWorldQuaternion(new THREE.Quaternion());
  const dq = qNow.clone().multiply(st.qWorld0.clone().invert());
  if (dq.w < 0) { dq.x = -dq.x; dq.y = -dq.y; dq.z = -dq.z; dq.w = -dq.w; }
  const angle = 2 * Math.acos(Math.min(1, Math.max(-1, dq.w)));
  if (angle < 1e-6) return;
  const sin = Math.sqrt(Math.max(1e-12, 1 - dq.w * dq.w));
  const deg = THREE.MathUtils.radToDeg(angle);
  applied = root.OpLastPanel.sig(st.obj.mesh);
  s.state.rotateOpts = { angle: deg, ax: dq.x / sin, ay: dq.y / sin, az: dq.z / sin };
  root.OpLastPanel.open({
    id: 'rotate',
    rerun: function (opts) {
      const m = st.obj.mesh;
      const axis = new THREE.Vector3(opts.ax, opts.ay, opts.az);
      if (axis.length() < 1e-9) axis.set(0, 0, 1);
      axis.normalize();
      const qd = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(opts.angle));
      const want = qd.multiply(st.qWorld0.clone());
      if (m.parent) {
        const pq = m.parent.getWorldQuaternion(new THREE.Quaternion());
        want.copy(pq.clone().invert().multiply(want));
      }
      const rotSebelum = m.rotation.clone();
      m.quaternion.copy(want);
      // Sumbu rotasi yang terkunci tetap (seperti Blender)
      if (root.studioTransformLock) root.studioTransformLock.keepAxes(st.obj, 'rot', rotSebelum);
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

function hook() {
  const s = window.studio;
  if (!s || !s.gizmo) { setTimeout(hook, 50); return; }
  s.gizmo.addEventListener('dragging-changed', onDragChanged);
}
hook();
})(typeof window !== 'undefined' ? window : globalThis);

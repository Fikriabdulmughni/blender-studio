// ===== Panel opsi Bridge Edge Loops (seperti Adjust Last Operation di Blender) =====
// Muncul setelah Bridge dijalankan. Setiap perubahan nilai mengembalikan mesh ke kondisi sebelum
// bridge, lalu menjalankan ulang bridge dengan opsi baru. Panel tertutup kalau mesh berubah
// karena operasi lain atau undo.
(function (root) {
'use strict';
const DEFAULTS = { cuts: 0, interp: 'linear', reverse: false, twist: 0, merge: false, mergeFactor: 0.5 };
let box = null, cur = null;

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

function ensureBox() {
  if (box) return box;
  const st = document.createElement('style');
  st.textContent =
    '#bridge-panel{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:140;background:#2b2b2b;' +
    'border:1px solid #111;border-radius:8px;padding:10px 12px;color:#e6e6e6;font:13px sans-serif;' +
    'box-shadow:0 8px 24px rgba(0,0,0,.6);min-width:250px;display:none;}' +
    '#bridge-panel .bp-title{font-weight:600;margin-bottom:6px;}' +
    '#bridge-panel .bp-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:6px 0;}' +
    '#bridge-panel input,#bridge-panel select{background:#1d1d1d;color:#e6e6e6;border:1px solid #444;border-radius:4px;padding:4px 6px;width:110px;}' +
    '#bridge-panel .bp-close{margin-top:6px;width:100%;padding:6px;background:#3a3a3a;color:#eee;border:0;border-radius:4px;}';
  document.head.appendChild(st);
  box = document.createElement('div');
  box.id = 'bridge-panel';
  box.innerHTML =
    '<div class="bp-title">Bridge Edge Loops</div>' +
    '<div class="bp-row"><span>Number of Cuts</span><input id="bp-cuts" type="number" min="0" max="50" step="1"></div>' +
    '<div class="bp-row"><span>Interpolation</span><select id="bp-interp"><option value="linear">Linear</option><option value="smooth">Smooth</option></select></div>' +
    '<div class="bp-row"><span>Reverse</span><input id="bp-reverse" type="checkbox"></div>' +
    '<div class="bp-row"><span>Twist</span><input id="bp-twist" type="number" step="1"></div>' +
    '<div class="bp-row"><span>Merge</span><input id="bp-merge" type="checkbox"></div>' +
    '<div class="bp-row"><span>Merge Factor</span><input id="bp-mfactor" type="number" min="0" max="1" step="0.05"></div>' +
    '<button class="bp-close" id="bp-close">Close</button>';
  document.body.appendChild(box);
  ['bp-cuts', 'bp-interp', 'bp-reverse', 'bp-twist', 'bp-merge', 'bp-mfactor'].forEach(id => box.querySelector('#' + id).addEventListener('change', onChange));
  box.querySelector('#bp-close').addEventListener('click', close);
  return box;
}

function setInputs(o) {
  box.querySelector('#bp-cuts').value = o.cuts;
  box.querySelector('#bp-interp').value = o.interp;
  box.querySelector('#bp-reverse').checked = !!o.reverse;
  box.querySelector('#bp-twist').value = o.twist;
  box.querySelector('#bp-merge').checked = !!o.merge;
  box.querySelector('#bp-mfactor').value = o.mergeFactor;
}
function readOpts() {
  const c = parseInt(box.querySelector('#bp-cuts').value, 10);
  const t = parseInt(box.querySelector('#bp-twist').value, 10);
  const mf = parseFloat(box.querySelector('#bp-mfactor').value);
  return {
    cuts: isFinite(c) && c >= 0 ? Math.min(c, 50) : 0,
    interp: box.querySelector('#bp-interp').value === 'smooth' ? 'smooth' : 'linear',
    reverse: box.querySelector('#bp-reverse').checked,
    twist: isFinite(t) ? t : 0,
    merge: box.querySelector('#bp-merge').checked,
    mergeFactor: isFinite(mf) ? Math.min(1, Math.max(0, mf)) : 0.5
  };
}

function redo() {
  if (!cur) return;
  const { obj, poly, snap, A, B, closed } = cur;
  if (!window.studio.state.objects.includes(obj)) { close(); return; }
  restore(poly, snap);
  const res = root.PolyBridge.bridgeLoops(poly, A, B, closed, window.studio.state.bridgeOpts || {});
  window.studio.syncPolyToGeometry(obj);
  cur.expectedFaces = poly.faces.length;
  if (res && res.msg) window.studio.toast(res.msg);
}

function onChange() {
  const o = readOpts();
  window.studio.state.bridgeOpts = o;
  setInputs(o);
  redo();
}

function open(info) {
  ensureBox();
  cur = Object.assign({}, info, { expectedFaces: info.poly.faces.length });
  const o = Object.assign({}, DEFAULTS, window.studio.state.bridgeOpts || {});
  window.studio.state.bridgeOpts = o;
  setInputs(o);
  box.style.display = 'block';
}

function close() {
  if (box) box.style.display = 'none';
  cur = null;
}

// Tutup panel kalau mesh sudah berubah karena operasi lain atau undo
function watch() {
  if (cur && (!window.studio.state.objects.includes(cur.obj) || cur.obj.poly !== cur.poly || cur.poly.faces.length !== cur.expectedFaces)) close();
  requestAnimationFrame(watch);
}
requestAnimationFrame(watch);

root.BridgePanel = { open: open, close: close, snapshot: snapshot };
})(typeof window !== 'undefined' ? window : globalThis);

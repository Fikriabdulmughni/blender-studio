// Tes Node untuk Bridge Merge dan Merge Factor (fungsi murni, tanpa browser).
// Jalankan dari folder repo:  node tests/bridge_merge_test.js
// Sumber: split/blocks/app_custom/02_bridge.js (harus sama dengan yang di-build).
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = path.join(__dirname, '..', 'split', 'blocks', 'app_custom', '02_bridge.js');
const sb = { window: {}, console }; sb.globalThis = sb; vm.createContext(sb);
vm.runInContext(fs.readFileSync(src, 'utf8'), sb);
const B = sb.window.PolyBridge;
let fail = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'LULUS ' : 'GAGAL ') + name + (extra ? ' | ' + extra : '')); if (!ok) fail++; };
const cube = () => ({
  verts: [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
  faces: [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],
  faceUV: [null,null,null,null,null,null]
});
const hasRepeat = (f) => new Set(f).size !== f.length;

// 1) Merge dua loop sejajar, factor 0.5
let m = cube();
let r = B.bridgeLoops(m, [0,1,2,3], [4,5,6,7], true, { merge: true, mergeFactor: 0.5 });
check('merge: hasil ok', r.ok === true, r.msg);
check('merge: 8 titik jadi 4 titik', m.verts.length === 4, 'verts=' + m.verts.length);
check('merge: tidak ada face berulang titik', m.faces.every(f => !hasRepeat(f)));
check('merge: tidak ada face baru (dua cap saja)', m.faces.length === 2, 'faces=' + m.faces.length);
check('merge: faceUV sejajar dengan faces', m.faceUV.length === m.faces.length);
check('merge: posisi titik di tengah (z=0.5)', m.verts.every(p => Math.abs(p[2] - 0.5) < 1e-9));

// 2) Factor 0 -> posisi di loop A (z=0)
m = cube();
B.bridgeLoops(m, [0,1,2,3], [4,5,6,7], true, { merge: true, mergeFactor: 0 });
check('factor 0: posisi di loop A (z=0)', m.verts.every(p => Math.abs(p[2]) < 1e-9));

// 3) Factor 1 -> posisi di loop B (z=1)
m = cube();
B.bridgeLoops(m, [0,1,2,3], [4,5,6,7], true, { merge: true, mergeFactor: 1 });
check('factor 1: posisi di loop B (z=1)', m.verts.every(p => Math.abs(p[2] - 1) < 1e-9));

// 4) Factor di luar 0..1 dijepit
m = cube();
B.bridgeLoops(m, [0,1,2,3], [4,5,6,7], true, { merge: true, mergeFactor: 5 });
check('factor 5 dijepit ke 1 (z=1)', m.verts.every(p => Math.abs(p[2] - 1) < 1e-9));

// 5) Tanpa merge, perilaku lama tetap: face bridge dibuat dan titik tidak digabung
m = cube();
r = B.bridgeLoops(m, [0,1,2,3], [4,5,6,7], true, {});
check('tanpa merge: face bridge tetap dibuat', m.faces.length - 6 === 4, 'faces=' + m.faces.length);
check('tanpa merge: titik tidak digabung', m.verts.length === 8);

// 6) Titik yatim (tidak dipakai face) ikut dibuang
m = cube();
m.verts.push([9,9,9]);
B.bridgeLoops(m, [0,1,2,3], [4,5,6,7], true, { merge: true, mergeFactor: 0.5 });
check('titik yatim ikut dibuang', m.verts.length === 4, 'verts=' + m.verts.length);

console.log(fail ? '\n' + fail + ' kasus GAGAL' : '\nSemua kasus Merge LULUS');
process.exit(fail ? 1 : 0);

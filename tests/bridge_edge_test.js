// Tes Node untuk Bridge Edge Loops (fungsi murni, tanpa browser).
// Jalankan dari folder repo:  node tests/bridge_edge_test.js
// Sumber: split/blocks/app_custom/02_bridge.js (harus sama dengan yang di-build).
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = path.join(__dirname, '..', 'split', 'blocks', 'app_custom', '02_bridge.js');
const sb = { window: {}, console }; sb.globalThis = sb; vm.createContext(sb);
vm.runInContext(fs.readFileSync(src, 'utf8'), sb);
const B = sb.window.PolyBridge;

const mesh = { verts: [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
  faces: [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]] };
const ring = (ids) => ids.map((v, i) => [v, ids[(i + 1) % ids.length]]);
const top = ring([0,1,2,3]), bot = ring([4,5,6,7]);
let fail = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'LULUS ' : 'GAGAL ') + name + (extra ? ' | ' + extra : '')); if (!ok) fail++; };

// 1) dua cincin edge tanpa sisi tegak: 2 loop of 4, tertutup
let r = B.findSelectedLoops(mesh, [0,1,2,3,4,5,6,7], top.concat(bot));
check('dua cincin edge (tanpa sisi tegak)', r.length === 2 && r.every(l => l.verts.length === 4 && l.closed));
// 2) satu cincin: 1 loop
r = B.findSelectedLoops(mesh, [0,1,2,3], top);
check('satu cincin', r.length === 1 && r[0].verts.length === 4 && r[0].closed);
// 3) tanpa data edge: cadangan vertex tetap jalan
r = B.findSelectedLoops(mesh, [0,1,2,3], []);
check('tanpa data edge (cadangan)', r.length === 1);
// 4) edge duplikat tidak menggandakan loop
r = B.findSelectedLoops(mesh, [0,1,2,3], top.concat(top));
check('edge duplikat', r.length === 1 && r[0].verts.length === 4);
// 5) bridge dari dua cincin edge: 4 face
const m2 = JSON.parse(JSON.stringify(mesh)); m2.faceUV = m2.faces.map(() => null);
const L = B.findSelectedLoops(m2, [0,1,2,3,4,5,6,7], top.concat(bot));
const br = B.bridgeLoops(m2, L[0].verts, L[1].verts, true, {});
check('bridge dari edge (4 face)', m2.faces.length - 6 === 4, br.msg);
// 6) jumlah titik beda (4 vs 3): segitiga, tanpa face cacat
const m3 = JSON.parse(JSON.stringify(mesh)); m3.faceUV = m3.faces.map(() => null);
B.bridgeLoops(m3, [0,1,2,3], [4,5,6], true, {});
const added = m3.faces.slice(6);
check('jumlah titik beda 4 vs 3 (7 segitiga)', added.length === 7 && added.every(f => f.length === 3 && new Set(f).size === 3));
// 7) Reverse mengubah pasangan (jumlah sama)
const runR = (o) => { const m = JSON.parse(JSON.stringify(mesh)); m.faceUV = m.faces.map(() => null); B.bridgeLoops(m, [0,1,2,3], [4,5,6,7], true, o); return JSON.stringify(m.faces.slice(6)); };
check('reverse mengubah pasangan', runR({}) !== runR({ reverse: true }));

console.log(fail ? `\n${fail} kasus GAGAL` : '\nSemua kasus LULUS');
process.exit(fail ? 1 : 0);

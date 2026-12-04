// Tes Node untuk Dissolve Edges dan Limited Dissolve (fungsi murni, tanpa browser).
// Jalankan dari folder repo:  node tests/dissolve_test.js
// Sumber: split/blocks/app_custom/05_dissolve.js (harus sama dengan yang di-build).
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = path.join(__dirname, '..', 'split', 'blocks', 'app_custom', '05_dissolve.js');
const sb = { window: {}, console }; sb.globalThis = sb; vm.createContext(sb);
vm.runInContext(fs.readFileSync(src, 'utf8'), sb);
const D = sb.window.PolyDissolve;
let fail = 0;
const check = (name, ok, extra = '') => { console.log((ok ? 'LULUS ' : 'GAGAL ') + name + (extra ? ' | ' + extra : '')); if (!ok) fail++; };

const cube = () => ({
  verts: [[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],
  faces: [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],
  faceUV: [null,null,null,null,null,null]
});
// Grid strip: n quad berderet pada bidang z=0 (x dari 0 sampai n). Titik: bawah (i), atas (n+1+i)
const strip = (n) => {
  const verts = [];
  for (let i = 0; i <= n; i++) verts.push([i, 0, 0]);
  for (let i = 0; i <= n; i++) verts.push([i, 1, 0]);
  const faces = [];
  for (let i = 0; i < n; i++) faces.push([i, i + 1, n + 2 + i, n + 1 + i]);
  return { verts, faces, faceUV: faces.map(() => null) };
};
const area2D = (m) => m.faces.reduce((s, f) => {
  let a = 0;
  for (let i = 0; i < f.length; i++) {
    const p = m.verts[f[i]], q = m.verts[f[(i + 1) % f.length]];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return s + a / 2;
}, 0);
const hasRepeat = (f) => new Set(f).size !== f.length;

// 1) Limited Dissolve: dua quad sebidang (strip 2) -> satu face, titik tengah lurus dibuang
{
  const m = strip(2);
  const before = area2D(m);
  const r = D.limitedDissolve(m, [0, 1], { angle: 5 });
  check('limited: dua quad sebidang digabung', r.ok === true, r.msg);
  check('limited: jadi satu face', m.faces.length === 1, 'faces=' + m.faces.length);
  check('limited: titik tengah lurus dibuang (4 titik)', m.faces[0] && m.faces[0].length === 4, 'len=' + (m.faces[0] || []).length);
  check('limited: luas tidak berubah', Math.abs(area2D(m) - before) < 1e-9);
  check('limited: tidak ada titik berulang', m.faces.every(f => !hasRepeat(f)));
  check('limited: tidak ada titik yatim', m.verts.length === 4, 'verts=' + m.verts.length);
}

// 2) Limited Dissolve: strip 3 sebidang, semua dipilih -> satu face
{
  const m = strip(3);
  const r = D.limitedDissolve(m, [0, 1, 2], { angle: 5 });
  check('limited: strip 3 jadi satu face', r.ok && m.faces.length === 1 && m.faces[0].length === 4, 'faces=' + m.faces.length);
}

// 3) Limited Dissolve: kubus (sudut 90 derajat) tidak digabung pada 5 derajat
{
  const m = cube();
  const r = D.limitedDissolve(m, [0, 1, 2, 3, 4, 5], { angle: 5 });
  check('limited: kubus 90 derajat tidak digabung', r.ok === false, r.msg);
  check('limited: kubus tidak berubah', m.faces.length === 6 && m.verts.length === 8);
}

// 4) Limited Dissolve: sudut dinaikkan ke 100 derajat -> dua face kubus yang bersebelahan digabung
{
  const m = cube();
  const r = D.limitedDissolve(m, [0, 2], { angle: 100 });
  check('limited: sudut 100 derajat menggabung dua face kubus', r.ok === true, r.msg);
  check('limited: jadi 5 face', m.faces.length === 5, 'faces=' + m.faces.length);
  check('limited: face gabungan tidak punya titik berulang', m.faces.every(f => !hasRepeat(f)));
}

// 5) Limited Dissolve: face yang tidak dipilih tidak ikut
{
  const m = strip(2);
  const r = D.limitedDissolve(m, [0], { angle: 5 });
  check('limited: hanya satu face dipilih -> gagal', r.ok === false, r.msg);
}

// 6) Dissolve Edges: edge di antara dua face kubus (sudut 90 derajat) -> L-shape, titik tetap 8
{
  const m = cube();
  // edge 0-3 dipakai bersama face 0 (0,3,2,1) dan face 5 (3,0,4,7)
  const r = D.dissolveEdges(m, [[0, 3]]);
  check('dissolve: edge kubus dihapus', r.ok === true, r.msg);
  check('dissolve: 5 face tersisa', m.faces.length === 5, 'faces=' + m.faces.length);
  const big = m.faces.find(f => f.length === 6);
  check('dissolve: face gabungan 6 titik (bentuk L)', !!big, 'lens=' + m.faces.map(f => f.length).join(','));
  check('dissolve: tidak ada titik berulang', m.faces.every(f => !hasRepeat(f)));
  check('dissolve: 8 titik tetap (semua sudut)', m.verts.length === 8, 'verts=' + m.verts.length);
}

// 7) Dissolve Edges: edge di tengah strip (titik dalam yang hanya dipakai dua face) -> titik dibuang
{
  const m = strip(2);
  const r = D.dissolveEdges(m, [[1, 4]]); // edge bersama face 0 dan face 1 (x = 1, dari bawah ke atas)
  check('dissolve strip: edge tengah dihapus', r.ok === true, r.msg);
  check('dissolve strip: satu face', m.faces.length === 1, 'faces=' + m.faces.length);
  check('dissolve strip: luas tidak berubah', Math.abs(area2D(m) - 2) < 1e-9, 'area=' + area2D(m));
}

// 8) Dissolve Edges tanpa pasangan -> gagal, mesh tidak berubah
{
  const m = cube();
  const r = D.dissolveEdges(m, []);
  check('dissolve: tanpa edge -> gagal', r.ok === false, r.msg);
  check('dissolve: tanpa edge -> mesh utuh', m.faces.length === 6);
}

// 9) Dissolve Edges: edge yang hanya dipakai satu face (tepi mesh) -> gagal
{
  const m = { verts: [[0,0,0],[1,0,0],[0,1,0]], faces: [[0,1,2]], faceUV: [null] };
  const r = D.dissolveEdges(m, [[0, 1]]);
  check('dissolve: tepi mesh tidak bisa dihapus', r.ok === false, r.msg);
}

// 10) UV, faceMat dan faceOrigin ikut sejajar setelah penggabungan
{
  const m = strip(2);
  m.faceUV = m.faces.map((f, fi) => f.map(v => [v * 0.1, fi * 0.5]));
  m.faceMat = [3, 7];
  m.faceOrigin = [0, 1];
  D.limitedDissolve(m, [0, 1], { angle: 5 });
  check('uv: panjang faceUV sama dengan face', m.faceUV.length === m.faces.length && m.faceUV[0].length === m.faces[0].length);
  check('uv: tiap sudut punya UV', m.faceUV[0].every(uv => Array.isArray(uv) && uv.length === 2));
  check('material: pakai material face pertama', m.faceMat.length === 1 && m.faceMat[0] === 3, 'mat=' + m.faceMat);
  check('origin: panjang sama dengan face', m.faceOrigin.length === m.faces.length);
}

// 11) Skin weight ikut dipetakan ulang ke titik yang tersisa
{
  const m = strip(2);
  m.skinInf = m.verts.map((_, i) => ({ id: i }));
  D.limitedDissolve(m, [0, 1], { angle: 5 });
  check('skin: panjang skinInf sama dengan verts', m.skinInf.length === m.verts.length);
  check('skin: bobot titik pertama tetap', m.skinInf[0] && m.skinInf[0].id === 0);
}

console.log(fail ? '\nGAGAL: ' + fail + ' kasus' : '\nSemua tes dissolve lulus');
process.exit(fail ? 1 : 0);

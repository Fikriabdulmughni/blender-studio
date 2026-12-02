// Tes Node untuk solver LSCM (app_custom/20_uv_unwrap.js) pada grid datar. Jalankan: node tests/uv_lscm_grid_test.js 10
// Hasil yang benar: flips 0, zero 0.
const fs = require('fs');
let src = fs.readFileSync(require('path').join(__dirname, '..', 'split/blocks/app_custom/20_uv_unwrap.js'), 'utf8');
src = src.replace('window.uvUnwrapApi = { unwrap: unwrapSemua };', 'window.uvUnwrapApi = { unwrap: unwrapSemua }; window.__sel = selesaikanChart;');
global.window = {}; global.document = { getElementById: () => null };
new Function('window', 'document', 'setTimeout', src)(global.window, global.document, () => {});
const sel = global.window.__sel;
// grid datar N x N
const N = Number(process.argv[2] || 8);
const pos = []; const id = (i, j) => i * (N + 1) + j;
for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) pos[id(i, j)] = [i * 0.1, j * 0.1, 0];
const tris = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
  tris.push([id(i, j), id(i + 1, j), id(i + 1, j + 1)]);
  tris.push([id(i, j), id(i + 1, j + 1), id(i, j + 1)]);
}
const verts = pos.map((_, k) => k);
const uv = sel(pos, verts, tris);
let flips = 0, zero = 0;
tris.forEach(t => { const [a, b, c] = t.map(v => uv[v]); const A = (b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1]); if (Math.abs(A) < 1e-12) zero++; else if (A < 0) flips++; });
console.log(JSON.stringify({ N, tris: tris.length, flips, zero, sampleUV: [uv[0], uv[id(N, N)]] }));

// flip_faces untuk lscmSolve (p_chart_lscm_solve di Blender 3.4.1).
// BELUM dimasukkan ke core.js. Cara pasang: di dalam lscmSolve(verts, tris, pin1, pin2),
// SEBELUM loop "for (const t of tris) {", ganti loop pembentuk baris menjadi:
//
//   const pinnedSet = new Set([pin1, pin2]);
//   let areaUp = 0, areaDown = 0;
//   for (const t of tris) {
//     if (!t.every(v => pinnedSet.has(v))) continue;
//     const a = 0.5 * ((t[1].uv[0] - t[0].uv[0]) * (t[2].uv[1] - t[0].uv[1]) - (t[2].uv[0] - t[0].uv[0]) * (t[1].uv[1] - t[0].uv[1]));
//     if (a > 0) areaUp += a; else areaDown -= a;
//   }
//   const flipFaces = areaDown > areaUp;
//   for (const t0 of tris) {
//     const t = flipFaces ? [t0[0], t0[2], t0[1]] : t0;
//     let ids = [t[0], t[1], t[2]];
//     ... (sisa kode sama seperti sebelumnya)
//
// Uji (sandbox): tidak mengubah hasil pada rok_smk_v16 Object_7 (19/21 chart, flip 4 vs 5).
// Chart 83 tidak punya muka dengan ketiga titik ter-pin, jadi flip tidak terpicu.

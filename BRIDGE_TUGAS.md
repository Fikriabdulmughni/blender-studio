# TUGAS: Bridge Edge Loops sesuai Blender (baca sebelum menyentuh bridge)

Dibuat 02 Des 2026. Sumber: manual resmi Blender, `docs.blender.org/manual/en/dev/modeling/meshes/editing/edge/bridge_edge_loops.html`. Perilaku harus sama dengan Blender (aturan pengguna).

## Status terbaru
- **Merge dan Merge Factor: SUDAH DITULIS, BELUM DITES.**
  - `split/blocks/app_custom/02_bridge.js` (commit `f686e86`): fungsi `mergePairs`, dipanggil dari `bridgeLoops` bila `opts.merge` aktif. Vertex pasangan A dan B digabung jadi satu vertex di posisi `lerp(A, B, factor)`. Face dipetakan ulang, face yang jadi tidak valid dibuang, vertex yatim dibuang, bobot tulang dirapikan.
  - `split/blocks/app_custom/03_bridge_panel.js` (commit `eefb31d`): kontrol Merge (checkbox) dan Merge Factor (0 sampai 1) di panel.
  - Perilaku default (tanpa Merge) tidak berubah.
- **Belum ada:** Blend Path, Blend Surface, Smoothness, Connect Loops (Open/Closed/Loop Pairs), Profile Factor, Profile Shape, menu Edge.
- **Opsi Smooth di app tidak ada di Blender.** Akan diganti dengan Blend Path dan Blend Surface begitu rumusnya jelas.

## Pemanggilan `bridgeLoops` di app_main (BELUM KETEMU)
- **Sudah dibaca, tidak ada pemanggilan bridge:** `app_main/06.js`, `08.js`, `09.js`, `10.js`, `11.js`, `12.js`, `13.js`, `14.js`, dan `05.js` (dibaca sebelumnya, tidak diperiksa khusus).
- **Petunjuk penting dari 06.js:** `runEditSubElementOperation(op)` memanggil `polyOperation(o, op)` untuk op `'bridge'` (daftar op: subdivide, merge-dist, loopcut, knife, fill, duplicate, flip, bridge). Jadi cabang bridge yang sebenarnya kemungkinan ada di **`polyOperation`**.
- **Belum dibaca:** `app_main/02.js`, `03.js`, `04.js`, `07.js`. `polyOperation` belum ditemukan. Kemungkinan besar di `07.js` (karena file itu memuat `sanitizeExportName` dan operasi lain), atau `04.js`.
- Catatan: `window.studio` di `14.js` mengekspos `runSelect`, `pushHistory`, `syncPolyToGeometry`, dan `getPoly`. Itu cukup untuk dipakai dari `app_custom` jika nanti diperlukan.

## Yang belum bisa dikerjakan tanpa referensi
- **Blend Path dan Blend Surface:** manual tidak menjelaskan rumus pastinya. Jangan ditebak. Butuh referensi perilaku Blender, misalnya screenshot hasil di Blender.
- **Profile Shape:** bentuknya mengikuti kurva Proportional Editing, dan kurva itu belum ada di repo.
- **Connect Loops untuk lebih dari dua loop dan menu Edge:** butuh perubahan di `app_main` atau `template.html`. Dua file itu besar dan tidak bisa diubah sebagian lewat konektor.

## Lokasi kode
- `split/blocks/app_custom/02_bridge.js`: `bridgeLoops`, `mergePairs`, `findSelectedLoops`.
- `split/blocks/app_custom/03_bridge_panel.js`: panel opsi (Adjust Last Operation).
- Tombol Bridge ada di bar edit mode di `split/template.html` (`data-editop="bridge"`).
- Tes: `tests/bridge_edge_test.js` (Node, 7 kasus, lulus untuk perilaku sebelum Merge).

## Yang perlu dicek (belum dilakukan)
- Pemanggilan `bridgeLoops` di `polyOperation`, dan apakah opsi `state.bridgeOpts` (termasuk Merge) diteruskan.
- Tes Node untuk Merge: belum ada. Tambahkan setelah pengguna setuju.
- Tes browser untuk Merge: butuh izin pengguna.
- Perilaku face terpilih: manual menulis bahwa face terpilih dihapus sebelum face baru dibuat. Pastikan app juga melakukan itu.
- Reverse: tidak tercantum di daftar opsi manual yang saya baca. Pastikan perilakunya sama dengan Blender.

## Langkah berikutnya (urut)
1. Baca `app_main/07.js` dan cari `polyOperation`. Jika tidak ada, baca `04.js`, lalu `02.js` dan `03.js`.
2. Pastikan opsi bridge (termasuk Merge) diteruskan dari `polyOperation` ke `bridgeLoops`.
3. Minta izin pengguna untuk tes Merge di browser atau Node.
4. Minta referensi perilaku Blend Path, Blend Surface, dan Profile dari screenshot Blender.
5. Tanyakan rincian kekurangan Bridge yang dilihat pengguna di HP.

## Jangan dilakukan
- Jangan mengarang rumus Blend Path, Blend Surface, atau Profile tanpa referensi.
- Jangan menjalankan tes browser tanpa izin pengguna.
- Jangan mempertahankan opsi Smooth tanpa padanan di Blender.

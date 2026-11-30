# TUGAS: Bridge Edge Loops sesuai Blender (baca sebelum menyentuh bridge)

Dibuat 02 Des 2026. Sumber: manual resmi Blender, `docs.blender.org/manual/en/dev/modeling/meshes/editing/edge/bridge_edge_loops.html`. Perilaku harus sama dengan Blender (aturan pengguna).

## Status terbaru
- **Merge dan Merge Factor: SUDAH DITULIS, BELUM DITES.**
  - `split/blocks/app_custom/02_bridge.js` (commit `f686e86`): fungsi `mergePairs`, dipanggil dari `bridgeLoops` bila `opts.merge` aktif. Vertex pasangan A dan B digabung jadi satu vertex di posisi `lerp(A, B, factor)`. Face dipetakan ulang, face yang jadi tidak valid dibuang, vertex yatim dibuang, bobot tulang dirapikan.
  - `split/blocks/app_custom/03_bridge_panel.js` (commit `eefb31d`): kontrol Merge (checkbox) dan Merge Factor (0 sampai 1) di panel.
  - Perilaku default (tanpa Merge) tidak berubah.
- **Belum ada:** Blend Path, Blend Surface, Smoothness, Connect Loops (Open/Closed/Loop Pairs), Profile Factor, Profile Shape, menu Edge.
- **Opsi Smooth di app tidak ada di Blender.** Akan diganti dengan Blend Path dan Blend Surface begitu rumusnya jelas.

## Pemanggilan `bridgeLoops` di app_main (belum ketemu)
- **Sudah dibaca, tidak ada pemanggilan bridge:** `app_main/12.js` (grafik/graph editor, ekspor, menu konteks, dan executeAction), `app_main/13.js` (shortcut keyboard, navigasi view, outliner, Quick Search, dan modifier).
- **Belum dibaca:** `app_main/10.js`, `app_main/11.js`, dan `app_main/14.js`. Pemanggilan bridge kemungkinan ada di salah satunya, karena operasi edit mode biasanya di sana.
- Cara cek: baca file itu, cari bagian yang memanggil `PolyBridge.bridgeLoops` dan `state.bridgeOpts`. Pastikan opsi Merge sampai ke fungsi.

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
- Pemanggilan tombol Bridge dan opsi `state.bridgeOpts` (lihat bagian di atas).
- Tes Node untuk Merge: belum ada. Tambahkan setelah pengguna setuju.
- Tes browser untuk Merge: butuh izin pengguna.
- Perilaku face terpilih: manual menulis bahwa face terpilih dihapus sebelum face baru dibuat. Pastikan app juga melakukan itu.
- Reverse: tidak tercantum di daftar opsi manual yang saya baca. Pastikan perilakunya sama dengan Blender.

## Langkah berikutnya (urut)
1. Baca `app_main/10.js`, lalu `11.js`, lalu `14.js` (jika perlu), cari pemanggilan bridge.
2. Minta izin pengguna untuk tes Merge di browser atau Node.
3. Minta referensi perilaku Blend Path, Blend Surface, dan Profile dari screenshot Blender.
4. Tanyakan rincian kekurangan Bridge yang dilihat pengguna di HP.

## Jangan dilakukan
- Jangan mengarang rumus Blend Path, Blend Surface, atau Profile tanpa referensi.
- Jangan menjalankan tes browser tanpa izin pengguna.
- Jangan mempertahankan opsi Smooth tanpa padanan di Blender.

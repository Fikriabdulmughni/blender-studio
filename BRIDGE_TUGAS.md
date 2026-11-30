# TUGAS: Bridge Edge Loops sesuai Blender (baca sebelum menyentuh bridge)

Dibuat 02 Des 2026. Sumber: manual resmi Blender, `docs.blender.org/manual/en/dev/modeling/meshes/editing/edge/bridge_edge_loops.html`. Perilaku harus sama dengan Blender (aturan pengguna).

## Lokasi kode saat ini
- `split/blocks/app_custom/02_bridge.js`: fungsi `PolyBridge.bridgeLoops(poly, A, B, closed, opts)` dan `findSelectedLoops`.
- `split/blocks/app_custom/03_bridge_panel.js`: panel opsi (Adjust Last Operation). Hanya punya Number of Cuts, Interpolation, Reverse, dan Twist.
- Tombol Bridge ada di bar edit mode di `split/template.html` (`data-editop="bridge"`).
- Tes: `tests/bridge_edge_test.js` (Node, 7 kasus, lulus).

## Yang sudah ada
- Number of Cuts (`cuts`).
- Twist.
- Reverse.
- Interpolation dengan dua pilihan: Linear dan **Smooth**. Smooth tidak ada di Blender, jadi perlu diganti.
- Panel opsi yang mengulang bridge dari snapshot dan menutup diri setelah undo.

## Daftar kekurangan terhadap Blender (urut prioritas)
1. **Menu Edge** di menu atas, dengan item "Bridge Edge Loops". Saat ini hanya tombol di bar edit mode.
2. **Interpolation:** ganti pilihan Smooth dengan **Linear**, **Blend Path**, dan **Blend Surface**. Blend Path membuat loop perantara di sepanjang kurva Bézier tanpa mempertimbangkan permukaan sekitar. Blend Surface juga memakai normal permukaan sekitar.
3. **Smoothness:** slider untuk Blend Path dan Blend Surface. Nilai 1 memakai kurva Bézier penuh, nilai 0 sama dengan Linear.
4. **Connect Loops:** Open Loop, Closed Loop, dan Loop Pairs. Open Loop: loop terakhir tidak tersambung ke loop pertama. Closed Loop: loop terakhir tersambung kembali ke loop pertama. Loop Pairs: loop 1 dengan 2, loop 3 dengan 4, dan seterusnya.
5. **Merge** dan **Merge Factor:** Merge menggabungkan loop menjadi satu loop, tidak membuat face. Merge Factor 0 menggabung ke loop pertama, 1 ke loop terakhir, nilai di antaranya interpolasi.
6. **Profile Factor** dan **Profile Shape:** Profile Factor negatif mengecilkan tengah tiap segmen tabung, positif menggembungkannya. Profile Shape mengatur bentuk ketebalan (pilihan sama seperti Proportional Editing di Blender).
7. **Cek perilaku face terpilih:** manual Blender menulis bahwa face yang terpilih dihapus sebelum face baru dibuat. Pastikan app juga melakukan ini. Tidak ada opsi Remove Faces terpisah.
8. **Cek Reverse:** Reverse tidak tercantum di daftar opsi yang saya baca dari manual. Pastikan perilakunya sama dengan Blender sebelum dipertahankan.
9. **Rincian kekurangan dari pengguna:** pengguna menilai Bridge masih ada yang kurang. Tanyakan dulu rincian yang dia lihat di HP sebelum mengerjakan item lain.

## Verifikasi
- Tes Node perlu ditambah untuk setiap opsi baru (misalnya Connect Loops, Merge, Blend Path, Profile).
- Tes browser butuh izin pengguna.
- Perbandingan dengan Blender sungguhan: minta screenshot Adjust Last Operation Bridge dari Blender, dan bandingkan hasilnya.

## Langkah kerja untuk sesi berikutnya
1. Tanyakan dulu rincian kekurangan Bridge yang dilihat pengguna (poin 9).
2. Kerjakan per jeda kecil, misalnya satu opsi per jeda. Setiap jeda: commit, push, dan perbarui bagian 10 `HANDOFF_UPDATE.md`.
3. Mulai dari menu Edge (poin 1) atau pilihan Interpolation (poin 2), sesuai kebutuhan pengguna.

## Jangan dilakukan
- Jangan mengarang perilaku Blender yang tidak ada di manual atau screenshot.
- Jangan menjalankan tes browser tanpa izin pengguna.
- Jangan mempertahankan opsi Smooth tanpa padanan di Blender.

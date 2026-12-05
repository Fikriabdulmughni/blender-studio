# Impor glTF: dinding persegi terpotong jadi segitiga (Issue #34)

- **Tanggal:** 2026-12-05
- **Status:** sedang diperbaiki (`robot/34`)

## Gejala
Di Edit Mode, dinding `Kelas` yang di Blender asli berupa satu persegi utuh tampil terpotong: ada garis tipis di tengah, dan saat satu face dipilih, hanya satu segitiga yang ikut menyala. Status bar menampilkan `Faces 1/350 | Triangles 350`, artinya setiap face hanya satu segitiga.

## Penyebab
- File `.gltf` dan `.glb` tidak menyimpan n-gon atau persegi. Blender mentriangulasi semua face saat ekspor, jadi data yang masuk ke app hanya segitiga.
- Pada jalur impor yang aktif, `getPoly` di `split/blocks/app_main/03.js` memanggil `buildPlainPolyFromGeometry(g, obj.type === 'imported')`. Argumen `keepTris = true` membuat setiap segitiga tetap menjadi face sendiri.
- Perilaku itu sengaja dibuat untuk Issue #28, agar jumlah triangle tetap sama setelah impor lalu ekspor (lihat `2026-12-04-gltf-triangulasi-ulang.md`).
- Fungsi `PL.PolyMesh.fromTriangleSoup` sudah punya penggabungan segitiga koplanar (`joinCoplanar`), tetapi tidak dipakai di jalur impor. Penggabungan hanya untuk face cembung, face cekung tetap segitiga.

## Keputusan
Pengguna menyetujui penggabungan koplanar untuk semua impor. Konsekuensinya: jumlah face setelah impor lebih sedikit daripada jumlah segitiga di file, dan jumlah triangle setelah ekspor bisa berbeda dari file asli. Ini mengulang trade-off Issue #28 dan perlu dicek di HP.

## Perbaikan
- Revisi 1 (commit `d2e7f21`): semua segitiga koplanar digabung. Hasilnya `Kelas` 244 face, tetapi ada n-gon 6, 8, dan 10 sisi (12 face). Bentuk itu terlihat aneh di Edit Mode, dan di HP terasa "jink" dibanding Prisma 3D.
- Revisi 2: penggabungan dibatasi pada pasangan segitiga koplanar (seperti Tris to Quads di Blender). Hasil `Kelas`: 175 quad, tanpa n-gon besar. Tetapi sisi atap `Genteng2` terbagi jadi beberapa quad, dan garis di antaranya tampil sebagai potongan di HP (Prisma menampilkan satu face).
- Revisi 3: area koplanar yang bersebelahan digabung bertahap, selama hasil gabungannya satu loop yang cembung. `Genteng2` turun dari 15 face menjadi 11. Impor sekitar 0,75 detik.
- `split/blocks/app_polylib/01.js`, `fromTriangleSoup`: penggabungan bertahap per grup koplanar, hanya jika hasilnya satu loop cembung.
- `split/blocks/app_main/03.js`, `getPoly`: objek impor tidak lagi memakai `keepTris`, jadi segitiga koplanar digabung.
- `split/patches.json`: patch Issue #28 yang memaksa `keepTris` di jalur `createMeshObject` (`05.js`) dihapus. Patch itu tadinya menimpa hasil penggabungan saat build.

## Verifikasi
- `Kelas` (Chrome headless, `Kelas.gltf`): 350 segitiga menjadi 175 quad. Tidak ada n-gon besar.
- Objek lain ikut berkurang, misalnya `Penutup1` 12 menjadi 6 face, `LantaiKelas` 32 menjadi 12 face.
- Seleksi face, shift, ctrl+shift, dan konversi mode tidak menghasilkan error halaman.
- `tests/glb_roundtrip_test.py` pada `REFERENSI/rok_smk_v16.glb`: triangle asli 3592, export 3592, hasil SAMA.
- Node tests (`bridge_edge`, `bridge_merge`, `dissolve`) lulus.
- Belum dicek: tampilan dinding persegi di HP setelah digabung. Uji seleksi headless memilih segitiga kecil pada titik yang dipakai, jadi belum membuktikan bahwa seluruh dinding terpilih sebagai satu face.

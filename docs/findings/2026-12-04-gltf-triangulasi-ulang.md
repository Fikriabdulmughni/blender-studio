# Impor glTF: triangulasi ulang mengubah jumlah triangle

- **Tanggal:** 2026-12-04
- **Status:** belum diperbaiki (menunggu keputusan pengguna)

## Gejala
Setelah `Kelas.gltf` diimpor lalu diekspor, jumlah triangle berubah: `Kelas` 350 menjadi 346, `LantaiKelas` dan `AtapKelas1` tetap jumlahnya tetapi susunan triangle-nya berbeda. Dua titik unik hilang dari `Kelas` (197 menjadi 195).

## Penyebab (dugaan kuat)
Impor menggabungkan segitiga menjadi poligon (`createMeshObject` dengan geometri impor), lalu ekspor menyusun ulang triangulasi. Dua titik yang hilang berada segaris di tepi antara titik lain, sehingga bisa dibuang tanpa mengubah bentuk.

## Bukti
- Luas permukaan per mesh sama persis: `Kelas` 556.2931, `LantaiKelas` 247.9668, `AtapKelas1` 233.5004.
- Bounding box sama, dan set UV (u, v) sama di semua mesh.
- Triangle yang hilang tidak berluas nol (tidak ada triangle degenerate di file asli).
- Dua titik yang hilang dipakai triangle di file asli, tetapi tidak ada di buffer ekspor.

## Sudah dicoba
- Cek triangle degenerate: bukan penyebabnya.
- Cek `mergeByDistance` (`app_main/04.js`): hanya dipanggil saat pengguna memilih Merge by Distance, bukan saat impor.

## Langkah berikutnya
Keputusan pengguna: triangulasi ulang dan penghapusan titik T-junction diterima (bentuk tetap sama), atau impor harus mempertahankan triangulasi asli. Kalau dipertahankan, perlu perubahan di jalur impor geometri.

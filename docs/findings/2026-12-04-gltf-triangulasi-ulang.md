# Impor glTF: triangulasi ulang mengubah jumlah triangle

- **Tanggal:** 2026-12-04
- **Status:** sudah diperbaiki (commit 94bc84a)

## Gejala
Setelah `Kelas.gltf` diimpor lalu diekspor, jumlah triangle berubah: `Kelas` 350 menjadi 346, `LantaiKelas` dan `AtapKelas1` susunannya berbeda. Dua titik unik hilang dari `Kelas` (197 menjadi 195).

## Penyebab
`split/blocks/app_main/05.js` (`createMeshObject`, sekitar baris 218): geometri impor diubah jadi model poligon lewat `buildPlainPolyFromGeometry(geo)` tanpa argumen `keepTris`. Di `app_main/03.js` dan `app_polylib/01.js` (`fromTriangleSoup`), argumen itu menentukan apakah triangle sebidang digabung jadi poligon. Default-nya digabung, sehingga ekspor menyusun ulang triangulasi dan titik segaris di tepi bisa ikut terbuang.

## Bukti
- Sebelum perbaikan: luas permukaan sama, tetapi triangle dan dua titik T-junction berubah.
- Setelah perbaikan (`buildPlainPolyFromGeometry(geo, type === 'imported')`): jumlah triangle dan posisi triangle sama di semua 9 mesh. UV sama. Hanya mesh Cube bawaan yang tambahan.

## Sudah dicoba
- Cek triangle degenerate: bukan penyebabnya.
- Cek `mergeByDistance` (`app_main/04.js`): hanya dipanggil oleh operasi pengguna, bukan saat impor.

## Langkah berikutnya
Tidak ada untuk bagian ini. Cube bawaan ikut terekspor karena scene tidak dikosongkan saat impor. Itu perilaku terpisah, belum diubah.

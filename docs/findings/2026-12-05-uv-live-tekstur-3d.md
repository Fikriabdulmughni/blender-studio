# Tekstur di viewport 3D tidak ikut bergerak saat UV digeser

- **Tanggal:** 2026-12-05
- **Status:** sedang diperbaiki (belum di-merge)

## Gejala
Saat UV yang bertekstur digeser di UV Editor, pulau UV bergerak tetapi tekstur di model 3D baru berubah setelah jari diangkat.

## Penyebab
`split/blocks/app_main/09.js`, handler `pointermove` di `bindUVEditor`: `uvMoveSelection` hanya mengubah data UV di poly, lalu `drawUVPreview()`. `syncPolyToGeometry(o)` baru dipanggil di `finish` (saat diangkat). Geometri 3D menyimpan UV di atribut `uv` dan tidak diperbarui selama geser.

## Bukti
Tes browser (Playwright, Chromium headless) pada build dengan patch: atribut uv geometri `Cube` berubah saat geser (`0 -> 0.2848`), dan nilainya sama setelah dilepas. Screenshot saat geser memperlihatkan tekstur bergeser.

## Sudah dicoba
- Memanggil `syncPolyToGeometry` di setiap gerakan: tidak dipakai. Fungsi itu membuat ulang geometri dan mereset `vg.weights` ke 1.0 untuk setiap vertex group, sehingga bobot skin rusak.

## Perbaikan
- `polyToIndexedGeometry` menyimpan `userData.cornerGi` (sudut polygon -> titik GPU).
- `uvLiveSync(o, poly)` menulis ulang atribut `uv` dari `cornerGi` saat geser. Dilewati untuk objek ber-modifier.
- Batasan: titik yang dibagi antara bagian yang digeser dan yang tidak digeser bisa tampil dengan UV sementara sampai jari diangkat, saat `syncPolyToGeometry` memperbaikinya.

## Langkah berikutnya
Uji di HP dengan model `rok_smk_v16.glb`, lalu buat PR manual ke `blend-multiversion-reader`, dan setelah merge perbarui status ini dengan SHA commit.

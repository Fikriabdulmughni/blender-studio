# Gradasi gelap di sisi kubus pada mode Solid

- **Tanggal:** 2026-12-04
- **Status:** sudah diperbaiki (commit akan diisi setelah push)

## Gejala
Di mode Solid, sisi kanan kubus default tampak bergradasi dari terang ke gelap, padahal Blender Solid menampilkan sisi rata dengan warna seragam. Flat shading dan menyembunyikan lampu scene tidak menghilangkannya.

## Penyebab
Ada dua penyebab yang bertumpuk:
1. **Normal dihaluskan.** Geometri kubus dibangun dari polygon dengan vertex yang dipakai bersama (`split/blocks/app_main/03.js` dan `06.js`, lalu `g.computeVertexNormals()`). Vertex di sudut kubus mendapat normal rata-rata dari beberapa sisi, sehingga normal diagonal seperti (0.71, -0.71, 0) muncul. Shading per-pixel menghaluskan permukaan di antara vertex itu.
2. **`MeshLambertMaterial` mengabaikan `flatShading`.** Material solid dibuat di `split/blocks/app_main/05.js` sebagai Lambert, dan flag `flatShading` tidak berpengaruh pada hasil render. Mengubah flag dari true ke false menghasilkan piksel yang identik.

## Bukti
- Material diganti ke `MeshBasicMaterial` (tanpa lampu): sisi kanan rata, nilai piksel 231 di seluruh sisi. Penyebabnya ada di pencahayaan.
- Normal atribut dipaksa konstan (0,1,0): sisi rata, nilai 209. Penyebabnya ada di normal.
- Flag `flatShading` true dan false: hasil piksel identik. Flag diabaikan oleh Lambert.
- Material diganti ke `MeshPhongMaterial` dengan `flatShading: true`, `specular: 0x000000`, `shininess: 0`: sisi kanan rata, nilai 167 di seluruh sisi.
- Uji dilakukan di Chrome headless dengan build debug dari `blender_studio.html`, lalu nilai piksel diambil pada garis horizontal yang sama.

## Sudah dicoba
- Hanya mematikan lampu hemisphere atau directional: gradasi berkurang tetapi tidak hilang.
- Mematikan shadow directional: tidak mengubah hasil.
- Menyembunyikan lampu titik dan sorot (sudah dilakukan sebelumnya): tidak menghilangkan gradasi.
- Menyembunyikan mesh outline inverted hull: tidak mengubah hasil.
- Mengganti geometri ke non-indexed dan menghitung ulang normal: tidak mengubah hasil di aplikasi, karena material Lambert tetap mengabaikan flag.

## Langkah berikutnya
Verifikasi di HP bahwa sisi kubus Solid rata. Jika Shade Smooth dipakai, pastikan normal kembali halus.

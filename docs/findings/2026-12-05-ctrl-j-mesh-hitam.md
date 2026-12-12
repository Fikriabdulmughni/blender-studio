# Ctrl+J membuat mesh hitam legam (objek mirror)

- **Tanggal:** 2026-12-05
- **Status:** sedang diperbaiki (menunggu cek di HP)

## Gejala
Setelah Ctrl+J (Join), mesh hasil gabungan tampil hitam legam.

## Penyebab (dugaan, belum diuji di browser)
`joinVisibleMeshes` di `split/blocks/app_main/12.js` menggabungkan geometri dengan matriks dunia tiap objek, tapi tidak membalik urutan segitiga untuk objek yang punya determinan matriks negatif (diskala -1, mirror). Fungsi `combineGeos` di baris setelahnya sudah melakukan pembalikan itu. Akibatnya winding terbalik: sisi depan jadi sisi belakang, permukaan di-cull, dan kalau normal dihitung ulang dengan `computeVertexNormals`, normalnya ikut terbalik. Hasilnya gelap.

## Bukti
- `joinVisibleMeshes` menulis `pos.push` tanpa cabang `flip`.
- `combineGeos` memakai `const flip = m.determinant() < 0;` dan menukar indeks k=1 dan k=2.

## Sudah dicoba
- Belum ada uji browser. Perlu cek di HP dengan objek yang di-mirror (skala X = -1) lalu Ctrl+J.

## Langkah berikutnya
Terapkan pembalikan urutan segitiga di `joinVisibleMeshes` (patch di `split/patches_48.json`), lalu cek di HP apakah objek mirror tidak lagi hitam.

# Ctrl+J menghilangkan material per face dan slot, warna dasar hitam

- **Tanggal:** 2026-12-05
- **Status:** sedang diperbaiki (menunggu cek di HP)

## Gejala
1. Setelah Ctrl+J, warna dasar (base color) objek gabungan tampil hitam.
2. Material hasil Assign di Edit Mode (dipisah per face) tidak ikut tersimpan saat save JSON.

## Penyebab
`joinVisibleMeshes` (`split/blocks/app_main/12.js`):
- Menggabungkan **triangle soup** dari geometri tiap objek, lalu membuat satu objek baru dengan `createMeshObject(..., 'Joined', color)`. Objek baru tidak punya `poly.faceMat` maupun `obj.slots`, sehingga assign per face hilang.
- Serialisasi save JSON (`split/blocks/app_main/06.js`, baris `slots: (o.slots && isPolyObj(o)) ? ...`) hanya menulis slot untuk objek yang punya `slots`. Objek hasil join tidak punya, jadi material tidak ikut.
- Warna diambil dari `targets[0].pbrMaterial.color` saja (satu material), padahal objek yang di-assign menyimpan warna di slot. Sumber pasti warna hitam belum dipastikan di browser.
- Objek mirror juga tetap memakai urutan titik asli (lihat temuan `2026-12-05-ctrl-j-mesh-hitam.md`).

## Bukti
- `assignSlot` (`02.js`) menulis `poly.faceMat[fi]` dan memakai `obj.slots[obj.activeSlot]`.
- `getPoly` (`03.js`) membangun ulang poly dari geometri jika `polyGeoId` tidak cocok, sehingga `faceMat` hilang bila tidak disimpan kembali.
- `createMeshObject` (`05.js`) membuat `pbrMaterial` dari `customColor` untuk objek baru.

## Sudah dicoba
- Patch sebelumnya (`patches_48.json`) hanya membalik urutan segitiga untuk mirror dan membatasi join ke objek terpilih. Tidak menangani material.

## Langkah berikutnya
Ganti isi `joinVisibleMeshes` agar menggabungkan poly tiap objek (dengan transform dunia dan pembalikan untuk mirror), memetakan `faceMat` ke slot gabungan, memindahkan slot asli, lalu memasang `obj.poly` dan `polyGeoId` pada objek hasil join. Cek di HP: material per face tetap dan ikut tersimpan di JSON.

# Unwrap Core di app tidak sama dengan Node/Blender: triangulasi impor digabung (Issue #34)

- **Tanggal:** 2026-12-05
- **Status:** sedang diperbaiki (pilihan B: impor tidak menggabungkan segitiga, regresi Issue #34 diterima; Core default dan buang muka duplikat sudah di-push)

## Gejala
Tes browser Unwrap (Core) pada Object_7 dari `rok_smk_v16.glb`, dengan 197 seam dari acuan Blender: 12 dari 21 chart cocok, dan 100 muka acuan tidak punya pasangan. Di Node (`uvcore/harness.js`) dengan seam yang sama: 19 dari 21 chart cocok, 874 dari 874 muka.

## Penyebab
`split/blocks/app_main/03.js`, `getPoly`: `buildPlainPolyFromGeometry(g)` memakai `joinCoplanar = true`, sehingga segitiga coplanar yang bersebelahan digabung jadi satu face (sengaja, untuk Issue #34). Object_7 jadi 801 face, lalu `polyToIndexedGeometry` dan `uvCoreUnwrap` men-triangulasi ulang dengan fan. Diagonal quad hasil fan berbeda dengan segitiga asli GLB yang dipakai Blender. Mesh yang di-unwrap juga tidak membuang 6 muka duplikat seperti acuan.

## Bukti
- Seam 197 di app cocok dengan acuan (197 tepi, konvensi koordinat glTF langsung).
- Urutan vertex, urutan muka, dan urutan sudut app sama persis dengan input Node (874 muka unik).
- UV Core di app sama dengan UV Node (selisih maksimum 4,8e-12 pada 2640 sudut).
- `cmp_rok.py` (metrik HANDOFF): 19 dari 21 chart cocok, 874 dari 874 muka. Dua chart yang gagal adalah dua chart 83 muka yang sudah diketahui.
- `compare_uv.py` (metrik workflow CI) memberi 14 dari 21 chart untuk hasil yang sama. Perbedaan dua metrik ini belum dijelaskan.

## Sudah dicoba
- Memakai 214 tepi dari `seams_hasilunwarp1.json` langsung: 214 tepi cocok, bukan 197.
- Memilih objek lewat outliner: harus Object Mode lalu klik sungguhan (`element.click()` tidak mengubah pilihan).
- Impor dengan segitiga asli (pilihan B): muka tanpa pasangan turun dari 100 menjadi 83, tetapi chart cocok di `compare_uv.py` naik hanya dari 12 ke 14.

## Langkah berikutnya
Jelaskan kenapa `compare_uv.py` dan `cmp_rok.py` memberi angka berbeda, lalu pastikan metrik mana yang dipakai CI. Dua chart 83 muka masih perlu pin pertama yang benar (lihat HANDOFF bagian 4b).

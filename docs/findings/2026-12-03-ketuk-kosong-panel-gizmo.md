# Ketuk area kosong tidak menutup panel dan tidak menghilangkan gizmo

- **Tanggal:** 2026-12-03
- **Status:** sedang diperbaiki (Issue #14)

## Gejala
1. Panel operasi (Adjust Last Operation, misalnya Bridge Edge Loops) tetap terbuka saat area kosong viewport diketuk.
2. Di Object Mode, gizmo transform tetap terlihat setelah area kosong diketuk, padahal objek sudah tidak terpilih.

## Penyebab
1. `split/blocks/app_main/09.js`, handler `pointerup` viewport di Object Mode: cabang `if (hits.length)` tidak punya `else`. Ketuk kosong tidak memanggil `selectObject(null)`, jadi seleksi dan gizmo tetap tersisa.
2. `split/blocks/app_main/03.js`, `polyPick`: saat tidak ada hit, hanya `clearEditSelection()` yang dipanggil. Panel operasi tidak ditutup, padahal `OpLastPanel` tidak punya tombol Close dan hanya menutup diri saat `isValid()` gagal.

## Bukti
Belum diuji di browser. Dibaca dari kode di `blend-multiversion-reader`. Langkah reproduksi: 1) Object Mode, pilih objek, ketuk area kosong: gizmo tetap ada. 2) Edit Mode, jalankan Bridge, ketuk area kosong: panel tetap ada. Tes browser butuh izin pengguna.

## Sudah dicoba
Belum ada.

## Langkah berikutnya
Tambah `else` di `09.js` yang memanggil `selectObject(null)` dan `OpLastPanel.close()`, serta panggil `OpLastPanel.close()` di cabang kosong `polyPick` di `03.js`. Diterapkan lewat `split/patches.json`. Setelah pengguna cek di HP, ubah status di file ini menjadi sudah diperbaiki beserta sha commit.

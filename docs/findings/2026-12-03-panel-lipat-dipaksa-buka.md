# Panel operasi terbuka lagi setelah dilipat pengguna

- **Tanggal:** 2026-12-03
- **Status:** sedang diperbaiki (Issue #21)

## Gejala
Pengguna melipat panel operasi (▶ Move) lewat judulnya. Setiap kali gizmo Move, Rotate, atau Scale dipakai lagi, panel terbuka penuh. Pengguna ingin status lipat yang sudah dipilih tetap dipakai.

## Penyebab
`split/blocks/app_custom/00_oplast.js`, fungsi `open()`: setiap kali operasi dijalankan, `collapsed = false` dan `prefs().collapsed = false` dipaksa, sehingga status lipat dari pengguna selalu ditimpa. Ini dibuat untuk memperbaiki Issue #12 (panel terlipat sehingga field tidak terlihat). Perbaikan itu terlalu jauh: status lipat yang disengaja ikut hilang.

## Bukti
Screenshot pengguna: panel ▶ (terlipat) pada 14:56, lalu gizmo dipakai dan panel terbuka lagi dengan Move X -4,277 dan Move X -2,819 pada 14:56 dan 14:57. Dibaca dari kode. Tes browser butuh izin pengguna.

## Sudah dicoba
Belum ada.

## Langkah berikutnya
Hapus pemaksaan `collapsed = false` di `open()`, supaya status lipat mengikuti pilihan pengguna dan tersimpan di prefs. Kalau panel terlipat tanpa sengaja, pengguna cukup mengetuk judulnya untuk membuka lagi. Setelah pengguna cek di HP, ubah status file ini beserta sha commit.

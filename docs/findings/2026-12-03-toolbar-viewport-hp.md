# Toolbar kiri viewport 3D tidak bisa di-scroll dan kecil di HP

- **Tanggal:** 2026-12-03
- **Status:** sedang diperbaiki (Issue #21)

## Gejala
Di HP, toolbar kiri viewport 3D (`#left-toolshelf`) terpotong di bagian bawah. Tombol yang berada di bawah layar tidak bisa dijangkau dan tidak bisa di-scroll. Ukuran tombolnya juga kecil untuk disentuh (28 px).

## Penyebab
`split/blocks/app_css_main/01.css`, aturan `#left-toolshelf`: kolom vertikal tanpa batas tinggi dan tanpa `overflow`, jadi tinggi kolom mengikuti jumlah tombol. Aturan `.tool-btn` memakai 28 px untuk semua perangkat, termasuk layar sentuh.

## Bukti
Belum diuji di browser maupun HP. Dibaca dari CSS dan HTML (`split/template.html`, baris 176 ke bawah). Langkah reproduksi: buka HTML di HP dengan layar pendek, lalu coba jangkau tombol paling bawah pada toolbar kiri viewport. Tes browser butuh izin pengguna.

## Sudah dicoba
Belum ada.

## Langkah berikutnya
Batasi tinggi `#left-toolshelf` dengan `max-height` dan aktifkan `overflow-y: auto` agar bisa di-scroll. Untuk layar sentuh (`pointer: coarse`), perbesar `.tool-btn` menjadi 36 px. Diterapkan lewat `split/patches.json`. Setelah pengguna cek di HP, ubah status di file ini menjadi sudah diperbaiki beserta sha commit.

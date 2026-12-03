# Panel Adjust Last Operation Bridge tampil tanpa field

- **Tanggal:** 2026-12-03
- **Status:** sedang diperbaiki (Issue #12)

## Gejala
Setelah Bridge Edge Loops berhasil, panel "Bridge Edge Loops" muncul, tapi hanya judulnya. Field Merge, Merge Factor, Twist, Number of Cuts, Interpolation, dan Reverse tidak terlihat. Di judul ada tanda ▶ (terlipat).

## Penyebab
`split/blocks/app_custom/00_oplast.js`: mengetuk judul panel (pointerdown lalu pointerup tanpa geser) melipat atau membuka isinya. Status lipat disimpan di localStorage (`studio.oplast.v1`, kunci `collapsed`) dan dibaca lagi saat panel dibuat. Setelah judul pernah tersentuh, panel operator berikutnya tetap terlipat, sehingga field tidak terlihat. Field sendiri sudah didefinisikan di `split/blocks/app_custom/03_bridge_panel.js`.

## Bukti
Belum diuji di browser. Langkah reproduksi: 1) Edit Mode, pilih dua loop edge, jalankan Bridge. 2) Ketuk judul panel sekali. 3) Ketuk Bridge lagi atau muat ulang halaman. Panel tampil dengan ▶ dan tanpa field. Tes browser butuh izin pengguna.

## Sudah dicoba
Belum ada.

## Langkah berikutnya
Di `open()` pada `00_oplast.js`, buka isi panel setiap kali panel operator dibuka, lalu simpan status itu. Pengguna tetap bisa melipat dengan mengetuk judul selama panel terbuka. Setelah pengguna cek di HP, ubah status di file ini menjadi sudah diperbaiki beserta sha commit.

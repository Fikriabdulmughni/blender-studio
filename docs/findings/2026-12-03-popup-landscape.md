# Popup viewport terpotong di bawah saat layar horizontal (HP)

- **Tanggal:** 2026-12-03
- **Status:** sedang diperbaiki (Issue #21)

## Gejala
Di HP dengan layar horizontal, popup dari toolbar kiri viewport 3D (menu Pivot seperti Median Point, dan menu Select seperti All, None, Invert, dst.) tampil terlalu ke bawah. Bagian bawahnya terpotong dan tidak bisa dijangkau. Di layar vertikal popup yang sama tampil dengan benar.

## Penyebab
1. `split/blocks/app_main/11.js`, menu Pivot: posisi `top` diisi `Math.max(8, r.top)` tanpa batas tinggi layar, dan tinggi menu belum diukur. Menu Pivot juga tidak punya `max-height`.
2. `split/blocks/app_main/04.js`, `showPopupMenu` / `renderPopupItems`: batas bawah dihitung dari `innerHeight - 60 - jumlah_item * 34`, bukan tinggi popup yang sebenarnya. Di layar pendek, perkiraan ini tidak cocok dengan tinggi popup. Popup juga diberi `display: block` setelah isinya dirender, sehingga tinggi belum bisa diukur saat posisi dihitung.

## Bukti
Belum diuji di browser maupun HP. Dibaca dari kode. Screenshot dari pengguna: layar horizontal (dua gambar pertama) menunjukkan popup All/None dan Median Point terpotong di bawah. Langkah reproduksi: putar HP ke horizontal, buka HTML, ketuk ikon Pivot atau Select di toolbar kiri viewport. Tes browser butuh izin pengguna.

## Sudah dicoba
Belum ada.

## Langkah berikutnya
Ukur tinggi popup setelah ditampilkan, lalu batasi `top` agar tidak melewati bagian bawah layar. Tambahkan `max-height` dan `overflow-y: auto` pada `.pivot-menu`. Diterapkan lewat `split/patches.json` dan CSS di `split/blocks/app_css_extra/01.css`. Setelah pengguna cek di HP, ubah status file ini beserta sha commit.

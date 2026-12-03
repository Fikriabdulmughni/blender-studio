# Popup viewport terpotong di bawah saat layar horizontal (HP)

- **Tanggal:** 2026-12-03
- **Status:** sedang diperbaiki (Issue #21)

## Gejala
Di HP dengan layar horizontal, popup dari toolbar kiri viewport 3D terpotong di bagian bawah dan tidak bisa dijangkau. Ada dua menu yang terkena: menu Pivot (Median Point, 3D Cursor, dst.) dan menu Select (All, None, Invert, Random 50%, dst.). Di layar vertikal keduanya tampil dengan benar.

## Penyebab
1. `split/blocks/app_main/11.js`, menu Pivot: `top` diisi `Math.max(8, r.top)` tanpa batas tinggi layar, dan tinggi menu belum diukur.
2. `split/blocks/app_main/14.js`, menu Select (`#select-menu`, class `pivot-menu`): sama seperti menu Pivot, `top` diisi `Math.max(8, r.top)` tanpa batas tinggi layar.
3. `split/blocks/app_main/04.js`, `showPopupMenu` / `renderPopupItems`: batas bawah dihitung dari `innerHeight - 60 - jumlah_item * 34`, bukan tinggi popup yang sebenarnya. Popup juga dirender sebelum `display: block`, sehingga tinggi belum bisa diukur.

## Bukti
Belum diuji di browser maupun HP. Dibaca dari kode. Screenshot dari pengguna (layar horizontal, dua gambar terbaru): menu All/None di bagian bawah terpotong, sedangkan di layar vertikal tampil penuh. Langkah reproduksi: putar HP ke horizontal, buka HTML, ketuk ikon Select di toolbar kiri viewport. Tes browser butuh izin pengguna.

## Sudah dicoba
- Perbaikan 1 dan 3 (menu Pivot dan `showPopupMenu`) sudah di-push di commit `d1de346`. Build 14:27 WIB sudah berjalan, tetapi pengguna masih melihat menu Select terpotong. Penyebab 2 belum tertangani pada saat itu.

## Langkah berikutnya
Ukur tinggi menu Select setelah bagian edit/objek ditampilkan, lalu batasi `top` dengan cara yang sama seperti menu Pivot. Ubah `.pivot-menu` sudah memberi `max-height` dan `overflow-y: auto`, yang juga berlaku untuk `#select-menu`. Setelah pengguna cek di HP, ubah status file ini beserta sha commit.

# Panel operasi hilang saat ketuk area kosong dan tidak bisa dibuka lagi

- **Tanggal:** 2026-12-03
- **Status:** sedang diperbaiki (dikerjakan di robot/21 bersama Issue #21)

## Gejala
Setelah mengubah nilai dengan gizmo Move, Rotate, atau Scale, panel operasi (Adjust Last Operation) muncul. Kalau area kosong viewport diketuk, panel hilang. Setelah itu tidak ada cara untuk membukanya lagi dengan nilai yang tadi.

## Penyebab
1. `split/blocks/app_custom/00_oplast.js`, `close()`: hanya menyembunyikan panel dan mengosongkan `cur`. Tidak ada referensi ke operasi terakhir yang tersisa.
2. `split/blocks/app_main/14.js`, handler F9: hanya membuka atau menutup panel Select. Tidak ada jalur untuk membuka lagi panel operasi transform atau Bridge.
3. Perubahan Issue #14 membuat ketuk area kosong memanggil `OpLastPanel.close()`, sehingga panel hilang di situ.

Nilai sebenarnya masih tersimpan di `window.studio.state` (`moveOpts`, `rotateOpts`, `scaleOpts`, `bridgeOpts`). Yang hilang hanya cara untuk membukanya lagi.

## Bukti
Dibaca dari kode. Langkah reproduksi: ubah nilai dengan gizmo Move, ketuk area kosong, lalu tekan F9. Panel tidak terbuka. Tes browser butuh izin pengguna.

## Sudah dicoba
Belum ada.

## Langkah berikutnya
Simpan operasi terakhir di `00_oplast.js` walaupun panel ditutup, dan tambahkan `reopenLast()` yang hanya membuka lagi kalau `isValid()` masih benar. F9 di `14.js` membuka lagi operasi terakhir, dan menutupnya kalau sudah terbuka. Perilaku F9 untuk panel Select tidak berubah. Setelah pengguna cek di HP, ubah status file ini beserta sha commit.

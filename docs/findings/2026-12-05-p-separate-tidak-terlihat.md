# Tombol P (Separate) tidak terlihat di bar keyboard

- **Tanggal:** 2026-12-05
- **Status:** sudah diperbaiki (commit 1269b4b, menunggu cek di HP)

## Gejala
Di bar keyboard HP tidak ada tombol P. Tombol hanya muncul bila filter Semua dipilih, tidak ada di filter grupnya, dan tidak bisa dinyalakan lewat menu Atur.

## Penyebab
`split/blocks/app_custom/05_separate_key.js` mendaftarkan tombol P dengan `group: 'Edit'`. Grup `Edit` tidak ada di daftar `GROUPS` pada `split/blocks/app_keys/01.js`, sehingga tidak ada chip filter untuk grup itu dan menu Atur (`renderConfig`) hanya menelusuri grup dari `GROUPS`, jadi P tidak pernah ditampilkan di sana.

## Bukti
- `app_keys/01.js`: `const GROUPS = ['Huruf', 'Kombinasi', 'Angka', 'F-Key', 'Lainnya'];`
- `05_separate_key.js` sebelumnya: `group: 'Edit'`.
- Di Object Mode, tombol `p` di `app_main/13.js` membuka menu Separate hanya di Edit Mode, jadi P tetap aman dipasang di grup Lainnya.

## Sudah dicoba
- Mengandalkan catatan di `STATUS.md` bahwa tombol P sudah lulus tes dan dikonfirmasi pengguna. Catatan itu tidak sesuai dengan kode yang ada.

## Langkah berikutnya
Pengguna cek di HP: tombol P muncul di filter Lainnya dan di menu Atur, lalu di Edit Mode menekan P membuka menu Separate.

# Seleksi ganda di viewport tidak jalan di HP (tidak ada tombol Shift fisik)

- **Tanggal:** 2026-12-05
- **Status:** sedang diperbaiki (commit 7fb3695, menunggu cek di HP)

## Gejala
Di HP, Shift+klik objek di viewport (Object Mode) tidak menambah ke seleksi. Setiap ketukan hanya mengganti seleksi.

## Penyebab
Handler tap viewport di `split/blocks/app_main/09.js` membaca `e.shiftKey` dari event pointer. Di HP tidak ada tombol Shift fisik. Tombol Shift di bar keyboard (`split/blocks/app_keys/01.js`, `StudioKeys`) hanya mengirim event keyboard sintetis dan menyimpan status modifier di `modState`, yang tidak pernah dibaca oleh event pointer.

## Bukti
- `09.js`: `if (found) selectObject(found.id);` tanpa memeriksa modifier dari bar.
- `app_keys/01.js`: `modState` ada di dalam IIFE dan tidak diekspos ke `window.StudioKeys`.

## Sudah dicoba
- Membalik urutan atau memakai `window.__pickMods` (`03.js`) tidak membantu, karena hanya diisi dari `e.shiftKey` yang juga kosong di HP.

## Langkah berikutnya
Ekspos `consumeMod(m)` di `StudioKeys` (mengembalikan status Shift, dan mematikan Shift sekali-pakai setelah satu ketukan), lalu pakai di handler tap viewport. Patch ada di `split/patches_48_shift.json`. Cek di HP: tekan Shift di bar, ketuk objek kedua; keduanya harus terpilih.

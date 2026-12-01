# PREFERENSI: rencana pengaturan aplikasi

Dibuat: Selasa, 01 Desember 2026. Status: **rencana, belum dikerjakan.** Dibaca dulu sebelum menambah pengaturan apa pun.

## Cara kerja yang direncanakan
- Tombol **Preferences...** di menu header sudah ada. Ia membuka `prefs-modal` (`template.html`, logika di `app_main/12.js`).
- Pengaturan baru ditambahkan sebagai bagian baru di modal yang sama, tidak membuat jendela lain.
- Penyimpanan: `localStorage` dengan kunci `studio.prefs.v1`, satu objek JSON.
- Pengaturan tahan jari dan pie menu sekarang hanya ada di memori (`app_main/09.js`, objek `prefs`, sekitar baris 173). Rencananya ikut disimpan ke `studio.prefs.v1`.
- Setiap pengaturan punya nilai default. Kalau kunci tidak ada atau rusak, pakai default. Jangan sampai error.

## Daftar pengaturan

### Tampilan UV
| Pengaturan | Pilihan | Default | Keterangan |
|---|---|---|---|
| `uv.toolbarIcon` | kecil / sedang / besar (28 / 36 / 44 px) | sedang (36) | Ukuran tombol toolbar kiri UV |
| `uv.toolbarTop` | angka (px) | 40 | Posisi atas toolbar. Sekarang disimpan terpisah di `studio.uvtoolbar.top`, nanti dipindah ke sini |
| `uv.minWidth` | 160 sampai 300 (px) | 160 | Lebar minimum kolom UV saat digeser (saat ini nilai tetap di `patches.json`) |
| `uv.showSoon` | on / off | on | Tampilkan tombol UV yang belum tersedia |

### Menu konteks (sudah ada, belum disimpan)
- `ctxHoldEnabled`: on / off
- `ctxHoldMs`: 300 sampai 3000 (ms), default 500
- `pieSel`: daftar item pie menu, maksimal 8

### Kandidat berikutnya (belum diputuskan)
- Ukuran font panel UV
- Warna sorotan untuk mode Sisi dan Pulau
- Geser dua jari di mode Sisi dan Pulau (saat ini belum aktif, lihat `STATUS.md`)

## Aturan saat menambah pengaturan
1. Tambahkan nilai default di satu tempat, yaitu objek `PREFS_DEFAULT`.
2. Setiap nilai dibaca dengan fallback ke default.
3. Catat pengaturan baru di tabel ini dan di `STATUS.md`.
4. Jangan mengedit HTML besar langsung. Pakai `split/patches.json` untuk perubahan kecil, atau file baru di `split/blocks/app_custom/`.

## Status
- Sudah ada: modal Preferences, pengaturan tahan jari dan pie menu (hanya di memori).
- Belum ada: penyimpanan `studio.prefs.v1`, dan semua pengaturan UV di atas.

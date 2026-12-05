# Kanvas UV tertutup viewport 3D (UV-7)

- **Tanggal:** 2026-12-05
- **Status:** sudah diperbaiki (commit 7f3e954)

## Gejala
Di ruang kerja UV Editing (412×800), bagian bawah kanvas UV tertutup viewport 3D. Klik di bagian bawah kanvas tidak sampai ke kanvas UV. Titik mask di bagian bawah hilang.

## Penyebab
Area panel UV (`area-body`) hanya 294 px tinggi. Menu UV (26 px) ditambah kanvas `uv-preview-canvas` (392 px) butuh sekitar 418 px. Kanvas tidak mengecil, jadi meluap ke bawah dan tertutup `viewport-canvas` (mulai y=386). Rasio layout di `app_main/14.js` (UV 0.42, viewport 0.69) ikut membuat area UV terlalu pendek untuk kontennya.

## Bukti
Pengukuran Chromium: kanvas UV bawahnya di y=504, viewport mulai y=386. `elementFromPoint` di bagian bawah kanvas mengembalikan `viewport-canvas` dan `view-gizmo`. Setelah perbaikan: kanvas 260×260, bawah di y=372, dan klik empat sudut kanvas tercatat.

## Sudah dicoba
- Hanya menyembunyikan toolbar UV: tidak menyelesaikan overlap, karena kanvas sendiri yang terlalu tinggi.

## Langkah berikutnya
Sudah selesai lewat `split/blocks/app_custom/36_uv_fit.js`, yang membuat kanvas persegi sesuai area. Yang masih terbuka: elemen SELECT di tepi bawah kanvas UV (tengah bawah) belum ditelusuri.

# UV hair_blonde (tanpa seam) berbeda dengan Blender 3.4.1

- **Tanggal:** 2026-12-05
- **Status:** belum diperbaiki

## Gejala
Unwrap CONFORMAL pada `hair_blonde` dari `REFERENSI/rok_smk_v16.glb` (tanpa seam) tidak sama dengan acuan Blender 3.4.1 (`REFERENSI/oracle/blender_uv_hair.json`). Setelah fit kemiripan (skala dan rotasi, satu chart) RMS masih besar.

## Penyebab (sebagian terkonfirmasi)
1. **Muka degenerate ikut masuk aplikasi.** Di build chore ini ada 48 muka dengan luas 3D nol. UV-nya semua (0,0), dan Blender membuangnya lewat remove doubles. Di build robot/37 jumlahnya sama (24 luas UV nol plus 26 terbalik).
2. **Pilihan pin LSCM untuk mesh tanpa seam belum sama dengan Blender.** Port `tests/uv_blender_compare/uvcore/core.js` (robot/37) menghasilkan topologi yang sama dengan acuan (1191 vertex, 2232 muka, semua muka cocok) tetapi RMS tetap 0,092 setelah fit. Jadi selisihnya ada di pemilihan pin, bukan di topologi. Jalur pin di sumber Blender 3.4.1 `source/blender/geometry/intern/uv_parametrizer.cc`: `p_chart_symmetry_pins` (sekitar baris 2883) bila ada outer boundary, lalu fallback `p_chart_extrema_verts` (sekitar baris 2990). `p_chart_pin_positions` (sekitar baris 2832) mengatur posisi UV pin.

## Bukti
- Chore build (`blend-multiversion-reader` + acuan hair): 2280 muka, 14 terbalik, 48 luas nol, RMS 0,19 setelah fit.
- robot/37 build: 2280 muka, 26 terbalik, 24 luas nol, RMS 0,092.
- Port Node dengan sumbu Z-up `(x, -z, y)` (sumbu Blender, bukan Y-up glTF): 2232 muka cocok, RMS 0,0917. Tanpa konversi sumbu tidak ada muka yang cocok.
- Skrip uji: `scratchpad` sesi (cmp_hair3.py dan cmp_port.py), belum di-commit.

## Sudah dicoba
- Membandingkan langsung build chore dan robot/37 pada hair_blonde: keduanya belum cocok.
- Port core.js dengan tanpa seam: RMS 0,092 (tidak berubah dengan konversi sumbu, hanya cocok setelah konversi).

## Langkah berikutnya
Tentukan jalur pin yang dipakai Blender untuk mesh tanpa seam ini (apakah ada outer boundary, dan `p_chart_symmetry_pins` gagal lalu jatuh ke `p_chart_extrema_verts`). Bandingkan dengan jalur di `core.js`. Setelah itu, buang muka degenerate saat impor sesuai remove doubles Blender.

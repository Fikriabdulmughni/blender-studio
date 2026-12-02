# STATUS TERBARU

Diperbarui: Selasa, 01 Desember 2026, sekitar 21:30 WIB (perkiraan). Commit terbaru: lihat `git log`.
Riwayat lengkap: `RIWAYAT_OTOMATIS.md`. Info build: `build-info.txt`. Acuan UV: `UV_EDITOR.md`. Rencana preferensi: `PREFERENSI.md`.

## Build dan otomatisasi
- **Daftar semua isu:** `ISU.md` (sumber tunggal, dengan ID dan langkah berikutnya).
- **Hash commit di GLB (baru, 02 Des 2026):** `asset.generator` memuat hash commit sumber build, misalnya "Blender Web Studio f31a76a". Diisi saat build lewat `build.py` (placeholder `@@BUILD_COMMIT@@`). Daftar file uji dan versi yang sudah dicek ada di `REFERENSI.md`.
- **Build HTML otomatis: berfungsi.** Workflow membangun HTML, cek sintaks, cek fitur FBX, menjalankan tes Node, lalu mengkomitnya bersama `build-info.txt` dan `RIWAYAT_OTOMATIS.md`. Jika salah satu gagal, tidak ada yang dikomit.
- **Penggantian teks untuk file besar (`split/patches.json`): berfungsi.** Dipakai untuk layout UV, ekspos `uvEd` dan `uvHelp`, dan lebar minimum saat geser.
- **Tidak ada patch FBX sementara.** Perbaikan rig FBX permanen di `08.js`.

## Fitur yang sudah jadi
- **Rig FBX (permanen di `08.js`):** tulang tanpa bobot ikut ekspor, dedupe tulang saat impor. Tes ulang dengan `rok_smk_v16.glb` lulus: 64 objek, 48 armature, skin tiga mesh tetap tersambung.
- **Bridge Edge Loops:** lewat Ctrl+E (menu Edge). Tombol Bridge di HP muncul saat minimal dua loop edge terpilih. Merge dan Merge Factor lulus 13 tes Node dan tes browser. Dikonfirmasi pengguna di HP.
- **Tombol P (Separate) di bar keyboard:** lulus tes browser. Dikonfirmasi pengguna di HP.
- **Header Outliner:** bisa digeser. Tombol +Parent, Unparent, dan CTRL disembunyikan lewat CSS. Dikonfirmasi pengguna di HP.
- **Panel opsi modular (`app_custom/00_oplast.js`):** untuk Move, Rotate, Scale, Select, dan Bridge.
- **Adjust Last Operation Select (`14.js`):** Random memakai Ratio 0 sampai 1 (default 0.5). F9 membuka atau menutup panel. Dikonfirmasi pengguna selesai (01 Des 2026). Notifikasi "Belum ada operasi" belum dicek di HP.
- **Bar keyboard, tombol H dan Alt+H, Safe Areas dan Show Sensor:** tes browser lulus. Belum semuanya dicek di HP.
- **Area resize (`app_custom/11_area_resize.js`):** dikonfirmasi nyaman di HP.
- **Panel area (`AreaPanels`):** tes logika lulus.

## UV Editing
**Tahap 1 (tampilan), sudah dikerjakan:**
- **Layout UV (patch `patches.json`):** UV sekitar 42%, 3D sekitar 40%. **Menunggu pengecekan di HP.**
- **Toolbar kiri UV (`app_custom/14_uv_toolbar.js`):** 8 tombol, sekarang berupa ikon (36 px), bukan teks. Putar dan Skala terhubung ke fungsi yang ada. Lainnya "belum tersedia". **Ikon baru ditulis sesi ini, belum dites di browser maupun HP.** Pegangan titik enam di atas toolbar bisa ditarik atas-bawah, posisi disimpan di `studio.uvtoolbar.top`. **Belum dites di HP.**
- **Lebar minimum saat geser (patch `patches.json`, `app_main/14.js`):** tiap sisi split tidak bisa digeser lebih kecil dari 160 px (kolom UV tidak lagi menyempit sampai ~150 px). **Belum dites di HP.**
- **Header UV satu baris (`app_custom/17_uv_header.js`):** menu View, Select, Image, UV sejajar satu baris (lulus tes browser 412x800). Belum dites di HP.
- **Maksimalkan area UV (`app_custom/17_uv_header.js`):** tombol di kanan header membuat area UV memenuhi layar (lulus tes browser 412x800: kanvas naik dari 392 ke 650 px tinggi, Esc mengembalikan). Belum dites di HP.

**Tahap 2a (tampilan), sudah dikerjakan:**
- **Baris mode seleksi UV (`app_custom/15_uv_modebar.js`, commit `4b387d8`):** Titik, Sisi, Muka, Pulau. Titik dan Muka terhubung. Sisi dan Pulau sekarang memanggil `window.uvSetMode` (lihat tahap 2b). Tes browser lulus sebelum perubahan ini. **Menunggu pengecekan di HP.**

**Tahap 2b (fungsi, sedang berjalan):**
- **Patch ekspos `uvEd` (commit `0ced457`):** `uvEd` (mode dan seleksi UV) sekarang bisa dibaca dari `window.uvEd`. Perilaku tidak berubah. Build lolos sintaks.
- **Mode Sisi dan Pulau (`app_custom/16_uv_edge_island.js`, ditulis sesi ini, belum dites di browser maupun HP):** tap untuk memilih. Sisi memilih dua sudut dari garis UV terdekat. Pulau memilih semua muka yang tersambung lewat tepi UV. Helper diekspos lewat `window.uvHelp` (patch `patches.json`). Tombol di `15_uv_modebar.js` sudah memanggilnya.
- **Dua jari di mode Sisi dan Pulau (`app_custom/16_uv_edge_island.js`):** dua jari geser tanpa memilih (lulus tes browser). Satu jari tap di Pulau memilih 24 sel (lulus). Tap di Sisi belum dites. Belum dites di HP.
- **Belum dikerjakan:** tap di mode Sisi belum dites, cubit dua jari belum dites, dan penyorotan garis sisi yang terpilih. 

**Tahap 2c dan 2d (belum dikerjakan):**
- **2c:** Pin (`app_custom/18_uv_pin.js`, menu UV > Pin / Unpin): sudut terpilih di-pin dan digambar titik merah. Lulus tes browser (pin, unpin, dan jumlah sudut tercatat). Pin hanya di memori halaman, belum tersimpan ke file. Belum dites di HP.
  - Catatan: kanvas UV dan bar alat kiri saling tumpang tindih di HP, jadi sudut di kiri bisa tertutup bar alat.
  - Stitch dan Average Islands Scale belum dikerjakan.
- **2d, Pack Islands (`app_custom/19_uv_pack.js`, menu UV > Pack Islands):** mengikuti dokumen Blender 4.2: Scale aktif (pulau memenuhi kotak), rotasi 90 derajat per pulau, bentuk Bounding Box. Margin 0.01 buatan sendiri. Belum ada Exact/Convex, Lock Pinned, Merge Overlapping, dan Pack To. Lulus tes browser (persegi dan persegi panjang: tidak tumpang tindih, di dalam kotak). Belum dites di HP. 
- **2d, Unwrap Conformal/LSCM (`app_custom/20_uv_unwrap.js`, menu UV > Unwrap):** dibuat sekarang, belum dites di HP.
  - Rumus dan urutan langkah mengikuti Blender `uv_parametrizer.cc` (sudut dari 3D, baris sinus, pin dari extrema, rotasi minimum area). Kode ditulis ulang.
  - Pin simetri (`simetriPin`, port `p_chart_symmetry_pins`) sudah ada, dengan cadangan pin ekstrema. Pada `Object_7` semua loop batas chart berupa seam, jadi pin simetri gagal di kode Blender juga dan jatuh ke ekstrema (sama).
  - Isi lubang (`tutupLubang`, port `p_chart_fill_boundaries`, Fill Holes default Blender = aktif) sudah ada. Terverifikasi di Node: 5 chart berlubang (χ = 0) menjadi disk (χ = 1). Flip turun dari 120 ke 118, jadi belum cukup.
  - Temuan partisi: hitungan "25 pulau" sebelumnya keliru. Itu dari pencocokan koordinat UV (bisa menggabung potongan 3D yang tidak tersambung). Dengan seam dari perbedaan UV per tepi 3D, Blender punya 35 chart, dan kita juga 35 chart. Partisi cocok.
  - Perbedaan: rotasi dicoba di 180 sudut, tanpa Fill Holes, tanpa ABF dan Minimum Stretch. Unwrap tidak mengemas pulau (sama seperti Blender).
  - Tes solver: grid datar 10x10 menghasilkan 0 muka terbalik dan UV tepat.
  - Tes `rok_smk_v16.glb` (objek `hair_blonde`, 1.239 vertex, 2.010 muka, tanpa seam): tidak ada NaN, sekitar 0,3 detik. Ada 48 muka dengan luas 3D nol dan normal tidak searah, jadi jumlah muka 'terbalik' (32 tanpa seam, 12 dengan seam otomatis) belum bisa dibaca sebagai bug.
  - Pembanding Blender: `Hasilunwarp1.glb` (hasil dari pengguna). `hair_blonde` punya 2 pulau. Seam diambil dari batas pulau itu (150 tepi 3D), lalu dipakai di unwrap kita: 2 pulau juga. Keseragaman skala per segitiga (p90/p10, makin kecil makin seragam): Blender 3,38; kita 1,74. Metode dan pengaturan Blender untuk file itu belum diketahui (mungkin ABF, Minimum Stretch, atau ada Pack).
  - Skrip pembanding: `tests/uv_blender_compare/`.
  - Lisensi proyek: **GPL-2.0-or-later** (file `LICENSE`, dipilih pengguna). Modul ini memakai rumus dari kode Blender, jadi lisensi itu sesuai.
  - Tes: `node tests/uv_lscm_grid_test.js 10` (solver) dan `tests/uv_unwrap_browser_check.js` (browser, butuh persetujuan).
  - Hasil terbaru (`Object_7`, seam dari perbedaan UV Blender): 35 chart, sama dengan Blender. Flip per chart: kita 118, Blender 0. Semua flip ada di 5 chart berlubang (134, 55, 55, 40, 40 muka). Metrik lama `unwrap_vs_obj2.js` menghitung per pulau UV output dan melebih-lebihkan flip. Pakai `tests/uv_blender_compare/chart_flips.js`.
  - Perbandingan posisi UV per chart (similaritas, cermin diperbolehkan): 10 dari 23 chart residu ≤ 0,04. Artinya matriks, pin, dan sudut sudah sama dengan Blender. Chart lain residunya besar, dan belum diselidiki.
  - Uji lanjutan (chart 134 muka, berlubang): triangulasi lubang (kipas dari setiap vertex) tidak mengubah hasil (48–50 flip). Dari 2.628 pasangan pin (semua vertex chart), tidak ada yang menghasilkan 0 flip (minimum 2). Tidak ada pasangan pin yang mereproduksi UV Blender (residu terbaik 0,73). Kesimpulan: LSCM dua pin tidak bisa menghasilkan hasil itu, jadi `Hasilunwarp1.glb` kemungkinan dibuat dengan metode lain (Angle Based atau Minimum Stretch, belum dikonfirmasi).
  - KOREKSI PENTING: `Hasilunwarp1.glb` BUKAN hasil Blender. Metadata GLB-nya: `generator: "Blender Web Studio"`, jadi dibuat oleh unwrap di aplikasi kita sendiri (versi lama). Semua perbandingan "vs Blender" di atas sebenarnya membandingkan dengan output aplikasi kita sendiri. Yang asli dari Blender hanya kode sumbernya (`/home/claude/blender/blender`).
  - Fakta menarik: `Hasilunwarp1.glb` bebas flip (0 flip pada `Object_7` dengan metrik per chart), sedangkan unwrap versi sekarang punya 118 flip. Jadi file itu dibuat oleh versi yang berbeda dari sekarang.
  - Hasil uji versi historis (02 Des 2026, sudah dijalankan): build `d980889`, `2d7a4f0`, `b84c58b`, `18ecc0f`, dan `ae18ac9` menghasilkan UV yang sama per chart (35 chart). Tidak ada yang identik dengan referensi per sudut. Setelah transformasi kemiripan per chart, 18 dari 35 chart cocok (residu median 0,0009), 17 chart belum cocok. Tidak ada commit unwrap lebih lama di riwayat branch atau `origin/main`, dan `v12`/`v27` HTML dari pengguna tidak punya kode unwrap. Kemungkinan referensi dibuat oleh versi lokal yang belum di-push (catatan `99a5fb9` tidak ada di repo ini). Perlu hash commit lokal dari perangkat pengguna.
  - Langkah berikutnya (sebagian sudah dijalankan; yang tersisa: cari versi pembuat di perangkat pengguna):
    1. Pengguna akan mengirim file yang dibuat oleh unwrap aplikasi kita (referensi).
    2. Build versi historis dari riwayat git: `d980889` (LSCM pertama), `2d7a4f0`, `b84c58b`, `18ecc0f` (perbaikan SHIFT3), lalu bandingkan UV per sudut muka dengan referensi. Versi yang UV-nya identik adalah versi pembuat referensi. Selisih kode versi itu dengan sekarang adalah penyebab flip.
    3. Pakai `tests/uv_blender_compare/chart_flips.js` dan `euler_chart.js` untuk metrik per chart.
    4. Catatan: skrip `dump_any.js` (dump UV dari build yang dipilih lewat env `HTML`) dan `samecheck.js` ada di `/home/claude/scratch_uvtest/` (di luar repo). Jalankan dulu `pgrep -fa "dump_any|chromium"` untuk memastikan tidak ada proses tertinggal dari sesi sebelumnya.
  - Hapus klaim lama bahwa `Hasilunwarp1.glb` adalah acuan Blender (termasuk angka spread dan keseragaman di bagian 2d di atas): angka itu tetap valid sebagai perbandingan dengan versi lama aplikasi kita, bukan dengan Blender.
  - Belum ada: ABF, Minimum Stretch, dan Fill Holes yang identik dengan Blender.
  - Temuan: metode default Unwrap di Blender main saat ini adalah **Conformal (LSCM)**, bukan Angle Based (`DNA_scene_types.h`, `tool_settings_default.unwrapper`).
  - Kode utama: `source/blender/geometry/intern/uv_parametrizer.cc` (sekitar 5.500 baris) dan `source/blender/editors/uvedit/uvedit_unwrap_ops.cc`.
  - Belum diputuskan: menyalin kode (proyek ikut GPL) atau menulis ulang dari paper dengan kode Blender sebagai acuan perilaku.
  - Uji: `rok_smk_v16.glb` (3 mesh, sekitar 5.176 vertex, 3.592 segitiga, sudah punya UV). Pembanding dari Blender belum ada.
- Rincian ada di `UV_EDITOR.md` bagian 4.

## Sedang menunggu (menunggu pengguna)
- **Hash commit lokal yang membuat `Hasilunwarp1.glb`:** belum ada. Tanpa hash itu, versi pembuat tidak bisa dipastikan. Cara cari di perangkat: `git log --all -S "uvUnwrapApi" --oneline`.
- **Cek di HP:** layout UV (42% dan 40%), toolbar kiri berikon dan pegangan titik enam, lebar minimum saat geser, header UV satu baris, tombol maksimalkan, dan baris mode seleksi (Sisi dan Pulau) termasuk dua jari. Buka HTML dari branch `blend-multiversion-reader`, pilih UV Editing, lalu kabari.
- **Ctrl+Z setelah New Scene:** pengguna perlu mencoba dan memberi tahu hasilnya. Jika tidak kembali, impor ulang dari `rok_smk_v16.glb`.
- **Menu jenis area "Panel uji":** belum dikonfirmasi tampil di HP.
- **Pose rest (`99a5fb9`):** commit lokal, belum di GitHub. Perlu di-push dari perangkat yang punya git.

## Belum dikerjakan
- **Header 3D Viewport** belum sama dengan Blender (View, Select, Add, Object).
- **Header lain** (Timeline, Properties, Outliner) belum disamakan.
- **Bridge sesuai Blender:** Blend Path, Blend Surface, Smoothness, Profile, Connect Loops, dan menu Edge. Detail di `BRIDGE_TUGAS.md`.
- **Rencana modelling:** Shrink/Fatten, Show Mist, Spin dan Screw, Dissolve, Decimate.
- **Ekspor data modeling:** belum dipastikan apakah modifier ikut diekspor sebagai hasil terapan.
- **Nama GLB dan FBX:** underscore di awal hilang saat export (belum diterapkan). Titik hilang saat impor (menunggu keputusan pengguna).
- **Material FBX:** tekstur belum didukung.
- **Impor FBX di HP:** dikonfirmasi pengguna beres (01 Des 2026).
- **Tes di HP yang belum dilakukan:** Menu Import, DOF, dan panel Move, Rotate, Scale.

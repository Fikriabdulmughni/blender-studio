# STATUS TERBARU

Diperbarui: Sabtu, 05 Desember 2026. Commit terbaru: lihat `git log`.
Riwayat lengkap: `RIWAYAT_OTOMATIS.md`. Info build: `build-info.txt`. Acuan UV: `docs/uv-editor.md`. Rencana preferensi: `docs/preferences.md`.

## Build dan otomatisasi
- **Daftar semua isu:** `docs/issues.md` (sumber tunggal, dengan ID dan langkah berikutnya).
- **Hash commit di GLB (baru, 02 Des 2026):** `asset.generator` memuat hash commit sumber build, misalnya "Blender Web Studio f31a76a". Diisi saat build lewat `build.py` (placeholder `@@BUILD_COMMIT@@`). Daftar file uji dan versi yang sudah dicek ada di `docs/references.md`.
- **Build HTML otomatis: berfungsi.** Workflow membangun HTML, cek sintaks, cek fitur FBX, menjalankan tes Node, lalu mengkomitnya bersama `build-info.txt` dan `RIWAYAT_OTOMATIS.md`. Jika salah satu gagal, tidak ada yang dikomit.
- **Penggantian teks untuk file besar (`split/patches.json`): berfungsi.** Dipakai untuk layout UV, ekspos `uvEd` dan `uvHelp`, lebar minimum saat geser, dan koreksi split UV.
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
- **Warna Blender 3.4.1 (Issue #32, `robot/32`):** mode Solid memakai studio light, material flat (`MeshPhongMaterial` tanpa specular, sisi kubus rata), outline siluet. Edit Mode: titik `#ff7a00`, muka `#ffa552` alpha 0,18, edge `#ffa000` (pita 2 px, selalu menghadap kamera). Object Mode: objek aktif `#ffaf29`, terpilih `#e96a00`. Outliner: baris aktif `#334d80` dengan nama `#ffaf29`, terpilih `#1d314d` dengan nama `#e96a00`. Sumbu X `#ff3352`, Y `#8bdc00`, grid `#545454` alpha 50%. Sudah dites browser headless. **Belum dicek di HP.**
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
  - Stitch dan Average Islands Scale belum dikerjakan. (Average Islands Scale ada di `app_custom/21_uv_average.js`, belum dites browser. Lihat `docs/issues.md` UV-3.)
- **2d, Pack Islands (`app_custom/19_uv_pack.js`, menu UV > Pack Islands):** mengikuti dokumen Blender 4.2: Scale aktif (pulau memenuhi kotak), rotasi 90 derajat per pulau, bentuk Bounding Box. Margin 0.01 buatan sendiri. Belum ada Exact/Convex, Lock Pinned, Merge Overlapping, dan Pack To. Lulus tes browser (persegi dan persegi panjang: tidak tumpang tindih, di dalam kotak). Belum dites di HP.

**2d, Unwrap Conformal/LSCM (`app_custom/20_uv_unwrap.js`, menu UV > Unwrap). Status yang berlaku sekarang:**
- Versi di app masih solver lama (per chart, tanpa pin dan salinan topologi seperti Blender). Patch topologi (`9a4c067`) dan patch `splitGlobal` (`51b4ab3`) sudah masuk, tapi tes browser terakhir (`a757c28`) hanya 16 dari 21 chart cocok. `51b4ab3` tidak mengubah hasil.
- **Acuan yang benar: Blender 3.4.1, bukan `Hasilunwarp1.glb`.** `Hasilunwarp1.glb` adalah output aplikasi sendiri. Semua klaim lama "sama dengan Blender" yang memakai file itu tidak valid.
- **Port Blender di Node (`tests/uv_blender_compare/uvcore/core.js`, commit `078bdc7`):** 19 dari 21 chart cocok dengan acuan CI (RMS < 0,005), 874 dari 874 muka cocok. Chart 21 sama dengan Blender. Belum diintegrasikan ke app dan belum dites browser.
- **Sisa:** dua chart 83 muka (RMS 0,017 dan 0,015). Partisi salinan sudah sama. Pin pertama dari `p_chart_symmetry_pins` berbeda. Penyebab belum ketemu. Detail di `docs/references.md` bagian 10.
- **Seam:** Blender memakai 197 tepi (UV terputus di kedua sisi), bukan 214 tepi di `seams_hasilunwarp1.json`. Keputusan pengguna: ikuti Blender atau tanda manual.
- **Muka terbalik:** aplikasi 5, acuan 4. Selisihnya noise dari satu muka UV hampir nol luasnya. Tidak ada muka yang orientasinya salah.
- **Lisensi proyek: GPL-2.0-or-later** (file `LICENSE`). Modul ini memakai rumus dari kode Blender, jadi lisensi itu sesuai.
- **Metode default Unwrap di Blender main saat ini adalah Conformal (LSCM)** (`DNA_scene_types.h`, `tool_settings_default.unwrapper`).
- Rincian ada di `docs/uv-editor.md` bagian 4 dan `docs/references.md` bagian 10.

## Sedang menunggu (menunggu pengguna)
- **Cek di HP (Issue #32):** sisi kubus Solid rata, warna Edit Mode, Object Mode dan Outliner, sorotan edge 2 px, seleksi Edit Mode ala Blender (klik, shift, ctrl+shift, konversi mode), dan muka terpilih pada `Kelas.gltf` tanpa kedip. Lihat HP-9 di `docs/issues.md`.
- **Cek di HP:** layout UV (42% dan 40%), toolbar kiri berikon dan pegangan titik enam, lebar minimum saat geser, header UV satu baris, tombol maksimalkan, dan baris mode seleksi (Sisi dan Pulau) termasuk dua jari. Buka HTML dari branch `blend-multiversion-reader`, pilih UV Editing, lalu kabari.
- **Tes browser Unwrap:** butuh persetujuan pengguna. Setelah 21 dari 21 chart cocok di Node dan core sudah diintegrasikan.
- **Ctrl+Z setelah New Scene:** pengguna perlu mencoba dan memberi tahu hasilnya. Jika tidak kembali, impor ulang dari `rok_smk_v16.glb`.
- **Menu jenis area "Panel uji":** belum dikonfirmasi tampil di HP.
- **Pose rest (`99a5fb9`):** commit lokal, belum di GitHub. Perlu di-push dari perangkat yang punya git.

## Texture Paint dan Mask (Issue #43, branch `robot/43`)
- **Texture Paint (`app_custom/30_texture_paint.js`):** kuas Draw, blend termasuk Erase Alpha dan Add Alpha (`a4eccc6`), kuas stensil (`1b988da`), undo, simpan PNG. Fill, Soften, Smear, dan Clone di `32_uv_fill.js` (`891d288`): Fill dan Clone membaca blend, Soften dan Smear tetap Interpolate. Lulus tes Chromium. **Belum dicek di HP.**
- **Mode Mask (`app_custom/35_uv_mask.js`):** spline bezier dengan handle dari drag (`c6f0916`, `ed272e4`, `f19320c`). Layer blend (`a3e8468`): beberapa layer, sembilan mode blend Blender, alpha, invert. Feather (`bd7690f`): lebar per titik, falloff per layer. Lulus tes Chromium terhadap rumus Blender 3.4.1. **Belum dicek di HP.**
- **Kanvas UV muat di area (`app_custom/36_uv_fit.js`, `8ad81d4`):** lulus tes Chromium, belum di HP.
- **Belum ada:** tipe handle Auto, Vector, Free; memilih dan menggeser satu titik; feather ke dalam; posisi, skala, dan rotasi stensil. Rinciannya di `docs/issues.md` (TP-1 sampai TP-3, MSK-1, MSK-2).

## Belum dikerjakan
- **Header 3D Viewport** belum sama dengan Blender (View, Select, Add, Object).
- **Header lain** (Timeline, Properties, Outliner) belum disamakan.
- **Bridge sesuai Blender:** Blend Path, Blend Surface, Smoothness, Profile, Connect Loops, dan menu Edge. Detail di `docs/bridge-tasks.md`.
- **Rencana modelling:** Shrink/Fatten, Show Mist, Spin dan Screw, Dissolve, Decimate.
- **Ekspor data modeling:** belum dipastikan apakah modifier ikut diekspor sebagai hasil terapan.
- **Nama GLB dan FBX:** underscore di awal hilang saat export (belum diterapkan). Titik hilang saat impor (menunggu keputusan pengguna).
- **Material FBX:** tekstur belum didukung.
- **Tes di HP yang belum dilakukan:** Menu Import, DOF, dan panel Move, Rotate, Scale.

<!-- AUTO:START -->
## Status otomatis (build terakhir)
- Branch: `robot/43`
- Commit sumber: `bd7690f`
- Hasil: build dan tes lulus
- Waktu: 05 Dec 2026 17:45 WIB
- HTML: https://github.com/Fikriabdulmughni/blender-studio/blob/robot/43/blender_studio.html
<!-- AUTO:END -->

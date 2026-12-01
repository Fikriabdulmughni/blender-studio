# STATUS TERBARU

Diperbarui: Selasa, 01 Desember 2026, sekitar 19:15 WIB (perkiraan). Commit terbaru: lihat `git log`.
Riwayat lengkap: `RIWAYAT_OTOMATIS.md`. Info build: `build-info.txt`. Acuan UV: `UV_EDITOR.md`.

## Build dan otomatisasi
- **Build HTML otomatis: berfungsi.** Workflow membangun HTML, cek sintaks, cek fitur FBX, menjalankan tes Node, lalu mengkomitnya bersama `build-info.txt` dan `RIWAYAT_OTOMATIS.md`. Jika salah satu gagal, tidak ada yang dikomit.
- **Penggantian teks untuk file besar (`split/patches.json`): berfungsi.** Dipakai untuk layout UV.
- **Tidak ada patch FBX sementara.** Perbaikan rig FBX permanen di `08.js`.

## Fitur yang sudah jadi
- **Rig FBX (permanen di `08.js`):** tulang tanpa bobot ikut ekspor, dedupe tulang saat impor. Tes ulang dengan `rok_smk_v16.glb` lulus: 64 objek, 48 armature, skin tiga mesh tetap tersambung.
- **Bridge Edge Loops:** lewat Ctrl+E (menu Edge). Tombol Bridge di HP muncul saat minimal dua loop edge terpilih. Merge dan Merge Factor lulus 13 tes Node dan tes browser. Dikonfirmasi pengguna di HP.
- **Tombol P (Separate) di bar keyboard:** lulus tes browser. Dikonfirmasi pengguna di HP.
- **Header Outliner:** bisa digeser. Tombol +Parent, Unparent, dan CTRL disembunyikan lewat CSS. Dikonfirmasi pengguna di HP.
- **Panel opsi modular (`app_custom/00_oplast.js`):** untuk Move, Rotate, Scale, Select, dan Bridge.
- **Bar keyboard, tombol H dan Alt+H, Safe Areas dan Show Sensor:** tes browser lulus. Belum semuanya dicek di HP.
- **Area resize (`app_custom/11_area_resize.js`):** dikonfirmasi nyaman di HP.
- **Panel area (`AreaPanels`):** tes logika lulus.

## UV Editing
**Tahap 1 (tampilan), sudah dikerjakan:**
- **Layout UV (patch `patches.json`):** UV sekitar 42%, 3D sekitar 40%. Sudah masuk build. **Menunggu pengecekan di HP.**
- **Toolbar kiri UV (`app_custom/14_uv_toolbar.js`, commit `60fd2a3`):** 8 tombol (Pilih, Kursor, Geser, Putar, Skala, Trans, Catat, Sampel). Putar dan Skala terhubung ke fungsi yang ada. Lainnya "belum tersedia". Tes browser lulus, tanpa error. **Menunggu pengecekan di HP.**

**Tahap 2a (tampilan), sudah dikerjakan:**
- **Baris mode seleksi UV (`app_custom/15_uv_modebar.js`, commit `4b387d8`):** di bawah menu header, ada Titik, Sisi, Muka, Pulau. Titik dan Muka terhubung ke mode yang ada. Sisi dan Pulau "belum tersedia". Tes browser lulus, tanpa error. **Menunggu pengecekan di HP.**

**Tahap 2b sampai 2d (fungsi nyata), belum dikerjakan:**
- **2b:** mode Sisi dan Pulau yang sungguhan. Butuh perubahan di `09.js` dan `10.js`, lewat patch kecil atau git lokal.
- **2c:** Pin, Stitch, Average Islands Scale. Butuh logika baru.
- **2d:** Unwrap dan Pack Islands. Paling besar, butuh algoritma sungguhan.
- Rincian ada di `UV_EDITOR.md` bagian 4.

## Sedang menunggu (menunggu pengguna)
- **Cek di HP:** layout UV (42% dan 40%), toolbar kiri, dan baris mode seleksi. Buka HTML dari branch `blend-multiversion-reader`, pilih UV Editing, lalu kabari apakah sudah pas.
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
- **Tes di HP yang belum dilakukan:** impor FBX, Menu Import, DOF, dan panel Move, Rotate, Scale.

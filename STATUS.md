# STATUS TERBARU

Diperbarui: Selasa, 01 Desember 2026, sekitar 18:55 WIB (perkiraan). Commit terbaru: lihat `git log`.
Riwayat lengkap: `RIWAYAT_OTOMATIS.md`. Info build: `build-info.txt`.

## Build dan otomatisasi
- **Build HTML otomatis: berfungsi.** Workflow membangun HTML, cek sintaks, cek fitur FBX, menjalankan tes Node, lalu mengkomitnya bersama `build-info.txt` dan `RIWAYAT_OTOMATIS.md`. Jika salah satu gagal, tidak ada yang dikomit.
- Build terakhir: commit sumber `3c9dfac`, md5 `b23706b7b95405c0a9de25799428329d`, sintaks OK, tes Node LULUS.
- **Penggantian teks untuk file besar (`split/patches.json`): berfungsi.** Patch layout UV sudah diterapkan dan tercatat di build terakhir.
- **Tidak ada patch FBX sementara.** Perbaikan rig FBX permanen di `08.js`.

## Fitur yang sudah jadi
- **Rig FBX (permanen di `08.js`):** tulang tanpa bobot ikut ekspor, dedupe tulang saat impor. Tes ulang dengan `rok_smk_v16.glb` lulus: 64 objek, 48 armature, skin tiga mesh tetap 48 tulang tersambung.
- **Bridge Edge Loops:** lewat Ctrl+E (menu Edge). Tombol Bridge di HP muncul saat minimal dua loop edge terpilih. Merge dan Merge Factor lulus 13 tes Node dan tes browser. Dikonfirmasi pengguna di HP.
- **Tombol P (Separate) di bar keyboard:** lulus tes browser. Dikonfirmasi pengguna di HP.
- **Header Outliner:** bisa digeser. Tombol +Parent, Unparent, dan CTRL disembunyikan lewat CSS. Dikonfirmasi pengguna di HP (tombol tidak terlihat).
- **Panel opsi modular (`app_custom/00_oplast.js`):** untuk Move, Rotate, Scale, Select, dan Bridge.
- **Bar keyboard (`app_keys/01.js`):** tombol dikelompokkan, ada menu Atur. Tes UI lulus.
- **Tombol H dan Alt+H (`app_custom/09_hide_key.js`):** tes browser lulus (9 cek).
- **Safe Areas dan Show Sensor (`app_custom/02.js`):** tes browser lulus (14 cek).
- **Area resize (`app_custom/11_area_resize.js`):** garis pemisah 14 px. Dikonfirmasi nyaman di HP.
- **Panel area (`AreaPanels`, `app_custom/12_area_panels.js`):** tes logika lulus. Dokumentasi di `split/PANEL_API.md`.

## Sedang menunggu (menunggu pengguna)
- **Layout UV Editing (patch dari `patches.json`):** UV sekitar 42%, 3D sekitar 40%. Belum dicek di HP. Pengguna perlu membuka HTML dari branch, pilih workspace UV Editing, lalu kabari apakah sudah pas.
- **Ctrl+Z setelah New Scene:** pengguna perlu mencoba dan memberi tahu hasilnya. Jika tidak kembali, impor ulang dari `rok_smk_v16.glb`.
- **Tes HP header Outliner:** sudah dikonfirmasi tombol tidak terlihat. Belum dicek menu jenis area "Panel uji".
- **Pose rest (`99a5fb9`):** commit lokal, belum ada di GitHub. Perlu di-push pengguna dari perangkat yang punya git, atau kirim `git show 99a5fb9`.

## Belum dikerjakan
- **Header 3D Viewport** belum sama dengan Blender (View, Select, Add, Object). Acuan: gambar Blender. Dikerjakan setelah pengguna setuju.
- **Header UV dan toolbar kiri UV** belum sama dengan Blender. Acuan dan peta kode: `UV_EDITOR.md`.
- **Fungsi UV nyata** (Unwrap, Pack Islands, Average, Pin, Stitch, mode Island) belum ada. Butuh perubahan di `09.js` dan `10.js`, lewat git lokal atau patch kecil.
- **Header lain** (Timeline, Properties, Outliner) belum disamakan dengan Blender. Bertahap, dengan persetujuan pengguna.
- **Bridge sesuai Blender:** Blend Path, Blend Surface, Smoothness, Profile, Connect Loops, dan menu Edge. Detail di `BRIDGE_TUGAS.md`.
- **Rencana modelling:** Shrink/Fatten (acuan manual sudah dibaca), Show Mist, Spin dan Screw, Dissolve dan Limited Dissolve, Decimate.
- **Ekspor data modeling:** belum dipastikan apakah modifier ikut diekspor sebagai hasil terapan. Perlu tes dengan persetujuan pengguna.
- **Nama GLB dan FBX:** underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor (menunggu keputusan pengguna).
- **Material FBX:** tekstur belum didukung.
- **Tes di HP yang belum dilakukan:** impor FBX (sekitar 64 objek untuk file uji), Menu Import, Safe Areas dan Show Sensor, DOF, tombol H dan Alt+H, panel Move, Rotate, dan Scale.

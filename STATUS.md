# STATUS TERBARU

Diperbarui: Selasa, 01 Desember 2026, sekitar 18:30 WIB. Commit terbaru: lihat `git log`.
Sumber kebenaran commit adalah `git log`. Info build ada di `build-info.txt`.

## Build dan otomatisasi
- **Build HTML otomatis: berfungsi.** Workflow `build-html.yml` membangun HTML, cek sintaks, cek perbaikan FBX (`boneByName` ada), menjalankan tes Node, lalu mengkomit HTML dan `build-info.txt`. Jika salah satu gagal, tidak ada yang dikomit.
- Build terakhir (`build-info.txt`, Selasa, 01 Desember 2026, 18:01 WIB): commit sumber `55e9e71`, md5 `0fa016a8814a7f46e69d1c167679e276`, sintaks JS OK, perbaikan FBX permanen di `08.js`, tes Node LULUS.
- **Tidak ada patch sementara di `build.py`.** Sudah diverifikasi 01 Desember 2026, 18:05 WIB.

## Fitur yang sudah jadi
- **Rig FBX (permanen di `08.js`):** tulang tanpa bobot ikut ekspor, dedupe tulang saat impor. Tes ulang dengan `rok_smk_v16.glb` lulus: 64 objek, 48 armature, skin tiga mesh tetap 48 tulang tersambung.
- **Bridge Edge Loops:** lewat Ctrl+E (menu Edge). Tombol Bridge di HP muncul saat minimal dua loop edge terpilih. Merge dan Merge Factor lulus 13 tes Node dan tes browser end-to-end. Dikonfirmasi pengguna di HP (01 Desember 2026).
- **Tombol P (Separate) di bar keyboard:** lulus tes browser, dikonfirmasi pengguna di HP (01 Desember 2026).
- **Header Outliner (`13_outliner_header.js`):** header bisa digeser ke samping. Tombol +Parent, Unparent, dan CTRL disembunyikan lewat CSS (tombol tetap ada di HTML). **Dikonfirmasi pengguna di HP (01 Desember 2026, sekitar 18:30 WIB): tombol-tombol itu sudah tidak terlihat.**
- **Panel opsi modular (`app_custom/00_oplast.js`):** dipakai untuk semua panel Adjust Last Operation. Panel Bridge memakai sistem ini.
- **Bar keyboard (`app_keys/01.js`):** tombol dikelompokkan, ada menu Atur. Tes UI lulus.
- **Tombol H dan Alt+H (`app_custom/09_hide_key.js`):** tes browser lulus (9 cek). Belum dites di HP.
- **Panel Move, Scale, Rotate:** tes browser lulus. Scale belum dikonfirmasi dari manual atau screenshot.
- **Safe Areas dan Show Sensor (`app_custom/02.js`):** tes browser lulus (14 cek). Show Sensor masih perkiraan, perlu screenshot Blender.
- **Layout area:** timeline tipis (ratio 0.87), viewport lebih lebar (ratio 0.82). Dikonfirmasi pengguna lewat screenshot (01 Desember 2026, 17:39 WIB).
- **Area resize (`11_area_resize.js`):** garis pemisah 14 px. Dikonfirmasi nyaman di HP (01 Desember 2026, 17:20 WIB).
- **Material FBX:** warna difus per mesh. Tekstur belum didukung.
- **Adjust Last Operation Select:** selesai (Ratio 0 sampai 1, F9).

## Sedang menunggu
- **Pose rest (`99a5fb9`):** commit lokal, belum ada di GitHub (dicek 01 Desember 2026, 18:05 WIB). Perlu di-push pengguna dari perangkat yang punya git, atau kirim `git show 99a5fb9`.
- **Ctrl+Z setelah New Scene:** pengguna perlu mencoba dan memberi tahu hasilnya. Jika tidak kembali, impor ulang dari `rok_smk_v16.glb`.
- **Panel uji di menu jenis area:** belum dikonfirmasi tampil di HP (`app_custom/12_area_panels.js`).

## Belum dikerjakan
- **Header 3D Viewport** belum punya menu View, Select, Add, Object (sesuai gambar Blender). Dikerjakan setelah pengguna setuju.
- **Header lain** (Timeline, UV Editor, Properties, Outliner) belum disamakan dengan Blender. Bertahap, dengan persetujuan pengguna.
- **Lebar area UV Editing** belum sesuai gambar Blender 3. Properties di UV Editing sempit.
- **Bridge sesuai Blender:** Blend Path, Blend Surface, Smoothness, Profile, Connect Loops, menu Edge. Blend Path, Blend Surface, dan Profile butuh screenshot Blender.
- **Rencana modelling:** Shrink/Fatten (acuan manual sudah dibaca, belum dikerjakan), Show Mist (belum dicek acuan), Spin dan Screw, Dissolve dan Limited Dissolve, Decimate.
- **Ekspor data modeling:** belum dipastikan apakah modifier ikut diekspor sebagai hasil terapan. Perlu tes dengan persetujuan pengguna.
- **Nama GLB dan FBX:** underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor (menunggu keputusan pengguna).
- **Material FBX:** tekstur belum didukung.
- **Tes di HP yang belum dilakukan:** tombol Bridge dengan sentuhan pilihan loop, impor FBX (sekitar 64 objek untuk file uji), Menu Import, Safe Areas dan Show Sensor, DOF, tombol H dan Alt+H.

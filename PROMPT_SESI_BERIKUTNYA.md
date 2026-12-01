# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia dan hanya memakai HP Android.

## Langkah pertama (wajib)
1. Cek commit terbaru pada branch `blend-multiversion-reader`. Itu sumber kebenaran untuk commit terbaru. Per Selasa, 01 Desember 2026, 17:23 WIB HEAD adalah `1838886` (build otomatis di atas `88d8987`).
2. Baca `build-info.txt` di root repo. Itu catatan otomatis dari GitHub Actions: commit sumber yang dibangun, md5 HTML, waktu build, status sintaks JS, status perbaikan FBX, dan hasil tes Node. Jika baris tes bukan "LULUS", jangan anggap fitur siap.
3. Baca `HANDOFF_UPDATE.md` bagian 10 untuk status fitur.
4. Tugas aktif ada di bagian "Tugas berikutnya" di bawah.

## Perintah "update" dari pengguna
Kalau pengguna hanya mengetik "update", lakukan ini tanpa bertanya lagi:
1. Cocokkan status di file ini dan di `HANDOFF_UPDATE.md` bagian 10 dengan commit terbaru dan `build-info.txt`.
2. Perbaiki yang tidak cocok: md5 lama, commit yang belum tercatat, tugas yang sudah selesai atau belum tercatat.
3. **Jangan** mengubah status fitur ("sudah dites di HP") tanpa bukti: hasil tes yang dijalankan di chat ini, atau konfirmasi langsung dari pengguna.
4. Commit semua perubahan, lalu beri tahu pengguna dalam dua kalimat apa yang diperbarui.

## Aturan (wajib, tanpa pengecualian)
1. **Setiap perubahan kode di `split/` wajib diikuti pembaruan file ini** di commit berikutnya, sebelum sesi ditutup. Tidak perlu hash.
2. **Sebelum mengubah kode**, baca `split/README.md`, `split/INDEX.txt`, dan daftar isi `tests/`. Tulis di chat file apa saja yang sudah dibaca.
3. **HTML dibangun otomatis** oleh GitHub Actions (`.github/workflows/build-html.yml` di branch `blend-multiversion-reader`). Setiap commit yang mengubah `split/` menghasilkan `blender_studio.html` dan `build-info.txt`, setelah sintaks, perbaikan FBX, dan tes Node lulus. Jika salah satu gagal, tidak ada yang dikomit. Jangan build manual, jangan edit `blender_studio.html`, dan jangan kirim HTML lewat chat (sekitar 1,9 MB). Build lokal (`python3 build.py ...`) boleh untuk pengecekan saja.
4. **Tidak ada patch sementara di `split/build.py`.** Perbaikan rig FBX sudah permanen di `split/blocks/app_main/08.js` (tulang tanpa bobot ikut ekspor, dedupe tulang saat impor). Jangan menambah patch di `build.py`; ubah sumber di `split/blocks/`. Pemeriksaan workflow hanya mencari teks `boneByName`.
5. **Tes hanya jika pengguna setuju.** Tes browser bisa dijalankan di container dengan Playwright (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`). Tes Node yang dijalankan otomatis: `tests/bridge_edge_test.js` (7 kasus) dan `tests/bridge_merge_test.js` (13 kasus). **Jangan ulangi tes yang sudah tercatat lulus di bagian Status** kecuali ada perubahan kode di area itu.
6. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna. Acuan yang sudah dibaca: Shrink/Fatten (docs.blender.org/manual/en/latest/modeling/meshes/editing/mesh/transform/shrink-fatten.html). Untuk layout area dan header, acuannya screenshot Blender dari pengguna.
7. **File besar (di atas sekitar 20 KB)** hanya bisa ditulis ulang utuh lewat konektor GitHub. Jangan mengedit sebagian. Untuk `split/blocks/app_main/08.js` (sekitar 60 KB, berisi dekoder zstd yang dimampatkan) dan `split/blocks/app_main/14.js` (sekitar 64 KB) penulisan ulang lewat konektor berisiko merusak file karena salah salin. Perubahan pada file-file ini hanya lewat git dari perangkat yang punya kredensial, atau lewat edit langsung di GitHub oleh pengguna. Fitur baru sebaiknya ditulis sebagai file kecil baru di `app_custom/` agar tidak perlu menyentuh file besar.
8. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu. Pengguna bukan programmer: jelaskan dengan kata sederhana dan beri langkah yang bisa dilakukan di HP.
9. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.
10. **Setiap perubahan wajib dicatat dengan hari, tanggal, tahun, dan jam (WIB)**, misalnya `Selasa, 01 Desember 2026, 16:30 WIB`. Berlaku untuk pesan commit, setiap entri status di file ini dan di `HANDOFF_UPDATE.md`, serta catatan perubahan di chat.
11. **HEAD dan referensi commit otomatis.** Setiap commit yang mengubah repo wajib langsung memperbarui nilai HEAD di "Langkah pertama" nomor 1 dan di bagian Status ke commit terbaru, tanpa diminta pengguna. Jangan biarkan angka HEAD tertinggal.

## Status
- **Build HTML otomatis:** berfungsi. Build terakhir yang tercatat di `build-info.txt` (Selasa, 01 Desember 2026, 17:14 WIB): commit sumber `88d8987`, md5 `92d229bdd992b4812f0f6c15d0aaab74`, ukuran 1.954.723 byte, sintaks JS OK, tes Node `bridge_edge_test.js` LULUS.
- **Commit terbaru di remote (HEAD):** `1838886` (Selasa, 01 Desember 2026, 17:23 WIB), build otomatis dari `88d8987`.
- **Baris integrasi menu area sudah masuk repo** lewat commit `88d8987` ("Update 14.js", dibuat pengguna di GitHub, 01 Desember 2026, sekitar 17:12 WIB). Build dari commit itu lulus sintaks. **Belum dikonfirmasi:** apakah "Panel uji" sudah muncul di menu pilihan area di HP. Pengguna belum mengirim screenshot menu itu.
- **API panel area (`AreaPanels`, versi 2):** `app_custom/12_area_panels.js` dan `split/PANEL_API.md`. Setiap panel punya satu wadah tetap. Tes logika di Node (7 cek) lulus. Tes browser versi 2 belum dijalankan.
- **Area resize tahap 1 (`11_area_resize.js`):** garis pemisah 14 px dan terlihat. **Dikonfirmasi pengguna di HP (Selasa, 01 Desember 2026, 17:20 WIB):** geser garis terasa nyaman. Tes browser desktop lulus (geser 120 px: area kiri 912 -> 1027 px, kanan 354 -> 239 px, rasio tersimpan).
- **Tampilan belum sama dengan Blender (screenshot HP, 17:20 WIB):**
  - Outliner di layout Layout terpotong: tulisan "+Parent", "Unparent", dan "CTRL" menumpuk.
  - Timeline di Layout terlalu besar, sehingga area 3D Viewport menjadi kecil.
  - Di UV Editing, jendela Properties sempit.
  - Header 3D Viewport belum punya menu View, Select, Add, Object seperti Blender.
  - Acuan: screenshot Blender asli dari pengguna. Belum diterima.
- **Commit lokal `99a5fb9` (perbaikan pose rest di `08.js`) belum ada di GitHub.** Dicek 01 Des 2026, 16:40 WIB: commit itu tidak ditemukan di remote. Belum bisa di-push dari sesi ini karena tidak ada salinan repo lokal, dan `08.js` terlalu besar untuk diedit lewat konektor. Lihat tugas 1 di bawah.
- **Bridge di HP:** dulu lewat tombol melayang (dikonfirmasi pengguna 01 Des 2026), sekarang lewat Ctrl+E (menu Edge). Tes browser lulus.
- **Tombol P (Separate):** ada di bar keyboard lewat `StudioKeys.register`. Lulus tes browser. Dikonfirmasi pengguna di HP (01 Des 2026): sudah beres.
- **Merge dan Merge Factor:** selesai di kode, lulus 13 tes Node dan tes browser end-to-end. Dikonfirmasi pengguna di HP (01 Des 2026): tes oke.
- **Rig FBX (permanen di `08.js` sejak 01 Des 2026):**
  - Tulang tanpa bobot ikut ter-export (`18060ad`).
  - Dedupe tulang saat impor (`c9c317c`): sebelum 144 armature dan 160 objek, sesudah 48 armature dan 64 objek. Semua 48 tulang ada, skin 3 mesh tetap tersambung.
  - Tes ulang FBX dengan file pengguna `rok_smk_v16.glb` dijalankan 01 Des 2026: 64 objek, 48 armature, transform tulang sama. Detail di `FBX_TUGAS.md`.
  - **Belum di remote:** ekspor mesh ber-rig seharusnya memakai pose rest (`baseGeometry`), bukan geometri yang sudah dideformasi. Perbaikannya satu baris di `08.js`, sudah di-commit lokal sebagai `99a5fb9`, tapi belum di-push. Di sandbox, dengan perbaikan ini: skin 144/144, tulang 48/48, dan 3 dari 3 mesh rig cocok posisi dunianya (toleransi 1e-3). Tes itu dijalankan di sandbox, bukan di HP, dan skrip tesnya belum dirapikan dan belum disimpan di repo.
- **Panel opsi modular (01 Des 2026, `app_custom/00_oplast.js`):** `OpLastPanel` dipakai untuk semua panel Adjust Last Operation. Cara menambah operator baru ada di `split/README.md` dan komentar `00_oplast.js`. Panel Bridge sudah memakai sistem ini (urutan field seperti Blender, tanpa tombol Close, pojok kiri bawah). Belum dites di browser.
- **Bar keyboard (01 Des 2026, `app_keys/01.js`):** tombol dikelompokkan Huruf, Kombinasi, Angka, F-Key, Lainnya. Menu Atur untuk memilih tombol yang tampil (disimpan di browser). Home, Ctrl+C, Ctrl+V disembunyikan default karena hanya bekerja di timeline. Tes UI lulus (pengelompokan, Atur, simpan, Reset). Belum dites di HP.
- **Tombol H dan Alt+H (`app_custom/09_hide_key.js`, commit `82f2ee1`):** H menyembunyikan objek yang dipilih di Object Mode, Alt+H menampilkan semua objek. Memakai tombol mata di outliner. H pada objek yang sudah tersembunyi tidak mengubah apa-apa (sesuai Blender). Di Edit Mode, H menampilkan notifikasi karena sembunyi elemen belum ada.
  - **Tes browser lulus (Chrome headless, build lokal dari `82f2ee1`, 9 cek):** H menyembunyikan Cube dan outliner menampilkan mata redup. H kedua tidak mengubah apa-apa. Alt+H menampilkan lagi. Di Edit Mode, H memberi notifikasi dan objek tidak berubah. Tidak ada error di halaman.
  - **Belum dites di HP.** Acuan Blender untuk H sudah sesuai perilaku umum (Object Mode), tapi belum dibaca dari manual.
- **Panel Move (01 Des 2026, `app_custom/06_move_panel.js`):** setelah gizmo Move dilepas di Object Mode (satu objek), panel Move X/Y/Z muncul dan bisa mengubah posisi. Tes browser lulus. Belum ada: Axis Ortho, Orientation, Proportional Editing, Move banyak objek.
- **Panel Scale (01 Des 2026, `app_custom/08_scale_panel.js`):** judul "Resize", Scale X/Y/Z (faktor pengali). Dibuat dari pengetahuan umum Blender, belum dikonfirmasi dari manual atau screenshot (halaman manual Scale tidak bisa diambil). Belum ada: Orientation, Constraint Axis, Proportional Editing, Projected, Connected Only.
- Panel Select bisa diseret lewat judulnya, posisinya disimpan (kunci `studio.float.v1`). Angka di panel Select dan panel operasi bisa diseret ke kiri atau kanan untuk mengubah nilai (2 px = 1 langkah, Shift untuk halus). Dibuat di `app_custom/00a_float.js`. Tes browser lulus.
- Panel operasi bisa diseret lewat judulnya. Posisi, status lipat, dan nilai terakhir tiap operator disimpan di browser (kunci `studio.oplast.v1`). Tes browser lulus. Ini tidak ada di Blender (panel Blender tetap di tempatnya); keputusan ada di pengguna.
- Semua panel transform (Move, Rotate, Scale) menutup diri saat posisi, rotasi, atau skala berubah di luar panel (`OpLastPanel.sig`).
- **Panel Rotate (01 Des 2026, `app_custom/07_rotate_panel.js`):** Angle dan Axis X/Y/Z, orientasi Global, Object Mode satu objek. Sesuai manual Blender 4.1 (Angle, Axis, Orientation, Proportional Editing). Belum ada: Orientation selain Global, Proportional Editing. Tes browser lulus.
- **Bridge sesuai Blender:** Blend Path, Blend Surface, Smoothness, Profile Factor, Profile Shape, Connect Loops belum ada. Interpolation hanya Linear (Smooth dihapus dari panel). Tombol Bridge yang melayang sudah dihapus (01 Des 2026). Bridge sekarang lewat Ctrl+E (menu Edge, `app_custom/04_edge_menu.js`) atau tombol Ctrl+E di bar keyboard. Menu Edge baru berisi Bridge Edge Loops. Tes browser lulus. Hasil tes kombinasi panel (01 Des 2026, browser lokal): tidak ada crash, NaN, atau face rusak. Perlu dicek ke Blender: (a) Merge aktif membuat Number of Cuts diabaikan, (b) Merge aktif membuat Twist diabaikan, (c) Merge Factor 0, 0.5, dan 1 belum dibandingkan posisinya. Detail di `BRIDGE_TUGAS.md`.
- **Safe Areas dan Show Sensor (`app_custom/02.js`, commit `77827d9`):**
  - **Tes browser lulus (Chrome headless, build resmi `dc570d1`, 14 cek):** overlay Action Safe (5%) dan Title Safe (10%) sesuai bingkai. Show Sensor sama dengan bingkai. Overlay ikut bingkai saat rasio diganti ke 9:16. Mematikan Safe Areas menyembunyikan Action dan Title, Show Sensor tetap tampil. Keluar Camera View menyembunyikan semua overlay dan mengembalikan canvas penuh. Tidak ada error di halaman. Skrip tesnya ada di `tests/safe_areas_test.py` (commit `7ba4801`), belum dijalankan ulang versi repo.
  - **Belum dikonfirmasi:** tampilan di HP, dan kesesuaian Show Sensor dengan Blender. Show Sensor masih perkiraan (garisnya berhimpitan dengan bingkai). Perlu screenshot Show Sensor dari Blender.
- **Nama GLB:** underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor, menunggu keputusan pengguna.
- **Nama FBX:** titik hilang saat impor (`FBXLoader` memakai `sanitizeNodeName`, jadi `Cube.001` menjadi `Cube001`). Belum diperbaiki.
- **Material FBX:** ekspor FBX menulis node Material (warna difus) per mesh (commit ad2fe62). Tekstur belum didukung (impor hanya membaca warna dasar).
- **Undo dan skin HUD:** teks "Skin: ..." dihitung ulang di `updateSkinHud()` (`09.js`) setiap outliner diperbarui (commit ad2fe62).
- Empty tampil sebagai Plain Axes seperti Blender (commit `5b06824`, belum diuji di browser).
- Tekstur GLB/FBX belum dibawa saat impor (hanya warna dasar). Belum dikerjakan.
- **Adjust Last Operation Select (01 Des 2026, selesai):** Random memakai Ratio 0 sampai 1 dengan default 0.5 (`14.js`, commit `79aba88`). F9 membuka atau menutup panel (commit `fd6aa6d`). Pengguna menyatakan tes selesai. Tes headless lolos (Ratio 0 dan 1, F9, Pattern di edit mode tidak tampil). Belum diverifikasi: notifikasi "Belum ada operasi" saat F9 tanpa operasi Select, dan perilaku seleksi yang sudah ada belum dibandingkan dengan Blender.

## Rencana modelling (dari permintaan "gas semuanya", H sudah dikerjakan)
Urutan yang diusulkan. Setiap item butuh acuan manual Blender sebelum dikodekan.
1. **Shrink/Fatten (Alt-S, Edit Mode):** acuan manual sudah dibaca (lihat aturan 6). Belum dikerjakan. Butuh akses ke fungsi refresh wireframe/vertex overlay (`refreshWireAndVertHelpers`) yang belum diekspos di `window.studio` (`app_main/14.js`, file besar: sebaiknya lewat git).
2. **Show Mist:** fitur tampilan di pengaturan dunia. Belum dicek acuan manual.
3. **Spin dan Screw:** membuat bentuk dari profil yang diputar. Belum dikerjakan. Butuh acuan manual untuk Axis, Steps, dan Angle.
4. **Dissolve dan Limited Dissolve:** menghapus edge atau vertex dan menggabungkan face. Perubahan topologi paling rumit. Belum dikerjakan.
5. **Decimate:** mengurangi poligon. Belum dikerjakan. Penting untuk HP dengan GPU lemah.

## Tugas berikutnya (urut)
1. **Push perbaikan pose rest di `08.js` (commit lokal `99a5fb9`) belum selesai.** Commit itu tidak ada di GitHub. Dicek lagi Selasa, 01 Desember 2026, 16:22 WIB: commit itu juga tidak ada di repo sesi ini. Dua jalan: (a) pengguna push dari perangkat yang punya git, atau (b) AI berikutnya menerapkan satu baris itu ke `08.js` setelah diff `git show 99a5fb9` diberikan pengguna, lalu menulis ulang file utuh lewat konektor dengan SHA yang benar. Jangan menebak baris yang diubah. Setelah itu, simpan skrip tes rig yang sudah dirapikan di `tests/`, lalu minta persetujuan pengguna untuk tes di HP.
2. **Minta screenshot menu pilihan area di HP** (ketuk ikon jenis di salah satu panel). Tujuannya memastikan "Panel uji" muncul. Kalau tidak muncul, cek apakah halaman sudah dibuka ulang setelah build.
3. **Minta screenshot Blender asli** untuk layout Layout, Modeling, dan UV Editing (dari HP atau PC pengguna). Dipakai untuk menyamakan ukuran panel, header, dan urutan menu, sesuai aturan 6.
4. Pilihan kerja yang ditawarkan ke pengguna (belum dipilih): (A) perbaiki ukuran default Outliner dan Timeline agar tidak terpotong; (B) tambahkan menu header View, Select, Add, Object di 3D Viewport; (C) area resize tahap 2 (split dan join dari sudut, butuh persetujuan).
5. Minta pengguna mencoba tombol H dan Alt+H di HP. Minta screenshot Show Sensor dari Blender. Minta juga pengguna mencoba Safe Areas di HP.
6. Bridge sesuai Blender (menunggu screenshot Blender untuk Blend Path, Blend Surface, Profile).
7. Rencana modelling di atas, urut seperti di bagian "Rencana modelling". Usulan pengguna per 01 Des 2026 sore: Shrink/Fatten, Spin/Screw, Decimate, lalu tekstur dan UV untuk aset PSX.
8. **Ekspor data modeling (belum diverifikasi):** hasil Bridge dan Merge tersimpan karena ekspor menulis geometri yang tampil. Skin dan tulang ikut di FBX. Hanya warna dasar yang ikut di material (tekstur belum didukung). Belum dipastikan apakah modifier ikut diekspor sebagai hasil terapan atau data dasarnya saja (`08.js`, `03.js` `applyModifierStackPermanently`, `13.js` `evaluateModifierStack`). Riwayat undo dan pengaturan operasi tidak ikut tersimpan. Tes yang diusulkan: buat Bridge dan modifier, ekspor FBX dan GLB, impor ulang, cek hasilnya. Butuh persetujuan pengguna.

## Riwayat patch FBX
Patch sudah dipindah ke `08.js` dan dihapus dari `build.py` (01 Des 2026). Tidak ada patch sementara lagi.

## Referensi (dibaca hanya kalau dibutuhkan)
- `HANDOFF_UPDATE.md`: catatan lengkap, termasuk jebakan teknis dan daftar tes.
- `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`: detail tugas masing-masing.
- `split/PANEL_API.md`: cara menambah dan mengatur panel lewat `AreaPanels`.

# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia dan hanya memakai HP Android. Pengguna bukan programmer.

## Langkah pertama (wajib)
1. Cek commit terbaru pada branch `blend-multiversion-reader`. Itu sumber kebenaran untuk commit terbaru. Per Selasa, 01 Desember 2026, 18:05 WIB HEAD adalah `bff3024` (build otomatis). Perubahan kode terakhir dari sesi ini: `55e9e71` (+Parent, Unparent, CTRL disembunyikan dari header Outliner, lewat CSS).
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
4. **Tidak ada patch sementara di `split/build.py`.** Perbaikan rig FBX sudah permanen di `split/blocks/app_main/08.js` (tulang tanpa bobot ikut ekspor, dedupe tulang saat impor). Jangan menambah patch di `build.py`; ubah sumber di `split/blocks/`. Pemeriksaan workflow mencari teks `boneByName`.
5. **Tes hanya jika pengguna setuju.** Tes browser bisa dijalankan di container dengan Playwright (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`). Tes Node yang dijalankan otomatis: `tests/bridge_edge_test.js` (7 kasus) dan `tests/bridge_merge_test.js` (13 kasus). **Jangan ulangi tes yang sudah tercatat lulus di bagian Status** kecuali ada perubahan kode di area itu.
6. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna. Acuan yang sudah dibaca: Shrink/Fatten (docs.blender.org/manual/en/latest/modeling/meshes/editing/mesh/transform/shrink-fatten.html). Untuk layout area dan header, acuannya screenshot Blender dari pengguna (gambar Layout, Modeling, dan UV Editing sudah diterima, lihat bagian Status).
7. **File besar (di atas sekitar 20 KB)** hanya bisa ditulis ulang utuh lewat konektor GitHub. Jangan mengedit sebagian. Untuk `split/blocks/app_main/08.js` (sekitar 60 KB, berisi dekoder zstd yang dimampatkan), `split/blocks/app_main/14.js` (sekitar 64 KB), dan `split/template.html` (sekitar 70 KB), penulisan ulang lewat konektor berisiko merusak file karena salah salin. Perubahan pada file-file ini hanya lewat git dari perangkat yang punya kredensial, atau lewat edit langsung di GitHub oleh pengguna. Fitur baru sebaiknya ditulis sebagai file kecil baru di `app_custom/` agar tidak perlu menyentuh file besar. Perubahan tampilan sebaiknya lewat CSS di `app_custom/`.
8. **Jangan menghapus elemen HTML yang kodenya masih memanggil id-nya.** Contoh: `btn-set-parent` dipanggil oleh `getElementById(...).addEventListener` di `12.js`. Menghapus elemennya bisa membuat aplikasi gagal dibuka. Sembunyikan lewat CSS (`display: none`) sebagai gantinya.
9. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu. Jelaskan dengan kata sederhana, karena pengguna bukan programmer.
10. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.
11. **Setiap perubahan wajib dicatat dengan hari, tanggal, tahun, dan jam (WIB)**, misalnya `Selasa, 01 Desember 2026, 16:30 WIB`. Berlaku untuk pesan commit, setiap entri status di file ini dan di `HANDOFF_UPDATE.md`, serta catatan perubahan di chat.
12. **HEAD dan referensi commit otomatis.** Setiap commit yang mengubah repo wajib langsung memperbarui nilai HEAD di "Langkah pertama" nomor 1 dan di bagian Status ke commit terbaru, tanpa diminta pengguna. Jangan biarkan angka HEAD tertinggal.

## Status
- **Build HTML otomatis:** berfungsi. Build terakhir yang tercatat di `build-info.txt` (Selasa, 01 Desember 2026, 18:01 WIB): commit sumber `55e9e71`, md5 `0fa016a8814a7f46e69d1c167679e276`, sintaks JS OK, perbaikan FBX permanen di `08.js`, tes Node LULUS.
- **Commit terbaru di remote (HEAD):** `bff3024` (build otomatis). Perubahan kode terakhir: `55e9e71` (Selasa, 01 Desember 2026, 18:00 WIB), tombol +Parent, Unparent, dan CTRL disembunyikan dari header Outliner lewat CSS. Tombol-tombol itu tetap ada di HTML (kode lain masih memanggil id-nya). **Belum dites di HP.**
- **Header Outliner (`13_outliner_header.js`):** header bisa digeser ke samping (tombol tidak terpotong). Fungsi parent tetap lewat tombol **P** dan menu klik kanan. Tombol CTRL disembunyikan, jadi pilih banyak objek di Outliner lewat cara lain yang sudah ada (belum diuji).
- **Layout Layout (dari pengguna, `1caead6`):** timeline tipis (ratio 0.87), viewport lebih lebar (ratio 0.82). Dikonfirmasi pengguna lewat screenshot (17:39 WIB).
- **Kejadian New Scene (17:39 WIB):** pengguna menekan New Scene dan model impor hilang. Ctrl+Z kemungkinan bisa mengembalikan, belum dicoba. Jika tidak bisa, impor ulang dari `rok_smk_v16.glb`.
- **Gambar acuan Blender (diterima):** gambar Layout (versi 3.2), Modeling (ada modifier Mirror dan Subdivision Surface), dan UV Editing (versi 3.4). Ukuran dari gambar 1 (1920 px): timeline sekitar 13% tinggi, kolom kanan sekitar 17 sampai 18% lebar, Outliner sekitar 33% tinggi kolom kanan. Header Blender: File, Edit, Render, Window, Help, lalu tab workspace (Layout, Modeling, Sculpting, UV Editing, dan seterusnya). Header 3D Viewport: mode, View, Select, Add, Object, lalu Global, pivot, snap, dan tombol tampilan.
- **API panel area (`AreaPanels`, versi 2):** `app_custom/12_area_panels.js` dan `split/PANEL_API.md`. Baris integrasi menu area ada di `14.js` (commit `88d8987`, dibuat pengguna). Belum dikonfirmasi bahwa "Panel uji" tampil di menu di HP.
- **Area resize tahap 1 (`11_area_resize.js`):** garis pemisah 14 px dan terlihat. Dikonfirmasi pengguna di HP (17:20 WIB): geser nyaman.
- **Yang masih berbeda dari Blender (screenshot HP 17:20 WIB):** header 3D Viewport belum punya menu View, Select, Add, Object. Properties di UV Editing sempit. Header lain belum disamakan.
- **Commit lokal `99a5fb9` (perbaikan pose rest di `08.js`) belum ada di GitHub.** Dicek 01 Des 2026, 18:05 WIB: `git cat-file` tidak menemukannya di remote. Belum bisa di-push dari sesi ini, dan `08.js` terlalu besar untuk konektor. Lihat tugas 1.
- **Bridge di HP:** dulu lewat tombol melayang, sekarang lewat Ctrl+E (menu Edge). Tes browser lulus.
- **Tombol P (Separate):** di bar keyboard. Lulus tes browser. Dikonfirmasi pengguna di HP (01 Des 2026).
- **Merge dan Merge Factor:** lulus 13 tes Node dan tes browser end-to-end. Dikonfirmasi pengguna di HP (01 Des 2026).
- **Rig FBX (permanen di `08.js`):** tulang tanpa bobot ikut ekspor, dedupe tulang saat impor. Tes ulang FBX dengan `rok_smk_v16.glb` lulus (64 objek, 48 armature). Pose rest (`99a5fb9`) belum di remote.
- **Panel opsi modular (`app_custom/00_oplast.js`):** dipakai untuk semua panel Adjust Last Operation. Panel Bridge memakai sistem ini.
- **Bar keyboard (`app_keys/01.js`):** tombol dikelompokkan. Menu Atur untuk memilih tombol. Tes UI lulus.
- **Tombol H dan Alt+H (`app_custom/09_hide_key.js`):** tes browser lulus (9 cek). Belum dites di HP.
- **Panel Move, Scale, Rotate (`06`, `08`, `07`):** tes browser lulus. Scale belum dikonfirmasi dari manual atau screenshot.
- **Safe Areas dan Show Sensor (`app_custom/02.js`):** tes browser lulus (14 cek). Show Sensor masih perkiraan, perlu screenshot Blender.
- **Nama GLB dan FBX:** underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor (menunggu keputusan pengguna).
- **Material FBX:** warna difus per mesh. Tekstur belum didukung.
- **Adjust Last Operation Select:** selesai (Ratio 0 sampai 1, F9).

## Rencana modelling (dari permintaan "gas semuanya", H sudah dikerjakan)
Urutan yang diusulkan. Setiap item butuh acuan manual Blender sebelum dikodekan.
1. **Shrink/Fatten (Alt-S, Edit Mode):** acuan manual sudah dibaca (aturan 6). Belum dikerjakan. Butuh `refreshWireAndVertHelpers` yang belum diekspos di `window.studio` (`app_main/14.js`, lewat git).
2. **Show Mist:** belum dicek acuan manual.
3. **Spin dan Screw:** belum dikerjakan. Butuh acuan manual untuk Axis, Steps, dan Angle.
4. **Dissolve dan Limited Dissolve:** belum dikerjakan. Perubahan topologi paling rumit.
5. **Decimate:** belum dikerjakan. Penting untuk HP dengan GPU lemah.

## Tugas berikutnya (urut)
1. **Pose rest (`99a5fb9`):** pengguna push dari perangkat yang punya git, atau kirim `git show 99a5fb9`. Jangan menebak baris yang diubah.
2. **Tes HP untuk header Outliner:** minta pengguna geser header dan cek bahwa +Parent, Unparent, CTRL sudah tidak tampil. Minta screenshot menu jenis area (untuk memastikan "Panel uji" muncul).
3. **Tanya pengguna soal Ctrl+Z setelah New Scene.** Apakah sudah dicoba, dan apakah model kembali. Jika tidak, impor ulang.
4. **Samakan header 3D Viewport dengan Blender (View, Select, Add, Object):** sesuai gambar Blender. Perlu baca markup header viewport dulu (kemungkinan di `template.html`, file besar, jadi perubahannya lewat CSS atau lewat git). Dikerjakan setelah pengguna setuju.
5. **Samakan header lain satu per satu** (Timeline, UV Editor, Properties, Outliner) sesuai gambar Blender. Dikerjakan bertahap dengan persetujuan pengguna.
6. **Lebar area UV Editing** sesuai gambar Blender 3. Dikerjakan setelah pengguna setuju.
7. Bridge sesuai Blender (menunggu screenshot Blender untuk Blend Path, Blend Surface, Profile).
8. Rencana modelling di atas: Shrink/Fatten, Spin/Screw, Decimate, lalu tekstur dan UV untuk aset PSX.
9. **Ekspor data modeling (belum diverifikasi):** hasil Bridge dan Merge tersimpan karena ekspor menulis geometri yang tampil. Belum dipastikan apakah modifier ikut diekspor sebagai hasil terapan. Tes yang diusulkan: buat Bridge dan modifier, ekspor FBX dan GLB, impor ulang, cek hasilnya. Butuh persetujuan pengguna.

## Riwayat patch FBX
Patch sudah dipindah ke `08.js` dan dihapus dari `build.py`. Tidak ada patch sementara lagi. Diverifikasi 01 Desember 2026, 18:05 WIB: `boneByName` ada di `08.js`, `build.py` tanpa `PATCHES`.

## Referensi (dibaca hanya kalau dibutuhkan)
- `HANDOFF_UPDATE.md`: catatan lengkap, termasuk jebakan teknis dan daftar tes.
- `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`: detail tugas masing-masing.
- `split/PANEL_API.md`: cara menambah dan mengatur panel lewat `AreaPanels`.

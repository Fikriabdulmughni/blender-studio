# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

File ini untuk AI berikutnya. Isinya singkat, dibagi per topik. Baca bagian yang kamu perlukan saja.

## 1. Basis proyek
- Basis resmi sekarang adalah folder `split/` (source modular).
- `blender_studio.html` di root repo adalah hasil build dari `split/`. Jangan edit file HTML itu langsung.
- Build: `cd split && python3 build.py ../blender_studio.html`
- Hasil build yang sudah diverifikasi: md5 `fe40d968eda18faa9eab4ba81b419c96`, 1875049 byte.

## 2. Tiga file inti
Ini yang diminta pengguna untuk diserahkan saat kuota hampir habis:
1. `split/` (source modular: template.html, blocks/, build.py, README.md)
2. `tests/` (skrip tes dari sesi lain)
3. `HANDOFF.md` (catatan serah terima dan prosedur cepat)

Saat pengguna minta "kirim 3 file inti", ikuti prosedur di `HANDOFF.md` bagian PERINTAH CEPAT.

## 3. Aturan kerja dari pengguna (wajib)
- **Commit dan push otomatis** setiap ada perubahan. Pengguna tidak perlu meminta.
- **Setiap commit dan push WAJIB juga memperbarui bagian 10 file ini.** Tidak ada pengecualian.
- **Tes hanya dijalankan setelah pengguna setuju.** Jangan jalankan tes sendiri.
- **Hemat token.** Jangan baca blok `vendor_*` kecuali benar-benar perlu. Jangan kirim HTML utuh kecuali diminta.
- Jawab dalam bahasa Indonesia yang sederhana.

## 3b. Aturan jeda dan kuota
Pengguna TIDAK bisa melihat sisa token. Peringatan kuota dari sistem kadang muncul (sekitar 90%), kadang tidak. Karena itu jangan bergantung pada angka token.
1. **Peringatan kuota dari sistem jadi patokan utama.** Begitu muncul, berhenti, simpan kondisi, dan tulis masalah yang belum selesai di bagian 10 untuk sesi berikutnya.
2. **Sebelum operasi besar, simpan dulu.** Operasi yang mengirim atau membangun file besar (misalnya `split/blocks/app_main/14.js` atau build `blender_studio.html`) didahului catatan status singkat di bagian 10.
3. **Tes yang lama dan boros ditanyakan dulu.** Sebutkan perkiraan biayanya, lalu tunggu jawaban pengguna.
4. **Tanpa peringatan, kerjakan langkah kecil.** Setiap langkah dibuat kecil dan bisa berhenti kapan saja.
5. **Jeda bukan kegagalan.** Berhenti dengan rapi lebih baik daripada memaksakan langkah besar yang bisa putus di tengah.

## 4. Cara mengedit
- Perubahan fitur baru ditulis di `split/blocks/app_custom/` lalu di-build.
- Perubahan pada blok inti (`app_main`, `app_keys`, dan lainnya) hanya bila perlu. Cek dulu dengan membaca `split/README.md`.
- Setelah mengedit, build ulang, lalu commit dan push. Jangan commit file yang tidak berubah.
- **Jangan menulis ulang file besar dari potongan.** Ambil file utuh dulu, periksa awal dan akhirnya, baru ubah.

## 5. Status fitur
- Sudah ada di basis: Data Kamera, DOF (di Camera View dan render), frame Camera View mengikuti resolusi output, gizmo, rotasi urutan Euler Blender, memori scroll panel saat undo dan redo, scrub angka di seluruh aplikasi, Pivot, Select, panel keyboard, 3D Cursor.
- Belum selesai atau belum diverifikasi: lihat daftar lengkap di `HANDOFF.md` bagian STATUS TERAKHIR.

## 6. Yang belum dikerjakan (opsional, pilih sesuai permintaan pengguna)
- Bridge Edge Loops: fungsi inti ada di `split/blocks/app_custom/02_bridge.js` sebagai `window.PolyBridge` (`bridgeLoops`, `findSelectedLoops`), sudah diuji di Node. **Menu Edge > Bridge Edge Loops dan operasinya belum ada.** Langkah yang disarankan (untuk sesi dengan kuota cukup):
  1. Ambil `split/blocks/app_main/14.js` UTUH dari repo. Periksa awal file (harus ada kode awal, bukan potongan tengah) dan akhirnya (`});` penutup DOMContentLoaded).
  2. Di objek `window.studio`, tambahkan `getPoly` dan `syncPolyToGeometry` agar modul bisa mengubah mesh.
  3. Buat `split/blocks/app_custom/03_bridge_op.js` yang memanggil `PolyBridge` lalu `syncPolyToGeometry`.
  4. Build, commit, push. Tes hanya setelah pengguna setuju.
- Gizmo yang mirip Blender (perlu screenshot referensi dari pengguna).
- Safe Areas: sudah tampil sebagai overlay di Camera View (Action 3.5%, Title 10%). Belum dites di HP.
- Show Sensor: overlay sudah ada, tetapi kotak sensor masih berimpit dengan bingkai frame. Perlu screenshot referensi Blender.
- Background Images, Show Mist: masih tersimpan saja, belum berpengaruh.
- DOF Blades, Rotation, dan Ratio: masih tersimpan saja.
- Custom Properties: masih placeholder.
- Ortho di Camera View masih berupa pendekatan.
- Rig dan armature dari `.blend` belum didukung.
- Shortcut H (sembunyikan objek) belum ada fungsinya di app. Cek dulu sebelum menambahkan tombol.
- Perbaikan rig FBX (cluster untuk tulang tanpa bobot, dedupe tulang saat impor): belum ada di repo. Dokumen dari sesi lain yang mencatat perbaikan ini tidak sesuai dengan kode repo. Kerjakan ulang dari awal, dan tunda sampai pengguna setuju.
- Bagian 10 berisi status terbaru; daftar pekerjaan ada di sini.

## 7. Catatan repo
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
- Sebelum menyatakan "belum dipush", cek dulu dengan `git rev-list --count @{u}..HEAD`.
- Prompt untuk sesi AI berikutnya: `PROMPT_SESI_BERIKUTNYA.md` (dipakai ulang tanpa perubahan).

## 8. Jika pengguna hanya memberi tiga zip (tanpa akses repo)
1. Ekstrak tiap zip ke folder baru yang kosong, misalnya `incoming/split`, `incoming/tests`, `incoming/handoff`.
2. Pastikan repo bisa diakses dengan `add_repo` (`Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`). Jika gagal, beri tahu pengguna dan minta akses.
3. Salin isi zip split ke `split/` di repo, salin tests ke `tests/`, dan salin HANDOFF.md ke root. Jika berisi perubahan dibanding repo, gabungkan dengan hati-hati.
4. Bangun ulang `blender_studio.html`, lalu commit dan push otomatis sesuai aturan di bagian 3.
5. Jangan jalankan tes. Jangan kirim HTML utuh kecuali diminta.

## 9. Aturan otomatis: setiap kali pengguna minta "3 file inti"
1. Perbarui bagian "STATUS TERAKHIR" di `HANDOFF.md` dengan apa yang sudah dan belum selesai. Tulis tanggal dan jam (WIB) saat update.
2. Perbarui bagian 5 dan 6 di file ini agar sesuai dengan status terbaru.
3. Build: `cd split && python3 build.py ../blender_studio.html`, lalu cek sintaks JS hasil build.
4. Commit dan push otomatis (lihat bagian 3).
5. Kirim tiga file inti ke pengguna dengan SendUserFile: `HANDOFF.md`, `blender_studio_split.zip`, `blender_studio_tests.zip`.

## 10. Status terbaru (diperbarui 02 Des 2026, 01:30 WIB)
- Sesi ini mengikuti `PROMPT_SESI_BERIKUTNYA.md`, lalu atas perintah pengguna "seperti Blender" menyimpang di satu poin (lihat di bawah).
- Langkah 1 (e95131a): `getPoly` dan `syncPolyToGeometry` diekspos lewat `window.studio`.
- Langkah 2 dan 3 (a9c1035): operasi `bridge` di `polyExtraOp` (`app_main/04.js`), daftar op di `06.js`, tombol "Bridge Edge Loops" di bar edit mode (`template.html`), setelah Loop Cut.
- Bridge seperti Blender (d38462a): `app_custom/02_bridge.js` untuk jumlah titik berbeda (segitiga, metode zipper), Number of Cuts, Interpolation (Linear dan Smooth), Reverse, Twist. Pesan "dua loop harus punya jumlah titik sama" DIHAPUS. Itu menyimpang dari prompt sesi, sesuai perintah pengguna "seperti Blender".
- Commit ini: panel opsi "Bridge Edge Loops" (`app_custom/03_bridge_panel.js`, `window.BridgePanel`). Muncul setelah bridge dijalankan. Perubahan nilai mengembalikan mesh ke kondisi sebelum bridge (snapshot), lalu menjalankan ulang bridge. Panel tertutup otomatis kalau mesh berubah karena operasi lain atau undo. Nilai terakhir disimpan di `state.bridgeOpts`.
- Commit ini juga: vertex hasil interpolasi mewarisi bobot skin dari dua titik asal (lewat parent di `addVertex`), supaya bridge di mesh ber-skin tidak kehilangan bobot.
- Yang belum ada:
  - Smoothness dan Remove Faces dari Blender.
  - Menu Edge di menu atas (pengguna memilih tombol di bar).
  - Interpolation hanya Linear dan Smooth. Pilihan lain di Blender belum dicek.
- Tes kecil browser (disetujui pengguna): panel Bridge pada Cube. Menemukan bug: bridge selalu menambah satu lapisan ekstra (K minimal 2). Sudah diperbaiki di commit ini. Tes ulang dijalankan setelah perbaikan.
- Belum dites: sisa perilaku Bridge (lihat di bawah). Perilaku belum dicocokkan dengan Blender sungguhan. Tes harus disetujui pengguna dulu.
- Temuan GLB (belum masuk repo): segitiga luas nol (48 di `hair_blonde`) hilang di `PL.PolyMesh.fromTriangleSoup` (`app_polylib`). Perbaikan sudah diuji di Node dan mengembalikan 2280 segitiga. Perlu diterapkan ke repo.
- Temuan GLB kedua (belum diperbaiki): export membuat satu skin per mesh, sehingga 3 skin. File asli punya 2 skin yang dipakai bersama (`Object_7` dan `hair_blonde` memakai skin 1). Blender memakai satu skin per armature.
- Koreksi: sebelumnya tertulis `hair_blonde` tidak punya skin di file asli. Itu salah. Node `hair_blonde` memakai skin 1.
- Tes yang sudah dijalankan (disetujui pengguna): diagnosa segitiga setelah impor (baca state saja), uji `fromTriangleSoup` di Node, dan uji fungsi bridge di Node (dua persegi menghasilkan 4 quad).
- Import/export: glTF dengan file pendamping sudah diperbaiki (93c74b6). Ekspor FBX dan round-trip impor berjalan.
- Selesai: nama objek FBX asli dikembalikan saat impor (7bd5270); round-trip FBX diuji (nama, vertex, transform sama).
- Selesai, belum dites di browser: DOF Blades/Rotation/Ratio memengaruhi bokeh (b21475e); Separate mode edit P: By Selection, By Loose Parts, By Material (ad52bcf).
- Selesai, belum dites di HP: menu Import sekarang satu item "Import ›" yang dilipat (bfd882c). Overlay Safe Areas dan Show Sensor (bed24d4).
- Fokus saat ini: modelling dan shortcut seperti Blender. Semua fitur harus sesuai perilaku Blender.
- Belum dikerjakan: lihat bagian 6.

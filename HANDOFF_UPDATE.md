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
- **Setiap commit dan push WAJIB juga memperbarui bagian 10 file ini.** Tidak ada pengecualian. Jika commit berikutnya belum sempat memperbarui, itu pelanggaran aturan.
- **Tes hanya dijalankan setelah pengguna setuju.** Jangan jalankan tes sendiri.
- **Hemat token.** Jangan baca blok `vendor_*` kecuali benar-benar perlu. Jangan kirim HTML utuh kecuali diminta.
- Jawab dalam bahasa Indonesia yang sederhana.

## 3b. Aturan jeda dan kuota
Pengguna TIDAK bisa melihat sisa token. Peringatan kuota dari sistem kadang muncul (sekitar 90%), kadang tidak. Karena itu jangan bergantung pada angka token.
1. **Peringatan kuota dari sistem jadi patokan utama.** Begitu muncul, berhenti, simpan kondisi, dan tulis masalah yang belum selesai di bagian 10 untuk sesi berikutnya.
2. **Sebelum operasi besar, simpan dulu.** Operasi yang mengirim atau membangun file besar (misalnya `split/blocks/app_polylib/01.js` atau build `blender_studio.html`) didahului catatan status singkat di bagian 10. Kalau sesi terputus, pekerjaan tidak hilang.
3. **Tes yang lama dan boros ditanyakan dulu.** Sebutkan perkiraan biayanya, lalu tunggu jawaban pengguna. Tes baru dijalankan kalau pengguna setuju dan tidak ada peringatan kuota.
4. **Tanpa peringatan, kerjakan langkah kecil.** Setiap langkah dibuat kecil dan bisa berhenti kapan saja, supaya tidak ada yang setengah jadi.
5. **Jeda bukan kegagalan.** Berhenti dengan rapi lebih baik daripada memaksakan langkah besar yang bisa putus di tengah.

## 4. Cara mengedit
- Perubahan fitur baru ditulis di `split/blocks/app_custom/` lalu di-build.
- Perubahan pada blok inti (`app_main`, `app_keys`, dan lainnya) hanya bila perlu. Cek dulu dengan membaca `split/README.md`.
- Setelah mengedit, build ulang, lalu commit dan push. Jangan commit file yang tidak berubah.

## 5. Status fitur
- Sudah ada di basis: Data Kamera, DOF (di Camera View dan render), frame Camera View mengikuti resolusi output, gizmo, rotasi urutan Euler Blender, memori scroll panel saat undo dan redo, scrub angka di seluruh aplikasi, Pivot, Select, panel keyboard, 3D Cursor.
- Belum selesai atau belum diverifikasi: lihat daftar lengkap di `HANDOFF.md` bagian STATUS TERAKHIR.

## 6. Yang belum dikerjakan (opsional, pilih sesuai permintaan pengguna)
- Gizmo yang mirip Blender (perlu screenshot referensi dari pengguna).
- Safe Areas: sudah tampil sebagai overlay di Camera View (Action 3.5%, Title 10%). Belum dites di HP.
- Show Sensor: overlay sudah ada, tetapi kotak sensor masih berimpit dengan bingkai frame. Perlu screenshot referensi Blender untuk perilaku yang benar.
- Background Images, Show Mist: masih tersimpan saja, belum berpengaruh.
- DOF Blades, Rotation, dan Ratio: masih tersimpan saja.
- Custom Properties: masih placeholder.
- Ortho di Camera View masih berupa pendekatan.
- Rig dan armature dari `.blend` belum didukung.
- Shortcut H (sembunyikan objek) belum ada fungsinya di app. Cek dulu sebelum menambahkan tombol.
- Bridge Edge Loops: fungsi inti ada di `split/blocks/app_custom/02_bridge.js` sebagai `window.PolyBridge` (bridgeLoops, findSelectedLoops), sudah diuji di Node. Belum ada menu Edge > Bridge Edge Loops dan operasi di `app_main`, dan belum di-build. Langkah berikutnya (butuh persetujuan pengguna karena boros token): tambah operasi di `app_main` dan pemanggilan `syncPolyToGeometry`, lalu build dan commit.
- Perbaikan rig FBX (cluster untuk tulang tanpa bobot, dedupe tulang saat impor): belum ada di repo. Dokumen dari sesi lain yang mencatat perbaikan ini tidak sesuai dengan kode repo. Kerjakan ulang dari awal, dan tunda sampai pengguna setuju.
- Bagian 10 berisi status terbaru; daftar pekerjaan ada di sini.

## 7. Catatan repo
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
- Config fetch remote sudah ditambahkan untuk branch ini, jadi upstream bisa dibaca dengan benar.
- Sebelum menyatakan "belum dipush", cek dulu dengan `git rev-list --count @{u}..HEAD`.
- Prompt untuk sesi AI berikutnya: `PROMPT_SESI_BERIKUTNYA.md` (dipakai ulang tanpa perubahan).

## 8. Jika pengguna hanya memberi tiga zip (tanpa akses repo)
1. Ekstrak tiap zip ke folder baru yang kosong, misalnya `incoming/split`, `incoming/tests`, `incoming/handoff`.
2. Pastikan repo bisa diakses dengan `add_repo` (`Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`). Jika gagal, beri tahu pengguna dan minta akses.
3. Salin isi zip split ke `split/` di repo, salin tests ke `tests/`, dan salin HANDOFF.md ke root. Jika berisi perubahan dibanding repo, gabungkan dengan hati-hati.
4. Bangun ulang `blender_studio.html`, lalu commit dan push otomatis sesuai aturan di bagian 3.
5. Jangan jalankan tes. Jangan kirim HTML utuh kecuali diminta.

## 9. Aturan otomatis: setiap kali pengguna minta "3 file inti"
Pengguna tidak ingin mengingatkan lagi. Jadi setiap kali ia minta 3 file inti (atau kalimat serupa), lakukan semua langkah ini tanpa bertanya:
1. Perbarui bagian "STATUS TERAKHIR" di `HANDOFF.md` dengan apa yang sudah dan belum selesai. Tulis tanggal dan jam (WIB) saat update, daftar fitur, dan bug yang sudah diperbaiki.
2. Perbarui bagian 5 dan 6 di file ini agar sesuai dengan status terbaru.
3. Build: `cd split && python3 build.py ../blender_studio.html`, lalu cek sintaks JS hasil build.
4. Commit dan push otomatis (lihat bagian 3). Pesan commit menjelaskan perubahan status.
5. Kirim tiga file inti ke pengguna dengan SendUserFile: `HANDOFF.md`, `blender_studio_split.zip`, `blender_studio_tests.zip`. Zip dibuat ulang dari folder `split/` dan `tests/`.

## 10. Status terbaru (diperbarui 01 Des 2026, 20:20 WIB)
- Commit `0882841`: aturan jeda dan kuota ditambahkan ke bagian 3b.
- Commit `1a9b29e`: prompt sesi berikutnya disimpan sebagai `PROMPT_SESI_BERIKUTNYA.md`.
- Commit `3d8f2ec`: setiap commit dan push wajib memperbarui bagian 10.
- Commit ini: modul `split/blocks/app_custom/02_bridge.js` (window.PolyBridge: bridgeLoops, findSelectedLoops) ditambahkan. Belum ada menu dan operasi di app_main, dan belum di-build. Pengguna setuju langkah kecil ini saja.
- Tidak ada tes yang dijalankan di sesi ini.
- Import/export: glTF dengan file pendamping sudah diperbaiki (93c74b6). Ekspor FBX dan round-trip impor berjalan.
- Selesai: nama objek FBX asli dikembalikan saat impor (7bd5270); round-trip FBX diuji (nama, vertex, transform sama).
- Selesai, belum dites di browser: DOF Blades/Rotation/Ratio memengaruhi bokeh (b21475e); Separate mode edit P: By Selection, By Loose Parts, By Material (ad52bcf).
- Fokus saat ini: modelling dan shortcut seperti Blender. Semua fitur harus sesuai perilaku Blender.
- Selesai dan sudah dicek: panel Select (Random, Pattern, More/Less) muncul dan bisa diubah; Set Origin lengkap (Geometry to Origin, Origin to Geometry, Origin to 3D Cursor, Center of Mass Surface/Volume); menu klik kanan objek hanya berisi item Blender dengan submenu Set Origin; outline kuning ikut bergeser; titik origin untuk objek terpilih; bar keyboard dirapikan; Shift+D di grup Objek; Ctrl+J dan Ctrl+A ada di bar keyboard.
- Tes kecil: Set Origin (lima operasi) dan tombol Ctrl+A dari bar sudah dicek di Chrome desktop. Tes tampilan HP belum.
- Belum dikerjakan: lihat bagian 6.

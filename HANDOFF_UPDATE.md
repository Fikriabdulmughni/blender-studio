# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

File ini untuk AI berikutnya. Isinya singkat, dibagi per topik. Baca bagian yang kamu perlukan saja.

## 1. Basis proyek
- Basis resmi sekarang adalah folder `split/` (source modular).
- `blender_studio.html` di root repo adalah hasil build dari `split/`. Jangan edit file HTML itu langsung.
- Build: `cd split && python3 build.py ../blender_studio.html`
- Hasil build yang sudah diverifikasi: md5 `8854289f3549fba32444268b1b10a4cb`, 1945612 byte (lihat `build-info.txt`).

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
- **Tata letak UV Editing mirip Blender:** modul `split/blocks/app_custom/10_uv_layout.js` menambahkan header menu (View, Select, Image, UV) di atas UV Editor dan menyembunyikan grid tombol UV. Aksi memanggil tombol yang sudah ada lewat teksnya. Belum diuji di browser, dan belum ada sidebar N-panel atau menu di 3D Viewport. Belum di-build.
- **Fitur UV yang belum ada (dibanding Blender):** Unwrap sungguhan (Smart UV yang ada hanya proyeksi sederhana), Pack Islands, Average Islands Scale, mode Edge di UV Editor, Pin, Stitch, Snap dan Pivot untuk UV, panel sidebar UV (koordinat dan dimensi), dan shortcut gaya Blender.
- Bridge Edge Loops: fungsi inti ada di `split/blocks/app_custom/02_bridge.js` sebagai `window.PolyBridge` (`bridgeLoops`, `findSelectedLoops`), sudah diuji di Node. Menu Edge > Bridge Edge Loops dan operasinya belum ada. Jalur yang disarankan: ambil `split/blocks/app_main/14.js` UTUH dari repo, tambahkan `getPoly` dan `syncPolyToGeometry` ke `window.studio`, buat `03_bridge_op.js`, lalu build dan push. Tes hanya setelah pengguna setuju.
- Gizmo yang mirip Blender (perlu screenshot referensi dari pengguna).
- Safe Areas: sudah tampil sebagai overlay di Camera View (Action 3.5%, Title 10%). Belum dites di HP.
- Show Sensor: overlay sudah ada, tetapi kotak sensor masih berimpit dengan bingkai frame. Perlu screenshot referensi Blender.
- Background Images, Show Mist: masih tersimpan saja, belum berpengaruh.
- DOF Blades, Rotation, dan Ratio: masih tersimpan saja.
- Custom Properties: masih placeholder.
- Ortho di Camera View masih berupa pendekatan.
- Rig dan armature dari `.blend` belum didukung.
- Shortcut H (sembunyikan objek) sudah ada untuk Object Mode. Belum dites di HP.
- Perbaikan rig FBX (cluster untuk tulang tanpa bobot, dedupe tulang saat impor): sudah permanen di `08.js`. Perbaikan pose rest (`99a5fb9`) belum ada di remote.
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

## 10. Status terbaru (diperbarui Selasa, 01 Desember 2026, 17:10 WIB)
- Commit `0882841`: aturan jeda dan kuota ditambahkan ke bagian 3b.
- Commit `1a9b29e`: prompt sesi berikutnya disimpan sebagai `PROMPT_SESI_BERIKUTNYA.md`.
- Commit `3d8f2ec`: setiap commit dan push wajib memperbarui bagian 10.
- Commit `5cdb11b`: modul `split/blocks/app_custom/02_bridge.js` (`window.PolyBridge`) ditambahkan.
- Commit `01b8de5`: bagian 6 dan 10 diperbarui (jalur B untuk menu Bridge, temuan `14.js` tidak utuh).
- Commit ini: modul `split/blocks/app_custom/10_uv_layout.js` ditambahkan (menu header UV dan sembunyikan grid tombol UV). Belum diuji di browser. Pengguna meminta tata letak UV seperti Blender asli, dan memberi kebebasan memilih cara.
- Tidak ada tes yang dijalankan di sesi ini.
- Tugas berikutnya (urut): 1) pengguna mencoba `10_uv_layout` setelah build; 2) menu Edge Bridge (jalur B); 3) sidebar N-panel dan header 3D Viewport mengikuti Blender; 4) fitur UV yang belum ada (lihat bagian 6).

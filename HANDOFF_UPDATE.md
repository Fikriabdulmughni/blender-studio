# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

File ini untuk AI berikutnya. Isinya singkat, dibagi per topik. Baca bagian yang kamu perlukan saja.

## 1. Basis proyek
- Basis resmi sekarang adalah folder `split/` (source modular).
- `blender_studio.html` di root repo adalah hasil build dari `split/`. Jangan edit file HTML itu langsung.
- Build: `cd split && python3 build.py ../blender_studio.html`
- Build otomatis oleh GitHub Actions (lihat `build-info.txt`). Build terakhir yang tercatat: commit `88d8987`, md5 `92d229bdd992b4812f0f6c15d0aaab74`, 1954723 byte.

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
- Jawab dalam bahasa Indonesia yang sederhana. Pengguna bukan programmer.

## 3b. Aturan jeda dan kuota
Pengguna TIDAK bisa melihat sisa token. Peringatan kuota dari sistem kadang muncul (sekitar 90%), kadang tidak. Karena itu jangan bergantung pada angka token.
1. **Peringatan kuota dari sistem jadi patokan utama.** Begitu muncul, berhenti, simpan kondisi, dan tulis masalah yang belum selesai di bagian 10 untuk sesi berikutnya.
2. **Sebelum operasi besar, simpan dulu.** Operasi yang mengirim atau membangun file besar (misalnya `split/blocks/app_main/14.js` atau build `blender_studio.html`) didahului catatan status singkat di bagian 10.
3. **Tes yang lama dan boros ditanyakan dulu.** Sebutkan perkiraan biayanya, lalu tunggu jawaban pengguna.
4. **Tanpa peringatan, kerjakan langkah kecil.** Setiap langkah dibuat kecil dan bisa berhenti kapan saja.
5. **Jeda bukan kegagalan.** Berhenti dengan rapi lebih baik daripada memaksakan langkah besar yang bisa putus di tengah.

## 4. Cara mengedit
- Perubahan fitur baru ditulis di `split/blocks/app_custom/` lalu di-build.
- Perubahan pada blok inti (`app_main`, `app_keys`, dan lainnya) hanya bila perlu. Cek dulu dengan membaca `split/README.md` dan `split/INDEX.txt`.
- Setelah mengedit, build ulang, lalu commit dan push. Jangan commit file yang tidak berubah.
- **Jangan menulis ulang file besar dari potongan.** Ambil file utuh dulu, periksa awal dan akhirnya, baru ubah.
- **File besar (di atas sekitar 20 KB)** hanya lewat git dari perangkat yang punya kredensial, atau edit langsung di GitHub oleh pengguna. `14.js` (sekitar 64 KB) dan `08.js` termasuk.

## 5. Status fitur
- Sudah ada di basis: Data Kamera, DOF (di Camera View dan render), frame Camera View mengikuti resolusi output, gizmo, rotasi urutan Euler Blender, memori scroll panel saat undo dan redo, scrub angka di seluruh aplikasi, Pivot, Select, panel keyboard, 3D Cursor.
- Belum selesai atau belum diverifikasi: lihat daftar lengkap di `PROMPT_SESI_BERIKUTNYA.md` bagian Status.

## 6. Yang belum dikerjakan (opsional, pilih sesuai permintaan pengguna)
- **API panel area (`AreaPanels`, versi 2):** modul `split/blocks/app_custom/12_area_panels.js`, dokumentasi `split/PANEL_API.md`. Baris integrasi menu area sudah ada di `app_main/14.js` (commit `88d8987`). Belum dikonfirmasi bahwa "Panel uji" tampil di menu di HP. Tes browser versi 2 belum dijalankan.
- **Area resize:** tahap 1 sudah ada (`app_custom/11_area_resize.js`): garis pemisah 14 px dan terlihat. Dikonfirmasi pengguna di HP (17:20 WIB): geser nyaman. Tahap 2 (split dan join dari sudut) belum ada. Butuh perubahan model layout di `app_main` (`renderAreas`, `buildAreaDom`, `areaLayout`) dan persetujuan pengguna.
- **Layout dan header belum sama dengan Blender (screenshot HP 17:20 WIB):** Outliner di Layout terpotong ("+Parent", "Unparent", "CTRL" menumpuk). Timeline di Layout terlalu besar. Properties di UV Editing terlalu sempit. Header 3D Viewport belum punya menu View, Select, Add, Object. Acuan: screenshot Blender asli dari pengguna, belum diterima.
- **Tata letak UV Editing mirip Blender:** modul `split/blocks/app_custom/10_uv_layout.js` (commit `2927bd8`). Sudah dicoba di HP (screenshot 01 Des 2026, 16:07 WIB): menu View, Select, Image, UV muncul di atas UV Editor, dan grid tombol besar hilang. Masih ada masalah lebar: UV Editor kadang melebar dan 3D Viewport mengecil, dan menu bisa menumpuk ke bawah saat panel sempit. Ini ditangani bersama layout di atas.
- **Fitur UV yang belum ada (dibanding Blender):** Unwrap sungguhan (Smart UV yang ada hanya proyeksi sederhana), Pack Islands, Average Islands Scale, mode Edge di UV Editor, Pin, Stitch, Snap dan Pivot untuk UV, panel sidebar UV, dan shortcut gaya Blender.
- Gizmo yang mirip Blender (perlu screenshot referensi dari pengguna).
- Safe Areas: sudah tampil sebagai overlay di Camera View (Action 5%, Title 10%). Belum dites di HP.
- Show Sensor: overlay sudah ada, tetapi kotak sensor masih berimpit dengan bingkai frame. Perlu screenshot referensi Blender.
- Background Images, Show Mist: masih tersimpan saja, belum berpengaruh.
- DOF Blades, Rotation, dan Ratio: tersimpan di data kamera. Efek visual belum diverifikasi.
- Custom Properties: masih placeholder.
- Ortho di Camera View masih berupa pendekatan.
- Rig dan armature dari `.blend` belum didukung.
- Shortcut H (sembunyikan objek) sudah ada untuk Object Mode. Belum dites di HP.
- Perbaikan rig FBX (cluster untuk tulang tanpa bobot, dedupe tulang saat impor): sudah permanen di `08.js`. Perbaikan pose rest (`99a5fb9`) belum ada di remote.
- Bagian 10 berisi status terbaru; daftar pekerjaan ada di sini.

## 7. Catatan repo
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
- Sebelum menyatakan "belum dipush", cek dulu dengan `git rev-list --count @{u}..HEAD`.
- Prompt untuk sesi AI berikutnya: `PROMPT_SESI_BERIKUTNYA.md`. Di sana ada HEAD, status, dan tugas berikutnya.

## 8. Jika pengguna hanya memberi tiga zip (tanpa akses repo)
1. Ekstrak tiap zip ke folder baru yang kosong, misalnya `incoming/split`, `incoming/tests`, `incoming/handoff`.
2. Pastikan repo bisa diakses. Jika tidak, beri tahu pengguna dan minta akses.
3. Salin isi zip split ke `split/` di repo, salin tests ke `tests/`, dan salin HANDOFF.md ke root. Jika berisi perubahan dibanding repo, gabungkan dengan hati-hati.
4. Bangun ulang `blender_studio.html`, lalu commit dan push otomatis sesuai aturan di bagian 3.
5. Jangan jalankan tes. Jangan kirim HTML utuh kecuali diminta.

## 9. Aturan otomatis: setiap kali pengguna minta "3 file inti"
1. Perbarui bagian "STATUS TERAKHIR" di `HANDOFF.md` dengan apa yang sudah dan belum selesai. Tulis tanggal dan jam (WIB) saat update.
2. Perbarui bagian 5 dan 6 di file ini agar sesuai dengan status terbaru.
3. Build: `cd split && python3 build.py ../blender_studio.html`, lalu cek sintaks JS hasil build.
4. Commit dan push otomatis (lihat bagian 3).
5. Kirim tiga file inti ke pengguna dengan SendUserFile: `HANDOFF.md`, `blender_studio_split.zip`, `blender_studio_tests.zip`.

## 10. Status terbaru (diperbarui Selasa, 01 Desember 2026, 17:23 WIB)
- **Update 14.js oleh pengguna (`88d8987`, sekitar 17:12 WIB):** baris integrasi `AreaPanels` masuk ke `app_main/14.js` lewat GitHub web. Build otomatis dari commit itu lulus sintaks (`1838886` mencatat build ini). Belum dikonfirmasi apakah "Panel uji" tampil di menu area di HP.
- **Konfirmasi pengguna di HP (17:20 WIB):** geser garis pemisah area nyaman dipakai. UI belum sama dengan Blender: Outliner di Layout terpotong, Timeline terlalu besar, Properties di UV Editing sempit, header 3D Viewport belum punya menu View, Select, Add, Object.
- **AreaPanels versi 2 (`f253101`, 17:03 WIB):** setiap panel punya satu wadah tetap, dan `areaTypeEntries()` mengembalikan wadah itu. Tes logika di Node (7 cek) lulus. Belum dites di browser.
- **Tes browser sebelumnya (disetujui pengguna, 01 Desember 2026, 16:55 WIB):**
  - API `AreaPanels` versi 1: 10 cek lulus. Tidak ada error di halaman.
  - Area resize desktop: lulus. Garis 14 px. Geser 120 px mengubah area kiri 912 -> 1027 px dan kanan 354 -> 239 px. Rasio tersimpan di `studioAreaLayout.v3`. Tidak ada error.
- **Area resize tahap 1 (`2e18b3c`, 16:37 WIB):** `app_custom/11_area_resize.js`.
- **Sesi prompt (Selasa, 01 Desember 2026, 16:22 WIB):** prompt dibaca dan diikuti. Tugas 1 (pose rest, `99a5fb9`) belum bisa dari sesi ini.
- Tugas 2 (tes HP H/Alt+H, Safe Areas, menu area "Panel uji", screenshot Show Sensor dan Blender) menunggu pengguna.
- Tugas 4 (Shrink/Fatten dan seterusnya): acuan manual sudah ada di prompt (aturan 6). Yang menghambat adalah `refreshWireAndVertHelpers` yang belum diekspos di `window.studio` (`app_main/14.js`, file besar: lewat git).
- Commit `0882841`: aturan jeda dan kuota ditambahkan ke bagian 3b.
- Commit `1a9b29e`: prompt sesi berikutnya disimpan sebagai `PROMPT_SESI_BERIKUTNYA.md`.
- Commit `3d8f2ec`: setiap commit dan push wajib memperbarui bagian 10.
- Commit `5cdb11b`: modul `split/blocks/app_custom/02_bridge.js` (`window.PolyBridge`) ditambahkan.
- Commit `01b8de5`: bagian 6 dan 10 diperbarui (jalur B untuk menu Bridge, temuan `14.js` tidak utuh).
- Commit `2927bd8`: modul `split/blocks/app_custom/10_uv_layout.js` ditambahkan (menu header UV, grid tombol UV disembunyikan).
- **Hasil uji HP (screenshot 01 Des 2026, 16:07 WIB, build dari `blender_studio.html`):** menu View, Select, Image, UV muncul di atas UV Editor, grid tombol UV hilang. Masih bermasalah: lebar UV Editor dan 3D Viewport berubah-ubah, dan menu menumpuk ke bawah saat panel sempit.
- Tidak ada tes lain yang dijalankan di sesi ini.

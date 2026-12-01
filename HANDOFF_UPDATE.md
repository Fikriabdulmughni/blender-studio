# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

File ini untuk AI berikutnya. Isinya singkat, dibagi per topik. Baca bagian yang kamu perlukan saja.

## 1. Basis proyek
- Basis resmi sekarang adalah folder `split/` (source modular).
- `blender_studio.html` di root repo adalah hasil build dari `split/`. Jangan edit file HTML itu langsung.
- Build: `cd split && python3 build.py ../blender_studio.html`
- Build otomatis oleh GitHub Actions (lihat `build-info.txt`). Build terakhir yang tercatat: commit `41de980`, md5 `28b5b4cbf8b2a3541959e57ca7759345`.

## 2. Tiga file inti
Ini yang diminta pengguna untuk diserahkan saat kuota hampir habis:
1. `split/` (source modular: template.html, blocks/, build.py, README.md)
2. `tests/` (skrip tes dari sesi lain)
3. `HANDOFF.md` (catatan serah terima dan prosedur cepat)

Saat pengguna minta "kirim 3 file inti", ikuti prosedur di `HANDOFF.md` bagian PERINTAH CEPAT.

## 3. Aturan kerja dari pengguna (wajib)
- **Commit dan push otomatis** setiap ada perubahan. Pengguna tidak perlu meminta.
- **Setiap commit dan push WAJIB juga memperbarui `STATUS.md` dan `RIWAYAT.md`.** Status tidak lagi ditulis di file ini (lihat bagian 10). Tidak ada pengecualian.
- **Tes hanya dijalankan setelah pengguna setuju.** Jangan jalankan tes sendiri.
- **Hemat token.** Jangan baca blok `vendor_*` kecuali benar-benar perlu. Jangan kirim HTML utuh kecuali diminta.
- Jawab dalam bahasa Indonesia yang sederhana. Pengguna bukan programmer.

## 3b. Aturan jeda dan kuota
Pengguna TIDAK bisa melihat sisa token. Peringatan kuota dari sistem kadang muncul (sekitar 90%), kadang tidak. Karena itu jangan bergantung pada angka token.
1. **Peringatan kuota dari sistem jadi patokan utama.** Begitu muncul, berhenti, simpan kondisi, dan tulis masalah yang belum selesai di `STATUS.md` untuk sesi berikutnya.
2. **Sebelum operasi besar, simpan dulu.** Operasi yang mengirim atau membangun file besar (misalnya `split/blocks/app_main/14.js` atau build `blender_studio.html`) didahului catatan status singkat di `STATUS.md`.
3. **Tes yang lama dan boros ditanyakan dulu.** Sebutkan perkiraan biayanya, lalu tunggu jawaban pengguna.
4. **Tanpa peringatan, kerjakan langkah kecil.** Setiap langkah dibuat kecil dan bisa berhenti kapan saja.
5. **Jeda bukan kegagalan.** Berhenti dengan rapi lebih baik daripada memaksakan langkah besar yang bisa putus di tengah.

## 4. Cara mengedit
- Perubahan fitur baru ditulis di `split/blocks/app_custom/` lalu di-build.
- Perubahan tampilan sebaiknya lewat CSS di `app_custom/`.
- Perubahan pada blok inti (`app_main`, `app_keys`, dan lainnya) hanya bila perlu. Cek dulu dengan membaca `split/README.md` dan `split/INDEX.txt`.
- Jangan menghapus elemen HTML yang kodenya masih memanggil id-nya. Sembunyikan lewat CSS.
- Setelah mengedit, build ulang, lalu commit dan push. Jangan commit file yang tidak berubah.
- **Jangan menulis ulang file besar dari potongan.** Ambil file utuh dulu, periksa awal dan akhirnya, baru ubah.
- **File besar (di atas sekitar 20 KB)** hanya lewat git dari perangkat yang punya kredensial, atau edit langsung di GitHub oleh pengguna. `14.js`, `08.js`, dan `template.html` termasuk.

## 5. Status fitur
- Sudah ada di basis: Data Kamera, DOF (di Camera View dan render), frame Camera View mengikuti resolusi output, gizmo, rotasi urutan Euler Blender, memori scroll panel saat undo dan redo, scrub angka di seluruh aplikasi, Pivot, Select, panel keyboard, 3D Cursor.
- Status lengkap, termasuk yang sudah dites dan yang menunggu pengguna: lihat `STATUS.md`.

## 6. Yang belum dikerjakan (opsional, pilih sesuai permintaan pengguna)
- Daftar lengkap ada di `STATUS.md`, bagian "Belum dikerjakan" dan "Sedang menunggu".
- Gizmo yang mirip Blender (perlu screenshot referensi dari pengguna).
- Rig dan armature dari `.blend` belum didukung.
- Bridge sesuai Blender: lihat `BRIDGE_TUGAS.md`.

## 7. Catatan repo
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
- Sebelum menyatakan "belum dipush", cek dulu dengan `git rev-list --count @{u}..HEAD`.
- Prompt untuk sesi AI berikutnya: `PROMPT_SESI_BERIKUTNYA.md`. Di sana ada cara membaca status, aturan kerja, dan tugas berikutnya.

## 8. Jika pengguna hanya memberi tiga zip (tanpa akses repo)
1. Ekstrak tiap zip ke folder baru yang kosong, misalnya `incoming/split`, `incoming/tests`, `incoming/handoff`.
2. Pastikan repo bisa diakses. Jika tidak, beri tahu pengguna dan minta akses.
3. Salin isi zip split ke `split/` di repo, salin tests ke `tests/`, dan salin HANDOFF.md ke root. Jika berisi perubahan dibanding repo, gabungkan dengan hati-hati.
4. Bangun ulang `blender_studio.html`, lalu commit dan push otomatis sesuai aturan di bagian 3.
5. Jangan jalankan tes. Jangan kirim HTML utuh kecuali diminta.

## 9. Aturan otomatis: setiap kali pengguna minta "3 file inti"
1. Perbarui `STATUS.md` dan `RIWAYAT.md` dengan apa yang sudah dan belum selesai. Tulis tanggal dan jam (WIB) saat update.
2. Build: `cd split && python3 build.py ../blender_studio.html`, lalu cek sintaks JS hasil build.
3. Commit dan push otomatis (lihat bagian 3).
4. Kirim tiga file inti ke pengguna dengan SendUserFile: `HANDOFF.md`, `blender_studio_split.zip`, `blender_studio_tests.zip`.

## 10. Status
Status tidak lagi ditulis di file ini, supaya tidak ada dua sumber yang bisa tidak sinkron:
- **`STATUS.md`**: apa yang sudah jadi, apa yang menunggu pengguna, dan apa yang belum dikerjakan.
- **`RIWAYAT.md`**: catatan per commit, dengan hari, tanggal, tahun, dan jam WIB.
- **`build-info.txt`**: hasil build otomatis terakhir (commit sumber, md5, tes).

Ketiganya dibaca lebih dulu daripada file ini. Lihat `PROMPT_SESI_BERIKUTNYA.md`.

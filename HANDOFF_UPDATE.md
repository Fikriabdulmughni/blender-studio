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
- **Tes hanya dijalankan setelah pengguna setuju.** Jangan jalankan tes sendiri.
- **Hemat token.** Jangan baca blok `vendor_*` kecuali benar-benar perlu. Jangan kirim HTML utuh kecuali diminta.
- Jawab dalam bahasa Indonesia yang sederhana.

## 4. Cara mengedit
- Perubahan fitur baru ditulis di `split/blocks/app_custom/` lalu di-build.
- Perubahan pada blok inti (`app_main`, `app_keys`, dan lainnya) hanya bila perlu. Cek dulu dengan membaca `split/README.md`.
- Setelah mengedit, build ulang, lalu commit dan push. Jangan commit file yang tidak berubah.

## 5. Status fitur
- Sudah ada di basis: Data Kamera, DOF (di Camera View dan render), frame Camera View mengikuti resolusi output, gizmo, rotasi urutan Euler Blender, memori scroll panel saat undo dan redo, scrub angka di seluruh aplikasi, Pivot, Select, panel keyboard, 3D Cursor.
- Belum selesai atau belum diverifikasi: lihat daftar lengkap di `HANDOFF.md` bagian STATUS TERAKHIR.

## 6. Yang belum dikerjakan (opsional, pilih sesuai permintaan pengguna)
- Gizmo yang mirip Blender (perlu screenshot referensi dari pengguna).
- Safe Areas, Background Images, Show Mist, Show Sensor: masih tersimpan saja, belum berpengaruh.
- DOF Blades, Rotation, dan Ratio: masih tersimpan saja.
- Custom Properties: masih placeholder.
- Ortho di Camera View masih berupa pendekatan.
- Rig dan armature dari `.blend` belum didukung.

## 7. Catatan repo
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
- Config fetch remote sudah ditambahkan untuk branch ini, jadi upstream bisa dibaca dengan benar.
- Sebelum menyatakan "belum dipush", cek dulu dengan `git rev-list --count @{u}..HEAD`.

## 8. Jika pengguna hanya memberi tiga zip (tanpa akses repo)
1. Ekstrak tiap zip ke folder baru yang kosong, misalnya `incoming/split`, `incoming/tests`, `incoming/handoff`.
2. Pastikan repo bisa diakses dengan `add_repo` (`Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`). Jika gagal, beri tahu pengguna dan minta akses.
3. Salin isi zip split ke `split/` di repo, salin tests ke `tests/`, dan salin HANDOFF.md ke root. Jika berisi perubahan dibanding repo, gabungkan dengan hati-hati.
4. Bangun ulang `blender_studio.html`, lalu commit dan push otomatis sesuai aturan di bagian 3.
5. Jangan jalankan tes. Jangan kirim HTML utuh kecuali diminta.

# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

File ini untuk AI berikutnya. Isinya singkat, dibagi per topik. Baca bagian yang kamu perlukan saja.

## 1. Basis proyek dan sumber status
- Basis resmi sekarang adalah folder `split/` (source modular).
- `blender_studio.html` di root repo adalah hasil build dari `split/`. Jangan edit file HTML itu langsung. Dibangun otomatis oleh GitHub Actions.
- Build lokal (hanya untuk pengecekan): `cd split && python3 build.py ../blender_studio.html`
- **Status fitur:** `STATUS.md`.
- **Riwayat perubahan:** `RIWAYAT_OTOMATIS.md` (dibuat otomatis dari `git log` setiap build, jangan diedit).
- **Info build:** `build-info.txt`.
- **Prompt untuk AI berikutnya:** `PROMPT_SESI_BERIKUTNYA.md`.

## 2. Tiga file inti
Ini yang diminta pengguna untuk diserahkan saat kuota hampir habis:
1. `split/` (source modular: template.html, blocks/, build.py, README.md, patches.json)
2. `tests/` (skrip tes)
3. `HANDOFF.md` (catatan serah terima dan prosedur cepat)

Saat pengguna minta "kirim 3 file inti", ikuti prosedur di `HANDOFF.md` bagian PERINTAH CEPAT. Jangan sertakan `blender_studio.html`, karena sudah dibangun otomatis di repo.

## 3. Aturan kerja dari pengguna (wajib)
- **Commit dan push otomatis** setiap ada perubahan. Jangan tunggu diminta.
- **Perintah "update" dari pengguna:** cocokkan `STATUS.md` dengan `git log` dan `build-info.txt`, perbaiki yang tidak cocok, lalu commit. Jangan ubah status fitur (misalnya "sudah dites di HP") tanpa bukti: hasil tes di chat atau konfirmasi langsung dari pengguna.
- **Tes hanya dijalankan setelah pengguna setuju.** Jangan jalankan tes sendiri.
- **Hemat token.** Jangan baca blok `vendor_*` kecuali perlu. Jangan kirim HTML utuh kecuali diminta.
- Jawab dalam bahasa Indonesia sederhana. Pengguna bukan programmer. Di HP, beri langkah satu per satu.

## 3a. Catatan referensi (baru, 02 Des 2026)
- Setiap uji hasil (UV, ekspor, dan sejenisnya) dicatat di `REFERENSI.md`: file uji dengan md5, commit yang diuji, dan hasilnya.
- Output GLB memuat hash commit di `asset.generator`. Saat membandingkan hasil, cek hash itu dulu.
- Jangan menyebut file referensi sebagai acuan Blender. `Hasilunwarp1.glb` buatan aplikasi kita.
- Tag `uv-ok-...` hanya untuk versi yang sudah dikonfirmasi benar.

## 3b. Kuota dan jeda
- Pengguna tidak bisa melihat sisa token. Peringatan kuota dari sistem jadi patokan utama. Begitu muncul, berhenti, lalu tulis masalah yang belum selesai di `STATUS.md`.
- Langkah dibuat kecil dan bisa berhenti kapan saja. Jeda bukan kegagalan.

## 4. Cara mengedit
- Fitur baru ditulis sebagai file kecil di `split/blocks/app_custom/`, lalu dibangun otomatis.
- **File besar** (`08.js`, `14.js`, `template.html`) tidak bisa diedit sebagian lewat konektor. Untuk perubahan kecil, tambahkan penggantian teks ke `split/patches.json`. Build hanya menerapkannya kalau teks lama cocok tepat sekali. Untuk perubahan besar, pakai git lokal.
- Tampilan sebaiknya lewat CSS di `app_custom/`.
- Jangan menghapus elemen HTML yang kodenya masih memanggil id-nya. Sembunyikan lewat CSS.
- Setelah mengedit: cek sintaks dari build lokal, commit, push.

## 5. Tes yang tersedia
- `tests/bridge_edge_test.js`: tes Node untuk Bridge dan seleksi edge (7 kasus). Dijalankan otomatis oleh workflow.
- `tests/bridge_merge_test.js`: tes Node untuk Merge dan Merge Factor (13 kasus). Dijalankan otomatis oleh workflow.
- `tests/glb_roundtrip_test.py <model.glb>`: impor GLB, export, impor ulang. Butuh Playwright dan Chromium.
- Tes browser lain (Bridge di HP, Separate, FBX, layout) dijalankan manual di container. Skripnya ada di `/home/claude` dan tidak disimpan di repo.

## 6. Jebakan teknis
- `selectObject(id)` menerima **id**, bukan objek.
- Undo membuat ulang objek dari snapshot. Setelah undo, referensi objek lama tidak berlaku. Cari ulang objek lewat `name` atau `id`.
- Di Chromium headless, dialog simpan tidak bisa tampil. Nonaktifkan dengan `ctx.add_init_script("delete window.showSaveFilePicker;")`.
- Ekspor FBX/GLB di tes: klik `[data-action="export-fbx"]` (atau `export-glb`), lalu klik `#exp-save`, dan tangkap download dengan `expect_download`.
- Impor file di tes: `set_input_files('#import-file-input', path)`.
- `window.studio.state` dan `window.studio.getPoly` tersedia di build biasa.
- `PolyBridge` dan `BridgePanel` ada di `window`. `window.PolyLib.PolyMesh` adalah class asli.
- `window.StudioKeys.register({ id, label, key, group, title })` menambah tombol ke bar keyboard.
- Seleksi tes browser: set `state.editSelection` dengan `{ objId, vertIndices, faceIndices, poly: true, edges }`, lalu set `state.interactionMode = 'edit'`.
- Tap di HP untuk tes: `pg.touchscreen.tap(x, y)` di Playwright.
- Hasil tes browser yang "tidak berubah" bisa karena membaca objek lama. Cari ulang objek sebelum membaca hasil.

## 7. Catatan repo
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`. Workflow juga ada di `main` agar tombolnya muncul di tab Actions.
- Sebelum menyatakan "belum di-push", cek dengan `git fetch origin <branch>` lalu `git rev-list --count origin/<branch>..HEAD`.
- **Lisensi:** proyek ini GPL-2.0-or-later (file `LICENSE`). Kode dari Blender boleh dipakai dengan syarat ini. Beri header SPDX di file baru yang mengacu kode Blender, seperti di `app_custom/20_uv_unwrap.js`.
- **Untuk melanjutkan Unwrap (`app_custom/20_uv_unwrap.js`):** lihat `STATUS.md` bagian 2d. Sudah ada: LSCM dengan pin ekstrema, pin simetri (`simetriPin`, dengan cadangan ekstrema), dan isi lubang (`tutupLubang`). Acuan Blender: `source/blender/geometry/intern/uv_parametrizer.cc` (`p_chart_lscm_begin`, `p_chart_symmetry_pins`, `p_chart_extrema_verts`, `p_chart_fill_boundaries`, `p_chart_pin_positions`) dan `source/blender/editors/uvedit/uvedit_unwrap_ops.cc`. Metode default di main sekarang Conformal. Belum ada: ABF (`p_chart_abf_solve`), Minimum Stretch (`use_slim`). Setiap perubahan harus lolos `tests/uv_lscm_grid_test.js` (0 muka terbalik).
- **Referensi Unwrap:** `Hasilunwarp1.glb` adalah output aplikasi kita sendiri (`generator: "Blender Web Studio"`), BUKAN Blender. Jangan menyebutnya acuan Blender. Pakai untuk membandingkan dengan versi lama aplikasi (lihat langkah di `PROMPT_SESI_BERIKUTNYA.md`).
- **Alat analisis Unwrap:** `tests/uv_blender_compare/chart_flips.js` (muka terbalik per chart 3D, bukan per pulau UV), `euler_chart.js` (karakteristik Euler per chart), `islands.js`, `seams_from_blender.js`, `unwrap_vs_blender.js`. Metrik di `unwrap_vs_obj2.js` (scratch) menghitung per pulau UV output dan melebih-lebihkan flip.
- Uji `rok_smk_v16.glb`: objek `hair_blonde`, 2.010 muka, 48 muka luas 3D nol. Muka 'terbalik' dihitung terhadap mayoritas, dan normal mesh tidak konsisten, jadi angka itu belum pasti bug.
- **Untuk mengerjakan UV Unwrap (atau fitur yang mengacu ke Blender): clone sumber Blender dulu.** Repo: `https://github.com/blender/blender` (publik, GPL-2.0-or-later). Akses baca lewat `add_repo` dengan `access: read`. Clone dangkal: `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/blender/blender /home/claude/blender/blender`. Flag `GIT_LFS_SKIP_SMUDGE=1` wajib. Lokasi `/home/claude/blender/blender` hanya berlaku di sesi itu, jadi clone ulang kalau sesi baru. Jangan salin kode GPL ke repo ini tanpa keputusan lisensi.
- Token yang pernah dibagikan di chat dianggap bocor. Jangan dipakai, dan jangan disimpan di repo, `.git/config`, atau file mana pun.
- Commit dari bot (`github-actions[bot]`) bisa muncul di branch. Itu normal. Tarik dulu (`git pull`) sebelum push.

## 8. Jika pengguna memberi tiga zip (tanpa akses repo)
1. Ekstrak tiap zip ke folder kosong (`incoming/split`, `incoming/tests`, `incoming/handoff`).
2. Pastikan repo bisa diakses. Jika tidak, beri tahu pengguna dan minta akses.
3. Salin `split/` dan `tests/` ke repo. Gabungkan dengan hati-hati jika ada perubahan.
4. Commit dan push. Build dilakukan otomatis oleh workflow.
5. Jangan jalankan tes. Jangan kirim HTML utuh kecuali diminta.

## 9. Saat pengguna minta "3 file inti"
1. Perbarui `STATUS.md` jika ada status yang berubah.
2. Commit dan push.
3. Kirim tiga file inti ke pengguna: `split/` dan `tests/` sebagai zip, dan `HANDOFF.md`.

## 10. Status
Sudah tidak ada di file ini. Lihat `STATUS.md` (status) dan `RIWAYAT_OTOMATIS.md` (riwayat). Prompt untuk sesi berikutnya ada di `PROMPT_SESI_BERIKUTNYA.md`.

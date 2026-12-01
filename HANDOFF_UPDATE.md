# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

**WAJIB:** baca file ini dari awal sampai akhir, dan baca juga `PROMPT_SESI_BERIKUTNYA.md` dari awal sampai akhir, sebelum mengubah apa pun. Jangan hanya membaca bagian yang dirasa perlu. Instruksi di kedua file itu berlaku untuk semua AI yang mengerjakan proyek ini.

File ini untuk AI berikutnya. Bagian 10 adalah status terbaru. Sumber kebenaran commit adalah `git log`, dan info build ada di `build-info.txt`.

## 1. Basis proyek
- Basis resmi adalah folder `split/` (source modular). Semua perubahan kode dilakukan di sana.
- `blender_studio.html` di root adalah hasil build dari `split/`. **Dibangun otomatis oleh GitHub Actions** (`.github/workflows/build-html.yml`) setiap ada perubahan di `split/`, setelah sintaks, perbaikan FBX, dan tes Node lulus. Bot mengkomitnya dengan pesan "Build otomatis blender_studio.html [skip ci]", dan menulis `build-info.txt`.
  - **Jangan** build HTML secara manual, dan **jangan** mengirim HTML utuh lewat chat. File itu sekitar 1,9 MB.
  - **Jangan** mengedit `blender_studio.html` langsung.
- HTML dan info build terbaru ada di `build-info.txt`. Angka md5 di dokumen lain bisa sudah tidak berlaku.
- Tidak ada patch sementara di `split/build.py` lagi. Perbaikan rig FBX sudah permanen di `split/blocks/app_main/08.js` (01 Des 2026). Lihat `FBX_TUGAS.md`.
- Blok `app_main` adalah potongan dari satu IIFE. Jangan jalankan `node --check` langsung ke file blok. Cek sintaks dari HTML hasil build (ambil `<script>` terbesar, tanpa `src=`).
- **Tes browser bisa dijalankan** di container: Playwright dan Chromium ada di `/opt/pw-browsers` (set `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`). Repo bisa di-clone dengan `git clone --branch blend-multiversion-reader --depth 1 https://github.com/Fikriabdulmughni/blender-studio.git`.

## 2. Tiga file inti
Diminta pengguna saat kuota hampir habis:
1. `split/` (template.html, blocks/, build.py, README.md)
2. `tests/` (skrip tes)
3. `HANDOFF.md` (catatan serah terima, prosedur PERINTAH CEPAT)

Saat pengguna minta "kirim 3 file inti", ikuti bagian 9. Jangan sertakan `blender_studio.html` karena sudah dibangun otomatis di repo.

## 3. Aturan kerja dari pengguna (wajib)
- **Baca penuh dulu.** Baca `PROMPT_SESI_BERIKUTNYA.md` dan file ini dari awal sampai akhir sebelum mengerjakan apa pun. Tulis di chat bahwa keduanya sudah dibaca.
- **Commit dan push otomatis** setiap ada perubahan. Jangan tunggu diminta.
- **Setiap commit dan push wajib memperbarui bagian 10 file ini dan `PROMPT_SESI_BERIKUTNYA.md`.** Tidak ada pengecualian.
- **Setiap perubahan wajib dicatat dengan hari, tanggal, tahun, dan jam (WIB)**, misalnya `Selasa, 01 Desember 2026, 16:30 WIB`. Berlaku untuk pesan commit, setiap entri status di file ini dan di `PROMPT_SESI_BERIKUTNYA.md`, serta catatan perubahan di chat.
- **Perintah "update" dari pengguna:** sinkronkan dokumen dengan `git log` dan `build-info.txt`, lalu commit. Jangan ubah status fitur tanpa bukti (hasil tes di chat atau konfirmasi pengguna).
- **Tes hanya dijalankan setelah pengguna setuju.** Jangan jalankan tes sendiri.
- **Tes dengan jeda:** bagi tes menjadi beberapa jeda kecil. Di setiap jeda: commit, push, perbarui bagian 10.
- **Mode otomatis dengan jeda** (pengguna minta "lanjut otomatis" atau "lanjut tanpa jeda"): kerjakan terus. Checkpoint tetap wajib di setiap jeda.
- **Operasi besar** (menulis file besar) didahului catatan status singkat di bagian 10.
- **Hemat token.** Jangan baca `vendor_*` kecuali perlu. Jangan kirim HTML utuh kalau tidak diminta.
- Jawab dalam bahasa Indonesia sederhana. Di HP, tulis langkah satu per satu.
- Tes dengan sentuhan di HP dilakukan oleh pengguna sendiri, setelah dia mengizinkan.

## 3b. Kuota dan jeda
- Peringatan kuota dari sistem adalah patokan utama. Begitu muncul, berhenti, catat kondisi di bagian 10, lalu beri tahu pengguna.
- File besar (di atas sekitar 20 KB) tidak bisa diubah sebagian lewat konektor GitHub. Harus menulis ulang seluruh file. Mekanisme patch di `build.py` sudah dihapus (01 Des 2026). Jangan menambahkannya lagi.

## 4. Cara mengedit
- Fitur baru ditulis di `split/blocks/app_custom/`, lalu dibangun otomatis. Build mengambil semua file di folder itu.
- **Perhatian:** `app_custom` adalah `<script>` terpisah di scope global, sedangkan `app_main` dan `app_keys` berada dalam satu IIFE. Fungsi di `app_main` tidak bisa di-override dari `app_custom`, tapi `app_custom` bisa menjalankan aksi lewat DOM (misalnya `.click()` pada tombol), membaca `window.studio`, dan mendaftarkan tombol ke `StudioKeys` (bar keyboard).
- Perubahan di blok inti (`app_main`, `app_keys`, dll.) hanya bila perlu. Baca `split/README.md` dulu.
- Setelah mengedit: cek sintaks dari build lokal (atau tunggu workflow), commit, push. Jangan commit file yang tidak berubah.

## 5. Status fitur
- Sudah ada dan dikenal berjalan: Data Kamera, DOF (Camera View dan render), frame Camera View mengikuti resolusi output, gizmo (sudah dinyatakan selesai oleh pengguna), rotasi Euler urutan Blender, memori scroll panel saat undo/redo, scrub angka, Pivot, Select, panel keyboard, 3D Cursor, undo/redo, Camera View dengan Safe Areas dan Show Sensor (desktop), Alt+klik loop edge (desktop), Bridge Edge Loops (Number of Cuts, Twist, Reverse, Interpolation Linear/Smooth, Merge), tombol Bridge di HP yang muncul saat minimal dua loop edge terpilih, tombol P (Separate) di bar keyboard.
- Import/export GLB: round-trip SAMA di `rok_smk_v16.glb`.
- Import/export FBX: export menulis 48 tulang dan 144 Cluster (99 kosong). Impor ulang: 48 armature dan 64 objek total, 48 tulang tersambung di tiap mesh ber-skin. Perbaikan sudah permanen di `08.js` (01 Des 2026).

## 6. Yang belum dikerjakan (pilih sesuai permintaan pengguna)
- 4. **Ekspor data modeling (belum diverifikasi):** hasil Bridge dan Merge tersimpan karena ekspor menulis geometri yang tampil. Skin dan tulang ikut di FBX. Hanya warna dasar yang ikut di material (tekstur belum didukung). Belum dipastikan apakah modifier ikut diekspor sebagai hasil terapan atau data dasarnya saja (`08.js`, `03.js` `applyModifierStackPermanently`, `13.js` `evaluateModifierStack`). Riwayat undo dan pengaturan operasi tidak ikut tersimpan. Tes yang diusulkan: buat Bridge dan modifier, ekspor FBX dan GLB, impor ulang, cek hasilnya. Butuh persetujuan pengguna.
- **Rig FBX: selesai (01 Des 2026).** Perubahan sudah permanen di `08.js`, patch di `build.py` sudah dihapus, dan tes ulang dengan file pengguna lulus untuk jumlah objek, armature, skin, dan transform tulang. Sisa: bentuk tampilan tulang beda, lihat `FBX_TUGAS.md`.
- **Bridge Edge Loops sesuai Blender**: daftar lengkap ada di `BRIDGE_TUGAS.md`. Yang belum ada: Blend Path, Blend Surface (opsi Smooth harus diganti), Smoothness, Connect Loops untuk lebih dari dua loop, Profile Factor, Profile Shape, dan menu Edge. Blend Path, Blend Surface, dan Profile butuh referensi perilaku Blender (screenshot).
- **Menu tahan layar Edit Mode** (`buildEditHoldMenu` di `app_main/12.js`) belum punya item Bridge. Opsional.
- **Nama GLB saat round-trip**:
  - Underscore di awal hilang saat export (`_rootJoint` jadi `rootJoint`). Penyebab: `sanitizeExportName` di `app_main/07.js`. Perbaikan aman, belum diterapkan.
  - Titik hilang saat impor (`72b...fbx` jadi tanpa titik). Penyebab: Three.js r128 `PropertyBinding.sanitizeNodeName`. Titik itu pemisah path animasi, jadi mengubahnya berisiko. Perlu keputusan pengguna.
- **Segitiga luas nol**: dipertahankan saat impor (vertex salinan). Di export, ikut. Blender juga perlu dicek.
- **Show Sensor**: kotak sensor masih berimpit dengan bingkai. Perlu screenshot referensi Blender.
- **Background Images, Show Mist**: masih tersimpan saja, belum berpengaruh.
- **DOF**: Blades, Rotation, Ratio tersimpan dan dipakai di render. Efek visual pada bokeh belum diverifikasi.
- **Custom Properties**: masih placeholder.
- **Ortho di Camera View**: masih berupa pendekatan.
- **Rig dan armature dari `.blend`**: belum didukung.
- **Shortcut H** (sembunyikan objek): sudah ada (lihat bagian 10). Belum dites di HP.
- **Tes di HP** (dilakukan pengguna sendiri):
  - Bridge di HP: pilih dua loop edge dengan sentuhan, tekan Ctrl+E (atau tombol Ctrl+E di bar keyboard), lalu pilih Bridge Edge Loops dari menu Edge. Centang Merge di panel.
  - Tombol P di bar keyboard: sudah dikonfirmasi pengguna beres (01 Des 2026).
  - Impor FBX di HP: sudah dikonfirmasi pengguna beres (01 Des 2026).
  - Menu Import, Safe Areas dan Show Sensor, Separate (P), DOF, tombol H dan Alt+H.
- **Aset uji `rok_smk_v16.glb`**: ada di `/mnt/user-data/uploads` di sesi itu, bukan di repo. File biner tidak bisa dikomit lewat konektor GitHub.

## 7. Catatan repo dan push
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`. Workflow juga ada di `main` agar tombolnya muncul di tab Actions. Build tetap mengambil kode dari branch `blend-multiversion-reader`.
- Sebelum menyatakan "belum di-push", cek dengan `git fetch origin <branch>` lalu `git rev-list --count origin/<branch>..HEAD`.
- Token yang pernah dibagikan di chat dianggap bocor. Jangan dipakai, dan jangan disimpan di repo, `.git/config`, atau file mana pun. Minta token baru dari pengguna bila diperlukan, dan sarankan pengguna mencabut token lama.
- Kalau push gagal dengan "failed to push some refs", cek dulu apakah remote punya commit yang tidak ada di lokal. Kalau tidak, coba lagi.
- Commit dari bot (`github-actions[bot]`) bisa muncul di branch. Itu normal. Tarik dulu (`git pull`) sebelum push.
- Prompt sesi berikutnya: `PROMPT_SESI_BERIKUTNYA.md`.
- Konektor GitHub bisa gagal menulis dengan error 403 jika izin "Contents: Read and write" tidak diberikan. Itu terjadi 01 Des 2026 sore, lalu berhasil setelah izin diperbaiki.

## 8. Jika pengguna hanya memberi tiga zip (tanpa akses repo)
1. Ekstrak tiap zip ke folder kosong (`incoming/split`, `incoming/tests`, `incoming/handoff`).
2. Pastikan repo bisa diakses. Jika tidak, beri tahu pengguna dan minta akses.
3. Salin `split/` ke `split/` di repo, `tests/` ke `tests/`, `HANDOFF.md` ke root. Gabungkan dengan hati-hati jika ada perubahan.
4. Commit dan push. Build HTML dilakukan otomatis oleh workflow, jangan dibangun manual.
5. Jangan jalankan tes. Jangan kirim HTML utuh kecuali diminta.

## 9. Saat pengguna minta "3 file inti"
1. Perbarui "STATUS TERAKHIR" di `HANDOFF.md` dengan tanggal dan jam (WIB).
2. Perbarui bagian 5, 6, dan 10 file ini.
3. Commit dan push. Build HTML dilakukan otomatis oleh workflow.
4. Kirim tiga file inti ke pengguna: `HANDOFF.md`, `blender_studio_split.zip`, `blender_studio_tests.zip`.

## 10. Status terbaru (sinkron dengan git log per 01 Des 2026)

**Update Selasa, 01 Desember 2026, sore (sesi lanjutan):**
- HEAD branch: `9aff4cd` (catatan tes H dan Alt+H). Build terakhir yang tercatat: commit sumber `82f2ee1`, md5 `8854289f3549fba32444268b1b10a4cb`, ukuran 1.945.612 byte, sintaks OK, tes Node dua-duanya LULUS.
- `PROMPT_SESI_BERIKUTNYA.md` sudah diperbarui ke commit `7c92831` (termasuk aturan pencatatan hari, tanggal, tahun, dan jam WIB).
- Commit lokal `99a5fb9` (perbaikan pose rest di `08.js`) **masih belum ada di GitHub**. Sesi ini tidak punya salinan repo lokal, dan `08.js` terlalu besar untuk diedit lewat konektor. Lihat tugas 1 di PROMPT.
- Tes browser tombol H dan Alt+H (9 cek, build lokal `82f2ee1`) tercatat di `9aff4cd`. Belum dites di HP.
- Rencana modelling yang diminta pengguna: Shrink/Fatten, Spin/Screw, Decimate, lalu tekstur dan UV untuk aset PSX. Belum dikerjakan.

**Update 01 Des 2026, 15:01 WIB (sampai commit ce6f55f):**
- Panel operasi (OpLastPanel, `app_custom/00_oplast.js`): Bridge (`03_bridge_panel.js`), Move (`06_move_panel.js`), Rotate (`07_rotate_panel.js`), Scale/Resize (`08_scale_panel.js`). Bisa diseret; posisi, lipat, dan nilai terakhir disimpan di localStorage. Angka bisa diseret.
- Panel Select bisa diseret, posisi disimpan (`app_custom/00a_float.js`).
- Tombol Bridge melayang dihapus (`04_bridge_mobile.js` dihapus). Menu Edge Ctrl+E (`04_edge_menu.js`) berisi Bridge Edge Loops.
- Bar keyboard (`app_keys/01.js`): kelompok otomatis dan menu Atur. Home, Ctrl+C, Ctrl+V tersembunyi default karena hanya bekerja di timeline.
- Tes browser yang lulus: panel Bridge, kombinasi nilai Bridge (tanpa error/NaN), undo/redo, panel Move/Rotate/Scale, drag panel, drag angka, menu Ctrl+E, pengelompokan bar keyboard, tombol A.
- Tes ekspor GLB dan FBX (impor ulang): Bridge OK, modifier Array OK, tekstur checker tidak ikut (hanya warna dasar).
- Perlu cek ke Blender: Merge mengabaikan Number of Cuts dan Twist; Merge Factor belum dibandingkan posisinya.
- Belum dikonfirmasi dari Blender: Scale/Resize (Scale X/Y/Z). Rotate hanya Angle dan Axis (manual 4.1).
- Belum ada: Connect Loops, Smoothness, Profile Factor, Profile Shape, Blend Path, Blend Surface, Spin, Screw, Shrink/Fatten, Limited Dissolve, Dissolve.

**Update 01 Des 2026, 14:28 WIB (sore lanjutan):**
- Panel modular `app_custom/00_oplast.js` (commit 6807461). Cara menambah operator: lihat komentar di file dan `split/README.md`. Panel Bridge memakai sistem ini.
- Tes browser panel Bridge: lulus. Tes kombinasi nilai: tidak ada error, NaN, atau face rusak. Undo dan redo lulus.
- Tes ekspor (GLB dan FBX, impor ulang, hasil di scratchpad, tidak di repo): Bridge OK, modifier Array ikut terekspor (108 segitiga), tekstur checker tidak ikut.
- Perlu cek ke Blender: Merge mengabaikan Number of Cuts dan Twist. Posisi Merge Factor belum dibandingkan.
- Belum ada: Connect Loops, Smoothness, Profile Factor, Profile Shape, Blend Path, Blend Surface, Spin, Screw, Shrink/Fatten, Limited Dissolve, Dissolve.
- Tekstur procedural: Blender punya Checker dan Brick sebagai node tekstur; Wood dan Marble tidak ada di daftar manual 5.0. Belum dikonfirmasi apakah Blender mengekspor tekstur ini ke glTF.

**Select Random (sore 01 Des 2026):** F9 juga membuka atau menutup panel Adjust Last Operation (14.js). Ratio memakai skala 0 sampai 1 dengan default 0.5, sama seperti panel Adjust Last Operation di Blender. Perubahan di `split/blocks/app_main/14.js` (SEL_DEFAULTS, SEL_SCHEMA, dan tiga pemakaian `p.ratio`). Belum diuji di browser; perilaku seleksi yang sudah ada belum diverifikasi terhadap Blender.

**Pemeriksaan otomatis:**
- Workflow `build-html.yml` (commit `790561`, dan `9fb2f28` di `main`) memeriksa perbaikan FBX sebelum HTML dikomit:
  - Teks `boneByName` harus ada di HTML (dedupe tulang).
  - (Pemeriksaan kedua dihapus 01 Des 2026: perbaikan sudah permanen di `08.js`.)
  - Kalau salah satu gagal, build berhenti dan tidak ada yang dikomit.
- `build-info.txt` mencatat "Perbaikan FBX: ADA".
- Sudah dijalankan dan sukses di commit `937f9a6` (01 Des 2026).
- Prompt (`ffc4bc5`) sempat melarang menghapus patch FBX di `build.py`. Patch itu sudah dihapus 01 Des 2026.

**Rig FBX (diuji, sekarang permanen di `08.js`):**
- Tes dengan `rok_smk_v16.glb` (48 tulang unik, 2 skin, 3 mesh ber-skin), menggunakan Chromium di container:
  - **Ekspor:** 48 tulang (LimbNode) ikut ter-export. 144 Cluster, 99 di antaranya kosong (tulang tanpa bobot), sehingga tidak hilang.
  - **Impor ulang, sebelum perbaikan:** 144 objek armature (satu per salinan tulang per mesh), 160 objek total.
  - **Impor ulang, sesudah perbaikan:** 48 objek armature, 64 objek total, 48 nama tulang GLB ditemukan kembali. Skin tiga mesh masing-masing tetap 48 tulang tersambung. Tidak ada error.
- Perbaikan sekarang permanen di `split/blocks/app_main/08.js` (01 Des 2026): tulang tanpa bobot ikut ter-export, dan dedupe tulang saat impor. Patch di `build.py` sudah dihapus. Output build identik dengan build patch sebelumnya. Tes ulang FBX belum dijalankan karena file uji tidak ada. Detail di `FBX_TUGAS.md`.
- Belum diuji di HP.

**Build HTML otomatis dengan tes Node (BERFUNGSI):**
- `.github/workflows/build-html.yml` ada di branch `blend-multiversion-reader` dan di `main`.
- Diuji dengan commit `37cbf3d`: tes Node lulus, `build-info.txt` terbentuk dengan commit sumber, md5, ukuran, waktu, dan status tes.

**Tombol Bridge di HP (DIHAPUS 01 Des 2026, diganti menu Ctrl+E):**
- File lama: `split/blocks/app_custom/04_bridge_mobile.js` (commit `33b0ef6`), sudah dihapus. Pengganti: `04_edge_menu.js`.
- Muncul hanya di Edit Mode dan saat minimal dua loop edge terpilih (dicek dengan `PolyBridge.findSelectedLoops`). Memanggil `[data-editop="bridge"]` yang sudah ada.
- Tes browser: tidak muncul di Object Mode, tidak muncul dengan satu ring, muncul dengan dua ring, dan menjalankan Bridge saat ditekan (6 face jadi 10).
- Sudah diuji dengan sentuhan di HP oleh pengguna (01 Des 2026): oke.

**Tombol P (Separate) di bar keyboard (SELESAI, lulus tes browser):**
- File: `split/blocks/app_custom/05_separate_key.js` (commit `f361f3a`). Didaftarkan ke `StudioKeys` (bar keyboard).
- Tes browser: terdaftar, tombol mengambang sudah tidak ada, menekan P di Edit Mode membuka menu By Selection, By Loose Parts, By Material.
- Bar keyboard harus dibuka dulu lewat tombol keyboard di layar.

**Merge Bridge (lulus tes Node dan browser):**
- `tests/bridge_merge_test.js` (commit `4579e66`): 13 kasus Node, semua lulus.
- Tes browser end-to-end: 8 titik jadi 4, 10 face jadi 2, opsi `merge: true` dan `mergeFactor: 0.5` terbawa ke `bridgeLoops`.

**Alur bridge (sudah dipetakan):**
- `app_main/04.js` `polyExtraOp` cabang `bridge`: `PolyBridge.findSelectedLoops`, lalu `PolyBridge.bridgeLoops(..., state.bridgeOpts)`, lalu `BridgePanel.open`.
- Dipanggil dari `polyOperation` dan `runEditSubElementOperation` (`app_main/06.js`).

**Selesai dan dites (sebelum sesi ini):**
- Bridge Edge Loops: operasi dengan data edge terpilih, jumlah titik beda (segitiga), Number of Cuts, Interpolation (Linear, Smooth), Reverse, Twist, panel opsi yang mengulang bridge dari snapshot dan menutup diri setelah undo. Tes Node `bridge_edge_test.js` 7 kasus lulus.
- Seleksi edge: mode edge menyimpan `editSelection.edges`. Alt+klik dengan mouse lulus di kubus.
- Separate (P): By Selection, By Loose Parts, By Material lulus di desktop.
- Camera View, Safe Areas (5% dan 10%), Show Sensor: lulus di desktop.
- Undo berjalan benar.
- Menu Import: satu item "Import ›" yang dilipat, 7 format. Lulus di desktop.
- GLB round-trip (`rok_smk_v16.glb`): SAMA. 61 node, 3 mesh, 1 skin unik, 3592 segitiga.

**Selesai, belum dites:**
- DOF Blades, Rotation, Ratio: tersimpan di data kamera. Efek visual belum.

**Koreksi yang sudah dilakukan (jangan diulang):**
- Klaim "segitiga 2280 diperbaiki" sebelumnya salah. Penyebab yang benar: welding vertex berposisi sama. Sudah diatasi dengan vertex salinan (lulus tes Node).
- Klaim "undo rusak" sebelumnya salah. Undo berjalan.
- Klaim "hair_blonde tanpa skin" sebelumnya salah. Node memakai skin 1.
- Klaim md5 lama sebagai "build di repo" sudah tidak berlaku. Acuannya sekarang `build-info.txt`.
- Klaim bahwa tombol P di layar adalah Separate salah. Tombol P di layar lama adalah toggle ortho. Separate sekarang ada di bar keyboard.

- Empty tampil sebagai Plain Axes (`05.js`, commit `5b06824`, belum diuji di browser).
- Belum didukung: tekstur GLB/FBX (impor hanya membawa warna dasar).

**Pekerjaan terbuka** (lihat bagian 6): Bridge sesuai Blender (tes sentuhan Bridge dan Merge di HP sudah oke, impor FBX dan tombol P juga sudah dikonfirmasi pengguna, 01 Des 2026), nama FBX dan GLB (titik hilang saat impor; perlu keputusan untuk GLB).

**Bug dari tes pengguna (01 Des 2026, pukul 12.07 WIB):**
- Diperbaiki di kode, belum diuji browser: ekspor FBX menulis node Material (warna difus) per mesh (`08.js`, commit `ad2fe62`). Teks "Skin: ..." di viewport dihitung ulang dari objek yang ada (`updateSkinHud()` di `09.js`, commit `ad2fe62`).
- Diperbaiki dan diuji 01 Des: tulang tidak muncul di outliner (induk tulang menunjuk ke dirinya sendiri karena salinan dari FBXLoader; salinan sekarang dilewati di `08.js`).
- Undo merusak FBX: dikonfirmasi pengguna 01 Des, file tidak rusak lagi setelah undo di build terbaru. Penyebab paling mungkin: induk tulang yang menunjuk diri sendiri. Skinning juga dihitung ulang setelah `restoreSceneSnapshot` (`06.js`).
- Menu Export FBX sebelumnya disembunyikan CSS (`01.css`), sudah dibuka di commit `97d53fb`. Ekspor memakai `application/octet-stream` agar tidak jadi `.txt` (commit `6abd748`).

## 11. Jebakan teknis (dari sesi ini)
- `selectObject(id)` menerima **id**, bukan objek.
- Undo membuat ulang objek dari snapshot. Setelah undo, referensi objek lama tidak berlaku. Cari ulang objek lewat `name` atau `id`.
- Di Chromium headless, dialog simpan tidak bisa tampil. Nonaktifkan dengan `ctx.add_init_script("delete window.showSaveFilePicker;")`.
- Ekspor FBX/GLB di tes: klik `[data-action="export-fbx"]` (atau `export-glb`), lalu klik `#exp-save`, dan tangkap download dengan `expect_download`.
- Impor file di tes: `set_input_files('#import-file-input', path)`.
- `window.studio.state` dan `window.studio.getPoly` tersedia di build biasa. `window.__st` hanya di build debug.
- `window.studio.camView()` mengembalikan objek kamera aktif (atau null).
- `PolyBridge` dan `BridgePanel` ada di `window`. `window.PolyLib.PolyMesh` adalah class asli: pakai untuk tes yang butuh `addVertex` asli (skin).
- `window.StudioKeys.register({ id, label, key, group, title })` menambah tombol ke bar keyboard. `key` mengirim shortcut keyboard, `action` menjalankan fungsi.
- Tes Node untuk blok app: baca `02_bridge.js` lewat `vm` (lihat `tests/bridge_edge_test.js`). File blok lain tidak bisa dibaca langsung karena potongan dari satu IIFE.
- Hasil tes browser yang "tidak berubah" bisa karena membaca objek lama. Selalu cari ulang objek sebelum membaca hasil.
- Seleksi tes browser: set `state.editSelection` dengan `{ objId, vertIndices, faceIndices, poly: true, edges }`, lalu set `state.interactionMode = 'edit'`. Pemilihan lewat sentuhan tidak dipakai di tes ini.
- Tap di HP untuk tes: `pg.touchscreen.tap(x, y)` di Playwright bekerja pada tombol di pojok kanan bawah.

## 12. Tes yang tersedia
- `tests/glb_roundtrip_test.py <model.glb>`: impor GLB, export, impor ulang, bandingkan triangle, mesh, skin unik, dan node. Butuh Playwright dan Chromium. Model tidak disimpan di repo. Status terakhir: SAMA.
- `tests/bridge_edge_test.js`: tes Node untuk Bridge dan seleksi edge. Status terakhir: 7 kasus LULUS. Dijalankan otomatis oleh workflow.
- `tests/bridge_merge_test.js`: tes Node untuk Merge dan Merge Factor. Status terakhir: 13 kasus LULUS. Dijalankan otomatis oleh workflow.
- Tes browser (tombol Bridge HP, tombol P, Merge end-to-end, impor dan ekspor FBX, panel Bridge, Camera View, Alt+klik, DOF, Import menu) belum disimpan sebagai file di repo. Skrip ada di container `/home/claude` (`btn_visibility.py`, `kb_p.py`, `merge_e2e.py`, `fbx_roundtrip.py`, `fbx_objects.py`, `skin_check.py`), dan isinya diringkas di bagian 10.

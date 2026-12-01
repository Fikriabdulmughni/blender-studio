# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

File ini untuk AI berikutnya. Baca bagian yang diperlukan saja. Bagian 10 adalah status terbaru. Sumber kebenaran commit adalah `git log`, dan info build ada di `build-info.txt` (setelah workflow dijalankan).

## 1. Basis proyek
- Basis resmi adalah folder `split/` (source modular). Semua perubahan kode dilakukan di sana.
- `blender_studio.html` di root adalah hasil build dari `split/`. **Dibangun otomatis oleh GitHub Actions** (`.github/workflows/build-html.yml`) setiap ada perubahan di `split/`. Bot mengkomitnya dengan pesan "Build otomatis blender_studio.html [skip ci]".
  - **Jangan** build HTML secara manual, dan **jangan** mengirim HTML utuh lewat chat. File itu sekitar 1,9 MB.
  - **Jangan** mengedit `blender_studio.html` langsung.
- **HTML terbaru di branch:** commit `237ebfc` (bot), md5 `8b15a44e69556a6b8f85b8a5124a87f4`, 1916622 byte. Ini cocok dengan build lokal dari kode `split/` pada commit yang sama. md5 `a0239714` dan `53221f04` yang pernah tertulis di dokumen lama sudah tidak berlaku.
- Patch sementara rig FBX ada di `split/build.py` (lihat `FBX_TUGAS.md`).
- Blok `app_main` adalah potongan dari satu IIFE. Jangan jalankan `node --check` langsung ke file blok. Cek sintaks dari HTML hasil build (ambil `<script>` terbesar, tanpa `src=`).
- **Tes browser bisa dijalankan** di container: Playwright dan Chromium ada di `/opt/pw-browsers` (set `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`). Repo bisa di-clone dengan `git clone --branch blend-multiversion-reader --depth 1 https://github.com/Fikriabdulmughni/blender-studio.git`.

## 2. Tiga file inti
Diminta pengguna saat kuota hampir habis:
1. `split/` (template.html, blocks/, build.py, README.md)
2. `tests/` (skrip tes)
3. `HANDOFF.md` (catatan serah terima, prosedur PERINTAH CEPAT)

Saat pengguna minta "kirim 3 file inti", ikuti bagian 9. Jangan sertakan `blender_studio.html` karena sudah dibangun otomatis di repo.

## 3. Aturan kerja dari pengguna (wajib)
- **Commit dan push otomatis** setiap ada perubahan. Jangan tunggu diminta.
- **Setiap commit dan push wajib memperbarui bagian 10 file ini.** Tidak ada pengecualian.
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
- Langkah dibuat kecil dan bisa berhenti kapan saja. Jeda bukan kegagalan.
- File besar (di atas sekitar 20 KB) tidak bisa diubah sebagian lewat konektor GitHub. Harus menulis ulang seluruh file.

## 4. Cara mengedit
- Fitur baru ditulis di `split/blocks/app_custom/`, lalu dibangun otomatis. Build mengambil semua file di folder itu.
- **Perhatian:** `app_custom` adalah `<script>` terpisah di scope global, sedangkan `app_main` dan `app_keys` berada dalam satu IIFE. Fungsi di `app_main` tidak bisa di-override dari `app_custom`, tapi `app_custom` bisa menjalankan aksi lewat DOM (misalnya `.click()` pada tombol) dan membaca `window.studio`.
- Perubahan di blok inti (`app_main`, `app_keys`, dll.) hanya bila perlu. Baca `split/README.md` dulu.
- Setelah mengedit: cek sintaks dari build lokal (atau tunggu workflow), commit, push. Jangan commit file yang tidak berubah.
- Jangan menulis ulang file besar dari potongan. Ambil file utuh dulu, cek awal dan akhirnya, baru ubah.

## 5. Status fitur
- Sudah ada dan dikenal berjalan: Data Kamera, DOF (Camera View dan render), frame Camera View mengikuti resolusi output, gizmo (sudah dinyatakan selesai oleh pengguna), rotasi Euler urutan Blender, memori scroll panel saat undo/redo, scrub angka, Pivot, Select, panel keyboard, 3D Cursor, undo/redo (dicek Subdivide dan Bridge), Camera View dengan Safe Areas dan Show Sensor (desktop), Separate (P) By Selection / By Loose Parts / By Material (desktop), Alt+klik loop edge (desktop), Bridge Edge Loops dengan opsi Number of Cuts, Twist, Reverse, Interpolation Linear/Smooth, dan Merge, dan tombol Bridge yang terlihat di HP saat Edit Mode (lulus tes browser).
- Import/export GLB: round-trip SAMA di model `rok_smk_v16.glb` (lihat bagian 12).
- Import/export FBX: round-trip diuji untuk nama, vertex, dan transform. **Tulang (rig) FBX belum lengkap** (lihat `FBX_TUGAS.md`).

## 6. Yang belum dikerjakan (pilih sesuai permintaan pengguna)
- **Verifikasi build otomatis:** jalankan workflow "Build HTML" sekali dari tab Actions (Run workflow, branch `blend-multiversion-reader`), supaya `build-info.txt` terbentuk. Setelah itu, uji pemicu otomatis dengan perubahan kode berikutnya di `split/`.
- **Rig FBX** (tulang tanpa bobot ikut diekspor, dedupe tulang saat impor): patch sementara ada di `build.py`, perubahan permanen di `08.js` belum. Detail di `FBX_TUGAS.md`.
- **Bridge Edge Loops sesuai Blender**: daftar lengkap ada di `BRIDGE_TUGAS.md`. Yang belum ada: Blend Path, Blend Surface (opsi Smooth harus diganti), Smoothness, Connect Loops untuk lebih dari dua loop, Profile Factor, Profile Shape, dan menu Edge. Blend Path, Blend Surface, dan Profile butuh referensi perilaku Blender (screenshot) sebelum ditulis.
- **Menu tahan layar Edit Mode** (`buildEditHoldMenu` di `app_main/12.js`) belum punya item Bridge. Tombol Bridge di HP sudah lewat `app_custom/04_bridge_mobile.js`, jadi ini opsional.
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
- **Shortcut H** (sembunyikan objek): belum ada fungsinya. Cek dulu sebelum menambah tombol.
- **Tes di HP** (dilakukan pengguna sendiri, belum dilakukan):
  - Tombol Bridge di HP: pilih dua loop edge dengan sentuhan, lalu tekan tombol "Bridge" di kanan bawah saat Edit Mode.
  - Merge di panel opsi.
  - Menu Import (satu item "Import ›" yang dilipat).
  - Overlay Safe Areas dan Show Sensor.
  - Separate (P) dan DOF.

## 7. Catatan repo dan push
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`. Workflow juga ada di `main` agar tombolnya muncul di tab Actions. Build tetap mengambil kode dari branch `blend-multiversion-reader`.
- Sebelum menyatakan "belum di-push", cek dengan `git fetch origin <branch>` lalu `git rev-list --count origin/<branch>..HEAD`.
- Token yang pernah dibagikan di chat dianggap bocor. Jangan dipakai, dan jangan disimpan di repo, `.git/config`, atau file mana pun. Minta token baru dari pengguna bila diperlukan, dan sarankan pengguna mencabut token lama.
- Kalau push gagal dengan "failed to push some refs", cek dulu apakah remote punya commit yang tidak ada di lokal. Kalau tidak, coba lagi.
- Commit dari bot (`github-actions[bot]`) bisa muncul di branch. Itu normal. Tarik dulu (`git pull`) sebelum push.
- Prompt sesi berikutnya: `PROMPT_SESI_BERIKUTNYA.md`.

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

## 10. Status terbaru (sinkron dengan git log per 01 Des 2026, commit `aacd9c5`)

**Build HTML otomatis:**
- Workflow `.github/workflows/build-html.yml` ada di branch `blend-multiversion-reader` (commit `9586ac6`) dan di `main` (commit `f2e29ef`).
- Sudah dijalankan manual dari tab Actions dengan hasil **Success**. Commit bot `237ebfc` berisi `blender_studio.html` dengan md5 `8b15a44e`, cocok dengan build lokal dari kode `split/`.
- Workflow sekarang juga menulis `build-info.txt` (commit sumber, md5, ukuran, waktu). File itu **belum ada** karena workflow versi ini belum pernah dijalankan.
- **Pemicu otomatis** (saat `split/` berubah) **belum diuji**.
- Peringatan dari GitHub: Node.js 20 deprecated untuk sebagian action. Tidak memengaruhi hasil build.

**Tombol Bridge di HP (SELESAI, lulus tes browser):**
- File baru: `split/blocks/app_custom/04_bridge_mobile.js` (commit `e31c3df`).
- Tombol "Bridge" kecil di kanan bawah. Muncul hanya saat `state.interactionMode === 'edit'`, dan memanggil `[data-editop="bridge"]` yang sudah ada.
- Tes browser di container (mode HP 390x844, dengan sentuhan):
  - Sebelum Edit Mode: tombol `display: none`.
  - Di Edit Mode: tombol muncul di (309, 737) berukuran 69x35, masih dalam layar.
  - Ditekan dengan sentuhan: 6 face jadi 10, panel opsi Bridge muncul.
  - Kembali ke Object Mode: tombol hilang lagi.
  - Tidak ada error halaman.
- Catatan: tes ini memakai seleksi yang diset lewat kode (`state.editSelection`). Pemilihan loop dengan sentuhan di HP belum diuji.

**Merge Bridge (lulus tes Node dan browser):**
- `tests/bridge_merge_test.js` (commit `4579e66`): 13 kasus Node, semua lulus.
- Tes browser end-to-end: 8 titik jadi 4, 10 face jadi 2, opsi `merge: true` dan `mergeFactor: 0.5` terbawa ke `bridgeLoops`.

**Alur bridge (sudah dipetakan):**
- `app_main/04.js` `polyExtraOp` cabang `bridge`: `PolyBridge.findSelectedLoops`, lalu `PolyBridge.bridgeLoops(..., state.bridgeOpts)`, lalu `BridgePanel.open`.
- Dipanggil dari `polyOperation` dan `runEditSubElementOperation` (`app_main/06.js`).
- Tombol bar Edit Mode disembunyikan oleh `setInteractionMode` (`app_main/10.js`). Itu tidak diubah, karena tombol baru sudah menutup kebutuhan di HP.

**Rig FBX (tidak berubah):**
- Keputusan pengguna: setiap tulang ditulis sebagai Cluster, termasuk tulang tanpa bobot.
- Patch sementara ada di `split/build.py` (commit `18060ad`). Perubahan permanen di `08.js` belum ada. Aturan penghapusan ada di `PROMPT_SESI_BERIKUTNYA.md`.

**Selesai dan dites (sebelum sesi ini):**
- Bridge Edge Loops: operasi dengan data edge terpilih, jumlah titik beda (segitiga), Number of Cuts, Interpolation (Linear, Smooth), Reverse, Twist, panel opsi yang mengulang bridge dari snapshot dan menutup diri setelah undo. Tes Node `bridge_edge_test.js` 7 kasus lulus.
- Seleksi edge: mode edge menyimpan `editSelection.edges`. Alt+klik dengan mouse lulus di kubus.
- Separate (P): By Selection, By Loose Parts, By Material lulus di desktop.
- Camera View, Safe Areas (5% dan 10%), Show Sensor: lulus di desktop.
- Undo berjalan benar.
- Menu Import: satu item "Import ›" yang dilipat, 7 format. Lulus di desktop.
- GLB round-trip (`rok_smk_v16.glb`): SAMA. 61 node, 3 mesh, 1 skin unik, 3592 segitiga.
- Reverse dan Twist: mengubah pasangan di browser.

**Selesai, belum dites:**
- DOF Blades, Rotation, Ratio: tersimpan di data kamera. Efek visual belum.

**Koreksi yang sudah dilakukan (jangan diulang):**
- Klaim "segitiga 2280 diperbaiki" sebelumnya salah. Penyebab yang benar: welding vertex berposisi sama. Sudah diatasi dengan vertex salinan (lulus tes Node).
- Klaim "undo rusak" sebelumnya salah. Undo berjalan.
- Klaim "hair_blonde tanpa skin" sebelumnya salah. Node memakai skin 1.
- Klaim md5 "53221f04" sebagai "build di repo" sebelumnya salah. Itu build lokal yang tidak pernah dikomit.

**Pekerjaan terbuka** (lihat bagian 6): verifikasi build otomatis (jalankan sekali manual, lalu cek `build-info.txt`), tes sentuhan di HP oleh pengguna, rig FBX, Bridge sesuai Blender, nama GLB.

## 11. Jebakan teknis (dari sesi ini)
- `selectObject(id)` menerima **id**, bukan objek.
- Undo membuat ulang objek dari snapshot. Setelah undo, referensi objek lama tidak berlaku. Cari ulang objek lewat `name` atau `id`.
- Di Chromium headless, dialog simpan tidak bisa tampil. Nonaktifkan dengan `ctx.add_init_script("delete window.showSaveFilePicker;")`.
- `window.studio.state` dan `window.studio.getPoly` tersedia di build biasa. `window.__st` hanya di build debug.
- `window.studio.camView()` mengembalikan objek kamera aktif (atau null).
- `PolyBridge` dan `BridgePanel` ada di `window`. `window.PolyLib.PolyMesh` adalah class asli: pakai untuk tes yang butuh `addVertex` asli (skin).
- Tes Node untuk blok app: baca `02_bridge.js` lewat `vm` (lihat `tests/bridge_edge_test.js`). File blok lain tidak bisa dibaca langsung karena potongan dari satu IIFE.
- Hasil tes browser yang "tidak berubah" bisa karena membaca objek lama. Selalu cari ulang objek sebelum membaca hasil.
- Seleksi tes browser: set `state.editSelection` dengan `{ objId, vertIndices, faceIndices, poly: true, edges }`, lalu set `state.interactionMode = 'edit'`. Pemilihan lewat sentuhan tidak dipakai di tes ini.
- Tap di HP untuk tes: `pg.touchscreen.tap(x, y)` di Playwright bekerja pada tombol di pojok kanan bawah.

## 12. Tes yang tersedia (di repo)
- `tests/glb_roundtrip_test.py <model.glb>`: impor GLB, export, impor ulang, bandingkan triangle, mesh, skin unik, dan node (tanpa Cube). Butuh Playwright dan Chromium. Model tidak disimpan di repo. Status terakhir: SAMA.
- `tests/bridge_edge_test.js`: tes Node untuk Bridge dan seleksi edge. Jalankan dengan `node tests/bridge_edge_test.js`. Status terakhir: 7 kasus LULUS.
- `tests/bridge_merge_test.js`: tes Node untuk Merge dan Merge Factor. Jalankan dengan `node tests/bridge_merge_test.js`. Status terakhir: 13 kasus LULUS.
- Tes browser (tombol Bridge HP, Merge end-to-end, panel Bridge, Separate, Camera View, Alt+klik, DOF, Import menu) belum disimpan sebagai file di repo. Skrip ada di container `/home/claude` dan isinya diringkas di bagian 10.

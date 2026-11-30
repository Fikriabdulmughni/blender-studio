# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

File ini untuk AI berikutnya. Baca bagian yang diperlukan saja. Bagian 10 adalah status terbaru.

## 1. Basis proyek
- Basis resmi adalah folder `split/` (source modular).
- `blender_studio.html` di root adalah hasil build dari `split/`. Jangan edit HTML itu langsung.
- Build: `cd split && python3 build.py ../blender_studio.html`
- Build terbaru (02 Des 2026, 15:00 WIB): md5 `a0239714adfa1383c4c6aa026d483818`, 1912169 byte. Build berikutnya akan berbeda karena ada patch sementara di `build.py` (lihat `FBX_TUGAS.md`) dan perubahan Bridge (lihat bagian 10).
- Blok `app_main` adalah potongan dari satu IIFE. Jangan jalankan `node --check` langsung ke file blok. Cek sintaks dari HTML hasil build (ambil `<script>` terbesar, tanpa `src=`).

## 2. Tiga file inti
Diminta pengguna saat kuota hampir habis:
1. `split/` (template.html, blocks/, build.py, README.md)
2. `tests/` (skrip tes)
3. `HANDOFF.md` (catatan serah terima, prosedur PERINTAH CEPAT)

Saat pengguna minta "kirim 3 file inti", ikuti bagian 9.

## 3. Aturan kerja dari pengguna (wajib)
- **Commit dan push otomatis** setiap ada perubahan. Jangan tunggu diminta.
- **Setiap commit dan push wajib memperbarui bagian 10 file ini.** Tidak ada pengecualian.
- **Tes hanya dijalankan setelah pengguna setuju.** Jangan jalankan tes sendiri.
- **Tes dengan jeda** (pengguna minta "tes dengan jeda" atau sejenisnya): bagi tes menjadi beberapa jeda kecil. Di **setiap jeda** wajib: (1) commit perubahan, (2) push, (3) perbarui bagian 10 dengan hasil jeda itu. Baru lanjut ke jeda berikutnya. Ini berlaku juga untuk pekerjaan dengan jeda, bukan hanya tes.
- **Mode otomatis dengan jeda** (pengguna minta "lanjut otomatis" atau "lanjut tanpa jeda"): kerjakan terus. Checkpoint tetap wajib di setiap jeda. Berhenti untuk bertanya hanya kalau ada keputusan yang tidak bisa diambil sendiri.
- **Operasi besar** (membangun HTML, menulis file besar) didahului catatan status singkat di bagian 10.
- **Hemat token.** Jangan baca `vendor_*` kecuali perlu. Jangan kirim HTML utuh kalau tidak diminta.
- Jawab dalam bahasa Indonesia sederhana. Di HP, tulis langkah satu per satu.
- Pengguna pakai HP Android. Tes di HP hanya setelah pengguna mengizinkan.

## 3b. Kuota dan jeda
- Peringatan kuota dari sistem adalah patokan utama. Begitu muncul, berhenti, catat kondisi di bagian 10, lalu beri tahu pengguna.
- Langkah dibuat kecil dan bisa berhenti kapan saja. Jeda bukan kegagalan.
- File besar (di atas sekitar 20 KB) tidak bisa diubah sebagian lewat konektor GitHub. Harus menulis ulang seluruh file. Pertimbangkan itu sebelum mulai.

## 4. Cara mengedit
- Fitur baru ditulis di `split/blocks/app_custom/`, lalu build. Build mengambil semua file di folder itu secara otomatis.
- **Perhatian:** `app_custom` adalah `<script>` terpisah di scope global, sedangkan `app_main` dan `app_keys` berada dalam satu IIFE. Fungsi di `app_main` tidak bisa di-override dari `app_custom`.
- Perubahan di blok inti (`app_main`, `app_keys`, dll.) hanya bila perlu. Baca `split/README.md` dulu.
- Setelah mengedit: build, cek sintaks dari HTML, commit, push. Jangan commit file yang tidak berubah.
- Jangan menulis ulang file besar dari potongan. Ambil file utuh dulu, cek awal dan akhirnya, baru ubah.

## 5. Status fitur
- Sudah ada dan dikenal berjalan: Data Kamera, DOF (Camera View dan render), frame Camera View mengikuti resolusi output, gizmo (sudah dinyatakan selesai oleh pengguna), rotasi Euler urutan Blender, memori scroll panel saat undo/redo, scrub angka, Pivot, Select, panel keyboard, 3D Cursor, undo/redo (dicek Subdivide dan Bridge), Camera View dengan Safe Areas dan Show Sensor (desktop), Separate (P) By Selection / By Loose Parts / By Material (desktop), Alt+klik loop edge (desktop), Bridge Edge Loops dengan opsi Number of Cuts, Twist, Reverse, Interpolation Linear/Smooth, dan Merge (baru, belum dites), tombol di bar edit mode.
- Import/export GLB: round-trip SAMA di model `rok_smk_v16.glb` (lihat bagian 12).
- Import/export FBX: round-trip diuji untuk nama, vertex, dan transform. **Tulang (rig) FBX belum lengkap** (lihat `FBX_TUGAS.md`).

## 6. Yang belum dikerjakan (pilih sesuai permintaan pengguna)
- **Rig FBX** (tulang tanpa bobot ikut diekspor, dedupe tulang saat impor): patch sementara ada di `build.py`, perubahan permanen di `08.js` belum. Detail di `FBX_TUGAS.md`. Tes butuh izin pengguna.
- **Bridge Edge Loops sesuai Blender**: daftar lengkap dan urutan kerja ada di `BRIDGE_TUGAS.md`. Yang belum ada: Blend Path, Blend Surface (opsi Smooth harus diganti), Smoothness, Connect Loops untuk lebih dari dua loop, Profile Factor, Profile Shape, dan menu Edge. Dua item pertama dan Profile Shape butuh referensi perilaku Blender sebelum ditulis.
- **Nama GLB saat round-trip**:
  - Underscore di awal hilang saat export (`_rootJoint` jadi `rootJoint`). Penyebab: `sanitizeExportName` di `app_main/07.js`. Perbaikan aman, belum diterapkan.
  - Titik hilang saat impor (`72b...fbx` jadi tanpa titik). Penyebab: Three.js r128 `PropertyBinding.sanitizeNodeName`. Titik itu pemisah path animasi, jadi mengubahnya berisiko. Perlu keputusan pengguna.
  - Perilaku Blender untuk kedua hal ini belum diverifikasi.
- **Segitiga luas nol**: dipertahankan saat impor (vertex salinan). Di export, ikut. Blender juga perlu dicek.
- **Show Sensor**: kotak sensor masih berimpit dengan bingkai. Perlu screenshot referensi Blender.
- **Background Images, Show Mist**: masih tersimpan saja, belum berpengaruh.
- **DOF**: Blades, Rotation, Ratio tersimpan dan dipakai di render. Efek visual pada bokeh belum diverifikasi.
- **Custom Properties**: masih placeholder.
- **Ortho di Camera View**: masih berupa pendekatan.
- **Rig dan armature dari `.blend`**: belum didukung.
- **Shortcut H** (sembunyikan objek): belum ada fungsinya. Cek dulu sebelum menambah tombol.
- **Tes di HP** (belum dilakukan, menunggu izin pengguna):
  - Menu Import (satu item "Import ›" yang dilipat).
  - Overlay Safe Areas dan Show Sensor.
  - Bridge: pilih dua loop edge dengan sentuhan, tekan tombol, dan panel opsi (termasuk Merge).
  - Separate (P) dan DOF.

## 7. Catatan repo dan push
- Repo: `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
- Sebelum menyatakan "belum di-push", cek dengan `git fetch origin <branch>` lalu `git rev-list --count origin/<branch>..HEAD`.
- Token yang pernah dibagikan di chat dianggap bocor. Jangan dipakai, dan jangan disimpan di repo, `.git/config`, atau file mana pun. Minta token baru dari pengguna bila diperlukan, dan sarankan pengguna mencabut token lama.
- Kalau push gagal dengan "failed to push some refs", cek dulu apakah remote punya commit yang tidak ada di lokal. Kalau tidak, coba lagi.
- Prompt sesi berikutnya: `PROMPT_SESI_BERIKUTNYA.md`.

## 8. Jika pengguna hanya memberi tiga zip (tanpa akses repo)
1. Ekstrak tiap zip ke folder kosong (`incoming/split`, `incoming/tests`, `incoming/handoff`).
2. Pastikan repo bisa diakses. Jika tidak, beri tahu pengguna dan minta akses.
3. Salin `split/` ke `split/` di repo, `tests/` ke `tests/`, `HANDOFF.md` ke root. Gabungkan dengan hati-hati jika ada perubahan.
4. Build ulang, commit, push (lihat bagian 3).
5. Jangan jalankan tes. Jangan kirim HTML utuh kecuali diminta.

## 9. Saat pengguna minta "3 file inti"
1. Perbarui "STATUS TERAKHIR" di `HANDOFF.md` dengan tanggal dan jam (WIB).
2. Perbarui bagian 5, 6, dan 10 file ini.
3. Build, cek sintaks dari HTML, commit, push.
4. Kirim tiga file inti ke pengguna: `HANDOFF.md`, `blender_studio_split.zip`, `blender_studio_tests.zip`.

## 10. Status terbaru (diperbarui 02 Des 2026, 15:00 WIB)

**Langkah 1 Bridge: Merge dan Merge Factor (ditulis, BELUM DITES):**
- `split/blocks/app_custom/02_bridge.js` (commit `f686e86`): fungsi `mergePairs` dipanggil dari `bridgeLoops` bila `opts.merge` aktif. Vertex pasangan A dan B digabung jadi satu vertex di posisi `lerp(A, B, factor)`. Face dipetakan ulang, face yang jadi tidak valid dibuang, vertex yang tidak dipakai dibuang dan bobot tulang dirapikan.
- `split/blocks/app_custom/03_bridge_panel.js` (commit `eefb31d`): kontrol Merge (checkbox) dan Merge Factor (0 sampai 1) di panel.
- Perilaku default (tanpa Merge) tidak berubah.
- **Belum dicek:** apakah tombol Bridge di `app_main` meneruskan `state.bridgeOpts` ke `bridgeLoops`. Panel menyimpan opsi di sana, tapi pemanggilannya belum dibaca.

**Temuan dari `app_polylib/01.js` (dibaca, tanpa perubahan):**
- `PolyMesh` punya `addVertex(x,y,z,parents)`, `addFace`, `edges()`, `validate()`, dan operasi edit lain (extrude, inset, knife, loop cut, bevel, subdivide, dan lain-lain).
- `window.PolyLib` mengekspor semua operasi itu. Blok `app_polylib` dimuat sebagai `<script>` terpisah.

**Langkah berikutnya (urut):**
1. Baca pemanggilan `PolyBridge.bridgeLoops` di `app_main` untuk memastikan opsi Merge sampai ke fungsi.
2. Tes Merge (Node atau browser) hanya setelah pengguna setuju.
3. Blend Path, Blend Surface, Smoothness, Profile, dan Connect Loops menunggu referensi perilaku Blender.
4. Menu Edge butuh cara menambah menu tanpa mengubah `template.html` besar secara penuh. Belum diputuskan.

**Rig FBX (tidak berubah):**
- Keputusan pengguna: setiap tulang ditulis sebagai Cluster, termasuk tulang tanpa bobot.
- Patch sementara ada di `split/build.py` (commit `18060ad`). Perubahan permanen di `08.js` belum ada. Aturan penghapusan ada di `PROMPT_SESI_BERIKUTNYA.md`.

**Selesai dan dites (sebelum sesi ini):**
- Bridge Edge Loops: tombol di bar edit mode, operasi dengan data edge terpilih, jumlah titik beda (segitiga), Number of Cuts, Interpolation (Linear, Smooth), Reverse, Twist, panel opsi yang mengulang bridge dari snapshot dan menutup diri setelah undo. Tes Node 7 kasus lulus (`tests/bridge_edge_test.js`). Tes browser lulus: tombol Bridge dengan edge (6 -> 10), undo kembali (6), panel tertutup.
- Seleksi edge: mode edge menyimpan `editSelection.edges`. Alt+klik dengan mouse lulus di kubus (4 edge sejajar, wajar).
- Separate (P): By Selection, By Loose Parts, By Material lulus di desktop.
- Camera View, Safe Areas (5% dan 10%), Show Sensor (outline dan label "Sensor 36 mm (auto)"): lulus di desktop.
- Undo: berjalan benar (sebelumnya dikira bug, ternyata kesalahan tes).
- Menu Import: satu item "Import ›" yang dilipat, 7 format. Lulus di desktop.
- GLB round-trip (`rok_smk_v16.glb`): SAMA. 61 node, 3 mesh, 1 skin unik, 3592 segitiga, tanpa error. Impor node kosong non-bone sebagai empty (commit 095e197). Skin dibagi per armature (export).
- Reverse dan Twist: mengubah pasangan di browser.

**Selesai, belum dites:**
- DOF Blades, Rotation, Ratio: tersimpan di data kamera. Efek visual belum.

**Koreksi yang sudah dilakukan (jangan diulang):**
- Klaim "segitiga 2280 diperbaiki" sebelumnya salah. Penyebab yang benar: welding vertex berposisi sama. Sudah diatasi dengan vertex salinan (lulus tes Node).
- Klaim "undo rusak" sebelumnya salah. Undo berjalan.
- Klaim "hair_blonde tanpa skin" sebelumnya salah. Node memakai skin 1.

**Pekerjaan terbuka** (lihat bagian 6): rig FBX, Bridge sesuai Blender (Merge sudah ditulis, belum dites), nama GLB (underscore aman; titik perlu keputusan), tes di HP.

## 11. Jebakan teknis (dari sesi ini)
- `selectObject(id)` menerima **id**, bukan objek.
- Undo membuat ulang objek dari snapshot. Setelah undo, referensi objek lama tidak berlaku. Cari ulang objek lewat `name` atau `id`.
- Di Chromium headless, dialog simpan tidak bisa tampil. Nonaktifkan dengan `ctx.add_init_script("delete window.showSaveFilePicker;")`.
- `window.studio.state` dan `window.studio.getPoly` tersedia di build biasa. `window.__st` hanya di build debug.
- `window.studio.camView()` mengembalikan objek kamera aktif (atau null).
- `PolyBridge` dan `BridgePanel` ada di `window`. `window.PolyLib.PolyMesh` adalah class asli: pakai untuk tes yang butuh `addVertex` asli (skin).
- Tes Node untuk blok app: baca `02_bridge.js` lewat `vm` (lihat `tests/bridge_edge_test.js`). File blok lain tidak bisa dibaca langsung karena potongan dari satu IIFE.
- Hasil tes browser yang "tidak berubah" bisa karena membaca objek lama. Selalu cari ulang objek sebelum membaca hasil.

## 12. Tes yang tersedia (di repo)
- `tests/glb_roundtrip_test.py <model.glb>`: impor GLB, export, impor ulang, bandingkan triangle, mesh, skin unik, dan node (tanpa Cube). Butuh Playwright dan Chromium. Model tidak disimpan di repo. Status terakhir: SAMA.
- `tests/bridge_edge_test.js`: tes Node untuk Bridge dan seleksi edge. Jalankan dengan `node tests/bridge_edge_test.js`. Status terakhir: 7 kasus LULUS. Belum ada kasus untuk Merge.
- Tes browser lain (panel Bridge, Separate, Camera View, Alt+klik, DOF, Import menu) belum disimpan di repo.

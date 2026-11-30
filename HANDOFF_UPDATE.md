# HANDOFF UPDATE: baca ini dulu sebelum mengerjakan apa pun

File ini untuk AI berikutnya. Baca bagian yang diperlukan saja. Bagian 10 adalah status terbaru.

## 1. Basis proyek
- Basis resmi adalah folder `split/` (source modular).
- `blender_studio.html` di root adalah hasil build dari `split/`. Jangan edit HTML itu langsung.
- Build: `cd split && python3 build.py ../blender_studio.html`
- Build terbaru (02 Des 2026, 15:00 WIB): md5 `a0239714adfa1383c4c6aa026d483818`, 1912169 byte.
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
- **Perhatian:** `app_custom` mungkin berada di scope berbeda dari `app_main`. Blok `app_custom/01.js` mengakses fungsi aplikasi lewat `window.studio`. Jadi jangan asumsikan fungsi di `app_main` bisa di-override dari `app_custom`.
- Perubahan di blok inti (`app_main`, `app_keys`, dll.) hanya bila perlu. Baca `split/README.md` dulu.
- Setelah mengedit: build, cek sintaks dari HTML, commit, push. Jangan commit file yang tidak berubah.
- Jangan menulis ulang file besar dari potongan. Ambil file utuh dulu, cek awal dan akhirnya, baru ubah.

## 5. Status fitur
- Sudah ada dan dikenal berjalan: Data Kamera, DOF (Camera View dan render), frame Camera View mengikuti resolusi output, gizmo, rotasi Euler urutan Blender, memori scroll panel saat undo/redo, scrub angka, Pivot, Select, panel keyboard, 3D Cursor, undo/redo (dicek Subdivide dan Bridge), Camera View dengan Safe Areas dan Show Sensor (desktop), Separate (P) By Selection / By Loose Parts / By Material (desktop), Alt+klik loop edge (desktop), Bridge Edge Loops (tombol di bar edit mode, dengan panel opsi).
- Import/export GLB: round-trip SAMA di model `rok_smk_v16.glb` (lihat bagian 12).
- Import/export FBX: round-trip diuji untuk nama, vertex, dan transform. **Tulang (rig) FBX belum lengkap** (lihat bagian 10).

## 6. Yang belum dikerjakan (pilih sesuai permintaan pengguna)
- **Rig FBX** (tulang tanpa bobot ikut diekspor, dedupe tulang saat impor): belum dikerjakan. Lihat bagian 10 untuk keputusan dan hambatannya.
- **Bridge Edge Loops**:
  - Menu Edge di menu atas belum ada. Sekarang tombol ada di bar edit mode.
  - Smoothness dan Remove Faces dari Blender belum ada.
  - Interpolation hanya Linear dan Smooth. Pilihan lain di Blender belum dicek.
  - Perilaku belum dibandingkan dengan Blender sungguhan.
- **Nama GLB saat round-trip**:
  - Underscore di awal hilang saat export (`_rootJoint` jadi `rootJoint`). Penyebab: `sanitizeExportName` di `app_main/07.js`. Perbaikan aman, belum diterapkan.
  - Titik hilang saat impor (`72b...fbx` jadi tanpa titik). Penyebab: Three.js r128 `PropertyBinding.sanitizeNodeName`. Titik itu pemisah path animasi, jadi mengubahnya berisiko. Perlu keputusan pengguna.
  - Perilaku Blender untuk kedua hal ini belum diverifikasi.
- **Segitiga luas nol**: dipertahankan saat impor (vertex salinan). Di export, ikut. Blender juga perlu dicek.
- **Gizmo yang mirip Blender**: perlu screenshot referensi dari pengguna.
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
  - Bridge: pilih dua loop edge dengan sentuhan, tekan tombol, dan panel opsi.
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

**Jeda FBX 5 (keputusan dan temuan, belum ada perubahan kode):**
- **Keputusan dari pengguna:** rig FBX harus seperti di Blender. Artinya setiap tulang ditulis sebagai Cluster di file FBX, termasuk tulang tanpa bobot (`Indexes` kosong).
- **Temuan baru:** blok `app_custom/01.js` mengakses fungsi aplikasi lewat `window.studio`, bukan langsung. Jadi `app_custom` kemungkinan berada di scope berbeda dari `app_main`. Override `exportFBX` dari `app_custom` **kemungkinan tidak berlaku** untuk tombol Export.
- **Jalan yang tersisa:** ubah `exportFBX` langsung di `split/blocks/app_main/08.js`. Ini butuh menulis ulang file 58 KB lewat GitHub. Sesi dengan kuota kecil tidak aman melakukannya.
- **Yang perlu dilakukan sesi berikutnya** (jeda 6): cari dulu di mana `exportFBX` dipanggil dan di scope mana, lalu tulis ulang `08.js` dalam satu langkah dengan perubahan kecil: pada `exportFBX`, ganti `if (w > 0 && j < perJoint.length)` dan `if (!jo || !uidById.has(jo.id) || perJoint[j].idx.length === 0) return;` agar tulang tanpa bobot tetap ditulis sebagai Cluster kosong. Tes round-trip FBX butuh izin pengguna dulu.

**Jeda FBX 4 (rencana, belum ada perubahan kode):**
- Rencana: tulis Cluster untuk setiap tulang, termasuk tulang tanpa bobot.
- Hambatan: file besar, scope `app_custom`, dan belum diketahui apakah `FBXLoader` membangun ulang tulang dari Cluster kosong.

**Jeda FBX 3 (dibaca):**
- `importLoadedGroupWithTransforms` di `08.js`: untuk mesh ber-skin, bobot dan tulang disimpan lewat `buildSkinRuntime` (`jointObjs`, `inverseBinds`). Tulang `RestPose` dilewati. Dedupe tulang saat impor belum terlihat.
- `exportFBX` di `08.js`: tulang tanpa bobot dilewati, sehingga hilang saat round-trip.

**Jeda FBX 2 (dibaca):** `09.js` dibaca sebagian (sampai bagian UV Editor). Alur impor FBX: `FBXLoader`, lalu `restoreFbxRawNames`, lalu `importLoadedGroupWithTransforms`.

**Jeda FBX 1 (dibaca):** daftar `split/blocks/app_main` sudah dibaca: 14 file. Yang besar: `14.js` (63 KB), `08.js` (59 KB), `09.js` (53 KB).

**Selesai dan dites:**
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

**Pekerjaan terbuka** (lihat bagian 6): rig FBX (jeda FBX 5 di atas), menu Edge, Smoothness dan Remove Faces, nama GLB (underscore aman; titik perlu keputusan), tes di HP.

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
- `tests/bridge_edge_test.js`: tes Node untuk Bridge dan seleksi edge. Jalankan dengan `node tests/bridge_edge_test.js`. Status terakhir: 7 kasus LULUS.
- Tes browser lain (panel Bridge, Separate, Camera View, Alt+klik, DOF, Import menu) belum disimpan di repo.

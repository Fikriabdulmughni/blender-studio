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
- Bridge Edge Loops: fungsi inti ada di `split/blocks/app_custom/02_bridge.js` sebagai `window.PolyBridge` (`bridgeLoops`, `findSelectedLoops`), sudah diuji di Node. **Menu Edge > Bridge Edge Loops dan operasinya belum ada.** Langkah yang disarankan (untuk sesi dengan kuota cukup):
  1. Ambil `split/blocks/app_main/14.js` UTUH dari repo. Periksa awal file (harus ada kode awal, bukan potongan tengah) dan akhirnya (`});` penutup DOMContentLoaded).
  2. Di objek `window.studio`, tambahkan `getPoly` dan `syncPolyToGeometry` agar modul bisa mengubah mesh.
  3. Buat `split/blocks/app_custom/03_bridge_op.js` yang memanggil `PolyBridge` lalu `syncPolyToGeometry`.
  4. Build, commit, push. Tes hanya setelah pengguna setuju.
- Gizmo yang mirip Blender (perlu screenshot referensi dari pengguna).
- Safe Areas: sudah tampil sebagai overlay di Camera View (Action 3.5%, Title 10%). Belum dites di HP.
- Show Sensor: overlay sudah ada, tetapi kotak sensor masih berimpit dengan bingkai frame. Perlu screenshot referensi Blender.
- Background Images, Show Mist: masih tersimpan saja, belum berpengaruh.
- DOF Blades, Rotation, dan Ratio: masih tersimpan saja.
- Custom Properties: masih placeholder.
- Ortho di Camera View masih berupa pendekatan.
- Rig dan armature dari `.blend` belum didukung.
- Shortcut H (sembunyikan objek) belum ada fungsinya di app. Cek dulu sebelum menambahkan tombol.
- Perbaikan rig FBX (cluster untuk tulang tanpa bobot, dedupe tulang saat impor): belum ada di repo. Dokumen dari sesi lain yang mencatat perbaikan ini tidak sesuai dengan kode repo. Kerjakan ulang dari awal, dan tunda sampai pengguna setuju.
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

## 10. Status terbaru (diperbarui 02 Des 2026, 14:00 WIB)
- Sesi ini mengikuti `PROMPT_SESI_BERIKUTNYA.md`, lalu atas perintah pengguna "seperti Blender" menyimpang di satu poin (pesan jumlah titik berbeda dihapus).
- Bridge Edge Loops (tombol di bar edit mode, setelah Loop Cut):
  - Commit e95131a: `getPoly` dan `syncPolyToGeometry` diekspos lewat `window.studio`.
  - Commit a9c1035: operasi `bridge` di `polyExtraOp` (`app_main/04.js`), daftar op di `06.js`, tombol di `template.html`.
  - Commit d38462a dan 38b072b: `app_custom/02_bridge.js` untuk jumlah titik berbeda (zipper, segitiga), Number of Cuts, Interpolation (Linear, Smooth), Reverse, Twist. Bug satu lapisan ekstra sudah diperbaiki (38b072b).
  - Commit 9bc3e8c: panel opsi `app_custom/03_bridge_panel.js` (`window.BridgePanel`). Muncul setelah bridge. Perubahan nilai mengulang bridge dari snapshot. Tutup otomatis saat mesh berubah dari luar.
  - Commit ini: Reverse untuk jumlah titik sama memilih pasangan arah yang berlawanan. Sebelumnya tidak mengubah apa pun (bug).
- Tes browser headless (disetujui pengguna, hanya membaca dan mengubah state sesi, repo tidak diubah):
  - Smooth beda dari Linear (cuts 2): lulus.
  - Jumlah titik berbeda 4 vs 3: 7 segitiga, tanpa face cacat: lulus.
  - Twist mengubah pasangan: lulus. Reverse: diperbaiki, belum diuji ulang di browser.
  - Loop terbuka 3 vs 3: 2 quad: lulus.
  - Skin: vertex baru punya bobot total 1: lulus (memakai PolyMesh asli).
  - Tombol Bridge di jalur asli: menambah 4 face dan membuka panel: lulus.
  - Panel: Number of Cuts 1 menghasilkan 14 face, 12 vertex. Close menutup panel. Perubahan mesh dari luar menutup panel: lulus.
- KOREKSI UNDO: sebelumnya dilaporkan sebagai bug. Ternyata kesalahan tes: undo membuat ulang objek, jadi referensi objek lama tidak diperbarui. Setelah dicari ulang by name, undo berjalan benar untuk Subdivide (24 -> 6) dan Bridge (10 -> 6).
- Perbaikan panel Bridge (jeda ini, belum dites ulang di browser): panel tertutup otomatis kalau objek sudah tidak ada di scene (mis. setelah undo). Sebelumnya panel tetap terbuka setelah undo. Redo juga dijaga agar tidak jalan ke objek yang sudah terlepas.
- Risiko deteksi loop (dicek di Node, bukan tes browser): `findSelectedLoops` hanya melihat vertex terpilih, tanpa data edge. Untuk seleksi kubus top+bottom hasilnya benar (2 loop of 4), tapi itu karena urutan kebetulan: vertex berderajat 3 membuat hasilnya bergantung urutan. Perbaikan yang benar perlu menyimpan edge yang terpilih di mode edge (`state.editSelection`). Itu perubahan besar di model seleksi. Menunggu keputusan pengguna.
- Pekerjaan edge (sedang berjalan, dengan jeda):
  - Jeda 1 (commit ini): pemilihan edge di mode edge (`app_main/03.js`) menyimpan pasangan edge di `state.editSelection.edges`. Alt+klik menyimpan seluruh loop. Multi-select menggabungkan edge sebelumnya. Di luar mode edge, `edges` tidak diisi.
  - Jeda 2 (commit ini): `findSelectedLoops(mesh, selVerts, edges)` memakai hanya edge yang terpilih bila `edges` ada. Tanpa `edges`, cadangan lama dipakai. Bridge meneruskan `editSelection.edges`.
  - Jeda 3 (tes Node, disetujui pengguna, LULUS semua): (1) cincin atas+bawah hanya edge: 2 loop of 4 tertutup; (2) satu cincin: 1 loop; (3) tanpa edge (cadangan): tetap berjalan; (4) edge duplikat tidak menggandakan loop; (5) bridge dari edge: 4 face. Belum dites di browser dan di HP.
  - Tes browser (disetujui pengguna, LULUS): tombol Bridge dengan data edge terpilih di kubus menambah 4 face (6 -> 10), panel terbuka. Undo mengembalikan ke 6 face dan panel tertutup. Tidak ada error halaman.
  - Batasan tes: Alt+klik dengan mouse sungguhan belum diuji. Data edge di tes dibuat langsung di state. Belum dites di HP.
- Tes yang belum dites (disetujui pengguna, dikerjakan per jeda):
  - Jeda 1 (desktop, bukan HP, LULUS): Reverse dan Twist di browser mengubah pasangan. Menu Import berisi 7 format (FBX, Collada, glTF, USD, OBJ, PLY, STL). Item "Import Image" muncul di dua tempat (menu File dan tab Material), bukan duplikat.
  - Jeda 2 (desktop, LULUS, dikoreksi): Camera View sebelumnya dikira bermasalah. Penyebabnya kesalahan tes: `selectObject` menerima id, bukan objek. Setelah dikoreksi: Camera View aktif (overlay tampil), Safe Areas menampilkan 2 kotak, Show Sensor menambah outline dan label "Sensor 36 mm (auto)". Tidak ada error halaman. Alt+klik dengan mouse: lulus (jeda 3).
  - Jeda 3 (desktop, LULUS): Alt+klik dengan mouse pada edge kubus: masuk mode edit dan edge, lalu seleksi berisi 4 edge dan 8 vertex. Itu wajar: loop edge pada kubus adalah 4 edge sejajar.
  - Jeda 4 (desktop, LULUS): Separate (P) lewat menu popup. By Selection: 1 face dipisah dari 6 (5 + 1). By Loose Parts: 2 bagian 6 + 6. By Material: 2 bagian 3 + 3. Tidak ada error.
  - Jeda 5 (desktop, LULUS sebagian): DOF Blades 6, Rotation 30, Ratio 0.5, dan DOF on tersimpan di data kamera (`camera.dof`). Tidak ada error. Efek visual pada bokeh belum diverifikasi, karena sulit dibaca dari skrip headless.
  - Tetap di luar tes (HP): sampai pengguna mengizinkan.
- Cek nama GLB (diselidiki, belum diperbaiki):
  - Titik hilang (`72b…fbx` jadi `72b…fbx` tanpa titik): terjadi di IMPOR. Three.js r128 (GLTFLoader) memakai `PropertyBinding.sanitizeNodeName`, yang menghapus `[ ] . : /`. Titik adalah pemisah path animasi, jadi mengubah sanitasi ini berisiko merusak animasi. Perlu keputusan terpisah.
  - Underscore awal hilang (`_rootJoint` jadi `rootJoint`): terjadi di EXPORT. `sanitizeExportName` (`app_main/07.js`) memotong `_` di awal dan akhir (`/^_+|_+$/`). Perbaikan aman: hapus pemotongan underscore, fallback tetap untuk nama kosong. Belum diterapkan.
  - Perilaku Blender untuk kedua hal ini belum diverifikasi.
- Yang belum ada: Smoothness dan Remove Faces dari Blender. Interpolation baru Linear dan Smooth. Menu Edge di menu atas (pengguna memilih tombol di bar).
- Belum dites di HP dan belum dibandingkan dengan Blender sungguhan.
- GLB, jeda 1 (KOREKSI): sebelumnya dilaporkan "diperbaiki ke 2280 segitiga". Itu SALAH. Perbaikan di salinan tidak mengubah hasil (tetap 2232). Penyebab sebenarnya: 48 segitiga luas nol di `hair_blonde` punya dua vertex dengan posisi persis sama. `PL.PolyMesh.fromTriangleSoup` (`app_polylib`) menggabungkan vertex berposisi sama (welding), sehingga segitiga itu punya indeks ganda dan dibuang. Perubahan di repo sudah dibatalkan. Perlu keputusan: (a) terima sebagai perbedaan dari Blender (segitiga luas nol tidak terlihat), atau (b) ubah welding (berisiko untuk topologi).
- GLB, tes round-trip (dijalankan, pengguna setuju): hasil BERBEDA. Export 3556 segitiga (asli 3592 = 3544 + 12 Cube), 1 skin (asli 2), 4 mesh (asli 3, termasuk Cube). Skin turun ke 1 karena Rok, Object_7, dan hair_blonde punya daftar tulang yang sama. Blender kemungkinan juga begitu, tapi belum bisa dipastikan.
- GLB, jeda 3 (pilihan pengguna: b, tapi sempit): `app_polylib/01.js` `fromTriangleSoup`: segitiga yang indeksnya jadi ganda karena posisi sama sekarang diberi vertex salinan, bukan dibuang. Welding normal tidak berubah. Tes Node (disetujui): LULUS. `hair_blonde` 2280 segitiga (asli 2280). Face 2004 (sebelumnya 1957). Round-trip (disetujui, dijalankan): segitiga 3604 = 3592 asli + 12 Cube bawaan, jadi TIDAK ADA lagi segitiga yang hilang. Skin 1 vs 2: file asli punya dua skin dengan daftar tulang IDENTIK (48 tulang), jadi itu duplikasi, dan 1 skin per armature sudah sesuai. Tes masih berstatus BERBEDA karena membandingkan jumlah skin mentah dan ikut menghitung Cube bawaan. Perbaikan tes (599eb50): skin dibandingkan per daftar tulang unik, dan objek Cube bawaan diabaikan. Hasil tes ulang: SAMA (3592 segitiga, 3 mesh, 1 skin unik). Perbedaan yang masih terbuka: jumlah node 61 (asli) vs 58 (export). Penyebab (diselidiki, jeda 1-2): saat IMPOR, `app_main/08.js` (`nodesToImport`) hanya membuat objek untuk node yang punya mesh, bone, atau mesh di bawahnya. Node kosong berdiri sendiri (tanpa mesh dan tanpa children) dilewati: `Rok` dan `Object_7` (versi kosong, nama sama dengan mesh), dan `Object_6`. Karena itu tidak pernah ada di scene dan tidak ikut export. Blender mengimpor node kosong sebagai empty. Selain itu nama disanitasi: `72b...fbx` kehilangan titik dan `_rootJoint` menjadi `rootJoint`, dan itu mungkin juga berbeda dari Blender. Perbaikan (095e197, DITES): `app_main/08.js` `nodesToImport` sekarang juga mengimpor node kosong non-bone, non-mesh, non-kamera, non-lampu sebagai empty. Sudah build dan cek sintaks. Tes round-trip (disetujui, dijalankan): SAMA. 61 node, 3 mesh, 1 skin unik, 3592 segitiga, tanpa error. Tes sekarang juga membandingkan node (273921a).
- GLB, jeda 2 (dibuat sebelumnya): export membagi skin per armature. Sebelumnya tiap mesh membuat skinnya sendiri (3 skin). Sekarang mesh dengan daftar tulang yang sama memakai satu skin (`app_main/07.js`, `skinByJoints`). Sudah build dan cek sintaks. Tes round-trip (`tests/glb_roundtrip_test.py`) menunggu persetujuan pengguna. Target: skin 2 (tidak 3), segitiga tetap 3556 incl. Cube.
- Koreksi: sebelumnya tertulis `hair_blonde` tidak punya skin di file asli. Itu salah. Node `hair_blonde` memakai skin 1.
- Import/export: glTF dengan file pendamping sudah diperbaiki (93c74b6). Ekspor FBX dan round-trip impor berjalan.
- Selesai: nama objek FBX asli dikembalikan saat impor (7bd5270); round-trip FBX diuji (nama, vertex, transform sama).
- Selesai, belum dites di browser: DOF Blades/Rotation/Ratio memengaruhi bokeh (b21475e); Separate mode edit P: By Selection, By Loose Parts, By Material (ad52bcf).
- Selesai, belum dites di HP: menu Import sekarang satu item "Import ›" yang dilipat (bfd882c). Overlay Safe Areas dan Show Sensor (bed24d4).
- Fokus saat ini: modelling dan shortcut seperti Blender. Semua fitur harus sesuai perilaku Blender.
- Belum dikerjakan: lihat bagian 6.

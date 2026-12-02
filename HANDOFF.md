# PERINTAH CEPAT (baca dulu)
Jika pengguna berkata: "Aku mau kena limit nih, kirim 3 file inti" (atau kalimat serupa),
lakukan persis ini:
1. Pastikan `split/` sudah berisi perubahan terakhir. Build dulu: `cd split && python3 build.py`.
2. Zip ulang `blender_studio_split.zip` (isi folder `split/`) dan `blender_studio_tests.zip` (isi `tests/`).
3. Perbarui bagian "STATUS TERAKHIR" di bawah ini dengan apa yang sudah dan belum selesai.
4. Kirim 3 file ini ke pengguna dengan SendUserFile: `HANDOFF.md`, `blender_studio_split.zip`, `blender_studio_tests.zip`.
Jangan kirim HTML utuh kecuali diminta. Hemat token: jangan baca blok vendor_*.

# CARA MENAMBAH FITUR (untuk AI berikutnya)
Jangan ubah blok inti kecuali perlu. Tulis fitur baru di `split/blocks/app_custom/01.js` (sudah ada contoh), lalu build.
Pola yang dipakai:
    StudioKeys.register({
      id: 'custom-nama',        // unik
      label: 'Teks tombol',     // tampil di panel keyboard (⌨)
      group: 'Custom',
      title: 'Keterangan',
      action(mods) {            // mods = { Ctrl, Shift, Alt, id }
        studio.runSelect('type-MESH');   // contoh panggilan ke app
        studio.toast('Selesai');
      }
    });
Akses app lewat `window.studio` (dibuat di blocks/app_main/14.js): state, scene, camera, gizmo, toast, getSelectedObject, selectObject, runSelect, pushHistory, syncPropertiesFromSelected, updateOutliner, updateViewportStats, refreshSelectionOutlines.
Tambahkan `pushHistory('Nama')` sebelum mengubah data supaya bisa di-undo.
Tes: buat file seperti `tests/custom_test.py` (contoh ada di blender_studio_tests.zip), pakai `dbg_gz.html`.
Tombol tanpa `action` tetap bisa dipakai: `key` dan `mods` akan mengirim event keyboard.

# STATUS TERAKHIR (02 Des 2026, 12:52 WIB)
Update terbaru (sampai commit cc26665). Rincian lengkap di `STATUS.md` dan `HANDOFF_UPDATE.md`:
- UV Editor: header satu baris, maksimalkan, mode Sisi dan Pulau (tap dan dua jari), Pin, Pack Islands sudah jadi. Tes HP untuk Pin dan Pack Islands belum dikonfirmasi pengguna.
- Unwrap (LSCM, `app_custom/20_uv_unwrap.js`): ada pin ekstrema, pin simetri (dengan cadangan ekstrema), dan isi lubang (Fill Holes). Solver lolos `tests/uv_lscm_grid_test.js` (0 muka terbalik).
- Unwrap belum benar pada `Object_7`: 118 muka terbalik, semuanya di 5 chart berlubang. Blender (dan referensi) tidak punya flip.
- Referensi `Hasilunwarp1.glb` ternyata dibuat oleh aplikasi kita sendiri (generator "Blender Web Studio"), BUKAN Blender. File itu bebas flip. Langkah berikutnya: build versi historis dari git dan cari versi pembuatnya (lihat `PROMPT_SESI_BERIKUTNYA.md`).
- Belum ada: ABF, Minimum Stretch, Stitch, Average Islands Scale.
- Dari sesi sebelumnya (masih berlaku): Bridge, Merge, tombol P, impor FBX sudah dikonfirmasi pengguna (01 Des 2026).

# STATUS SEBELUMNYA (sampai commit ce6f55f, 01 Des 2026, 15:01 WIB)
Update terbaru (sampai commit ce6f55f):
- Panel operasi modular (OpLastPanel, `00_oplast.js`): Bridge, Move, Rotate, Resize (Scale). Bisa diseret dan menyimpan posisi, lipat, dan nilai terakhir. Angka di panel bisa diseret (2 px = 1 langkah).
- Panel Select bisa diseret, posisinya disimpan (`00a_float.js`).
- Tombol Bridge yang melayang sudah dihapus. Bridge lewat Ctrl+E (menu Edge, `04_edge_menu.js`).
- Bar keyboard dikelompokkan (Huruf, Kombinasi, Angka, F-Key, Lainnya) dengan menu Atur. Home, Ctrl+C, Ctrl+V disembunyikan default.
- Tes ekspor (GLB dan FBX): Bridge, modifier Array, undo/redo, dan tekstur sudah dites. Tekstur checker tidak ikut ekspor.
- Belum ada: Connect Loops, Smoothness, Profile, Blend Path, Blend Surface, Spin, Screw, Shrink/Fatten, Limited Dissolve, Dissolve, tombol H.
- Belum dikonfirmasi dari Blender: Scale (Resize) dan Rotate fieldnya hanya berdasarkan pengetahuan umum dan manual 4.1 (Rotate).

# STATUS SEBELUMNYA (01 Des 2026, 14:28 WIB)
Update sore lanjutan (commit 6807461 dan 994ca86):
- Panel opsi operator modular: `app_custom/00_oplast.js` (OpLastPanel). Panel Bridge memakai sistem ini: urutan field seperti Blender, tanpa tombol Close, pojok kiri bawah. Tes browser lulus (panel muncul, cuts memicu ulang bridge, panel tutup saat keluar Edit Mode).
- Tes kombinasi panel Bridge: tidak ada crash, NaN, atau face rusak. Dua poin perlu cek ke Blender: Merge mengabaikan Cuts dan Twist.
- Tes ekspor (GLB dan FBX, impor ulang): Bridge + cuts OK (36 segitiga), modifier Array OK (108 segitiga), undo/redo OK, tekstur checker TIDAK ikut (hanya warna dasar).
- Belum ada: Connect Loops, Smoothness, Profile, Blend Path, Blend Surface, Spin, Screw, Shrink/Fatten, Limited Dissolve, Dissolve, tombol H.

Update sore (basis: split, branch blend-multiversion-reader):
- Adjust Last Operation Select: pengguna menyatakan sudah beres (01 Des 2026). Notifikasi "Belum ada operasi" belum diverifikasi di HP.
- Shortcut F9 menampilkan atau menyembunyikan panel Adjust Last Operation Select (di 14.js). Tanpa operasi Select, F9 tidak membuka panel. Pattern di edit mode tetap tidak tampil.
- Tes headless (tes sementara, tidak ada di repo): Ratio 0 membuat seleksi kosong, Ratio 1 memilih semua vertex; F9 membuka dan menutup panel.
- Panel Adjust Last Operation Select, Random: Ratio sekarang skala 0 sampai 1 dengan default 0.5, sama seperti Blender (sebelumnya 0 sampai 100 dengan label "Ratio %"). Nilai di kode (`p.ratio`) ikut berubah.
- Belum diuji di browser. Belum diverifikasi: apakah Blender mengabaikan seleksi yang sudah ada saat Random dijalankan.
Update siang (basis: split, branch blend-multiversion-reader, lihat git log untuk commit terbaru):
- Ekspor FBX tampil di menu Export. Nama file tidak lagi `.txt` (Blob memakai application/octet-stream).
- Ekspor FBX menulis Material (warna difus) per mesh. Dikonfirmasi pengguna: warna tampil di HP.
- Impor FBX: induk tulang sebelumnya menunjuk ke dirinya sendiri (salinan dari FBXLoader). Diperbaiki, 48 tulang tampil di outliner.
- Teks Skin di viewport dihitung ulang dari objek yang ada.
- Undo: pengguna melaporkan file FBX tidak rusak lagi. Warna material tetap. Belum bisa direproduksi di headless, jadi dianggap teratasi kecuali ada langkah baru.
- Empty tampil sebagai Plain Axes seperti Blender (belum diuji di browser).
- Belum didukung: tekstur (gambar) dari GLB/FBX. Impor hanya membawa warna dasar.
- Belum dikerjakan: nama FBX kehilangan titik saat impor; Adjust Last Operation Select sudah diuji pengguna (01 Des 2026, selesai); bentuk tampilan tulang FBX beda panjang dari GLB.

Update dini hari (basis: split, branch blend-multiversion-reader):
- Import/export stabil: impor glTF dengan file pendamping (.gltf + .bin/tekstur) sudah diperbaiki (commit 93c74b6).
- Ekspor FBX (ASCII, FBX 7.4) berjalan; round-trip impor kembali menghasilkan 2 mesh tanpa error konsol.
- SELESAI (commit 7bd5270), FBX: nama objek asli dikembalikan saat impor (restoreFbxRawNames di blocks/app_main/09.js membaca baris Model::... dari teks FBX ASCII). Tes round-trip: nama, jumlah vertex, dan vertex dunia sama sebelum dan sesudah (selisih 0).
- Panel Adjust Last Operation Select: diverifikasi (Random, Pattern, More) di Chrome desktop, tanpa error.
- DOF: Blades, Rotation, dan Ratio sekarang memengaruhi bentuk bokeh (commit b21475e). Tes kecil di Camera View: tanpa error shader. Bentuk visual belum dicek.
- Separate (mode edit, tekan P): By Selection, By Loose Parts, By Material (commit ad52bcf). Belum dites di browser.
- BELUM: Show Mist; Bridge Edge Loops, Spin, Screw, Shrink/Fatten, Limited Dissolve, Dissolve; tombol H (sembunyikan objek).
- BELUM SELESAI, FBX: verifikasi geometri (jumlah vertex, posisi, bounding box) dan transform setelah round-trip belum dibandingkan.
- Adjust Last Operation untuk Select: sudah diuji pengguna (01 Des 2026, selesai).
- Belum dikerjakan: impor OBJ .mtl dan tekstur eksternal (OBJ/FBX/DAE), impor multi-file.

Update malam (basis: split, commit terbaru di branch blend-multiversion-reader):
- Bar keyboard: filter grup (Semua, Objek, Edit, Lihat, Umum, Custom), tombol seragam, tambah 1, 2, 3, Num . (Frame Selected), Num 0 (Camera View).
- Menu Select: tombol tersusun vertikal dan rata.
- Panel Select (Random, Pattern, More/Less) tampil dan bisa diubah; tampilan dirapikan seperti Adjust Last Operation Blender.
- Set Origin lengkap: Geometry to Origin, Origin to Geometry, Origin to 3D Cursor, Center of Mass (Surface dan Volume). Sudah dites untuk objek diputar dan diskalakan.
- Menu klik kanan objek: hanya item Blender, Set Origin sebagai submenu, shortcut di kanan.
- Outline kuning ikut bergeser setelah origin dipindah; titik origin ditampilkan untuk objek terpilih.
- Bar keyboard dirapikan; Shift+D di grup Objek; Ctrl+J dan Ctrl+A ditambahkan.
- Belum dikerjakan: lihat HANDOFF_UPDATE.md bagian 6.

Sudah selesai dan diuji di browser headless (ada di build terbaru):
- Gizmo move/rotate/scale: visual disembunyikan saat drag, outline objek terpilih jadi putih saat drag.
- Pivot Point: Median Point (default), 3D Cursor, Individual Origins, Active Element. Gizmo dan transformasi multi-objek sudah diuji untuk Move dan Rotate (Median).
- 3D Cursor: lingkaran merah + silang putih; tool Cursor di toolbar (ketuk viewport untuk menaruh cursor); menu "Cursor to Selected" dan "Reset Cursor".
- Panel keyboard di layar (blocks/app_keys): satu baris tipis di bawah, Ctrl/Shift/Alt sekali-pakai atau terkunci, tombol bisa didaftarkan AI lain lewat `StudioKeys.register(...)`.
- Select: tombol Select di toolbar (All, None, Invert, Random, Pattern, By Type; Edit: More, Less, Linked). Shortcut A, Alt+A, Ctrl+I, Ctrl++, Ctrl+-, Ctrl+L.
- Bug edit-mode All yang memakai indeks salah sudah diperbaiki (sekarang memakai poly.verts dan poly.faces).

Sedang dikerjakan (BELUM SELESAI):
- Fitur tambahan: `StudioKeys.register` sekarang menerima `action`, dan `window.studio` tersedia. Contoh di blocks/app_custom.
- Panel "Adjust Last Operation" untuk Select (sel-panel di blocks/app_main/14.js, bagian SELECT). Random: Ratio, Seed, Action. Pattern: Pattern, Case Sensitive, Extend. More/Less: Face Step. Kode sudah ditulis dan build berhasil, tetapi `panel_test.py` belum selesai dijalankan (terhenti karena input number tidak terlihat). Cek dulu panel muncul setelah menu Random dipilih.

Belum ada:
- Checkerboard (Select).
- Kolom input Select Pattern di HP (sekarang memakai panel).
- Verifikasi di layar HP untuk semua fitur baru.
- Zip dan HANDOFF hanya dikirim ulang saat pengguna meminta perintah di atas.

# HANDOFF — Blender Web Studio (proyek berkelanjutan)

Dokumen ini ditulis untuk AI yang melanjutkan proyek. Pengguna TIDAK akan mengedit dokumen ini. Di akhir setiap sesi, AI WAJIB memperbarui dokumen ini (lihat bagian 9) dan mengirimkannya sebagai file baru.

## 1. Ringkasan proyek
- Produk: "Blender Web Studio", satu file HTML (Three.js, versi r128-ish) yang meniru Blender 5.0 UI dan fitur dasarnya.
- Pengguna: berbahasa Indonesia, hanya memakai HP Android. Tidak punya PC, tidak punya server berbayar.
- Output yang dikirim ke pengguna selalu SATU file HTML utuh: `blender_studio.html`. Harus tetap bisa dibuka langsung di Chrome HP.

## 2. Aturan kerja (WAJIB)
1. Bahasa Indonesia sederhana. Jelaskan langkah di HP klik demi klik. Satu langkah per pesan.
2. Jawaban singkat dan langsung ke inti. Kuota pengguna terbatas: hemat pembacaan file besar dan jumlah screenshot.
3. JANGAN membaca blok `vendor_*` (pustaka pihak ketiga). Baca `INDEX.txt` dulu, lalu hanya potongan `app_*` yang relevan.
4. JANGAN mengerjakan "item 4" (penghapusan kode mati). Pengguna pernah melarangnya: "No 4 jangan!".
5. JANGAN push ke GitHub atau melampirkan repo tanpa permintaan eksplisit. Connector GitHub saat ini gagal menulis (GitHub App belum terpasang pada repo `Fikriabdulmughni/blender-studio`), dan repo itu publik.
6. Setiap perubahan besar: uji dulu di Chrome headless, lalu kirim file ke pengguna. Pengguna mengecek di HP dan melapor balik.
7. Jangan membuat ulang tombol atau fitur yang sudah ada tanpa alasan. Pertahankan perilaku yang sudah diuji.

## 3. Basis dan artefak
- BASIS RESMI: upload `1125c4ab-blender_studio_v27.html`, md5 `d254b4b5a5475379d4514cb02af7d37d`, 1.835.202 byte.
- Basis itu sudah memuat semua perbaikan sampai sesi ini (bayangan, Material Preview, Rendered engine, Studio ringan, EEVEE setengah resolusi di viewport, objek kamera, geser lensa, undo Camera View).
- Sumber terpecah: `blender_studio_split.zip` (isi folder `split/`). Build ulang dengan `python3 split/build.py <tujuan>`. Hasil build harus identik dengan basis (md5 di atas).
- Skrip tes: `blender_studio_tests.zip` (isi `tests/`: `mkdbg.py`, `solid_ui_test.py`, `modstack_ui_test.py`, `subdiv_ui_test.py`).
- Build lama (sebelum basis diganti) hanya sebagai referensi: `stage37_build_before_upload_base.html`. Jangan dipakai sebagai basis.

## 4. SETUP sesi baru (lakukan pertama kali)
Skrip tes memakai path tetap `/home/claude/work`. Siapkan:
```
mkdir -p /home/claude/work/out /home/claude/work/split
# ekstrak blender_studio_split.zip sehingga ada /home/claude/work/split/{template.html,build.py,blocks/,INDEX.txt,README.md}
# ekstrak blender_studio_tests.zip sehingga ada /home/claude/work/{mkdbg.py,solid_ui_test.py,modstack_ui_test.py,subdiv_ui_test.py}
cd /home/claude/work && python3 split/build.py out/blender_studio.html
md5sum out/blender_studio.html   # harus d254b4b5a5475379d4514cb02af7d37d
python3 mkdbg.py                 # membuat dbg.html untuk tes
```
Kalau zip tidak tersedia, minta pengguna mengunggah ulang keduanya. Jangan membangun ulang dari ingatan.

## 5. Cara uji
Semua tes memakai Chrome headless dengan software GPU:
- `executable_path='/usr/bin/google-chrome'`, args `--use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox`, viewport 412x800.
- Selalu jalankan `python3 mkdbg.py` setelah build ulang, karena tes memakai `dbg.html`.
- Hasil yang harus lulus: `solid_ui_test.py` 8/8, `modstack_ui_test.py` 13/13, `subdiv_ui_test.py` 12/12.
- Fungsi di dalam aplikasi TIDAK global. `page.evaluate` tidak bisa memanggil `renderWithEngine` atau `pipelineRender`. Untuk itu, tambahkan hook ke salinan debug (sisipkan `window.__x = () => ...;` sebelum baris `      function undoAction() {`).
- Hook yang sudah dipakai: `window.__st()` (state), `window.__cam2()` (activeCamera), `window.__orb()` (orbitControls), `window.__addcam()`, `window.__camview()`, `window.__tri(obj)` (posisi layar penanda kamera).
- Mode viewport: klik `[data-shading="solid|wireframe|material|rendered"]`. Tool transform: klik `[data-tool="translate|rotate|scale"]`. Engine: `state.renderEngine` ('studio', 'eevee', 'workbench').
- F12: `page.keyboard.press('F12')`. Hasil render diambil dari `<img src="data:image...">` di dialog Render Output.
- Dalam headless, FPS dan kualitas tidak sama dengan HP. Pakai hanya untuk membandingkan, dan minta pengguna mengecek di HP untuk penilaian akhir.

## 6. Arsitektur singkat (untuk navigasi)
- `app_css_main`, `app_css_extra`: gaya UI (panel, tombol, menu).
- `app_polylib`: model polygon (PolyLib, dipakai modifier dan edit mode).
- `app_main/01..14.js`: logika utama. Fungsi per potongan ada di `INDEX.txt`. Beberapa lokasi penting:
  - Shading viewport: `applyShadingToObjectRaw`, `setShadingMode`. Mode Solid/Wireframe tanpa bayangan (`receiveShadow = false`).
  - Lampu: fungsi pembuat lampu dengan bias bayangan (`L.shadow.bias = -0.001`).
  - Render: `renderWithEngine` (jalur Studio ringan, jalur EEVEE dengan `pipelineRender(..., scale)`, skala 0.5 di viewport), `pipelineRender`.
  - Environment: `studioEnvEnsure` (gradien LDR, bukan PMREM — PMREM menghasilkan nilai meledak 65504).
  - Kamera: `defaultCameraData`, `updateCameraGizmo`, `buildCameraFrustum`, `updateCameraColor`, `camTriScreenPos`, geser lensa di `viewportContainer` capture phase, `setCameraView`, `exitCameraViewNow`, `updateCameraViewCam`.
  - Undo/redo: `captureSceneSnapshot`, `restoreSceneSnapshot`, `pushHistory`, `undoAction`, `redoAction`.
  - Gizmo transform: kelas `TransformControls` ada di `vendor_transformcontrols` (pustaka). Logika pemilihan tool ada di `app_main`.
- Modifier stack non-destruktif: `evaluateModifierStack`, `applyMirror`, `applyArray`, `applySolidify`, `applySubdivision`, `subdivideOnce`.
- Pembaca .blend: `BlendReader` (zstd + DNA parser) di `app_main`. Batas: tanpa material, rig, animasi, parenting.

## 7. Status
Sudah selesai dan diuji:
- Modifier stack (Mirror, Array, Solidify, Subdivision), undo, Apply Stack.
- Pipeline GLB ke .blend di GitHub Actions (Blender 5.0) pernah sukses. Pembaca .blend di studio berfungsi.
- Bintik bayangan di Solid dan Material Preview hilang (bias bayangan; Solid/Wireframe tanpa bayangan).
- Material Preview tidak putih (environment map gradien LDR).
- Rendered di viewport memakai engine. Studio = jalur ringan satu pass dengan ACES. EEVEE = pipeline penuh, setengah resolusi di viewport.
- Artefak kotak di permukaan dari bayangan lampu titik sudah hilang (dikonfirmasi pengguna).
- Objek kamera: piramida, bingkai, segitiga atas terisi, badan di belakang titik pusat, oranye saat dipilih.
- Geser segitiga atas-bawah mengubah lensa (4–300 mm). Orbit tidak ikut bergerak (diuji).
- Undo lensa: satu geseran = satu langkah (diuji).
- Undo di Camera View tidak lagi freeze (diuji, error rekursi sudah diperbaiki).

Belum selesai (urutkan sesuai prioritas pengguna):
1. Gizmo transform seperti Blender. Selisih yang terlihat: panah move pendek dan kepala tidak menonjol; belum ada pegangan bidang; ukuran belum mengikuti layar. Pengguna belum memberi referensi. MINTA screenshot gizmo Blender sebelum mengubah bentuk.
2. Kamera: sensor fit (Auto/Horizontal/Vertical) dan shift X/Y — belum ada di kode.
3. Kamera: pilih kamera aktif untuk render (setara Ctrl+Numpad 0). Saat ini render memakai kamera terakhir di Camera View, atau kamera pertama di scene.
4. Kamera: DOF per kamera (focus distance, f-stop). Aperture pipeline terkunci 0.02.
5. Kamera: passepartout dan area gelap di luar frame saat Camera View.
6. Kamera: marker kamera di timeline (ganti kamera per frame).
7. Rendered EEVEE masih berkabut di bagian atas kubus. Penyebab belum ditemukan. Sudah dicoba dan TIDAK berpengaruh: AO off, bloom 0, env intensity 0, transparent false, exposure. Kemungkinan dari refleksi atau tone mapping komposit.
8. Kontras Material Preview masih lebih tipis dari HDRI Blender.
9. Nilai lensa belum tampil di panel properti (hanya notifikasi saat digeser).
10. Performa Rendered di HP belum diuji pengguna.

## 8. Keputusan yang sudah diambil (jangan dibalik tanpa alasan)
- Solid dan Wireframe tidak menerima bayangan (sesuai default Solid Blender).
- Material Preview dan Rendered memakai environment gradien; lampu diredupkan 0.6 untuk keduanya dan F12 (`wantScale`).
- Exposure default 0.6 (ENGINE_DEFAULTS_EEVEE).
- Studio tidak punya AO/bloom/SSR, hanya satu pass + ACES. EEVEE punya AO/SSR/bloom.
- Viewport EEVEE memakai skala 0.5; F12 penuh.
- Geser lensa memakai rumus eksponensial: `lens = startLens * exp(-dy * 0.008)`, dibatasi 4–300 mm.

## 9. PROTOKOL AKHIR SESI (wajib untuk AI)
1. Jalankan tes (bagian 5). Jika ada yang gagal, perbaiki atau laporkan.
2. Update bagian 7 (status) dan bagian 8 (keputusan) bila ada perubahan.
3. Tambahkan entri di bagian 10 (log).
4. Kirim `HANDOFF.md` yang sudah diperbarui sebagai file (SendUserFile) dan, kalau ada perubahan sumber, kirim juga `blender_studio_split.zip` yang baru dan `blender_studio.html` hasil build.
5. Beri tahu pengguna dalam satu kalimat: "Lampirkan HANDOFF.md terbaru ke sesi berikutnya."

Pengguna TIDAK perlu mengedit dokumen ini. Jika pengguna meminta sesuatu yang bertentangan dengan bagian 2, ikuti bagian 2 dan jelaskan alasannya.

## 10. Log sesi
- 02 Des 2026: sistem anti commit tertinggal: `.githooks/post-commit` (auto-push) dan `scripts/cek_belum_push.sh`. Aktifkan di perangkat dengan `git config core.hooksPath .githooks`.
- 02 Des 2026: modul dan acuan Blender 3.4.1 (tag v3.4.1, commit ef9ca44). Pemetaan 10 fitur diperiksa otomatis di CI (`modules.yml`). Status di `MODULES.md`.
- 02 Des 2026: semua isu terbuka dikumpulkan ke `ISU.md` (sumber tunggal).
- 02 Des 2026: hash commit ditanam ke metadata GLB (`asset.generator`, lewat `build.py`). Catatan uji dipindah ke `REFERENSI.md`. Versi pembuat `Hasilunwarp1.glb` belum ketemu.
- 01 Des 2026 (sore, akhir): isu ekspor data modeling dicatat sebagai tugas terbuka. Modifier dan hasil ekspor belum diverifikasi.
- 01 Des 2026 (sore, lanjutan): pengguna mengonfirmasi tes Bridge dan Merge di HP oke. Tugas tes sentuhan di HP selesai.
- 01 Des 2026 (sore, lanjutan): pengguna mengonfirmasi impor FBX dan tombol P sudah beres. Tinggal tes sentuhan Bridge dan Merge di HP.
- 01 Des 2026 (sore): pengguna menyatakan tes Adjust Last Operation selesai. Dokumen diperbarui di repo, tanpa kirim file ke chat.
- 01 Des 2026 (sore, lanjutan): F9 untuk panel Adjust Last Operation. Tes headless lolos. Notifikasi "Belum ada operasi" belum diverifikasi.
- 01 Des 2026 (sore): Select Random memakai Ratio 0 sampai 1 (default 0.5) seperti Blender di 14.js. Build dan cek syntax lolos. Tes headless Ratio 0 dan 1 lolos.
- Sesi ini (2026-11-30): modifier stack selesai; perbaikan shading, environment, Rendered engine, Studio ringan, kamera (objek, geser lensa, undo, freeze Camera View). Basis diganti ke upload 1125c4ab (md5 d254b4b5...). Proyek dipecah ke `split/` (14 blok, 11 vendor + app). Gizmo dan fitur kamera lanjutan belum dikerjakan.

## 11. Catatan lingkungan
- Akses GitHub dari Claude terbatas (lihat aturan 5).
- Pipeline GLB ke .blend: `.github/workflows/glb-to-blend.yml` dengan `actions/checkout@v4`, `actions/upload-artifact@v4`, Blender 5.0. URL download belum diverifikasi, dan ada peringatan Node 20.
- Tes dan screenshot sementara ada di `/home/claude/work/shots/`. Jangan kirim ke pengguna kecuali diminta.

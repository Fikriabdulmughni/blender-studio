# ISU: daftar semua pekerjaan terbuka (sumber tunggal)

Diperbarui: 05 Des 2026. Dokumen ini mengumpulkan semua isu dari `STATUS.md`, `archive/handoff.md`, `archive/handoff-update.md`, `archive/next-session-prompt.md`, `docs/bridge-tasks.md`, `docs/fbx-tasks.md`, `docs/uv-editor.md`, dan `docs/references.md`. Kalau ada isu selesai atau baru, ubah di sini dulu, lalu di dokumen lain.

Kolom "Siapa": **AI** = bisa dikerjakan sesi tanpa pengguna. **Pengguna** = butuh tes HP, keputusan, atau data dari pengguna. **Keduanya** = AI menyiapkan, pengguna mengecek.

## A. Urutan prioritas (saran)
Status per modul ada di `docs/modules.md`. Pemetaan ke Blender 3.4.1 ada di `modules/blender_ref.json`.
1. Unwrap UV (ID UV-1): port Blender di Node sudah 19 dari 21 chart. Sisa 2 chart 83 muka dan integrasi ke app. Baca `tests/uv_blender_compare/uvcore/archive/handoff.md` dulu, dan klon Blender 3.4.1 sebelum mulai.
2. Verifikasi di HP untuk fitur yang sudah dikodekan (ID HP-1 sampai HP-4), supaya tidak ada yang tertumpuk.
3. Texture Paint dan Mask di branch `robot/43` (ID TP-1 sampai TP-3, MSK-1 sampai MSK-2), lalu Bridge sesuai Blender (BR-1 sampai BR-4), lalu Kamera (CAM-1 sampai CAM-6).
4. Tampilan dan header (HDR-1 sampai HDR-3).
5. Import dan ekspor (IO-1 sampai IO-5).

## B. Daftar isu

| ID | Area | Isu | Status | Siapa | Langkah berikutnya | Sumber |
|---|---|---|---|---|---|---|
| UV-1 | UV | Unwrap UV harus sama dengan Blender 3.4.1. Acuan: `REFERENSI/oracle/blender_uv_object7.json` (CI), dimuat lewat `tests/acuan/compare_uv.py`. Port Blender di Node (`tests/uv_blender_compare/uvcore/core.js`): 19 dari 21 chart cocok (RMS < 0,005), 874 dari 874 muka cocok. Sisa: dua chart 83 muka (RMS 0,017 dan 0,015) karena pin pertama `p_chart_symmetry_pins` berbeda. Dugaan: pinch di loop batas. Belum diintegrasikan ke app. Tes browser belum dijalankan. | Terbuka | AI | (1) Klon Blender 3.4.1 (`git clone --depth 1 --branch v3.4.1`). (2) Cari penyebab pin pertama chart 83 dari `uv_parametrizer.cc`. Jangan ulangi uji yang sudah gagal di `docs/references.md` bagian 10.5. (3) Setelah 21 dari 21 chart cocok di Node: integrasikan `core.js` ke `split/blocks/app_custom/`, ubah pemanggilan menu UV. (4) Tes browser HANYA setelah pengguna setuju. Keputusan pengguna: seam mengikuti Blender (197 tepi) atau tanda manual. | `docs/references.md` bagian 10, `tests/uv_blender_compare/uvcore/archive/handoff.md`, `archive/next-session-prompt.md` |
| UV-2 | UV | Hash pembuat referensi dianggap hilang. | Ditutup | - | Tidak dicari lagi. Acuan diganti Blender 3.4.1 (UV-1). | `docs/references.md` bagian 5 |
| UV-3 | UV | Average Islands Scale dibuat (`app_custom/21_uv_average.js`, mengikuti Blender 3.4.1 dengan Scale UV, tanpa Shear, hanya pulau yang ada UV terpilih). Stitch belum dibuat. | Average belum dites di browser | AI | Ikuti `docs/uv-editor.md` bagian 4. | `docs/uv-editor.md` |
| UV-4 | UV | Pin tidak tersimpan ke file (hanya di memori halaman). | Terbuka | AI | Tentukan format penyimpanan setelah UV-1 selesai. | `STATUS.md` |
| UV-5 | UV | Pack Islands belum punya Exact/Convex, Lock Pinned, Merge Overlapping, Pack To. | Belum dimulai | AI | Tunggu acuan Blender dari pengguna. | `STATUS.md` |
| UV-6 | UV | Tap di mode Sisi belum dites; cubit dua jari belum dites; garis sisi terpilih belum disorot. | Terbuka | Keduanya | AI tulis tes browser, pengguna cek di HP. | `STATUS.md` |
| UV-7 | UV | Kanvas UV tertutup viewport 3D di bagian bawah (area UV 294 px, kanvas 392 px meluap). Diperbaiki lewat `app_custom/36_uv_fit.js` (commit `7f3e954`): kanvas dibuat persegi sesuai area. Tes Chromium lulus: kanvas bawahnya di y=372, viewport mulai y=386. Elemen SELECT di tepi bawah kanvas (tengah) belum ditelusuri. Temuan: `docs/findings/2026-12-05-uv-kanvas-tertutup-viewport.md`. | Sudah diperbaiki, belum dicek di HP | Pengguna | Buka HTML dari `robot/43`, pilih UV Editing di HP, pastikan kanvas tidak tertutup. | `docs/findings/2026-12-05-uv-kanvas-tertutup-viewport.md` |
| TP-1 | Texture Paint | Mode Texture Paint di viewport 3D (`app_custom/30_texture_paint.js`), slice 1 sampai 10 (commit sampai `1b988da`). Ada: kuas Draw dengan undo Ctrl+Z, dropdown mode panel UV (UV Editor, Paint, Mask), blend Mix, Darken, Lighten, Multiply, Screen, Add, Subtract, Difference, Erase Alpha, dan Add Alpha (commit `a4eccc6`), simpan PNG, kuas stensil (gambar mask dipetakan ke seluruh kanvas, commit `1b988da`). Kuas Soften, Smear, Clone, dan Fill masih nonaktif di bar dan belum dicek ulang: catatan sebelumnya menyebut sudah diuji, tapi di `30_texture_paint.js` tombolnya nonaktif. | Sedang diperbaiki | AI | (1) Cari kode Soften, Smear, Clone, dan Fill: `32_uv_fill.js` ada, tapi Soften dan Smear belum ditemukan. (2) Pengukuran Mix: satu dab menghasilkan 18.347 piksel berubah, belum sama dengan angka 394 piksel yang dulu dilaporkan. Metode awal tidak tercatat. (3) Tiru Blender 3.4.1: Soften dan Smear selalu Interpolate, tidak memakai blend kuas. Clone dan Fill memakai blend kuas. | `split/blocks/app_custom/30_texture_paint.js`, `split/blocks/app_custom/32_uv_fill.js`, commit `b95697c` sampai `1b988da` |
| TP-2 | Texture Paint | Stensil: posisi, skala, dan rotasi stensil belum ada. Stensil dipetakan tetap ke seluruh kanvas. Batas 505 sampai 511 di uji karena interpolasi bilinear. | Terbuka | AI | Tambah kontrol posisi dan skala, lalu tiru `MTEX_MAP_MODE_STENCIL` 3.4.1 sepenuhnya. | `docs/issues.md` TP-1 (commit `1b988da`) |
| TP-3 | Texture Paint | Uji di HP belum ada untuk seluruh Texture Paint. Uji di Chromium saja. | Menunggu HP | Pengguna | Buka HTML dari `robot/43`, pilih Texture Paint, sapu kuas, coba stensil dan mask, lapor hasil. | `robot/43` |
| MSK-1 | Mask | Mode Mask (`app_custom/35_uv_mask.js`, `SI_MODE_MASK` Blender 3.4.1): satu spline dengan titik bezier dan handle simetris dari drag (commit `f19320c`). Klik menambah titik, Tutup menutup spline, Hapus mengosongkannya. Area dalam spline mengalikan kuas (raster dari `studioTextureMask.raster`, hook di `30_texture_paint.js`, commit `ed272e4`). Uji Chromium lulus: kurva lurus 84.050 piksel, melengkung 65.217 piksel. | Sedang diperbaiki | AI | Tipe handle Auto, Vector, dan Free. Menggeser dan menghapus satu titik. | `docs/issues.md` TP-1, commit `c6f0916`, `ed272e4`, `f19320c` |
| MSK-2 | Mask | Feather belum ada. Layer blend (Add, Subtract, Lighten, Darken, Multiply, Replace, Difference, Merge) belum ada. Blender 3.4.1: `MaskLayer.blend` dan `MaskSpline.offset_mode`. | Belum dimulai | AI | Slice terpisah: layer blend lebih dulu (model data layer), feather sesudahnya. | `DNA_mask_types.h` 3.4.1 |
| BR-1 | Bridge | Blend Path, Blend Surface, Smoothness, Connect Loops, menu Edge belum ada. | Terbuka | AI | Tunggu screenshot Blender dari pengguna. | `docs/bridge-tasks.md` |
| BR-2 | Bridge | Profile Factor dan Profile Shape belum ada. Bentuknya butuh kurva Proportional Editing yang belum ada di repo. | Terbuka | Keduanya | Tunggu referensi. | `docs/bridge-tasks.md` |
| BR-3 | Bridge | Perilaku face terpilih dihapus sebelum face baru dibuat belum dipastikan. | Terbuka | AI | Tes headless. | `docs/bridge-tasks.md` |
| BR-4 | Bridge | `docs/bridge-tasks.md` masih menulis tes Node Merge "belum ada", padahal `bridge_merge_test.js` sudah ada (13 kasus lulus). Dokumen basi. | Perlu dikoreksi | AI | Perbarui `docs/bridge-tasks.md`. | `docs/bridge-tasks.md` |
| CAM-1 | Kamera | Sensor fit (Auto, Horizontal, Vertical) dan shift X/Y belum ada. | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-2 | Kamera | Pilih kamera aktif untuk render (setara Ctrl+Numpad 0). Sekarang render pakai kamera terakhir di Camera View. | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-3 | Kamera | DOF per kamera (focus distance, f-stop). Aperture pipeline masih terkunci 0.02. | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-4 | Kamera | Passepartout dan area gelap di luar frame saat Camera View. | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-5 | Kamera | Marker kamera di timeline (ganti kamera per frame). | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-6 | Kamera | Nilai lensa belum tampil di panel properti (hanya notifikasi saat digeser). | Terbuka | AI | Tambahkan di panel properti. | `STATUS.md` |
| CAM-7 | Kamera | Visual DOF (bentuk bokeh) belum dicek. | Terbuka | Keduanya | Tes headless, lalu pengguna cek. | `archive/handoff.md` |
| GZ-1 | Gizmo | Gizmo transform belum seperti Blender: panah move pendek, kepala kurang menonjol, belum ada pegangan bidang, ukuran belum ikut layar. | Terbuka | Pengguna | Pengguna kirim referensi screenshot Blender. | `STATUS.md` |
| RND-1 | Render | EEVEE masih berkabut di bagian atas kubus. Penyebab belum ketemu. | Terbuka | AI | Lanjutkan penelusuran dengan uji satu variabel per kali. | `archive/handoff.md` |
| RND-2 | Render | Kontras Material Preview lebih tipis dari HDRI Blender. | Terbuka | AI | Butuh referensi. | `archive/handoff.md` |
| MOD-1 | Modelling | Shrink/Fatten, Show Mist, Spin, Screw, Decimate belum ada. Dissolve Edges dan Limited Dissolve sudah ada di menu X Edit Mode (Issue #29, tes Node lulus, belum dicek di HP). | Sedang dikerjakan | AI | Ambil satu per satu sesuai prioritas pengguna. | `STATUS.md`, `archive/handoff.md` |
| MOD-2 | Modelling | Tombol H (sembunyikan objek) belum ada. | Belum dimulai | AI | Tambahkan. | `archive/handoff.md` |
| IO-1 | Impor dan ekspor | Tekstur GLB dan FBX belum dibawa (impor dan ekspor). Impor hanya membaca warna dasar. | Belum dimulai | Keduanya | Pengguna putuskan prioritas dulu. | `docs/fbx-tasks.md`, `STATUS.md` |
| IO-2 | Impor dan ekspor | Titik hilang di nama saat impor FBX (`Cube.001` jadi `Cube001`) dan GLB. | Menunggu keputusan | Pengguna | Pengguna putuskan nama yang diinginkan. | `STATUS.md` |
| IO-3 | Impor dan ekspor | Underscore di awal nama hilang saat ekspor GLB. | Belum diterapkan | AI | Perbaiki setelah keputusan IO-2. | `STATUS.md` |
| IO-4 | Impor dan ekspor | Apakah modifier ikut diekspor sebagai hasil terapan belum diverifikasi. Tes: buat Bridge dan modifier, ekspor FBX dan GLB, impor ulang. | Terbuka | Keduanya | AI siapkan tes, pengguna setuju. | `archive/handoff-update.md` |
| IO-5 | Impor dan ekspor | Bentuk tampilan tulang FBX beda panjang dari GLB (hanya tampilan). Belum dibandingkan dengan Blender. | Terbuka | Keduanya | Butuh screenshot Blender. | `docs/fbx-tasks.md` |
| HDR-1 | Header | Header 3D Viewport belum sama dengan Blender (View, Select, Add, Object). | Belum dimulai | AI | Ikuti acuan Blender. | `STATUS.md` |
| HDR-2 | Header | Header Timeline, Properties, dan Outliner belum disamakan. | Belum dimulai | AI | Ikuti acuan Blender. | `STATUS.md` |
| HDR-3 | Header | Menu tahan layar Edit Mode belum punya item Bridge. Opsional. | Opsional | AI | Tambahkan bila pengguna minta. | `archive/handoff-update.md` |
| HP-1 | Verifikasi | Layout UV 42% dan 40%, toolbar kiri berikon, pegangan titik enam, lebar minimum saat geser, header UV satu baris, tombol maksimalkan. | Menunggu HP | Pengguna | Buka HTML dari branch, pilih UV Editing, lapor hasil. | `STATUS.md` |
| HP-2 | Verifikasi | Mode Sisi, Pulau, Pin, Pack Islands, dan Unwrap di HP. | Menunggu HP | Pengguna | Sama dengan HP-1. | `archive/next-session-prompt.md` |
| HP-3 | Verifikasi | Menu Import, DOF, dan panel Move, Rotate, Scale di HP. | Menunggu HP | Pengguna | Cek di HP. | `STATUS.md` |
| HP-4 | Verifikasi | Ctrl+Z setelah New Scene. Kalau tidak kembali, impor ulang `rok_smk_v16.glb`. | Menunggu HP | Pengguna | Coba dan lapor. | `STATUS.md` |
| HP-5 | Verifikasi | Menu jenis area "Panel uji" belum dikonfirmasi tampil di HP. | Menunggu HP | Pengguna | Cek di HP. | `STATUS.md` |
| HP-6 | Verifikasi | Notifikasi "Belum ada operasi" saat F9 tanpa operasi Select. | Menunggu HP | Pengguna | Cek di HP. | `archive/handoff.md` |
| HP-7 | Verifikasi | Performa Rendered di HP belum diuji. | Menunggu HP | Pengguna | Cek di HP. | `archive/handoff.md` |
| HP-8 | Verifikasi | Plain Axes untuk Empty belum diuji di browser maupun HP. | Terbuka | Keduanya | AI tes headless, pengguna cek di HP. | `archive/handoff.md` |
| HP-9 | Verifikasi | Issue #32 (`robot/32`): sisi kubus Solid rata tanpa gradasi, warna Edit Mode (titik #ff7a00, muka #ffa552, edge #ffa000 tebal 2 px), warna Object Mode (aktif #ffaf29, terpilih #e96a00), warna Outliner (aktif #334d80/#ffaf29, terpilih #1d314d/#e96a00), sumbu X #ff3352 dan Y #8bdc00. Seleksi Edit Mode ala Blender 3.4.1 (klik, shift tambah, ctrl+shift balik pilihan, klik kosong membersihkan, konversi saat ganti mode Vertex/Edge/Face) dan overlay muka tanpa kedip pada model impor (polygon offset). Sudah dites browser headless, belum di HP. | Menunggu HP | Pengguna | Buka HTML dari `robot/32`, pilih Solid dan Edit Mode, impor `Kelas.gltf`, pilih muka dan edge, lapor hasil. | `docs/findings/2026-12-04-solid-gradasi-sisi-kubus.md` |
| GIT-1 | Proses | Pose rest `99a5fb9` adalah commit lokal, belum di GitHub. | Menunggu pengguna | Pengguna | Push dari perangkat yang punya git. | `STATUS.md` |
| GIT-2 | Proses | Dokumen diedit banyak sesi sekaligus. Status bisa saling bertabrakan. | Terbuka | Keduanya | Satu sesi per dokumen. docs/issues.md jadi sumber tunggal. | `archive/handoff.md` |
| CI-1 | Modul | Tes fungsi otomatis di CI belum ada (UV, FBX, Select). Butuh Chrome di runner GitHub. | Belum dimulai | AI | Tambahkan workflow tes browser dengan file di `REFERENSI/`. | `docs/modules.md` |
| CI-2 | Modul | Pemetaan FBX, glTF, Kamera, dan Separate sudah ada di acuan. Modul lain (Shrink, Spin, Screw, Decimate, dan lainnya) belum dipetakan. | Terbuka | AI | Pilih fitur, cari file Blender-nya, lalu tambahkan ke `blender_ref.json`. | `docs/modules.md` |
| GIT-3 | Proses | Commit lokal `0103e73` di repo sesi ini belum di-push dan sudah tidak relevan. | Bisa dibuang | AI | Hapus cabang lokal bila tidak diperlukan. | sesi ini |

## C. Sudah selesai (jangan dikerjakan ulang)
- FBX: export, material warna dasar, tulang di outliner, undo tidak merusak, teks skin, nama file tanpa `.txt`. (Dikonfirmasi pengguna 01 Des 2026.)
- Tombol Bridge di HP dan Merge (dikonfirmasi pengguna 01 Des 2026).
- Tombol P (Separate) di bar keyboard (dikonfirmasi pengguna 01 Des 2026).
- Adjust Last Operation Select: Ratio 0 sampai 1, default 0.5, dan F9 (dikonfirmasi pengguna 01 Des 2026).
- Lisensi GPL-2.0-or-later (dipilih pengguna).
- Hash commit di metadata GLB (`asset.generator`) (commit `70ec8fe`).

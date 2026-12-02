# ISU: daftar semua pekerjaan terbuka (sumber tunggal)

Diperbarui: 02 Des 2026. Dokumen ini mengumpulkan semua isu dari `STATUS.md`, `HANDOFF.md`, `HANDOFF_UPDATE.md`, `PROMPT_SESI_BERIKUTNYA.md`, `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`, `UV_EDITOR.md`, dan `REFERENSI.md`. Kalau ada isu selesai atau baru, ubah di sini dulu, lalu di dokumen lain.

Kolom "Siapa": **AI** = bisa dikerjakan sesi tanpa pengguna. **Pengguna** = butuh tes HP, keputusan, atau data dari pengguna. **Keduanya** = AI menyiapkan, pengguna mengecek.

## A. Urutan prioritas (saran)
Status per modul ada di `MODULES.md`. Pemetaan ke Blender 3.4.1 ada di `modules/blender_ref.json`.
1. Unwrap UV (ID UV-1): butuh hash commit lokal dari pengguna untuk menemukan versi pembuat referensi.
2. Verifikasi di HP untuk fitur yang sudah dikodekan (ID HP-1 sampai HP-4), supaya tidak ada yang tertumpuk.
3. Bridge sesuai Blender (BR-1 sampai BR-4), lalu Kamera (CAM-1 sampai CAM-6).
4. Tampilan dan header (HDR-1 sampai HDR-3).
5. Import dan ekspor (IO-1 sampai IO-5).

## B. Daftar isu

| ID | Area | Isu | Status | Siapa | Langkah berikutnya | Sumber |
|---|---|---|---|---|---|---|
| UV-1 | UV | Sistem otomatis sudah jalan: CI membuat acuan Blender 3.4.1 (`REFERENSI/oracle/blender_uv_object7.json`) dan menyimpannya ke repo, lalu `tests/acuan/compare_uv.py` membandingkan dengan aplikasi. Perbandingan awal: 21 chart acuan vs 35 chart aplikasi; 133 muka acuan tanpa pasangan karena 14 posisi berbeda antara acuan dan aplikasi (50 muka pada pembulatan 1e-3); 4 muka acuan terbalik. | Terbuka | AI | Temuan (02 Des 2026): perbandingan awal memakai `Hasilunwarp1.glb` sebagai topologi. Itu keliru, karena topologinya beda (880 muka, bukan 874). Dengan `REFERENSI/rok_smk_v16.glb` sebagai topologi, 874 dari 874 muka cocok 1:1 (toleransi 1e-4), jadi "14 posisi berbeda" hilang. Hasil tes (02 Des 2026, `REFERENSI.md` bagian 6): 11 dari 21 chart cocok; muka terbalik aplikasi 110 vs acuan 4. Penyebab topologi sudah diperbaiki (commit `a730d7a`, impor mempertahankan segitiga): 874 dari 874 muka cocok, chart cocok naik dari 11 ke 15 dari 21, muka terbalik 118 (acuan 4). Hasil tes terbaru (commit `a757c28`, `REFERENSI.md` bagian 7): 16 dari 21 chart cocok (naik dari 15), 6 chart persis cocok, muka terbalik 3 (acuan 4). Sisa: chart 138 dan 43 muka (kemungkinan pin simetri pertama), 83 dan 134 kecil. Langkah berikutnya: periksa pin simetri untuk chart 138 dan 43. Catatan lama: Blender membuat salinan vertex per chart (satu titik 3D punya lebih dari satu UV di chart, terbukti di 8 chart). Aplikasi tidak punya ini. Dengan salinan per fan, pin ekstrema cocok persis (RMS 1e-6) di 7 chart. Sisa: port pin simetri pin1 belum sama, dan hole filling belum dibandingkan ke JS. Lihat `REFERENSI.md` bagian 7. Langkah berikutnya: terapkan salinan per chart di `20_uv_unwrap.js` (butuh persetujuan untuk tes browser). Lalu perbaiki `compare_uv.py` agar cocok dengan toleransi, bukan kunci pembulatan. | `REFERENSI/oracle/perbandingan.md`, `tests/acuan/`, `.github/workflows/acuan-uv.yml` |
| UV-2 | UV | Hash pembuat referensi dianggap hilang. | Ditutup | - | Tidak dicari lagi. Acuan diganti Blender 3.4.1 (UV-1). | `REFERENSI.md` bagian 5 |
| UV-3 | UV | Average Islands Scale dibuat (`app_custom/21_uv_average.js`, mengikuti Blender 3.4.1 dengan Scale UV, tanpa Shear, hanya pulau yang ada UV terpilih). Stitch belum dibuat. | Average belum dites di browser | AI | Ikuti `UV_EDITOR.md` bagian 4. | `UV_EDITOR.md` |
| UV-4 | UV | Pin tidak tersimpan ke file (hanya di memori halaman). | Terbuka | AI | Tentukan format penyimpanan setelah UV-1 selesai. | `STATUS.md` |
| UV-5 | UV | Pack Islands belum punya Exact/Convex, Lock Pinned, Merge Overlapping, Pack To. | Belum dimulai | AI | Tunggu acuan Blender dari pengguna. | `STATUS.md` |
| UV-6 | UV | Tap di mode Sisi belum dites; cubit dua jari belum dites; garis sisi terpilih belum disorot. | Terbuka | Keduanya | AI tulis tes browser, pengguna cek di HP. | `STATUS.md` |
| UV-7 | UV | Kanvas UV dan toolbar kiri saling menutupi di HP, sudut kiri bisa tertutup. | Terbuka | Keduanya | Pengguna cek di HP dulu. | `STATUS.md` |
| HP-1 | Verifikasi | Layout UV 42% dan 40%, toolbar kiri berikon, pegangan titik enam, lebar minimum saat geser, header UV satu baris, tombol maksimalkan. | Menunggu HP | Pengguna | Buka HTML dari branch, pilih UV Editing, lapor hasil. | `STATUS.md` |
| HP-2 | Verifikasi | Mode Sisi, Pulau, Pin, Pack Islands, dan Unwrap di HP. | Menunggu HP | Pengguna | Sama dengan HP-1. | `PROMPT_SESI_BERIKUTNYA.md` |
| HP-3 | Verifikasi | Menu Import, DOF, dan panel Move, Rotate, Scale di HP. | Menunggu HP | Pengguna | Cek di HP. | `STATUS.md` |
| HP-4 | Verifikasi | Ctrl+Z setelah New Scene. Kalau tidak kembali, impor ulang `rok_smk_v16.glb`. | Menunggu HP | Pengguna | Coba dan lapor. | `STATUS.md` |
| HP-5 | Verifikasi | Menu jenis area "Panel uji" belum dikonfirmasi tampil di HP. | Menunggu HP | Pengguna | Cek di HP. | `STATUS.md` |
| HP-6 | Verifikasi | Notifikasi "Belum ada operasi" saat F9 tanpa operasi Select. | Menunggu HP | Pengguna | Cek di HP. | `HANDOFF.md` |
| HP-7 | Verifikasi | Performa Rendered di HP belum diuji. | Menunggu HP | Pengguna | Cek di HP. | `HANDOFF.md` |
| HP-8 | Verifikasi | Plain Axes untuk Empty belum diuji di browser maupun HP. | Terbuka | Keduanya | AI tes headless, pengguna cek di HP. | `HANDOFF.md` |
| BR-1 | Bridge | Blend Path, Blend Surface, Smoothness, Connect Loops, menu Edge belum ada. | Terbuka | AI | Tunggu screenshot Blender dari pengguna. | `BRIDGE_TUGAS.md` |
| BR-2 | Bridge | Profile Factor dan Profile Shape belum ada. Bentuknya butuh kurva Proportional Editing yang belum ada di repo. | Terbuka | Keduanya | Tunggu referensi. | `BRIDGE_TUGAS.md` |
| BR-3 | Bridge | Perilaku face terpilih dihapus sebelum face baru dibuat belum dipastikan. | Terbuka | AI | Tes headless. | `BRIDGE_TUGAS.md` |
| BR-4 | Bridge | `BRIDGE_TUGAS.md` masih menulis tes Node Merge "belum ada", padahal `bridge_merge_test.js` sudah ada (13 kasus lulus). Dokumen basi. | Perlu dikoreksi | AI | Perbarui `BRIDGE_TUGAS.md`. | `BRIDGE_TUGAS.md` |
| CAM-1 | Kamera | Sensor fit (Auto, Horizontal, Vertical) dan shift X/Y belum ada. | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-2 | Kamera | Pilih kamera aktif untuk render (setara Ctrl+Numpad 0). Sekarang render pakai kamera terakhir di Camera View. | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-3 | Kamera | DOF per kamera (focus distance, f-stop). Aperture pipeline masih terkunci 0.02. | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-4 | Kamera | Passepartout dan area gelap di luar frame saat Camera View. | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-5 | Kamera | Marker kamera di timeline (ganti kamera per frame). | Terbuka | AI | Tambahkan di kode. | `STATUS.md` |
| CAM-6 | Kamera | Nilai lensa belum tampil di panel properti (hanya notifikasi saat digeser). | Terbuka | AI | Tambahkan di panel properti. | `STATUS.md` |
| CAM-7 | Kamera | Visual DOF (bentuk bokeh) belum dicek. | Terbuka | Keduanya | Tes headless, lalu pengguna cek. | `HANDOFF.md` |
| GZ-1 | Gizmo | Gizmo transform belum seperti Blender: panah move pendek, kepala kurang menonjol, belum ada pegangan bidang, ukuran belum ikut layar. | Terbuka | Pengguna | Pengguna kirim referensi screenshot Blender. | `STATUS.md` |
| RND-1 | Render | EEVEE masih berkabut di bagian atas kubus. Penyebab belum ketemu. | Terbuka | AI | Lanjutkan penelusuran dengan uji satu variabel per kali. | `HANDOFF.md` |
| RND-2 | Render | Kontras Material Preview lebih tipis dari HDRI Blender. | Terbuka | AI | Butuh referensi. | `HANDOFF.md` |
| MOD-1 | Modelling | Shrink/Fatten, Show Mist, Spin, Screw, Dissolve, Limited Dissolve, Decimate belum ada. | Belum dimulai | AI | Ambil satu per satu sesuai prioritas pengguna. | `STATUS.md`, `HANDOFF.md` |
| MOD-2 | Modelling | Tombol H (sembunyikan objek) belum ada. | Belum dimulai | AI | Tambahkan. | `HANDOFF.md` |
| IO-1 | Impor dan ekspor | Tekstur GLB dan FBX belum dibawa (impor dan ekspor). Impor hanya membaca warna dasar. | Belum dimulai | Keduanya | Pengguna putuskan prioritas dulu. | `FBX_TUGAS.md`, `STATUS.md` |
| IO-2 | Impor dan ekspor | Titik hilang di nama saat impor FBX (`Cube.001` jadi `Cube001`) dan GLB. | Menunggu keputusan | Pengguna | Pengguna putuskan nama yang diinginkan. | `STATUS.md` |
| IO-3 | Impor dan ekspor | Underscore di awal nama hilang saat ekspor GLB. | Belum diterapkan | AI | Perbaiki setelah keputusan IO-2. | `STATUS.md` |
| IO-4 | Impor dan ekspor | Apakah modifier ikut diekspor sebagai hasil terapan belum diverifikasi. Tes: buat Bridge dan modifier, ekspor FBX dan GLB, impor ulang. | Terbuka | Keduanya | AI siapkan tes, pengguna setuju. | `HANDOFF_UPDATE.md` |
| IO-5 | Impor dan ekspor | Bentuk tampilan tulang FBX beda panjang dari GLB (hanya tampilan). Belum dibandingkan dengan Blender. | Terbuka | Keduanya | Butuh screenshot Blender. | `FBX_TUGAS.md` |
| HDR-1 | Header | Header 3D Viewport belum sama dengan Blender (View, Select, Add, Object). | Belum dimulai | AI | Ikuti acuan Blender. | `STATUS.md` |
| HDR-2 | Header | Header Timeline, Properties, dan Outliner belum disamakan. | Belum dimulai | AI | Ikuti acuan Blender. | `STATUS.md` |
| HDR-3 | Header | Menu tahan layar Edit Mode belum punya item Bridge. Opsional. | Opsional | AI | Tambahkan bila pengguna minta. | `HANDOFF_UPDATE.md` |
| GIT-1 | Proses | Pose rest `99a5fb9` adalah commit lokal, belum di GitHub. | Menunggu pengguna | Pengguna | Push dari perangkat yang punya git. | `STATUS.md` |
| GIT-2 | Proses | Dokumen diedit banyak sesi sekaligus. Status bisa saling bertabrakan. | Terbuka | Keduanya | Satu sesi per dokumen. ISU.md jadi sumber tunggal. | `HANDOFF.md` |
| CI-1 | Modul | Tes fungsi otomatis di CI belum ada (UV, FBX, Select). Butuh Chrome di runner GitHub. | Belum dimulai | AI | Tambahkan workflow tes browser dengan file di `REFERENSI/`. | `MODULES.md` |
| CI-2 | Modul | Pemetaan FBX, glTF, Kamera, dan Separate sudah ada di acuan. Modul lain (Shrink, Spin, Screw, Decimate, dan lainnya) belum dipetakan. | Terbuka | AI | Pilih fitur, cari file Blender-nya, lalu tambahkan ke `blender_ref.json`. | `MODULES.md` |
| GIT-3 | Proses | Commit lokal `0103e73` di repo sesi ini belum di-push dan sudah tidak relevan. | Bisa dibuang | AI | Hapus cabang lokal bila tidak diperlukan. | sesi ini |

## C. Sudah selesai (jangan dikerjakan ulang)
- FBX: export, material warna dasar, tulang di outliner, undo tidak merusak, teks skin, nama file tanpa `.txt`. (Dikonfirmasi pengguna 01 Des 2026.)
- Tombol Bridge di HP dan Merge (dikonfirmasi pengguna 01 Des 2026).
- Tombol P (Separate) di bar keyboard (dikonfirmasi pengguna 01 Des 2026).
- Adjust Last Operation Select: Ratio 0 sampai 1, default 0.5, dan F9 (dikonfirmasi pengguna 01 Des 2026).
- Lisensi GPL-2.0-or-later (dipilih pengguna).
- Hash commit di metadata GLB (`asset.generator`) (commit `70ec8fe`).

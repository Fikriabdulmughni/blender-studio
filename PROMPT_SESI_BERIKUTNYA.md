# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia, hanya memakai HP Android, dan bukan programmer.

## Langkah pertama (wajib, baca dari awal sampai akhir)
-1. **Cek sinkron dulu.** Jalankan `git fetch origin` lalu `git status -sb`. Kalau ada tulisan "ahead" atau commit lokal yang belum ada di remote, push dulu dan laporkan ke pengguna sebelum mengerjakan apa pun. Sandbox bersifat sementara; yang aman hanya yang ada di GitHub.
0. Baca `MODULES.md` (status semua modul dan acuan Blender 3.4.1), lalu `ISU.md`. Itu daftar semua isu terbuka dan sumber tunggal untuk pekerjaan berikutnya.
1. Jalankan `git log --oneline -5` pada branch `blend-multiversion-reader`. Itu sumber kebenaran commit terbaru.
2. Baca `build-info.txt`. Itu catatan build otomatis: commit sumber, md5 HTML, sintaks JS, perbaikan FBX, dan hasil tes Node. Jika baris tes bukan "LULUS", jangan anggap fitur siap.
3. Baca `RIWAYAT_OTOMATIS.md`. Itu riwayat perubahan, dibuat otomatis dari `git log` setiap build. Jangan diedit manual.
4. Baca `STATUS.md`. Itu status fitur: apa yang sudah jadi, apa yang menunggu pengguna, dan apa yang belum dikerjakan.
5. Baca `UV_EDITOR.md`. Itu acuan Blender UV Editing dan peta kode UV.
6. Baca `HANDOFF_UPDATE.md` untuk aturan kerja, jebakan teknis, dan daftar tes.
7. Tulis di chat bahwa keenam file di atas sudah dibaca.

## Tugas aktif (urut)
1. **Unwrap: acuan Blender 3.4.1 (hash referensi dianggap hilang, lihat REFERENSI.md bagian 5).** Sistem otomatis sudah jalan: CI `acuan-uv.yml` menjalankan Blender 3.4.1 resmi, menyimpan `REFERENSI/oracle/blender_uv_object7.json` ke repo lewat commit bot `[skip ci]`. Perbandingan awal: `tests/acuan/compare_uv.py` menulis `REFERENSI/oracle/perbandingan.md`: 21 chart acuan vs 35 chart aplikasi; 133 muka acuan tanpa pasangan karena 14 posisi berbeda; 4 muka acuan terbalik. Langkah berikutnya: (a) cocokkan muka dengan toleransi jarak, bukan kunci posisi persis (pembulatan 1e-5 tidak cukup; 1e-3 masih menyisakan 50 muka); (b) selidiki 14 posisi yang berbeda; (c) setelah itu bandingkan per chart dan cari penyebab flip di `20_uv_unwrap.js`.
   - Cara ambil hasil CI tanpa artifact: `git pull` di `blend-multiversion-reader`, lalu baca file di `REFERENSI/oracle/`. Jika belum ada, cek `gh run list --workflow acuan-uv.yml`. Jika run untuk commit terbaru tidak muncul, ubah satu file di `tests/acuan/` lalu push (path itu yang memicu workflow).
   - Build versi historis SUDAH dijalankan (02 Des 2026): `d980889`, `2d7a4f0`, `b84c58b`, `18ecc0f`, `ae18ac9`, `1d2ec5c`. Hasilnya di `REFERENSI.md` (18 dari 35 chart cocok, semua sama). Versi pembuat belum ditemukan dan tidak akan dicari lagi (UV-2 ditutup).
   - Sebelum mulai, jalankan `pgrep -fa "dump_any|chromium"` untuk memastikan tidak ada proses tertinggal.
2. **Cek di HP (menunggu pengguna):** layout UV (42% dan 40%), toolbar kiri, baris mode seleksi. Tes Bridge dan Merge, tombol P, dan impor FBX sudah dikonfirmasi beres (01 Des 2026). Belum dikonfirmasi di HP: Sisi dan Pulau, Pin, Pack Islands, Unwrap. Jangan menyatakan "sudah dites di HP" tanpa konfirmasi pengguna.
3. **Tahap 2c (belum dimulai):** Stitch dan Average Islands Scale. Lihat `UV_EDITOR.md` bagian 4.
4. **Ctrl+Z setelah New Scene:** pengguna perlu memberi tahu hasilnya.
5. **Pose rest (`99a5fb9`):** commit lokal, belum di GitHub. Perlu di-push pengguna dari perangkat yang punya git.

## Perintah "update" dari pengguna
Cocokkan `STATUS.md` dengan `git log` dan `build-info.txt`, perbaiki yang tidak cocok, commit, lalu beri tahu pengguna dalam dua kalimat apa yang diperbarui. Jangan ubah status fitur tanpa bukti.

## Aturan kerja (wajib)
0. **Commit harus sampai ke remote.** Setiap commit wajib di-push. Di perangkat pengguna, aktifkan sekali dengan `git config core.hooksPath .githooks`. Kalau ada commit yang tertinggal, jalankan `sh scripts/cek_belum_push.sh`.
1. **Sebelum mengubah kode di `split/`**, baca `split/README.md` dan `split/INDEX.txt`. Tulis di chat file apa saja yang sudah dibaca.
2. **HTML dibangun otomatis** (`.github/workflows/build-html.yml`). Jangan build manual untuk dikomit, jangan edit `blender_studio.html`, dan jangan kirim HTML lewat chat (sekitar 1,9 MB).
3. **File besar** (`08.js`, `09.js`, `10.js`, `14.js`, `template.html`, di atas sekitar 20 KB) tidak bisa diedit sebagian lewat konektor. Untuk perubahan kecil dan pasti, tambahkan penggantian teks ke `split/patches.json`. Untuk perubahan lebih besar, tulis fitur sebagai file kecil di `split/blocks/app_custom/`.
4. **`patches.json`:** setiap `old` harus ada tepat sekali di HTML. Kalau tidak, build berhenti. Cek dulu di container dengan `cd split && python3 build.py ../out/blender_studio.html`.
5. **Hash commit di GLB:** `split/build.py` mengganti `@@BUILD_COMMIT@@` dengan hash commit sumber (substitusi teks, bukan patch). Jangan dihapus. Hasil di GLB: `asset.generator` = "Blender Web Studio <hash>".
6. **Tes hanya jika pengguna setuju.** Tes Node otomatis: `tests/bridge_edge_test.js` dan `tests/bridge_merge_test.js`. Tes browser bisa dijalankan di container (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`).
7. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna. Acuan UV ada di `UV_EDITOR.md`.
8. **Jangan menghapus elemen HTML** yang masih dipanggil lewat id-nya. Sembunyikan lewat CSS.
9. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu.
10. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.

## Yang tidak dikerjakan tanpa perintah pengguna
- Tes di HP (pengguna yang melakukannya).
- Perubahan header 3D Viewport dan header lain (menunggu screenshot dan persetujuan pengguna).
- Penulisan ulang file besar secara utuh.

## Referensi
- `REFERENSI.md`: file uji dengan md5, versi yang sudah dicek, dan hasilnya. Wajib diperbarui setiap ada uji baru.
- `UV_EDITOR.md`: acuan dan peta kode UV.
- `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`: detail tugas masing-masing.
- `split/PANEL_API.md`: cara menambah panel lewat `AreaPanels`.

---

## Serah terima: sesi 02 Des 2026 (dihentikan pengguna, lanjutkan dari sini)

**Keadaan repo:** branch `blend-multiversion-reader` sudah sinkron dengan remote. Commit terakhir dari sesi: `c5a3157`. Semua perubahan sudah di-push. Jangan pakai `git add -A` (ada `tests/acuan/__pycache__/*.pyc` yang ikut berubah setiap kali skrip dijalankan). Kalau `git status` menunjukkan pyc, jalankan `git checkout -- tests/acuan/__pycache__`.

**Lingkup yang disepakati pengguna:** UV Unwrap dulu. Tujuan: semua chart di `REFERENSI/rok_smk_v16.glb` (Object_7) cocok dengan acuan Blender 3.4.1 (`REFERENSI/oracle/blender_uv_object7.json`). Setelah itu lanjut ke Stitch dan fungsi UV lain di `ISU.md`.

**Hasil terakhir (tes browser setelah commit `a757c28`):**
- Muka 874 dari 874 cocok (topologi sama).
- 16 dari 21 chart cocok (RMS < 0,005). 6 chart persis (RMS 0): 114, 114, 41, 41, 12, 12 muka.
- Chart belum cocok: 138 muka (RMS 0,43), 43 muka (0,26), 83 muka (0,07 dan 0,08), 134 muka (0,007), 40 muka (0,0009).
- Muka terbalik: aplikasi 3, acuan 4.
- Rincian: `REFERENSI.md` bagian 6 dan 7.

**Sudah diperbaiki di kode (`split/blocks/app_custom/20_uv_unwrap.js`):**
- Salinan vertex per chart (`salinanSemua`): satu titik 3D bisa punya beberapa UV di chart yang sama.
- Hole filling ala Blender (`tutupLubangBlender`, sudut batas terkecil).
- Pin simetri memakai salinan (`simetriPin(pos, verts, tris, split)`).
- Impor GLB/FBX mempertahankan segitiga asli (`app_polylib/01.js` `joinCoplanar`, `app_main/03.js`).

**Yang masih salah: pin pertama pada pin simetri (`p_chart_symmetry_pins`).**
- Contoh chart 0: pasangan pin acuan yang persis cocok adalah (12, 23). Port kita memberi (1, 23). Pin kedua sudah cocok.
- Definisi `PVERT_SPLIT` yang sudah dicoba dan TIDAK cocok (lihat `REFERENSI.md` bagian 7): (a) jumlah salinan per chart > 1 (sekarang), (b) titik di tepi seam, (c) jumlah salinan total di semua chart > 1.
- Kode 3.4.1: `p_split_vert` (baris ~939), `p_split_charts` (~1000), `p_edge_connect_pair` (865), `p_edge_has_pair`, `p_connect_pairs`. Belum selesai dibaca. Pembacaan berikutnya: `p_edge_has_pair` dan urutan `p_connect_pairs` di sekitar baris 820 sampai 930.

**Tugas berikutnya (urut):**
1. Baca `p_edge_has_pair`, `p_connect_pairs`, `p_split_charts`. Cari apa yang membuat dua salinan berada di chart yang sama atau berbeda, dan kapan `PVERT_SPLIT` diset. Hanya baca kode, belum tes browser.
2. Terapkan aturan yang ditemukan di `simetriPin` dan `salinanSemua`, lalu cek sintaks.
3. Tes browser ulang HARUS SETELAH PERSETUJUAN PENGGUNA. Skrip: `tests/uv_blender_compare/dump_rok.js` lalu `cmp_rok.py`. Di sesi baru, jalur di skrip mungkin perlu diperbaiki (masih menunjuk ke folder scratch sesi lama).
4. Setelah semua 21 chart cocok: perbarui `ISU.md` (UV-1), `REFERENSI.md`, dan `MODULES.md`.

**Catatan teknis:**
- Klon Blender (`/home/claude/blender/blender`) hanya ada di sesi lama. Di sesi baru, klon lagi: `GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/blender/blender`, lalu `git fetch --depth 1 origin tag v3.4.1` agar kode sesuai acuan 3.4.1. File penting: `source/blender/geometry/intern/uv_parametrizer.cc` dan `source/blender/editors/uvedit/uvedit_unwrap_ops.c`.
- Blender 3.4.1 binary tidak bisa diunduh dari sandbox (proxy memblokir `download.blender.org`), jadi acuan hanya lewat JSON CI dan kode sumber.
- Skrip penyelidikan ada di `tests/uv_blender_compare/` (`copies_chart.py`, `fill_holes_py.py`, `sym_pins_py.py`, `pin_search_py.py`, `pin2_copies_py.py`, `cmp_rok.py`, `dump_rok.js`). Jalur file di dalamnya masih absolut.
- Fitur baru yang belum dites browser: Average Islands Scale (`app_custom/21_uv_average.js`, menu UV). Commit `c6d2e8b`.
- Aturan kerja pengguna tetap: commit dan push setiap ada perubahan; tes browser hanya setelah pengguna setuju; jangan kirim HTML utuh lewat chat.

---

## Pembaruan: sesi 03 Des 2026 (UV-1, langkah 1 dan patch PVERT_SPLIT global)

**Langkah yang sudah dikerjakan (tanpa tes browser):**
- Dibaca di chat: `MODULES.md`, `ISU.md`, `STATUS.md`, `RIWAYAT_OTOMATIS.md`, `UV_EDITOR.md`, `REFERENSI.md` (bagian 5 dan 7), `HANDOFF_UPDATE.md` (bagian UV). `split/README.md` dan `split/INDEX.txt` belum dibaca untuk perubahan ini (perubahan hanya di `split/patches.json`).
- Sumber Blender 3.4.1 diambil lewat `raw.githubusercontent.com` (tag `v3.4.1`, `source/blender/geometry/intern/uv_parametrizer.cc`, 4453 baris). Tidak perlu klon penuh.

**Temuan dari kode 3.4.1:**
- `PVERT_SPLIT` diset di `p_split_vert` (baris 939 sampai 982) hanya ketika sebuah vertex punya kipas (fan) yang tidak memuat `v->edge` dalam sebuah chart. Ketika itu vertex asli dan salinannya diberi flag.
- Flag itu ada di objek vertex (`PVert`) yang dipakai bersama antar chart. `p_vert_copy` menurunkan flag ke salinan. Karena itu flag berlaku global: vertex yang split di satu chart dianggap split di chart lain juga.
- `p_chart_symmetry_pins` (baris 2883) membaca flag ini, dan dipanggil setelah semua chart selesai dibangun, jadi flag sudah final.
- Aturan yang sebelumnya belum diuji: split = vertex punya lebih dari satu salinan di chart mana pun (bukan per chart, bukan total salinan).

**Perubahan kode:**
- `split/patches.json`: dua entri patch UV-1 (commit `51b4ab3`, sudah di-push). Entri pertama membuat `split[cid] = !!splitGlobal[sal.vid[cid]]`. Entri kedua menghitung `splitGlobal` dari semua chart sebelum loop penyelesaian chart.
- Build lokal dengan `build.py` berhasil menerapkan semua patch. Sintaks JS hasil gabungan lolos `node --check`.

**Belum dites:** hasil di browser (`dump_rok.js` lalu `cmp_rok.py`) belum dijalankan. Menunggu persetujuan pengguna. Jika hasilnya belum 21 dari 21 chart, lanjutkan dengan membandingkan `p_edge_has_pair` dan `p_connect_pairs` (baris 816 sampai 930) dengan `salinanSemua`.

**Catatan sinkron:** repo lokal sudah sama dengan remote (`51b4ab3`). Tidak ada commit lokal yang tertinggal. `tests/__pycache__/` tidak ikut commit.

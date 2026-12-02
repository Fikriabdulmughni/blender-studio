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

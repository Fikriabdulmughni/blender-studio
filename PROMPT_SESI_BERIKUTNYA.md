# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia, hanya memakai HP Android, dan bukan programmer.

## Langkah pertama (wajib, baca dari awal sampai akhir)
1. Jalankan `git log --oneline -5` pada branch `blend-multiversion-reader`. Itu sumber kebenaran commit terbaru.
2. Baca `build-info.txt`. Itu catatan build otomatis: commit sumber, md5 HTML, sintaks JS, perbaikan FBX, dan hasil tes Node. Jika baris tes bukan "LULUS", jangan anggap fitur siap.
3. Baca `RIWAYAT_OTOMATIS.md`. Itu riwayat perubahan, dibuat otomatis dari `git log` setiap build. Jangan diedit manual.
4. Baca `STATUS.md`. Itu status fitur: apa yang sudah jadi, apa yang menunggu pengguna, dan apa yang belum dikerjakan.
5. Baca `HANDOFF_UPDATE.md` untuk aturan kerja, jebakan teknis, dan daftar tes.
6. Tulis di chat bahwa kelima file di atas sudah dibaca.

## Yang TIDAK perlu dilakukan lagi (sudah otomatis)
- **Tidak perlu** menulis catatan riwayat per commit. `RIWAYAT_OTOMATIS.md` dibuat ulang oleh workflow setiap build.
- **Tidak perlu** mengisi hash HEAD atau tanggal di prompt. Pakai `git log`.
- **Tidak perlu** mengubah `build-info.txt` atau md5 secara manual.

## Mengubah file besar (08.js, 14.js, template.html) TANPA menulis ulang file itu
File besar tidak bisa diedit sebagian lewat konektor. Caranya: tambahkan penggantian teks ke `split/patches.json`.
- Format: daftar objek `{"nama": "...", "old": "teks lama", "new": "teks baru"}`.
- `old` harus ada **tepat sekali** di HTML hasil gabungan. Kalau tidak, build berhenti dengan pesan "patch tidak cocok", dan tidak ada yang dikomit. Ini pengaman.
- Pilih `old` yang cukup panjang supaya unik, dan salin persis (termasuk spasi dan tanda kutip) dari file sumber.
- Sebelum commit, cek dulu di container: `cd split && python3 build.py ../out/blender_studio.html`. Kalau ada pesan "patch tidak cocok", perbaiki `old`.
- Patch yang sudah ada: layout UV (preset `uv` di `app_main/14.js`). Lihat `UV_EDITOR.md`.
- Perubahan besar atau banyak sekaligus tetap lebih baik lewat git lokal. Patch untuk perubahan kecil dan terbatas.

## Yang masih perlu dilakukan AI
- **Perbarui `STATUS.md` hanya kalau status fitur berubah** (misalnya fitur selesai, atau pengguna mengonfirmasi tes di HP). Jangan ubah status tanpa bukti.
- Commit dan push seperti biasa. Build HTML berjalan otomatis setelah push ke `split/`.

## Perintah "update" dari pengguna
Cocokkan `STATUS.md` dengan `git log` dan `build-info.txt`, perbaiki yang tidak cocok, commit, lalu beri tahu pengguna dalam dua kalimat apa yang diperbarui.

## Aturan kerja (wajib)
1. **Sebelum mengubah kode di `split/`**, baca `split/README.md` dan `split/INDEX.txt`. Tulis di chat file apa saja yang sudah dibaca.
2. **HTML dibangun otomatis** (`.github/workflows/build-html.yml`). Jangan build manual untuk dikomit, jangan edit `blender_studio.html`, dan jangan kirim HTML lewat chat (sekitar 1,9 MB).
3. **Perbaikan rig FBX sudah permanen** di `split/blocks/app_main/08.js`. `build.py` tidak punya perbaikan FBX sementara.
4. **Tes hanya jika pengguna setuju.** Tes Node otomatis: `tests/bridge_edge_test.js` dan `tests/bridge_merge_test.js`. Tes browser bisa dijalankan di container (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`).
5. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna.
6. **Jangan menghapus elemen HTML** yang masih dipanggil lewat id-nya. Sembunyikan lewat CSS.
7. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu.
8. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.

## Yang tidak dikerjakan tanpa perintah pengguna
- Tes di HP (pengguna yang melakukannya).
- Perubahan header atau tampilan area besar (menunggu screenshot dan persetujuan pengguna).

## Referensi
- `UV_EDITOR.md`: acuan dan peta kode UV.
- `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`: detail tugas masing-masing.
- `split/PANEL_API.md`: cara menambah panel lewat `AreaPanels`.

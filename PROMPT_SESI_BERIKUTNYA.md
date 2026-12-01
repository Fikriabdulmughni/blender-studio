# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia, hanya memakai HP Android, dan bukan programmer.

## Langkah pertama (wajib, baca dari awal sampai akhir)
1. Jalankan `git log --oneline -5` pada branch `blend-multiversion-reader`. Itu sumber kebenaran untuk commit terbaru.
2. Baca `build-info.txt`. Itu catatan otomatis dari GitHub Actions: commit sumber, md5 HTML, waktu build, sintaks JS, perbaikan FBX, dan hasil tes Node. Jika baris tes bukan "LULUS", jangan anggap fitur siap.
3. Baca `STATUS.md`. Itu status terbaru: apa yang sudah jadi, apa yang menunggu, dan apa yang belum dikerjakan.
4. Baca `RIWAYAT.md`. Itu catatan perubahan per commit, dengan hari, tanggal, dan jam WIB.
5. Baca `HANDOFF_UPDATE.md` untuk aturan kerja, jebakan teknis, dan daftar tes. Bagian 10 di sana sudah tidak diperbarui lagi. Status ada di `STATUS.md`.
6. Tulis di chat bahwa keempat file di atas sudah dibaca.

Tugas aktif ada di `STATUS.md`, bagian "Sedang menunggu" dan "Belum dikerjakan".

## Perintah "update" dari pengguna
Kalau pengguna hanya mengetik "update":
1. Cocokkan `STATUS.md` dan `RIWAYAT.md` dengan commit terbaru dan `build-info.txt`.
2. Perbaiki yang tidak cocok. Jangan ubah status fitur ("sudah dites di HP") tanpa bukti: hasil tes di chat ini, atau konfirmasi langsung dari pengguna.
3. Commit, lalu beri tahu pengguna dalam dua kalimat apa yang diperbarui.

## Aturan (wajib, tanpa pengecualian)
1. **Setiap commit yang mengubah repo wajib memperbarui `STATUS.md` dan `RIWAYAT.md`** di commit yang sama atau berikutnya, sebelum sesi ditutup. Tambah satu baris di `RIWAYAT.md` dengan hari, tanggal, tahun, dan jam WIB. Ubah `STATUS.md` jika ada status yang berubah. Ini juga berlaku untuk `HANDOFF_UPDATE.md` bila aturan kerja berubah.
2. **Sebelum mengubah kode di `split/`**, baca `split/README.md`, `split/INDEX.txt`, dan daftar isi `tests/`. Tulis di chat file apa saja yang sudah dibaca.
3. **HTML dibangun otomatis** oleh GitHub Actions (`.github/workflows/build-html.yml`). Jangan build manual, jangan edit `blender_studio.html`, dan jangan kirim HTML lewat chat (sekitar 1,9 MB). Build lokal (`python3 build.py ...`) boleh untuk pengecekan saja.
4. **Tidak ada patch sementara di `split/build.py`.** Perbaikan rig FBX sudah permanen di `split/blocks/app_main/08.js`. Jangan menambah patch di `build.py`. Ubah sumber di `split/blocks/`.
5. **Tes hanya jika pengguna setuju.** Tes Node otomatis: `tests/bridge_edge_test.js` dan `tests/bridge_merge_test.js`. Tes browser bisa dijalankan di container (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`). Jangan ulangi tes yang sudah lulus kecuali area kodenya berubah.
6. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna.
7. **File besar** (`08.js`, `14.js`, `template.html`, di atas sekitar 20 KB) tidak bisa diedit sebagian lewat konektor, dan penulisan ulang utuh berisiko merusak file. Fitur baru sebaiknya ditulis sebagai file kecil di `split/blocks/app_custom/`. Perubahan tampilan lewat CSS di `app_custom/`.
8. **Jangan menghapus elemen HTML** yang masih dipanggil lewat id-nya. Sembunyikan lewat CSS (`display: none`).
9. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu.
10. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.

## Yang tidak dikerjakan tanpa perintah pengguna
- Tes di HP (pengguna yang melakukannya).
- Perubahan header atau tampilan area besar (menunggu screenshot dan persetujuan pengguna).
- Penulisan ulang file besar.

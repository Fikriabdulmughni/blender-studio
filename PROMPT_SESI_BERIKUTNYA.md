# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia, hanya memakai HP Android, dan bukan programmer.

## Langkah pertama (wajib, baca dari awal sampai akhir)
1. Jalankan `git log --oneline -5` pada branch `blend-multiversion-reader`. Itu sumber kebenaran commit terbaru.
2. Baca `build-info.txt`. Itu catatan build otomatis: commit sumber, md5 HTML, sintaks JS, perbaikan FBX, dan hasil tes Node. Jika baris tes bukan "LULUS", jangan anggap fitur siap.
3. Baca `RIWAYAT_OTOMATIS.md`. Itu riwayat perubahan, dibuat otomatis dari `git log` setiap build. Jangan diedit manual.
4. Baca `STATUS.md`. Itu status fitur: apa yang sudah jadi, apa yang menunggu pengguna, dan apa yang belum dikerjakan.
5. Baca `UV_EDITOR.md`. Itu acuan Blender UV Editing dan peta kode UV.
6. Baca `HANDOFF_UPDATE.md` untuk aturan kerja, jebakan teknis, dan daftar tes.
7. Tulis di chat bahwa keenam file di atas sudah dibaca.

## Tugas aktif (urut)
1. **Tahap 2b, mode Sisi dan Pulau UV (sedang berjalan).** Patch ekspos `uvEd` sudah masuk (`window.uvEd`). Belum dikerjakan: logika pemilihan dan penggambaran mode Sisi (edge) dan Pulau (island).
   - Baca dulu `uvPick` dan `drawUVPreview` di `split/blocks/app_main/09.js` (sekitar baris 748 dan 821), dan `bindUVButtons` di `10.js`.
   - Tulis logika baru di `split/blocks/app_custom/` sebagai file kecil. Jangan mengubah `09.js` atau `10.js` langsung.
   - Tombol Sisi dan Pulau ada di `15_uv_modebar.js`. Saat ini menampilkan "belum tersedia". Hubungkan ke logika baru setelah berfungsi.
   - Tes browser: bisa dijalankan di container. Minta persetujuan pengguna dulu.
2. **Cek di HP (menunggu pengguna):** layout UV (42% dan 40%), toolbar kiri, baris mode seleksi. Tes Bridge dan Merge, tombol P, dan impor FBX sudah dikonfirmasi beres (01 Des 2026). Jangan menyatakan "sudah dites di HP" tanpa konfirmasi pengguna.
3. **Tahap 2c dan 2d (belum dimulai):** Pin, Stitch, Average, lalu Unwrap dan Pack Islands. Lihat `UV_EDITOR.md` bagian 4. Butuh kerja bertahap.
4. **Ctrl+Z setelah New Scene:** pengguna perlu memberi tahu hasilnya.
5. **Pose rest (`99a5fb9`):** commit lokal, belum di GitHub. Perlu di-push pengguna dari perangkat yang punya git.

## Perintah "update" dari pengguna
Cocokkan `STATUS.md` dengan `git log` dan `build-info.txt`, perbaiki yang tidak cocok, commit, lalu beri tahu pengguna dalam dua kalimat apa yang diperbarui. Jangan ubah status fitur tanpa bukti.

## Aturan kerja (wajib)
1. **Sebelum mengubah kode di `split/`**, baca `split/README.md` dan `split/INDEX.txt`. Tulis di chat file apa saja yang sudah dibaca.
2. **HTML dibangun otomatis** (`.github/workflows/build-html.yml`). Jangan build manual untuk dikomit, jangan edit `blender_studio.html`, dan jangan kirim HTML lewat chat (sekitar 1,9 MB).
3. **File besar** (`08.js`, `09.js`, `10.js`, `14.js`, `template.html`, di atas sekitar 20 KB) tidak bisa diedit sebagian lewat konektor. Untuk perubahan kecil dan pasti, tambahkan penggantian teks ke `split/patches.json`. Untuk perubahan lebih besar, tulis fitur sebagai file kecil di `split/blocks/app_custom/`.
4. **`patches.json`:** setiap `old` harus ada tepat sekali di HTML. Kalau tidak, build berhenti. Cek dulu di container dengan `cd split && python3 build.py ../out/blender_studio.html`.
5. **Tes hanya jika pengguna setuju.** Tes Node otomatis: `tests/bridge_edge_test.js` dan `tests/bridge_merge_test.js`. Tes browser bisa dijalankan di container (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`).
6. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna. Acuan UV ada di `UV_EDITOR.md`.
7. **Jangan menghapus elemen HTML** yang masih dipanggil lewat id-nya. Sembunyikan lewat CSS.
8. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu.
9. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.

## Yang tidak dikerjakan tanpa perintah pengguna
- Tes di HP (pengguna yang melakukannya).
- Perubahan header 3D Viewport dan header lain (menunggu screenshot dan persetujuan pengguna).
- Penulisan ulang file besar secara utuh.

## Referensi
- `UV_EDITOR.md`: acuan dan peta kode UV.
- `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`: detail tugas masing-masing.
- `split/PANEL_API.md`: cara menambah panel lewat `AreaPanels`.

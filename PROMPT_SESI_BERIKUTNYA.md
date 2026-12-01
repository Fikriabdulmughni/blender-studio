# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia dan hanya memakai HP Android.

## Langkah pertama (wajib)
1. Jalankan `git log --oneline -5` pada branch `blend-multiversion-reader`. Itu sumber kebenaran untuk commit terbaru.
2. Baca `build-info.txt` di root repo. Itu catatan otomatis dari GitHub Actions: commit sumber yang dibangun, md5 HTML, waktu build, status sintaks JS, status perbaikan FBX, dan hasil tes Node. Jika baris tes bukan "LULUS", jangan anggap fitur siap.
3. Baca `HANDOFF_UPDATE.md` bagian 10 untuk status fitur.
4. Tugas aktif ada di bagian "Tugas berikutnya" di bawah.

## Perintah "update" dari pengguna
Kalau pengguna hanya mengetik "update", lakukan ini tanpa bertanya lagi:
1. Cocokkan status di file ini dan di `HANDOFF_UPDATE.md` bagian 10 dengan `git log` dan `build-info.txt`.
2. Perbaiki yang tidak cocok: md5 lama, commit yang belum tercatat, tugas yang sudah selesai atau belum tercatat.
3. **Jangan** mengubah status fitur ("sudah dites di HP") tanpa bukti: hasil tes yang dijalankan di chat ini, atau konfirmasi langsung dari pengguna.
4. Commit semua perubahan, lalu beri tahu pengguna dalam dua kalimat apa yang diperbarui.

## Aturan (wajib, tanpa pengecualian)
1. **Setiap perubahan kode di `split/` wajib diikuti pembaruan file ini** di commit berikutnya, sebelum sesi ditutup. Tidak perlu hash.
2. **Sebelum mengubah kode**, baca `split/README.md`, `split/INDEX.txt`, dan daftar isi `tests/`. Tulis di chat file apa saja yang sudah dibaca.
3. **HTML dibangun otomatis** oleh GitHub Actions (`.github/workflows/build-html.yml` di branch `blend-multiversion-reader`). Setiap commit yang mengubah `split/` menghasilkan `blender_studio.html` dan `build-info.txt`, setelah sintaks, perbaikan FBX, dan tes Node lulus. Jika salah satu gagal, tidak ada yang dikomit. Jangan build manual, jangan edit `blender_studio.html`, dan jangan kirim HTML lewat chat (sekitar 1,9 MB).
4. **Perbaikan rig FBX sudah permanen di `split/blocks/app_main/08.js`** (tulang tanpa bobot ikut ekspor, dedupe tulang saat impor). `PATCHES` di `split/build.py` sekarang kosong. Jangan mengisi ulang patch FBX di sana; ubah langsung di `08.js`. Pemeriksaan workflow hanya mencari teks `boneByName`.
5. **Tes hanya jika pengguna setuju.** Tes browser bisa dijalankan di container dengan Playwright (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`). Tes Node yang dijalankan otomatis: `tests/bridge_edge_test.js` (7 kasus) dan `tests/bridge_merge_test.js` (13 kasus).
6. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna.
7. **File besar (di atas sekitar 20 KB)** hanya bisa ditulis ulang utuh lewat konektor GitHub. Jangan mengedit sebagian.
8. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu.
9. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.

## Status
- **Build HTML otomatis:** berfungsi, dengan tes Node dan pemeriksaan perbaikan FBX. Pemeriksaan FBX baru ditambahkan di workflow dan belum dijalankan.
- **Tombol Bridge di HP:** hanya muncul saat minimal dua loop edge terpilih. Lulus tes browser.
- **Tombol P (Separate):** ada di bar keyboard lewat `StudioKeys.register`. Lulus tes browser.
- **Merge dan Merge Factor:** selesai di kode, lulus 13 tes Node dan tes browser end-to-end.
- **Rig FBX (permanen di `08.js` sejak 01 Des 2026):**
  - Tulang tanpa bobot ikut ter-export (`18060ad`).
  - Dedupe tulang saat impor (`c9c317c`): sebelum 144 armature dan 160 objek, sesudah 48 armature dan 64 objek. Semua 48 tulang ada, skin 3 mesh tetap tersambung.
  - Kedua perbaikan ada di `08.js`. Output build identik byte per byte dengan build yang sebelumnya dites. Tes ulang FBX (48 armature, 64 objek) belum dijalankan lagi karena file uji `rok_smk_v16.glb` tidak ada di lingkungan kerja. Detail di `FBX_TUGAS.md`.
- **Bridge sesuai Blender:** Blend Path, Blend Surface, Smoothness, Profile, Connect Loops, menu Edge belum ada. Detail di `BRIDGE_TUGAS.md`.
- **Nama GLB:** underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor, menunggu keputusan pengguna.
- **Nama FBX:** titik hilang saat impor (`FBXLoader` memakai `sanitizeNodeName`, jadi `Cube.001` menjadi `Cube001`). Belum diperbaiki.

## Tugas berikutnya (urut)
1. Pengguna: tes sentuhan di HP (Bridge, Merge, tombol P di bar keyboard, impor FBX sekitar 64 objek untuk file uji).
2. (Selesai 01 Des 2026) Perbaikan FBX sudah permanen di `08.js`, `PATCHES` kosong, pemeriksaan workflow diubah. Tes ulang FBX di container belum dijalankan (file uji tidak ada).
3. Bridge sesuai Blender (menunggu screenshot Blender untuk Blend Path, Blend Surface, Profile).

## Aturan penghapusan patch FBX
Hapus patch di `split/build.py` **hanya** kalau: (1) perubahan yang sama sudah permanen di `split/blocks/app_main/08.js`, (2) tes FBX (impor GLB, ekspor FBX, impor ulang: 48 armature, 64 objek total, skin 3 mesh masing-masing 48 tulang) lulus lagi, dan (3) pemeriksaan di workflow juga diubah agar tidak mencari teks patch. Kalau syarat belum terpenuhi, jangan hapus apa pun.

## Referensi (dibaca hanya kalau dibutuhkan)
- `HANDOFF_UPDATE.md`: catatan lengkap, termasuk jebakan teknis dan daftar tes.
- `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`: detail tugas masing-masing.

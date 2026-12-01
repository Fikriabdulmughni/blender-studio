# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia dan hanya memakai HP Android.

## Langkah pertama (wajib)
1. Jalankan `git log --oneline -5` pada branch `blend-multiversion-reader`. Itu sumber kebenaran untuk commit terbaru.
2. Baca `build-info.txt` di root repo. Itu catatan otomatis dari GitHub Actions: commit sumber yang dibangun, md5 HTML, waktu build, status sintaks JS, dan hasil tes Node. Jika baris tes bukan "LULUS", jangan anggap fitur siap.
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
3. **HTML dibangun otomatis** oleh GitHub Actions (`.github/workflows/build-html.yml` di branch `blend-multiversion-reader`). Setiap commit yang mengubah `split/` menghasilkan `blender_studio.html` dan `build-info.txt`, setelah tes Node lulus. Jika tes gagal, tidak ada yang dikomit. Jangan build manual, jangan edit `blender_studio.html`, dan jangan kirim HTML lewat chat (sekitar 1,9 MB).
4. **Tes hanya jika pengguna setuju.** Tes browser bisa dijalankan di container dengan Playwright (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`). Tes Node yang dijalankan otomatis: `tests/bridge_edge_test.js` (7 kasus) dan `tests/bridge_merge_test.js` (13 kasus).
5. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna.
6. **File besar (di atas sekitar 20 KB)** hanya bisa ditulis ulang utuh lewat konektor GitHub. Jangan mengedit sebagian. Itu sebabnya perbaikan FBX sementara lewat patch di `build.py`.
7. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu.
8. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.

## Status
- **Build HTML otomatis dengan tes Node: BERFUNGSI.**
- **Tombol Bridge di HP:** hanya muncul saat minimal dua loop edge terpilih. Lulus tes browser.
- **Tombol P (Separate):** ada di bar keyboard lewat `StudioKeys.register`. Lulus tes browser.
- **Merge dan Merge Factor:** selesai di kode, lulus 13 tes Node dan tes browser end-to-end.
- **Rig FBX (SEBAGIAN, sudah diuji, belum permanen):**
  - Tulang tanpa bobot ikut ter-export: diuji dengan `rok_smk_v16.glb` (48 tulang, 99 Cluster kosong, semua tulang ada di file FBX).
  - Dedupe tulang saat impor: sebelumnya 144 objek armature dan 160 objek total. Sekarang 48 armature dan 64 objek total, semua 48 nama tulang ada, skin 3 mesh tetap 48 tulang, tidak ada error.
  - Dua perbaikan ini ada sebagai **patch sementara di `split/build.py`** (commit `18060ad` dan `c9c317c`). Belum permanen di `split/blocks/app_main/08.js`.
  - Detail di `FBX_TUGAS.md`.
- **Bridge sesuai Blender:** Blend Path, Blend Surface, Smoothness, Profile, Connect Loops, menu Edge belum ada. Detail di `BRIDGE_TUGAS.md`.
- **Nama GLB:** underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor, menunggu keputusan pengguna.

## Tugas berikutnya (urut)
1. Pengguna: tes sentuhan di HP (Bridge, Merge, tombol P di bar keyboard, impor FBX).
2. Rig FBX: pindahkan dua patch di `build.py` menjadi perubahan permanen di `08.js`, lalu jalankan tes yang sama lagi. Itu butuh izin pengguna, dan penulisan ulang file besar.
3. Bridge sesuai Blender (menunggu screenshot Blender untuk Blend Path, Blend Surface, Profile).

## Aturan penghapusan patch FBX
Hapus patch di `split/build.py` (bagian `PATCHES`) **hanya** kalau: (1) perubahan yang sama sudah ditulis permanen di `split/blocks/app_main/08.js`, dan (2) tes FBX (export, impor ulang, jumlah tulang 48, skin 48) lulus lagi setelah itu. Kalau syarat belum terpenuhi, jangan hapus apa pun.

## Referensi (dibaca hanya kalau dibutuhkan)
- `HANDOFF_UPDATE.md`: catatan lengkap, termasuk jebakan teknis dan daftar tes.
- `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`: detail tugas masing-masing.

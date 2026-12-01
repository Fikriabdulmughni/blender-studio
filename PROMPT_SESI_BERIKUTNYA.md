# PROMPT SESI BERIKUTNYA

Kamu melanjutkan proyek **Blender Web Studio**: satu aplikasi web (Three.js r128) yang meniru Blender 5.0. Pengguna berbahasa Indonesia dan hanya memakai HP Android.

## Penanda status (wajib dicek di awal sesi)
- Commit terakhir yang sudah tercatat di file ini: `12bc796`
- Di awal sesi, jalankan `git log --oneline -5` pada branch `blend-multiversion-reader`. Kalau commit terbaru bukan `12bc796` dan belum ada catatan untuk commit itu, perbarui file ini dulu, sebelum mengerjakan apa pun.

## Aturan (wajib, tanpa pengecualian)
1. **Setiap perubahan kode di `split/` wajib diikuti pembaruan file ini** di commit berikutnya, sebelum sesi ditutup. Yang diperbarui: penanda hash di atas, bagian "Status" dan "Tugas berikutnya".
2. **Sebelum mengubah kode**, baca `split/README.md`, `split/INDEX.txt`, dan daftar isi `tests/`. Tulis di chat file apa saja yang sudah dibaca.
3. **HTML dibangun otomatis** oleh GitHub Actions (`.github/workflows/build-html.yml` di branch `blend-multiversion-reader`). Jangan build manual, jangan edit `blender_studio.html`, dan jangan kirim HTML lewat chat (sekitar 1,9 MB). Commit HTML dari bot diberi `[skip ci]`.
4. **Tes hanya jika pengguna setuju.** Tes browser bisa dijalankan di container dengan Playwright (`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`). Tes Node yang sudah ada: `tests/bridge_edge_test.js` (7 kasus) dan `tests/bridge_merge_test.js` (13 kasus).
5. **Jangan mengarang perilaku Blender.** Ambil acuan dari manual resmi Blender atau screenshot dari pengguna.
6. **File besar (di atas sekitar 20 KB)** hanya bisa ditulis ulang utuh lewat konektor GitHub. Jangan mengedit sebagian.
7. Jawab dalam bahasa Indonesia sederhana. Di HP, beri langkah klik satu per satu.
8. Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai.

## Status (diperbarui di commit `12bc796`)
- **Tombol Bridge di HP:** selesai (`split/blocks/app_custom/04_bridge_mobile.js`). Lulus tes browser: muncul di Edit Mode, bisa ditekan, menjalankan Bridge.
- **Merge dan Merge Factor:** selesai di kode, lulus 13 tes Node dan tes browser end-to-end.
- **Build HTML otomatis:** workflow dijalankan manual dari tab Actions (branch `blend-multiversion-reader`) dan **berhasil**. Commit bot `237ebfc` berisi `blender_studio.html` yang sama dengan build lokal dari kode terbaru (md5 `8b15a44e`). Pemicu otomatis (saat `split/` berubah) **belum diuji**. Itu perlu dicek dari tab Actions setelah perubahan kode berikutnya.
- **Workflow juga disalin ke `main`** (commit `e868be4`) agar tombolnya muncul di tab Actions. Di `main`, pemicu otomatis tidak aktif. File yang berlaku untuk build ada di branch `blend-multiversion-reader`.
- **Rig FBX:** belum selesai. Patch sementara ada di `split/build.py`. Detail di `FBX_TUGAS.md`.
- **Bridge sesuai Blender:** Blend Path, Blend Surface, Smoothness, Profile, Connect Loops, menu Edge belum ada. Detail di `BRIDGE_TUGAS.md`.
- **Nama GLB:** underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor, menunggu keputusan pengguna.

## Tugas berikutnya (urut)
1. Pengguna: tes sentuhan di HP (pilih dua loop, tombol Bridge, panel Merge, menu Import, Safe Areas, Separate). Buka HTML dari branch `blend-multiversion-reader`.
2. Uji pemicu otomatis: setelah perubahan kode berikutnya di `split/`, pastikan tab Actions menampilkan run baru tanpa diklik manual.
3. Rig FBX seperti Blender (menunggu izin pengguna untuk tes round-trip).
4. Bridge sesuai Blender (menunggu screenshot Blender untuk Blend Path, Blend Surface, Profile).

## Aturan penghapusan setelah FBX selesai
Hapus patch `PATCHES` di `split/build.py` dan `FBX_TUGAS.md` **hanya** kalau: (1) tes round-trip FBX sudah disetujui dan lulus, dan (2) `08.js` sudah diubah permanen (`|| perJoint[j].idx.length === 0` dihapus). Kalau syarat belum terpenuhi, jangan hapus apa pun.

## Referensi (dibaca hanya kalau dibutuhkan)
- `HANDOFF_UPDATE.md`: catatan lengkap, termasuk jebakan teknis dan daftar tes.
- `BRIDGE_TUGAS.md`, `FBX_TUGAS.md`: detail tugas masing-masing.

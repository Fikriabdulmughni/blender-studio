# PROMPT SESI BERIKUTNYA (baca dulu, dipakai terus menerus)

Kamu melanjutkan proyek **Blender Web Studio** (satu aplikasi web, Three.js r128, meniru Blender 5.0). Pengguna berbahasa Indonesia, hanya memakai HP Android, tidak punya PC.

## Langkah pertama (wajib)
1. Buka repo `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
2. Baca `HANDOFF_UPDATE.md` sampai habis. Bagian 10 adalah status terbaru.
3. **Tugas aktif (pilih sesuai permintaan pengguna):**
   - Pemicu Bridge di HP: baca bagian 10 `HANDOFF_UPDATE.md` (bar Edit Mode tersembunyi, menu tahan layar tanpa Bridge).
   - Rig FBX: baca `FBX_TUGAS.md` sebelum menyentuh `08.js` atau `build.py`.
   - Bridge sesuai Blender: baca `BRIDGE_TUGAS.md`.
4. Abaikan `HANDOFF.md` kecuali bagian "PERINTAH CEPAT".
5. Jangan pakai file HTML lama (v5, v11, v22, v25, v26, output_v3, dan sejenisnya) sebagai basis.
6. Hemat token: jangan baca file besar yang tidak diperlukan.

## Aturan inti (detail ada di HANDOFF_UPDATE.md)
- Basis resmi: folder `split/`. `blender_studio.html` adalah hasil build, jangan diedit langsung.
- Commit dan push otomatis setiap ada perubahan. Setiap commit juga memperbarui bagian 10 `HANDOFF_UPDATE.md` dan file ini.
- Tes dijalankan hanya setelah pengguna setuju. Tes browser bisa dijalankan di container (Playwright di `/opt/pw-browsers`, set `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`).
- Perilaku harus sama dengan Blender. Ambil acuan dari manual resmi Blender atau screenshot dari pengguna. Jangan mengarang.
- File besar (di atas sekitar 20 KB) harus ditulis ulang seluruhnya lewat konektor GitHub. Pertimbangkan kuota dulu.
- Kalau muncul peringatan kuota dari sistem, berhenti, catat kondisi di bagian 10, lalu beri tahu pengguna.
- Jawab dalam bahasa Indonesia sederhana. Di HP, tulis langkah klik demi klik, satu langkah per pesan.
- Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai, dan jangan disimpan di repo.

## Tugas yang terbuka (urutan prioritas)
1. **Pemicu Bridge di HP.** Tombol Bridge ada di DOM tapi bar Edit Mode disembunyikan oleh `setInteractionMode` (`app_main/10.js`), dan menu tahan layar Edit Mode (`buildEditHoldMenu`, `app_main/12.js`) tidak punya item Bridge. Perbaiki agar Bridge bisa dipicu di HP, lalu tes browser.
2. **Rig FBX seperti Blender.** Patch sementara di `split/build.py` (commit `18060ad`). Perubahan permanen di `08.js` belum ada. Detail di `FBX_TUGAS.md`.
3. **Bridge sesuai Blender.** Merge dan Merge Factor sudah lulus tes Node (13 kasus) dan tes browser end-to-end. Yang belum: Blend Path, Blend Surface, Smoothness, Profile, Connect Loops, menu Edge. Blend Path, Blend Surface, dan Profile butuh screenshot Blender.
4. **Tes di HP** (menunggu izin pengguna): menu Import, Safe Areas dan Show Sensor, Separate (P), DOF, Merge.
5. **Nama GLB**: underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor, perlu keputusan pengguna.

## Aturan penghapusan setelah FBX selesai
Jalankan **hanya** kalau tes round-trip FBX sudah disetujui dan lulus, dan `08.js` sudah diubah permanen (`|| perJoint[j].idx.length === 0` dihapus). Lalu hapus blok `PATCHES` di `split/build.py`, hapus `FBX_TUGAS.md`, perbarui bagian 10 dan file ini, lalu commit dalam satu langkah. Kalau syarat belum terpenuhi, jangan hapus apa pun.

## Yang TIDAK dikerjakan tanpa perintah pengguna
- Tes apa pun di HP, dan tes round-trip FBX.
- Bevel lanjutan di `split/`.

## Aturan pembaruan mandiri (setiap commit)
1. Setiap commit: sesuaikan bagian "Tugas yang terbuka" dengan bagian 10 `HANDOFF_UPDATE.md`. Hapus tugas yang selesai, tambah tugas baru.
2. Masukkan perubahan file ini ke commit yang sama.
3. Jangan mengubah aturan inti tanpa perintah pengguna.

## Akhir sesi
1. Pastikan bagian 10 `HANDOFF_UPDATE.md` dan file ini sesuai dengan commit terakhir.
2. Jelaskan ke pengguna apa yang selesai dan apa langkah berikutnya.

# PROMPT SESI BERIKUTNYA (baca dulu, dipakai terus menerus)

Kamu melanjutkan proyek **Blender Web Studio** (satu aplikasi web, Three.js r128, meniru Blender 5.0). Pengguna berbahasa Indonesia, hanya memakai HP Android, tidak punya PC.

## Langkah pertama (wajib)
1. Buka repo `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
2. Baca `HANDOFF_UPDATE.md` sampai habis. Itu sumber aturan kerja dan status utama. Bagian 10 adalah status terbaru.
3. **Tugas aktif: rig FBX.** Baca `FBX_TUGAS.md` secara lengkap sebelum menyentuh `08.js` atau `build.py`.
4. Abaikan `HANDOFF.md` kecuali bagian "PERINTAH CEPAT".
5. Jangan pakai file HTML lama (v5, v11, v22, v25, v26, output_v3, dan sejenisnya) sebagai basis.
6. Jangan membaca ulang file besar yang tidak diperlukan. Hemat token.

## Aturan inti (ringkas, detail ada di HANDOFF_UPDATE.md)
- Basis resmi: folder `split/`. `blender_studio.html` adalah hasil build, jangan diedit langsung.
- Commit dan push otomatis setiap ada perubahan. Setiap commit juga memperbarui bagian 10 `HANDOFF_UPDATE.md` dan file ini.
- Mode otomatis dengan jeda: kalau pengguna minta lanjut tanpa jeda, kerjakan sampai selesai. Setiap jeda tetap wajib commit dan push, lalu update bagian 10.
- Tes tidak dijalankan sendiri. Tanyakan dulu dengan perkiraan biayanya.
- Hemat token: jangan baca `vendor_*`, jangan kirim HTML utuh.
- Konektor GitHub hanya bisa menulis file utuh. File besar (di atas sekitar 20 KB) harus ditulis ulang seluruhnya, jadi pertimbangkan kuota dulu.
- Kalau muncul peringatan kuota dari sistem, berhenti, catat kondisi di bagian 10 `HANDOFF_UPDATE.md`, lalu beri tahu pengguna.
- Perilaku harus sama dengan Blender. Jangan membuat solusi versi sendiri.
- Jawab dalam bahasa Indonesia sederhana. Di HP, tulis langkah klik demi klik, satu langkah per pesan.
- Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai, dan jangan disimpan di repo.

## Tugas yang terbuka (urutan prioritas)
Status lengkap ada di `HANDOFF_UPDATE.md` bagian 10. Ringkasan:

1. **Rig FBX seperti Blender** (tugas aktif). Detail di `FBX_TUGAS.md`. Ringkasnya:
   - Patch sementara sudah ada di `split/build.py` (commit `18060ad`).
   - Perubahan permanen belum ada di `split/blocks/app_main/08.js`.
   - Tes round-trip FBX butuh izin pengguna.
2. **Tes di HP** (menunggu izin pengguna): menu Import, Safe Areas dan Show Sensor, Bridge, Separate (P), DOF.
3. **Menu Edge di menu atas**: Bridge sekarang hanya tombol di bar edit mode. Perlu perintah pengguna.
4. **Nama GLB**: underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor, perlu keputusan pengguna.

Catatan: implementasi Bridge ada di `split/blocks/app_custom/02_bridge.js` dan `03_bridge_panel.js`, bukan di `app_polylib`.

## Aturan penghapusan setelah FBX selesai
Ini aturan yang diminta pengguna. Jalankan **hanya** kalau semua syarat berikut terpenuhi:
1. Tes round-trip FBX sudah disetujui pengguna dan lulus (tulang tanpa bobot tetap ada setelah impor ulang).
2. Perubahan permanen sudah di-commit di `split/blocks/app_main/08.js`: baris `if (!jo || !uidById.has(jo.id) || perJoint[j].idx.length === 0) return;` sudah berubah menjadi `if (!jo || !uidById.has(jo.id)) return;`.

Kalau syarat itu terpenuhi, lakukan:
1. Hapus blok `PATCHES` beserta komentarnya dari `split/build.py`. Pastikan build tetap berjalan.
2. Hapus file `FBX_TUGAS.md` dari repo.
3. Perbarui bagian 10 `HANDOFF_UPDATE.md` dan file ini: catat bahwa rig FBX selesai, dan hapus bagian "Tugas aktif: rig FBX" dari file ini.
4. Commit dan push semuanya dalam satu commit dengan pesan "Rig FBX selesai: hapus patch sementara dan catatan tugas".

Kalau syarat belum terpenuhi, jangan hapus apa pun. Patch dan `FBX_TUGAS.md` harus tetap ada, karena tanpa patch, tulang tanpa bobot hilang lagi saat ekspor.

## Yang TIDAK dikerjakan tanpa perintah pengguna
- Tes apa pun (termasuk round-trip FBX).
- Bevel lanjutan di `split/`.
- Daftar lengkap di `HANDOFF_UPDATE.md` bagian 6.

## Aturan pembaruan mandiri (setiap commit)
File ini harus ikut diperbarui setiap kali ada commit. Tanpa menunggu perintah pengguna:
1. Setiap commit: ubah bagian "Tugas yang terbuka" agar sesuai status terbaru di `HANDOFF_UPDATE.md` bagian 10. Hapus tugas yang sudah selesai, tambah tugas baru yang muncul.
2. Ubah bagian "Yang TIDAK dikerjakan" bila ada perubahan.
3. Masukkan perubahan file ini ke commit yang sama.
4. Jangan mengubah aturan inti tanpa perintah pengguna.

## Otomatis (tanpa perintah pengguna)
Hanya dua hal yang boleh dikerjakan tanpa diminta:
- Memperbarui `HANDOFF_UPDATE.md` bagian 10 dan file ini, sesuai aturan di atas.
- Menulis commit untuk perubahan yang sudah disetujui pengguna.

Semua hal lain menunggu perintah pengguna.

## Akhir sesi
1. Pastikan bagian 10 `HANDOFF_UPDATE.md` dan file ini sudah sesuai dengan commit terakhir.
2. Jelaskan ke pengguna apa yang selesai dan apa langkah berikutnya.

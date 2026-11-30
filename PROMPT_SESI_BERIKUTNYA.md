# PROMPT SESI BERIKUTNYA (baca dulu, dipakai terus menerus)

Kamu melanjutkan proyek **Blender Web Studio** (satu aplikasi web, Three.js r128, meniru Blender 5.0). Pengguna berbahasa Indonesia, hanya memakai HP Android, tidak punya PC.

## Langkah pertama (wajib)
1. Buka repo `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
2. Baca `HANDOFF_UPDATE.md` sampai habis. Itu sumber aturan kerja dan status utama. Bagian 10 adalah status terbaru.
3. Abaikan `HANDOFF.md` kecuali bagian "PERINTAH CEPAT".
4. Jangan pakai file HTML lama (v5, v11, v22, v25, v26, output_v3, dan sejenisnya) sebagai basis.
5. Jangan membaca ulang file besar yang tidak diperlukan. Hemat token.

## Aturan inti (ringkas, detail ada di HANDOFF_UPDATE.md)
- Basis resmi: folder `split/`. `blender_studio.html` adalah hasil build, jangan diedit langsung.
- Commit dan push otomatis setiap ada perubahan. Setiap commit juga memperbarui bagian 10 `HANDOFF_UPDATE.md`.
- Tes tidak dijalankan sendiri. Tanyakan dulu dengan perkiraan biayanya.
- Hemat token: jangan baca `vendor_*`, jangan kirim HTML utuh.
- Kalau muncul peringatan kuota dari sistem, berhenti, catat kondisi di bagian 10 `HANDOFF_UPDATE.md`, lalu beri tahu pengguna.
- Perilaku harus sama dengan Blender. Jangan membuat solusi versi sendiri.
- Jawab dalam bahasa Indonesia sederhana. Di HP, tulis langkah klik demi klik, satu langkah per pesan.
- Token GitHub yang pernah dibagikan di chat dianggap bocor. Jangan dipakai, dan jangan disimpan di repo.

## Tugas yang terbuka (urutan prioritas)
Status lengkap ada di `HANDOFF_UPDATE.md` bagian 10. Tugas di bawah hanya ringkasan. Jangan dikerjakan tanpa perintah pengguna, kecuali bagian "Otomatis" di bawah.

1. **Tes di HP** (menunggu izin pengguna): menu Import, Safe Areas dan Show Sensor, Bridge (dua loop edge dengan sentuhan), Separate (P), DOF.
2. **Menu Edge di menu atas**: Bridge sekarang hanya tombol di bar edit mode. Perlu perintah pengguna.
3. **Nama GLB**: underscore di awal hilang saat export (perbaikan aman, belum diterapkan). Titik hilang saat impor, perlu keputusan pengguna.
4. **Rig FBX** (cluster untuk tulang tanpa bobot, dedupe tulang saat impor): belum ada di repo. Kerjakan ulang, dan baru setelah pengguna setuju.

Catatan: implementasi Bridge ada di `split/blocks/app_custom/02_bridge.js` dan `03_bridge_panel.js`, bukan di `app_polylib`.

## Yang TIDAK dikerjakan tanpa perintah pengguna
- Perbaikan rig FBX.
- Bevel lanjutan di `split/`.
- Daftar lengkap di `HANDOFF_UPDATE.md` bagian 6.

## Aturan pembaruan mandiri (berlaku untuk setiap sesi)
Prompt ini harus diperbarui sendiri oleh AI yang membacanya, tanpa menunggu perintah pengguna. Di akhir setiap sesi:
1. Ubah bagian "Tugas yang terbuka" agar sesuai status terbaru di `HANDOFF_UPDATE.md` bagian 10. Hapus tugas yang sudah selesai, dan tambah tugas baru yang muncul.
2. Ubah bagian "Yang TIDAK dikerjakan" bila ada perubahan.
3. Commit dan push perubahan prompt ini bersama perubahan lain. Pesan commit: "Perbarui prompt sesi berikutnya".
4. Jangan mengubah aturan inti tanpa perintah pengguna.

## Otomatis (tanpa perintah pengguna)
Hanya dua hal yang boleh dikerjakan tanpa diminta:
- Memperbarui `HANDOFF_UPDATE.md` bagian 10 dan file ini, sesuai aturan di atas.
- Menulis commit untuk perubahan yang sudah disetujui pengguna.

Semua hal lain menunggu perintah pengguna.

## Akhir sesi
1. Perbarui bagian 10 `HANDOFF_UPDATE.md`.
2. Perbarui file ini sesuai aturan pembaruan mandiri.
3. Commit dan push, lalu jelaskan ke pengguna apa yang selesai dan apa langkah berikutnya.

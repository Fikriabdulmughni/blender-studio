# PROMPT SESI BERIKUTNYA (baca dulu, dipakai terus menerus)

Kamu melanjutkan proyek **Blender Web Studio** (satu aplikasi web, Three.js r128, meniru Blender 5.0). Pengguna berbahasa Indonesia, hanya memakai HP Android, tidak punya PC.

## Langkah pertama (wajib)
1. Buka repo `Fikriabdulmughni/blender-studio`, branch `blend-multiversion-reader`.
2. Baca `HANDOFF_UPDATE.md` sampai habis. Itu sumber aturan kerja dan status utama.
3. Abaikan `HANDOFF.md` kecuali bagian "PERINTAH CEPAT".
4. Jangan pakai file HTML lama (v5, v11, v22, v25, v26, output_v3, dan sejenisnya) sebagai basis.

## Aturan inti (ringkas, detail ada di HANDOFF_UPDATE.md)
- Basis resmi: folder `split/`. `blender_studio.html` adalah hasil build, jangan diedit langsung.
- Commit dan push otomatis setiap ada perubahan.
- Tes tidak dijalankan sendiri. Tanyakan dulu dengan perkiraan biayanya.
- Hemat token: jangan baca `vendor_*`, jangan kirim HTML utuh.
- Kalau muncul peringatan kuota dari sistem, berhenti, catat kondisi di bagian 10 `HANDOFF_UPDATE.md`, lalu beri tahu pengguna.
- Perilaku harus sama dengan Blender. Jangan membuat solusi versi sendiri.
- Jawab dalam bahasa Indonesia sederhana. Di HP, tulis langkah klik demi klik, satu langkah per pesan.

## Tugas yang sedang berjalan: Bridge Edge Loops
Status: fungsi sudah diuji di Node, belum masuk repo.
1. Tambahkan `bridgeLoops(mesh, A, B, closed)` dan `findSelectedLoops(mesh, selVerts)` ke `split/blocks/app_polylib/01.js` (di dalam IIFE PolyLib, lalu ekspor di `window.PolyLib`).
2. Tambahkan operasi `bridge` di `app_main` dan menu Edge > Bridge Edge Loops.
3. Kalau jumlah titik dua loop berbeda, tampilkan: "Bridge: dua loop harus punya jumlah titik sama".
4. Build (`cd split && python3 build.py ../blender_studio.html`), lalu commit dan push otomatis.
5. Jangan jalankan tes sebelum pengguna setuju.

Ringkasan logika bridge: pilih pergeseran dan arah B dengan jarak total terkecil. Buat quad `[A[i], A[i+1], B'[i+1], B'[i]]`. Balik urutan kalau normal tidak menghadap dari A ke B. Hasil uji Node: kubus tanpa sisi jadi kubus tertutup (8 vertex, 6 face, tanpa tepi terbuka, normal keluar).

## Yang TIDAK dikerjakan tanpa perintah pengguna
- Perbaikan rig FBX (belum ada di repo, pengguna menundanya).
- Bevel lanjutan di `split/` (belum dimulai).
- Daftar lengkap di `HANDOFF_UPDATE.md` bagian 6.

## Akhir sesi
Perbarui bagian 10 `HANDOFF_UPDATE.md`, commit dan push otomatis, lalu jelaskan ke pengguna apa yang selesai dan apa langkah berikutnya.

# Warna kuning berkedip (z-fighting) saat face terpilih pada model impor

- **Tanggal:** 2026-12-05
- **Status:** sedang diperbaiki (Issue #32)

## Gejala
Setelah model glTF diimpor (contoh: `Kelas.gltf`) dan satu face dipilih di mode Edit Face, area oranye/kuning tampak berkedip-kedip seperti glitch, bukan warna rata.

## Penyebab (hipotesis, belum direproduksi penuh)
Overlay face terpilih dibuat sebagai mesh terpisah yang bidangnya sama dengan permukaan model. Materialnya `MeshBasicMaterial` transparan tanpa `polygonOffset`, sehingga depth buffer tidak memberi urutan yang pasti antara overlay dan permukaan asli. Pada mesh dengan banyak triangle dan presisi float yang berbeda, kedua bidang bersaing di piksel yang sama.

Lokasi kode:
- `split/blocks/app_main/03.js`, `polyUpdateVisuals` (overlay untuk model poly).
- `split/blocks/app_main/06.js`, `updateEditSelectionVisuals` (jalur non-poly).

## Bukti
- Overlay pada kubus default statis tidak menunjukkan noise, jadi gejala hanya muncul pada model impor dengan triangle lebih banyak.
- Reproduksi penuh pada `Kelas.gltf` belum dilakukan. Perbaikan akan diverifikasi dengan membandingkan piksel area overlay sebelum dan sesudah perubahan.

## Perbaikan
Material overlay face di kedua jalur (`03.js` dan `06.js`) diberi `polygonOffset: true`, `polygonOffsetFactor: -1`, `polygonOffsetUnits: -4`. Ini mendorong overlay sedikit ke depan tanpa menggeser geometri.

## Verifikasi
- Di Chrome headless dengan `Kelas.gltf`, material overlay face memiliki `polygonOffset` aktif.
- Seleksi muka, shift, ctrl+shift, dan konversi mode berjalan tanpa error halaman. Kedipan visual belum dibandingkan piksel dengan dan tanpa perbaikan.

## Langkah berikutnya
Verifikasi di HP dengan `Kelas.gltf`: pilih satu face di Edit Face, pastikan warna rata tanpa kedip.

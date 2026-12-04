# Impor glTF: roughness dan metallic dari file tidak terbawa

- **Tanggal:** 2026-12-04
- **Status:** sudah diperbaiki (commit 9bf4465)

## Gejala
Setelah `Kelas.gltf` diimpor lalu diekspor ke GLB, semua material mendapat metallic 0.1 dan roughness 0.45. File asli punya metallic 0 dan roughness 0.

## Penyebab
`split/blocks/app_main/08.js`, fungsi `importLoadedGroupWithTransforms`: dari material loader hanya warna dasar (`mat.color`) yang dibaca. Material objek dibuat dengan default aplikasi (`createMeshObject`, metalness 0.1, roughness 0.45), jadi nilai `metalness` dan `roughness` dari file diabaikan.

## Bukti
- `Kelas.gltf`: semua 9 material punya `metallicFactor 0.0` dan `roughnessFactor 0.0`.
- GLB ekspor sebelum perbaikan: semua material `(0.1, 0.45)`.
- Setelah perbaikan: `(0, 0)` untuk semua material dari file. Entri `(0.1, 0.45)` yang tersisa milik objek Cube bawaan aplikasi.

## Sudah dicoba
- Cek apakah ekspor GLB (`vendor_gltfexporter`) yang mengubah nilai: tidak. Nilai sudah hilang saat impor.

## Langkah berikutnya
Tidak ada. Perbaikan ada di `patches.json` (3 entri, bagian Issue #28).

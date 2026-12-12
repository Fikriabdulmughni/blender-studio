# Temuan (findings)

Catatan penyebab error yang sudah ditemukan. Ditulis **segera** setelah penyebab ketemu, sebelum perbaikan dikirim.

Tujuannya: kalau sesi AI habis token, AI berikutnya tidak mengulang penyelidikan yang sama.

## Aturan
- Satu file per temuan. Nama: `YYYY-MM-DD-topik.md`, misalnya `2026-12-03-bridge-tombol.md`.
- File ini daftar isi. Setiap temuan baru ditambahkan di bagian **Daftar** di bawah.
- Jangan membaca semua file temuan. Baca daftar ini, lalu buka hanya yang cocok dengan area kode yang sedang diselidiki.
- Status diperbarui di file temuannya sendiri, bukan di sini. Di sini cukup judul dan status.

## Template

```
# <judul singkat>

- **Tanggal:** YYYY-MM-DD
- **Status:** belum diperbaiki | sedang diperbaiki | sudah diperbaiki (commit <sha>)

## Gejala
Apa yang terlihat saat error.

## Penyebab
File dan baris yang bermasalah, dan kenapa.

## Bukti
Cara memastikan penyebab itu: tes yang gagal, output log, atau langkah reproduksi.

## Sudah dicoba
Hal yang sudah dicoba dan tidak berhasil. Jangan diulang.

## Langkah berikutnya
Satu langkah konkret.
```

## Daftar

| Tanggal | Topik | Status | File |
|---|---|---|---|
| 2026-12-03 | Panel Adjust Last Operation Bridge terlipat, field tidak tampil (Issue #12) | sedang diperbaiki | [2026-12-03-panel-bridge-terlipat.md](2026-12-03-panel-bridge-terlipat.md) |
| 2026-12-03 | Ketuk area kosong tidak menutup panel dan gizmo Object Mode tetap ada (Issue #14) | sudah diperbaiki (dicek pengguna) | [2026-12-03-ketuk-kosong-panel-gizmo.md](2026-12-03-ketuk-kosong-panel-gizmo.md) |
| 2026-12-03 | Toolbar kiri viewport 3D tidak bisa di-scroll dan kecil di HP (Issue #21) | sedang diperbaiki | [2026-12-03-toolbar-viewport-hp.md](2026-12-03-toolbar-viewport-hp.md) |
| 2026-12-03 | Push hasil build ditolak karena branch robot/* bergerak saat build berjalan (Issue #21) | belum diperbaiki | [2026-12-03-build-push-ditolak.md](2026-12-03-build-push-ditolak.md) |
| 2026-12-03 | Popup viewport dan menu Pivot terpotong di bawah saat layar horizontal (Issue #21) | sedang diperbaiki | [2026-12-03-popup-landscape.md](2026-12-03-popup-landscape.md) |
| 2026-12-03 | Panel operasi hilang saat ketuk area kosong dan tidak bisa dibuka lagi (Issue #21) | sedang diperbaiki | [2026-12-03-panel-operasi-hilang.md](2026-12-03-panel-operasi-hilang.md) |
| 2026-12-03 | Panel operasi terbuka lagi setelah dilipat pengguna (Issue #21) | sedang diperbaiki | [2026-12-03-panel-lipat-dipaksa-buka.md](2026-12-03-panel-lipat-dipaksa-buka.md) |
| 2026-12-03 | Gambar dari UV Editor tidak tampil di model (Issue #25) | belum diperbaiki | [2026-12-03-uv-gambar-tidak-di-model.md](2026-12-03-uv-gambar-tidak-di-model.md) |
| 2026-12-04 | Impor glTF: roughness dan metallic dari file tidak terbawa (Issue #28) | sudah diperbaiki (commit 9bf4465) | [2026-12-04-gltf-roughness-impor.md](2026-12-04-gltf-roughness-impor.md) |
| 2026-12-04 | Impor glTF: triangulasi ulang mengubah jumlah triangle (Issue #28) | sudah diperbaiki (commit 94bc84a) | [2026-12-04-gltf-triangulasi-ulang.md](2026-12-04-gltf-triangulasi-ulang.md) |
| 2026-12-04 | Gradasi gelap di sisi kubus pada mode Solid (Issue #32) | sudah diperbaiki (commit 1bd904e) | [2026-12-04-solid-gradasi-sisi-kubus.md](2026-12-04-solid-gradasi-sisi-kubus.md) |
| 2026-12-05 | Warna kuning berkedip (z-fighting) saat muka terpilih pada model impor (Issue #32) | sedang diperbaiki | [2026-12-05-face-overlay-z-fighting.md](2026-12-05-face-overlay-z-fighting.md) |
| 2026-12-05 | Impor glTF: dinding persegi terpotong jadi segitiga, face tidak seperti aslinya (Issue #34) | sedang diperbaiki | [2026-12-05-impor-gltf-face-terpotong.md](2026-12-05-impor-gltf-face-terpotong.md) |
| 2026-12-05 | UV hair_blonde tanpa seam berbeda dengan Blender 3.4.1 (acuan hair) | belum diperbaiki | [2026-12-05-uv-hair-tanpa-seam-beda-blender.md](2026-12-05-uv-hair-tanpa-seam-beda-blender.md) |
| 2026-12-05 | Tekstur di viewport 3D tidak ikut bergerak saat UV digeser (Issue #37) | sedang diperbaiki | [2026-12-05-uv-live-tekstur-3d.md](2026-12-05-uv-live-tekstur-3d.md) |
| 2026-12-05 | Unwrap Core di app tidak sama dengan Node/Blender: triangulasi impor digabung (Issue #34) | sedang diperbaiki (pilihan B, regresi Issue #34 diterima) | [2026-12-05-unwrap-core-triangulasi-impor.md](2026-12-05-unwrap-core-triangulasi-impor.md) |
| 2026-12-05 | Tombol P (Separate) tidak terlihat di bar keyboard (Issue #48) | sudah diperbaiki (commit 1269b4b, menunggu cek HP) | [2026-12-05-p-separate-tidak-terlihat.md](2026-12-05-p-separate-tidak-terlihat.md) |
| 2026-12-05 | Ctrl+J membuat mesh hitam legam pada objek mirror (Issue #48) | sedang diperbaiki (menunggu cek HP) | [2026-12-05-ctrl-j-mesh-hitam.md](2026-12-05-ctrl-j-mesh-hitam.md) |
| 2026-12-05 | Ctrl+J menghilangkan material per face dan slot, warna dasar hitam (Issue #48) | sedang diperbaiki (commit 51636d0, menunggu cek HP) | [2026-12-05-ctrl-j-material-hilang.md](2026-12-05-ctrl-j-material-hilang.md) |
| 2026-12-05 | Seleksi ganda viewport tidak jalan di HP, tidak ada tombol Shift fisik (Issue #48) | sedang diperbaiki (commit 7fb3695, menunggu cek HP) | [2026-12-05-shift-viewport-hp.md](2026-12-05-shift-viewport-hp.md) |

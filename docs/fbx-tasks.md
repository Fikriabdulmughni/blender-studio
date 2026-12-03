# TUGAS: Rig FBX seperti Blender (baca sebelum menyentuh 08.js atau build.py)

Diperbarui 01 Des 2026. Keputusan pengguna: **ekspor FBX harus menulis setiap tulang sebagai Cluster, termasuk tulang tanpa bobot, dan impor FBX tidak boleh menduplikasi tulang, seperti Blender.**

## Status (hasil tes)
Tes memakai `rok_smk_v16.glb` (48 tulang unik, 2 skin, 3 mesh ber-skin): impor GLB, ekspor FBX, impor ulang FBX.

| Pemeriksaan | Sebelum | Sesudah |
|---|---|---|
| Tulang di file FBX (LimbNode) | 48 | 48 |
| Cluster di file FBX | 45 (tulang tanpa bobot dilewati) | 144 (99 kosong, tulang tanpa bobot tetap ada) |
| Objek armature setelah impor FBX | 144 | 48 |
| Total objek setelah impor FBX | 160 | 64 |
| Nama tulang GLB ditemukan kembali | 48 dari 48 | 48 dari 48 |
| Mesh ber-skin dan jumlah tulang tersambung | (tidak diukur) | 3 mesh, masing-masing 48 tulang |
| Error halaman | tidak ada | tidak ada |

Catatan: angka "sebelum" untuk Cluster (45) dihitung dari jumlah Cluster berisi bobot, bukan dari build lama langsung.

## Tes ulang 01 Des 2026 (file pengguna `rok_smk_v16.glb`)
- Ekspor FBX: 849.536 byte. Tanpa error halaman.
- Hasil impor ulang: 64 objek, 48 armature, 3 mesh ber-skin, tiap skin tersambung 48 tulang. Target terpenuhi.
- Mesh asli (termasuk 3 mesh ber-skin, Object_7) sama vertex dan ukuran bounding box-nya.
- Selisih vertex +20 berasal dari Cube bawaan yang ikut ter-export dan terimpor sebagai "Cube.001" (halaman baru juga punya Cube bawaan). Tes memang mengabaikan Cube.
- Selisih bounding box tersisa pada 48 objek armature (bentuk tampilan tulang). Sumber: sumber GLB memakai panjang tulang tetap 0.12, sedangkan hasil FBX memakai panjang dari jarak antar tulang. Ini hanya tampilan. Transform 48 tulang (posisi, skala, rotasi lokal dan dunia) sudah dibandingkan dan sama. Selisih quaternion sebelumnya hanya tanda yang terbalik. Belum diperbaiki.

## Perubahan (permanen di `split/blocks/app_main/08.js` sejak 01 Des 2026)
1. **Tulang tanpa bobot ikut ditulis** (commit `18060ad`). Di `exportFBX` (`08.js`), syarat `|| perJoint[j].idx.length === 0` dihapus, sehingga Cluster kosong tetap dibuat.
2. **Dedupe tulang saat impor** (commit `c9c317c`). Di `importLoadedGroupWithTransforms` (`08.js`): tulang dengan nama sama hanya dibuat sekali. Salinan dipetakan ke objek pertama lewat `boneByName`, sehingga `jointObjs` tiap skin tetap menunjuk tulang yang benar.

Output build sama persis (byte per byte) dengan build dari patch sebelumnya. Patch di `build.py` sudah dihapus.

## Bug dari tes pengguna (01 Des 2026)
- Material hilang: diperbaiki dan diuji 01 Des. 4 material terekspor, warna terbaca lagi saat impor.
- Tulang tidak muncul di outliner: diperbaiki dan diuji 01 Des. Induk tulang sebelumnya menunjuk ke dirinya sendiri karena salinan dari FBXLoader. Sekarang salinan dilewati (`08.js`).
- Undo merusak objek bertulang: dikonfirmasi pengguna 01 Des, sudah tidak rusak setelah undo di build terbaru.
- Teks Skin di viewport: diperbaiki (`updateSkinHud()`).

- Empty tampil sebagai Plain Axes (`05.js`, commit `5b06824`, belum diuji di browser).
- Tekstur GLB/FBX belum dibawa saat impor (hanya warna dasar).

## Yang belum
- **Tes sentuhan di HP:** impor FBX di HP dan cek jumlah objek (harus sekitar 64 untuk file uji).
- **Bentuk tulang di Blender.** Belum dibandingkan dengan Blender sungguhan.

## Cara tes ulang
1. Di Chromium headless (container): impor GLB, ekspor FBX (`export-fbx`, klik `#exp-save`), impor ulang FBX. Hitung objek, armature, dan skin.
2. Skrip yang dipakai: `fbx_roundtrip.py` dan `fbx_objects.py` di `/home/claude` (belum di repo).
3. Hasil yang diharapkan: 48 armature, 64 objek total, 48 tulang tersambung di tiap mesh ber-skin, tidak ada error.

## Status patch
Patch sudah dipindah ke `08.js` dan dihapus dari `build.py` (01 Des 2026). Tidak ada patch sementara lagi.

## Jangan dilakukan
- Jangan menebak format `Indexes` kosong atau struktur tulang Blender tanpa tes.
- Jangan membuat override di `app_custom` untuk fungsi di `app_main`. Itu tidak berlaku, karena `app_custom` berjalan di scope global.
- Jangan menulis ulang `08.js` sebagian.

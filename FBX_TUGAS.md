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

## Perubahan (saat ini sebagai patch sementara di `split/build.py`)
1. **Tulang tanpa bobot ikut ditulis** (commit `18060ad`). Di `exportFBX` (`08.js`), syarat `|| perJoint[j].idx.length === 0` dihapus, sehingga Cluster kosong tetap dibuat.
2. **Dedupe tulang saat impor** (commit `c9c317c`). Di `importLoadedGroupWithTransforms` (`08.js`): tulang dengan nama sama hanya dibuat sekali. Salinan dipetakan ke objek pertama lewat `boneByName`, sehingga `jointObjs` tiap skin tetap menunjuk tulang yang benar.

Patch ini cocok tepat sekali (aturan di `build.py`). Kalau `08.js` berubah dan teksnya tidak cocok lagi, build berhenti, dan tidak ada HTML yang dikomit.

## Yang belum
- **Perubahan permanen di `08.js`.** Belum dilakukan karena file itu besar dan harus ditulis ulang utuh. Setelah itu, patch di `build.py` dihapus.
- **Tes sentuhan di HP:** impor FBX di HP dan cek jumlah objek (harus sekitar 64 untuk file uji).
- **Bentuk tulang di Blender.** Belum dibandingkan dengan Blender sungguhan.

## Cara tes ulang
1. Di Chromium headless (container): impor GLB, ekspor FBX (`export-fbx`, klik `#exp-save`), impor ulang FBX. Hitung objek, armature, dan skin.
2. Skrip yang dipakai: `fbx_roundtrip.py` dan `fbx_objects.py` di `/home/claude` (belum di repo).
3. Hasil yang diharapkan: 48 armature, 64 objek total, 48 tulang tersambung di tiap mesh ber-skin, tidak ada error.

## Aturan penghapusan patch
Hapus patch di `split/build.py` hanya kalau: (1) perubahan yang sama sudah permanen di `08.js`, dan (2) tes ulang di atas lulus lagi. Kalau belum, jangan dihapus.

## Jangan dilakukan
- Jangan menebak format `Indexes` kosong atau struktur tulang Blender tanpa tes.
- Jangan membuat override di `app_custom` untuk fungsi di `app_main`. Itu tidak berlaku, karena `app_custom` berjalan di scope global.
- Jangan menulis ulang `08.js` sebagian.

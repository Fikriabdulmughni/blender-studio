# REFERENSI: catatan file uji dan versi yang sudah dicek

Dokumen ini mencatat file uji, versi yang sudah dicek, dan hasilnya, supaya tidak ada informasi yang tertinggal.

## 1. File uji
Salinan file disimpan di repo: `REFERENSI/Hasilunwarp1.glb` dan `REFERENSI/rok_smk_v16.glb`. Md5 di bawah dicek ulang dengan `md5sum REFERENSI/*.glb`.
| Berkas | md5 | Catatan |
|---|---|---|
| `rok_smk_v16.glb` (input) | `20001d66729d3ed47ce499ff5eb21a2b` | Dua salinan di upload, isinya identik. Dicek ulang 02 Des 2026: sama dengan `REFERENSI/rok_smk_v16.glb`. |
| `Hasilunwarp1.glb` (referensi UV) | `80efd698f36ca18acc33e751f8a5fc50` | `asset.generator` = "Blender Web Studio". Dibuat oleh aplikasi kita sendiri, versi tidak diketahui. BUKAN Blender. |
| `seams.json` (seam dari referensi) | `943c1fb21889eb33ebd8bd6e5cc0fe41` | 214 tepi 3D yang UV-nya terputus di `Object_7`. Dibuat dari referensi. |

Objek uji: `Object_7` (671 vertex dan 880 segitiga di referensi, 35 chart).

## 2. Versi yang sudah dicek (Object_7, seam dari referensi)
Semua build di bawah menghasilkan UV yang sama persis per chart. Hasilnya: 18 dari 35 chart cocok dengan referensi setelah transformasi kemiripan per chart (residu median 0,0009). 17 chart lain belum cocok.

| Commit | Keterangan | Hasil |
|---|---|---|
| `d980889` | Unwrap LSCM pertama (sumber dari `uvUnwrapApi`) | 18/35 chart cocok |
| `2d7a4f0` | Pembanding dengan referensi | sama dengan d980889 |
| `b84c58b` | Lisensi dan tes LSCM | sama dengan d980889 |
| `18ecc0f` | Perbaikan SHIFT3 | sama dengan d980889 |
| `ae18ac9` | Fill holes (versi terbaru saat diuji) | sama dengan d980889 |
| `1d2ec5c` | Commit build otomatis, HTML dari sumber `d980889` | identik dengan d980889 (vertex, muka, UV) |

Tidak ada commit unwrap lebih lama di riwayat branch maupun `origin/main`. HTML lama `v12` dan `v27` dari upload tidak punya kode unwrap.

## 3. Yang belum diketahui
- Versi aplikasi yang membuat `Hasilunwarp1.glb` belum ditemukan di repo ini. Kemungkinan ada di commit lokal di perangkat pengguna yang belum di-push (contoh catatan lama: `99a5fb9`, tidak ada di repo ini).

## 4. Cara mencatat output baru (mulai build setelah commit ini)
- Metadata GLB sekarang memuat hash commit sumber: `asset.generator` = "Blender Web Studio <7 karakter hash>".
- Dengan itu, setiap file hasil bisa dilacak ke commit yang membuatnya. Contoh: `generator: "Blender Web Studio f31a76a"`.
- Tag git (`uv-ok-...`) hanya dibuat setelah versi dikonfirmasi benar. Sampai sekarang belum ada versi yang terkonfirmasi benar untuk UV.

## 5. Keputusan (02 Des 2026): hash pembuat referensi dianggap hilang
- Hash commit yang membuat `Hasilunwarp1.glb` dianggap hilang dan tidak akan dicari lagi.
- `Hasilunwarp1.glb` diperlakukan sebagai snapshot perilaku lama aplikasi, bukan kebenaran.
- Acuan kebenaran UV sekarang adalah Blender 3.4.1 (`ef9ca44`). Untuk itu perlu output Blender 3.4.1 yang bisa dibandingkan. Belum ada, dan belum dicoba.

## 6. Tes 02 Des 2026: unwrap aplikasi vs acuan Blender 3.4.1 (rok_smk_v16, Object_7)
- Build: lokal dari `split/` (commit `c73eb22` untuk isi ISU, sumber `split/` tidak berubah). Seam: `seams_hasilunwarp1.json` (214 seam, sama dengan acuan).
- Hasil: muka acuan 874, cocok ke muka aplikasi 802 (toleransi 1e-4).
- Penyebab "47 muka hilang": impor menggabungkan dua segitiga sebidang jadi satu quad (`PolyLib.fromTriangleSoup`, `app_polylib/01.js`). Jadi 880 segitiga menjadi 786 segitiga + 47 quad. Bukan muka yang hilang.
- Akibatnya: unwrap membagi quad dengan fan dari sudut pertama. Dari 47 quad, 25 memakai diagonal yang berbeda dari segitiga asli di GLB (Blender memakai segitiga asli). Topologi berbeda, jadi chart dan flip ikut berbeda.
- Chart acuan: 21. Yang cocok (RMS < 0,005): 11. Chart besar (138, 134, 114, 83 muka) belum cocok karena muka hilang.
- Muka terbalik (UV negatif): acuan 4, aplikasi 110.
- Skrip: `scratchpad/uv1/dump_rok.js` (dump UV) dan `cmp_rok.py` (pembanding). Skrip ini belum ada di repo.

### Tes ulang setelah impor mempertahankan segitiga (commit `a730d7a`, 02 Des 2026)
- Polygon aplikasi: 880 segitiga, tanpa quad. Muka acuan 874 cocok 874 (100%, toleransi 1e-4).
- Chart acuan 21: yang cocok (RMS < 0,005) naik dari 11 ke 15. Chart besar: 138 muka RMS 0,128; 134 muka 0,021; 83 muka 0,103 dan 0,112; 43 muka 0,269. Sisanya 0 atau kecil.
- Muka terbalik: acuan 4, aplikasi 118 (sebelumnya 110). Penyebab tersisa ada di solver (pemilihan pin, atau urutan LSCM), bukan di topologi.

## 7. Penyelidikan solver LSCM (02 Des 2026): salinan vertex per chart
- Blender membuat salinan vertex per chart (`PVERT_SPLIT`): satu titik 3D bisa punya lebih dari satu UV di chart yang sama. Ini terbukti di `rok_smk_v16` Object_7: chart 0, 2, 6, 7, 9, 10, 11, 15 punya titik dengan lebih dari satu UV (total 71). Chart 3, 8, 12, 16 tidak punya.
- Aplikasi menggabungkan vertex per titik 3D (per chart). Itu penyebab utama selisih chart.
- Uji dengan salinan per fan (sisi dalam chart yang UV-nya sama): pin ekstrema menghasilkan kecocokan persis (RMS 1e-6) untuk chart 2, 3, 6, 8, 11, 12, 16. Chart 0 (RMS 9e-4), 9 (2e-4), 10 (6e-4) sudah dekat. Chart 7 dan 15 masih 4e-3 sampai 8e-3.
- Pin acuan: untuk chart 0, 7, 10, 15 ada pasangan pin yang persis mereproduksi UV Blender (uji brute force). Pin itu berbeda dari ekstrema di satu ujung, jadi Blender memakai pin simetri.
- Port `p_chart_symmetry_pins` (dengan PVERT_SPLIT = titik punya lebih dari satu salinan) cocok di ujung pin2 untuk chart 0, tapi pin1 berbeda (acuan memilih indeks 3 di batas, port memilih indeks 6). Belum selesai.
- Port hole filling (`p_chart_fill_boundaries`, heap sudut terkecil) ditulis ulang di `fill_holes_py.py`. Belum dibandingkan ke JS.
- Skrip ada di `tests/uv_blender_compare/` (`copies_chart.py`, `fill_holes_py.py`, `sym_pins_py.py`, `pin_search_py.py`, `pin2_copies_py.py`, `cmp_rok.py`, `dump_rok.js`). Jalur file di dalamnya masih absolut ke folder scratch, perlu disesuaikan.
- Sumber Blender 3.4.1 (tag `v3.4.1`) sudah diambil ke `/home/claude/blender/blender` (sesi ini saja). Kunci: `uv_parametrizer.cc` (`p_chart_lscm_begin` baris 3044, `p_chart_symmetry_pins` 2883, `p_chart_extrema_verts` 2990, `p_chart_fill_boundary` 1241, `p_triangle_angles` dengan batas 179 derajat).

### Tes ulang setelah salinan per chart, hole filling ala Blender, pin simetri (commit `a757c28`, 02 Des 2026)
- Muka acuan 874, cocok 874 (100%).
- Chart acuan yang cocok (RMS < 0,005): 16 dari 21 (naik dari 15).
- Chart yang persis cocok (RMS 0,0): 114, 114, 41, 41, 12, 12 muka.
- Chart yang belum: 138 muka (RMS 0,429), 43 muka (0,256), 83 muka (0,068 dan 0,082), 134 muka (0,007), 40 muka (0,0009).
- Muka terbalik: acuan 4, aplikasi 3 (sebelumnya 118).
- Dugaan sisa selisih: pin pertama pada pin simetri (lihat bagian 7), kemungkinan di chart 138 dan 43.

### Penyelidikan pin simetri (02 Des 2026, setelah commit `a757c28`): belum selesai
- Uji varian: (a) aturan sama, tapi ikatan `len1 <= len2`: tidak mengubah hasil; (b) split = semua titik batas: tidak menghasilkan pin; (c) split = titik yang berada di tepi seam mana pun di mesh: tidak menghasilkan pin.
- Pasangan pin yang persis cocok (uji brute force, RMS < 1e-5, salinan per fan): chart 0 (12, 23), chart 7 (25, 54), chart 10 (11, 20), chart 15 (22, 54). Pin simetri port kita cocok di satu ujung (23 atau 25, dsb.), tapi ujung lainnya belum.
- Pada chart 7, pin acuan 54 punya satu salinan saja di chart ini (tidak split). Menurut kode Blender, pin pertama harus dari seri titik split. Jadi definisi PVERT_SPLIT di Blender kemungkinan berbeda dari jumlah salinan per chart. Penyebab pastinya belum ditemukan (perlu telusuri `p_split_charts` dan `p_vert_copy` di `uv_parametrizer.cc`).
- Dampak: chart 138 dan 43 muka belum cocok. Ini sisa dari 16/21 chart.

### Penyelidikan PVERT_SPLIT (02 Des 2026, lanjutan): belum ketemu aturan yang tepat
- Kode 3.4.1 (`p_split_vert`, baris 939): salinan dibuat untuk tiap kipas (fan) yang tidak memuat `v->edge`. Flag `PVERT_SPLIT` diset pada objek `v` bersama dan pada salinan. Jadi flag bisa berlaku di chart lain (global), tidak hanya di chart tempat salinan dibuat.
- Dicoba, tidak ada yang cocok dengan pasangan pin acuan (chart 0 (12,23), 7 (25,54), 10 (11,20), 15 (22,54)):
  - split = jumlah salinan per chart > 1 (sekarang): pin pertama chart 0 salah.
  - split = titik ada di tepi seam (hitungan >= 1 atau >= 2 tepi seam global): semua chart gagal.
  - split = jumlah salinan total di semua chart > 1: hampir semua titik split, semua chart gagal.
- Jumlah tepi seam di oracle: 197 dari 214 di `seams_hasilunwarp1.json` (sisanya tidak ada di oracle).
- Langkah berikutnya: baca `p_edge_connect_pair`, `p_split_charts`, dan urutan panggilan `p_split_vert` di 3.4.1 (baris 1000 ke atas). Alternatif: build Blender dengan printf di `p_chart_symmetry_pins` di CI (butuh workflow baru).

## 8. Tes 03 Des 2026: PVERT_SPLIT global (commit `51b4ab3`)
- Build: GitHub Actions dari sumber `51b4ab3` (md5 `6de03621f1f73247b6336d0c725be0dd`). Dump: `dump_rok.js` di Chromium headless, seam `seams_hasilunwarp1.json` (214 seam). Pembanding: `cmp_rok.py` dari klon remote.
- Hasil: muka acuan 874, cocok 874 (100%). Chart acuan yang cocok (RMS < 0,005): 16 dari 21. Ini sama dengan `a757c28`.
- RMS per chart identik dengan `a757c28`: 138 muka (0,42894), 134 muka (0,00723), 83 muka (0,06756 dan 0,08232), 43 muka (0,2564), 40 muka (0,00091). Chart 114, 41, dan 12 tetap persis (RMS 0,0).
- Muka terbalik: acuan 4, aplikasi 3. Sama dengan `a757c28`.
- Kesimpulan: aturan "PVERT_SPLIT global (split jika punya salinan >1 di chart mana pun)" TIDAK mengubah hasil. Hipotesis ini ditolak. Tercatat sebagai hasil nol, bukan kemajuan.
- Catatan: dump menghitung 880 muka di aplikasi, sedangkan pembanding hanya mencocokkan 874 muka acuan (sesuai, tidak ada muka acuan yang hilang).
- Langkah berikutnya: bandingkan `p_edge_has_pair` dan `p_connect_pairs` (baris 816 sampai 930 di 3.4.1) dengan `salinanSemua`, terutama cara pasangan tepi dicari dan urutan kipas dibangun. Atau instrumentasi Blender 3.4.1 (printf di `p_chart_symmetry_pins`) lewat workflow baru.

## 9. Tes 02 Des 2026 (sesi lanjutan): salinan vertex berdasarkan topologi sisi (commit `9a4c067`)
- Build: branch `blend-multiversion-reader` pada commit `84aee1e` (build otomatis, sudah memuat patch `9a4c067`). Dump: `dump_rok.js` di Chromium headless (swiftshader), GLB `rok_smk_v16.glb` (md5 `20001d66729d3ed47ce499ff5eb21a2b`), seam `REFERENSI/seams_hasilunwarp1.json` (214 seam). Pembanding: `cmp_rok.py` terhadap `REFERENSI/oracle/blender_uv_object7.json`.
- Perubahan kode: salinan vertex per chart dikelompokkan lewat sisi yang bukan seam dan berada dalam chart yang sama (`salinanSemua` di `split/blocks/app_custom/20_uv_unwrap.js`), tanpa membandingkan UV. Sebelumnya memakai kesamaan UV di kedua ujung sisi, yang bergantung pada UV yang ada sebelum unwrap.
- Hasil: muka acuan 874, cocok 874 (100%). Muka aplikasi 880, tidak ada error di halaman.
- Chart acuan yang cocok (RMS < 0,005): 17 dari 21 (naik dari 16). Chart 134 muka sekarang RMS 0,00209 (sebelumnya 0,00723).
- Chart yang belum: 138 muka (RMS 0,42894), 43 muka (0,2564), 83 muka (0,06756 dan 0,08232).
- Chart persis (RMS 0,0): 114, 114, 41, 41, 12, 12 muka. Chart 40 muka (0,00091) sudah di bawah ambang.
- Muka terbalik: acuan 4, aplikasi 3.
- Catatan: 6 muka aplikasi (880 vs 874) belum diselidiki; kemungkinan dari pengisi lubang atau duplikasi saat impor.
- Kesimpulan: pengelompokan topologi memperbaiki satu chart. Empat chart yang belum cocok (138, 43, dua chart 83) belum diperbaiki. Penyebab sisa belum ditemukan.
- Langkah berikutnya: bandingkan `p_connect_pairs` dan pemilihan `v->edge` (3.4.1 baris 930 ke atas) dengan urutan kipas di aplikasi. Pemilihan vertex asli menentukan indeks salinan yang dipakai pin simetri.

## 10. Port Blender 3.4.1 di Node (03 Des 2026): 19 dari 21 chart cocok
Bagian ini MENGGANTIKAN dugaan di bagian 6 sampai 9 yang tidak terbukti. Semua hasil di sini diuji di Node (tanpa browser).

### 10.1 Kode dan acuan
- Port inti: `tests/uv_blender_compare/uvcore/core.js` (commit `078bdc7`). Fungsi `unwrapTriangles(pos, faces, seamKeys)`. Hasil per sudut muka.
- Acuan: `REFERENSI/oracle/blender_uv_object7.json`, dimuat lewat `tests/acuan/compare_uv.py` (`load_oracle`, `charts`). Jangan menulis konversi sumbu sendiri.
- Klon Blender 3.4.1 WAJIB dilakukan di sesi baru (lihat `tests/uv_blender_compare/uvcore/archive/handoff.md`).

### 10.2 Hasil
- Muka: 874 cocok (100%). Chart acuan: 21. Chart yang cocok (RMS < 0,005): 19 dari 21.
- RMS: 138 muka 0,00063; 134 muka 0,00209; 114 dan 114 muka 0,0; 83 muka 0,01731 dan 0,01529 (belum cocok); 43 muka 0,00139; 41 dan 41 muka 0,0; 40 muka 0,00091; 12 dan 12 muka 0,0.
- Muka terbalik: acuan 4, aplikasi 5. Selisih ini noise: satu muka UV hampir nol luasnya (sekitar -3e-6), bukan orientasi salah. Flip sudah konsisten. Tidak perlu perbaikan.

### 10.3 Koreksi dari bagian 6 sampai 9
- **Enam muka tambahan (880 vs 874):** enam muka duplikat (set vertex sama). Acuan Blender membuangnya. Aplikasi di Node juga dibuang.
- **Seam:** `seams_hasilunwarp1.json` berisi 214 tepi, tetapi acuan memakai 197 tepi (tepi yang UV-nya terputus di kedua sisi). 17 tepi di file JSON itu bukan seam Blender. Memakai 197 tepi acuan menaikkan hasil dari 17 menjadi 19 chart cocok (dari 21).
- **Konversi sumbu yang salah:** sempat ada konversi buatan sendiri yang keliru, sehingga muncul selisih partisi palsu. Sekarang selalu pakai `load_oracle` dari `compare_uv.py`.
- **Partisi salinan chart 43 dan 83:** setelah konversi benar, partisi sudah sama dengan acuan. Chart 43 sekarang RMS 0,00139.

### 10.4 Yang tersisa
- Dua chart dengan 83 muka (RMS 0,01731 dan 0,01529). Partisi salinan sudah sama. Pin pertama dari `p_chart_symmetry_pins` yang berbeda.
- Pasangan pin acuan untuk chart 83 (brute force, RMS 3e-8): (-0,1677, 0,914, 0,019) dan (-0,1688, -0,0004, -0,127). Pin kedua kita sudah sama. Pin pertama kita: (-0,1523, -0,0004, 0,1116).
- Dugaan kuat: pinch pada loop batas. Dua salinan berada di posisi (-0,1523, -0,0004, 0,1116) (id 778 dan 789). Belum terbukti.

### 10.5 Yang sudah diuji dan TIDAK mengubah hasil (jangan diulang tanpa alasan baru)
- Memaksa flag `split` pada vertex 222 dan 226 (chart 83): hasil sama.
- Mengganti titik awal loop `outer` (k = 0..3): hasil sama. Pemilihan pin simetri tidak sensitif terhadap titik awal.
- Mematikan pemeriksaan "non-unfoldable" pada `hasPair`: hasil sama.
- Hipotesis `PVERT_SPLIT` global (bagian 8): ditolak, sudah dibahas di 10.3.

### 10.6 Yang sudah diverifikasi cocok dengan kode Blender 3.4.1
- `p_chart_symmetry_pins` (baris 2883): port sama baris per baris.
- Urutan DFS `p_connect_pairs` (baris 891 sampai 930) dan pemrosesan sisi e, e1, e2: sama.
- `p_split_vert` (baris 939 sampai 982), termasuk `v->edge = lastwe` untuk salinan: sama.
- `phash_insert` menyisipkan di depan daftar, sehingga kepala daftar adalah muka yang terakhir masuk: sama dengan asumsi port.

### 10.7 Keputusan yang masih terbuka
- Seam di aplikasi: mengikuti aturan Blender (197 tepi dari UV acuan), atau tetap memakai tanda manual pengguna. Ini keputusan pengguna.
- Integrasi ke app: setelah 21 dari 21 chart cocok di Node, `core.js` dimasukkan sebagai blok baru di `split/blocks/app_custom/`. Tes browser hanya setelah pengguna setuju.

## 11. Tes 03 Des 2026: UV Core di app (rok_smk_v16, Object_7)
- Commit: `eec3949` di `blend-multiversion-reader` (file `split/blocks/app_custom/22_uv_core.js`). Mode baru **Unwrap (Core)** di menu UV. Mode lama **Unwrap** tidak berubah dan tetap default.
- Tes Node penghubung: 874 muka, 0 sudut berbeda dari harness (`tests/uv_blender_compare/uvcore/harness.js`).
- Port Node (`core.js`) terhadap acuan Blender 3.4.1: 19 dari 21 chart cocok (RMS < 0,005). Dua chart 83 muka masih meleset (RMS 0,0158 dan 0,0153). Flip 5 vs 4 (muka 528, luas ~5e-6, noise).
- Tes di HP (oleh pengguna): mode Core dipakai pada model Rok, dinilai lebih enak. Belum diuji pada model lain.
- Rincian chart 83 dan langkah berikutnya: `tests/uv_blender_compare/uvcore/archive/handoff.md` bagian 4b dan 5.

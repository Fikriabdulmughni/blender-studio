# REFERENSI: catatan file uji dan versi yang sudah dicek

Dokumen ini mencatat file uji, versi yang sudah dicek, dan hasilnya, supaya tidak ada informasi yang tertinggal.

## 1. File uji
Salinan file disimpan di repo: `REFERENSI/Hasilunwarp1.glb` dan `REFERENSI/rok_smk_v16.glb`. Md5 di bawah dicek ulang dengan `md5sum REFERENSI/*.glb`.
| Berkas | md5 | Catatan |
|---|---|---|
| `rok_smk_v16.glb` (input) | `20001d66729d3ed47ce499ff5eb21a2b` | Dua salinan di upload, isinya identik. |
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

# HANDOFF: port unwrap UV Blender 3.4.1 (untuk AI berikutnya)

BACA DOKUMEN INI SAMPAI HABIS SEBELUM MENGUBAH KODE. Ini satu-satunya sumber yang sudah diperbarui untuk UV-1.
JANGAN jadikan `STATUS.md`, `REFERENSI.md`, `ISU.md`, atau `PROMPT_SESI_BERIKUTNYA.md` sebagai sumber status UV-1. Ketiganya belum diperbarui dengan hasil 03 Des 2026 dan bisa menyesatkan.

## 0. Keadaan kode (penting, baca dulu)
- `core.js` di repo = versi 19 dari 21 chart, SUDAH memuat `flip_faces` dan `fill_boundaries` (sesi 03 Des, lihat bagian 5 langkah 2-3).
  Angka tetap: 19 dari 21, flip 4 vs 5. Chart 138 naik kecil (RMS 0,00063 -> 0,0015). Masih di bawah 0,005.
- Versi terbaru ada di sandbox sesi lama (tidak ikut repo): sudah memuat `flip_faces` dan hook `__flipIds`. Sandbox tidak kekal, jadi versi itu harus dipasang ulang dari dua snippet di repo:
  - `flip_faces.js`: pasang di `lscmSolve`, sebelum loop pembentuk baris (lihat komentar di kepala file).
  - `fill_boundaries.js`: pasang di `unwrapTriangles`, dengan dua perubahan di loop per chart (lihat kepala file).
- Hasil uji untuk kedua snippet: tidak mengubah angka (19 dari 21, flip 4 lawan 5). Jadi kalau setelah pasang angkanya berubah, ada salah pasang. Kembalikan ke `core.js` dari repo dan ulangi.

## 1. Klon Blender 3.4.1 (wajib)
Sesi baru tidak punya klon lama:

    cd /home/claude && GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v3.4.1 https://github.com/blender/blender.git blender

Commit yang benar: `ef9ca44`. Baca kodenya dari klon itu. Nomor baris di dokumen ini hanya petunjuk, cek dengan `grep -n`.

## 2. Verifikasi pipeline (wajib, sebelum mengubah apa pun)
Dari root repo `blender-studio`:

    python3 tests/uv_blender_compare/uvcore/make_seams.py REFERENSI/oracle/blender_uv_object7.json /tmp/seams.json
    node tests/uv_blender_compare/uvcore/harness.js REFERENSI/rok_smk_v16.glb /tmp/seams.json /tmp/out.json
    python3 tests/uv_blender_compare/cmp_rok.py /tmp/out.json

Yang diharapkan dari `core.js` di repo:
- `seam ditulis: 197`
- `verts 443 muka 874 seam 197`
- `oracle muka 874 cocok app 874`
- `chart oracle 21 cocok ... 19`
- `flip oracle 4 app 5`

Kalau beda, berhenti dan laporkan ke pengguna sebelum mengubah apa pun.

## 3. Berkas di `tests/uv_blender_compare/uvcore/`
- `core.js`: port Blender di Node, `unwrapTriangles(pos, faces, seamKeys)`.
- `flip_faces.js`: snippet flip_faces (sudah terpasang di `core.js`).
- `fill_boundaries.js`: snippet pengisian lubang (sudah terpasang di `core.js`).
- `harness.js`, `make_seams.py`, `partdiff2.py`: alat pipeline.
- Pembanding: `tests/uv_blender_compare/cmp_rok.py`.

## 4. Status
- 19 dari 21 chart cocok. 874 dari 874 muka cocok.
- Belum cocok: dua chart 83 muka (RMS 0,0173 dan 0,0153).
- Muka terbalik: aplikasi 5, acuan 4. Noise (satu muka UV hampir nol). Orientasi konsisten.

### 4a. Yang sudah terbukti (chart 83)
- Acuan chart 83 hanya punya satu loop batas di tingkat salinan. Dugaan "dua loop" lama itu keliru (pengelompokan per posisi).
- Topologi loop batas sama dengan Blender.
- Titik awal loop tidak berpengaruh (sapuan k = 0 sampai 45).
- Pengisian lubang tidak tersentuh (nb = 1).
- `flip_faces` tidak terpicu di chart 83.
- Flag `split` memengaruhi pin pertama, tapi belum ketemu aturan yang benar:
  - Membalik satu copy: 806 ke RMS 0,00699 (chart 1), 320 ke 0,00677 (chart 2).
  - Membalik pasangan copy pinch: {797, 806} memberi chart 1 RMS 0,00724. {320, 655} memberi chart 2 RMS 0,00697.
  - Membalik keempatnya: tidak lebih baik.
- Pin acuan (brute force, RMS 3e-8): (-0,1677, 0,914, 0,019) dan (-0,1688, -0,0004, -0,127). Pin kedua kita sudah sama. Pin pertama kita: (-0,1523, -0,0004, 0,1116).

### 4b. Sudah diuji dan tidak mengubah pin chart 83 (jangan diulang)
- Memaksa flag split pada vertex 222 dan 226.
- Mengganti titik awal `outer`.
- Mematikan pemeriksaan non-unfoldable di `hasPair`.
- Hipotesis `PVERT_SPLIT` global (`51b4ab3`).
- Pengisian lubang pada chart 83.

## 5. Langkah berikutnya (urut)
1. Verifikasi pipeline (bagian 2). Harus 19 dari 21. [SELESAI 03 Des: 19 dari 21]
2. [SELESAI 03 Des, angka tidak berubah] Pasang `flip_faces.js` ke `lscmSolve` dan ulangi verifikasi. Angka tidak boleh berubah.
3. [SELESAI 03 Des, chart 138 RMS 0,0015, masih lolos] Pasang `fill_boundaries.js` ke `unwrapTriangles` dan ulangi verifikasi. Angka tidak boleh berubah kecuali chart 138 yang berubah kecil.
4. [BELUM SELESAI] Cari aturan `PVERT_SPLIT` yang benar. Temuan 03 Des: Blender 3.4.1 ada di `source/blender/geometry/intern/uv_parametrizer.cc` (BUKAN parametrizer.c). `p_split_vert` (baris ~939) dan `p_chart_symmetry_pins` (~2883) sudah dibandingkan dengan `splitVert` dan `symmetryPins` di port: alur flag dan perbandingan split cocok. Selisihnya belum ketemu. Dicek juga: `p_vert_copy` menyalin flag ke copy, lalu flag copy ditambah PVERT_SPLIT (port sama). Bandingkan urutan `p_split_vert` di Blender untuk vertex pinch sekitar (±0,2092, 0,0933, -0,0523) dan (-0,197, 0,0948, -0,0895) dengan wheel yang dihitung port.
5. Setelah 21 dari 21 chart cocok di Node: integrasikan `core.js` ke `split/blocks/app_custom/`.
6. Tes browser HANYA setelah persetujuan pengguna.

## 6. Aturan kerja
- Jangan pakai `git add -A`. `tests/acuan/__pycache__/*.pyc` selalu muncul. Jangan di-commit.
- Tes browser menunggu persetujuan pengguna.
- Tulis memori dalam bahasa Indonesia.
- Setelah hasil baru, perbarui dokumen ini. Perbarui juga `REFERENSI.md` dan `STATUS.md` (bagian UV) bila sudah sempat.
- Keputusan pengguna yang masih terbuka: seam di app mengikuti Blender (197 tepi dari `make_seams.py`) atau tanda manual pengguna.

# HANDOFF: port unwrap UV Blender 3.4.1 (untuk AI berikutnya)

Baca ini sebelum menyentuh kode UV. Ini sumber utama untuk UV-1. Diperbarui 03 Des 2026 (sore).

## 0. Wajib dulu: klon Blender 3.4.1
Sesi baru tidak punya klon lama. Di sandbox:

    cd /home/claude && GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v3.4.1 https://github.com/blender/blender.git blender

Commit yang benar: `ef9ca44`. Baca kodenya dari klon itu. Nomor baris hanya petunjuk, cek dengan `grep -n`:
- `source/blender/geometry/intern/uv_parametrizer.cc`: p_connect_pairs, p_split_vert, p_split_charts, p_chart_boundaries, p_chart_fill_boundary(ies), p_chart_symmetry_pins, p_chart_extrema_verts, p_chart_lscm_begin, p_chart_lscm_solve.
- `source/blender/editors/uvedit/uvedit_unwrap_ops.c`: pemanggil unwrap.

## 1. Verifikasi pipeline dulu (5 menit)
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

Catatan: `core.js` di repo belum memuat `flip_faces` dan `fill_boundaries`. Keduanya ada di sandbox sesi terakhir, sudah diuji tidak mengubah hasil, dan perlu dimasukkan ke repo (lihat bagian 4).

## 2. Berkas di `tests/uv_blender_compare/uvcore/`
- `core.js` (repo): port Blender di Node. Hook uji (`__dbg`, `__loopDbg`, `__forceSplit`, `__outerPick`, `__pinOverride`, `__noNonUnfold`, `__flipIds`) tidak aktif kecuali diisi.
- `fill_boundaries.js` (repo, belum terpasang): pengisian lubang half-edge. Cara pasang ada di kepala file. Dibutuhkan untuk chart yang punya lebih dari satu loop batas (chart 138). Tidak dibutuhkan untuk chart 83.
- `harness.js`, `make_seams.py`, `partdiff2.py`: lihat isi file.
- Pembanding: `tests/uv_blender_compare/cmp_rok.py`.

## 3. Status (Node)
- 19 dari 21 chart cocok (RMS < 0,005). 874 dari 874 muka cocok.
- Belum cocok: dua chart 83 muka (RMS 0,0173 dan 0,0153). Partisi salinan kedua chart sama dengan acuan.
- Muka terbalik: aplikasi 5, acuan 4. Noise (satu muka UV hampir nol, id 528). Orientasi konsisten.

### 3a. Yang sudah terbukti untuk chart 83
- Acuan chart 83 hanya punya satu loop batas di tingkat salinan. Dugaan "dua loop" sebelumnya keliru (pengelompokan per posisi).
- Topologi loop batas sama dengan Blender: jumlah sisi batas dan posisinya cocok.
- Titik awal loop (`outer`) tidak berpengaruh (sapuan k = 0 sampai 45).
- Pengisian lubang tidak tersentuh (nb = 1).
- `flip_faces` sudah dipasang di `lscmSolve` (sandbox). Tidak mengubah hasil, karena chart 83 tidak punya muka dengan ketiga titik ter-pin.
- Flag `split` memengaruhi pin pertama:
  - Membalik satu copy: id 806 turun ke RMS 0,00699 (chart 1). id 797 ke 0,00723. id 320 ke 0,00677 (chart 2). id 655 ke 0,00696.
  - Membalik pasangan copy pinch: {797, 806} memberi chart 1 RMS 0,00724. {320, 655} memberi chart 2 RMS 0,00697.
  - Membalik keempatnya: 0,00724 dan 0,00697. Tidak lebih baik dari pasangan.
  - Tidak ada kombinasi yang sudah diuji membuat kedua chart di bawah 0,005.
- Pin acuan (hasil brute force, RMS 3e-8): (-0,1677, 0,914, 0,019) dan (-0,1688, -0,0004, -0,127). Pin kedua kita sudah sama. Pin pertama kita: (-0,1523, -0,0004, 0,1116).

### 3b. Yang sudah diuji dan tidak mengubah pin chart 83 (jangan diulang)
- Memaksa flag split pada vertex 222 dan 226.
- Mengganti titik awal `outer` (k = 0 sampai 45).
- Mematikan pemeriksaan non-unfoldable di `hasPair`.
- Hipotesis `PVERT_SPLIT` global (`51b4ab3`).
- Pengisian lubang half-edge pada chart 83.
- `flip_faces` pada chart 83.

### 3c. Sudah diverifikasi cocok dengan kode 3.4.1
- `symmetryPins` (baris per baris), urutan DFS `p_connect_pairs`, pemrosesan sisi e, e1, e2, `p_split_vert` termasuk `v->edge = lastwe`, urutan daftar muka dan sisi, `p_face_flip`.

## 4. Langkah berikutnya (urut)
1. **Masukkan `flip_faces` dan `fill_boundaries` ke repo.** Keduanya sudah teruji di sandbox, belum di repo. Tambahkan `flip_faces` ke `lscmSolve` (blok "flip_faces (p_chart_lscm_solve)"). Pasang `fill_boundaries.js` sesuai petunjuk di kepala file.
2. **Cari aturan `PVERT_SPLIT` yang benar.** Di Blender, flag diset di `p_split_vert` pada vertex asli dan pada salinan (`p_vert_copy` menyalin flag). Pertanyaan utama: apakah ada vertex yang di Blender tidak ter-split padahal di port ter-split (atau sebaliknya), khususnya di sekitar titik pinch (±0,2092, 0,0933, -0,0523) dan (-0,197, 0,0948, -0,0895). Bandingkan urutan `p_split_vert` untuk titik itu, lalu cek apakah port menghitung wheel yang sama.
3. Setelah 21 dari 21 chart cocok di Node: integrasikan `core.js` ke `split/blocks/app_custom/`.
4. Tes browser HANYA setelah persetujuan pengguna.

## 5. Aturan kerja
- Jangan pakai `git add -A`. `tests/acuan/__pycache__/*.pyc` selalu muncul. Jangan di-commit.
- Tes browser menunggu persetujuan pengguna.
- Tulis memori dalam bahasa Indonesia.
- Hasil penyelidikan 03 Des belum masuk `REFERENSI.md` dan `STATUS.md`. Itu hanya ada di file ini.
- Keputusan pengguna yang masih terbuka: seam di app mengikuti Blender (197 tepi dari `make_seams.py`) atau tanda manual pengguna.

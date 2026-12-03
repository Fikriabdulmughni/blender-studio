# HANDOFF: port unwrap UV Blender 3.4.1 (untuk AI berikutnya)

Baca ini sebelum menyentuh kode UV. Ini sumber utama untuk UV-1. Diperbarui 03 Des 2026.

## 0. Wajib dulu: klon Blender 3.4.1
Sesi baru tidak punya klon lama. Di sandbox:

    cd /home/claude && GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v3.4.1 https://github.com/blender/blender.git blender

Commit yang benar: `ef9ca44`. Baca kodenya dari klon itu. Nomor baris di bawah hanya petunjuk, cek dengan `grep -n`:
- `source/blender/geometry/intern/uv_parametrizer.cc`: p_connect_pairs, p_split_vert, p_split_charts, p_chart_boundaries, p_chart_fill_boundary(ies), p_chart_symmetry_pins, p_chart_extrema_verts, p_chart_lscm_begin, p_chart_lscm_solve (berisi flip_faces).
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

Kalau beda, cek dulu sebelum mengubah solver.

## 2. Berkas di `tests/uv_blender_compare/uvcore/`
- `core.js` (repo): port Blender di Node. Hook uji (`__dbg`, `__loopDbg`, `__forceSplit`, `__outerPick`, `__pinOverride`, `__noNonUnfold`, `__flipIds`) tidak aktif kecuali diisi.
- `fill_boundaries.js` (repo, belum terpasang): pengisian lubang half-edge. Cara pasang ada di kepala file. Dibutuhkan untuk chart yang punya lebih dari satu loop batas (chart 138 di acuan). Tidak dibutuhkan untuk chart 83.
- `harness.js`, `make_seams.py`, `partdiff2.py`: lihat isi file.
- Pembanding: `tests/uv_blender_compare/cmp_rok.py`.

## 3. Status (Node)
- 19 dari 21 chart cocok (RMS < 0,005). 874 dari 874 muka cocok.
- Chart belum cocok: dua chart 83 muka (RMS 0,0173 dan 0,0153). Partisi salinan kedua chart sama dengan acuan.
- Muka terbalik: aplikasi 5, acuan 4. Noise (satu muka UV hampir nol luasnya, id 528, luas sekitar -3e-6). Orientasi konsisten. Tidak perlu diubah.

### 3a. Penyelidikan chart 83 (03 Des 2026): yang sudah terbukti
- Koreksi: acuan chart 83 TIDAK punya dua loop batas. Dua loop itu muncul karena pengelompokan per posisi 3D (4 desimal). Di tingkat salinan (posisi + UV), acuan punya satu loop batas. Jumlah salinan cocok (64 dan 63).
- Topologi loop batas SAMA dengan Blender: jumlah sisi batas cocok (30 dan 30, 29 dan 29), posisinya cocok sampai pembulatan.
- Titik awal loop (`outer`) tidak berpengaruh: sapuan k = 0 sampai 45, RMS tetap.
- Pengisian lubang tidak tersentuh untuk chart 83 (nb = 1).
- Sensitif terhadap flag `split` pada copy tertentu (`__flipIds`):
  - id 806 turun ke RMS 0,00699 (chart pertama).
  - id 797 turun ke 0,00723.
  - id 320 turun ke 0,00677 (chart kedua).
  - id 655 turun ke 0,00696.
  - Tidak ada satu flip yang membuat kedua chart di bawah 0,005.
- Kesimpulan kerja: penyebab paling mungkin ada di aturan pemberian `PVERT_SPLIT` pada copy tertentu.

### 3b. Yang sudah diuji dan tidak mengubah pin chart 83 (jangan diulang)
- Memaksa flag split pada vertex 222 dan 226.
- Mengganti titik awal `outer` (k = 0 sampai 45).
- Mematikan pemeriksaan non-unfoldable di `hasPair`.
- Hipotesis `PVERT_SPLIT` global (`51b4ab3`).
- Pengisian lubang half-edge pada chart 83.

### 3c. Sudah diverifikasi cocok dengan kode 3.4.1
- `symmetryPins` (baris per baris), urutan DFS `p_connect_pairs`, pemrosesan sisi e, e1, e2, `p_split_vert` termasuk `v->edge = lastwe`, urutan daftar muka dan sisi, `p_face_flip` (vert dan orig_uv bergerak bersama).

### 3d. Flip di solver: belum dipasang (catatan 03 Des 2026)
- Blender punya langkah `flip_faces` di `p_chart_lscm_solve`. Jika jumlah luas UV muka yang ketiga titiknya di-pin dengan arah "bawah" lebih besar dari "atas", urutan sudut dan titik di setiap muka ditukar (SWAP a2/a3, e2/e3, v2/v3) sebelum sistem persamaan dibangun.
- Port `core.js` belum punya langkah ini. Tidak memengaruhi chart uji, karena chart 83 hanya punya dua pin dan tidak ada muka yang ketiga titiknya di-pin.
- Harus dipasang sebelum fitur Pin dipakai di app.

## 4. Langkah berikutnya (urut)
1. Cari aturan flag split yang benar. Di Blender, `PVERT_SPLIT` diset di `p_split_vert` pada vertex asli dan salinan. Cek apakah flag ikut tersalin ke vertex lain yang belum split di chart lain. Bandingkan dengan `splitVert` di port. Fokus pada copy id 797, 806, 320, 655.
2. Jika belum ketemu, uji pasangan flip kecil (806 dan 797, atau 320 dan 655) dengan `__flipIds`.
3. Pasang `flip_faces` ke `lscmSolve` di `core.js`, sesuai `p_chart_lscm_solve`.
4. Setelah 21 dari 21 chart cocok di Node: pasang `fill_boundaries.js`, lalu integrasikan `core.js` ke `split/blocks/app_custom/`.
5. Tes browser HANYA setelah persetujuan pengguna.

## 5. Aturan kerja
- Jangan pakai `git add -A`. `tests/acuan/__pycache__/*.pyc` selalu muncul. Jangan di-commit.
- Tes browser menunggu persetujuan pengguna.
- Tulis memori dalam bahasa Indonesia.
- Setiap hasil tes baru dicatat di `REFERENSI.md`. Hasil penyelidikan 03 Des belum masuk `REFERENSI.md`; itu hanya ada di file ini.
- Keputusan pengguna yang masih terbuka: seam di app mengikuti Blender (197 tepi dari `make_seams.py`) atau tanda manual pengguna.

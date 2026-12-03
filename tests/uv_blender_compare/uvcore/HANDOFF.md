# HANDOFF: port unwrap UV Blender 3.4.1 (untuk AI berikutnya)

Baca ini sebelum menyentuh kode UV. Ini sumber utama untuk pekerjaan UV-1. Diperbarui 03 Des 2026.

## 0. Wajib dulu: klon Blender 3.4.1
Di sandbox (sesi baru tidak punya klon lama):

    cd /home/claude && GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v3.4.1 https://github.com/blender/blender.git blender

Commit yang benar: `ef9ca44`. Baca kodenya dari klon itu, jangan dari ingatan.
- `source/blender/geometry/intern/uv_parametrizer.cc`: p_face_flip (~1, baris 1xxx sd. di sekitar 580), p_connect_pairs (~891), p_split_vert (~939), p_split_charts (~1000), p_chart_boundaries (~1190), p_chart_fill_boundary (~1241), p_chart_fill_boundaries (~1292), p_chart_symmetry_pins (~2883), p_chart_extrema_verts (~2990), p_chart_lscm_begin (~3044), p_chart_simplify (~2178, dinonaktifkan `#if 0`).
- `source/blender/editors/uvedit/uvedit_unwrap_ops.c`: pemanggil unwrap.

Jangan percaya nomor baris di atas tanpa cek, cari dengan `grep -n`.

## 1. Verifikasi pipeline dulu (5 menit)
Dari root repo `blender-studio`:

    python3 tests/uv_blender_compare/uvcore/make_seams.py REFERENSI/oracle/blender_uv_object7.json /tmp/seams.json
    node tests/uv_blender_compare/uvcore/harness.js REFERENSI/rok_smk_v16.glb /tmp/seams.json /tmp/out.json
    python3 tests/uv_blender_compare/cmp_rok.py /tmp/out.json

Yang diharapkan (commit `bfe1fd5`, versi `core.js` yang ada di repo sekarang):
- `seam ditulis: 197`
- `verts 443 muka 874 seam 197`
- `oracle muka 874 cocok app 874`
- `chart oracle 21 cocok ... 19`
- `flip oracle 4 app 5`

Kalau angka beda, cek dulu sebelum mengubah solver.

## 2. Berkas di `tests/uv_blender_compare/uvcore/`
- `core.js` (repo, versi verified 19/21): port Blender di Node, `unwrapTriangles(pos, faces, seamKeys)`. Hook uji (`__dbg`, `__loopDbg`, `__forceSplit`, `__outerPick`, `__pinOverride`, `__noNonUnfold`) tidak aktif kecuali diisi.
- `fill_boundaries.js` (repo, BELUM terpasang): port `p_chart_fill_boundaries` half-edge yang memperbarui `v->edge`. Cara pasang ada di kepala file.
- `harness.js`: baca GLB, las vertex, buang muka duplikat, pasang seam, panggil core, tulis JSON.
- `make_seams.py`: buat 197 seam dari acuan oracle.
- `partdiff2.py`: analisis partisi salinan per titik.
- Pembanding: `tests/uv_blender_compare/cmp_rok.py`.

Belum di repo, hanya di sandbox sesi lama (tidak penting, boleh dibuat ulang): `brute.js`, `dbg.js`, `chk.js`, `forcetest.js`, `exp43.json`, `exp83.json`.

## 3. Status (Node)
- 19 dari 21 chart cocok (RMS < 0,005). 874 dari 874 muka cocok. Jumlah chart 21, sama dengan acuan.
- Chart belum cocok: dua chart 83 muka (RMS 0,0173 dan 0,0153). Keduanya sama persis di partisi salinan dengan acuan.
- Muka terbalik: aplikasi 5, acuan 4. Selisih noise (satu muka UV hampir nol luasnya). Flip sudah konsisten, tidak perlu diubah.

### 3a. Temuan baru (03 Des 2026): akar masalah pin pertama ada di loop batas, bukan di pin
- Acuan: chart 83 punya **2 loop batas** (ada lubang).
- Port kita: chart 83 hanya punya **1 loop batas**. Loop-nya menyatu, sehingga lubang tidak terdeteksi dan pengisian lubang tidak dijalankan untuk chart itu.
- Karena pin pertama dicari dari loop batas (`p_chart_symmetry_pins`), pin pertama salah sejak awal.
- Yang ditelusuri: loop batas dibangun lewat `v->edge` (`p_boundary_edge_next` = `e->next->vert->edge`). Jadi penyebab paling mungkin: nilai `v->edge` di titik pinch (titik yang punya lebih dari satu kipas di chart yang sama) berbeda dari Blender. Itu bergantung pada urutan DFS `p_connect_pairs` dan cara `v->edge` ditimpa untuk tiap sisi tanpa pasangan.
- Di loop kita ada dua salinan berposisi sama dan berurutan (id 778 dan 789 di posisi (-0,1523, -0,0004, 0,1116)). Belum dipastikan apakah ini sah (welding dua vertex sangat dekat) atau tanda `v->edge` salah. Cek dulu dengan membandingkan posisi penuh (bukan 4 desimal).

### 3b. Yang sudah diuji dan TIDAK mengubah pin chart 83 (jangan diulang)
- Memaksa flag split pada vertex 222 dan 226.
- Mengganti titik awal loop `outer` (k = 0..3).
- Mematikan pemeriksaan non-unfoldable di `hasPair`.
- Pengisian lubang half-edge (`fill_boundaries.js`): chart 83 tidak punya lubang di port kita, jadi tidak tersentuh. Chart 138 berubah kecil (masih < 0,005).
- Hipotesis `PVERT_SPLIT` global (tidak mengubah hasil).

### 3c. Verifikasi sudah dilakukan
- `symmetryPins` sama dengan `p_chart_symmetry_pins` (baris per baris).
- Urutan DFS `p_connect_pairs` dan pemrosesan sisi e, e1, e2: sama.
- `p_split_vert` termasuk `v->edge = lastwe` pada salinan: sama.
- Daftar muka dan sisi chart: sama (prepend di kepala).
- `p_face_flip` memindah `vert` dan `orig_uv` bersama: sama dengan `corner` di port.

## 4. Langkah berikutnya (urut)
1. **Cek salinan di loop batas chart 83.** Dengan harness: keluarkan loop batas lengkap (posisi penuh, id, `v->edge`) untuk chart 83. Bandingkan dengan acuan: acuan harus punya dua loop. Tentukan titik mana yang menyatukan dua loop.
2. **Bandingkan `v->edge` titik itu dengan Blender.** Di `uv_parametrizer.cc`, `v->edge` diisi di `p_connect_pairs` (`if (!p_edge_connect_pair(...)) e->vert->edge = e;`) dan untuk salinan di `p_split_vert` (`v->edge = lastwe`). Cek urutan pemrosesan (stack LIFO, pair didorong bila muka belum terhubung) di port dan di Blender untuk titik itu.
3. **Setelah loop batas chart 83 benar (dua loop):** pasang `fill_boundaries.js` ke `core.js` sesuai cara di kepala file, lalu hitung ulang pin.
4. **Tes browser HANYA setelah persetujuan pengguna.** Skrip: `dump_rok.js` lalu `cmp_rok.py`.
5. Setelah 21 dari 21 chart cocok di Node: integrasikan `core.js` ke `split/blocks/app_custom/` (menggantikan `unwrapSemua` lewat `window.uvUnwrapApi.unwrap`). Mesh non-segitiga pakai fallback lama.

## 5. Aturan kerja
- Jangan pakai `git add -A`. File `tests/acuan/__pycache__/*.pyc` selalu muncul setelah skrip Python dijalankan. Jangan di-commit.
- Tes browser menunggu persetujuan pengguna.
- Tulis memori dalam bahasa Indonesia.
- Setiap hasil tes baru dicatat di `REFERENSI.md`.
- Keputusan pengguna yang masih terbuka: seam di app mengikuti Blender (197 tepi dari `make_seams.py`) atau tanda manual pengguna.

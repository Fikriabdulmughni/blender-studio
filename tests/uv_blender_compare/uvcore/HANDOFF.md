# HANDOFF: port unwrap UV Blender 3.4.1 (untuk AI berikutnya)

Baca ini sebelum menyentuh kode UV. Ringkas, sudah dicek ulang, dan memuat langkah yang wajib.

## 0. Wajib dulu: klon port Blender 3.4.1
Sebelum apa pun, di sandbox jalankan:

    cd /home/claude && GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v3.4.1 https://github.com/blender/blender.git blender

Commit yang benar: `ef9ca44`. Sumber yang harus dibaca:
- `source/blender/geometry/intern/uv_parametrizer.cc` (inti: p_connect_pairs ~baris 891, p_split_vert ~939, p_split_charts ~1000, p_chart_symmetry_pins ~2883, p_chart_extrema_verts ~2990, p_chart_lscm_begin ~3044, p_boundary_edge_next/prev ~525-530, p_face_flip, p_wheel_edge_next/prev)
- `source/blender/editors/uvedit/uvedit_unwrap_ops.c` (pemanggil unwrap)

Jangan mengandalkan ingatan tentang Blender; baca kodenya dari klon itu.

## 1. Verifikasi pipeline dulu (5 menit)
Sebelum mengubah apa pun, pastikan pipeline dari repo masih menghasilkan angka yang sama. Dari root repo:

    python3 tests/uv_blender_compare/uvcore/make_seams.py REFERENSI/oracle/blender_uv_object7.json /tmp/seams.json
    node tests/uv_blender_compare/uvcore/harness.js REFERENSI/rok_smk_v16.glb /tmp/seams.json /tmp/out.json
    python3 tests/uv_blender_compare/cmp_rok.py /tmp/out.json

Hasil yang diharapkan (sudah diverifikasi dari klon bersih, commit `bfe1fd5`):
- `seam ditulis: 197`
- `verts 443 muka 874 seam 197`
- `oracle muka 874 cocok app 874`
- `chart oracle 21 cocok ... 19`
- `flip oracle 4 app 5` (selisihnya noise, lihat bagian 3)

Kalau angkanya beda, berhenti dan cek dulu, jangan lanjut mengubah solver.

## 2. Berkas di `tests/uv_blender_compare/uvcore/`
- `core.js`: port Blender 3.4.1 di Node, `unwrapTriangles(pos, faces, seamKeys)`. Hook uji (`__dbg`, `__loopDbg`, `__forceSplit`, `__outerPick`, `__pinOverride`, `__noNonUnfold`) tidak aktif kecuali diisi. Boleh dibersihkan sebelum integrasi.
- `harness.js`: baca GLB, las vertex (pembulatan 1e5), buang muka duplikat, pasang seam, panggil core, tulis JSON. Hook lewat env: `DBG`, `LOOP`, `OUTERK`, `FORCE`, `NOUNF`.
- `make_seams.py`: buat 197 seam dari acuan oracle. Pengganti `seams_loader.json` yang tidak dikomit.
- `partdiff2.py`: analisis partisi salinan per titik, untuk mencari sumber selisih chart.
- `brute.js`, `dbg.js`, `chk.js`, `forcetest.js`, `exp43.json`, `exp83.json`: belum dikomit. Hanya alat penyelidikan sementara, bukan bagian pipeline utama.

Pembanding: `tests/uv_blender_compare/cmp_rok.py` (di luar folder uvcore).

## 3. Status (Node, bukan browser)
- 19 dari 21 chart cocok (RMS < 0,005). Jumlah chart 21, sama dengan acuan. 874 dari 874 muka cocok.
- Chart belum cocok: dua chart 83 muka (RMS 0,017 dan 0,015).
- Partisi salinan chart 83 SUDAH sama dengan acuan. Jadi masalahnya pin pertama, bukan topologi.
- Brute force pin untuk chart 83 menemukan pasangan acuan: (-0,1677, 0,914, 0,019) dan (-0,1688, -0,0004, -0,127), RMS 3e-8. Pin kedua kita sama; pin pertama kita berbeda: (-0,1523, -0,0004, 0,1116).
- Sudah diuji dan TIDAK mengubah hasil: memaksa flag split pada vertex 222 dan 226; mengganti titik awal loop `outer` (k = 0..3); mematikan pemeriksaan non-unfoldable di hasPair. Jangan ulangi tanpa alasan baru.
- Sudah diverifikasi cocok dengan kode 3.4.1: symmetryPins (baris per baris), urutan DFS p_connect_pairs, p_split_vert (termasuk v->edge = lastwe pada salinan), urutan daftar muka/sisi chart.
- Muka terbalik: aplikasi 5, acuan 4, tapi selisihnya noise: satu muka UV hampir nol luasnya (528, luas -3e-6). Orientasi konsisten. Tidak perlu perbaikan flip.

## 4. Yang belum dilakukan
1. Cari penyebab pin pertama chart 83. Dugaan: pinch di loop batas (dua salinan di posisi (-0,1523, -0,0004, 0,1116), id 778 dan 789). Cek flag split dan v->edge di Blender untuk vertex itu. Kalau perlu, instrumentasi Blender 3.4.1 (printf di p_chart_symmetry_pins) lewat build dari sumber di CI. Proxy sandbox memblokir unduhan binary Blender.
2. Setelah 21 dari 21 chart cocok di Node: integrasikan `core.js` ke app sebagai blok baru di `split/blocks/app_custom/` dan ubah pemanggilan menu UV. Untuk mesh non-segitiga, pakai fallback lama.
3. Tes browser (`dump_rok.js`, `cmp_rok.py`) HANYA setelah pengguna setuju.
4. Keputusan pengguna yang masih terbuka: seam di app mengikuti Blender (197 tepi dari `make_seams.py`) atau tanda manual pengguna.

## 5. Aturan kerja
- Jangan pakai `git add -A`. File `tests/acuan/__pycache__/*.pyc` selalu muncul setelah skrip Python dijalankan. Jangan ikut di-commit.
- Tes browser menunggu persetujuan pengguna.
- Tulis memori dalam bahasa Indonesia.
- Setiap hasil tes baru dicatat di `REFERENSI.md`.

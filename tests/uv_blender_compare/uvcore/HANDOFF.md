# HANDOFF: port unwrap UV Blender 3.4.1 (untuk AI berikutnya)

Baca ini sebelum menyentuh kode UV. Ringkas, sudah dicek ulang, dan memuat langkah yang wajib.

## 0. Wajib dulu: klon port Blender 3.4.1
Sebelum apa pun, di sandbox jalankan:

    cd /home/claude && GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v3.4.1 https://github.com/blender/blender.git blender

Commit yang benar: `ef9ca44`. Sumber yang harus dibaca:
- `source/blender/geometry/intern/uv_parametrizer.cc` (inti: p_connect_pairs ~baris 891, p_split_vert ~939, p_split_charts ~1000, p_chart_symmetry_pins ~2883, p_chart_extrema_verts ~2990, p_chart_lscm_begin ~3044, p_boundary_edge_next/prev ~525-530, p_face_flip, p_wheel_edge_next/prev)
- `source/blender/editors/uvedit/uvedit_unwrap_ops.c` (pemanggil unwrap)

Jangan mengandalkan ingatan tentang Blender; baca kodenya dari klon itu.

## 1. Data uji
- GLB: `REFERENSI/rok_smk_v16.glb` (md5 `20001d66729d3ed47ce499ff5eb21a2b`, sama dengan upload).
- Objek uji: `Object_7`. Setelah las vertex: 443 vertex, 880 muka, dan 6 muka duplikat yang dibuang (jadi 874 muka, sama dengan acuan).
- Acuan Blender: `REFERENSI/oracle/blender_uv_object7.json`. Muat lewat `tests/acuan/compare_uv.py` (`load_oracle`, `charts`). Jangan menulis konversi sumbu sendiri; itu sumber kesalahan sebelumnya.
- Seam yang benar untuk Blender: 197 tepi, diambil dari UV acuan (tepi dengan dua muka yang UV-nya terputus di ujungnya). Ini BUKAN 214 tepi di `REFERENSI/seams_hasilunwarp1.json`; 17 di antaranya bukan seam acuan.

## 2. Port
- `tests/uv_blender_compare/uvcore/core.js` (sudah di repo): `unwrapTriangles(pos, faces, seamKeys)` mengembalikan UV per sudut muka. Ini port dari uv_parametrizer 3.4.1 untuk segitiga. Hook uji (`__dbg`, `__loopDbg`, `__forceSplit`, `__outerPick`, `__pinOverride`, `__noNonUnfold`) tidak aktif kecuali diisi, tapi boleh dibersihkan.
- Harness Node (membaca GLB, las, seam, memanggil core, menulis JSON untuk `cmp_rok.py`) BELUM di repo. Tulis ulang: baca GLB (JSON + BIN, node `Object_7`, POSITION dan indices), las vertex dengan pembulatan `round(x*1e5)`, buang muka duplikat (kunci: vertex terurut), set seam dari seam acuan dalam bentuk kunci indeks `a|b`, panggil core, tulis `{faces:[{verts, uv}]}`.
- Pembanding: `tests/uv_blender_compare/cmp_rok.py`, dijalankan dari root repo dengan file JSON hasil.

## 3. Status (Node, bukan browser)
- 19 dari 21 chart cocok (RMS < 0,005). Chart 83 muka (dua chart) belum: RMS 0,017 dan 0,015.
- Partisi salinan chart 83 SUDAH sama dengan acuan. Jadi masalahnya pin pertama, bukan topologi.
- Brute force pin untuk chart 83 menemukan pasangan acuan: (-0,1677, 0,914, 0,019) dan (-0,1688, -0,0004, -0,127), RMS 3e-8. Pin kedua kita sama; pin pertama kita berbeda: (-0,1523, -0,0004, 0,1116).
- Sudah diuji dan TIDAK mengubah hasil: memaksa flag split pada vertex 222 dan 226; mengganti titik awal loop `outer` (k = 0..3); mematikan pemeriksaan non-unfoldable di hasPair. Jangan ulangi tanpa alasan baru.
- Sudah diverifikasi cocok dengan kode 3.4.1: symmetryPins (baris per baris), urutan DFS p_connect_pairs, p_split_vert (termasuk v->edge = lastwe pada salinan), urutan daftar muka/sisi chart.
- Muka terbalik: aplikasi 5, acuan 4, tapi selisihnya noise: satu muka UV hampir nol luasnya (528, luas -3e-6). Orientasi konsisten. Tidak perlu perbaikan flip.

## 4. Yang belum dilakukan
1. Cari penyebab pin pertama chart 83. Dugaan: pinch di loop batas (dua salinan di posisi (-0,1523, -0,0004, 0,1116), id 778 dan 789). Cek flag split dan v->edge di Blender untuk vertex itu. Kalau perlu, instrumentasi Blender 3.4.1 (printf di p_chart_symmetry_pins) lewat build dari sumber di CI. Proxy sandbox memblokir unduhan binary Blender.
2. Setelah 21/21 cocok di Node: integrasi ke app sebagai blok baru `split/blocks/app_custom/` (menimpa `window.uvUnwrapApi.unwrap`) dan ubah pemanggilan menu di `20_uv_unwrap.js` (`unwrapSemua(); });` menjadi `window.uvUnwrapApi.unwrap(); });`). Untuk mesh non-segitiga, pakai fallback lama.
3. Tes browser (`dump_rok.js`, `cmp_rok.py`) HANYA setelah persetujuan pengguna.
4. Keputusan pengguna yang masih terbuka: seam di app mengikuti aturan Blender (197 tepi acuan) atau tanda manual pengguna.

## 5. Aturan kerja
- Jangan pakai `git add -A`. Cek `tests/acuan/__pycache__` sebelum commit; jangan ikut commit.
- Tes browser menunggu persetujuan pengguna.
- Tulis memori dalam bahasa Indonesia.
- Setiap hasil tes baru dicatat di `REFERENSI.md`.

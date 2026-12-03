# HANDOFF: port unwrap UV Blender 3.4.1 (untuk AI berikutnya)

BACA DOKUMEN INI SAMPAI HABIS SEBELUM MENGUBAH KODE. Ini satu-satunya sumber yang sudah diperbarui untuk UV-1.
JANGAN jadikan `STATUS.md`, `REFERENSI.md`, `ISU.md`, atau `PROMPT_SESI_BERIKUTNYA.md` sebagai sumber status UV-1. Ketiganya belum diperbarui dengan hasil 03 Des 2026 dan bisa menyesatkan.

## 0. Keadaan kode (penting, baca dulu)
- `core.js` di repo = versi 19 dari 21 chart. SUDAH memuat `flip_faces`, `fill_boundaries`, dan urutan muka `phashFaceOrder` (sesi 03 Des).
  Angka tetap: 19 dari 21, flip 4 vs 5 (muka 528, luas ~5e-6, noise). Chart 43, 40, dan 12 sekarang RMS 0,0. Chart 138 RMS 0,0015.
- Versi terbaru ada di sandbox sesi lama (tidak ikut repo): sudah memuat `flip_faces` dan hook `__flipIds`. Sandbox tidak kekal. Versi repo sudah mencakup perubahan yang dibutuhkan, jadi tidak perlu memasang ulang snippet.
- Kalau setelah perubahan angkanya berubah dari yang tertulis di bagian 2, ada salah pasang. Kembalikan ke `core.js` dari repo dan ulangi.

## 1. Klon Blender 3.4.1 (wajib)
Sesi baru tidak punya klon lama:

    cd /home/claude && GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v3.4.1 https://github.com/blender/blender.git blender

Commit yang benar: `ef9ca44`. Baca kodenya dari klon itu. Nomor baris di dokumen ini hanya petunjuk, cek dengan `grep -n`. Sumber parametrizer ada di `source/blender/geometry/intern/uv_parametrizer.cc`.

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
- `core.js`: port Blender di Node, `unwrapTriangles(pos, faces, seamKeys)`. Sudah memuat flip_faces, fill_boundaries, dan urutan phash.
- `flip_faces.js`, `fill_boundaries.js`: snippet asal. Sudah terpasang di `core.js`.
- `harness.js`, `make_seams.py`, `partdiff2.py`: alat pipeline.
- Pembanding: `tests/uv_blender_compare/cmp_rok.py`.
- Hook uji di `core.js`: `__dbg`, `__loopDbg` (env LOOP=1 di harness), `__pinOverride`, `__outerPick`, `__forceSplit`.

## 4. Status
- 19 dari 21 chart cocok. 874 dari 874 muka cocok.
- Belum cocok: dua chart 83 muka (RMS 0,0158 dan 0,0153).
- Muka terbalik: aplikasi 5, acuan 4. Noise (muka 528). Orientasi konsisten.

### 4a. Urutan muka phash (SUDAH DIPASANG, 03 Des)
- Urutan list muka Blender bukan urutan indeks terbalik. `phash_insert` (uv_parametrizer.cc ~231) menyisipkan elemen setelah elemen pertama bucket yang sudah terisi. Bucket = `key % cursize`, ukuran awal 1, rehash saat size > 3*cursize. Key muka = indeks muka (`face_index` di uvedit).
- Dipakai di `connectPair` (urutan DFS) dan `splitCharts` (urutan salinan vertex). Hasil: chart 43, 40, 12 jadi RMS 0,0. Angka 19/21 tidak berubah.
- Partisi chart 83 berubah setelah urutan phash. Vertex acuan 788 tidak lagi ada di chart 83 mana pun di run ini. Perbandingan pin ulang dengan chart yang benar.

### 4b. Chart 83: jalur pin (temuan sebelum phash)
- Sebelum phash, kedua chart 83 memakai fallback `p_chart_extrema_verts` (usedSym false). Penyebabnya: loop outer hanya punya dua vertex non-split (222 dan 226), dan keduanya diapit vertex split. Simulasi `cure` menghasilkan satu run penuh, jadi `maxe1` tidak pernah terisi.
- Artinya Blender harus punya pola split yang berbeda di loop ini, atau fallback dipakai dan selisih ada di pemilihan ekstrem.
- Pin kedua (208, y maksimum) cocok dengan acuan.
- Pin pertama acuan (788 di (-0,1688, -0,0004, -0,127)) harus ditemukan. Di run dengan phash, pin pertama dipilih vertex 757 (y minimum, nilai -0,00040267989970743656). Kandidat 711 dan 617 punya y sedikit lebih besar.

### 4c. Sudah diuji dan tidak mengubah pin chart 83 (jangan diulang)
- Memaksa flag split pada vertex 222 dan 226.
- Mengganti titik awal `outer`.
- Mematikan pemeriksaan non-unfoldable di `hasPair`.
- Hipotesis `PVERT_SPLIT` global (`51b4ab3`).
- Pengisian lubang pada chart 83.

## 5. Langkah berikutnya (urut)
1. Verifikasi pipeline (bagian 2). Harus 19 dari 21. [SELESAI 03 Des]
2. Flip_faces dan fill_boundaries. [SELESAI 03 Des, terpasang di core.js]
3. Urutan phash (bagian 4a). [SELESAI 03 Des, terpasang di core.js]
4. Chart 83: cari pin pertama yang benar (bagian 4b). Langkah konkret: dengan urutan phash, petakan partisi chart 83 baru, lalu cek apakah ada chart yang memuat 788 dan jalur pinnya (usedSym dan kandidat ekstrem). Bandingkan dengan dump loop dari Blender bila memungkinkan.
5. Setelah 21 dari 21 chart cocok di Node: integrasikan `core.js` ke `split/blocks/app_custom/`.
6. Tes browser HANYA setelah persetujuan pengguna.

## 6. Aturan kerja
- Jangan pakai `git add -A`. `tests/acuan/__pycache__/*.pyc` selalu muncul. Jangan di-commit.
- Tes browser menunggu persetujuan pengguna.
- Tulis memori dalam bahasa Indonesia.
- Setelah hasil baru, perbarui dokumen ini. Perbarui juga `REFERENSI.md` dan `STATUS.md` (bagian UV) bila sudah sempat.
- Keputusan pengguna yang masih terbuka: seam di app mengikuti Blender (197 tepi dari `make_seams.py`) atau tanda manual pengguna.

# HANDOFF: port unwrap UV Blender 3.4.1 (untuk AI berikutnya)

BACA DOKUMEN INI SAMPAI HABIS SEBELUM MENGUBAH KODE. Ini satu-satunya sumber yang sudah diperbarui untuk UV-1.
JANGAN jadikan `STATUS.md`, `ISU.md`, atau `PROMPT_SESI_BERIKUTNYA.md` sebagai sumber status UV-1. Ketiganya belum diperbarui dengan hasil 03 Des 2026 dan bisa menyesatkan.

## 0. Keadaan terkini (03 Des 2026, baca dulu)
- Port Node: `tests/uv_blender_compare/uvcore/core.js` (`unwrapTriangles(pos, faces, seamKeys)`). Sudah memuat flip_faces, fill_boundaries, dan urutan muka `phashFaceOrder`. Hasil: 19 dari 21 chart cocok dengan Blender (RMS < 0,005). Dua chart 83 muka masih meleset (RMS 0,0158 dan 0,0153). Flip 5 vs 4 (muka 528, luas ~5e-6, noise).
- Di aplikasi: mode baru **Unwrap (Core)** sudah ada di menu UV, berkas `split/blocks/app_custom/22_uv_core.js` (commit `eec3949` di `blend-multiversion-reader`). Penghubungnya diuji di Node pada model Rok: hasilnya identik dengan harness (874 muka, 0 sudut berbeda). Mode lama **Unwrap** di `20_uv_unwrap.js` tidak diubah dan tetap default.
- Uji di HP (03 Des 2026, oleh pengguna): mode Core dipakai pada model Rok dan pengguna menilainya lebih enak. Belum diuji pada model lain.
- Sandbox tidak kekal. Klon Blender 3.4.1 dan clone repo harus dibuat ulang di sesi baru.

## 1. Klon Blender 3.4.1 (wajib, untuk membaca sumber)
    cd /home/claude && GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --branch v3.4.1 https://github.com/blender/blender.git blender

Commit yang benar: `ef9ca44`. Sumber parametrizer: `source/blender/geometry/intern/uv_parametrizer.cc` (BUKAN parametrizer.c). Nomor baris di dokumen ini hanya petunjuk, cek dengan `grep -n`.

## 2. Verifikasi pipeline (wajib, sebelum mengubah core.js)
Dari root repo `blender-studio`:

    python3 tests/uv_blender_compare/uvcore/make_seams.py REFERENSI/oracle/blender_uv_object7.json /tmp/seams.json
    node tests/uv_blender_compare/uvcore/harness.js REFERENSI/rok_smk_v16.glb /tmp/seams.json /tmp/out.json
    python3 tests/uv_blender_compare/cmp_rok.py /tmp/out.json

Yang diharapkan:
- `seam ditulis: 197`
- `verts 443 muka 874 seam 197`
- `oracle muka 874 cocok app 874`
- `chart oracle 21 cocok ... 19`
- `flip oracle 4 app 5`

Kalau beda, berhenti dan laporkan ke pengguna sebelum mengubah apa pun.

## 3. Berkas di `tests/uv_blender_compare/uvcore/`
- `core.js`: port Node. Dipakai juga oleh `split/blocks/app_custom/22_uv_core.js` (salinan terpisah di app, harus disamakan jika core.js berubah).
- `flip_faces.js`, `fill_boundaries.js`: snippet asal, sudah terpasang di core.js.
- `harness.js`, `make_seams.py`, `partdiff2.py`: alat pipeline. `harness.js` punya env `LOOP=1` (cetak loop outer chart 83) dan `DBG=1`.
- Pembanding: `tests/uv_blender_compare/cmp_rok.py`.
- Hook uji di core.js: `__dbg`, `__loopDbg`, `__pinOverride`, `__outerPick`, `__forceSplit`.

## 4. Status
- 19 dari 21 chart cocok. 874 dari 874 muka cocok.
- Belum cocok: dua chart 83 muka. Kedua chart itu sama dengan dua chart 83 di acuan Blender (lihat 4b).

### 4a. Yang sudah terpasang
- flip_faces dan fill_boundaries (03 Des). Angka tidak berubah.
- Urutan muka phash (03 Des). `phash_insert` (uv_parametrizer.cc ~231): bucket = `key % cursize`, ukuran awal 1, rehash saat size > 3*cursize. Key muka = indeks muka. Urutan head-first dipakai di connect dan split. Hasil: chart 43, 40, 12 jadi RMS 0,0. Chart 138 RMS 0,0015.
- Mode Core di aplikasi (03 Des, eec3949).

### 4b. Chart 83 (belum selesai)
- Partisi: chart port #2 (nv 64) identik dengan chart Blender berukuran 83 (direkonstruksi dari kontinuitas UV di oracle: 21 chart, ukuran sama dengan port). Kedua pin acuan ada di chart itu: vertex oracle 169 di (-0,1688, -0,0004, -0,127) dan vertex oracle 137 di (-0,1677, 0,914, 0,019). Chart Blender ini ada di indeks 7 hasil rekonstruksi.
- ID 788 dan 208 di port adalah ID port (788 adalah salinan split). Bandingkan lewat koordinat 3D, bukan ID.
- Jalur pin port: fallback `p_chart_extrema_verts` (usedSym false). Penyebab: loop outer dengan flag split yang diberikan port tidak punya celah, jadi `maxe1` tidak pernah terisi.
- Pin kedua (y maksimum, 208) cocok dengan acuan. Pin pertama acuan (-0,1688, -0,0004, -0,127) bukan y minimum di float: di port vertex itu punya y = -0,00040232, sedangkan kandidat y minimum (757, y = -0,00040268) ada di chart yang sama. Jadi Blender kemungkinan memakai jalur simetri, dan flag split-nya berbeda dari port.
- Proxy flag split yang sudah dicoba dan TIDAK benar: (a) jumlah cluster UV per posisi di seluruh mesh: cocok dengan flag port, tetapi simetri tetap gagal; (b) jumlah cluster UV per posisi di dalam chart 83 saja: simetri gagal dengan maxlen di bawah 0,5 keliling. Keduanya bukan `PVERT_SPLIT` Blender yang sebenarnya.
- Belum ada dump Blender 3.4.1 asli. Blender tidak bisa di-build di sandbox, dan `download.blender.org` tidak ada di daftar domain yang diizinkan. Dump hanya bisa diambil di mesin yang punya Blender.

### 4c. Sudah diuji dan tidak mengubah pin chart 83 (jangan diulang)
- Memaksa flag split pada vertex 222 dan 226.
- Mengganti titik awal `outer`.
- Mematikan pemeriksaan non-unfoldable di `hasPair`.
- Hipotesis `PVERT_SPLIT` global (`51b4ab3`).
- Pengisian lubang pada chart 83.
- Proxy flag split per posisi (lihat 4b).

## 5. Langkah berikutnya (urut)
1. Verifikasi pipeline (bagian 2). Harus 19 dari 21. [SELESAI]
2. Flip_faces dan fill_boundaries. [SELESAI]
3. Urutan phash. [SELESAI]
4. Integrasi ke aplikasi sebagai opsi (Unwrap (Core), eec3949). [SELESAI, opsional, mode lama tetap default]
5. Chart 83: cari pin pertama yang benar (bagian 4b). [BELUM SELESAI] Butuh dump Blender 3.4.1 asli (flag `PVERT_SPLIT` per vertex loop dan hasil `p_chart_symmetry_pins`) dari mesin yang punya Blender.
6. Setelah chart 83 cocok di Node: sinkronkan `core.js` dengan `22_uv_core.js` (salin ulang), lalu pertimbangkan mode Core sebagai default. Keputusan ini butuh persetujuan pengguna.
7. Tes di HP: [SEBAGIAN] mode Core sudah dipakai di model Rok dan dinilai enak. Belum dicoba di model lain. Kalau ada hasil aneh, minta pengguna kirim screenshot.

## 6. Aturan kerja
- Jangan pakai `git add -A`. `tests/acuan/__pycache__/*.pyc` selalu muncul. Jangan di-commit.
- Tes browser hanya setelah persetujuan pengguna.
- Tulis memori dalam bahasa Indonesia.
- Build HTML otomatis oleh GitHub Actions (lihat `split/README.md`). Jangan build manual.
- Setelah hasil baru, perbarui dokumen ini dan `REFERENSI.md`.

## 7. Catatan proses (03 Des 2026)
- Pengguna hanya memakai ponsel. Semua langkah dikerjakan lewat konektor GitHub dan Node di sandbox.
- Sempat dibuat PR #1 dan #2 yang salah tujuan (base `main`). Keduanya ditutup. Tidak ada kode yang tergabung ke `main`.
- Penggabungan akhir dilakukan langsung dengan commit ke `blend-multiversion-reader` (`eec3949`). Branch `uv-core-integrasi` tetap ada sebagai cadangan.

# UV EDITOR: acuan Blender 3.4.1 dan peta kode

Dibuat: Selasa, 01 Desember 2026, sekitar 18:45 WIB. Diperbarui: Rabu, 03 Desember 2026 (status fungsi UV dan rencana bertahap). Tujuan: AI berikutnya bisa memahami tampilan acuan dan kode UV tanpa menebak.

## 1. Acuan: screenshot Blender 3.4.1, workspace UV Editing
Ukuran perkiraan dari lebar screenshot 1280 px. Ukur ulang di HP sebelum mengunci angkanya.

**Layout tiga kolom:**
- Kiri: UV Editor, sekitar 42% lebar (0 sampai ~535 px).
- Tengah: 3D Viewport, sekitar 40% (~537 sampai ~1056 px).
- Kanan: Outliner di atas, Properties di bawah, sekitar 17% (~1058 sampai 1280 px).
- Status bar di paling bawah. Versi Blender di kanan bawah.

**Tab workspace (baris paling atas):** Layout, Modeling, Sculpting, **UV Editing** (aktif), Texture Paint, Shading, Animation, Rendering, Compositing, Geometry Nodes, Scripting, dan tombol `+`.

**Header UV Editor (kiri atas):**
- Tipe editor (ikon), menu **View**, menu **Image**.
- Nama gambar (contoh: `medieval_wood_diff_4k.jpg`) dengan tombol Browse, duplikat, unlink (X), dan **Pin**.
- Ikon display mode dan overlay di kanan.

**Baris kedua UV Editor:** mode seleksi UV: vertex, edge, face, island (ikon kotak-kotak).

**Toolbar kiri UV Editor (dari atas):** Select (kotak, aktif), Cursor, Move, Rotate, Scale, Transform, Annotate (pensil), lalu ikon kubus (Sample).

**Kanvas UV Editor:** tekstur di belakang, UV (island) di atasnya. Titik origin 2D di kiri bawah. Tombol zoom dan pan di kanan atas kanvas.

**Header 3D Viewport (tengah atas):** dropdown **Object Mode**, menu **View**, **Select**, **Add**, **Object**, lalu transform orientation (Global), pivot, snap, dan proportional. Tombol Options di kanan atas.

**Toolbar kiri 3D Viewport (dari atas):** Select, Cursor, Move, Rotate, Scale, Transform, Annotate, Measure, Add Cube.

**Teks info di 3D Viewport:** "User Perspective" dan "(1) Scene Collection | Cube".

**Properties (kanan bawah):** tab vertikal di sisi kiri kolom. Isi: "Cube > Material", daftar slot (Material.002) dengan tombol + dan -, lalu panel Preview, Surface, Volume, Settings, Line Art, Viewport Display, dan Custom Properties.

**Status bar (bawah):** "Select", "Rotate View", "Object Context Menu".

## 2. Keadaan aplikasi sekarang (diperbarui 03 Des 2026)
- **Layout:** sudah ada area UV di kiri dan 3D di tengah. Rasio sudah diubah ke 42% dan 40% (patch `patches.json`). Belum dicek di HP.
- **Proporsi layout ada di `app_main/14.js`, bukan di CSS.** Preset workspace `uv` (baris 421) berisi rasio split. Sudah diubah lewat patch. Perubahan lewat CSS tidak bisa menimpa nilai ini, karena dipasang sebagai flex inline oleh kode.
- **Menu header UV** (View, Select, Image, UV) sudah ditambahkan lewat DOM (`app_custom/17_uv_header.js`). Grid tombol UV lama disembunyikan. Logika UV tidak diubah (`app_custom/10_uv_layout.js`).
- **Tombol UV yang sudah ada** (di `template.html`): `uv-preview-canvas`, `uv-fit`, `uv-home`, `uv-sel-all`, `uv-sel-none`, `uv-mode-vert`, `uv-mode-face`, `uv-rot90`, `uv-flip-h`, `uv-flip-v`, `uv-scale-up`, `uv-scale-down`, `uv-stretch`, `uv-sync`, `uv-seam-mark`, `uv-seam-clear`, `uv-bg-input`, `uv-bg-open`, `uv-bg-clear`, `uv-bg-alpha`, `uv-bg-as-tex`.
- **Sudah ada (di luar daftar tombol di atas):**
  - Toolbar kiri berikon, 8 tombol (`app_custom/14_uv_toolbar.js`). Belum dites di HP.
  - Baris mode seleksi Titik, Sisi, Muka, Pulau (`app_custom/15_uv_modebar.js`). Belum dites di HP.
  - Mode Sisi dan Pulau (`app_custom/16_uv_edge_island.js`). Dua jari sudah dites di browser. Tap di Sisi belum.
  - Pin (`app_custom/18_uv_pin.js`). Lulus tes browser. Pin hanya di memori halaman.
  - Pack Islands (`app_custom/19_uv_pack.js`). Lulus tes browser. Belum ada Exact/Convex, Lock Pinned, Merge Overlapping, Pack To.
  - Unwrap Conformal/LSCM (`app_custom/20_uv_unwrap.js`). Belum sama dengan Blender (lihat bagian 4).
  - Average Islands Scale (`app_custom/21_uv_average.js`). Belum dites di browser.
- **Belum ada:** Stitch, Snap dan Pivot untuk UV, sidebar N-panel, toolbar kiri gaya Blender yang lengkap, dan tab workspace.
- **Hasil uji HP (screenshot sekitar 16:07 WIB, 01 Des 2026):** lebar UV Editor dan 3D Viewport berubah-ubah. Menu menumpuk ke bawah saat panel sempit. Hasil ini sebelum perbaikan lebar minimum dan layout terbaru.

## 3. Peta kode
- **`split/blocks/app_main/09.js`** (data dan operasi UV):
  - `uvDefault`, `uvAt`, `uvEnsure`, `uvEditObj`, `uvSelKeys`.
  - `uvToCanvas`, `uvFromCanvas`, `drawUVPreview` (menggambar kanvas).
  - `uvPick`, `uvMoveSelection`, `uvSelCenter`, `uvTransform`, `uvProject`.
  - `bindUVEditor` (mengikat tombol), `uvSelFromMesh`, `uvSyncOut`, `uvEdgeList`, `uvStretchColors`, `bindUVSeams`.
- **`split/blocks/app_main/10.js`** (interaksi kanvas dan tombol):
  - `uvCanvasXY`, `uvZoomAt`, `uvPointerDown`, `uvPointerMove`, `uvPointerUp`, `uvFitView`.
  - `bindUVImage`, `bindUVView`, `bindUVButtons`.
- **`split/blocks/app_main/14.js`:** preset workspace (baris 420 sampai 427, termasuk `uv`) dan fungsi `setFlex` (sekitar baris 539).
- **`split/blocks/app_main/02.js`:** `computeBoxUVs` (UV default kubus).
- **`split/blocks/app_custom/`:** fungsi UV baru, satu file per fungsi:
  - `10_uv_layout.js` (menu header UV dan penyembunyian grid tombol).
  - `14_uv_toolbar.js` (toolbar kiri berikon).
  - `15_uv_modebar.js` (baris mode seleksi).
  - `16_uv_edge_island.js` (mode Sisi dan Pulau).
  - `17_uv_header.js` (header UV satu baris dan maksimalkan).
  - `18_uv_pin.js` (Pin).
  - `19_uv_pack.js` (Pack Islands).
  - `20_uv_unwrap.js` (Unwrap Conformal, versi app yang belum sama dengan Blender).
  - `21_uv_average.js` (Average Islands Scale).
- **`tests/uv_blender_compare/uvcore/core.js`:** port Blender 3.4.1 di Node (unwrap segitiga). Belum diintegrasikan ke app. Lihat `uvcore/archive/handoff.md`.
- **`split/template.html`:** markup UV. Cari `uv-`.

**Catatan:** `09.js`, `10.js`, `14.js`, dan `template.html` terlalu besar untuk diubah lewat konektor. Perubahan di sana hanya lewat git lokal atau patch di `split/patches.json`. Perubahan tampilan yang kecil sebaiknya lewat CSS atau file baru di `app_custom/`.

## 4. Rencana bertahap (urut, dengan persetujuan pengguna)
1. **Proporsi layout:** SELESAI di kode (rasio 0,42 dan 0,69 lewat patch). Tinggal dicek di HP.
2. **Header UV:** SUDAH ADA (`17_uv_header.js`). Urutan View, Select, Image, UV. Belum dicek di HP. Belum sama dengan header acuan (nama gambar, tombol Pin di header).
3. **Toolbar kiri UV:** SUDAH ADA (`14_uv_toolbar.js`), 8 tombol berikon. Belum sama dengan acuan (Cursor, Transform, Annotate, Sample belum ada). Belum dicek di HP.
4. **Header 3D Viewport:** BELUM. View, Select, Add, Object (lihat `STATUS.md`).
5. **Fungsi UV nyata:**
   - Pin, Pack Islands, mode Sisi dan Pulau: sudah ada, tes browser lulus sebagian, belum dicek di HP.
   - Average Islands Scale: sudah ada, belum dites browser.
   - Unwrap: sedang dikerjakan. Port Blender di Node 19 dari 21 chart. Sisa dua chart 83 muka. Integrasi ke app setelah 21 dari 21 dan persetujuan pengguna untuk tes browser. Lihat `docs/references.md` bagian 10.
   - Stitch: BELUM.
   - Perubahan di `09.js` dan `10.js` hanya lewat git lokal atau patch, bertahap, dengan tes browser per fungsi.

## 5. Aturan untuk AI
- Jangan mengarang fungsi UV yang tidak ada di kode. Cek daftar di bagian 2 dan 3.
- Ukuran di bagian 1 adalah perkiraan dari screenshot. Ukur ulang di HP sebelum mengunci angkanya.
- Versi acuan: Blender 3.4.1. Versi lain bisa berbeda.
- Tes browser UV: lihat `archive/handoff-update.md` bagian 5 dan 6.

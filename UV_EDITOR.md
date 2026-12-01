# UV EDITOR: acuan Blender 3.4.1 dan peta kode

Dibuat: Selasa, 01 Desember 2026, sekitar 18:45 WIB. Diperbarui: Selasa, 01 Desember 2026, sekitar 18:50 WIB (temuan proporsi layout). Tujuan: AI berikutnya bisa memahami tampilan acuan dan kode UV tanpa menebak.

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

## 2. Keadaan aplikasi sekarang
- **Layout:** sudah ada area UV di kiri dan 3D di tengah, tapi proporsi dan header belum sama dengan acuan.
- **Proporsi layout ada di `app_main/14.js`, bukan di CSS.** Preset workspace `uv` (baris 421) berisi rasio split:
  - Rasio pertama `ratio: 0.5` memisahkan UV (kiri) dari sisanya.
  - Rasio kedua `ratio: 0.7` memisahkan 3D Viewport dari kolom kanan.
  - Perubahan lewat CSS tidak bisa menimpa ini, karena nilai ini dipasang sebagai flex inline oleh kode.
- **Menu header UV** (View, Select, Image, UV) sudah ditambahkan lewat DOM. Grid tombol UV lama disembunyikan. Logika UV tidak diubah (`app_custom/10_uv_layout.js`).
- **Tombol UV yang sudah ada** (di `template.html`): `uv-preview-canvas`, `uv-fit`, `uv-home`, `uv-sel-all`, `uv-sel-none`, `uv-mode-vert`, `uv-mode-face`, `uv-rot90`, `uv-flip-h`, `uv-flip-v`, `uv-scale-up`, `uv-scale-down`, `uv-stretch`, `uv-sync`, `uv-seam-mark`, `uv-seam-clear`, `uv-bg-input`, `uv-bg-open`, `uv-bg-clear`, `uv-bg-alpha`, `uv-bg-as-tex`.
- **Belum ada:** Unwrap, Pack Islands, Average Islands Scale, mode Edge dan Island, Pin, Stitch, Snap dan Pivot untuk UV, sidebar N-panel, toolbar kiri gaya Blender, dan tab workspace.
- **Hasil uji HP (screenshot sekitar 16:07 WIB, 01 Des 2026):** lebar UV Editor dan 3D Viewport berubah-ubah. Menu menumpuk ke bawah saat panel sempit.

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
- **`split/blocks/app_custom/10_uv_layout.js`:** menu header UV dan penyembunyian grid tombol.
- **`split/template.html`:** markup UV. Cari `uv-`.

**Catatan:** `09.js`, `10.js`, `14.js`, dan `template.html` terlalu besar untuk diubah lewat konektor. Perubahan di sana hanya lewat git lokal atau edit di GitHub oleh pengguna. Perubahan tampilan yang kecil sebaiknya lewat CSS atau file baru di `app_custom/`.

## 4. Rencana bertahap (urut, dengan persetujuan pengguna)
1. **Proporsi layout** (langkah kecil di `14.js`, baris 421, hanya lewat git lokal atau edit di GitHub):
   - Rasio pertama `0.5` menjadi `0.42` (UV sekitar 42%).
   - Rasio kedua `0.7` menjadi `0.69` (3D sekitar 40% dari sisa 58%).
   - Sesudah itu, ukur di HP. Jika geser garis pemisah dilakukan pengguna, nilai itu menggantikan preset.
2. **Header UV:** urutan dan ikon sesuai acuan (View, Image, nama gambar, Pin, lalu baris mode seleksi). Lewat DOM di `10_uv_layout.js`.
3. **Toolbar kiri UV:** Select, Cursor, Move, Rotate, Scale, Transform, Annotate, Sample. Pakai tombol yang sudah ada (`uv-rot90`, `uv-scale-up`, dst.) jika fungsinya sama.
4. **Header 3D Viewport:** View, Select, Add, Object (lihat `STATUS.md`).
5. **Fungsi UV nyata** (Unwrap, Pack, Average, Pin, Stitch, mode Island): perubahan di `09.js` dan `10.js`, hanya lewat git lokal, bertahap, dengan tes browser per fungsi.

## 5. Aturan untuk AI
- Jangan mengarang fungsi UV yang tidak ada di kode. Cek daftar di bagian 2.
- Ukuran di bagian 1 adalah perkiraan dari screenshot. Ukur ulang di HP sebelum mengunci angkanya.
- Versi acuan: Blender 3.4.1. Versi lain bisa berbeda.
- Tes browser UV: lihat `HANDOFF_UPDATE.md` bagian 5 dan 6.

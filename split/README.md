# Blender Studio: sumber terpecah (basis = blender_studio_v27 upload 1125c4ab)

## Cara kerja
- `template.html`: kerangka HTML. Setiap `@@BLOCK nama@@` diganti isi folder `blocks/nama/`.
- `blocks/<nama>/NN.js|css`: potongan kode. Digabung berurutan (01, 02, ...).
- `build.py`: menggabung semuanya menjadi SATU file HTML (tetap satu file untuk dikirim ke HP).
- **Build HTML sekarang otomatis** oleh GitHub Actions (`.github/workflows/build-html.yml`) setiap ada perubahan di folder ini. Tes Node dijalankan dulu. Kalau gagal, tidak ada yang dikomit. Jangan build manual.

Perintah build (dari folder ini), hanya untuk pengecekan lokal:
    python3 build.py ../out/blender_studio.html
    python3 ../mkdbg.py        # (opsional) buat dbg.html untuk tes

Verifikasi asal (harus identik dengan upload):
    python3 build.py /tmp/x.html && cmp /tmp/x.html /mnt/user-data/uploads/1125c4ab-blender_studio_v27.html

## Blok
- `app_*`: KODE APLIKASI. Boleh diedit.
  - `app_css_main`, `app_css_extra`: CSS.
  - `app_polylib`: model polygon (PolyLib).
  - `app_main/01..14.js`: logika utama (viewport, shading, kamera, render, dll). Daftar fungsi per potongan ada di `INDEX.txt`.
  - `app_custom/`: fitur tambahan (Bridge, panel operasi, menu Edge Ctrl+E).
- `vendor_*`: PUSTAKA PIHAK KETIGA (Three.js addons: OrbitControls, TransformControls, GLTFLoader, ColladaLoader, GLTFExporter, dll). JANGAN dibaca atau diedit kecuali benar-benar perlu. Ini sumber utama pemborosan token.

## Aturan
- Baca `INDEX.txt` dulu untuk mencari fungsi, lalu buka hanya potongan yang relevan (offset/limit).
- Tes yang tersedia di `tests/`: `bridge_edge_test.js` (7 kasus) dan `bridge_merge_test.js` (13 kasus), dijalankan dengan Node dan otomatis oleh workflow.
- Perubahan kecil di `app_main`: cukup edit potongan terkait. Jangan menggabung ulang potongan menjadi satu file di sesi kerja.
- Setelah tes sentuhan di HP oleh pengguna, status fitur dicatat di `HANDOFF_UPDATE.md` bagian 10.

## Panel opsi operator (modular)
- File: `app_custom/00_oplast.js` (`window.OpLastPanel`). Dipakai untuk panel "Adjust Last Operation" di pojok kiri bawah, gaya Blender.
- Cara menambah operator baru: `OpLastPanel.register({ id, title, stateKey, defaults, fields })`, lalu `OpLastPanel.open({ id, rerun(opts), isValid() })` saat operator dijalankan. Contoh lengkap ada di komentar paling atas `00_oplast.js`.
- Contoh pemakaian: `app_custom/03_bridge_panel.js` (Bridge Edge Loops).
- Tipe field: int, float, bool, enum. Field tampil sesuai urutan di `fields`.

## Bar tombol keyboard (app_keys/01.js)
- Tombol dikelompokkan otomatis: Huruf, Kombinasi, Angka, F-Key, Lainnya.
- Menu "Atur" untuk menampilkan atau menyembunyikan tombol. Pilihan disimpan di browser (kunci `studio.keys.v2`).
- Tombol tambahan: `StudioKeys.register({ id, label, key, mods, title, hiddenByDefault })` atau `action(mods)`.
- Home, Ctrl+C, dan Ctrl+V hanya bekerja di timeline, jadi `hiddenByDefault: true`.

- Contoh panel lain: `app_custom/06_move_panel.js` (Move, Object Mode, satu objek; hook ke `window.studio.gizmo`).

## UV: dua mode unwrap (menu UV > Unwrap / Unwrap (Core))
- `app_custom/20_uv_unwrap.js`: mode **Unwrap** lama (default). Jangan diubah tanpa tes.
- `app_custom/22_uv_core.js`: mode **Unwrap (Core)**. Berisi port Node `tests/uv_blender_compare/uvcore/core.js` (salinan) dan penghubung ke model (`uvCoreUnwrap`). Ditambahkan 03 Des 2026 (commit `eec3949`). Dipakai di HP dan dinilai enak pada model Rok. Belum diuji pada model lain.
- Kalau `core.js` di `tests/uv_blender_compare/uvcore/` diubah, salin ulang ke `22_uv_core.js` (ganti isi bagian port, pertahankan header dan penghubung). Lihat `tests/uv_blender_compare/uvcore/HANDOFF.md`.

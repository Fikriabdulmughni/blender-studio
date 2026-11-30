# Blender Studio: sumber terpecah (basis = blender_studio_v27 upload 1125c4ab)

## Cara kerja
- `template.html`: kerangka HTML. Setiap `@@BLOCK nama@@` diganti isi folder `blocks/nama/`.
- `blocks/<nama>/NN.js|css`: potongan kode. Digabung berurutan (01, 02, ...).
- `build.py`: menggabung semuanya menjadi SATU file HTML (tetap satu file untuk dikirim ke HP).

Perintah build (dari folder ini):
    python3 build.py ../out/blender_studio.html
    python3 ../mkdbg.py        # (opsional) buat dbg.html untuk tes

Verifikasi asal (harus identik dengan upload):
    python3 build.py /tmp/x.html && cmp /tmp/x.html /mnt/user-data/uploads/1125c4ab-blender_studio_v27.html

## Blok
- `app_*`: KODE APLIKASI. Boleh diedit.
  - `app_css_main`, `app_css_extra`: CSS.
  - `app_polylib`: model polygon (PolyLib).
  - `app_main/01..14.js`: logika utama (viewport, shading, kamera, render, dll). Daftar fungsi per potongan ada di `INDEX.txt`.
- `vendor_*`: PUSTAKA PIHAK KETIGA (Three.js addons: OrbitControls, TransformControls, GLTFLoader, ColladaLoader, GLTFExporter, dll). JANGAN dibaca atau diedit kecuali benar-benar perlu. Ini sumber utama pemborosan token.

## Aturan
- Baca `INDEX.txt` dulu untuk mencari fungsi, lalu buka hanya potongan yang relevan (offset/limit).
- Setelah edit, jalankan build, lalu tes: solid_ui_test.py (8/8), modstack_ui_test.py (13/13), subdiv_ui_test.py (12/12).
- Perubahan kecil di `app_main`: cukup edit potongan terkait. Jangan menggabung ulang potongan menjadi satu file di sesi kerja.

# Gambar dari UV Editor tidak tampil di model

- **Tanggal:** 2026-12-03
- **Status:** belum diperbaiki

## Gejala
Gambar dipasang dari panel UV Editor. Gambar memang muncul di area UV, tetapi model di mode Material Preview tetap tanpa tekstur gambar.

## Penyebab (dugaan kuat, belum dikonfirmasi di browser)
Panel UV Editor punya dua tombol berbeda di `split/template.html` (sekitar baris 325 dan 327):
- **Open Image** (`uv-bg-open`): hanya memuat gambar sebagai latar referensi UV (`uvEd.bg`). Tidak mengubah material model.
- **Use as Texture** (`uv-bg-as-tex`): baru memanggil `applyImageDataUrlToObject` di `split/blocks/app_main/09.js`, yang memasang tekstur ke `obj.pbrMaterial.map`.

Jika pengguna memakai Open Image, gambar tampil di UV tetapi tidak pernah menjadi tekstur model. Itu cocok dengan gejalanya.

Lokasi kode: `split/blocks/app_main/10.js`, fungsi `bindUVImage` (sekitar baris 124 sampai 141).

## Bukti
- Baca `bindUVImage` di `10.js`: handler `uv-bg-open` hanya mengisi `uvEd.bg` dan memanggil `drawUVPreview()`.
- Baca `applyImageDataUrlToObject` di `09.js`: satu-satunya tempat yang mengisi `pbrMaterial.map` dari gambar yang dipilih pengguna.
- Verifikasi yang belum dilakukan: di browser, pilih "Use as Texture", lalu cek apakah `obj.pbrMaterial.map` terisi dan model tampil bergambar di Material Preview.

## Sudah dicoba
- Telusuri penggantian material: `toPhysical` di `10.js` (sekitar baris 735 sampai 751) sudah menyalin `map`, jadi bukan penyebab.
- Telusuri `setActiveSlot` di `02.js` (sekitar baris 749) dan `applyShadingToObject`. Tidak ada yang menghapus `map`, jadi bukan penyebab.

## Langkah berikutnya
Konfirmasi tombol mana yang dipakai pengguna. Kalau Open Image, perbaikan adalah membuat perilakunya jelas atau menghubungkannya ke material, sesuai keputusan pengguna. Kalau Use as Texture dan tetap gagal, uji di browser apakah `pbrMaterial.map` terisi lalu telusuri lebih lanjut.

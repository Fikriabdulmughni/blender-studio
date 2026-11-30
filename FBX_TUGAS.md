# TUGAS: Rig FBX seperti Blender (baca ini sebelum menyentuh 08.js)

Dibuat 02 Des 2026. Keputusan dari pengguna: **ekspor FBX harus menulis setiap tulang sebagai Cluster, termasuk tulang tanpa bobot, seperti Blender.**

## Status terbaru
- **Patch sementara sudah ada di `split/build.py`** (commit `18060ad`). Saat build, teks `if (!jo || !uidById.has(jo.id) || perJoint[j].idx.length === 0) return;` diganti jadi `if (!jo || !uidById.has(jo.id)) return;`. Kalau teks itu tidak tepat sekali, build berhenti.
- **`blender_studio.html` di repo belum berubah.** Patch baru berlaku setelah `build.py` dijalankan. Itu butuh PC dengan Python, atau sesi yang bisa menjalankan build.
- **`08.js` belum diubah.** Perubahan permanen seharusnya ditulis langsung di `08.js`. Setelah itu, patch di `build.py` harus dihapus supaya tidak tergandakan.
- **Belum diketahui apakah Cluster kosong valid** untuk FBXLoader dan Blender. Itu hanya bisa dipastikan lewat tes round-trip, dan tes itu butuh izin pengguna.

## Temuan sebelumnya (tetap berlaku)
- Override dari `app_custom` **tidak bisa dipakai.** Di `split/template.html`, `app_main` dan `app_keys` berada dalam satu IIFE, sedangkan `app_custom` adalah `<script>` terpisah di scope global. Tombol Export memanggil `exportFBX` di scope `app_main`.
- Perubahan permanen hanya lewat `08.js`. File ini sekitar 58 KB, dan konektor GitHub hanya bisa menulis file utuh. Blok fzstd di dalamnya minified dengan baris yang sangat panjang, jadi penulisan ulang berisiko merusak aplikasi.

## Masalah
Di `exportFBX` (`08.js`), tulang tanpa bobot dilewati, sehingga tidak tertulis di FBX dan hilang saat round-trip.

Kode asli (di dalam `sk.jointObjs.forEach((jo, j) => { ... })`, blok `if (o.skin)`):

```js
if (!jo || !uidById.has(jo.id) || perJoint[j].idx.length === 0) return;
```

## Perubahan yang diusulkan
1. Hapus `|| perJoint[j].idx.length === 0`, jadi baris menjadi `if (!jo || !uidById.has(jo.id)) return;`. Tulang yang tidak ikut diekspor (`uidById`) tetap dilewati.
2. Setelah itu, `Indexes` dan `Weights` untuk Cluster tanpa bobot menjadi `*0` dengan `a:` kosong. **Ini belum pasti valid.** Kalau tes gagal, alternatifnya: hapus blok `Indexes` dan `Weights` untuk Cluster kosong.

`Transform` dan `TransformLink` tetap diisi seperti biasa.

## Cara permanen (pilih salah satu)
- **Lewat editor GitHub di browser:** ubah baris di `08.js` dan commit. Setelah itu, hapus patch di `build.py`.
- **Lewat konektor:** tulis ulang seluruh `08.js`. Hanya kalau kuota cukup dan sudah ada tes.

## Verifikasi (butuh izin pengguna dulu)
1. Scene dengan armature dan mesh ber-skin yang punya tulang tanpa bobot.
2. Ekspor FBX dari app.
3. Impor FBX itu lagi.
4. Bandingkan jumlah tulang sebelum dan sesudah. Tulang tanpa bobot harus tetap ada.
5. Tidak ada error di konsol browser.

Tanyakan izin pengguna sebelum menjalankan tes.

## Langkah kerja untuk sesi berikutnya
1. Jalankan build (`cd split && python3 build.py ../blender_studio.html`). Patch harus berjalan tanpa error. Kalau muncul pesan "patch tidak cocok", berarti `08.js` sudah berubah dan patch perlu diperiksa.
2. Setelah tes disetujui dan hasilnya jelas, lakukan perubahan permanen di `08.js`, hapus patch di `build.py`, lalu commit.
3. Perbarui bagian 10 `HANDOFF_UPDATE.md` dan `PROMPT_SESI_BERIKUTNYA.md` di commit yang sama.

## Jangan dilakukan
- Jangan menebak format `Indexes` kosong tanpa tes.
- Jangan membuat override di `app_custom` untuk `exportFBX`. Sudah terbukti tidak berlaku.
- Jangan menulis ulang `08.js` sebagian.
- Jangan jalankan tes tanpa izin pengguna.

# TUGAS: Rig FBX seperti Blender (baca ini sebelum menyentuh 08.js)

Dibuat 02 Des 2026. Keputusan dari pengguna: **ekspor FBX harus menulis setiap tulang sebagai Cluster, termasuk tulang tanpa bobot, seperti Blender.**

## Temuan terbaru (checkpoint, sesi terakhir)
- **Override dari `app_custom` TIDAK BISA dipakai.** Di `split/template.html`, `app_main` dan `app_keys` berada dalam satu IIFE, sedangkan `app_custom` adalah `<script>` terpisah di scope global. Tombol Export memanggil `exportFBX` di scope `app_main`, jadi override di `app_custom` tidak akan menggantikannya.
- **Satu-satunya jalan: ubah `exportFBX` langsung di `split/blocks/app_main/08.js`.** File ini sekitar 58 KB. Konektor GitHub hanya bisa menulis file utuh, dan file itu berisi blok fzstd minified yang satu barisnya sangat panjang. Penulisan ulang manual berisiko salah ketik.
- Jadi perubahan paling aman dilakukan lewat editor GitHub di browser, hanya satu baris.

## Masalah
Di `exportFBX` (`08.js`), tulang tanpa bobot dilewati, sehingga tidak tertulis di FBX dan hilang saat round-trip.

Kode sekarang (di dalam `sk.jointObjs.forEach((jo, j) => { ... })`, blok `if (o.skin)`):

```js
if (!jo || !uidById.has(jo.id) || perJoint[j].idx.length === 0) return;
```

## Perubahan yang diusulkan
1. **Syarat pelewatan:** hapus `|| perJoint[j].idx.length === 0`, sehingga baris menjadi:
   ```js
   if (!jo || !uidById.has(jo.id)) return;
   ```
   Tulang yang tidak ikut diekspor (`uidById`) tetap dilewati.

2. **Cluster tanpa bobot:** setelah perubahan pertama, `cl.idx` bisa kosong. Bagian `Indexes` dan `Weights` akan menjadi `*0` dengan `a:` kosong. **Ini belum pasti valid untuk FBXLoader atau Blender.** Cek lewat tes round-trip. Kalau tidak valid, alternatifnya: hapus blok `Indexes` dan `Weights` untuk Cluster kosong, lalu tes lagi.

`Transform` dan `TransformLink` tetap diisi seperti biasa.

## Cara mengubah (pilih salah satu)
- **Manual lewat browser (paling aman):** buka `08.js` di GitHub, klik pensil, cari `perJoint[j].idx.length === 0`, hapus bagian itu, lalu commit dengan pesan "Rig FBX: tulang tanpa bobot ditulis sebagai Cluster (seperti Blender)".
- **Lewat konektor (berisiko):** tulis ulang seluruh `08.js`. Jangan dilakukan kalau kuota sudah menipis.

## Verifikasi (butuh izin pengguna dulu)
Tes round-trip FBX belum ada di repo. Yang perlu dicek:
1. Scene dengan armature dan mesh ber-skin yang punya tulang tanpa bobot.
2. Ekspor FBX dari app.
3. Impor FBX itu lagi.
4. Bandingkan jumlah tulang sebelum dan sesudah. Tulang tanpa bobot harus tetap ada.
5. Tidak ada error di konsol browser.

Tanyakan izin pengguna sebelum menjalankan tes.

## Langkah kerja setelah perubahan
1. Build: `cd split && python3 build.py ../blender_studio.html`. Cek md5 dan ukuran, bandingkan dengan `a0239714adfa1383c4c6aa026d483818` (sebelum perubahan).
2. Commit dan push. Perbarui bagian 10 `HANDOFF_UPDATE.md` dan `PROMPT_SESI_BERIKUTNYA.md` di commit yang sama.

## Jangan dilakukan
- Jangan menebak format `Indexes` kosong tanpa tes.
- Jangan membuat override di `app_custom` untuk `exportFBX`. Sudah terbukti tidak berlaku.
- Jangan menulis ulang `08.js` sebagian.
- Jangan jalankan tes tanpa izin pengguna.

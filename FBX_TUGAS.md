# TUGAS: Rig FBX seperti Blender (baca ini sebelum menyentuh 08.js)

Dibuat 02 Des 2026 oleh sesi sebelumnya. Keputusan dari pengguna: **ekspor FBX harus menulis setiap tulang sebagai Cluster, termasuk tulang tanpa bobot, seperti Blender.**

## Masalah
Di `exportFBX` (`split/blocks/app_main/08.js`), tulang tanpa bobot dilewati, sehingga tidak tertulis di FBX dan hilang saat round-trip.

Kode sekarang (pada `sk.jointObjs.forEach((jo, j) => { ... })` di dalam blok `if (o.skin)`):

```js
if (!jo || !uidById.has(jo.id) || perJoint[j].idx.length === 0) return;
```

## Perubahan yang diusulkan (dua bagian)
1. **Syarat pelewatan:** hapus `|| perJoint[j].idx.length === 0`, sehingga baris menjadi:
   ```js
   if (!jo || !uidById.has(jo.id)) return;
   ```
   Tulang yang tidak ada di `uidById` (tidak ikut diekspor) tetap dilewati.

2. **Cluster tanpa bobot:** blok `Indexes` dan `Weights` di string Cluster sekarang ditulis dengan `*${cl.idx.length}` dan `a: ${cl.idx.join(',')}`. Kalau `cl.idx` kosong, hasilnya `*0` dengan `a:` kosong. **Ini belum pasti valid untuk FBXLoader atau Blender.** Verifikasi lewat tes round-trip. Kalau tidak valid, pilihan lain: tulis `Indexes` dan `Weights` dihapus sama sekali untuk Cluster kosong, lalu cek lagi.

`Transform` dan `TransformLink` tetap diisi seperti biasa.

## Hambatan yang sudah diketahui
- `08.js` berukuran sekitar 58 KB. Konektor GitHub hanya bisa menulis file utuh, jadi perubahan ini harus lewat penulisan ulang seluruh file. Tidak aman dilakukan di sesi dengan kuota sedikit.
- Override dari `app_custom/` kemungkinan tidak berlaku, karena `app_custom` mungkin berada di scope berbeda. Blok `app_custom/01.js` mengakses fungsi aplikasi lewat `window.studio`. Jangan pakai jalur ini tanpa verifikasi.
- Belum diketahui apakah `FBXLoader` membangun ulang tulang dari Cluster kosong saat impor. Hanya bisa dipastikan lewat tes.

## Cara verifikasi (butuh izin pengguna dulu)
Tes round-trip FBX belum ada di repo. Yang perlu dicek:
1. Buat scene dengan armature dan satu mesh ber-skin yang punya tulang tanpa bobot. Bisa juga dengan memakai file FBX yang sudah ada.
2. Ekspor FBX dari app.
3. Impor FBX itu lagi.
4. Bandingkan jumlah tulang sebelum dan sesudah. Tulang tanpa bobot harus tetap ada.
5. Cek juga bahwa tidak ada error atau peringatan di konsol browser.

Perkiraan biaya: beberapa kali klik di HP atau satu skrip Playwright. Tanyakan dulu ke pengguna.

## Langkah kerja untuk AI berikutnya
1. Baca `split/blocks/app_main/08.js` utuh. Cek ukuran (sekitar 58 KB) dan bagian awal serta akhirnya.
2. Terapkan dua perubahan di atas. Jangan ubah bagian lain.
3. Build: `cd split && python3 build.py ../blender_studio.html`. Cek md5 dan ukuran, lalu bandingkan dengan `a0239714adfa1383c4c6aa026d483818` (sebelum perubahan).
4. Commit dan push. Pesan commit: "Rig FBX: tulang tanpa bobot ditulis sebagai Cluster (seperti Blender)".
5. Perbarui bagian 10 `HANDOFF_UPDATE.md` dan `PROMPT_SESI_BERIKUTNYA.md` di commit yang sama.
6. Tanyakan ke pengguna apakah boleh menjalankan tes round-trip FBX.

## Jangan dilakukan
- Jangan menebak format `Indexes` kosong tanpa tes.
- Jangan membuat override di `app_custom` tanpa memastikan scope-nya.
- Jangan menulis ulang `08.js` sebagian. Konektor tidak mendukung itu.
- Jangan jalankan tes tanpa izin pengguna.

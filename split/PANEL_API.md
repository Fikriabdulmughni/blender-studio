# API panel area (AreaPanels)

Modul: `split/blocks/app_custom/12_area_panels.js` (`window.AreaPanels`, versi 1).

Tujuan: modul lain, termasuk AI, bisa menambah panel baru dan mengatur isinya tanpa mengubah `app_main`.

## Pemakaian

```js
AreaPanels.register('panel-saya', {
  label: 'Panel Saya',                  // nama di daftar (tampil di menu setelah integrasi)
  mount(el) { el.innerHTML = '<p>Halo</p>'; },  // isi panel, dipanggil saat dibuka
  unmount(el) { /* opsional: bersih-bersih */ }
});

AreaPanels.mount('panel-saya', document.getElementById('wadah')); // tampilkan
AreaPanels.unmount('panel-saya');   // lepas dari tampilan, pendaftaran tetap
AreaPanels.dispose('panel-saya');   // lepas dan hapus pendaftaran
AreaPanels.list();                  // [{id, label}]
AreaPanels.get('panel-saya');       // {id, label, mounted} atau null
```

## Aturan
- `id`: huruf kecil, angka, `-` atau `_`, maksimal 40 karakter. Tidak boleh spasi.
- `mount(el)` wajib berupa fungsi. Panel boleh diisi bebas di dalam `el` (ukuran `el` mengikuti wadahnya).
- Error di `mount` tidak menghentikan aplikasi: pesan kecil "Panel gagal: ..." muncul di dalam panel, dan error dicatat di konsol.
- Mendaftar ulang id yang sama akan melepas tampilan lama lebih dulu, lalu mengganti definisinya.
- Modul yang menambah panel sebaiknya memanggil `register` saat dimuat, dan tidak mengubah elemen di luar `el`.

## Integrasi menu (belum aktif)
Panel yang terdaftar belum muncul di menu pilihan area (dropdown jenis area). Itu butuh satu baris di `split/blocks/app_main/14.js`, di dekat definisi `AREA_TYPES` (sekitar baris 399): gabungkan `AreaPanels.areaTypeEntries()` ke `AREA_TYPES` saat menu dibuat. Karena `14.js` terlalu besar untuk diubah lewat konektor, perubahan ini dilakukan lewat git (lihat `HANDOFF_UPDATE.md` bagian 6).

Sampai integrasi itu ada, panel tetap bisa dipakai dengan memanggil `AreaPanels.mount(...)` ke elemen mana pun di halaman.

## Contoh uji singkat (tanpa tes otomatis)
Di konsol browser:
```js
AreaPanels.register('uji', { label: 'Uji', mount(el) { el.textContent = 'Halo dari panel uji'; } });
AreaPanels.mount('uji', document.body);
```

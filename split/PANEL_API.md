# API panel area (AreaPanels)

Modul: `split/blocks/app_custom/12_area_panels.js` (`window.AreaPanels`, versi 2).

Tujuan: modul lain, termasuk AI, bisa menambah panel baru dan mengatur isinya tanpa mengubah `app_main`.

## Pemakaian

```js
AreaPanels.register('panel-saya', {
  label: 'Panel Saya',                          // nama di daftar dan di menu pilihan area
  mount(el) { el.innerHTML = '<p>Halo</p>'; },  // isi panel, dipanggil sekali saat pertama dipakai
  unmount(el) { /* opsional: bersih-bersih */ }
});

AreaPanels.mount('panel-saya', document.getElementById('wadah')); // tampilkan di elemen mana pun
AreaPanels.unmount('panel-saya');   // lepas dari tampilan, isi dan pendaftaran tetap
AreaPanels.dispose('panel-saya');   // lepas dan hapus pendaftaran
AreaPanels.list();                  // [{id, label}]
AreaPanels.get('panel-saya');       // {id, label, mounted} atau null
```

## Aturan
- `id`: huruf kecil, angka, `-` atau `_`, maksimal 40 karakter. Tidak boleh spasi.
- `mount(el)` wajib berupa fungsi. Isinya dibangun sekali, saat panel pertama kali dipakai. Ukuran `el` mengikuti wadahnya.
- Setiap panel punya satu wadah tetap. Wadah ini aman dipindah-pindah oleh sistem area.
- Error di `mount` tidak menghentikan aplikasi: pesan kecil "Panel gagal: ..." muncul di dalam panel, dan error dicatat di konsol.
- Mendaftar ulang id yang sama akan melepas panel lama lebih dulu, lalu mengganti definisinya.
- Modul yang menambah panel sebaiknya memanggil `register` saat dimuat.

## Integrasi menu area (butuh satu baris di app_main/14.js)
Panel yang terdaftar muncul di menu pilihan area setelah satu baris ini ditambahkan di `split/blocks/app_main/14.js`, tepat setelah blok `Object.assign(AREA_TYPES, { seqEdit: ... seqSide: ... });` (sekitar baris 414, sebelum `const AREA_HIDEABLE_RIGHT`):

```js
      if (window.AreaPanels) Object.assign(AREA_TYPES, window.AreaPanels.areaTypeEntries()); // panel AreaPanels di menu area
```

Karena `14.js` terlalu besar untuk konektor, baris ini dimasukkan lewat git dari perangkat yang punya kredensial. Build dengan baris ini sudah dicek sintaksnya.

Batasan: daftar menu dibuat sekali saat aplikasi dimuat. Panel yang didaftarkan SETELAH aplikasi siap tidak muncul di menu sampai halaman dibuka ulang. Panel itu tetap bisa dipakai lewat `AreaPanels.mount(...)`.

## Contoh uji singkat (tanpa tes otomatis)
Di konsol browser:
```js
AreaPanels.register('uji', { label: 'Uji', mount(el) { el.textContent = 'Halo dari panel uji'; } });
AreaPanels.mount('uji', document.body);
```

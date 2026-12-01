# RIWAYAT PERUBAHAN

Catatan perubahan per commit, dari yang terbaru. Setiap commit yang mengubah repo menambah satu baris di sini, dengan hari, tanggal, tahun, dan jam (WIB). Status fitur ada di `STATUS.md`. Sumber kebenaran commit adalah `git log`. Jam yang tidak tercatat di pesan commit ditulis "jam tidak tercatat".

## Selasa, 01 Desember 2026

### UV Editing
- 18:50 WIB (`6401ce8`): `UV_EDITOR.md` diperbarui. Proporsi layout UV ternyata ada di `app_main/14.js` (preset workspace `uv`, baris 421), bukan di CSS. Langkah aman untuk mengubahnya dicatat (rasio 0.5 ke 0.42, rasio 0.7 ke 0.69). Belum diubah.
- 18:46 WIB (`ca04427`): `RIWAYAT.md` mencatat `UV_EDITOR.md`.
- 18:45 WIB (`10ff205`): `UV_EDITOR.md` dibuat. Berisi acuan layout dan menu dari screenshot Blender 3.4.1, keadaan aplikasi sekarang, peta kode UV, dan rencana bertahap. Belum ada perubahan kode UV.

### Dokumen dan prompt
- 18:40 WIB (`140db85`): riwayat tampilan (layout, area, header, UV, panel) dilengkapi dari git log.
- 18:31 WIB (`63b2891`): catatan konfirmasi header Outliner ditambahkan.
- 18:30 WIB (`7e3c0e6`): `STATUS.md` diperbarui. Header Outliner (tombol +Parent, Unparent, CTRL disembunyikan) dikonfirmasi pengguna di HP: tombol sudah tidak terlihat.
- 18:21 WIB (`8bc73c0`): catatan perubahan handoff ditambahkan.
- 18:20 WIB (`6c77374`): bagian 10 `HANDOFF_UPDATE.md` diganti penunjuk ke `STATUS.md` dan `RIWAYAT.md`. Ringkasan pekerjaan tampilan dari sesi sebelumnya sudah dipindah ke bagian ini.
- 18:12 WIB (`daf91b1`): prompt dirampingkan. Status dan riwayat pindah ke `STATUS.md` dan `RIWAYAT.md`.
- 18:11 WIB (`d3cfd79`): `RIWAYAT.md` dibuat.
- 18:10 WIB (`3e53061`): `STATUS.md` dibuat.
- 18:05 WIB (`e24b0e0`): prompt diperbarui. HEAD ke `bff3024`. Patch FBX diverifikasi permanen di `08.js`.
- 18:00 WIB (`55e9e71`): tombol +Parent, Unparent, dan CTRL disembunyikan dari header Outliner lewat CSS.

### Tampilan dan antarmuka (layout, area, header, UV, panel)
- 17:42 WIB (`41de980`): header Outliner digeser (`13_outliner_header.js`). Layout dari pengguna (`1caead6`) dan kejadian New Scene dicatat.
- 17:39 WIB (`1caead6`, dari pengguna): layout Layout, timeline tipis (ratio 0.87), viewport lebih lebar (ratio 0.82). Dikonfirmasi lewat screenshot.
- 17:23 WIB (`d18302d`): status diperbarui. Update `14.js` oleh pengguna (`88d8987`) lulus build. Area resize dikonfirmasi nyaman di HP (17:20 WIB).
- 17:03 WIB (`f253101`): AreaPanels v2 (wadah tetap per panel, `el()` tidak lagi null). Dokumentasi `split/PANEL_API.md` dan baris integrasi menu untuk `14.js` ditulis. Tes logika Node 7 cek lulus.
- 16:55 WIB (`a7ed0b2`, `c879fa1`): tes AreaPanels versi 1 (10 cek) lulus. Area resize desktop lulus.
- 16:52 WIB (`e3c1e5f`, `6d30982`): API panel area (`AreaPanels`) sebagai modul `app_custom/12_area_panels.js`, dengan dokumentasi `split/PANEL_API.md`.
- 16:37 WIB (`2e18b3c`): area resize tahap 1. Garis pemisah 14 px terlihat (`app_custom/11_area_resize.js`).
- 16:22 WIB (`48686aa`): catatan sesi di bagian 10 `HANDOFF_UPDATE.md` (tanpa perubahan kode).
- Sekitar 16:07 WIB (`2927bd8`): tata letak UV Editing mirip Blender (menu header View, Select, Image, UV; grid tombol UV disembunyikan, `app_custom/10_uv_layout.js`). Hasil uji HP dari screenshot: lebar UV Editor dan 3D Viewport masih berubah-ubah, menu menumpuk saat panel sempit.
- Jam tidak tercatat (`ce6f55f`): tombol Bridge melayang dihapus. Menu Edge (Ctrl+E) ditambahkan dengan Bridge Edge Loops (`app_custom/04_edge_menu.js`).
- Jam tidak tercatat (`0788f7b`): bar keyboard dikelompokkan otomatis (Huruf, Kombinasi, Angka, F-Key, Lainnya), ada menu Atur. Home dan Ctrl+C/V disembunyikan secara default (`app_keys/01.js`).
- Jam tidak tercatat (`2445ab6`): tombol H (sembunyikan objek terpilih di Object Mode) dan Alt+H (tampilkan semua), memakai tombol mata outliner (`09_hide_key.js`).
- Jam tidak tercatat (`6807461`, `2045e45`, `c81e8b6`, `32f41d9`, `206270e`, `41760ff`): panel Adjust Last Operation modular (`00_oplast.js`) untuk Move, Rotate, Scale, dan Select. Panel bisa diseret, posisi dan nilai terakhir disimpan di browser. F9 membuka dan menutup panel.

### Tes dan lainnya yang berkaitan
- Sekitar siang (`7ba4801`, `12e12a1`): tes browser Safe Areas dan Show Sensor di Camera View, 14 cek lolos (build `dc570d1`).
- Commit build otomatis (`bot`) tidak ditulis satu per satu di sini. Lihat `git log`.

## Sesi sebelumnya (01 Desember 2026, pagi)
- Rig FBX diuji dengan `rok_smk_v16.glb`: 144 armature jadi 48, 160 objek jadi 64. Perbaikan permanen di `08.js`.
- Tombol Bridge di HP, tombol P di bar keyboard, Merge dan Merge Factor selesai dan diuji.

## Catatan
- Waktu yang tertulis "UTC" dikonversi dari waktu commit GitHub (UTC+0). WIB = UTC+7.
- Jam yang tertulis "perkiraan" atau "sekitar" tidak pasti. Jam pastinya tidak tercatat.
- Baris lama yang tidak punya jam hanya menyebut tanggal. Jangan diubah.

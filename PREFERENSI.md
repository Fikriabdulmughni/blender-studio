# PREFERENSI: daftar pengaturan (rencana)

Dibuat: Selasa, 01 Desember 2026. Diperbarui: Selasa, 01 Desember 2026 (struktur modular).
Status keseluruhan: **sebagian sudah ada, sisanya rencana.** Baca dulu sebelum menambah pengaturan apa pun.

Susunan kategori mengikuti jendela Preferences di Blender 5.0 (Interface, Themes, Viewport, Editing, Animation, Input, Navigation, Keymap, System, Save & Load, File Paths, Experimental). Kategori yang tidak relevan untuk aplikasi web ini (Add-ons, Extensions, Lights) tidak dimasukkan.

Keterangan status:
- **Ada**: sudah berfungsi di kode saat ini.
- **Rencana**: belum dikerjakan, nilai default sudah ditentukan.
- **Usul**: ide baru dari saya, belum disetujui.

## Daftar isi
1. [Cara kerja (modular)](#1-cara-kerja-modular)
2. [Interface](#2-interface)
3. [Themes](#3-themes)
4. [Viewport](#4-viewport)
5. [Editing](#5-editing)
6. [Animation](#6-animation)
7. [Input](#7-input)
8. [Navigation](#8-navigation)
9. [Keymap](#9-keymap)
10. [System](#10-system)
11. [Save & Load](#11-save--load)
12. [File Paths](#12-file-paths)
13. [Experimental](#13-experimental)
14. [Aturan menambah pengaturan](#14-aturan-menambah-pengaturan)

## 1. Cara kerja (modular)
Setiap kategori adalah satu file kecil. Menambah pengaturan baru cukup dengan membuat file baru, tanpa menyentuh file lain.

- Folder: `split/blocks/app_custom/prefs/`.
- Nama file: `NN_nama.js`. `NN` menentukan urutan tampil dan urutan penggabungan.
- Inti sistem: `00_core.js`. Isinya registry, penyimpanan, dan pembangun jendela. Harus paling depan.
- `build.py` menggabung file dalam satu folder sesuai urutan nama. Jadi file baru di folder ini otomatis ikut ke HTML, tanpa edit `template.html`.
- Penyimpanan memakai `localStorage` dengan kunci `studio.prefs.v1`, satu objek JSON. Nilai yang tidak ada atau rusak dipakai dari default.

Contoh satu pengaturan (akan ditulis di file kategori):

```js
Prefs.category({ id: 'interface', title: 'Interface', order: 10 });
Prefs.add({
  id: 'interface.toolbarIcon',
  category: 'interface',
  type: 'choice',
  label: 'Ukuran ikon toolbar UV',
  options: [['kecil', 28], ['sedang', 36], ['besar', 44]],
  default: 36,
  apply: (v) => document.querySelectorAll('#uv-toolbar button').forEach(b => {
    b.style.width = b.style.height = v + 'px';
  })
});
```

Tipe yang direncanakan: `bool` (on/off), `range` (min, max, step), `choice` (daftar pilihan), `color` (warna), `action` (tombol, tanpa nilai).

Aturan inti:
- `Prefs.get(id)` mengembalikan nilai tersimpan, atau default.
- `Prefs.set(id, nilai)` menyimpan lalu memanggil `apply(nilai)`. Error di `apply` ditangkap, jangan sampai menghentikan app.
- Saat aplikasi dibuka, semua `apply` dipanggil dengan nilai tersimpan. Elemen yang belum ada dilewati.
- Jendela Preferences dibangun otomatis dari registry, dikelompokkan per kategori sesuai `order`.

Rencana file (satu file per kategori, dibuat saat kategori itu mulai dikerjakan):

| File | Isi |
|---|---|
| `00_core.js` | Registry, penyimpanan, pembangun jendela (dikerjakan pertama) |
| `10_interface.js` | Ukuran toolbar UV, lebar minimum, tampilkan tombol yang belum tersedia, header UV satu baris |
| `20_themes.js` | Warna sorotan Sisi dan Pulau, seam, latar kanvas UV |
| `30_viewport.js` | Safe Areas, Show Sensor, header 3D Viewport |
| `40_editing.js` | Tahan jari dan lama tahan, item pie menu (dipindah dari `app_main/09.js` dan `12.js`), jumlah Undo, sinkron seleksi UV |
| `50_input.js` | Bar tombol keyboard, pilihan tombol, dua jari di mode Sisi dan Pulau |
| `60_navigation.js` | Sensitivitas kamera |
| `70_system.js` | Reset ke default, toast |
| `80_save_load.js` | Simpan otomatis, impor dan ekspor JSON |
| `90_file_paths.js` | Nama file ekspor awal |
| `95_experimental.js` | Fitur uji coba |

Kategori Animation dan Keymap belum dibuat file-nya. Dibuat saat ada pengaturan yang akan dimasukkan.

## 2. Interface
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Ukuran ikon toolbar UV | kecil / sedang / besar (28 / 36 / 44 px) | sedang (36) | Rencana | Toolbar kiri di UV Editing |
| Lebar minimum kolom saat geser | 160 sampai 300 px | 160 | Rencana | Nilai sekarang tetap di `patches.json` |
| Tampilkan tombol yang belum tersedia | on / off | on | Usul | Menyembunyikan tombol UV yang belum berfungsi |
| Tombol maksimalkan area UV | (bukan nilai, tombol header) | , | Rencana | Seperti Ctrl+Space di Blender |
| Header UV satu baris | on / off | on | Usul | Menu View, Select, Image, UV tidak bertumpuk |
| Panel pilih area (menu jenis area) | daftar panel | semua aktif | Ada | Menu "Panel: ..." di header |

## 3. Themes
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Warna sorotan mode Sisi dan Pulau | pilihan warna | biru (`#4a6fa5`) | Usul | Tombol aktif di baris mode UV |
| Warna garis seam UV | pilihan warna | merah (`#ef4444`) | Usul | Garis seam di kanvas UV |
| Warna latar kanvas UV | pilihan warna | `#171717` | Usul | |

## 4. Viewport
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Safe Areas | on / off | sesuai default app | Ada | Sudah dites di browser (lihat `STATUS.md`) |
| Show Sensor | on / off | sesuai default app | Ada | Sudah dites di browser (lihat `STATUS.md`) |
| Header 3D Viewport seperti Blender | on / off | off | Rencana | Menu View, Select, Add, Object (belum dikerjakan) |

## 5. Editing
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Jumlah langkah Undo | angka | 32 | Usul | Blender default 32. Sekarang belum dibatasi di pengaturan |
| Tahan jari untuk membuka menu konteks | on / off | on | Ada | Atur juga di Preferences (sekarang hanya di memori) |
| Lama tahan jari | 0,3 sampai 3 detik | 0,5 detik | Ada | Sekarang hanya di memori, belum disimpan |
| Item pie menu | maksimal 8 item | Add Cube, Add Bone, Edit Mode, Weight, Duplicate, Delete, Sculpt, Search | Ada | Sekarang hanya di memori, belum disimpan |
| Sinkron seleksi UV ke 3D | on / off | on | Usul | Saat ini sudah aktif di kode (`uvEd.sync`), jadi bisa dijadikan pilihan |

## 6. Animation
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| (belum ada usulan) | , | , | , | Diisi nanti jika timeline dikembangkan |

## 7. Input
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Tampilkan bar tombol keyboard | on / off | on | Ada | Bar tombol di bawah layar (lihat `split/README.md`) |
| Pilih tombol yang tampil | daftar tombol | sesuai kelompok otomatis | Ada | Menu "Atur" di bar keyboard, disimpan di `studio.keys.v2` |
| Dua jari untuk geser UV di mode Sisi dan Pulau | on / off | off | Rencana | Saat ini belum aktif di mode Sisi dan Pulau |

## 8. Navigation
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Sensitivitas geser kamera | rendah / sedang / tinggi | sedang | Usul | Untuk orbit di 3D Viewport |
| Pivot kamera | (belum ditentukan) | , | Usul | Perlu dicek dulu di kode kamera sebelum dipasang |

## 9. Keymap
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Keymap | , | , | Rencana | Belum dikerjakan. Bar tombol keyboard sudah ada, keymap lengkap belum |

## 10. System
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Reset semua pengaturan ke default | tombol | , | Usul | Menghapus kunci `studio.prefs.v1` dan `studio.uvtoolbar.top` |
| Tampilkan pesan singkat (toast) | on / off | on | Usul | Pesan kecil saat tombol belum tersedia |

## 11. Save & Load
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Simpan pengaturan otomatis | on / off | on | Rencana | Menulis `studio.prefs.v1` setiap ada perubahan |
| Impor dan ekspor pengaturan (JSON) | tombol | , | Usul | Supaya pengaturan bisa dipindah antar HP |

## 12. File Paths
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Nama file ekspor awal | teks | `render` | Ada | Sudah ada di panel Output (`out-prefix`) |
| Folder ekspor | , | , | Tidak dipakai | Aplikasi web tidak menyimpan ke folder tertentu. Unduhan memakai pengaturan browser HP |

## 13. Experimental
| Pengaturan | Pilihan | Default | Status | Keterangan |
|---|---|---|---|---|
| Fitur uji coba | on / off | off | Usul | Untuk fitur yang belum stabil, misalnya Unwrap dan Pack Islands |

## 14. Aturan menambah pengaturan
1. Tambahkan nilai default di satu tempat, yaitu objek `PREFS_DEFAULT`.
2. Setiap nilai dibaca dengan fallback ke default. Jangan melempar error.
3. Catat pengaturan baru di tabel kategori yang sesuai, lalu di `STATUS.md`.
4. Jangan mengedit HTML besar langsung. Pakai `split/patches.json` untuk perubahan kecil, atau file baru di `split/blocks/app_custom/`.
5. Ubah status dari Usul atau Rencana ke Ada hanya setelah fiturnya benar-benar berjalan.
6. Satu kategori = satu file di `split/blocks/app_custom/prefs/`. Jangan menaruh pengaturan dari beberapa kategori di satu file.
7. Pengaturan lama (tahan jari dan pie menu) dipindah ke `40_editing.js` dengan tetap membaca nilai default yang sama.

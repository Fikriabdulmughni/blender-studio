# Modul proyek

Tiap area proyek punya modul: pemetaan ke acuan Blender (`blender_ref.json`), spesifikasi uji, dan status. Status ada di `MODULES.md`.

- `blender_ref.json`: fitur kita dipetakan ke file dan simbol di sumber Blender 3.4.1 (tag `v3.4.1`, commit `ef9ca44`), dan ke file di repo ini.
- `check_refs.py`: memeriksa pemetaan itu di kedua sisi. Dijalankan otomatis oleh `.github/workflows/modules.yml` di setiap push yang menyentuh `split/` atau `modules/`.

Aturan:
1. Fitur baru wajib punya item di `blender_ref.json` sebelum dianggap selesai.
2. Konfirmasi di HP hanya ditulis oleh pengguna. Sistem tidak mengisinya sendiri.
3. Sumber Blender dipakai sebagai acuan perilaku. Menyalin kode tetap butuh keputusan lisensi.

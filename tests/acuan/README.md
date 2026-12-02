# Acuan UV (Blender 3.4.1)

- `blender_uv_oracle.py`: dijalankan Blender 3.4.1 resmi di CI (`.github/workflows/acuan-uv.yml`). Menggabungkan vertex duplikat, menandai seam dari `REFERENSI/seams_hasilunwarp1.json`, lalu unwrap CONFORMAL.
- Hasil otomatis disimpan ke `REFERENSI/oracle/blender_uv_object7.json` oleh bot CI (commit `[skip ci]`). AI membacanya dengan `git pull`.
- `compare_uv.py`: membandingkan hasil itu dengan UV aplikasi (`REFERENSI/Hasilunwarp1.glb`) per chart. Jalankan:
  `python3 tests/acuan/compare_uv.py REFERENSI/oracle/blender_uv_object7.json REFERENSI/Hasilunwarp1.glb REFERENSI/oracle/perbandingan.md`
- Hasil terakhir dibaca lewat git pull dari REFERENSI/oracle/ (lihat commit bot).

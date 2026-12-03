# MODULES: status semua modul

Diperbarui: 03 Des 2026. Acuan Blender: v3.4.1 (`ef9ca44`). Pemetaan: `modules/blender_ref.json`. Cek otomatis: `modules/check_refs.py` (workflow `modules.yml`).

Kolom "Cek acuan" = hasil pemeriksaan pemetaan ke Blender. "Uji fungsi" = hasil tes yang sudah dijalankan (dicatat di `docs/references.md`). "Konfirmasi HP" hanya diisi oleh pengguna.

| Modul | Cek acuan | Uji fungsi | Konfirmasi HP | Catatan |
|---|---|---|---|---|
| UV Unwrap (LSCM, Fill Holes, pin simetri) | OK (4/4) | Acuan Blender 3.4.1 dibuat di CI (`acuan-uv.yml`). Port Blender di Node (`tests/uv_blender_compare/uvcore/core.js`): 19 dari 21 chart cocok, 874 dari 874 muka cocok. Belum diintegrasikan ke app, tes browser belum dijalankan. Sisa: dua chart 83 muka (pin pertama). | Acuan ada | UV-1 di `docs/issues.md`, `docs/references.md` bagian 10 |
| Select (Random, More, Less, Ratio 0,5) | OK | Ratio 0 dan 1 lulus tes headless | Belum (notifikasi F9) | HP-6 di `docs/issues.md` |
| Bridge Edge Loops | OK | Tes Node 7 kasus, Merge 13 kasus lulus | Oke (01 Des 2026) | BR-1 sampai BR-3 |
| Separate | OK | Lulus tes browser | Oke (01 Des 2026) | |
| FBX (ekspor dan impor) | OK (2/2) | 64 objek, 48 armature, 3 skin tetap tersambung | Impor oke (01 Des 2026) | IO-4, IO-5 |
| GLB (ekspor) | OK (1/1) | Round trip sama (uji lama) | Belum | IO-1, IO-2, IO-3 |
| Kamera (Camera View) | OK (1/1) | Sebagian: Safe Areas dan Show Sensor lulus tes desktop | Belum | CAM-1 sampai CAM-6 |
| Gizmo | Belum dipetakan | Belum | Belum | GZ-1 |
| Render (EEVEE, kabut) | Belum dipetakan | Belum sebab | Belum | RND-1, RND-2 |
| Modelling lain (Shrink, Spin, Screw, dst.) | Belum dipetakan | Belum dibuat | Belum | MOD-1, MOD-2 |
| Header dan area | Belum dipetakan | Belum | Belum | HDR-1 sampai HDR-3 |

Modul yang "Belum dipetakan" belum boleh ditandai selesai sampai pemetaannya ada di `blender_ref.json`.

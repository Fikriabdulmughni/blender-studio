# Push hasil build ditolak karena branch robot/* bergerak saat build berjalan

- **Tanggal:** 2026-12-03
- **Status:** belum diperbaiki (Issue #21)

## Gejala
Run "Build HTML" #70 untuk `robot/21`: tes lulus dan komentar sudah dikirim ke Issue, tetapi langkah push hasil build gagal dengan pesan `remote rejected (cannot lock ref 'refs/heads/robot/21': is at 12e05ec... but expected f490177...)`. Run ditandai failed.

## Penyebab
Build dimulai dari commit `f490177` (perubahan toolbar). Saat build masih berjalan, saya menambahkan commit dokumen `12e05ec` ke `robot/21`. Ketika bot GitHub Actions mau mendorong `blender_studio.html` hasil build (commit `4c1fdac`), branch sudah berpindah, sehingga push ditolak. Workflow tidak punya langkah `git pull --rebase` sebelum push.

## Bukti
Log run #70, langkah "Komit hasil build": `[robot/21 4c1fdac] Build otomatis blender_studio.html [skip ci]`, lalu `! [remote rejected] robot/21 -> robot/21 (cannot lock ref ...)`. Tes Node dan langkah komentar Issue sudah selesai sebelum push.

## Sudah dicoba
Belum ada.

## Langkah berikutnya
Jangan push ke branch `robot/*` selama build berjalan. Jalankan ulang build dari Actions untuk `robot/21` setelah itu. Pilihan perbaikan di workflow: tambahkan `git pull --rebase` sebelum `git push` di langkah "Komit hasil build", atau biarkan dan cukup pakai aturan di atas. Setelah diperbaiki, ubah status file ini beserta sha commit.

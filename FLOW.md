# FLOW

Aturan kerja untuk proyek ini. Dibaca di awal setiap sesi, termasuk oleh akun atau sesi yang tidak punya ingatan sebelumnya.

## Pembagian kerja
- **AI (chat):** memahami permintaan, memilih file yang relevan, dan mengubah kode di `split/`.
- **GitHub Actions:** build HTML, tes, `build-info.txt`, `RIWAYAT_OTOMATIS.md`, bagian AUTO di `STATUS.md`, `INDEX.md`, judul dan isi PR, serta komentar hasil di Issue.

## Aturan pembacaan
- Setiap langkah menyebut file yang boleh dibaca dan yang tidak boleh.
- Maksimal tiga file dibaca per langkah. Kalau butuh lebih, langkah dipecah.
- Satu sumber per topik: status di `STATUS.md`, daftar isu di `ISU.md`, riwayat dari git log.
- Jika sesi sudah membaca file di luar daftar, berhenti, catat di checklist, lalu lanjut di sesi baru.

## Aturan build
- Chat tidak pernah membangun atau membaca `blender_studio.html`.
- Setelah kode dikirim, chat memicu workflow dan berhenti. Hasil dicek dari Issue.
- Jika build gagal, perbaiki satu kali. Jika masih gagal, tulis penyebabnya di checklist dan berhenti.

## Checklist
- Progres disimpan di Issue checklist, bukan di chat.
- Setiap langkah ditulis dulu, lalu dicentang setelah selesai.
- Kalau sesi habis di tengah, centang terakhir menunjukkan posisi terakhir yang pasti.

## Penegakan oleh workflow
- PR tidak boleh menyentuh `build-html.yml`, `.github/**`, atau `LICENSE`.
- Bagian AUTO di `STATUS.md` hanya ditulis oleh script.

## Konsistensi lintas akun
- Aturan ini ada di file ini. Setiap akun menambahkan satu baris pemicu di pengaturannya, misalnya:
  "Untuk proyek blender-studio, baca FLOW.md di branch chore/flow-otomatis sebelum mengerjakan apa pun."

## Keputusan PR
- Mulai dengan PR dibuka dan merge manual oleh pemilik repo.
- Merge otomatis dipertimbangkan setelah beberapa PR hasilnya stabil.

# FLOW

Aturan kerja untuk proyek ini. Dibaca di awal setiap sesi, termasuk oleh akun atau sesi yang tidak punya ingatan sebelumnya.

## Struktur repo
- **Root:** `STATUS.md` (status terkini), `FLOW.md` (file ini), `README.md`, `LICENSE`, `.gitignore`, `blender_studio.html` (hasil build), `build-info.txt` dan `RIWAYAT_OTOMATIS.md` (ditulis workflow build, jangan diedit manual).
- **`docs/`:** dokumen catatan. Daftar isu di `docs/issues.md`, modul di `docs/modules.md`, acuan di `docs/references.md`, dan seterusnya.
- **`archive/`:** dokumen usang. Jangan dibaca kecuali diminta.
- **Folder kode:** `split/` (sumber aplikasi), `tests/`, `tools/`, `modules/`, `scripts/`, `REFERENSI/`, `inbox/`.

## Branch
- `blend-multiversion-reader`: branch utama kerja aplikasi.
- `chore/*`: perubahan dokumen, workflow, atau rapi-rapi.
- `robot/<nomor-issue>`: perubahan dari permintaan Issue, misalnya `robot/6`.
- `main`: branch default. Hanya dipakai untuk formulir Issue dan hal yang harus ada di default.

## Pembagian kerja
- **AI (chat):** memahami permintaan, memilih file yang relevan, dan mengubah kode di `split/`.
- **GitHub Actions:** build HTML, tes, `build-info.txt`, `RIWAYAT_OTOMATIS.md`, bagian AUTO di `STATUS.md`, `INDEX.md`, judul dan isi PR, serta komentar hasil di Issue.

## Aturan pembacaan
- Setiap langkah menyebut file yang boleh dibaca dan yang tidak boleh.
- Maksimal tiga file dibaca per langkah. Kalau butuh lebih, langkah dipecah.
- Satu sumber per topik: status di `STATUS.md`, daftar isu di `docs/issues.md`, riwayat dari git log.
- Jika sesi sudah membaca file di luar daftar, berhenti, catat di checklist, lalu lanjut di sesi baru.

## Aturan build
- Chat tidak pernah membangun atau membaca `blender_studio.html`.
- Build HTML berjalan otomatis saat `split/` berubah di `blend-multiversion-reader`, `chore/**`, atau `robot/**`.
- Setelah kode dikirim, chat memicu workflow dan berhenti. Hasil dicek dari Issue atau tab Actions.
- Jika build gagal, perbaiki satu kali. Jika masih gagal, tulis penyebabnya di checklist dan berhenti.

## Checklist
- Progres disimpan di `FLOW.md` atau di Issue, bukan di chat.
- Setiap langkah ditulis dulu, lalu dicentang setelah selesai.
- Kalau sesi habis di tengah, centang terakhir menunjukkan posisi terakhir yang pasti.

## Penegakan oleh workflow
- PR dari robot tidak boleh menyentuh `.github/**` atau `LICENSE`.
- Bagian AUTO di `STATUS.md` hanya ditulis oleh script.

## Pengecualian `build-html.yml`
- Aturan di atas berlaku untuk PR dari robot. Perubahan pada `build-html.yml` oleh pemilik repo atau sesi chat diizinkan, asalkan dicatat di sini dan di commit message.
- Perubahan terakhir: pemicu diperluas ke `chore/**` dan `robot/**` (commit `90cb866`).

## Konsistensi lintas akun
- Aturan ini ada di file ini. Setiap akun menambahkan satu baris pemicu di pengaturannya, misalnya:
  "Untuk proyek blender-studio, baca FLOW.md di branch chore/flow-otomatis sebelum mengerjakan apa pun."

## Keputusan PR
- Mulai dengan PR dibuka dan merge manual oleh pemilik repo.
- Merge otomatis dipertimbangkan setelah beberapa PR hasilnya stabil.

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

## Membuat branch kerja
- Branch `robot/<nomor>` harus dibuat dari branch yang sudah punya `build-html.yml` terbaru. Saat ini itu `chore/flow-otomatis`, bukan `blend-multiversion-reader`.
- Kalau dibuat dari branch yang salah, build tidak akan berjalan seperti yang diharapkan.

## Pembagian kerja
- **AI (chat):** memahami permintaan, memilih file yang relevan, dan mengubah kode di `split/`.
- **GitHub Actions:** build HTML, tes, `build-info.txt`, `RIWAYAT_OTOMATIS.md`, bagian AUTO di `STATUS.md`, `INDEX.md`, dan komentar hasil di Issue.

## Aturan pembacaan
- Setiap langkah menyebut file yang boleh dibaca dan yang tidak boleh.
- Maksimal tiga file dibaca per langkah. Kalau butuh lebih, langkah dipecah.
- Satu sumber per topik: status di `STATUS.md`, daftar isu di `docs/issues.md`, riwayat dari git log.
- Jika sesi sudah membaca file di luar daftar, berhenti, catat di checklist, lalu lanjut di sesi baru.

## Aturan build
- Chat tidak pernah membangun atau membaca `blender_studio.html`.
- Build HTML hanya berjalan saat `split/` berubah. Commit yang hanya mengubah workflow atau dokumen tidak memicu build. Kalau perlu uji ulang, tambahkan satu commit kecil di `split/`.
- Jangan rerun run lama. Run lama memakai workflow dari commit lama. Selalu push commit baru.
- Setelah kode dikirim, chat memicu workflow dan berhenti. Hasil dicek dari Issue atau tab Actions.
- Jika build gagal, perbaiki satu kali. Jika masih gagal, tulis penyebabnya di checklist dan berhenti.
- Folder yang tidak ada di branch harus dilewati, bukan membuat build gagal.

## Alur satu Issue
1. Issue dibuat dari formulir "Permintaan robot" di `main`, dengan label `robot`.
2. Buat branch `robot/<nomor>` dari `chore/flow-otomatis`.
3. Ubah kode di `split/` dengan batas pembacaan di atas.
4. Push, tunggu build hijau, lalu cek komentar di Issue dan HTML di HP.
5. Buka PR `robot/<nomor>` ke `blend-multiversion-reader`, merge manual setelah dicek.

## Checklist
- Progres disimpan di `FLOW.md` atau di Issue, bukan di chat.
- Setiap langkah ditulis dulu, lalu dicentang setelah selesai.
- Kalau sesi habis di tengah, centang terakhir menunjukkan posisi terakhir yang pasti.

## Penegakan oleh workflow
- PR dari robot tidak boleh menyentuh `.github/**` atau `LICENSE`.
- Bagian AUTO di `STATUS.md` hanya ditulis oleh script.

## Pengecualian `build-html.yml`
- Aturan di atas berlaku untuk PR dari robot. Perubahan pada `build-html.yml` oleh pemilik repo atau sesi chat diizinkan, asalkan dicatat di sini dan di commit message.
- Perubahan terakhir: pemicu diperluas ke `chore/**` dan `robot/**`, dan bagian AUTO serta komentar Issue ditambahkan.

## Konsistensi lintas akun
- Aturan ini ada di file ini. Setiap akun menambahkan satu baris pemicu di pengaturannya, misalnya:
  "Untuk proyek blender-studio, baca FLOW.md di branch chore/flow-otomatis sebelum mengerjakan apa pun."

## Keputusan PR
- Mulai dengan PR dibuka dan merge manual oleh pemilik repo.
- Merge otomatis dipertimbangkan setelah beberapa PR hasilnya stabil.

# FLOW

Aturan kerja untuk proyek ini. Dibaca di awal setiap sesi, termasuk oleh akun atau AI yang tidak punya ingatan sebelumnya.

## Struktur repo
- **Root:** `STATUS.md` (status terkini), `FLOW.md` (file ini), `INDEX.md` (daftar dokumen), `README.md`, `LICENSE`, `.gitignore`, `blender_studio.html` (hasil build), `build-info.txt` dan `RIWAYAT_OTOMATIS.md` (ditulis build, jangan diedit manual).
- **`docs/`:** dokumen catatan. Daftar isu di `docs/issues.md`, modul di `docs/modules.md`, acuan di `docs/references.md`, dan seterusnya.
- **`docs/findings/`:** catatan penyebab error yang sudah ditemukan. Lihat aturannya di bawah.
- **`archive/`:** dokumen usang. Jangan dibaca kecuali diminta.
- **`tools/`:** skrip pendukung, termasuk `tools/make_index.py` (pembuat `INDEX.md`).
- **Folder kode:** `split/` (sumber aplikasi), `tests/`, `modules/`, `scripts/`, `REFERENSI/`, `inbox/`.

## Branch
- `blend-multiversion-reader`: branch utama, sekaligus branch dasar untuk semua pekerjaan.
- `robot/<nomor-issue>`: perubahan dari satu Issue, misalnya `robot/7`. Dibuat dari `blend-multiversion-reader`.
- `chore/*`: dokumen, workflow, atau rapi-rapi. Dibuat dari `blend-multiversion-reader`.
- `main`: branch default. Hanya untuk formulir Issue. Jangan dipakai untuk kerja lain.
- Branch kerja dihapus otomatis setelah di-merge (pengaturan "Automatically delete head branches" di Settings → General).

## Alur satu Issue
1. Issue dibuat dari formulir "Permintaan robot" di `main`. Label `robot` otomatis terpasang.
2. Buat branch `robot/<nomor>` dari `blend-multiversion-reader`.
3. Ubah kode di `split/` dengan batas pembacaan di bawah.
4. Push. Build HTML berjalan otomatis. Hasilnya masuk ke Issue sebagai komentar, dengan tautan unduhan HTML.
5. Cek HTML di HP. Kalau sesuai, buat PR `robot/<nomor>` ke `blend-multiversion-reader`.
6. Di deskripsi PR, tulis `Closes #<nomor>`. Workflow `close-issue-on-merge.yml` menutup Issue saat PR di-merge ke `blend-multiversion-reader`. GitHub tidak menutupnya sendiri di sini, karena branch default adalah `main`.
7. Merge dengan **Squash and merge**. Judul PR harus menjelaskan perubahannya, bukan nama branch.

## Membuat PR
- PR dibuat manual lewat tab **Pull requests → New pull request**. Formulir PR dari chat tidak muncul di aplikasi.
- Judul PR harus menjelaskan perubahan, misalnya `Hapus tombol Bridge di HP (Issue #7)`.

## Temuan penyebab error
- **Tulis temuan segera** setelah penyebab ketemu, **sebelum** perbaikan dikirim. Jangan menunggu akhir sesi, karena token bisa habis di tengah.
- Satu file per temuan di `docs/findings/`, dengan nama `YYYY-MM-DD-topik.md`. Templatenya ada di `docs/findings/README.md`.
- Tambahkan satu baris ke tabel **Daftar** di `docs/findings/README.md`.
- **Sebelum** menyelidiki area kode tertentu, baca `docs/findings/README.md`. Kalau ada temuan yang cocok, buka hanya file itu, lalu lanjut dari **Langkah berikutnya**. Jangan membaca semua file temuan.
- Catat juga **Sudah dicoba**, supaya AI berikutnya tidak mengulang hal yang gagal.
- Setelah perbaikan di-merge, perbarui status di file temuannya dengan sha commit.

## Aturan pembacaan
- Setiap langkah menyebut file yang boleh dibaca dan yang tidak boleh.
- Maksimal tiga file dibaca per langkah. Kalau butuh lebih, langkah dipecah.
- Satu sumber per topik: status di `STATUS.md`, daftar isu di `docs/issues.md`, riwayat dari git log, temuan di `docs/findings/`.
- Jika sesi sudah membaca file di luar daftar, berhenti, lalu lanjut di sesi baru.

## Aturan build
- Build HTML berjalan saat `split/` berubah di `blend-multiversion-reader`, `chore/**`, atau `robot/**`. Perubahan yang hanya menyentuh dokumen atau workflow tidak memicu build.
- Build menulis `blender_studio.html`, `build-info.txt`, `RIWAYAT_OTOMATIS.md`, blok AUTO di `STATUS.md`, dan `INDEX.md`.
- Jika build gagal, perbaiki satu kali. Jika masih gagal, tulis penyebabnya di temuan dan di Issue, lalu berhenti.
- Jangan rerun run lama. Run lama memakai workflow dari commit lama. Selalu push commit baru.
- Folder yang tidak ada di branch dilewati, bukan membuat build gagal.

## Peran AI dan pengguna
- **AI (chat):** membaca permintaan, memilih file, mengubah kode di `split/`, menulis temuan, dan memperbarui dokumen ini.
- **GitHub Actions:** build, tes, status, indeks, komentar Issue, dan penutupan Issue.
- **Pengguna:** membuat Issue, mengecek HTML di HP, dan merge PR.
- Tidak ada robot yang membaca Issue dan mengubah kode tanpa AI. Jalur tanpa AI sudah dinilai dan tidak dibuat.

## Pengecualian `build-html.yml`
- Aturan penegakan di bawah berlaku untuk PR dari robot. Perubahan `build-html.yml` oleh pemilik repo atau AI di chat diizinkan, asalkan dicatat di commit message.

## Penegakan oleh workflow
- PR dari robot tidak boleh menyentuh `.github/**` atau `LICENSE`.
- Blok AUTO di `STATUS.md` hanya ditulis oleh build.

## Konsistensi lintas AI dan akun
- Aturan ini ada di file ini. Setiap AI atau akun yang bekerja di proyek ini perlu membaca `FLOW.md` sebelum mengerjakan apa pun.
- Pengguna menambahkan satu baris di pengaturan instruksi AI, misalnya:
  "Untuk proyek blender-studio (github.com/Fikriabdulmughni/blender-studio), baca FLOW.md di branch blend-multiversion-reader sebelum mengerjakan apa pun, lalu ikuti aturannya."
- Setiap perubahan aturan dicatat di bagian riwayat di bawah, dengan tanggal.

## Riwayat perubahan aturan
- 03 Des 2026: branch dasar diubah dari `chore/flow-otomatis` ke `blend-multiversion-reader`. Penutupan Issue otomatis dan hapus branch otomatis ditambahkan.
- 03 Des 2026: aturan temuan penyebab error ditambahkan, dengan folder `docs/findings/`.
- 03 Des 2026: penutupan Issue pindah ke workflow `close-issue-on-merge.yml`, karena GitHub hanya menutup Issue otomatis saat merge ke branch default (`main`). Langkah 6 diperbarui. Perubahan dibuat dari chat.
- 03 Des 2026: unduhan HTML dipindah ke aset release preview per branch (`preview-robot-<nomor>`), karena link biasa tidak memulai unduhan di HP. Perubahan dibuat dari chat.

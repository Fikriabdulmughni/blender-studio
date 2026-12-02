#!/bin/sh
# Mengecek commit yang belum ada di remote, lalu mencoba mengirimnya.
# Pakai: sh scripts/cek_belum_push.sh   (harus dijalankan saat berada di sebuah cabang)
b=$(git symbolic-ref -q --short HEAD)
if [ -z "$b" ]; then echo "Tidak sedang di cabang. Pindah dulu, misalnya: git switch blend-multiversion-reader"; exit 1; fi
git fetch -q origin 2>/dev/null || { echo "Tidak bisa menghubungi remote. Cek koneksi atau login GitHub."; exit 1; }
if git rev-parse -q --verify "refs/remotes/origin/$b" >/dev/null; then
  n=$(git rev-list --count "origin/$b..HEAD")
  daftar=$(git log --oneline "origin/$b..HEAD")
else
  n=$(git rev-list --count HEAD); daftar=$(git log --oneline -5 HEAD)
  echo "Catatan: remote belum punya cabang $b. Semua commit dihitung belum terkirim."
fi
echo "Cabang $b: $n commit belum ada di remote."
if [ "$n" -eq 0 ]; then echo "Aman, semua commit sudah di remote."; exit 0; fi
echo "$daftar"
if git push origin "HEAD:refs/heads/$b"; then
  echo "Berhasil dikirim ke remote."
else
  echo "Push gagal. Kirim daftar di atas dan file cadangan: git bundle create backup.bundle --all"
  exit 1
fi

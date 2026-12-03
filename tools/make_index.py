"""Membuat INDEX.md: daftar dokumen markdown per folder, dengan judul, ukuran, dan commit terakhir.

Dijalankan oleh workflow Build HTML. Folder yang tidak ada dilewati.
Waktu ditampilkan dalam WIB (UTC+7).
"""
import os
import subprocess
import time

STALE_DAYS = 30
MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]
GROUPS = [("Root", "."), ("docs/", "docs"), ("archive/", "archive")]


def wib(ts):
    t = time.gmtime(ts + 7 * 3600)
    return f"{t.tm_mday:02d} {MONTHS[t.tm_mon - 1]} {t.tm_year} {t.tm_hour:02d}:{t.tm_min:02d} WIB"


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True).stdout.strip()


def last_commit(path):
    out = git("log", "-1", "--format=%ct|%h|%s", "--", path)
    if not out:
        return None
    ts, short, subject = out.split("|", 2)
    return int(ts), short, subject[:60].replace("|", "/")


def title_of(path):
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            s = line.strip()
            if s:
                return s.lstrip("#").strip()[:80].replace("|", "/")
    return "(kosong)"


def main():
    now = time.time()
    body, stale, total_files, total_bytes = [], [], 0, 0

    for label, folder in GROUPS:
        if not os.path.isdir(folder):
            continue
        names = sorted(
            n for n in os.listdir(folder)
            if n.endswith(".md") and n != "INDEX.md" and os.path.isfile(os.path.join(folder, n))
        )
        if not names:
            continue
        body += [f"## {label}", "", "| Judul | File | Ukuran | Terakhir diubah | Commit |", "|---|---|---|---|---|"]
        for name in names:
            path = name if folder == "." else f"{folder}/{name}"
            size = os.path.getsize(path)
            total_files += 1
            total_bytes += size
            info = last_commit(path)
            if info:
                ts, short, subject = info
                changed = wib(ts)
                commit = f"`{short}` {subject}"
                days = int((now - ts) / 86400)
            else:
                changed, commit, days = "-", "-", -1
            body.append(f"| {title_of(path)} | `{path}` | {size // 1024} KB | {changed} | {commit} |")
            if days >= STALE_DAYS:
                stale.append(f"- `{path}`: {days} hari tidak diubah (terakhir {changed})")
        body.append("")

    head = [
        "# INDEX",
        "",
        f"Dibuat otomatis oleh build pada {wib(now)}. Jangan diedit manual.",
        "",
        "## Ringkasan",
        "",
        f"- Total dokumen: {total_files}",
        f"- Total ukuran: {total_bytes // 1024} KB",
        f"- Perlu dicek (tidak diubah {STALE_DAYS} hari atau lebih): {len(stale)}",
        "",
    ]
    tail = ["## Perlu dicek", ""] + (stale if stale else ["- (tidak ada)"]) + [""]

    with open("INDEX.md", "w", encoding="utf-8") as f:
        f.write("\n".join(head + body + tail))


if __name__ == "__main__":
    main()

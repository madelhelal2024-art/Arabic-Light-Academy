#!/usr/bin/env python3
"""Turn a lesson's four Word books into the source of its interactive lessons.

    python3 lessons/import_docx.py <folder with the .docx files> <surah-folder>

The folder holds student.docx, workbook.docx, grammar.docx and irab.docx. The
surah folder must already have its surah.json without "verses": this fills them
from the verified Mushaf text (board/data/tanzil-quran-uthmani.txt) with the
Student Book's translations, and writes content.json, from which build.py makes
the four books. Correct wording in content.json, then build again.

It stops when a verse in the books is not the Mushaf's, and lists every
question it could not join to an answer.
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "template"))
from docx_blocks import blocks, content

BOOKS = ["student", "workbook", "grammar", "irab"]


def mushaf(surah):
    out = []
    for line in open(os.path.join(HERE, "..", "board", "data", "tanzil-quran-uthmani.txt"), encoding="utf-8"):
        m = re.match(r"%d\|\d+\|(.+)" % surah, line.strip())
        if m:
            t = m[1]
            if not out and surah not in (1, 9):
                t = " ".join(t.split(" ")[4:])  # the basmala
            # A pause or sajdah sign belongs to the word before it, the hizb
            # sign to the word after.
            t = t.replace("\u06de ", "\u06de")
            out.append(re.sub(r" (?=[\u06d6-\u06dc\u06e9](?: |$))", "", t))
    return out


def skeleton(s):
    """Letters only, without what the Mushaf's spelling writes differently."""
    s = re.sub("[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]", "", s)
    s = re.sub("[اٱأإآءؤئىيو]", "", s)
    s = re.sub("[^\u0621-\u064a]", "", s).replace("ة", "ه")
    return re.sub("ل+", "ل", s)


def main(src, folder):
    path = os.path.join(folder, "surah.json")
    meta = json.load(open(path, encoding="utf-8"))
    raw = {b: blocks(os.path.join(src, b + ".docx")) for b in BOOKS if os.path.exists(os.path.join(src, b + ".docx"))}
    text, errors = mushaf(int(meta["number"])), []
    english = {}
    for book in ("student", "irab"):
        bs = raw.get(book, [])
        for i, b in enumerate(bs):
            m = re.match(r"Verse (\d+)", b[2]) if b[0] == "h" and b[1] == 1 else None
            if not m or i + 1 >= len(bs):
                continue
            n = int(m[1])
            if skeleton(bs[i + 1][1]) != skeleton(text[n - 1]):
                errors.append("%s verse %d: %s" % (book, n, bs[i + 1][1]))
            if book == "student":
                t = [x[1] for x in bs[i + 2:i + 4] if x[0] == "p" and re.search("[A-Za-z]", x[1]) and not re.match(r"Qur.{1,3}n\s*:?\s*\d+:", x[1])]
                english[n] = t[0] if t else ""
    missing = [n for n in range(1, len(text) + 1) if not english.get(n)]
    if errors or missing:
        sys.exit("Verses differ from the Mushaf: %s\nVerses without a translation: %s" % (errors, missing))
    meta["verses"] = [[t, english[n + 1]] for n, t in enumerate(text)]
    json.dump(meta, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    data, report = {}, []
    for book, b in raw.items():
        data[book], problems = content(b)
        report += [book + " " + x for x in problems]
    with open(os.path.join(folder, "content.json"), "w", encoding="utf-8") as f:
        f.write("{\n" + ",\n".join(json.dumps(k) + ": [\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in v) + "\n]" for k, v in data.items()) + "\n}\n")
    print(meta["title_en"], len(text), "verses", "· ok" if not report else "\n  " + "\n  ".join(report))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])

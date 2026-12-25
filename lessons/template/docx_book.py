# One interactive book from content.json (made by lessons/import_docx.py):
#   SURAH_DIR=<folder> python3 docx_book.py <book> <out.html>
import json, os, re, sys

from common import *
from common import SURAH_DIR, _is_ar
from docx_blocks import head

BOOK, OUT = sys.argv[1], sys.argv[2]
BLOCKS = json.load(open(os.path.join(SURAH_DIR, "content.json"), encoding="utf-8"))[BOOK]
TITLES = {
    "student": ("Student Book", "كِتَابُ الطَّالِبِ", "Meaning, grammar, morphology, rhetoric and language benefits, verse by verse"),
    "workbook": ("Workbook", "كِتَابُ التَّدْرِيبَاتِ", "Practice for the whole surah, with instant correction and model answers"),
    "grammar": ("Grammar Book", "كِتَابُ الْقَوَاعِدِ", "The surah's grammar rules, explained and practised"),
    "irab": ("Iʿrāb Book", "كِتَابُ الْإِعْرَابِ", "Detailed word-by-word grammatical analysis • الإِعْرَابُ التَّفْصِيلِيُّ"),
}
REF = re.compile(r"Qur.{1,3}n\s*:?\s*%d:(\d+)(?:[–-](\d+))?(.*)" % NUM)
ICONS = [("meaning", "☰"), ("grammar", "✎"), ("morphology", "⚙"), ("verb", "⚙"), ("rhetoric", "❖"), ("benefit", "✧")]


def arabic(t):
    """Is the text mostly Arabic? Then it reads from the right."""
    a = sum(_is_ar(c) and c.isalpha() for c in t)
    l = sum(c.isalpha() and not _is_ar(c) for c in t)
    return a > 2 * l


def para(t, cls=""):
    if arabic(t):
        return '<p class="irab" dir="rtl" lang="ar"><span class="ar">' + e(t) + "</span></p>"
    return "".join(p(x, cls) for x in t.split("\n") if x.strip())


def title(t):
    en, _, a = t.partition("|")
    return en.strip(), a.strip()


def skeleton(s):
    s = re.sub("[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]", "", s)
    s = re.sub("[^\u0621-\u064a]", "", re.sub("[اٱأإآءؤئىيو]", "", s)).replace("ة", "ه")
    return re.sub("ل+", "ل", s)


def is_ayah(t):
    return bool(re.search("[\u0621-\u064a]", t)) and not re.search("[A-Za-z]", t)


def quoted(text, ref):
    """A Qur'anic line and its reference: whole verses in the Mushaf's own
    script, a shorter phrase as the book writes it; both recite the verse."""
    a, z = int(ref[1]), int(ref[2] or ref[1])
    if not 1 <= a <= z <= COUNT:
        return None
    whole = skeleton(text) == skeleton(" ".join(VERSES[n - 1][0] for n in range(a, z + 1)))
    if whole:
        body = " ".join(ayah_words(n) + (" ﴿" + ar_num(n) + "﴾" if z > a else "") for n in range(a, z + 1))
    else:
        body = e(text)
    cite = "Qur'an %d:%d%s" % (NUM, a, "–%d" % z if z > a else "") + ("" if whole else " · part of the verse")
    play = "" if z > a else ('<div class="audio-row"><button type="button" class="play say-verse" data-v="%d">▷ Recite the verse</button></div>' % a)
    return '<figure class="model-ayah"><div class="ayah" dir="rtl" lang="ar">' + body + "</div><figcaption>" + e(cite) + "</figcaption>" + play + "</figure>"


def irab_table(head_row, rows):
    body = "".join(
        '<tr><td><span class="qw" dir="rtl" lang="ar">' + e(r[0]) + '</span></td><td class="irab" dir="rtl" lang="ar"><span class="ar">'
        + e(r[1]) + "</span></td><td>" + "<br>".join(rich(x) for x in r[2:]) + "</td></tr>" for r in rows)
    return ('<div class="tbl"><table><thead><tr>' + "".join("<th>" + rich(h.replace("|", "·")) + "</th>" for h in head_row)
            + "</tr></thead><tbody>" + body + "</tbody></table></div>")


def grid(rows):
    return table([c.replace("|", "·") for c in rows[0]], rows[1:])


def render(bs, verse=None):
    """The blocks of one section; its verse, when it is a verse's own page."""
    out, i, chips_, quizzes = "", 0, [], []

    def flush():
        nonlocal out
        if quizzes:
            out += quiz("", "", list(quizzes))
            quizzes.clear()

    if verse and bs and bs[0][0] == "p" and is_ayah(bs[0][1]):
        # The verse is shown from the Mushaf text, with its translation.
        i = 1
        if i < len(bs) and bs[i][0] == "p" and REF.fullmatch(bs[i][1]):
            i += 1
        if i < len(bs) and bs[i][0] == "p" and "|" not in bs[i][2]:
            i += 1
    while i < len(bs):
        b = bs[i]
        if b[0] == "mcq":
            quizzes.append(mcq(b[1], b[2], b[3], b[4], "row" if max(map(len, b[3])) < 28 else ""))
            i += 1
            continue
        flush()
        if b[0] == "h":
            en, a = title(b[2])
            anchor = "v%d-%s" % (verse, re.sub("[^a-z]+", "-", en.lower())) if verse else ""
            if verse:
                chips_.append((anchor, en))
            out += h3(en, a, anchor)
        elif b[0] == "w":
            out += written(b[1], b[2], b[3], 2)
        elif b[0] == "t":
            rows = b[1]
            if BOOK == "irab" and verse and len(rows[0]) >= 3:
                out += ('<label class="toggle"><input type="checkbox"/> Self-test: hide the Arabic iʿrāb (tap a cell to reveal it)</label>'
                        + irab_table(rows[0], rows[1:]))
            elif verse and len(rows[0]) == 3:
                out += table(rows[0], rows[1:], "words", word_col=0, verse=verse)
            else:
                out += grid(rows)
        elif b[0] == "li":
            items = []
            while i < len(bs) and bs[i][0] == "li":
                items.append(bs[i][1])
                i += 1
            if all(re.match("[□☐]", x) for x in items):
                out += '<div class="check-list">' + "".join('<label><input type="checkbox"/> ' + rich(x.lstrip("□☐ ")) + "</label>" for x in items) + "</div>"
            else:
                out += ul(items)
            continue
        elif b[0] == "note":
            out += note(b[1])
        else:
            t, lead = b[1], b[2]
            ref = REF.fullmatch(bs[i + 1][1]) if i + 1 < len(bs) and bs[i + 1][0] == "p" and is_ayah(t) else None
            fig = quoted(t, ref) if ref else None
            if fig:
                out += fig
                i += 2
                continue
            if lead and len(lead) < len(t) and t.startswith(lead):
                en, a = title(lead.rstrip(" :.\n"))
                rest = t[len(lead):].strip(" :\n")
                icon = next((s for k, s in ICONS if k in en.lower()), "✦")
                anchor = "v%d-%s" % (verse, re.sub("[^a-z]+", "-", en.lower())) if verse else ""
                if verse:
                    chips_.append((anchor, en))
                out += ('<div class="card-x"' + (' id="' + e(anchor) + '"' if anchor else "") + '><div class="card-h"><span class="ic">' + icon + "</span>"
                        + h3(en, a) + "</div>" + para(rest) + "</div>")
            else:
                out += para(t)
        i += 1
    flush()
    return out, chips_


# One section per top heading; a "continued" heading stays with its section.
parts = []
for b in BLOCKS:
    if b[0] == "h" and b[1] == 1:
        if re.search("continued", b[2], re.I) and parts:
            continue
        parts.append([b[2], []])
    elif parts:
        parts[-1][1].append(b)

sections = []
for name, bs in parts:
    en, a = title(name)
    m = re.match(r"Verse (\d+)", en)
    n = int(m[1]) if m and BOOK in ("student", "irab") else None
    if not bs:
        continue
    body, index = render(bs, n)
    top = h2(en, a)
    if n:
        top += verse_block(n)
        if BOOK == "student":
            top += chips([("v%d-video" % n, "▶ Video")] + index) + video(n)
    elif not sections:
        top += SURAH_BAR + whole_surah()
    sections.append(("Verse %d" % n if n else en, top + body))

en, a, sub = TITLES[BOOK]
open(OUT, "w", encoding="utf-8").write(page(en, a, sub, sections, FOOT))

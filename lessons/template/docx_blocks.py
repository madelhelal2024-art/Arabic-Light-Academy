# Reading the series' Word books: a .docx into plain blocks, then into lesson
# content (questions joined to the answers from the book's own key).
import re

ID = r"(?:[A-Z]-M\d+|[A-Z]\d+)"
QRE = re.compile(r"^(" + ID + r")\s*[.:)]?\s+(.+)$", re.S)
OPT = re.compile(r"(?:[□☐]\s*)?(?<![A-Za-z])([A-E])\s*[.)]\s+")
LINE = re.compile(r"[_\s.…]+")


def clean(s):
    return re.sub(r"[ \t\u00a0]+", " ", s.replace("\u200f", "").replace("\u200e", "")).strip()


def blocks(path):
    """['h', level, text], ['p'|'li', text, bold lead], ['t', rows]"""
    import docx
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    d = docx.Document(path)
    out = []
    for el in d.element.body.iterchildren():
        if el.tag.endswith("}p"):
            p = Paragraph(el, d)
            t = clean(p.text)
            if not t:
                continue
            st = p.style.name if p.style is not None else ""
            m = re.match(r"Heading (\d)", st)
            if m:
                out.append(["h", int(m[1]), t])
                continue
            lead = ""
            for r in p.runs:
                if r.bold or not r.text.strip():
                    lead += r.text
                else:
                    break
            li = bool(el.xpath("./w:pPr/w:numPr")) or st.startswith("List")
            out.append(["li" if li else "p", t, clean(lead)])
        elif el.tag.endswith("}tbl"):
            rows = []
            for r in Table(el, d).rows:
                cells, seen = [], set()
                for c in r.cells:
                    if id(c._tc) not in seen:
                        seen.add(id(c._tc))
                        cells.append(clean(c.text))
                rows.append(cells)
            out.append(["t", rows])
    return out


def options(t):
    m = [x for x in OPT.finditer(t)]
    if len(m) < 2 or t[: m[0].start()].strip():
        return None
    keep = []
    for x in m:
        if len(keep) < 5 and x[1] == "ABCDE"[len(keep)]:
            keep.append(x)
    if len(keep) < 2:
        return None
    return [t[a.end():(keep[i + 1].start() if i + 1 < len(keep) else len(t))].strip(" \n□☐|") for i, a in enumerate(keep)]


def head(x):
    return re.sub(r"\s*\|.*", "", x, flags=re.S).strip()


def is_key(h):
    return bool(re.search(r"(?<!Short-)\bAnswer (Key|Guide)|Model Answers", h, re.I))


def is_ref(h):
    return bool(re.search(r"\bReferences?\b|\bSources\b", h))


def no_links(t):
    """The text without the sentences that only point to sources."""
    if "http" not in t:
        return t
    t = re.sub(r"https?://\S*[^\s.;،)]", "§", t)
    return " ".join(s for s in re.split(r"(?<=[.])\s+", t) if "§" not in s and "Altafsir" not in s).strip()


def split(b):
    body, key, mode, before = [], [], "body", "body"
    for x in b:
        if x[0] == "h":
            h = head(x[2])
            if is_ref(h) and not is_key(h):
                before = mode if mode != "ref" else before
                mode = "ref"
            elif is_key(h):
                mode = "key"
            elif mode == "ref":
                mode = "body" if x[1] == 1 else before
            elif mode == "key" and x[1] == 1 and not re.search(r"continued", h, re.I):
                mode = "body"
        if mode == "body":
            if x[0] in ("p", "li"):
                t = no_links(x[1])
                if t:
                    body.append([x[0], t, x[2]])
            else:
                body.append(x)
        elif mode == "key":
            key.append(x)
    return body, key


def norm_id(i):
    return re.sub(r"(\D)0+(\d)", r"\1\2", i)


def keys(kb):
    ans, extra = {}, []
    PAIR = r"(" + ID + r")\s*[:.\-–—]?\s*([A-E])(?=[\s;,•|]|$)(?!\))"
    for x in kb:
        if x[0] == "h":
            continue
        for t in [x[1]] if x[0] in ("p", "li") else [" ".join(r) for r in x[1]]:
            c = re.findall(PAIR, t)
            if len(c) >= 2 and len(re.sub(PAIR, "", t).strip(" ;,•|–")) < 25:
                for i, a in c:
                    ans[norm_id(i)] = (a, "")
            elif QRE.match(t):
                for part in re.split(r"\n(?=" + ID + r"[.:]\s)", t):
                    m = QRE.match(part)
                    v = m[2].strip()
                    o = re.match(r"^([A-E])(?:[.)]\s*|\s+[—–-]\s*|\s*$|\s+(?=\())(.*)$", v, re.S)
                    ans[norm_id(m[1])] = (o[1], o[2]) if o else ("", v)
            elif x[0] != "t" and "http" not in t and re.search(r"[Ee]quivalent|Suggested short", t) and "count" not in t:
                # What the learner needs to mark open answers; notes to
                # teachers and editors stay in the Word books.
                extra.append(t)
    return ans, extra


def content(b):
    """(blocks, problems): the book's body with ['mcq', id, question, options,
    letter] and ['w', id, question, model answer or None] in place."""
    body, kb = split(b)
    ans, extra = keys(kb)
    out, prob, used, i = [], [], set(), 0
    # The cover is the lesson's own header.
    while body and body[0][0] != "h":
        body.pop(0)
    while i < len(body):
        x = body[i]
        m = QRE.match(x[1]) if x[0] in ("p", "li") else None
        if not m:
            if x[0] == "p" and LINE.fullmatch(x[1]):
                prob.append("stray answer line")
            else:
                if x[0] in ("p", "li") and options(x[1]):
                    prob.append("options without a question: " + x[1][:80])
                out.append(x)
            i += 1
            continue
        qid, q, op, j = m[1], m[2].strip(), None, i + 1
        if "\n" in q:
            a, _, r = q.partition("\n")
            if options(r):
                q, op = a, options(r)
        if op is None and j < len(body):
            y = body[j]
            if y[0] in ("p", "li"):
                op = options(y[1])
            elif y[0] == "t" and re.match(r"[□☐]", y[1][0][0]):
                op = options(" ".join(c for r in y[1] for c in r))
            j += bool(op)
        while j < len(body) and body[j][0] == "p" and LINE.fullmatch(body[j][1]):
            j += 1
        k = norm_id(qid)
        a = ans.get(k)
        used.add(k)
        if a is None:
            prob.append(qid + ": no answer in the book")
        if op:
            if a and (not a[0] or "ABCDE".index(a[0]) >= len(op)):
                prob.append(qid + ": no valid letter in the key")
            elif a and a[1]:
                n = lambda s: re.sub(r"[^\w\u0600-\u06ff]", "", s).lower()
                t, s = n(op["ABCDE".index(a[0])]), n(a[1])
                if s not in t and t not in s:
                    prob.append(qid + ": the key's words differ from its option")
            out.append(["mcq", qid, q, op, a[0] if a else ""])
        else:
            out.append(["w", qid, q, ((a[0] + ") " if a[0] else "") + a[1]) if a else None])
        i = j
    prob += [k + ": answer without a question" for k in ans if k not in used]
    if extra:
        out += [["note", t] for t in extra]
    return out, prob

# Shared shell for the Surah An-Nas interactive lessons: design, navigation,
# recitation, word highlighting and self-checking exercises.
import html as _html

AUDIO = "https://everyayah.com/data/Minshawy_Murattal_128kbps/114{:03d}.mp3"

VERSES = [
    ("قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ", "Say: I seek refuge in the Lord of humankind."),
    ("مَلِكِ ٱلنَّاسِ", "The Sovereign of humankind."),
    ("إِلَـٰهِ ٱلنَّاسِ", "The God of humankind, worthy of their worship."),
    ("مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ", "From the evil of the whisperer who withdraws."),
    ("ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ", "Who whispers into the inner hearts of humankind."),
    ("مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ", "From among jinn and humankind."),
]
AR_NUM = "٠١٢٣٤٥٦٧٨٩"


def ar_num(n):
    return "".join(AR_NUM[int(d)] for d in str(n))


def e(s):
    return _html.escape(str(s), quote=True)


def ar(s):
    """Arabic run inside English text."""
    return '<span class="ar" dir="rtl" lang="ar">' + e(s) + "</span>"


def rich(s):
    """Plain text with Arabic runs marked automatically."""
    out, buf, is_ar = [], "", None
    for ch in s:
        a = "\u0600" <= ch <= "\u06ff" or "\u0750" <= ch <= "\u077f" or "\ufb50" <= ch <= "\ufefc" or ch in "\u064b\u0670ﷺ"
        if ch in " ,،;:()–—-./'’" and is_ar is not None:
            buf += ch
            continue
        if is_ar is None:
            is_ar = a
        if a != is_ar:
            out.append(ar(buf.rstrip()) + (" " if buf.endswith(" ") else "") if is_ar else e(buf))
            buf, is_ar = "", a
        buf += ch
    if buf:
        out.append(ar(buf) if is_ar else e(buf))
    return "".join(out)


def verse_block(n, words=True, play=True):
    text, tr = VERSES[n - 1]
    toks = text.split(" ")
    inner = (
        " ".join('<button type="button" class="w" data-w="' + e(t) + '">' + e(t) + "</button>" for t in toks)
        if words
        else e(text)
    )
    return (
        '<figure class="verse"><div class="ayah" dir="rtl" lang="ar">'
        + inner
        + ' <span class="end">﴿' + ar_num(n) + "﴾</span></div>"
        + '<figcaption>' + e(tr) + "</figcaption>"
        + (
            '<div class="audio-row"><button type="button" class="play" data-verse="' + str(n) + '">▷ Play verse</button>'
            '<button type="button" class="play" data-repeat="' + str(n) + '">↻ Repeat verse</button>'
            '<small>Mohamed Siddiq Al-Minshawi · محمد صديق المنشاوي</small></div>'
            if play
            else ""
        )
        + "</figure>"
    )


def table(head, rows, cls="", word_col=None):
    """head: list of header strings; rows: list of lists (strings, auto-rich)."""
    h = "".join("<th>" + rich(x) + "</th>" for x in head)
    body = ""
    for r in rows:
        attr = ' data-w="' + e(r[word_col]) + '"' if word_col is not None else ""
        body += "<tr" + attr + ">" + "".join("<td>" + rich(c) + "</td>" for c in r) + "</tr>"
    return '<div class="tbl"><table class="' + cls + '"><thead><tr>' + h + "</tr></thead><tbody>" + body + "</tbody></table></div>"


def ul(items):
    return "<ul>" + "".join("<li>" + rich(x) + "</li>" for x in items) + "</ul>"


def h2(en, a=""):
    return '<h2>' + e(en) + (' <span class="sep">|</span> ' + ar(a) if a else "") + "</h2>"


def h3(en, a=""):
    return '<h3>' + e(en) + (' <span class="sep">|</span> ' + ar(a) if a else "") + "</h3>"


def p(s, cls=""):
    return '<p' + (' class="' + cls + '"' if cls else "") + ">" + rich(s) + "</p>"


def note(s, title="Note"):
    return '<aside class="note"><b>' + e(title) + "</b> " + rich(s) + "</aside>"


def mcq(qid, question, options, answer, layout=""):
    """options: list of strings; answer: letter A–D or index."""
    letters = "ABCDE"
    idx = letters.index(answer) if isinstance(answer, str) else answer
    opts = "".join(
        '<button type="button" class="opt" data-i="' + str(i) + '"><b>' + letters[i] + ".</b> " + rich(o) + "</button>"
        for i, o in enumerate(options)
    )
    return (
        '<div class="mcq ' + layout + '" data-answer="' + str(idx) + '"><p class="q"><b>' + e(qid) + ".</b> " + rich(question) + "</p>"
        '<div class="opts">' + opts + '</div><p class="fb" aria-live="polite"></p></div>'
    )


def quiz(title_en, title_ar, items, intro=""):
    """A scored set of MCQs. items: list of mcq html strings or ("sub", heading)."""
    body = ""
    for it in items:
        if isinstance(it, tuple):
            body += h3(it[1], it[2] if len(it) > 2 else "")
        else:
            body += it
    return (
        '<div class="quiz">' + (h2(title_en, title_ar) if title_en else "") + (p(intro) if intro else "") + body
        + '<div class="score"><b>Score:</b> <span class="got">0</span> / <span class="of">0</span> answered correctly'
        ' <button type="button" class="reset">↻ Try again</button></div></div>'
    )


def written(qid, question, answer=None, lines=2):
    return (
        '<div class="written"><p class="q"><b>' + e(qid) + ".</b> " + rich(question) + "</p>"
        '<textarea rows="' + str(lines) + '" aria-label="' + e(qid) + ' answer" placeholder="Write your answer…"></textarea>'
        + (
            '<details class="model"><summary>Show the model answer</summary><p>' + rich(answer) + "</p></details>"
            if answer
            else ""
        )
        + "</div>"
    )


def classify(items, choices):
    """items: list of (id, word, key). choices: list of (key, label)."""
    rows = ""
    for qid, word, key in items:
        sel = "".join('<option value="' + e(k) + '">' + e(lbl) + "</option>" for k, lbl in choices)
        rows += (
            '<div class="cls-row" data-key="' + e(key) + '"><b>' + e(qid) + "</b> " + ar(word)
            + ' <select aria-label="' + e(qid) + '"><option value="">—</option>' + sel + '</select><span class="mark"></span></div>'
        )
    return '<div class="classify">' + rows + '<button type="button" class="check">Check answers</button> <span class="cls-score"></span></div>'


def fill(rows, head):
    """rows: list of lists where a cell ("?", key) is an input checked against key."""
    h = "".join("<th>" + rich(x) + "</th>" for x in head)
    body = ""
    for r in rows:
        body += "<tr>"
        for c in r:
            if isinstance(c, tuple):
                body += '<td><input dir="rtl" lang="ar" data-key="' + e(c[1]) + '" aria-label="answer"/><span class="mark"></span></td>'
            else:
                body += "<td>" + rich(c) + "</td>"
        body += "</tr>"
    return (
        '<div class="fill"><div class="tbl"><table><thead><tr>' + h + "</tr></thead><tbody>" + body
        + '</tbody></table></div><button type="button" class="check-fill">Check</button> <button type="button" class="show-fill">Show answers</button></div>'
    )


CSS = r"""
:root{--ivory:#FBF7EF;--paper:#fffdf8;--teal:#0E4F55;--teal2:#0a3d42;--turq:#1FA2A6;--gold:#C9A24A;--char:#2B2B2B;--muted:#5f6b6b;--line:#e8dfcd;--ok:#1f7a3d;--bad:#b3261e}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--ivory);color:var(--char);font:16px/1.65 "Inter","Segoe UI",system-ui,sans-serif}
.ar{font-family:"Amiri","Noto Naskh Arabic","Traditional Arabic",serif;font-size:1.12em;unicode-bidi:isolate}
header.top{position:relative;overflow:hidden;background:linear-gradient(135deg,var(--teal),var(--teal2));color:#fff;padding:22px 26px}
header.top::after{content:"";position:absolute;inset:0;opacity:.09;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60' viewBox='0 0 60 60'%3E%3Cg fill='none' stroke='%23fff' stroke-width='1.2'%3E%3Cpath d='M30 4l7.6 18.4L56 30l-18.4 7.6L30 56l-7.6-18.4L4 30l18.4-7.6z'/%3E%3Ccircle cx='30' cy='30' r='9'/%3E%3C/g%3E%3C/svg%3E");pointer-events:none}
header.top .brand{font-size:.78rem;letter-spacing:.14em;text-transform:uppercase;color:#cfe9ea}
header.top h1{margin:6px 0 2px;font-size:1.55rem;display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}
header.top h1 .ar{font-size:1.5rem;color:#f3e3b8}
header.top .meta{color:#d7ecec;font-size:.92rem}
header.top .book{display:inline-block;margin-top:10px;padding:4px 12px;border-radius:99px;background:var(--gold);color:var(--teal2);font-weight:700;font-size:.85rem}
.layout{display:grid;grid-template-columns:250px minmax(0,1fr);gap:22px;max-width:1180px;margin:0 auto;padding:20px}
nav.toc{position:sticky;top:12px;align-self:start;background:var(--paper);border:1px solid var(--line);border-radius:16px;padding:12px}
nav.toc button{display:block;width:100%;text-align:start;border:0;background:none;padding:8px 10px;border-radius:10px;font:inherit;font-size:.92rem;color:var(--char);cursor:pointer}
nav.toc button:hover{background:#f1ebdd}
nav.toc button.on{background:var(--teal);color:#fff}
nav.toc .prog{height:6px;border-radius:99px;background:#eee4d1;margin:10px 4px 4px;overflow:hidden}
nav.toc .prog span{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--turq),var(--teal));transition:width .3s}
nav.toc small{display:block;padding:0 4px;color:var(--muted)}
main section{display:none;background:var(--paper);border:1px solid var(--line);border-radius:18px;padding:22px 26px;animation:in .25s ease}
main section.on{display:block}
@keyframes in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
h2{margin:4px 0 14px;color:var(--teal);font-size:1.35rem}
h3{margin:22px 0 8px;color:var(--teal2);font-size:1.08rem;border-inline-start:4px solid var(--gold);padding-inline-start:10px}
h2 .sep,h3 .sep{color:var(--gold)}
.verse{margin:0 0 16px;padding:18px 20px;border-radius:16px;background:linear-gradient(135deg,#fff,#f6f0e2);border:1px solid var(--line);text-align:center}
.ayah{font-family:"Amiri Quran","Amiri","Noto Naskh Arabic",serif;font-size:2.1rem;line-height:2.1;color:var(--teal2)}
.ayah .w{font:inherit;color:inherit;background:none;border:0;padding:0 2px;border-radius:8px;cursor:pointer}
.ayah .w:hover,.ayah .w.hl{background:#f3e3b8}
.ayah .end{color:var(--gold);font-size:.8em}
.verse figcaption{color:var(--muted);font-style:italic;margin-top:4px}
.audio-row{display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap;margin-top:10px}
.audio-row small{color:var(--muted)}
button.play,.btn,.check,.check-fill,.show-fill,.reset{font:inherit;font-size:.9rem;padding:7px 14px;border-radius:99px;border:1px solid var(--teal);background:#fff;color:var(--teal);cursor:pointer}
button.play:hover,.btn:hover,.check:hover,.check-fill:hover,.show-fill:hover,.reset:hover{background:var(--teal);color:#fff}
button.play.playing{background:var(--turq);border-color:var(--turq);color:#fff}
.surah-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 14px}
.tbl{overflow-x:auto;margin:8px 0 14px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;border:1px solid var(--line)}
th{background:#f1ebdd;color:var(--teal2);text-align:start;padding:9px 12px;font-size:.92rem}
td{padding:9px 12px;border-top:1px solid var(--line);vertical-align:top}
tr.hl td{background:#fdf3d7}
td .ar{font-size:1.25em}
ul{padding-inline-start:22px}
li{margin:4px 0}
.note{margin:12px 0;padding:12px 14px;border-radius:12px;background:#eef7f7;border-inline-start:4px solid var(--turq)}
.note b{color:var(--teal)}
.lead{font-size:1.04rem}
.pager{display:flex;justify-content:space-between;gap:10px;margin-top:22px}
.mcq{margin:14px 0;padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:#fff}
.mcq .q{margin:0 0 10px}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mcq.row .opts{grid-template-columns:repeat(3,1fr)}
.opt{font:inherit;text-align:start;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:#fbf8f1;cursor:pointer}
.opt:hover{border-color:var(--turq)}
.opt.right{background:#e6f4ea;border-color:var(--ok)}
.opt.wrong{background:#fbe9e7;border-color:var(--bad)}
.opt:disabled{cursor:default}
.fb{margin:8px 0 0;font-weight:600;min-height:1em}
.fb.ok{color:var(--ok)}.fb.no{color:var(--bad)}
.score{position:sticky;bottom:10px;margin-top:16px;padding:12px 16px;border-radius:14px;background:var(--teal);color:#fff;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.score .reset{border-color:#fff;color:#fff;background:transparent}
.written{margin:14px 0}
.written .q{margin:0 0 6px}
textarea{width:100%;font:inherit;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fff;resize:vertical}
details.model{margin-top:6px}
details.model summary{cursor:pointer;color:var(--teal);font-weight:600}
details.model p{margin:6px 0;padding:10px 12px;border-radius:10px;background:#f1f8f1}
.classify{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;align-items:center}
.cls-row{padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:#fff;display:flex;gap:8px;align-items:center}
.cls-row select{margin-inline-start:auto;font:inherit;padding:4px 6px;border-radius:8px;border:1px solid var(--line)}
.classify .check{grid-column:1/-1;justify-self:start}
.mark{font-weight:700;margin-inline-start:4px}
.mark.ok{color:var(--ok)}.mark.no{color:var(--bad)}
.fill input{width:100%;font:inherit;font-family:"Amiri",serif;font-size:1.15rem;padding:6px 8px;border:1px solid var(--line);border-radius:8px}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.card{perspective:800px;height:110px;cursor:pointer;border:0;background:none;padding:0;font:inherit}
.card .in{position:relative;width:100%;height:100%;transition:transform .5s;transform-style:preserve-3d}
.card.flip .in{transform:rotateY(180deg)}
.card .f,.card .b{position:absolute;inset:0;display:grid;place-items:center;border-radius:14px;backface-visibility:hidden;padding:8px;text-align:center}
.card .f{background:#fff;border:1px solid var(--line);font-family:"Amiri",serif;font-size:1.6rem;color:var(--teal2)}
.card .b{background:var(--teal);color:#fff;transform:rotateY(180deg)}
.check-list label{display:block;padding:6px 0}
.refs a{color:var(--teal)}
.chip{display:inline-block;padding:2px 10px;border-radius:99px;background:#f3e3b8;color:var(--teal2);font-size:.85rem;font-weight:600}
.toggle{margin:6px 0 12px}
.hide-irab .irab{filter:blur(6px);cursor:pointer}
.hide-irab .irab.show{filter:none}
footer{max-width:1180px;margin:0 auto 30px;padding:0 20px;color:var(--muted);font-size:.82rem}
@media(max-width:820px){header.top{padding:14px 16px}header.top h1{font-size:1.2rem}header.top h1 .ar{font-size:1.2rem}header.top .meta{font-size:.82rem}.layout{grid-template-columns:1fr;padding:12px}nav.toc{position:static;display:flex;flex-wrap:nowrap;overflow-x:auto;gap:4px}nav.toc button{white-space:nowrap;width:auto}nav.toc .prog,nav.toc small{display:none}main section{padding:16px}.opts,.mcq.row .opts{grid-template-columns:1fr}.ayah{font-size:1.7rem}}
"""

JS = r"""
(()=>{
const $=(s,el=document)=>el.querySelector(s),$$=(s,el=document)=>[...el.querySelectorAll(s)];
const secs=$$('main section'),tabs=$$('nav.toc button[data-go]'),seen=new Set();
function go(i){i=Math.max(0,Math.min(secs.length-1,i));secs.forEach((s,k)=>s.classList.toggle('on',k===i));tabs.forEach((t,k)=>t.classList.toggle('on',k===i));seen.add(i);if(tabs[i]&&tabs[i].parentElement.scrollWidth>tabs[i].parentElement.clientWidth)tabs[i].parentElement.scrollLeft=tabs[i].offsetLeft-12;const pr=$('nav.toc .prog span');if(pr)pr.style.width=Math.round(seen.size*100/secs.length)+'%';const c=$('nav.toc small');if(c)c.textContent=seen.size+' of '+secs.length+' sections visited';window.scrollTo({top:0});}
tabs.forEach((t,k)=>t.addEventListener('click',()=>go(k)));
document.addEventListener('click',e=>{const n=e.target.closest('[data-next]'),b=e.target.closest('[data-prev]');const cur=secs.findIndex(s=>s.classList.contains('on'));if(n)go(cur+1);if(b)go(cur-1);});
go(0);
// Recitation: Al-Minshawi, verse by verse.
const audio=new Audio();let queue=[],repeat=0,btn=null;
const URL_=n=>'https://everyayah.com/data/Minshawy_Murattal_128kbps/114'+String(n).padStart(3,'0')+'.mp3';
function stop(){audio.pause();queue=[];repeat=0;if(btn)btn.classList.remove('playing');btn=null;}
function playNext(){if(repeat){audio.currentTime=0;audio.play();return;}if(!queue.length){stop();return;}audio.src=URL_(queue.shift());audio.play().catch(()=>{stop();alert('The recitation needs an internet connection.');});}
audio.addEventListener('ended',playNext);
document.addEventListener('click',e=>{const b=e.target.closest('button.play');if(!b)return;if(btn===b){stop();return;}stop();btn=b;b.classList.add('playing');if(b.dataset.verse){queue=[+b.dataset.verse];}else if(b.dataset.repeat){queue=[+b.dataset.repeat];repeat=1;}else if(b.dataset.surah){queue=[1,2,3,4,5,6];}playNext();});
// Words: a word in the verse lights up its row in the tables.
const norm=s=>s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'').replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').trim();
document.addEventListener('click',e=>{const w=e.target.closest('.ayah .w');if(!w)return;const sec=w.closest('section');const key=norm(w.dataset.w);$$('.w',sec).forEach(x=>x.classList.toggle('hl',x===w));$$('tr[data-w]',sec).forEach(r=>{const k=norm(r.dataset.w);const on=k===key||key.endsWith(k)&&k.length>1||k.endsWith(key)&&key.length>1;r.classList.toggle('hl',on);if(on)r.scrollIntoView({block:'nearest',behavior:'smooth'});});});
// Multiple choice with instant feedback and a score per quiz.
function score(q){if(!q)return;const all=$$('.mcq',q),done=all.filter(m=>m.dataset.done),ok=done.filter(m=>m.dataset.done==='ok');$('.got',q).textContent=ok.length;$('.of',q).textContent=all.length;}
$$('.quiz').forEach(score);
document.addEventListener('click',e=>{const o=e.target.closest('.opt');if(!o)return;const m=o.closest('.mcq');if(m.dataset.done)return;const a=+m.dataset.answer,i=+o.dataset.i;const opts=$$('.opt',m);opts.forEach(x=>x.disabled=true);opts[a].classList.add('right');const fb=$('.fb',m);if(i===a){m.dataset.done='ok';fb.textContent='✓ Correct';fb.className='fb ok';}else{o.classList.add('wrong');m.dataset.done='no';fb.textContent='✗ Not quite. The correct answer is highlighted.';fb.className='fb no';}score(m.closest('.quiz'));});
document.addEventListener('click',e=>{const r=e.target.closest('.reset');if(!r)return;const q=r.closest('.quiz');$$('.mcq',q).forEach(m=>{delete m.dataset.done;$$('.opt',m).forEach(x=>{x.disabled=false;x.classList.remove('right','wrong');});const fb=$('.fb',m);fb.textContent='';fb.className='fb';});score(q);q.scrollIntoView({behavior:'smooth'});});
// Classification and fill-in exercises.
document.addEventListener('click',e=>{const c=e.target.closest('.classify .check');if(!c)return;const box=c.closest('.classify');let ok=0;const rows=$$('.cls-row',box);rows.forEach(r=>{const v=$('select',r).value,m=$('.mark',r);if(v===r.dataset.key){ok++;m.textContent='✓';m.className='mark ok';}else{m.textContent=v?'✗ '+r.dataset.key:'✗';m.className='mark no';}});$('.cls-score',box).textContent=ok+' / '+rows.length;});
document.addEventListener('click',e=>{const c=e.target.closest('.check-fill,.show-fill');if(!c)return;const box=c.closest('.fill');$$('input',box).forEach(i=>{const m=i.nextElementSibling;if(c.classList.contains('show-fill')){i.value=i.dataset.key;m.textContent='';return;}const ok=norm(i.value)===norm(i.dataset.key);m.textContent=ok?'✓':'✗';m.className='mark '+(ok?'ok':'no');});});
// Flash cards and the i'rab self-test.
document.addEventListener('click',e=>{const c=e.target.closest('.card');if(c)c.classList.toggle('flip');const ir=e.target.closest('.hide-irab .irab');if(ir)ir.classList.toggle('show');});
$$('.toggle input').forEach(t=>t.addEventListener('change',()=>{const s=t.closest('section');s.classList.toggle('hide-irab',t.checked);$$('.irab',s).forEach(x=>x.classList.remove('show'));}));
})();
"""


def page(book_en, book_ar, subtitle, sections, foot):
    """sections: list of (nav label, html). Builds the whole lesson file."""
    nav = "".join('<button type="button" data-go>' + e(lbl) + "</button>" for lbl, _ in sections)
    body = ""
    for i, (lbl, content) in enumerate(sections):
        pager = '<div class="pager">' + (
            '<button type="button" class="btn" data-prev>← Previous</button>' if i else "<span></span>"
        ) + ('<button type="button" class="btn" data-next>Next →</button>' if i < len(sections) - 1 else "<span></span>") + "</div>"
        body += "<section>" + content + pager + "</section>"
    return (
        '<!doctype html><html lang="en"><head><meta charset="utf-8"/>'
        '<meta name="viewport" content="width=device-width,initial-scale=1"/>'
        "<title>Lesson 01 · Surah An-Nās · " + e(book_en) + "</title>"
        '<link rel="preconnect" href="https://fonts.googleapis.com"/>'
        '<link href="https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Amiri:wght@400;700&family=Inter:wght@400;600;700&display=swap" rel="stylesheet"/>'
        "<style>" + CSS + "</style></head><body>"
        '<header class="top"><div class="brand">Arabic Light Academy · ' + ar("عَرَبِيَّةُ الْقُرْآنِ") + " · Qur'anic Arabic</div>"
        "<h1>Lesson 01 · Surah An-Nās " + ar("سُورَةُ النَّاسِ") + "</h1>"
        '<div class="meta">Chapter 114 • 6 verses • Juzʾ 30 · ' + e(subtitle) + "</div>"
        '<span class="book">' + e(book_en) + " · " + ar(book_ar) + "</span></header>"
        '<div class="layout"><nav class="toc" aria-label="Lesson sections">' + nav
        + '<div class="prog"><span></span></div><small></small></nav><main>' + body + "</main></div>"
        "<footer>" + foot + "</footer><script>" + JS + "</script></body></html>"
    )


REFS = [
    ("Qur'anic text and verse numbering", "https://quran.com/an-nas"),
    ("Sūrah introduction and cause-of-revelation discussion · Ibn ʿĀshūr", "https://quran.com/ar/an-nas/info"),
    ("Tafsīr al-Saʿdī, Sūrat al-Nās", "https://quran.ksu.edu.sa/tafseer/saadi/sura114.htm"),
    ("Quranic Arabic Corpus, Sūrah 114 word-by-word morphology", "https://corpus.quran.com/wordbyword.jsp?chapter=114&verse=1"),
    ("Muḥyī al-Dīn al-Darwīsh, Iʿrāb al-Qurʾān wa Bayānuh", "https://quranpedia.app/uloom/darwish/sura114-aya1.html"),
]


def refs(items=REFS, extra=""):
    return (
        h2("References and editorial basis", "الْمَرَاجِعُ")
        + '<ul class="refs">'
        + "".join('<li>' + rich(t) + ' — <a href="' + e(u) + '" target="_blank" rel="noopener">' + e(u) + "</a></li>" for t, u in items)
        + "</ul>"
        + (p(extra) if extra else "")
    )


FOOT = "© Arabic Light Academy · Qur'anic Arabic · Lesson 01. The Qur'anic text is primary; English translations, examples and explanations are original educational wording. Recitation: Al-Minshawi (EveryAyah), internet connection required."

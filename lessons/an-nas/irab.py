import sys
sys.path.insert(0, sys.path[0])
from common import *

GEN_PREP = "Genitive noun after the preposition"
MUDAF_ILAYH = "مُضَافٌ إِلَيْهِ: the genitive second member of an iḍāfah."


def irab_table(rows):
    body = ""
    for w, a, en in rows:
        body += ('<tr data-w="' + e(w) + '"><td>' + ar(w) + '</td><td class="irab" dir="rtl" lang="ar"><span class="ar">' + e(a)
                 + "</span></td><td>" + rich(en) + "</td></tr>")
    return ('<div class="tbl"><table><thead><tr><th>Qur\'anic word / part</th><th>Detailed Arabic iʿrāb · ' + ar("الإِعْرَابُ")
            + "</th><th>English reading guide</th></tr></thead><tbody>" + body + "</tbody></table></div>")


def verse(n, rows, reading=""):
    return (
        h2("Verse " + str(n) + " — Detailed Analysis", "الْآيَةُ " + ar_num(n)) + verse_block(n)
        + '<label class="toggle"><input type="checkbox"/> Self-test: hide the Arabic iʿrāb (tap a cell to reveal it)</label>'
        + irab_table(rows) + (note(reading, "Reading note:") if reading else "")
    )


GENITIVE_NOTE = "These genitive descriptions continue the construction begun with بِرَبِّ in verse 1. Classical grammarians discuss several acceptable analyses."

intro = (
    h2("How to Read the Analyses", "مُقَدِّمَةٌ إِلَى الْإِعْرَابِ")
    + p("This companion reference explains every word and grammatical relation in Sūrat al-Nās. Work through the Student Book first. The Arabic column gives detailed parsing, while the English reading guide clarifies the technical function. Alternative classical grammatical analyses are identified rather than suppressed.")
    + p("Tap a word in the verse to highlight its analysis. Turn on the self-test to hide the Arabic column, try the iʿrāb yourself, then tap each cell to check.")
    + table(["Arabic term", "Meaning in English"], [
        ["حَرْفُ جَرٍّ", "Preposition, followed by a genitive noun."],
        ["مَجْرُورٌ", "Genitive; often with a kasrah ending in this lesson."],
        ["مُضَافٌ / مُضَافٌ إِلَيْهِ", "The first and second noun in a genitive construction."],
        ["فِعْلُ أَمْرٍ", "Imperative verb expressing a command."],
        ["فِعْلٌ مُضَارِعٌ", "Imperfect / present-tense verb."],
        ["نَعْتٌ / بَدَلٌ / عَطْفُ بَيَانٍ", "Adjectival, appositional or explanatory linking terms."],
        ["مَعْطُوفٌ", "A word joined to an earlier one by a conjunction; it takes the same case."],
        ["صِلَةُ الْمَوْصُولِ", "Clause following a relative pronoun."]])
)

v = [
    verse(1, [
        ("قُلْ", "فعل أمر مبني على السكون، والفاعل ضمير مستتر وجوبًا تقديره «أنت».", "Imperative verb, built on sukūn; its subject is an understood 'you' (أَنْتَ)."),
        ("أَعُوذُ", "فعل مضارع مرفوع بالضمة الظاهرة، والفاعل ضمير مستتر وجوبًا تقديره «أنا». وجملة «أعوذ» مقول القول في محل نصب.", "Present (imperfect) verb, nominative (مَرْفُوع) with ḍammah; its subject is an understood 'I' (أَنَا). The clause is what is said after قُلْ (مَقُولُ الْقَوْلِ)."),
        ("بِـ", "حرف جر.", "Preposition; governs a following genitive noun."),
        ("رَبِّ", "اسم مجرور بالباء، وعلامة جره الكسرة الظاهرة، وهو مضاف، والجار والمجرور متعلقان بـ«أعوذ».", "Genitive after the preposition بِـ, and also مُضَاف. The phrase بِرَبِّ is linked to أَعُوذُ."),
        ("ٱلنَّاسِ", "مضاف إليه مجرور بالكسرة الظاهرة.", MUDAF_ILAYH),
    ]),
    verse(2, [
        ("مَلِكِ", "تابع مجرور لكلمة «رَبِّ» في الآية الأولى؛ من أوجه إعرابه البدل أو عطف البيان أو النعت عند المعربين، وهو مضاف.", "Genitive because it follows رَبِّ (تابع): analysed as a substitute (بَدَل), an explanatory apposition (عَطْفُ بَيَانٍ) or an adjective (نَعْت). It is also مُضَاف."),
        ("ٱلنَّاسِ", "مضاف إليه مجرور بالكسرة الظاهرة.", MUDAF_ILAYH),
    ], GENITIVE_NOTE),
    verse(3, [
        ("إِلَـٰهِ", "تابع مجرور للوصف السابق لله تعالى، وله أوجه البدل أو عطف البيان أو النعت، وهو مضاف.", "Genitive because it follows the earlier description (تابع): بَدَل, عَطْفُ بَيَانٍ or نَعْت. It is also مُضَاف."),
        ("ٱلنَّاسِ", "مضاف إليه مجرور بالكسرة الظاهرة.", MUDAF_ILAYH),
    ], GENITIVE_NOTE),
    verse(4, [
        ("مِنْ", "حرف جر، والجار والمجرور متعلقان بالفعل «أعوذ» في الآية الأولى.", "Preposition; the phrase مِن شَرِّ is linked to أَعُوذُ in verse 1."),
        ("شَرِّ", "اسم مجرور بمن وعلامة جره الكسرة، وهو مضاف.", "Genitive after the preposition مِنْ, and also مُضَاف."),
        ("ٱلْوَسْوَاسِ", "مضاف إليه مجرور بالكسرة الظاهرة.", MUDAF_ILAYH),
        ("ٱلْخَنَّاسِ", "نعت مجرور لـ«الوسواس»، وعلامة جره الكسرة الظاهرة.", "Adjective (نَعْت) describing ٱلْوَسْوَاسِ, so it is genitive like it."),
    ]),
    verse(5, [
        ("ٱلَّذِى", "اسم موصول مبني في محل جر نعت للوسواس، أو بدل منه على وجه معتبر.", "Relative pronoun, indeclinable (مَبْنِيّ); in the genitive position as an adjective of ٱلْوَسْوَاسِ, or a substitute for it."),
        ("يُوَسْوِسُ", "فعل مضارع مرفوع، والفاعل ضمير مستتر تقديره «هو». وجملة «يوسوس» صلة الموصول لا محل لها من الإعراب.", "Present verb, nominative (مَرْفُوع); its subject is an understood 'he' (هُوَ). The clause is the صِلَة of ٱلَّذِى and has no grammatical position."),
        ("فِى", "حرف جر.", "Preposition; governs a following genitive noun."),
        ("صُدُورِ", "اسم مجرور بفي وعلامة جره الكسرة، وهو مضاف، والجار والمجرور متعلقان بـ«يوسوس».", "Genitive after فِى, and also مُضَاف. The phrase فِى صُدُورِ is linked to يُوَسْوِسُ."),
        ("ٱلنَّاسِ", "مضاف إليه مجرور بالكسرة الظاهرة.", MUDAF_ILAYH),
    ], "The full treatment of relative pronouns and subordinate clauses belongs to a later grammar lesson; they are named here for accurate iʿrāb."),
    verse(6, [
        ("مِنَ", "حرف جر، فُتحت نونه لالتقاء الساكنين عند الوصل.", "Preposition; its nūn takes fatḥah to avoid two consecutive sukūns in connected reading."),
        ("ٱلْجِنَّةِ", "اسم مجرور بمن وعلامة جره الكسرة؛ وشبه الجملة تتمة تبين مصادر الوسوسة. في متعلقه توجيهات أخرى.", "Genitive after مِنَ. The phrase names the sources of the whispering; grammarians give more than one view of what it attaches to."),
        ("وَ", "حرف عطف.", "Conjunction 'and'."),
        ("ٱلنَّاسِ", "معطوف على «الجِنَّةِ» مجرور، وعلامة جره الكسرة الظاهرة.", "Joined by وَ to ٱلْجِنَّةِ (مَعْطُوف), so it is genitive like it."),
    ]),
]

review = (
    h2("Cumulative Grammar Review", "مُرَاجَعَةُ الْقَوَاعِدِ")
    + h3("Parts of speech", "أَقْسَامُ الْكَلِمَةِ") + p("Identify a noun such as رَبِّ, a verb such as قُلْ, and a particle such as مِنْ.")
    + classify([("", "رَبِّ", "N"), ("", "قُلْ", "V"), ("", "مِنْ", "P"), ("", "يُوَسْوِسُ", "V"), ("", "فِى", "P"), ("", "صُدُورِ", "N")],
               [("N", "Noun · اسم"), ("V", "Verb · فعل"), ("P", "Particle · حرف")])
    + h3("Imperative and present", "الْأَمْرُ وَالْمُضَارِعُ") + p("Compare قُلْ with أَعُوذُ and يُوَسْوِسُ.")
    + quiz("", "", [
        mcq("R1", "Which of these is an imperative?", ["أَعُوذُ", "قُلْ", "يُوَسْوِسُ", "ٱلَّذِى"], "B"),
        mcq("R2", "What is the subject of أَعُوذُ?", ["أَنْتَ", "هُوَ", "أَنَا", "ٱلنَّاسِ"], "C"),
        mcq("R3", "What is the iʿrāb of the clause يُوَسْوِسُ?", ["مقول القول في محل نصب", "صلة الموصول لا محل لها من الإعراب", "نعت مجرور", "مضاف إليه"], "B"),
        mcq("R4", "Why is ٱلنَّاسِ in verse 6 genitive?", ["It is مُضَافٌ إِلَيْهِ", "It follows فِى", "It is joined by وَ to ٱلْجِنَّةِ", "It is the subject"], "C"),
        mcq("R5", "What is ٱلْخَنَّاسِ in verse 4?", ["مضاف إليه", "نعت مجرور لـ«الوسواس»", "فعل مضارع", "حرف جر"], "B"),
    ])
    + h3("Prepositions", "حُرُوفُ الْجَرِّ") + p("Locate بِـ, مِنْ and فِى, and identify the genitive noun each governs.")
    + fill([["بِـ", ("?", "رَبِّ")], ["مِنْ", ("?", "شَرِّ")], ["فِى", ("?", "صُدُورِ")], ["مِنَ", ("?", "ٱلْجِنَّةِ")]], ["Preposition", "Genitive noun it governs"])
    + h3("Iḍāfah", "الْإِضَافَةُ") + p("Find the first and second members in رَبِّ ٱلنَّاسِ and صُدُورِ ٱلنَّاسِ.")
    + fill([["رَبِّ ٱلنَّاسِ", ("?", "رَبِّ"), ("?", "ٱلنَّاسِ")], ["صُدُورِ ٱلنَّاسِ", ("?", "صُدُورِ"), ("?", "ٱلنَّاسِ")], ["شَرِّ ٱلْوَسْوَاسِ", ("?", "شَرِّ"), ("?", "ٱلْوَسْوَاسِ")]],
           ["Phrase", "مُضَاف", "مُضَافٌ إِلَيْهِ"])
    + h3("Advanced notes", "مُلَاحَظَاتٌ مُتَقَدِّمَةٌ")
    + p("The alternatives for descriptive nouns, the relative pronoun, and the final مِنَ are included for teachers, not as core memorization rules for Lesson 01.")
)

refp = refs([
    ("Qur'anic text and translation basis", "https://quran.com/an-nas"),
    ("al-Saʿdī, Tafsīr al-Nās", "https://quran.ksu.edu.sa/tafseer/saadi/sura114.htm"),
    ("Qur'anic Arabic Corpus, word-by-word", "https://corpus.quran.com/wordbyword.jsp?chapter=114&verse=1"),
    ("al-Darwīsh, Iʿrāb al-Qurʾān", "https://quranpedia.app/uloom/darwish/sura114-aya1.html")])

sections = [("How to read", intro)] + [("Verse " + str(i + 1), x) for i, x in enumerate(v)] + [("Grammar review", review), ("References", refp)]
open(sys.argv[1], "w").write(page("Iʿrāb Book", "كِتَابُ الْإِعْرَابِ", "Detailed word-by-word grammatical analysis • الإِعْرَابُ التَّفْصِيلِيُّ", sections, FOOT))

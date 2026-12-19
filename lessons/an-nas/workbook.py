import sys
sys.path.insert(0, sys.path[0])
from common import *

howto = (
    h2("How to use this book", "كَيْفَ تَسْتَخْدِمُ هَذَا الْكِتَابَ")
    + ul(["Study each verse in the Student Book before answering the related questions.",
          "Answer orally first, then write clearly. Use the Iʿrāb Book only after attempting the grammar questions.",
          "Every Qur'anic citation or phrase in these exercises is from Sūrat al-Nās, our first studied surah.",
          "Write your answer, then open “Show the model answer” to check yourself. Multiple-choice questions are marked at once."])
    + '<div class="surah-bar"><button type="button" class="play" data-surah="1">▷ Listen to the whole surah</button>'
    '<small>Mohamed Siddiq Al-Minshawi · محمد صديق المنشاوي</small></div>'
    + '<div class="verse"><div class="ayah" dir="rtl" lang="ar">'
    + " ".join(e(t) + ' <span class="end">﴿' + ar_num(i + 1) + "﴾</span>" for i, (t, _) in enumerate(VERSES))
    + "</div></div>"
    + note("Your written answers stay on this page while it is open; they are not saved when you leave. Use a notebook for answers you want to keep.", "Tip:")
)

match = (
    '<p class="q"><b>A6.</b> Match each word with its English meaning:</p>'
    + classify([("", "مَلِكِ", "b"), ("", "صُدُورِ", "a"), ("", "شَرِّ", "c"), ("", "ٱلنَّاسِ", "d")],
               [("a", "a. chests"), ("b", "b. Sovereign"), ("c", "c. evil"), ("d", "d. humankind")])
)

secA = (
    h2("Section A — Qur'anic Understanding", "قِسْمُ الْقُرْآنِ")
    + written("A1", "In your own words, what does أَعُوذُ mean?", "I seek refuge; I turn to Allah and ask for His protection.")
    + written("A2", "Write the three descriptions of Allah from verses 1–3 in the order given.", "رَبِّ (Lord), then مَلِكِ (Sovereign), then إِلَـٰهِ (God).")
    + written("A3", "Which danger is described in verse 4? What does ٱلْخَنَّاسِ add to the description?", "The evil of the whisperer (ٱلْوَسْوَاسِ): harmful, hidden suggestions. ٱلْخَنَّاسِ adds that he withdraws or retreats, especially when Allah is remembered.", 3)
    + written("A4", "What does verse 5 tell us about the whisperer and the location of whispering?", "He whispers hidden suggestions, and the place is صُدُورِ ٱلنَّاسِ: people's chests, their inner hearts and thoughts.")
    + written("A5", "From which two kinds of beings can harmful whispers come, according to verse 6?", "From jinn (ٱلْجِنَّةِ) and from people (ٱلنَّاسِ).")
    + match
    + written("A7", "How many times does the word ٱلنَّاسِ occur in the surah?", "Five times (verses 1, 2, 3, 5 and 6).", 1)
    + written("A8", "Write a two-sentence English summary of the complete surah.", "Allah teaches us to seek refuge in Him, the Lord, Sovereign and God of humankind. We ask His protection from the hidden whisperer who withdraws, whether from jinn or from people.", 3)
    + quiz("", "", [
        h3("Multiple choice — Qur'anic understanding", "اخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ"),
        mcq("A-M1", "Which statement summarizes verses 1–3?", ["A list of human kings", "Allah is Lord, Sovereign and God of people", "Instructions about travel", "A description of the jinn alone"], "B"),
        mcq("A-M2", "Which verse says where the whispering occurs?", ["Verse 2", "Verse 3", "Verse 5", "Verse 1"], "C"),
        mcq("A-M3", "Who is instructed by قُلْ in the first verse?", ["The Prophet, and through him the believer", "The whisperer", "The jinn alone", "The people addressed as kings"], "A"),
        mcq("A-M4", "According to verse 6, harmful whispering may be associated with …", ["Jinn alone", "People alone", "Angels", "Both jinn and people"], "D"),
        mcq("A-M5", "What does the word شَرِّ refer to?", ["Evil or harm", "Sovereignty", "Speech", "A human chest"], "A"),
    ])
)

secB = (
    h2("Section B — Grammar and Morphology", "قِسْمُ النَّحْوِ وَالصَّرْفِ")
    + '<p class="q"><b>B1.</b> Find all three verbs in the surah. For each, say whether it is imperative or present tense, and give the person.</p>'
    + fill([[("?", "قُلْ"), "Imperative", "2nd masculine singular (أَنْتَ)"],
            [("?", "أَعُوذُ"), "Present", "1st singular (أَنَا)"],
            [("?", "يُوَسْوِسُ"), "Present", "3rd masculine singular (هُوَ)"]], ["Verb", "Form", "Person"])
    + written("B2", "Identify the preposition in each phrase: بِرَبِّ ٱلنَّاسِ — مِن شَرِّ — فِى صُدُورِ ٱلنَّاسِ.", "بِـ — مِن — فِى")
    + written("B3", "In رَبِّ ٱلنَّاسِ, which word is مُضَاف and which is مُضَافٌ إِلَيْهِ?", "رَبِّ is مُضَاف; ٱلنَّاسِ is مُضَافٌ إِلَيْهِ.")
    + written("B4", "Identify the noun governed by مِنْ in مِنْ شَرِّ and explain its case.", "شَرِّ; it is genitive (مَجْرُور) because it follows the preposition مِنْ.")
    + '<p class="q"><b>B5.</b> Classify each item as noun, verb or particle.</p>'
    + classify([("", "قُلْ", "V"), ("", "رَبِّ", "N"), ("", "مِنْ", "P")], [("N", "Noun"), ("V", "Verb"), ("P", "Particle")])
    + written("B6", "Which is imperative: قُلْ or أَعُوذُ? Which is a present verb?", "قُلْ is imperative; أَعُوذُ is a present verb.")
    + written("B7", "Find two examples of iḍāfah from Sūrat al-Nās and name each مُضَافٌ إِلَيْهِ.", "رَبِّ ٱلنَّاسِ and صُدُورِ ٱلنَّاسِ (also مَلِكِ ٱلنَّاسِ، إِلَـٰهِ ٱلنَّاسِ، شَرِّ ٱلْوَسْوَاسِ). In each, the second noun (ٱلنَّاسِ / ٱلْوَسْوَاسِ) is مُضَافٌ إِلَيْهِ.")
    + written("B8", "Find the three prepositions بِـ, مِنْ and فِى in their Qur'anic phrases.", "بِرَبِّ ٱلنَّاسِ — مِن شَرِّ ٱلْوَسْوَاسِ — فِى صُدُورِ ٱلنَّاسِ")
    + '<p class="q"><b>B9.</b> Complete the chart with forms for study (these are not additional Qur\'anic quotations).</p>'
    + fill([["قَالَ", ("?", "يَقُولُ"), "to say"], ["عَاذَ", ("?", "يَعُوذُ"), "to seek refuge"], [("?", "وَسْوَسَ"), "يُوَسْوِسُ", "to whisper"]], ["Past", "Present", "Meaning"])
    + quiz("", "", [
        h3("Multiple choice — Grammar and morphology", "اخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ"),
        mcq("B-M1", "What is the hidden subject of قُلْ?", ["أَنَا", "أَنْتَ", "هُوَ", "نَحْنُ"], "B"),
        mcq("B-M2", "Which pair consists of the two present-tense verbs in the surah?", ["قُلْ and مَلِكِ", "أَعُوذُ and قُلْ", "شَرِّ and يُوَسْوِسُ", "أَعُوذُ and يُوَسْوِسُ"], "D"),
        mcq("B-M3", "Which word is genitive because of the preposition فِى?", ["قُلْ", "أَعُوذُ", "صُدُورِ", "ٱلَّذِى"], "C"),
        mcq("B-M4", "In صُدُورِ ٱلنَّاسِ, which word is the مُضَافٌ إِلَيْهِ?", ["صُدُورِ", "ٱلنَّاسِ", "فِى", "يُوَسْوِسُ"], "B"),
        mcq("B-M5", "Which grammatical category does يُوَسْوِسُ belong to?", ["Present-tense verb", "Preposition", "Noun", "Imperative verb"], "A"),
        mcq("B-M6", "Which expression contains a preposition and a genitive noun?", ["قُلْ أَعُوذُ", "يُوَسْوِسُ", "مَلِكِ ٱلنَّاسِ", "فِى صُدُورِ"], "D"),
    ])
)

secC = (
    h2("Section C — Rhetorical Features", "قِسْمُ اللَّمَسَاتِ الْبَلَاغِيَّةِ")
    + written("C1", "What effect does the command قُلْ have at the beginning of the surah?", "It teaches directly: it gives the believer the very words to say when seeking refuge.")
    + written("C2", "Explain the meaningful sequence: first رَبِّ, then مَلِكِ, then إِلَـٰهِ.", "It moves from care and lordship, to sovereignty and authority, to the right to be worshipped.", 3)
    + written("C3", "Why might the word ٱلنَّاسِ be repeated rather than replaced by a pronoun?", "Deliberate repetition gives each description its own emphasis and keeps its link to humankind explicit.")
    + written("C4", "How do ٱلْوَسْوَاسِ and ٱلْخَنَّاسِ together strengthen the description of hidden temptation?", "Together they paint a vivid picture: one who whispers again and again, then withdraws and hides.", 3)
    + written("C5", "What does the relative clause in verse 5 add beyond the name of the whisperer?", "It clarifies his action and its place: he whispers into people's inner hearts.")
    + quiz("", "", [
        h3("Multiple choice — Rhetorical features", "اخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ"),
        mcq("C-M1", "Why is ٱلنَّاسِ repeated in the first three verses?", ["To list three unrelated groups", "Because it is a verb", "To stress each description's connection to people", "To indicate a new speaker each time"], "C"),
        mcq("C-M2", "What is the progression رَبِّ → مَلِكِ → إِلَـٰهِ?", ["Care and lordship, authority, then worship", "Past, present, then imperative", "Jinn, humans, then angels", "A comparison of three human rulers"], "A"),
        mcq("C-M3", "What picture do ٱلْوَسْوَاسِ and ٱلْخَنَّاسِ create together?", ["An audible public speech", "A command to travel", "A person in a garden", "Whispering followed by withdrawal"], "D"),
        mcq("C-M4", "What does the conclusion مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ emphasize?", ["Only visible enemies", "Both unseen and human sources", "The date of revelation", "The number of verses"], "B"),
    ])
)

secD = (
    h2("Section D — Language Benefits", "قِسْمُ الْفَوَائِدِ اللُّغَوِيَّةِ")
    + written("D1", "Separate the particle and noun in بِرَبِّ, and give the role of each part.", "بِـ + رَبِّ: بِـ is a preposition (particle); رَبِّ is a noun, genitive after it.")
    + written("D2", "Explain the difference between قُلْ and أَعُوذُ in speaker/person and grammatical form.", "قُلْ is an imperative addressed to 'you' (أَنْتَ); أَعُوذُ is a present verb in the first person 'I' (أَنَا).")
    + written("D3", "Explain in English why يُوَسْوِسُ is a present verb and قُلْ is an imperative.", "يُوَسْوِسُ begins with the present prefix يُـ and describes an ongoing action by 'he'; قُلْ is a direct command to one person.")
    + written("D4", "Write the noun and its genitive partner in the phrase صُدُورِ ٱلنَّاسِ.", "صُدُورِ (مُضَاف) and ٱلنَّاسِ (مُضَافٌ إِلَيْهِ).", 1)
    + written("D5", "What does ٱلْجِنَّةِ mean in verse 6? Why is its vowel important?", "It means the jinn. Read with kasrah (ٱلْجِنَّةِ); with a different first vowel it would be a different word (a garden).")
    + quiz("", "", [
        h3("Multiple choice — Language benefits", "اخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ"),
        mcq("D-M1", "How should بِرَبِّ be separated for study?", ["بِـ + رَبِّ", "بِرْ + بِّ", "بِرَبِّ + ٱلنَّاسِ", "بِـ + قُلْ"], "A"),
        mcq("D-M2", "Which word in verse 6 means jinn, rather than a garden?", ["ٱلنَّاسِ", "صُدُورِ", "شَرِّ", "ٱلْجِنَّةِ"], "D"),
        mcq("D-M3", "What is the singular of صُدُورِ?", ["صَدِير", "صَادِر", "صَدْر", "صُدُور"], "C"),
    ])
)

final = (
    h2("Final Surah Assessment", "مُرَاجَعَةُ السُّورَةِ")
    + p("Complete the written whole-surah questions (20 marks). Then choose answers to the two consolidation questions.")
    + written("1", "Translate أَعُوذُ. (1 mark)", "I seek refuge.", 1)
    + written("2", "Name the three descriptions of Allah in verses 1–3. (3 marks)", "رَبِّ، مَلِكِ، إِلَـٰهِ — Lord, Sovereign, God.", 1)
    + written("3", "Identify the two present-tense verbs. (2 marks)", "أَعُوذُ، يُوَسْوِسُ", 1)
    + written("4", "Name the imperative verb. (1 mark)", "قُلْ", 1)
    + written("5", "Explain the meaning of ٱلْخَنَّاسِ in simple English. (2 marks)", "The one who retreats or withdraws.", 1)
    + written("6", "Find two prepositions in the surah and identify the nouns they govern. (2 marks)", "بِـ → رَبِّ; مِنْ → شَرِّ; فِى → صُدُورِ; مِنَ → ٱلْجِنَّةِ (any two).")
    + written("7", "Identify the مُضَافٌ إِلَيْهِ in صُدُورِ ٱلنَّاسِ. (1 mark)", "ٱلنَّاسِ", 1)
    + written("8", "What tense is يُوَسْوِسُ? Identify its subject. (2 marks)", "Present tense; its subject is understood as هُوَ (he).", 1)
    + written("9", "Name both groups mentioned in verse 6. (2 marks)", "Jinn and people.", 1)
    + written("10", "Summarise the surah's meaning and one rhetorical feature. (4 marks)", "An accurate summary: seeking refuge in Allah, Lord, Sovereign and God of people, from the hidden whisperer among jinn and people; plus one insight, e.g. the progression رَبِّ → مَلِكِ → إِلَـٰهِ, or the repetition of ٱلنَّاسِ.", 3)
    + quiz("", "", [
        h3("Final multiple choice — Whole-surah review", "اخْتَرِ الْإِجَابَةَ الصَّحِيحَةَ"),
        mcq("F-M1", "Which pair of phrases is governed by أَعُوذُ in the connected sentence?", ["مَلِكِ ٱلنَّاسِ and إِلَـٰهِ ٱلنَّاسِ alone", "بِرَبِّ ٱلنَّاسِ and مِن شَرِّ ٱلْوَسْوَاسِ", "قُلْ and يُوَسْوِسُ", "ٱلَّذِى and ٱلْخَنَّاسِ alone"], "B"),
        mcq("F-M2", "Which summary combines the surah's grammar and meaning correctly?", ["Three independent commands about kings", "A narrative of travel in past tense", "A connected act of seeking Allah's protection from whispering", "A list of gardens and chest parts"], "C"),
    ])
)

key = (
    h2("Answer Key for Checking", "مِفْتَاحُ الْإِجَابَةِ")
    + p("Teacher and self-study reference. Equivalent accurate wording should receive credit.")
    + '<details class="model"><summary>Show the written answer key</summary>'
    + table(["Question(s)", "Expected answer"], [
        ["A1–A4", "Seek refuge / protection; Lord, Sovereign and God; harmful hidden whispering and withdrawal; verse 5 describes the whisperer acting upon human hearts."],
        ["A5–A8", "Jinn and people; A6: مَلِكِ=b, صُدُورِ=a, شَرِّ=c, ٱلنَّاسِ=d; five occurrences; summary should mention seeking Allah's protection."],
        ["B1–B3", "قُلْ = imperative, 2nd masculine singular; أَعُوذُ = present, 1st singular; يُوَسْوِسُ = present, 3rd masculine singular. Prepositions بِـ / مِن / فِى. رَبِّ is مُضَاف; ٱلنَّاسِ is مُضَافٌ إِلَيْهِ."],
        ["B4–B6", "B4: شَرِّ is genitive after مِنْ. B5: قُلْ verb, رَبِّ noun, مِنْ particle. B6: قُلْ is imperative; أَعُوذُ is present."],
        ["B7–B9", "B7: رَبِّ ٱلنَّاسِ / صُدُورِ ٱلنَّاسِ, with ٱلنَّاسِ as مُضَافٌ إِلَيْهِ. B8: بِـ, مِنْ and فِى. B9: يَقُولُ, يَعُوذُ, وَسْوَسَ."],
        ["C1–C5", "Direct teaching; progression from care to sovereignty to worship; deliberate repetition for independent emphasis; vivid whispering/withdrawal; relative clause clarifies action."],
        ["D1–D5", "بِـ + رَبِّ; imperative vs first-person present; يُوَسْوِسُ is third-person present while قُلْ is imperative; صُدُورِ / ٱلنَّاسِ; ٱلْجِنَّةِ means jinn."],
        ["Final 1–5", "I seek refuge; رَبِّ، مَلِكِ، إِلَـٰهِ; أَعُوذُ، يُوَسْوِسُ; قُلْ; ٱلْخَنَّاسِ means the one who retreats or withdraws."],
        ["Final 6–10", "بِـ / مِنْ / فِى with governed nouns; ٱلنَّاسِ; يُوَسْوِسُ is present with understood subject هُوَ; jinn and people; an accurate meaning summary with a rhetorical insight."]])
    + "</details>"
    + '<details class="model"><summary>Show the multiple-choice answers</summary>'
    + table(["Section", "Correct options"], [
        ["Student Book S1–S10", "S1 B | S2 D | S3 A | S4 C | S5 B | S6 A | S7 D | S8 C | S9 B | S10 A"],
        ["Student Book S11–S20", "S11 C | S12 D | S13 B | S14 A | S15 C | S16 D | S17 A | S18 B | S19 C | S20 D"],
        ["Section A", "A-M1 B | A-M2 C | A-M3 A | A-M4 D | A-M5 A"],
        ["Section B", "B-M1 B | B-M2 D | B-M3 C | B-M4 B | B-M5 A | B-M6 D"],
        ["Section C", "C-M1 C | C-M2 A | C-M3 D | C-M4 B"],
        ["Section D", "D-M1 A | D-M2 D | D-M3 C"],
        ["Section F", "F-M1 B | F-M2 C"]])
    + "</details>"
    + refs(REFS, "The Qur'anic text is primary. The English translation, examples, tasks and simplified explanations in these materials are original educational wording, informed by the listed sources.")
)

sections = [("How to use", howto), ("A · Understanding", secA), ("B · Grammar", secB), ("C · Rhetoric", secC),
            ("D · Language", secD), ("Final assessment", final), ("Answer key", key)]
open(sys.argv[1], "w").write(page("Workbook", "كِتَابُ التَّدْرِيبَاتِ", "Qur'anic meaning • Grammar • Rhetoric • Language skills", sections, FOOT))

import sys
sys.path.insert(0, sys.path[0])
from common import *

NO_VERB = note("There is no explicit finite verb in this verse. / لَا يُوجَدُ فِعْلٌ صَرِيحٌ فِي هَذِهِ الْآيَةِ.", "Verb conjugation:")
STUDY = "The listed forms are morphological study forms. Only the exact word shown in the verse strip is Qur'anic text from this passage."
WORD_HEAD = ["Qur'anic word", "Simple Arabic gloss", "Meaning in English"]
CONJ_HEAD = ["Past", "Present", "Form in the lesson", "Meaning / note"]

# The grammar map of each verse: (word, class, Arabic role, English role) and
# the relations between the words.
MAPS = {
    1: ([("قُلْ", "V", "فِعْلُ أَمْرٍ", "Imperative · you"), ("أَعُوذُ", "V", "فِعْلٌ مُضَارِعٌ", "Present · I"),
         ("بِـ", "P", "حَرْفُ جَرٍّ", "Preposition"), ("رَبِّ", "N", "اسْمٌ مَجْرُورٌ · مُضَافٌ", "Genitive · first of iḍāfah"),
         ("ٱلنَّاسِ", "N", "مُضَافٌ إِلَيْهِ", "Second of iḍāfah")],
        [("بِـ", "→", "رَبِّ", "The preposition makes رَبِّ genitive."), ("رَبِّ", "+", "ٱلنَّاسِ", "Iḍāfah: “the Lord of humankind”."),
         ("قُلْ", "→", "أَعُوذُ", "The command, then the words to say.")]),
    2: ([("مَلِكِ", "N", "تَابِعٌ مَجْرُورٌ · مُضَافٌ", "Genitive, continues رَبِّ"), ("ٱلنَّاسِ", "N", "مُضَافٌ إِلَيْهِ", "Second of iḍāfah")],
        [("رَبِّ", "⟵", "مَلِكِ", "مَلِكِ follows رَبِّ in verse 1, so it is genitive too."), ("مَلِكِ", "+", "ٱلنَّاسِ", "Iḍāfah.")]),
    3: ([("إِلَـٰهِ", "N", "تَابِعٌ مَجْرُورٌ · مُضَافٌ", "Genitive, continues the description"), ("ٱلنَّاسِ", "N", "مُضَافٌ إِلَيْهِ", "Second of iḍāfah")],
        [("رَبِّ · مَلِكِ", "⟵", "إِلَـٰهِ", "The third description of Allah, genitive like the first two."), ("إِلَـٰهِ", "+", "ٱلنَّاسِ", "Iḍāfah.")]),
    4: ([("مِن", "P", "حَرْفُ جَرٍّ", "Preposition"), ("شَرِّ", "N", "اسْمٌ مَجْرُورٌ · مُضَافٌ", "Genitive · first of iḍāfah"),
         ("ٱلْوَسْوَاسِ", "N", "مُضَافٌ إِلَيْهِ", "Second of iḍāfah"), ("ٱلْخَنَّاسِ", "N", "نَعْتٌ مَجْرُورٌ", "Describes ٱلْوَسْوَاسِ")],
        [("مِن", "→", "شَرِّ", "The preposition makes شَرِّ genitive."), ("شَرِّ", "+", "ٱلْوَسْوَاسِ", "Iḍāfah: “the evil of the whisperer”."),
         ("أَعُوذُ", "⟵", "مِن شَرِّ", "This phrase completes أَعُوذُ in verse 1.")]),
    5: ([("ٱلَّذِى", "N", "اسْمٌ مَوْصُولٌ", "Relative: “who”"), ("يُوَسْوِسُ", "V", "فِعْلٌ مُضَارِعٌ", "Present · he"),
         ("فِى", "P", "حَرْفُ جَرٍّ", "Preposition"), ("صُدُورِ", "N", "اسْمٌ مَجْرُورٌ · مُضَافٌ", "Genitive · first of iḍāfah"),
         ("ٱلنَّاسِ", "N", "مُضَافٌ إِلَيْهِ", "Second of iḍāfah")],
        [("ٱلْوَسْوَاسِ", "⟵", "ٱلَّذِى", "Verse 5 describes the whisperer of verse 4."), ("فِى", "→", "صُدُورِ", "The preposition makes صُدُورِ genitive."),
         ("صُدُورِ", "+", "ٱلنَّاسِ", "Iḍāfah: “the chests of people”.")]),
    6: ([("مِنَ", "P", "حَرْفُ جَرٍّ", "Preposition"), ("ٱلْجِنَّةِ", "N", "اسْمٌ مَجْرُورٌ", "Genitive after مِنَ"),
         ("وَ", "P", "حَرْفُ عَطْفٍ", "Conjunction “and”"), ("ٱلنَّاسِ", "N", "مَعْطُوفٌ مَجْرُورٌ", "Joined to ٱلْجِنَّةِ, genitive")],
        [("مِنَ", "→", "ٱلْجِنَّةِ", "The preposition makes ٱلْجِنَّةِ genitive."), ("ٱلْجِنَّةِ", "وَ", "ٱلنَّاسِ", "Joined by “and”: the same case.")]),
}


def verse_page(n, words, meaning, grammar, conj, rhet, benefit):
    k = "v" + str(n) + "-"
    out = h2("Verse " + str(n), "الْآيَةُ " + ar_num(n)) + verse_block(n)
    out += chips([(k + "video", "▶ Video"), (k + "words", "Word by word"), (k + "meaning", "Overall meaning"),
                  (k + "grammar", "Grammar & morphology"), (k + "verbs", "Verb conjugation"), (k + "rhetoric", "Rhetoric"),
                  (k + "benefit", "Language benefit")])
    out += video(n)
    out += h3("Word-by-word meaning", "مَعَانِي الْكَلِمَاتِ", k + "words")
    out += p("Tap a Qur'anic word to hear it recited.", "lead")
    out += table(WORD_HEAD, words, "words", word_col=0, verse=n)
    out += card("Overall meaning", "الْمَعْنَى الْإِجْمَالِيُّ", meaning, "☰", k + "meaning")
    out += h3("Grammar and morphology", "النَّحْوُ وَالصَّرْفُ", k + "grammar")
    out += word_map(n, *MAPS[n])
    out += '<div class="card-x"><div class="card-h"><span class="ic">✎</span><h3>Notes</h3>' + listen(" ".join(grammar)) + "</div>" + ul(grammar) + "</div>"
    out += h3("Verb conjugation", "تَصْرِيفُ الْأَفْعَالِ", k + "verbs")
    out += (table(CONJ_HEAD, conj) + p(STUDY)) if conj else NO_VERB
    out += card("Rhetorical feature", "لَمْسَةٌ بَلَاغِيَّةٌ", rhet, "❖", k + "rhetoric")
    out += card("Language benefit", "فَائِدَةٌ لُغَوِيَّةٌ", benefit, "✧", k + "benefit")
    return out


intro = (
    h2("Surah Introduction", "مُقَدِّمَةُ السُّورَةِ")
    + SURAH_BAR + whole_surah()
    + table(["Item", "Information"], [
        ["Name and meaning", "سُورَةُ النَّاسِ — Sūrat al-Nās — Humankind"],
        ["Number and length", "Chapter 114, six verses; Juzʾ 30"],
        ["Classification", "Makkan according to the stronger view; some scholars classify it as Madinan."],
        ["Other designation", "One of the two al-Muʿawwidhatayn (the two chapters of seeking protection)."],
        ["Central theme", "Seeking Allah's protection from hidden, harmful suggestions arising among jinn and people."],
        ["Language focus", "Parts of speech (nouns, verbs and particles); imperative and present-tense verbs; prepositions; and iḍāfah (مُضَاف / مُضَافٌ إِلَيْهِ)."],
    ])
    + h3("Reason for Revelation", "أَسْبَابُ النُّزُولِ")
    + p("No specific occasion of revelation is established with sufficient certainty to be presented as an undisputed cause for Sūrat al-Nās. Some reports link the two protective surahs to the incident of sorcery against the Prophet ﷺ, but the historical incident and a claim about the surahs' precise occasion of revelation are distinct matters. Ibn ʿĀshūr questions that connection. We therefore do not teach it as settled fact.")
    + h3("Learning Objectives", "أَهْدَافُ التَّعَلُّمِ")
    + ul([
        "Read all six verses accurately and explain their connected meaning.",
        "Understand every Qur'anic word in this surah using simple English and Arabic glosses.",
        "Recognize nouns, verbs and particles; identify the imperative قُلْ and the present verbs أَعُوذُ and يُوَسْوِسُ.",
        "Identify the prepositions بِـ، مِنْ، فِي and the iḍāfah construction (مُضَاف ومُضَاف إليه). Advanced analyses are reserved for the Iʿrāb Book.",
        "Notice the repeated ٱلنَّاسِ and the three descriptions رَبِّ، مَلِكِ، إِلَـٰهِ.",
    ])
    + note("This is the opening lesson in our sequence. All Qur'anic example phrases in the lesson come from Sūrat al-Nās. Additional verb forms are labelled as language forms, not quoted Qur'anic verses.", "Study note:")
)

v = []
v.append(verse_page(1,
    [["قُلْ", "قُلْ، أَمْرٌ بِالْقَوْلِ", "Say; a command to speak"],
     ["أَعُوذُ", "أَلْتَجِئُ وَأَطْلُبُ الْحِمَايَةَ", "I seek refuge and protection"],
     ["بِرَبِّ", "بِـ: بِـ / رَبّ: الْمُرَبِّي وَالْمُدَبِّرُ", "In / with the Lord and Sustainer"],
     ["ٱلنَّاسِ", "الْبَشَرُ جَمِيعًا", "Humankind; people"]],
    "Allah teaches the Prophet, and through him every believer, to turn to Him for protection. The act of seeking refuge is expressed directly in the first person: 'I seek refuge.'",
    ["قُلْ is an imperative (فِعْلُ أَمْرٍ). Its understood subject is 'you' (أَنْتَ).",
     "أَعُوذُ is a present-tense verb (فِعْلٌ مُضَارِعٌ), first-person singular. Its subject is understood as أَنَا.",
     "The preposition بِـ makes رَبِّ genitive (مَجْرُورًا). رَبِّ is also the first member (مُضَاف) of the phrase رَبِّ ٱلنَّاسِ, and ٱلنَّاسِ is مُضَافٌ إِلَيْهِ.",
     "Notice that قُلْ is a command, while أَعُوذُ is the present-tense response; this is the verb contrast emphasized in Lesson 01.",
     "Both قُلْ and أَعُوذُ are verbs (أفعال), while رَبِّ and النَّاسِ are nouns (أسماء). The prefixed بِـ is a particle (حرف).",
     "An Arabic noun can be governed by a preposition, and a second noun in an iḍāfah construction becomes genitive."],
    [["قَالَ", "يَقُولُ", "قُلْ", "to say"], ["عَاذَ", "يَعُوذُ", "أَعُوذُ", "to seek refuge; 1st-person form in the verse"]],
    "The direct command قُلْ gives the learner words to use. Beginning with Allah's lordship establishes the source of the sought protection.",
    "One Arabic word can contain a prefixed particle and a noun: بِرَبِّ combines بِـ with رَبِّ. In an iḍāfah, the second noun is genitive."))
v.append(verse_page(2,
    [["مَلِكِ", "صَاحِبُ الْمُلْكِ وَالسُّلْطَانِ", "Sovereign; King"], ["ٱلنَّاسِ", "الْبَشَرُ", "Humankind"]],
    "The One whose protection is sought is not only the Lord who nurtures people; He also possesses complete authority over them.",
    ["مَلِكِ is a genitive noun continuing the description that began with رَبِّ; the detailed alternative analyses are explained in the companion Iʿrāb Book.",
     "مَلِكِ ٱلنَّاسِ is another possessive/association construction (إِضَافَة): مَلِكِ is مُضَاف and ٱلنَّاسِ is مُضَافٌ إِلَيْهِ.",
     "مَلِك is a noun built from root م ل ك. It is not a finite verb in this verse."],
    None,
    "The description moves from the Lord who cares for people to the Sovereign who rules them. Repeating ٱلنَّاسِ keeps the group receiving that care and authority explicit.",
    "The grammar can continue across verse boundaries: مَلِكِ is linked to رَبِّ in the previous verse, not an independent nominative word."))
v.append(verse_page(3,
    [["إِلَـٰهِ", "الْمَعْبُودُ بِحَقٍّ", "God; the One rightly worshipped"], ["ٱلنَّاسِ", "الْبَشَرُ", "Humankind"]],
    "Allah is the true God of all people, so seeking His protection is an act of worship and reliance upon Him.",
    ["إِلَـٰهِ is a genitive noun continuing the preceding description of Allah. More advanced grammatical analyses belong to the Iʿrāb Book.",
     "إِلَـٰهِ ٱلنَّاسِ is an iḍāfah construction, and ٱلنَّاسِ is genitive as مُضَافٌ إِلَيْهِ.",
     "إِلَٰه is a noun (اسْم), not a verb. The verse uses it in a genitive form: إِلَٰهِ."],
    None,
    "The three successive descriptions — رَبِّ، مَلِكِ، إِلَـٰهِ — present care, authority and the right to be worshipped. This is a meaningful progression, not a list of unrelated titles.",
    "The same noun ٱلنَّاسِ appears in verses 1, 2 and 3, each time after a different preceding noun."))
v.append(verse_page(4,
    [["مِن", "حَرْفُ جَرٍّ يَدُلُّ عَلَى الِاسْتِعَاذَةِ مِنَ الشَّرِّ", "From"],
     ["شَرِّ", "الأَذَى وَالسُّوءُ", "Evil; harm"],
     ["ٱلْوَسْوَاسِ", "كَثِيرُ الْوَسْوَسَةِ", "The whisperer; one who repeatedly whispers"],
     ["ٱلْخَنَّاسِ", "الَّذِي يَخْتَفِي أَوْ يَتَأَخَّرُ", "The one who retreats or hides"]],
    "The believer asks to be protected from harmful, quiet suggestions that lead toward wrong actions. The whisperer is called 'one who withdraws' because he retreats when Allah is remembered.",
    ["مِن is a preposition. It makes شَرِّ genitive; شَرِّ is also مُضَاف.",
     "ٱلْوَسْوَاسِ is a genitive noun following شَرِّ in an iḍāfah, and ٱلْخَنَّاسِ adds descriptive meaning. The detailed adjective rules are deferred.",
     "The prepositional phrase مِن شَرِّ is semantically linked with أَعُوذُ in verse 1. Here مِنْ is a particle and شَرِّ is a genitive noun.",
     "In the first lesson, classify the words as nouns, verbs and particles; detailed root patterns will be introduced progressively later.",
     "The meaning of ٱلْخَنَّاسِ is explained in the vocabulary section; do not yet require learners to memorize its intensive pattern."],
    None,
    "The paired expressions ٱلْوَسْوَاسِ and ٱلْخَنَّاسِ describe an adversary who both whispers and draws back, giving a vivid picture of hidden influence.",
    "The grammatical relation introduced by a verb may extend beyond a single verse; this is why reading the entire passage helps more than isolated word translation."))
v.append(verse_page(5,
    [["ٱلَّذِى", "الشَّخْصُ أَوِ الَّذِي سَبَقَ وَصْفُهُ", "The one who; relative pronoun"],
     ["يُوَسْوِسُ", "يُلْقِي خَوَاطِرَ خَفِيَّةً", "He whispers"],
     ["فِى", "حَرْفُ جَرٍّ", "In; into"],
     ["صُدُورِ", "جَمْعُ صَدْرٍ؛ مَوْضِعُ الْقَلْبِ", "Chests; inward hearts"],
     ["ٱلنَّاسِ", "الْبَشَرُ", "Humankind"]],
    "The verse tells us how the whisperer acts: he places hidden suggestions in people's inner lives and thoughts, rather than necessarily speaking aloud.",
    ["ٱلَّذِي is a word introducing more description of the whisperer; the grammatical category of relative pronouns will be taught in a later surah.",
     "يُوَسْوِسُ is a present-tense verb, just as أَعُوذُ is. Its subject is understood as هُوَ from context.",
     "فِي is a preposition; صُدُورِ is a genitive noun and the first term of an iḍāfah; النَّاسِ is its genitive second term.",
     "Compare the present verbs أَعُوذُ (I seek refuge) and يُوَسْوِسُ (he whispers); observe how the beginning can indicate person.",
     "Detailed root classification and plural patterns are not core grammar objectives of Lesson 01."],
    [["وَسْوَسَ", "يُوَسْوِسُ", "يُوَسْوِسُ", "to whisper; 3rd-person present in the verse"]],
    "The relative clause gives a precise description of the hidden action. The phrase فِى صُدُورِ directs attention to the inward place where suggestions are received.",
    "Arabic has four-letter verb roots as well as three-letter roots. Recognising the repeated consonants in وَسْوَسَ helps identify the word family."))
v.append(verse_page(6,
    [["مِنَ", "حَرْفُ جَرٍّ؛ وَتَحَرَّكَتْ نُونُهُ بِالْفَتْحِ", "From; among"],
     ["ٱلْجِنَّةِ", "جَمَاعَةُ الْجِنِّ", "The jinn"],
     ["وَٱلنَّاسِ", "وَ: حَرْفُ عَطْفٍ؛ النَّاسِ: الْبَشَرُ", "And humankind"]],
    "The closing words make clear that harmful suggestions can come from jinn and from human beings. The believer seeks Allah's protection from both.",
    ["مِنَ is a preposition and ٱلْجِنَّةِ is its genitive noun. The و in وَٱلنَّاسِ is a coordinating conjunction; ٱلنَّاسِ is also genitive.",
     "The advanced alternatives for the meaning and parsing of مِنَ are set out in the companion Iʿrāb Book; here focus on the preposition and its genitive noun.",
     "ٱلْجِنَّةِ denotes the jinn in this context. Its initial vowel is kasrah: الْجِنَّة, not a word for a garden or paradise."],
    None,
    "Ending with both ٱلْجِنَّةِ and ٱلنَّاسِ broadens the warning to visible and unseen sources of temptation and completes the surah's protective prayer.",
    "Paying attention to vowels changes meaning. In this verse the word ٱلْجِنَّةِ refers to jinn; it should not be read with a different initial vowel."))

vocab = [("قُلْ", "Say; a command"), ("أَعُوذُ", "I seek refuge"), ("رَبّ", "Lord; Sustainer"), ("مَلِك", "Sovereign; King"),
         ("إِلَٰه", "God, the One rightly worshipped"), ("شَرّ", "Evil; harm"), ("وَسْوَاس", "Whisperer"), ("خَنَّاس", "One who retreats"),
         ("يُوَسْوِسُ", "He whispers"), ("صُدُور", "Chests; inner hearts"), ("ٱلْجِنَّةِ", "Jinn, not a garden"), ("ٱلنَّاسِ", "Humankind; people")]

review = (
    h2("Comprehensive Final Surah Review", "الْمُرَاجَعَةُ الْخِتَامِيَّةُ الشَّامِلَةُ")
    + p("This is a complete review of the six verses. Read the whole surah aloud first. Then connect its meaning, words, grammar, verb forms and rhetorical features before answering the 20 multiple-choice questions.")
    + SURAH_BAR
    + h3("Surah identity and central message", "هُوِيَّةُ السُّورَةِ وَمَوْضُوعُهَا")
    + p("Sūrat al-Nās is chapter 114 of the Qur'an, with six verses in Juzʾ 30. It is one of the two al-Muʿawwidhatayn. The stronger classification is Makkan, though there is scholarly disagreement. No particular event should be taught as an undisputed occasion of its revelation. Its central message is to seek the protection of Allah — the Lord, Sovereign and God of humankind — from harmful suggestions associated with the whisperer, whether their source is among jinn or people.")
    + h3("The meaning of all six verses", "مُرَاجَعَةُ مَعَانِي الْآيَاتِ")
    + table(["Verse", "Key Qur'anic wording", "What the verse adds"], [
        ["1", VERSES[0][0], "A direct command to seek protection in Allah's lordship."],
        ["2", VERSES[1][0], "Allah's complete sovereignty and authority over people."],
        ["3", VERSES[2][0], "Allah alone is the God worthy of worship."],
        ["4", VERSES[3][0], "The harmful whisperer, who retreats or withdraws."],
        ["5", VERSES[4][0], "The hidden action of whispering in people's inward lives."],
        ["6", VERSES[5][0], "The sources mentioned include jinn and human beings."]])
    + note("Verses 2 and 3 continue the description of رَبِّ in verse 1; مِن شَرِّ in verse 4 is connected to أَعُوذُ; and verse 5 describes the whisperer in verse 4. The verse endings do not break these grammatical links.", "Important connection:")
    + h3("Essential vocabulary", "أَهَمُّ الْمُفْرَدَاتِ")
    + p("Tap a card to reveal its meaning, then tap again to test yourself.")
    + '<div class="cards">' + "".join(
        '<button type="button" class="card"><span class="in"><span class="f" dir="rtl" lang="ar">' + e(w) + '</span><span class="b">' + e(m) + "</span></span></button>"
        for w, m in vocab) + "</div>"
    + h3("Grammar map", "خَرِيطَةُ الْقَوَاعِدِ")
    + table(["Concept", "Verse example", "What to notice"], [
        ["Imperative", "قُلْ", "A command to one person; hidden subject أَنْتَ"],
        ["Present verbs", "أَعُوذُ / يُوَسْوِسُ", "First-person and third-person subjects"],
        ["Preposition + genitive", "بِرَبِّ / مِن شَرِّ / فِى صُدُورِ", "The governed noun is genitive"],
        ["Iḍāfah", "رَبِّ ٱلنَّاسِ / شَرِّ ٱلْوَسْوَاسِ / صُدُورِ ٱلنَّاسِ", "The second noun is مُضَافٌ إِلَيْهِ"],
        ["Parts of speech", "قُلْ / أَعُوذُ / رَبِّ / بِـ", "Verb (imperative and present), noun, and particle"]])
    + h3("Verb and morphology recap", "مُرَاجَعَةُ الْأَفْعَالِ وَالصَّرْفِ")
    + table(["Past form", "Present form", "Form in this surah", "Root and note"], [
        ["قَالَ", "يَقُولُ", "قُلْ", "ق و ل; imperative, hollow Form I verb"],
        ["عَاذَ", "يَعُوذُ", "أَعُوذُ", "ع و ذ; first-person present, hollow Form I verb"],
        ["وَسْوَسَ", "يُوَسْوِسُ", "يُوَسْوِسُ", "و س و س; four-letter verb, يُفَعْلِلُ"]])
    + p("Only the exact quotations from Sūrat al-Nās are Qur'anic examples in this first lesson. Additional verb forms in charts are instructional conjugations.")
    + h3("Rhetorical and linguistic insights", "الْبَلَاغَةُ وَالْفَوَائِدُ اللُّغَوِيَّةُ")
    + ul(["The opening قُلْ teaches the very words of seeking refuge.",
          "The order is رَبِّ first, then مَلِكِ, then إِلَـٰهِ: from lordship and care to authority and worship.",
          "ٱلنَّاسِ appears five times, directly reinforcing each connection to humankind.",
          "The paired terms ٱلْوَسْوَاسِ and ٱلْخَنَّاسِ create the picture of repeated whispering and withdrawal.",
          "The relative clause ٱلَّذِى يُوَسْوِسُ identifies the whisperer through his action.",
          "The final mention of jinn and people includes unseen and human sources of harmful suggestions.",
          "Read vowels carefully: ٱلْجِنَّةِ here denotes jinn, not a garden; بِرَبِّ contains a prefixed preposition and a noun."])
    + h3("Before the questions", "تَأَكَّدْ مِنْ فَهْمِكَ")
    + '<div class="check-list">' + "".join('<label><input type="checkbox"/> ' + rich(x) + "</label>" for x in [
        "Can you give a connected meaning for all six verses without treating them as unrelated sentences?",
        "Can you identify three verbs and classify them as imperative or present tense? Which words are nouns, and which are particles?",
        "Can you identify one imperative, two present verbs, three prepositions, and examples of iḍāfah?",
        "Can you explain the repetition of ٱلنَّاسِ and the three descriptions of Allah?"]) + "</div>"
)

Q = [
    ("S1", "How many verses are in Sūrat al-Nās?", ["Three", "Six", "Five", "Seven"], "B"),
    ("S2", "What is the central request taught by this surah?", ["To ask for wealth", "To describe a journey", "To count people", "To seek Allah's protection"], "D"),
    ("S3", "Which is the order of the three descriptions in verses 1–3?", ["Lord, then Sovereign, then God", "Sovereign, then Lord, then God", "God, then Lord, then Sovereign", "Lord, then God, then Sovereign"], "A"),
    ("S4", "What danger does verse 4 mention?", ["Loud thunder", "Physical hunger", "The evil of the whisperer", "Loss of property"], "C"),
    ("S5", "Which two groups are mentioned at the end of the surah?", ["Angels and prophets", "Jinn and people", "Kings and teachers", "Children and elders"], "B"),
    ("S6", "What does أَعُوذُ mean?", ["I seek refuge", "I speak", "He withdraws", "They hear"], "A"),
    ("S7", "Which meaning best fits ٱلْخَنَّاسِ?", ["The one who commands", "The one who owns", "The one who sees", "The one who retreats"], "D"),
    ("S8", "What does صُدُورِ mean in verse 5?", ["Tongues", "Hands", "Chests or inner hearts", "Eyes"], "C"),
    ("S9", "Which English meaning matches مَلِكِ?", ["A person", "Sovereign or King", "Whispering", "Protection"], "B"),
    ("S10", "What does ٱلْجِنَّةِ refer to in verse 6?", ["Jinn", "A garden", "A mountain", "Stars"], "A"),
    ("S11", "What kind of verb is قُلْ?", ["Past tense", "Present tense", "Imperative", "Negative command"], "C"),
    ("S12", "Who is the grammatical speaker in أَعُوذُ?", ["He", "They", "You (singular)", "I"], "D"),
    ("S13", "What type of verb is يُوَسْوِسُ?", ["Imperative", "Present tense", "Past tense", "Noun"], "B"),
    ("S14", "What is بِـ in بِرَبِّ?", ["A preposition", "A relative pronoun", "An adjective", "A conjunction"], "A"),
    ("S15", "Which is the مُضَافٌ إِلَيْهِ in رَبِّ ٱلنَّاسِ?", ["رَبِّ", "بِـ", "ٱلنَّاسِ", "قُلْ"], "C"),
    ("S16", "Why is مَلِكِ genitive in verse 2?", ["It begins a new nominative sentence", "It follows a command", "It is a past verb", "It continues the genitive description of رَبِّ"], "D"),
    ("S17", "What is the grammatical status of شَرِّ after مِنْ?", ["A genitive noun governed by the preposition", "An imperative verb", "A nominative subject", "A preposition"], "A"),
    ("S18", "What is النَّاسِ in the phrase صُدُورِ النَّاسِ?", ["An imperative", "مُضَافٌ إِلَيْهِ", "A preposition", "A past-tense verb"], "B"),
    ("S19", "How many times does the word ٱلنَّاسِ appear in this surah?", ["Three", "Four", "Five", "Six"], "C"),
    ("S20", "What does the clause يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ add?", ["The date of revelation", "A new name for the surah", "A command to the people", "A description of the whisperer's action"], "D"),
]
groups = {0: ("sub", "Meaning", "الْمَعْنَى"), 5: ("sub", "Vocabulary", "الْمُفْرَدَاتُ"), 10: ("sub", "Grammar and morphology", "النَّحْوُ وَالصَّرْفُ"), 18: ("sub", "Repetition and interpretation", "التَّكْرَارُ وَالتَّفْسِيرُ")}
items = []
for i, q in enumerate(Q):
    if i in groups:
        items.append(groups[i])
    items.append(mcq(*q))
quizp = quiz("Multiple Choice Review", "عِشْرُونَ سُؤَالًا اخْتِيَارِيًّا", items,
             "Choose one correct answer for each question; you see the result at once. Questions 1–5 review meaning, 6–10 vocabulary, 11–18 the core grammar, and 19–20 rhetoric and interpretation.")

refp = refs(REFS,
            "Also used: ʿAbdulWāḥid Ḥamīd, Access to Qur'anic Arabic, Selections, no. 110 (2003 revised edition). The Qur'anic text is primary. The English translation, examples, tasks and simplified explanations in these materials are original educational wording, informed by the listed sources. Where more than one iʿrāb analysis is recognized, the companion Iʿrāb Book records the alternatives.")

sections = [("Introduction", intro)] + [("Verse " + str(i + 1), x) for i, x in enumerate(v)] + [("Review", review), ("Final quiz", quizp), ("References", refp)]
open(sys.argv[1], "w").write(page("Student Book", "كِتَابُ الطَّالِبِ", "Meaning • Vocabulary • Grammar • Morphology • Rhetoric", sections, FOOT))

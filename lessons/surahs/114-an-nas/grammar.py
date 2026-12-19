import sys
sys.path.insert(0, sys.path[0])
from common import *


def model(text, ref, verse=None):
    """A Qur'anic model phrase: each word recites itself."""
    play = ('<div class="audio-row"><button type="button" class="play say-verse" data-v="' + str(verse) + '">▷ Recite the verse</button></div>') if verse else ""
    words = " ".join(qword(t, verse) for t in text.split(" "))
    return '<figure class="model-ayah"><div class="ayah" dir="rtl" lang="ar">' + words + "</div><figcaption>" + e(ref) + "</figcaption>" + play + "</figure>"


def shorts(items):
    return "".join(written(q, t, a, 1) for q, t, a in items)


def mcq3(qid, q, opts, ans):
    return mcq(qid, q, opts, ans, "row")


rules = (
    h2("Rules in Sūrat al-Nās", "الْقَوَاعِدُ الَّتِي سَنَدْرُسُهَا فِي سُورَةِ النَّاسِ")
    + p("This is the fourth companion volume. The Student Book retains its grammar section; this volume provides deeper teaching and additional practice without introducing later-unit rules.")
    + p("This opening lesson introduces four grammar topics. The table shows exactly what we will study in this surah and where each rule appears in its verses. These are the new grammar outcomes for Lesson 01.")
    + table(["Grammar topic", "Qur'anic evidence", "What you will learn"], [
        ["1 Word classes | أَقْسَامُ الْكَلِمَةِ", "قُلْ • رَبِّ • بِـ", "Distinguish ism, fiʿl and ḥarf."],
        ["2 Imperative and present verbs | الْأَمْرُ وَالْمُضَارِعُ", "قُلْ • أَعُوذُ • يُوَسْوِسُ", "Identify the verb type and understood subject."],
        ["3 Prepositions and genitive nouns | الْجَارُّ وَالْمَجْرُورُ", "بِرَبِّ • مِن شَرِّ • فِي صُدُورِ", "Find the preposition and the noun it governs."],
        ["4 Iḍāfah | الْإِضَافَةُ", "رَبِّ النَّاسِ • صُدُورِ النَّاسِ", "Identify muḍāf and muḍāf ilayh."]])
    + h3("How to use this book", "كَيْفَ تَسْتَخْدِمُ هَذَا الْكِتَابَ")
    + p("Study Sūrat al-Nās in the Student Book first. Then use this Grammar Companion to slow down, observe the structure of the exact Qur'anic words, practise each rule, and check your understanding independently.")
    + ul(["Read the model and its explanation before attempting a question.",
          "Say the Arabic phrase aloud, then identify the grammatical relationship.",
          "Complete the guided work before the mixed review and final assessment.",
          "Open a model answer only after trying the exercise; explain your reasoning when checking."])
    + h3("Lesson boundaries")
    + note("We may observe words such as الَّذِي and الْخَنَّاسِ, but their specialised grammar (relative pronouns and adjective agreement) is not assessed as a new rule in this lesson. The detailed alternative parsing of verses belongs to the Iʿrāb Book.", "Scope rule:")
    + p("The Arabic phrases marked as Qur'anic evidence below are taken from Sūrat al-Nās. No newly composed Arabic sentence is presented as a Qur'anic quotation.")
    + h3("Success checklist")
    + '<div class="check-list">' + "".join('<label><input type="checkbox"/> ' + rich(x) + "</label>" for x in [
        "I can classify an Arabic word as an ism, fiʿl or ḥarf.",
        "I can explain who is speaking or being addressed in the three taught verbs.",
        "I can identify a preposition and the following genitive noun.",
        "I can label the two members of an iḍāfah and explain why the second is genitive."]) + "</div>"
)

unit1 = (
    h2("Unit 1 · The three word classes", "أَقْسَامُ الْكَلِمَةِ")
    + p("Arabic grammar groups words into three major classes: ism (اسم), fiʿl (فعل), and ḥarf (حرف). These are broader grammatical classes, not translations. First identify what job the word does; only then explore its detailed analysis.")
    + table(["Class", "Plain-English meaning", "Evidence from the surah"], [
        ["Ism | اسْم", "A naming or referring word. It can name a person, thing, concept or quality.", "رَبِّ • النَّاسِ • شَرِّ • صُدُورِ"],
        ["Fiʿl | فِعْل", "A verb: it expresses an action or event with verbal time or command.", "قُلْ • أَعُوذُ • يُوَسْوِسُ"],
        ["Ḥarf | حَرْف", "A grammatical particle. Here it connects or governs other words.", "بِـ • مِنْ • فِي • وَ"]])
    + h3("Start with a model") + model("قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ", "Qur'an 114:1", 1)
    + p("قُلْ and أَعُوذُ are verbs. رَبِّ and النَّاسِ are nouns. The small attached بِـ is a particle. We recognise بِـ as a separate grammatical unit even though it is written together with رَبِّ.")
    + h3("A useful caution")
    + ul(["Do not assume that every short word is a particle. Classify it from its function.",
          "A noun does not have to name a physical object; شَرِّ (evil) is a noun here.",
          "A descriptive word can still belong to the broad ism class; more specific categories come later.",
          "One written Qur'anic word may contain more than one grammatical segment: بِرَبِّ = بِـ + رَبِّ."])
    + h3("Guided examples")
    + table(["Qur'anic expression", "What to notice"], [
        ["مِن شَرِّ", "مِنْ is a particle; شَرِّ is a noun."],
        ["يُوَسْوِسُ فِي صُدُورِ", "يُوَسْوِسُ is a verb; فِي is a particle; صُدُورِ is a noun."],
        ["مَلِكِ النَّاسِ", "Both words are nouns."]])
)

A_WORDS = ["قُلْ", "أَعُوذُ", "بِـ", "رَبِّ", "ٱلنَّاسِ", "مَلِكِ", "إِلَٰهِ", "مِنْ", "شَرِّ", "ٱلْوَسْوَاسِ", "ٱلْخَنَّاسِ", "يُوَسْوِسُ", "فِي", "صُدُورِ", "ٱلْجِنَّةِ", "وَ (in وَٱلنَّاسِ)"]
A_KEY = "V V P N N N N P N N N V P N N P".split()
practiceA = (
    h2("Practice A · Recognising word classes")
    + p("A1–A16: choose N for ism (noun), V for fiʿl (verb), or P for ḥarf (particle). For بِـ, classify only the prefix, not the entire combined word. Then press Check answers.")
    + classify([("A" + str(i + 1), w, k) for i, (w, k) in enumerate(zip(A_WORDS, A_KEY))],
               [("N", "N · ism"), ("V", "V · fiʿl"), ("P", "P · ḥarf")])
    + h3("Explain your reasoning")
    + shorts([("A17", "List the two verbs in verse 1.", "قُلْ and أَعُوذُ."),
              ("A18", "Identify the present-tense verb in verse 5.", "يُوَسْوِسُ."),
              ("A19", "Split بِرَبِّ into its particle and noun segments.", "بِـ + رَبِّ."),
              ("A20", "Which separate preposition appears in verse 5?", "فِي."),
              ("A21", "In مِن شَرِّ, which segment is the noun?", "شَرِّ."),
              ("A22", "Give any two nouns from verses 2–3.", "مَلِكِ and إِلَٰهِ (or النَّاسِ)."),
              ("A23", "Is الَّذِي a verb? Give its broad word class only; do not analyse its special type yet.", "No. Broad class: ism (noun category). Its specialised analysis comes later."),
              ("A24", "What is the broad word class of وَ in وَٱلنَّاسِ?", "Ḥarf (particle); it coordinates the following noun.")])
)

unit2 = (
    h2("Unit 2 · Imperative and present verbs", "الْأَمْرُ وَالْمُضَارِعُ")
    + p("The surah gives a clear contrast between a command and a present-tense action. We study only the forms actually found here. The past tense and the full conjugation system will be introduced systematically in later lessons.")
    + table(["Verb", "Type", "Person and meaning"], [
        ["قُلْ", "Imperative | فِعْلُ أَمْرٍ", "You (singular masculine): Say!"],
        ["أَعُوذُ", "Present / imperfect | فِعْلٌ مُضَارِعٌ", "I seek refuge."],
        ["يُوَسْوِسُ", "Present / imperfect | فِعْلٌ مُضَارِعٌ", "He whispers."]])
    + h3("How to read the three examples")
    + ul(["قُلْ is a command addressed to a single male addressee. Arabic does not need to write an independent pronoun here: the subject 'you' is understood from the verb form.",
          "أَعُوذُ has the meaning 'I seek refuge'. In this verb, the speaker 'I' is already built into the form; the independent pronoun أَنَا does not appear in the verse.",
          "يُوَسْوِسُ has the meaning 'he whispers'. The subject 'he' is understood from the verb form and context; the independent pronoun هُوَ is not written in the verse."])
    + h3("Observe the contrast")
    + model("قُلْ أَعُوذُ", "Qur'an 114:1", 1)
    + p("First comes the command to say, then the content of what is said. The distinction is grammatical, not just a difference in English translation.")
    + model("ٱلَّذِي يُوَسْوِسُ", "Qur'an 114:5", 5)
    + p("The same present-tense category appears again, but with a different person: يُوَسْوِسُ is third-person masculine singular, whereas أَعُوذُ is first-person singular.")
    + h3("What not to overgeneralise")
    + ul(["Do not teach that every verb beginning in أ is always 'I' without examining the form. Here we learn the verified form أَعُوذُ.",
          "Do not classify قُلْ as a present verb simply because its meaning is an action.",
          "Do not confuse word-by-word English tense labels with a full account of Arabic aspect. 'Present' is a learner-friendly first label for الْمُضَارِعُ."])
)

practiceB = (
    h2("Practice B · Understanding the verb forms")
    + quiz("", "", [
        mcq3("B1", "What type of verb is قُلْ?", ["Imperative", "Present", "Noun"], 0),
        mcq3("B2", "What type of verb is أَعُوذُ?", ["Imperative", "Present", "Particle"], 1),
        mcq3("B3", "What type of verb is يُوَسْوِسُ?", ["Present", "Imperative", "Noun"], 0),
        mcq3("B4", "The understood subject of قُلْ is…", ["you", "I", "he"], 0),
        mcq3("B5", "The understood subject of أَعُوذُ is…", ["I", "you", "they"], 0),
        mcq3("B6", "The understood subject of يُوَسْوِسُ is…", ["he", "we", "you"], 0),
        mcq3("B7", "Which verb gives a command?", ["قُلْ", "أَعُوذُ", "يُوَسْوِسُ"], 0),
        mcq3("B8", "Which verb means 'I seek refuge'?", ["أَعُوذُ", "قُلْ", "يُوَسْوِسُ"], 0),
        mcq3("B9", "Which verb means 'he whispers'?", ["يُوَسْوِسُ", "أَعُوذُ", "قُلْ"], 0),
        mcq3("B10", "Which pair belongs to the same broad verb type?", ["أَعُوذُ and يُوَسْوِسُ", "قُلْ and أَعُوذُ", "قُلْ and رَبِّ"], 0),
    ])
    + h3("Short explanations")
    + shorts([("B11", "Explain the difference between قُلْ and أَعُوذُ.", "قُلْ commands 'Say'; أَعُوذُ reports 'I seek refuge' in the present/imperfect form."),
              ("B12", "Explain the person difference between أَعُوذُ and يُوَسْوِسُ.", "أَعُوذُ: first-person singular; يُوَسْوِسُ: third-person masculine singular."),
              ("B13", "Write the two present verbs from the surah.", "أَعُوذُ and يُوَسْوِسُ."),
              ("B14", "Which of the three studied verbs is addressed to 'you'?", "قُلْ."),
              ("B15", "Why is the absence of an independent pronoun not a problem in قُلْ?", "Its imperative form already indicates the understood subject 'you'."),
              ("B16", "Does verse 2 contain an explicit finite verb? Answer yes or no.", "No.")])
)

unit3 = (
    h2("Unit 3 · Prepositions and genitive nouns", "الْجَارُّ وَالْمَجْرُورُ")
    + p("A preposition (حَرْفُ جَرٍّ) connects its following noun to another part of the expression. The noun it governs is genitive (مَجْرُور). In the examples studied here, the kasrah on the noun is a useful visible clue.")
    + table(["Preposition", "Phrase from the surah", "Governed genitive noun"], [
        ["بِـ", "بِرَبِّ ٱلنَّاسِ (114:1)", "رَبِّ"], ["مِنْ", "مِن شَرِّ ٱلْوَسْوَاسِ (114:4)", "شَرِّ"],
        ["فِي", "فِي صُدُورِ ٱلنَّاسِ (114:5)", "صُدُورِ"], ["مِنَ", "مِنَ ٱلْجِنَّةِ (114:6)", "ٱلْجِنَّةِ"]])
    + note("In verse 6, مِنَ is the same preposition مِنْ with a pronunciation vowel before the following word; do not treat it as a fourth new preposition.")
    + h3("How to find the relationship")
    + ul(["Locate بِـ, مِنْ, or فِي. In بِرَبِّ, separate the prefix بِـ from the noun in your analysis.",
          "Ask which noun the preposition governs: بِـ → رَبِّ; مِنْ → شَرِّ; فِي → صُدُورِ.",
          "Label the governed noun مَجْرُور. In our studied examples, notice the kasrah on its ending.",
          "Check whether that noun also begins an iḍāfah construction. One noun can participate in both relationships."])
    + h3("One noun, two grammatical relationships") + model("بِرَبِّ ٱلنَّاسِ", "Qur'an 114:1", 1)
    + p("بِـ governs رَبِّ, making it genitive. Separately, رَبِّ is the first noun (مُضَاف) in the iḍāfah رَبِّ النَّاسِ. Therefore, 'preposition + noun' and 'iḍāfah' can overlap. We will unpack this again in Unit 4.")
    + h3("Read beyond the verse boundary")
    + p("The prepositional phrase مِن شَرِّ in verse 4 relates to أَعُوذُ in verse 1. The intervening verses continue the description of Allah. A verse ending is not always the end of a grammatical relation.")
)

practiceC = (
    h2("Practice C · Prepositions and their nouns")
    + p("C1–C8: write the answer in each box, then press Check. Show answers reveals the key.")
    + fill([["C1–C2", "بِرَبِّ", ("?", "بِـ"), ("?", "رَبِّ")],
            ["C3–C4", "مِن شَرِّ", ("?", "مِنْ"), ("?", "شَرِّ")],
            ["C5–C6", "فِي صُدُورِ", ("?", "فِي"), ("?", "صُدُورِ")],
            ["C7–C8", "مِنَ الْجِنَّةِ", ("?", "مِنَ"), ("?", "الْجِنَّةِ")]],
           ["Items", "Phrase", "Preposition", "Governed noun"])
    + shorts([("C9", "Split the written form بِرَبِّ into the two grammatical segments.", "بِـ + رَبِّ"),
              ("C10", "What is the Arabic case label for a noun governed by a preposition?", "مَجْرُور (genitive)"),
              ("C11", "Which prepositional phrase appears in verse 4?", "مِن شَرِّ"),
              ("C12", "Which prepositional phrase appears in verse 5?", "فِي صُدُورِ"),
              ("C13", "Why do we not list مِنَ and مِنْ as two different prepositions here?", "They are pronunciation forms of one preposition before different following sounds."),
              ("C14", "Explain why رَبِّ is genitive in بِرَبِّ النَّاسِ.", "The preposition بِـ governs it, so it is genitive.")])
)

unit4 = (
    h2("Unit 4 · Iḍāfah", "الْإِضَافَةُ")
    + p("Iḍāfah is a relationship between two nouns. In a simple two-noun construction, the first is called مُضَاف (muḍāf); the second is called مُضَافٌ إِلَيْهِ (muḍāf ilayh). English often expresses the relationship with 'of', although the exact meaning depends on context.")
    + table(["Qur'anic example", "First noun مُضَاف", "Second noun مُضَافٌ إِلَيْهِ"], [
        ["رَبِّ ٱلنَّاسِ (114:1)", "رَبِّ", "ٱلنَّاسِ"], ["مَلِكِ ٱلنَّاسِ (114:2)", "مَلِكِ", "ٱلنَّاسِ"],
        ["إِلَٰهِ ٱلنَّاسِ (114:3)", "إِلَٰهِ", "ٱلنَّاسِ"], ["شَرِّ ٱلْوَسْوَاسِ (114:4)", "شَرِّ", "ٱلْوَسْوَاسِ"],
        ["صُدُورِ ٱلنَّاسِ (114:5)", "صُدُورِ", "ٱلنَّاسِ"]])
    + h3("Three rules at our current level")
    + ul(["Two nouns are linked. The first noun identifies what is being related; the second supplies its partner: رَبِّ + النَّاسِ.",
          "The second noun is genitive because it is مُضَافٌ إِلَيْهِ. In the surah, ٱلنَّاسِ repeatedly appears in that role.",
          "The first noun gets its grammatical case from its wider sentence role, not automatically from being the first member of iḍāfah. In بِرَبِّ, it is genitive because of بِـ."])
    + h3("Worked reading") + model("فِي صُدُورِ ٱلنَّاسِ", "Qur'an 114:5", 5)
    + ul(["فِي is the preposition.", "صُدُورِ is governed by فِي, so it is genitive.",
          "صُدُورِ is also the مُضَاف in the noun-to-noun relationship.", "النَّاسِ is the مُضَافٌ إِلَيْهِ. It is genitive for that different reason."])
    + h3("Common mistakes to avoid")
    + ul(["Do not say that the two nouns are genitive for the same reason. In بِرَبِّ النَّاسِ, the first is governed by a preposition; the second is genitive as muḍāf ilayh.",
          "Do not count the attached بِـ as one of the two nouns in the iḍāfah.",
          "Do not assume that every pair of adjacent nouns is automatically an iḍāfah; here we use verified Qur'anic examples."])
)

practiceD = (
    h2("Practice D · Iḍāfah in the surah")
    + p("D1–D10: identify the muḍāf and the muḍāf ilayh in each phrase.")
    + fill([["D1–D2", "رَبِّ النَّاسِ", ("?", "رَبِّ"), ("?", "النَّاسِ")],
            ["D3–D4", "مَلِكِ النَّاسِ", ("?", "مَلِكِ"), ("?", "النَّاسِ")],
            ["D5–D6", "إِلَٰهِ النَّاسِ", ("?", "إِلَٰهِ"), ("?", "النَّاسِ")],
            ["D7–D8", "شَرِّ الْوَسْوَاسِ", ("?", "شَرِّ"), ("?", "الْوَسْوَاسِ")],
            ["D9–D10", "صُدُورِ النَّاسِ", ("?", "صُدُورِ"), ("?", "النَّاسِ")]],
           ["Items", "Phrase", "Muḍāf", "Muḍāf ilayh"])
    + shorts([("D11", "Name the case of the second noun in a simple iḍāfah.", "Genitive | مَجْرُور"),
              ("D12", "How many different iḍāfah pairs are listed in our table?", "Five"),
              ("D13", "Why is رَبِّ genitive in بِرَبِّ النَّاسِ?", "Because the attached preposition بِـ governs رَبِّ."),
              ("D14", "Why is النَّاسِ genitive in بِرَبِّ النَّاسِ?", "Because it is muḍāf ilayh to رَبِّ."),
              ("D15", "In فِي صُدُورِ النَّاسِ, which word is both governed by a preposition and the muḍāf?", "صُدُورِ."),
              ("D16", "Does the prefixed بِـ belong to the two nouns of رَبِّ النَّاسِ? Explain.", "No. بِـ is a separate grammatical particle; the two nouns are رَبِّ and النَّاسِ.")])
)

integrated = (
    h2("Integrated grammar practice", "تَطْبِيقَاتٌ شَامِلَةٌ")
    + p("The tasks below require more than one rule at a time. Keep the following four labels distinct: word class, verb type, preposition relationship, and iḍāfah relationship.")
    + model("قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ", "Qur'an 114:1", 1)
    + shorts([("E1", "List each of the two verbs, then classify it as imperative or present.", "قُلْ: imperative; أَعُوذُ: present/imperfect."),
              ("E2", "Separate بِرَبِّ into particle and noun; name the grammatical case of the noun.", "بِـ is a particle; رَبِّ is a genitive noun."),
              ("E3", "Identify the two members of iḍāfah in the verse.", "رَبِّ is the muḍāf; النَّاسِ is the muḍāf ilayh."),
              ("E4", "Explain why both رَبِّ and النَّاسِ are genitive, giving a different grammatical reason for each.", "رَبِّ: genitive after بِـ. النَّاسِ: genitive as muḍāf ilayh.")])
    + model("مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ", "Qur'an 114:4", 4)
    + shorts([("E5", "Identify the preposition and its governed noun.", "مِنْ governs شَرِّ."),
              ("E6", "Identify the two nouns in شَرِّ الْوَسْوَاسِ and their iḍāfah roles.", "شَرِّ is the muḍāf; الْوَسْوَاسِ is the muḍāf ilayh."),
              ("E7", "Which is the broader word class of الْخَنَّاسِ: noun class, verb, or particle? Do not analyse adjective agreement yet.", "Ism (noun class); detailed adjective analysis is later.")])
    + model("ٱلَّذِي يُوَسْوِسُ فِي صُدُورِ ٱلنَّاسِ", "Qur'an 114:5", 5)
    + shorts([("E8", "Identify the present-tense verb and its understood subject.", "يُوَسْوِسُ: present/imperfect; understood subject he (هُوَ)."),
              ("E9", "Find the preposition and the noun it governs.", "فِي governs صُدُورِ."),
              ("E10", "Identify the iḍāfah, naming both members.", "صُدُورِ is the muḍāf; النَّاسِ is the muḍāf ilayh."),
              ("E11", "Which noun has two roles here: genitive after a preposition and muḍāf?", "صُدُورِ."),
              ("E12", "Write a short explanation showing that recognising word classes is useful before detailed parsing.", "For example: spotting فِي as a particle helps us find its governed noun صُدُورِ, then notice the iḍāfah with النَّاسِ.")])
)

F = [
    ("F1", "Which word is a verb?", ["رَبِّ", "قُلْ", "فِي", "النَّاسِ"], "B"),
    ("F2", "Which is a preposition?", ["مِنْ", "شَرِّ", "مَلِكِ", "صُدُورِ"], "A"),
    ("F3", "What kind of word is النَّاسِ?", ["Verb", "Particle", "Noun", "Imperative"], "C"),
    ("F4", "What type of verb is قُلْ?", ["Present", "Imperative", "Noun", "Preposition"], "B"),
    ("F5", "What type of verb is أَعُوذُ?", ["Present", "Imperative", "Noun", "Particle"], "A"),
    ("F6", "What does the verb يُوَسْوِسُ indicate?", ["You", "I", "He", "We"], "C"),
    ("F7", "Which two verbs are present tense?", ["قُلْ and أَعُوذُ", "أَعُوذُ and يُوَسْوِسُ", "قُلْ and يُوَسْوِسُ", "None"], "B"),
    ("F8", "In بِرَبِّ, the بِـ is…", ["a verb", "a noun", "a preposition", "the muḍāf ilayh"], "C"),
    ("F9", "What does a preposition govern here?", ["A genitive noun", "An imperative", "A past verb", "An English translation"], "A"),
    ("F10", "In مِن شَرِّ, which word is genitive after مِنْ?", ["مِنْ", "شَرِّ", "قُلْ", "يُوَسْوِسُ"], "B"),
    ("F11", "In فِي صُدُورِ, what is the preposition?", ["صُدُورِ", "النَّاسِ", "فِي", "يُوَسْوِسُ"], "C"),
    ("F12", "Which is an iḍāfah?", ["قُلْ أَعُوذُ", "رَبِّ النَّاسِ", "يُوَسْوِسُ فِي", "مِنْ فِي"], "B"),
    ("F13", "In رَبِّ النَّاسِ, what is the first noun called?", ["Muḍāf", "Muḍāf ilayh", "Verb", "Preposition"], "A"),
    ("F14", "In رَبِّ النَّاسِ, the second noun is…", ["رَبِّ", "بِـ", "النَّاسِ", "أَعُوذُ"], "C"),
    ("F15", "Why is النَّاسِ genitive in رَبِّ النَّاسِ?", ["It is a verb", "It is muḍāf ilayh", "It is a preposition", "It is an imperative"], "B"),
    ("F16", "Why is رَبِّ genitive in بِرَبِّ النَّاسِ?", ["Because of بِـ", "Because it is a verb", "Because it is muḍāf ilayh", "Because it means people"], "A"),
    ("F17", "Which word is muḍāf in صُدُورِ النَّاسِ?", ["فِي", "النَّاسِ", "صُدُورِ", "يُوَسْوِسُ"], "C"),
    ("F18", "In فِي صُدُورِ النَّاسِ, which noun is governed by فِي?", ["صُدُورِ", "النَّاسِ", "فِي", "ٱلَّذِي"], "A"),
    ("F19", "Which phrase includes an attached particle?", ["مَلِكِ النَّاسِ", "إِلَٰهِ النَّاسِ", "بِرَبِّ النَّاسِ", "صُدُورِ النَّاسِ"], "C"),
    ("F20", "In مِنَ الْجِنَّةِ, the word مِنَ is…", ["a noun", "an imperative", "a preposition", "muḍāf ilayh"], "C"),
]
final = (
    quiz("Final grammar check", "الْمُرَاجَعَةُ الْخِتَامِيَّةُ", [mcq(*q) for q in F],
         "Choose one best answer for each of the 20 questions. This assessment tests the four new rules from Sūrat al-Nās, not later grammar topics.")
    + note("A learner is ready to move to Sūrat al-Falaq when they can correctly classify the studied word types, explain all three verbs, pair each preposition with its governed noun, and label the two members of the five taught iḍāfah expressions. A strong final-check target is at least 16 of 20, together with accurate short explanations.", "Suggested review standard:")
)

refp = refs([
    ("Qur'anic text and verse numbering", "https://quran.com/an-nas"),
    ("Quranic Arabic Corpus, Sūrat al-Nās, verse 1 syntax and morphology", "https://corpus.quran.com/treebank.jsp?chapter=114&verse=1"),
    ("Quranic Arabic Corpus, verse 5 syntax", "https://corpus.quran.com/treebank.jsp?chapter=114&verse=5"),
    ("Quranic Arabic Corpus, prefixed بِـ in verse 1", "https://corpus.quran.com/wordmorphology.jsp?location=%28114%3A1%3A3%29")],
    "Companion project volume: Arabic Light Academy, Sūrat al-Nās Student Book, Lesson 01. Its grammar explanations remain in place; this Grammar Companion expands the same four introductory rules. English explanations and exercises are instructional wording. Qur'anic quotations are from Sūrat al-Nās; detailed grammatical alternatives are addressed in the companion Iʿrāb Book.")

sections = [("Rules in this surah", rules), ("Unit 1 · Word classes", unit1), ("Practice A", practiceA), ("Unit 2 · Verbs", unit2), ("Practice B", practiceB),
            ("Unit 3 · Prepositions", unit3), ("Practice C", practiceC), ("Unit 4 · Iḍāfah", unit4), ("Practice D", practiceD),
            ("Integrated practice", integrated), ("Final check · 20", final), ("References", refp)]
open(sys.argv[1], "w").write(page("Grammar Book", "كِتَابُ الْقَوَاعِدِ", "Expanded explanations • guided practice • independent exercises", sections, FOOT))

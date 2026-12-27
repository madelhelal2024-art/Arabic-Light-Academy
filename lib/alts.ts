// Picture descriptions for screen readers and search, in both languages.
// The design's own pictures came with general descriptions ("academy learning
// scene") in English only: here is what each one shows. A description written
// in the Website Studio is always kept.
import dictionary from "./ar.json";

const general = new Set([
  "academy learning scene",
  "Learning space",
  "textbook mockups",
  "stage visual",
  "reading stage",
  "Tajweed level",
  "study track",
  "teacher and learner",
]);
const shown: Record<string, [string, string]> = {
  "/v18/1.webp": ["Parents and their two children smiling at their teacher in a live video lesson", "أب وأم وطفلاهما يبتسمون لمعلّمهم في حصة مرئية مباشرة"],
  "/v18/family.webp": ["Parents and their two children smiling at their teacher in a live video lesson", "أب وأم وطفلاهما يبتسمون لمعلّمهم في حصة مرئية مباشرة"],
  "/v18/family-wide.webp": ["Parents and their two children smiling at their teacher in a live video lesson", "أب وأم وطفلاهما يبتسمون لمعلّمهم في حصة مرئية مباشرة"],
  "/v18/7.webp": ["Two men and two women, teachers of Arabic and the Qur’an, standing side by side", "معلّمان ومعلّمتان للعربية والقرآن يقفون جنبًا إلى جنب"],
  "/v18/8.webp": ["A laptop, a headset, books and a lantern on a tidy desk", "حاسوب محمول وسماعة وكتب وفانوس على مكتب مرتّب"],
  "/v18/10.webp": ["Learners of different ages taking an online lesson with their teacher on a laptop", "متعلمون من أعمار مختلفة في حصة أونلاين مع معلّمتهم على الحاسوب"],
  "/v18/11.webp": ["Two children raising their hands as their teacher shows a picture card on a laptop", "طفلان يرفعان أيديهما ومعلّمتهما تعرض بطاقة مصوّرة على الحاسوب"],
  "/v18/17.webp": ["Three course books with patterned covers beside an open notebook", "ثلاثة كتب دراسية بأغلفة مزخرفة وبجوارها دفتر مفتوح"],
  "/v18/18.webp": ["Wooden blocks with the letters alif, ba and ta", "مكعبات خشبية عليها حروف الألف والباء والتاء"],
  "/v18/19.webp": ["Three books and a cup of pencils", "ثلاثة كتب وكوب أقلام"],
  "/v18/20.webp": ["A laptop showing the word “Arabic” in Arabic script", "حاسوب محمول يعرض كلمة العربية"],
  "/v18/21.webp": ["A travel notebook, a compass and pictures of Arab cities", "دفتر رحلات وبوصلة وصور لمدن عربية"],
  "/v18/22.webp": ["A globe beside a stack of books and a pen", "مجسم للكرة الأرضية بجوار كتب وقلم"],
  "/v18/23.webp": ["A teacher and a boy reading the Qur’an together beside a laptop", "معلّم وطفل يقرآن المصحف معًا بجوار حاسوب محمول"],
  "/v18/24.webp": ["Cards with the letters alif, ba and ta", "بطاقات عليها حروف الألف والباء والتاء"],
  "/v18/25.webp": ["A framed Arabic word with its vowel marks", "لوحة عليها كلمة عربية مشكولة"],
  "/v18/26.webp": ["The first verse of Surah Al-Ikhlas", "الآية الأولى من سورة الإخلاص"],
  "/v18/27.webp": ["An open Qur’an on a carved wooden stand", "مصحف مفتوح على حامل خشبي محفور"],
  "/v18/28.webp": ["A Qur’an with a green and gold cover", "مصحف بغلاف أخضر وذهبي"],
  "/v18/29.webp": ["A girl reading the Qur’an with her teacher in a live video lesson", "طالبة تقرأ المصحف مع معلّمتها في حصة مرئية مباشرة"],
  "/v18/30.webp": ["The letters nun with sukun and mim with shadda in an arched frame", "حرف النون بالسكون وحرف الميم بالشدة داخل إطار مقوّس"],
  "/v18/31.webp": ["A drawing of the mouth and throat pronouncing the letter ayn", "رسم للفم والحلق عند نطق حرف العين"],
  "/v18/32.webp": ["Cards with the letters qaf, ra and ghayn", "بطاقات عليها حروف القاف والراء والغين"],
  "/v18/33.webp": ["An open Qur’an with a gold border and a ribbon marker", "مصحف مفتوح بإطار ذهبي وشريط"],
  "/v18/60.webp": ["A learner reading with her teacher in a live video lesson", "متعلّمة تقرأ مع معلّمها في حصة مرئية مباشرة"],
  "/v18/61.webp": ["A mosque courtyard with arches, domes and minarets", "ساحة مسجد بأقواس وقباب ومآذن"],
  "/v18/62.webp": ["Water running from the taps of an ablution fountain beside a prayer rug", "ماء يجري من صنابير الوضوء وبجوارها سجادة صلاة"],
  "/v18/63.webp": ["Palm trees and mud-brick houses in a desert village at sunset", "نخيل وبيوت طينية في قرية صحراوية عند الغروب"],
  "/v18/64.webp": ["A stack of books beside a lit lantern", "كتب بجوار فانوس مضيء"],
  "/v18/75.webp": ["A mother and her son choosing a plan on a laptop", "أم وابنها يختاران خطة على الحاسوب"],
  "/v18/islamic-studies.webp": ["Learners discussing with their teacher in an online Islamic studies class", "متعلمون يناقشون معلّمتهم في حصة دراسات إسلامية أونلاين"],
  "/v18/western-family.webp": ["A Muslim family learning together at a laptop in a European city", "أسرة مسلمة تتعلم معًا أمام الحاسوب في مدينة أوروبية"],
  "/v18/placement.webp": ["A learner speaking with a teacher during an online placement test", "متعلّم يتحدث مع معلّمة في اختبار تحديد المستوى أونلاين"],
  "/v18/small-group.webp": ["A learner in a small group class with a teacher and three others on screen", "متعلّم في حصة مجموعة صغيرة مع معلّم وثلاثة آخرين على الشاشة"],
  "/v18/quranic-arabic.webp": ["A teacher explaining beside an open Qur’an and a laptop", "معلّم يشرح وبجواره مصحف مفتوح وحاسوب محمول"],
  "/v18/78.webp": ["A member of the student support team with a headset at a laptop", "موظفة خدمة الطلاب تضع سماعة أمام حاسوب محمول"],
};
// The design's other descriptions, in Arabic.
const arabic: Record<string, string> = {
  "Arabic of the Qur’an": "عربية القرآن",
  "online classroom with a teacher and learners in a video call": "حصة أونلاين تجمع معلّمًا ومتعلمين في مكالمة مرئية",
  "Arabic Language program": "برنامج اللغة العربية",
  "Qur’an reading program": "برنامج قراءة القرآن",
  "Tajweed program": "برنامج التجويد",
  "Islamic Studies program": "برنامج الدراسات الإسلامية",
  "Qur’anic Arabic program": "برنامج عربية القرآن",
  "Arabic for Kids learners": "متعلمو العربية من الأطفال",
  "Arabic for Teens learners": "متعلمو العربية من الناشئين",
  "Arabic for Adults learners": "متعلمو العربية من الكبار",
  "live online classroom": "حصة مباشرة أونلاين",
  "Illustrated young Arabic learners with colorful At-Takallum books": "رسم لأطفال يتعلمون العربية ومعهم كتب التكلّم الملونة",
  "Illustrated children practicing Arabic together": "رسم لأطفال يتدربون على العربية معًا",
  "At-Takallum student and exercise book covers": "غلاف كتاب الطالب وكتاب التدريبات من سلسلة التكلّم",
  "Illustrated mosque and palm trees": "رسم لمسجد ونخيل",
  "teen Arabic learners studying together with a laptop and course book": "ناشئون يدرسون العربية معًا بحاسوب محمول وكتاب",
  "covers for levels 1, 2 and 3 of Arabic Between Your Hands for Children": "أغلفة المستويات 1 و2 و3 من العربية بين يدي أولادنا",
  "adult learners studying together with a laptop and course book": "كبار يدرسون معًا بحاسوب محمول وكتاب",
  "covers of three adult Arabic course levels": "أغلفة ثلاثة مستويات من كتب العربية للكبار",
  "learner: Islamic Studies for Kids": "متعلم في الدراسات الإسلامية للأطفال",
  "learner: Islamic Studies for Teens": "متعلم في الدراسات الإسلامية للناشئين",
  "learner: Islamic Studies for Adults": "متعلم في الدراسات الإسلامية للكبار",
  "Mosque architecture at sunset": "مسجد وقت الغروب",
  "open Qur’an on a wooden stand in a warm study setting": "مصحف مفتوح على حامل خشبي في غرفة دراسة",
  "learner: Qur’an for Kids": "متعلم في القرآن للأطفال",
  "learner: Qur’an & Tajweed for Teens": "متعلم في القرآن والتجويد للناشئين",
  "learner: Qur’an & Tajweed for Adults": "متعلم في القرآن والتجويد للكبار",
  "individual learning": "تعلّم فردي",
  "small group learning": "تعلّم في مجموعة صغيرة",
  "world map showing international learning connections": "خريطة العالم وعليها خطوط تصل بين المتعلمين",
  "Mosque skyline at sunset": "أفق فيه مساجد وقت الغروب",
  "online classroom with teacher and learners": "حصة أونلاين مع المعلّم والمتعلمين",
  "live online teaching session": "حصة تعليمية مباشرة أونلاين",
  "Qur’anic Arabic lesson": "درس في عربية القرآن",
  "Live online Arabic class": "حصة عربية مباشرة أونلاين",
  "Islamic books and a lantern": "كتب إسلامية وفانوس",
  "The Qur'an on a stand": "مصحف على حامل",
  "A Qur'anic verse with Tajweed": "آية قرآنية",
};
export function describe(src: string, alt: string, lang: "en" | "ar") {
  if (general.has(alt) && Object.hasOwn(shown, src)) return shown[src][lang === "ar" ? 1 : 0];
  // Pictures that only decorate are passed over by screen readers.
  if (/^Decorative /.test(alt)) return "";
  return lang === "ar"
    ? arabic[alt] || (dictionary as Record<string, string>)[alt] || alt
    : alt;
}

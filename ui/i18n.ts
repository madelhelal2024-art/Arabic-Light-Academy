"use client";
// Interface language for the LMS portal. English stays the default; Arabic
// switches labels and page direction. Content keeps its own direction.
import { createContext, useContext } from "react";

export type Lang = "en" | "ar";
export const LangContext = createContext<Lang>("en");
export const storageKey = "ala-lms-lang";

const ar: Record<string, string> = {
  // navigation
  Dashboard: "لوحة التحكم",
  "People Management": "إدارة الأشخاص",
  Users: "المستخدمون",
  Students: "الطلاب",
  Instructors: "المعلمون",
  "Site Builder": "منشئ الموقع",
  "Learning Content": "المحتوى التعليمي",
  Courses: "الكورسات",
  Curriculum: "المنهج",
  Resources: "المصادر",
  Certificates: "الشهادات",
  "Enrollments & Progress": "التسجيل والتقدم",
  Enrollments: "التسجيلات",
  Assessment: "التقييم",
  Assignments: "الواجبات",
  Quizzes: "الاختبارات",
  Submissions: "الإجابات المسلّمة",
  Communication: "التواصل",
  "Finance & Commerce": "المالية والمتجر",
  "Reports & Analytics": "التقارير والتحليلات",
  "Platform Settings": "إعدادات المنصة",
  Schedule: "الجدول",
  Support: "الدعم",
  // common
  Save: "حفظ",
  Cancel: "إلغاء",
  "Choose…": "اختر…",
  "(optional)": "(اختياري)",
  Language: "اللغة",
  // exams
  "Exam settings": "إعدادات الاختبار",
  "Exam type": "نوع الاختبار",
  Quiz: "اختبار قصير",
  "Unit test": "اختبار وحدة",
  Midterm: "اختبار منتصف المستوى",
  "Final exam": "اختبار نهائي",
  "Placement test": "اختبار تحديد مستوى",
  "Time limit in minutes": "المدة بالدقائق",
  "Pass mark %": "درجة النجاح ٪",
  Opens: "يبدأ في",
  "Show correct answers after submission": "إظهار الإجابات الصحيحة بعد التسليم",
  "Shuffle questions and options": "ترتيب عشوائي للأسئلة والاختيارات",
  "Require exact Arabic diacritics in typed answers":
    "اشتراط التشكيل الصحيح في الإجابات المكتوبة",
  "The server grades every question except written answers.":
    "يصحّح الخادم كل الأسئلة ما عدا الإجابات المقالية.",
  "Leave this as a written response for manual grading, or add questions.":
    "اتركه إجابة مكتوبة للتصحيح اليدوي، أو أضف أسئلة.",
  points: "درجة",
  Points: "الدرجة",
  Question: "السؤال",
  Prompt: "نص السؤال",
  Option: "الاختيار",
  Correct: "صحيح",
  "Correct answer": "الإجابة الصحيحة",
  True: "صح",
  False: "خطأ",
  "Add option": "إضافة اختيار",
  "Remove last option": "حذف آخر اختيار",
  "Remove question": "حذف السؤال",
  "Add multiple-choice question": "إضافة سؤال اختيار من متعدد",
  "Add question": "إضافة سؤال",
  "Question type": "نوع السؤال",
  "Single choice": "اختيار واحد",
  "Multiple answers": "اختيار أكثر من إجابة",
  "True or false": "صح أو خطأ",
  "Short answer": "إجابة قصيرة",
  "Fill in the blanks": "املأ الفراغ",
  Matching: "توصيل",
  Ordering: "ترتيب",
  "Written answer": "إجابة مقالية",
  "Accepted answers, one per line": "الإجابات المقبولة، كل إجابة في سطر",
  "Write ___ where each blank goes.": "اكتب ___ مكان كل فراغ.",
  Blank: "الفراغ",
  Item: "العنصر",
  Matches: "يقابله",
  "Add pair": "إضافة زوج",
  "Remove last pair": "حذف آخر زوج",
  "Enter the items in the correct order. Learners see them shuffled.":
    "اكتب العناصر بترتيبها الصحيح، وسيراها الطالب بترتيب عشوائي.",
  Position: "الترتيب",
  "Add item": "إضافة عنصر",
  "Remove last item": "حذف آخر عنصر",
  "A teacher grades this answer.": "يصحّح المعلم هذه الإجابة.",
  "Choose every correct answer.": "اختر كل الإجابات الصحيحة.",
  "Start quiz": "ابدأ الاختبار",
  "Time left": "الوقت المتبقي",
  minutes: "دقيقة",
  "This quiz is timed. The timer starts when you press Start quiz.":
    "هذا الاختبار محدد بوقت، ويبدأ العدّ عند الضغط على ابدأ الاختبار.",
  "Edit questions": "تعديل الأسئلة",
  // course builder
  "Course roster": "طلاب الكورس",
  "Enroll selected": "تسجيل المحددين",
  Withdraw: "سحب",
  "No students enrolled yet.": "لا يوجد طلاب مسجلون بعد.",
  "Add students to this course": "إضافة طلاب لهذا الكورس",
  "Unit description": "وصف الوحدة",
  "Hide this unit from learners": "إخفاء هذه الوحدة عن الطلاب",
  "Live start": "موعد البث",
  "Upload file": "رفع ملف",
  "Uploaded file attached": "تم إرفاق الملف",
  Text: "نص",
  Article: "مقال",
  Video: "فيديو",
  Audio: "صوت",
  PDF: "ملف PDF",
  Presentation: "عرض تقديمي",
  File: "ملف للتحميل",
  Link: "رابط خارجي",
  Interactive: "محتوى تفاعلي",
  Live: "حصة مباشرة",
  "Add user": "إضافة مستخدم",
  "Add to course": "إضافة إلى كورس",
};

export function translate(lang: Lang, text: string) {
  return lang === "ar" ? (ar[text] ?? text) : text;
}
export function useT() {
  const lang = useContext(LangContext);
  return (text: string) => translate(lang, text);
}

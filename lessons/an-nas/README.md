# Qur'anic Arabic · Lesson 01 · Surah An-Nās

Four self-contained interactive lessons for the series volume "Qur'anic Arabic · Juz 'Amma",
built from the four DOCX books (Student Book, Workbook, Grammar Book, I'rab Book).

- `common.py`: shared design (ivory, teal, turquoise, gold), navigation, Al-Minshawi recitation
  (EveryAyah), word highlighting, multiple choice with instant marking, classification, fill-in
  tables, flash cards and the i'rab self-test. No storage is used: lessons run in a sandboxed reader.
- `student.py`, `workbook.py`, `grammar.py`, `irab.py`: content of each book.
- Build: `for b in student workbook grammar irab; do python3 $b.py out/$b.html; done`
- `seed.js <base-url> <admin-email> <admin-password>`: creates the volume (if missing) and uploads
  Lesson 01 to each book as a free preview, with Lesson 02 (Al-Falaq) as "Coming soon".
  Running it again replaces Lesson 01 in place.

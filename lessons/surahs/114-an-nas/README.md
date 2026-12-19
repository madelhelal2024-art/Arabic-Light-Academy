# Qur'anic Arabic · Lesson 01 · Surah An-Nās

Four self-contained interactive lessons for the series volume "Qur'anic Arabic · Juz 'Amma",
built from the four DOCX books (Student Book, Workbook, Grammar Book, I'rab Book).

- `common.py`, `lesson.css`, `lesson.js`: the shared template. Surah hero, section tabs, Mushaf
  script, Al-Minshawi recitation (Murattal) by verse and by word, word tables that recite their
  word, listen buttons on explanations, the grammar map, multiple choice, classification, fill-in
  tables, flash cards and the i'rab self-test. No storage is used: lessons run in a sandboxed
  reader, and they send their section list to the reader's menu.
- `timings.json`: the surah audio and its word timings, from the Quran.com audio service
  (`api.qurancdn.com/api/qdc/audio/reciters/9/audio_files?chapter=114&segments=true`).
- `surah-img.html`: the surah picture (screenshot it at 800×600 to `out/surah-an-nas.jpg`).
- Videos: fill `VIDEOS` in `common.py` (verse → player URL or .mp4) and rebuild.
- `student.py`, `workbook.py`, `grammar.py`, `irab.py`: content of each book.
- Build: `for b in student workbook grammar irab; do python3 $b.py out/$b.html; done`
- `seed.js <base-url> <admin-email> <admin-password>`: creates the volume (if missing) and uploads
  Lesson 01 to each book as a free preview with its picture, the rest of Juz 'Amma as "Coming soon",
  and Juz Tabarak and Juz Qad Sami' as coming-soon volumes. Set SHARE to a preview share token.
  Running it again replaces Lesson 01 in place.

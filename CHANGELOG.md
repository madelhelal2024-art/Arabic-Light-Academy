# 2026-12-17 · Preview
- Brought the admin course builder from `feature/admin-course-builder` into this branch instead of building a second one.
- Exams: single choice, multiple answers, true or false, short answer, fill in the blanks, matching, ordering and written answers, with points, exam type, pass mark, time limit, opening date, answer reveal, shuffling and an option to require exact diacritics. Graded on the server. Written answers wait for the teacher. Questions can be edited until the first response.
- Lessons: text, article, video, audio, PDF, presentation, downloadable file, external link, interactive link and live lesson with a start time; file upload per lesson; unit descriptions and hidden units.
- People: bulk enrollment and withdrawal in the builder roster, enrollment or instructor assignment from a profile, an optional course when an admin adds a student or teacher, and teacher reassignment that moves future classes and refuses clashes.
- Arabic and English switch for portal navigation and the new screens, right to left in Arabic.
- No schema change. New `attempt` records hold the start of a timed quiz.

# 2026-12-16 · Preview
- Added daily calendar navigation, 15-minute ICS alerts and session format labels. Labels do not enforce capacity.
- Added schedule proposals, administrator decisions, notifications and teaching-hour summaries.
- Added domain and mobile workflow coverage. No schema changes.
